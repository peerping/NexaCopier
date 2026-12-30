import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SEED_DATA } from './seedData.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SQLITE_PATH = path.join(__dirname, 'nexacopier.db');
const LEGACY_JSON_PATH = path.join(__dirname, 'data.json');

let sqliteDb = null;
let engineMode = 'json-fallback';
let cachedDb = null;
let debounceTimer = null;
let pendingDirty = false;

// Attempt to load Node.js built-in SQLite (Node 22.5+ / Node 24)
try {
  const { DatabaseSync } = await import('node:sqlite');
  sqliteDb = new DatabaseSync(SQLITE_PATH);
  sqliteDb.exec('PRAGMA journal_mode = WAL;');
  sqliteDb.exec('PRAGMA synchronous = NORMAL;');
  sqliteDb.exec('PRAGMA temp_store = MEMORY;');
  sqliteDb.exec('PRAGMA cache_size = -8000;');
  sqliteDb.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      passwordHash TEXT,
      plan TEXT NOT NULL,
      billing TEXT NOT NULL,
      status TEXT NOT NULL,
      paymentRequired INTEGER DEFAULT 0,
      trialStartedAt TEXT,
      trialEndsAt TEXT,
      accountsUsed INTEGER DEFAULT 0,
      accountsLimit INTEGER DEFAULT 15,
      joinedAt TEXT,
      mrr REAL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY,
      ownerEmail TEXT NOT NULL,
      nickname TEXT NOT NULL,
      role TEXT NOT NULL,
      platform TEXT NOT NULL,
      brokerServer TEXT NOT NULL,
      loginId TEXT NOT NULL,
      eaToken TEXT,
      encryptedPassword TEXT,
      currency TEXT DEFAULT 'USD',
      balance REAL DEFAULT 0,
      credit REAL DEFAULT 0,
      equity REAL DEFAULT 0,
      freeMargin REAL DEFAULT 0,
      openTrades INTEGER DEFAULT 0,
      livePositionsJson TEXT DEFAULT '[]',
      template TEXT,
      multiplier REAL,
      masterId TEXT,
      plan TEXT,
      enabled INTEGER DEFAULT 1,
      status TEXT DEFAULT 'Connecting',
      latencyMs INTEGER DEFAULT 10,
      connectionMode TEXT,
      metaApiAccountId TEXT,
      metaApiRegion TEXT,
      lastHeartbeatAt TEXT,
      lastSyncNote TEXT,
      createdAt TEXT
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      commandId TEXT,
      ownerEmail TEXT NOT NULL,
      dateTime TEXT NOT NULL,
      role TEXT NOT NULL,
      accountName TEXT NOT NULL,
      masterAccount TEXT,
      action TEXT NOT NULL,
      symbol TEXT NOT NULL,
      amount REAL DEFAULT 0,
      notionalUsd REAL DEFAULT 0,
      price REAL DEFAULT 0,
      sl REAL,
      tp REAL,
      pnlUsd REAL DEFAULT 0,
      latencyMs INTEGER DEFAULT 10,
      status TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS kv_store (
      key TEXT PRIMARY KEY,
      valueJson TEXT NOT NULL
    );
  `);
  try {
    sqliteDb.exec("ALTER TABLE accounts ADD COLUMN masterIdsJson TEXT DEFAULT '[]';");
  } catch {
    // Column already exists
  }
  try {
    sqliteDb.exec("ALTER TABLE accounts ADD COLUMN platformMetaJson TEXT DEFAULT '{}';");
  } catch {
    // Column already exists
  }
  engineMode = 'sqlite';
} catch (err) {
  console.warn('[NexaCopier DB] node:sqlite unavailable, falling back to JSON store:', err?.message);
}

function getKv(key, fallback) {
  if (!sqliteDb) return fallback;
  const row = sqliteDb.prepare('SELECT valueJson FROM kv_store WHERE key = ?').get(key);
  if (!row) return fallback;
  try {
    return JSON.parse(row.valueJson);
  } catch {
    return fallback;
  }
}

const lastKvJsonCache = new Map();

function setKvIfChanged(key, value) {
  if (!sqliteDb) return;
  const serialized = JSON.stringify(value);
  if (lastKvJsonCache.get(key) === serialized) return;
  sqliteDb
    .prepare(
      'INSERT INTO kv_store (key, valueJson) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET valueJson = excluded.valueJson'
    )
    .run(key, serialized);
  lastKvJsonCache.set(key, serialized);
}

function readDbFromDisk() {
  if (!sqliteDb) {
    try {
      const parsed = JSON.parse(fs.readFileSync(LEGACY_JSON_PATH, 'utf8'));
      if (!Array.isArray(parsed.orders)) parsed.orders = [];
      if (!Array.isArray(parsed.eaCommands)) parsed.eaCommands = [];
      if (!Array.isArray(parsed.admins)) parsed.admins = [];
      if (!Array.isArray(parsed.payments)) parsed.payments = [];
      if (!parsed.userCopySettings) parsed.userCopySettings = {};
      return parsed;
    } catch {
      return {
        ...structuredClone(SEED_DATA),
        orders: [],
        eaCommands: [],
        payments: [],
        userCopySettings: {},
      };
    }
  }

  const users = sqliteDb
    .prepare('SELECT * FROM users ORDER BY rowid DESC')
    .all()
    .map((u) => ({
      ...u,
      paymentRequired: Boolean(u.paymentRequired),
    }));

  const accounts = sqliteDb
    .prepare('SELECT * FROM accounts ORDER BY rowid DESC')
    .all()
    .map((a) => {
      let livePositions = [];
      let masterIds = [];
      let platformMeta = {};
      try {
        livePositions = JSON.parse(a.livePositionsJson || '[]');
      } catch {
        livePositions = [];
      }
      try {
        masterIds = JSON.parse(a.masterIdsJson || '[]');
        if (!Array.isArray(masterIds)) masterIds = [];
      } catch {
        masterIds = [];
      }
      try {
        platformMeta = JSON.parse(a.platformMetaJson || '{}');
        if (!platformMeta || typeof platformMeta !== 'object') platformMeta = {};
      } catch {
        platformMeta = {};
      }
      const { livePositionsJson, masterIdsJson, platformMetaJson, ...rest } = a;
      return {
        ...rest,
        enabled: Boolean(a.enabled),
        livePositions,
        masterIds,
        platformMeta,
      };
    });

  const orders = sqliteDb
    .prepare('SELECT * FROM orders ORDER BY rowid DESC LIMIT 1000')
    .all();

  return {
    settings: getKv('settings', structuredClone(SEED_DATA.settings)),
    pricing: getKv('pricing', structuredClone(SEED_DATA.pricing)),
    inquiries: getKv('inquiries', structuredClone(SEED_DATA.inquiries)),
    blog: getKv('blog', structuredClone(SEED_DATA.blog)),
    pricingFaqs: getKv('pricingFaqs', structuredClone(SEED_DATA.pricingFaqs)),
    generalFaqs: getKv('generalFaqs', structuredClone(SEED_DATA.generalFaqs)),
    eaCommands: getKv('eaCommands', []),
    userCopySettings: getKv('userCopySettings', {}),
    admins: getKv('admins', []),
    payments: getKv('payments', []),
    users,
    accounts,
    orders,
  };
}

function writeDbToDisk(db) {
  if (!sqliteDb) {
    fs.writeFileSync(LEGACY_JSON_PATH, JSON.stringify(db, null, 2), 'utf8');
    return;
  }

  sqliteDb.exec('BEGIN');
  try {
    sqliteDb.exec('DELETE FROM users');
    const insUser = sqliteDb.prepare(`
      INSERT INTO users (
        id, name, email, passwordHash, plan, billing, status,
        paymentRequired, trialStartedAt, trialEndsAt, accountsUsed,
        accountsLimit, joinedAt, mrr
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const u of [...(db.users || [])].reverse()) {
      insUser.run(
        String(u.id),
        String(u.name || ''),
        String(u.email || '').toLowerCase(),
        u.passwordHash || null,
        String(u.plan || 'Pro Trader'),
        String(u.billing || '7-Day Free Trial'),
        String(u.status || 'Trial'),
        u.paymentRequired ? 1 : 0,
        u.trialStartedAt || null,
        u.trialEndsAt || null,
        Number(u.accountsUsed || 0),
        Number(u.accountsLimit || 15),
        u.joinedAt || null,
        Number(u.mrr || 0)
      );
    }

    sqliteDb.exec('DELETE FROM accounts');
    const insAcc = sqliteDb.prepare(`
      INSERT INTO accounts (
        id, ownerEmail, nickname, role, platform, brokerServer, loginId,
        eaToken, encryptedPassword, currency, balance, credit, equity,
        freeMargin, openTrades, livePositionsJson, template, multiplier,
        masterId, masterIdsJson, platformMetaJson, plan, enabled, status,
        latencyMs, connectionMode, metaApiAccountId, metaApiRegion,
        lastHeartbeatAt, lastSyncNote, createdAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const a of [...(db.accounts || [])].reverse()) {
      insAcc.run(
        String(a.id),
        String(a.ownerEmail || '').toLowerCase(),
        String(a.nickname || ''),
        String(a.role || 'Slave'),
        String(a.platform || 'MetaTrader 5'),
        String(a.brokerServer || ''),
        String(a.loginId || ''),
        a.eaToken || null,
        a.encryptedPassword || null,
        String(a.currency || 'USD'),
        Number(a.balance || 0),
        Number(a.credit || 0),
        Number(a.equity || 0),
        Number(a.freeMargin || 0),
        Number(a.openTrades || 0),
        JSON.stringify(Array.isArray(a.livePositions) ? a.livePositions : []),
        a.template || null,
        a.multiplier !== undefined ? Number(a.multiplier) : null,
        a.masterId || null,
        JSON.stringify(Array.isArray(a.masterIds) ? a.masterIds : []),
        JSON.stringify(a.platformMeta && typeof a.platformMeta === 'object' ? a.platformMeta : {}),
        a.plan || null,
        a.enabled ? 1 : 0,
        String(a.status || 'Connecting'),
        Number(a.latencyMs || 10),
        a.connectionMode || null,
        a.metaApiAccountId != null ? String(a.metaApiAccountId) : null,
        a.metaApiRegion || null,
        a.lastHeartbeatAt || null,
        a.lastSyncNote || null,
        a.createdAt || null
      );
    }

    sqliteDb.exec('DELETE FROM orders');
    const insOrd = sqliteDb.prepare(`
      INSERT INTO orders (
        id, commandId, ownerEmail, dateTime, role, accountName, masterAccount,
        action, symbol, amount, notionalUsd, price, sl, tp, pnlUsd, latencyMs, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const o of [...(db.orders || [])].slice(0, 1000).reverse()) {
      insOrd.run(
        String(o.id),
        o.commandId || null,
        String(o.ownerEmail || '').toLowerCase(),
        String(o.dateTime || ''),
        String(o.role || 'Master'),
        String(o.accountName || ''),
        o.masterAccount || null,
        String(o.action || 'BUY'),
        String(o.symbol || ''),
        Number(o.amount || 0),
        Number(o.notionalUsd || 0),
        Number(o.price || 0),
        o.sl !== undefined && o.sl !== null ? Number(o.sl) : null,
        o.tp !== undefined && o.tp !== null ? Number(o.tp) : null,
        Number(o.pnlUsd || 0),
        Number(o.latencyMs || 10),
        String(o.status || 'Filled')
      );
    }

    // Only rewrite kv_store rows whose JSON actually changed (skips re-writing blog/FAQs on account updates)
    setKvIfChanged('settings', db.settings || SEED_DATA.settings);
    setKvIfChanged('pricing', db.pricing || SEED_DATA.pricing);
    setKvIfChanged('inquiries', db.inquiries || []);
    setKvIfChanged('blog', db.blog || SEED_DATA.blog);
    setKvIfChanged('pricingFaqs', db.pricingFaqs || SEED_DATA.pricingFaqs);
    setKvIfChanged('generalFaqs', db.generalFaqs || SEED_DATA.generalFaqs);
    setKvIfChanged('eaCommands', db.eaCommands || []);
    setKvIfChanged('userCopySettings', db.userCopySettings || {});
    setKvIfChanged('admins', db.admins || []);
    setKvIfChanged('payments', db.payments || []);

    sqliteDb.exec('COMMIT');
  } catch (err) {
    sqliteDb.exec('ROLLBACK');
    throw err;
  }
}

function bootstrapIfEmpty() {
  if (!sqliteDb) {
    if (!fs.existsSync(LEGACY_JSON_PATH)) {
      const initial = {
        ...structuredClone(SEED_DATA),
        orders: [],
        eaCommands: [],
        payments: [],
        userCopySettings: {},
      };
      fs.writeFileSync(LEGACY_JSON_PATH, JSON.stringify(initial, null, 2), 'utf8');
    }
    cachedDb = readDbFromDisk();
    return;
  }

  const userCount = sqliteDb.prepare('SELECT COUNT(*) AS c FROM users').get().c;
  const hasSettings = sqliteDb.prepare("SELECT COUNT(*) AS c FROM kv_store WHERE key = 'settings'").get().c;

  if (userCount === 0 && hasSettings === 0) {
    let source = {
      ...structuredClone(SEED_DATA),
      orders: [],
      eaCommands: [],
      payments: [],
      userCopySettings: {},
    };
    if (fs.existsSync(LEGACY_JSON_PATH)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(LEGACY_JSON_PATH, 'utf8'));
        source = { ...source, ...parsed };
        console.log('[NexaCopier DB] Migrated existing server/data.json into SQLite (nexacopier.db)');
      } catch {
        // Use seed data
      }
    }
    cachedDb = source;
    writeDbToDisk(source);
  } else {
    const currentBlog = getKv('blog', []);
    if (Array.isArray(currentBlog) && Array.isArray(SEED_DATA.blog)) {
      const existingSlugs = new Set(currentBlog.map((p) => p?.slug));
      const newSeedPosts = SEED_DATA.blog.filter((p) => p?.slug && !existingSlugs.has(p.slug));
      if (newSeedPosts.length > 0) {
        setKvIfChanged('blog', [...newSeedPosts, ...currentBlog]);
      }
    }
    cachedDb = readDbFromDisk();
  }
}

export function getDbEngineName() {
  return engineMode;
}

/**
 * Returns the live singleton in-memory database state (zero SQLite query / JSON-parse CPU per request).
 */
export function loadDb() {
  if (!cachedDb) {
    cachedDb = readDbFromDisk();
  }
  return cachedDb;
}

/**
 * Immediately commits database state to SQLite (use for user/account/order/payment/admin mutations).
 */
export function saveDb(db) {
  cachedDb = db;
  if (debounceTimer) {
    clearTimeout(debounceTimer);
    debounceTimer = null;
  }
  pendingDirty = false;
  writeDbToDisk(cachedDb);
}

/**
 * Debounced SQLite commit for high-frequency floating equity/margin telemetry updates.
 * Updates live in-memory state immediately (0ms latency for /api/cockpit) while batching disk I/O.
 */
export function saveDbDebounced(db, delayMs = 20000) {
  cachedDb = db;
  pendingDirty = true;
  if (debounceTimer) return;
  debounceTimer = setTimeout(() => {
    debounceTimer = null;
    if (pendingDirty && cachedDb) {
      pendingDirty = false;
      try {
        writeDbToDisk(cachedDb);
      } catch (err) {
        console.error('[NexaCopier DB] Debounced flush error:', err?.message);
      }
    }
  }, delayMs);
  if (debounceTimer.unref) debounceTimer.unref();
}

export function flushDbSync() {
  if (debounceTimer) {
    clearTimeout(debounceTimer);
    debounceTimer = null;
  }
  if (pendingDirty && cachedDb) {
    pendingDirty = false;
    try {
      writeDbToDisk(cachedDb);
    } catch {
      // ignore on exit
    }
  }
}

process.on('exit', flushDbSync);
process.on('SIGINT', () => {
  flushDbSync();
  process.exit(0);
});
process.on('SIGTERM', () => {
  flushDbSync();
  process.exit(0);
});

bootstrapIfEmpty();
