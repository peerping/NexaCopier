import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { exec } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { loadDb, saveDb, saveDbDebounced, getDbEngineName } from './db.mjs';
import {
  encryptSecret,
  decryptSecret,
  connectMtAccountCloud,
  finishProvisioningInBackground,
  syncMtAccountLive,
  removeMtAccountCloud,
  searchBrokerServers,
} from './mt5Cloud.mjs';
import {
  isVpsMt5EngineReady,
  isVpsNodeProcessAlive,
  startVpsMt5Node,
  stopVpsMt5Node,
  getActiveVpsNodesCount,
  readVpsNodeState,
  appendVpsNodeCommand,
} from './vpsMt5Runner.mjs';
import {
  isVpsMt4EngineReady,
  hasMt4ServerFile,
  startVpsMt4Node,
  stopVpsMt4Node,
  readVpsMt4NodeState,
  appendVpsMt4NodeCommand,
} from './vpsMt4Runner.mjs';
import {
  getDirectMt5Health,
  connectDirectMt5Account,
  disconnectDirectMt5Account,
  fetchAllDirectMt5States,
  executeDirectMt5Trade,
} from './directMt5Client.mjs';
import {
  connectMultiPlatformAccount,
  pollDirectPlatformAccount,
  executeDirectPlatformTrade,
  normalizeCrossPlatformSymbol,
} from './multiPlatformEngine.mjs';
import {
  PLAN_CATALOG,
  resolvePayPalConfig,
  createPayPalOrder,
  capturePayPalOrder,
} from './paypal.mjs';
import {
  isSmtpConfigured,
  sendPasswordResetEmail,
  sendTestSmtpEmail,
  sendInquiryReplyEmail,
  sendNewInquiryAlertEmail,
} from './mailer.mjs';
import {
  ensureSeoDraftsSeeded,
  rebuildPublishedBlogSeoArtifacts,
  pingIndexNowForBlogSlug,
} from './blogSeoPublisher.mjs';

// In-memory store for 6-digit Forgot Password codes (15-min TTL)
const passwordResetStore = new Map();

// High-speed RAM cache for pre-serialized + pre-gzipped /api/public/content responses (0.02ms hit)
const publicContentMemCache = {
  lite: { ts: 0, raw: '', gz: null },
  full: { ts: 0, raw: '', gz: null },
};
function invalidatePublicContentCache() {
  publicContentMemCache.lite.ts = 0;
  publicContentMemCache.full.ts = 0;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const PORT = process.env.PORT || 4000;
const GITHUB_WEBHOOK_SECRET = process.env.GITHUB_WEBHOOK_SECRET || '';
const SESSION_SECRET = process.env.NEXA_SESSION_SECRET || 'nexacopier-jwt-hmac-secret-2026';

let deployInProgress = false;
let lastDeployLog = { status: 'idle', time: null, message: 'No deployments triggered yet.' };

const PRIMARY_SUPER_ADMIN_EMAIL = 'paras88661@gmail.com';
const ENV_ADMIN_EMAIL = (process.env.ADMIN_EMAIL || '').trim();
const ENV_ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
const VALID_ADMIN_TOKENS = new Set();

const DEFAULT_COPY_SETTINGS = {
  riskMode: 'Lot Multiplier',
  defaultMultiplier: 1.0,
  copySlTp: true,
  copyPendingOrders: true,
  reverseCopy: false,
  enableDailyDrawdownLimit: false,
  maxDailyDrawdownPct: 0,
  propFirmRandomDelay: true,
  symbolSuffix: '',
};

function isSlaveBreachingDailyDd(slave, settings) {
  const limitActive = Boolean(
    settings?.enableDailyDrawdownLimit && Number(settings?.maxDailyDrawdownPct) > 0
  );
  if (!limitActive) return false;
  const bal = Number(slave?.balance || 0);
  const eq = Number(slave?.equity || 0);
  if (bal <= 0 || eq >= bal) return false;
  const ddPct = ((bal - eq) / bal) * 100;
  return ddPct >= Number(settings.maxDailyDrawdownPct);
}

/**
 * Flexible Master -> Slave matching:
 * Supports "All Active Masters" (masterId === 'ALL' or empty), single masterId, or multi-select masterIds[].
 */
function isSlaveLinkedToMaster(slave, masterId) {
  if (!slave || slave.role !== 'Slave' || !slave.enabled) return false;
  if (slave.masterId === 'ALL') return true;
  if (Array.isArray(slave.masterIds) && slave.masterIds.length > 0) {
    if (slave.masterIds.includes('ALL')) return true;
    return slave.masterIds.includes(masterId);
  }
  if (slave.masterId) {
    return slave.masterId === masterId;
  }
  return true;
}

function getLinkedSlavesForMaster(db, masterAcc) {
  return db.accounts.filter(
    (s) =>
      s.role === 'Slave' &&
      s.enabled &&
      String(s.ownerEmail || '').toLowerCase() === String(masterAcc.ownerEmail || '').toLowerCase() &&
      isSlaveLinkedToMaster(s, masterAcc.id)
  );
}

function normalizeSlaveMasterBinding(body, fallbackMasterId = 'ALL', fallbackMasterIds = []) {
  const rawMasterIds = Array.isArray(body?.masterIds)
    ? body.masterIds.map((x) => String(x).trim()).filter(Boolean)
    : null;

  if (body?.masterId === 'ALL' || (rawMasterIds && (rawMasterIds.length === 0 || rawMasterIds.includes('ALL')))) {
    return { masterId: 'ALL', masterIds: [] };
  }
  if (rawMasterIds && rawMasterIds.length > 0) {
    return { masterId: rawMasterIds[0], masterIds: rawMasterIds };
  }
  if (typeof body?.masterId === 'string' && body.masterId.trim()) {
    const id = body.masterId.trim();
    return { masterId: id, masterIds: id === 'ALL' ? [] : [id] };
  }
  return {
    masterId: fallbackMasterId || 'ALL',
    masterIds: Array.isArray(fallbackMasterIds) ? fallbackMasterIds : [],
  };
}

function sanitizeAccountForClient(acc) {
  const { encryptedPassword, platformMeta, ...safe } = acc;
  return safe;
}

function roundPrice5(val) {
  return Math.round((Number(val) || 0) * 100000) / 100000;
}

function fanOutMasterOpen(db, masterAcc, pos, masterLatencyMs = 8) {
  const owner = db.users.find(
    (u) => u.email.toLowerCase() === String(masterAcc.ownerEmail || '').toLowerCase()
  );
  const settings = (owner && db.userCopySettings[owner.id]) || DEFAULT_COPY_SETTINGS;
  const activeSlaves = getLinkedSlavesForMaster(db, masterAcc);
  const nowStr = new Date().toISOString().replace('T', ' ').slice(0, 19);

  db.orders.unshift({
    id: `ord-m-${Date.now()}-${pos.ticket}`,
    ownerEmail: masterAcc.ownerEmail,
    dateTime: nowStr,
    role: 'Master',
    accountName: masterAcc.nickname,
    masterAccount: masterAcc.loginId,
    action: pos.side === 'SELL' ? 'SELL' : 'BUY',
    symbol: String(pos.symbol),
    amount: Number(pos.lots || 0.01),
    notionalUsd: Math.round(Number(pos.lots || 0.01) * 100000),
    price: roundPrice5(pos.openPrice),
    sl: pos.sl ? roundPrice5(pos.sl) : null,
    tp: pos.tp ? roundPrice5(pos.tp) : null,
    pnlUsd: Number(pos.profit || 0),
    latencyMs: masterLatencyMs,
    status: 'Filled',
  });

  for (const slave of activeSlaves) {
    if (isSlaveBreachingDailyDd(slave, settings)) continue;
    const mult = Number(slave.multiplier || settings.defaultMultiplier || 1.0);
    const scaledLots = Math.max(0.01, Number((Number(pos.lots || 0.01) * mult).toFixed(2)));
    const slaveSide = settings.reverseCopy
      ? pos.side === 'SELL'
        ? 'BUY'
        : 'SELL'
      : pos.side === 'SELL'
      ? 'SELL'
      : 'BUY';
    const mappedSymbol = normalizeCrossPlatformSymbol(
      pos.symbol,
      slave.platform,
      settings.symbolSuffix || ''
    );
    const cmdId = `cmd-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const slVal = settings.copySlTp ? Number(pos.sl || 0) : 0;
    const tpVal = settings.copySlTp ? Number(pos.tp || 0) : 0;
    const ordId = `ord-s-${cmdId}`;

    db.orders.unshift({
      id: ordId,
      commandId: cmdId,
      ownerEmail: masterAcc.ownerEmail,
      dateTime: nowStr,
      role: 'Slave',
      accountName: slave.nickname,
      masterAccount: masterAcc.loginId,
      action: slaveSide,
      symbol: mappedSymbol,
      amount: scaledLots,
      notionalUsd: Math.round(scaledLots * 100000),
      price: roundPrice5(pos.openPrice),
      sl: settings.copySlTp && pos.sl ? roundPrice5(pos.sl) : null,
      tp: settings.copySlTp && pos.tp ? roundPrice5(pos.tp) : null,
      pnlUsd: 0,
      latencyMs: slave.connectionMode === 'nexadirect-go' ? 12 : 16,
      status: 'Pending',
    });

    const cmd = {
      id: cmdId,
      type: 'OPEN',
      symbol: mappedSymbol,
      side: slaveSide,
      lots: scaledLots,
      sl: slVal,
      tp: tpVal,
      masterTicket: String(pos.ticket || ''),
    };

    const isCloudSlave =
      slave.connectionMode === 'nexadirect-go' ||
      slave.connectionMode === 'nexacloud-vps' ||
      slave.connectionMode === 'direct-platform-api';

    if (isCloudSlave) {
      dispatchSlaveTradeCommand(slave, cmd, ordId);
    } else {
      db.eaCommands.push({
        ...cmd,
        slaveAccountId: slave.id,
        ownerEmail: masterAcc.ownerEmail,
        status: 'PENDING',
        createdAt: new Date().toISOString(),
      });
    }
  }

  if (db.orders.length > 5000) db.orders = db.orders.slice(0, 5000);
}

function fanOutMasterClose(db, masterAcc, oldPos) {
  const owner = db.users.find(
    (u) => u.email.toLowerCase() === String(masterAcc.ownerEmail || '').toLowerCase()
  );
  const settings = (owner && db.userCopySettings[owner.id]) || DEFAULT_COPY_SETTINGS;
  const activeSlaves = getLinkedSlavesForMaster(db, masterAcc);
  const closeLots = Number(oldPos.lots || 0.01);

  for (const slave of activeSlaves) {
    const mult = Number(slave.multiplier || settings.defaultMultiplier || 1.0);
    const scaledCloseLots = Math.max(
      0.01,
      Number((closeLots * mult).toFixed(2))
    );
    const slavePosSide = oldPos.side
      ? settings.reverseCopy
        ? oldPos.side === 'SELL'
          ? 'BUY'
          : 'SELL'
        : oldPos.side === 'SELL'
        ? 'SELL'
        : 'BUY'
      : '';
    const mappedSymbol = normalizeCrossPlatformSymbol(
      oldPos.symbol,
      slave.platform,
      settings.symbolSuffix || ''
    );
    const closeId = `cmd-close-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    const closeCmd = {
      id: closeId,
      type: 'CLOSE',
      symbol: mappedSymbol,
      side: slavePosSide,
      lots: scaledCloseLots,
      sl: 0,
      tp: 0,
      masterTicket: String(oldPos.ticket || ''),
    };

    const isCloudSlave =
      slave.connectionMode === 'nexadirect-go' ||
      slave.connectionMode === 'nexacloud-vps' ||
      slave.connectionMode === 'direct-platform-api';

    if (isCloudSlave) {
      dispatchSlaveTradeCommand(slave, closeCmd);
    } else {
      db.eaCommands.push({
        ...closeCmd,
        slaveAccountId: slave.id,
        ownerEmail: masterAcc.ownerEmail,
        status: 'PENDING',
        createdAt: new Date().toISOString(),
      });
    }
  }
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, expectedHex] = stored.split(':');
  const derived = crypto.scryptSync(String(password), salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function createUserToken(userId, email) {
  const payload = Buffer.from(
    JSON.stringify({ uid: userId, email, exp: Date.now() + 30 * 24 * 60 * 60 * 1000 })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `nxu.${payload}.${sig}`;
}

function verifyUserToken(token) {
  if (!token || !token.startsWith('nxu.')) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [, payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (decoded.exp && decoded.exp < Date.now()) return null;
    return decoded;
  } catch {
    return null;
  }
}

function computeTrialInfo(user) {
  if (!user.trialEndsAt) {
    return { isTrial: user.status === 'Trial', trialDaysRemaining: user.status === 'Trial' ? 7 : 0 };
  }
  const msLeft = new Date(user.trialEndsAt).getTime() - Date.now();
  const daysLeft = Math.max(0, Math.ceil(msLeft / (24 * 60 * 60 * 1000)));
  return {
    isTrial: user.status === 'Trial',
    trialDaysRemaining: daysLeft,
    trialExpired: user.status === 'Trial' && msLeft <= 0,
  };
}

const TRIAL_ACCOUNTS_LIMIT = 2; // 1 Master + 1 Slave during 7-day free trial

function sanitizeUser(user) {
  const { passwordHash, ...safe } = user;
  const trialInfo = computeTrialInfo(user);
  return {
    ...safe,
    ...trialInfo,
    accountsLimit: trialInfo.isTrial ? TRIAL_ACCOUNTS_LIMIT : Number(safe.accountsLimit || 15),
  };
}

function sendJson(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  });
  res.end(JSON.stringify(payload));
}

function readRawBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 8_000_000) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => resolve(raw));
    req.on('error', reject);
  });
}

async function readBody(req) {
  const raw = await readRawBody(req);
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function createAdminToken(email, role) {
  const payload = Buffer.from(
    JSON.stringify({ adm: true, email, role, exp: Date.now() + 30 * 24 * 60 * 60 * 1000 })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `nxa.${payload}.${sig}`;
}

function verifyAdminTokenSigned(token) {
  if (!token || !token.startsWith('nxa.')) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [, payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!decoded?.adm || (decoded.exp && decoded.exp < Date.now())) return null;
    return decoded;
  } catch {
    return null;
  }
}

function isAdminAuthorized(req, db) {
  const auth = req.headers.authorization || '';
  const token = auth.replace(/^Bearer\s+/i, '').trim();
  if (!token) return false;
  if (VALID_ADMIN_TOKENS.has(token)) return true;
  const decoded = verifyAdminTokenSigned(token);
  if (!decoded?.email) return false;
  const email = String(decoded.email).toLowerCase();
  if (email === 'admin@nexacopier.com') return false;
  if (ENV_ADMIN_EMAIL && email === ENV_ADMIN_EMAIL.toLowerCase()) return true;
  if (db && Array.isArray(db.admins)) {
    return db.admins.some((a) => String(a.email || '').toLowerCase() === email);
  }
  return true;
}

function getAuthenticatedUser(req, db) {
  const auth = req.headers.authorization || '';
  const token = auth.replace(/^Bearer\s+/i, '').trim();
  const decoded = verifyUserToken(token);
  if (!decoded) return null;
  const user = db.users.find((u) => u.id === decoded.uid);
  if (!user || user.status === 'Suspended') return null;
  return user;
}

function verifyGitHubSignature(rawBody, signatureHeader) {
  if (!GITHUB_WEBHOOK_SECRET || !signatureHeader) return false;
  const expected =
    'sha256=' +
    crypto.createHmac('sha256', GITHUB_WEBHOOK_SECRET).update(rawBody, 'utf8').digest('hex');
  const sigBuf = Buffer.from(signatureHeader);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

function triggerGitHubDeploy() {
  if (deployInProgress) {
    return { started: false, message: 'A deployment is already running.' };
  }
  deployInProgress = true;
  lastDeployLog = {
    status: 'running',
    time: new Date().toISOString(),
    message: 'Pulling latest code from GitHub main and rebuilding...',
  };

  const cmd =
    'PREV_HEAD=$(git rev-parse HEAD) && git fetch origin main && git reset --hard origin/main && (if [ ! -d node_modules ] || git diff --name-only "$PREV_HEAD" HEAD | grep -q "package.json"; then npm install --no-audit --no-fund; fi) && npm run build && (if command -v go >/dev/null 2>&1 && [ -f server/mt5-direct/main.go ] && { [ ! -f /usr/local/bin/nexa-mt5-direct ] || [ -n "$(find server/mt5-direct -name "*.go" -newer /usr/local/bin/nexa-mt5-direct 2>/dev/null)" ]; }; then cd server/mt5-direct && HOME=/root GOPATH=/root/go GOCACHE=/root/.cache/go-build go mod tidy && HOME=/root GOPATH=/root/go GOCACHE=/root/.cache/go-build CGO_ENABLED=0 go build -ldflags="-s -w" -o /usr/local/bin/nexa-mt5-direct . && (systemctl restart nexacopier-mt5-direct || true); fi) && (systemctl restart nexacopier-api || true)';

  exec(cmd, { cwd: ROOT_DIR, maxBuffer: 10 * 1024 * 1024 }, (err, stdout, stderr) => {
    deployInProgress = false;
    if (err) {
      lastDeployLog = {
        status: 'error',
        time: new Date().toISOString(),
        message: (stderr || err.message || 'Deploy failed').slice(-500),
      };
      console.error('[NexaCopier Deploy] Error:', lastDeployLog.message);
    } else {
      lastDeployLog = {
        status: 'success',
        time: new Date().toISOString(),
        message: (stdout || 'Deployed cleanly from GitHub main.').slice(-500),
      };
      console.log('[NexaCopier Deploy] Success:', lastDeployLog.time);
    }
  });

  return { started: true, message: 'Deployment started from GitHub main.' };
}

function slugify(text) {
  return (
    String(text || '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || `post-${Date.now()}`
  );
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    return sendJson(res, 204, {});
  }

  const url = new URL(req.url || '/', `http://localhost:${PORT}`);
  const pathname = url.pathname.replace(/\/+$/, '') || '/';
  const method = req.method || 'GET';

  // Auto-invalidate RAM public content cache whenever Admin CMS mutates settings, pricing, FAQs, or blog
  if (pathname.startsWith('/api/admin/') && method !== 'GET') {
    res.on('finish', () => invalidatePublicContentCache());
  }

  try {
    const db = loadDb();
    const metaApiToken = db.settings?.metaApiToken || process.env.METAAPI_TOKEN || '';

    // Health check
    if (pathname === '/api/health' && method === 'GET') {
      const directHealth = await getDirectMt5Health();
      return sendJson(res, 200, {
        ok: true,
        service: 'NexaCopier Backend API',
        port: PORT,
        database: getDbEngineName(),
        directMt5Engine: directHealth.ok ? 'ready' : 'not-running',
        activeDirectSessions: directHealth.activeSessions,
        directEngineRamMb: directHealth.memAllocMb,
        vpsMt5Engine: isVpsMt5EngineReady() ? 'ready' : 'not-installed',
        vpsMt4Engine: isVpsMt4EngineReady() ? 'ready' : 'not-installed',
        activeVpsNodes: getActiveVpsNodesCount(),
        mt5CloudBridge: metaApiToken ? 'live-metaapi' : 'sandbox-ready',
        deploy: lastDeployLog,
      });
    }

    // Live Broker Server Search (200+ popular MT4/MT5 brokers + MetaApi global lookup)
    if (pathname === '/api/brokers/servers' && method === 'GET') {
      const platform = url.searchParams.get('platform') || 'mt5';
      const query = url.searchParams.get('query') || '';
      const items = await searchBrokerServers({ metaApiToken, platform, query });
      return sendJson(res, 200, {
        ok: true,
        items,
        servers: items.map((i) => i.server),
      });
    }

    // =================================================================
    // LIVE TRADINGVIEW WEBHOOK MASTER ENDPOINT (TV Alert -> All Slaves)
    // =================================================================
    if (pathname.startsWith('/api/webhooks/tradingview/') && method === 'POST') {
      const tvToken = decodeURIComponent(pathname.replace('/api/webhooks/tradingview/', '')).trim();
      const masterAcc = db.accounts.find((a) => a.eaToken === tvToken && a.role === 'Master');
      if (!masterAcc) {
        return sendJson(res, 401, { ok: false, error: 'Invalid TradingView Master webhook token.' });
      }
      if (!masterAcc.enabled) {
        return sendJson(res, 200, { ok: true, skipped: true, reason: 'TradingView Master is paused.' });
      }

      const rawText = await readRawBody(req);
      let body = {};
      try {
        body = rawText ? JSON.parse(rawText) : {};
      } catch {
        const parts = rawText.trim().split(/\s+/);
        body = { action: parts[0] || '', symbol: parts[1] || '', lots: parts[2] || 0.01 };
      }

      const rawAction = String(
        body.action || body.side || body.order || body.market_position || ''
      )
        .trim()
        .toLowerCase();
      const symbol = String(body.symbol || body.ticker || 'EURUSD').trim();
      const lots = Math.max(0.01, Number(body.lots || body.qty || body.contracts || 0.01) || 0.01);
      const price = Number(body.price || body.close || 0) || 0;
      const sl = Number(body.sl || body.stopLoss || 0) || 0;
      const tp = Number(body.tp || body.takeProfit || 0) || 0;

      if (['close', 'exit', 'flat', 'flatten', 'close_all'].includes(rawAction)) {
        fanOutMasterClose(db, masterAcc, { ticket: '', symbol, side: '', lots });
      } else if (['buy', 'long', 'sell', 'short'].includes(rawAction)) {
        const side = rawAction === 'sell' || rawAction === 'short' ? 'SELL' : 'BUY';
        fanOutMasterOpen(
          db,
          masterAcc,
          {
            ticket: `tv-${Date.now()}`,
            symbol,
            side,
            lots,
            openPrice: price,
            sl,
            tp,
            profit: 0,
          },
          6
        );
      } else {
        return sendJson(res, 400, {
          ok: false,
          error: 'TradingView alert JSON must specify action: "buy", "sell", or "close".',
        });
      }

      masterAcc.status = 'Connected';
      masterAcc.lastHeartbeatAt = new Date().toISOString();
      masterAcc.lastSyncNote = `Live TV Alert: ${rawAction.toUpperCase()} ${symbol} (${new Date().toISOString().slice(11, 19)} UTC)`;
      saveDb(db);
      return sendJson(res, 200, {
        ok: true,
        replicatedToSlaves: getLinkedSlavesForMaster(db, masterAcc).length,
      });
    }

    // =================================================================
    // UNIVERSAL NEXACOPIER BRIDGE API (cTrader, NinjaTrader, Fortex, LMAX, MT4/MT5)
    // =================================================================
    if (pathname === '/api/ea/heartbeat' && method === 'POST') {
      const body = await readBody(req);
      const eaToken = String(body.eaToken || '').trim();
      if (!eaToken) {
        return sendJson(res, 400, { ok: false, error: 'Missing eaToken' });
      }

      const acc = db.accounts.find((a) => a.eaToken === eaToken);
      if (!acc) {
        return sendJson(res, 401, { ok: false, error: 'Invalid AccountToken' });
      }

      const incomingPositions = Array.isArray(body.positions) ? body.positions : [];
      const prevPositions = Array.isArray(acc.livePositions) ? acc.livePositions : [];
      const hadInitialSync = Boolean(acc.lastHeartbeatAt);

      acc.balance = Number(body.balance ?? acc.balance ?? 0);
      acc.equity = Number(body.equity ?? acc.equity ?? 0);
      acc.freeMargin = Number(body.freeMargin ?? acc.freeMargin ?? 0);
      acc.currency = String(body.currency || acc.currency || 'USD');
      acc.openTrades = Number(body.openTrades ?? incomingPositions.length);
      if (body.server) acc.brokerServer = String(body.server);
      if (body.loginId) acc.loginId = String(body.loginId);
      acc.status = acc.enabled ? 'Connected' : 'Inactive';
      acc.lastHeartbeatAt = new Date().toISOString();
      acc.lastSyncNote = `Bridge live (${acc.platform}) • ${new Date().toISOString().slice(11, 19)} UTC`;

      let ordersMutated = false;

      if (acc.role === 'Master' && acc.enabled && hadInitialSync) {
        const prevTickets = new Set(prevPositions.map((p) => String(p.ticket)));
        const currTickets = new Set(incomingPositions.map((p) => String(p.ticket)));

        for (const pos of incomingPositions) {
          if (!prevTickets.has(String(pos.ticket))) {
            ordersMutated = true;
            fanOutMasterOpen(db, acc, pos, 8);
          }
        }

        for (const oldPos of prevPositions) {
          if (!currTickets.has(String(oldPos.ticket))) {
            ordersMutated = true;
            fanOutMasterClose(db, acc, oldPos);
          }
        }
      }

      acc.livePositions = incomingPositions;
      // Trim orders log to last 200 entries
      if (db.orders.length > 5000) db.orders = db.orders.slice(0, 5000);

      // Collect pending commands if this is a Slave EA
      const commands =
        acc.role === 'Slave' && acc.enabled
          ? db.eaCommands.filter((c) => c.slaveAccountId === acc.id && c.status === 'PENDING')
          : [];

      if (ordersMutated) {
        saveDb(db);
      } else {
        saveDbDebounced(db);
      }
      return sendJson(res, 200, {
        ok: true,
        role: acc.role,
        accountId: acc.id,
        commands,
      });
    }

    if (pathname === '/api/ea/ack' && method === 'POST') {
      const body = await readBody(req);
      const eaToken = String(body.eaToken || '').trim();
      const commandId = String(body.commandId || '').trim();
      const acc = db.accounts.find((a) => a.eaToken === eaToken);
      if (!acc) return sendJson(res, 401, { ok: false, error: 'Invalid AccountToken' });

      const cmd = db.eaCommands.find((c) => c.id === commandId && c.slaveAccountId === acc.id);
      if (cmd) {
        cmd.status = body.ok ? 'DONE' : 'FAILED';
        cmd.resultMessage = String(body.message || '');
      }
      const ord = db.orders.find((o) => o.commandId === commandId);
      if (ord) {
        ord.status = body.ok ? (cmd?.type === 'CLOSE' ? 'Closed' : 'Filled') : 'Failed';
      }
      saveDb(db);
      return sendJson(res, 200, { ok: true });
    }

    // =================================================================
    // USER EMAIL AUTH + 7-DAY FREE TRIAL (NO PAYMENT REQUIRED)
    // =================================================================
    if (pathname === '/api/auth/register' && method === 'POST') {
      const body = await readBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const name = String(body.name || email.split('@')[0] || 'Trader').trim();
      const selectedPlan = String(body.plan || 'Pro Trader');

      if (!email || !email.includes('@')) {
        return sendJson(res, 400, { ok: false, error: 'Please enter a valid email address.' });
      }
      if (password.length < 6) {
        return sendJson(res, 400, {
          ok: false,
          error: 'Password must be at least 6 characters long.',
        });
      }

      const existing = db.users.find((u) => u.email.toLowerCase() === email);
      if (existing) {
        return sendJson(res, 409, {
          ok: false,
          error: 'An account with this email already exists. Please sign in instead.',
        });
      }

      const trialDays = Number(db.settings?.trialDays) || 7;
      const now = Date.now();
      const trialEndsAt = new Date(now + trialDays * 24 * 60 * 60 * 1000).toISOString();
      const planLimits = { Starter: 2, 'Pro Trader': 10, 'Prop Firm Scale': 30 };

      const newUser = {
        id: `usr-${Date.now()}`,
        name,
        email,
        passwordHash: hashPassword(password),
        plan: planLimits[selectedPlan] ? selectedPlan : 'Pro Trader',
        billing: `${trialDays}-Day Free Trial`,
        status: 'Trial',
        paymentRequired: false,
        trialStartedAt: new Date(now).toISOString(),
        trialEndsAt,
        accountsUsed: 0,
        accountsLimit: TRIAL_ACCOUNTS_LIMIT,
        joinedAt: new Date(now).toISOString().slice(0, 10),
        mrr: 0,
      };

      db.users.unshift(newUser);
      saveDb(db);

      const token = createUserToken(newUser.id, newUser.email);
      return sendJson(res, 201, {
        ok: true,
        token,
        user: sanitizeUser(newUser),
        message: `Welcome! Your ${trialDays}-day free trial is active with no payment required.`,
      });
    }

    if (pathname === '/api/auth/login' && method === 'POST') {
      const body = await readBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');

      const user = db.users.find((u) => u.email.toLowerCase() === email);
      if (!user) {
        return sendJson(res, 401, {
          ok: false,
          error: 'No account found with this email. Please register for your free 7-day trial.',
        });
      }
      if (user.status === 'Suspended') {
        return sendJson(res, 403, {
          ok: false,
          error: 'This account has been suspended. Please contact support.',
        });
      }
      // Allow seed users without passwordHash to set password on first login or reject wrong password
      if (user.passwordHash) {
        if (!verifyPassword(password, user.passwordHash)) {
          return sendJson(res, 401, { ok: false, error: 'Incorrect password.' });
        }
      } else if (password.length >= 6) {
        user.passwordHash = hashPassword(password);
        saveDb(db);
      } else {
        return sendJson(res, 401, { ok: false, error: 'Incorrect password.' });
      }

      const token = createUserToken(user.id, user.email);
      return sendJson(res, 200, {
        ok: true,
        token,
        user: sanitizeUser(user),
      });
    }

    // Forgot Password: Step 1 — Send 6-digit verification code to email
    if (pathname === '/api/auth/forgot-password' && method === 'POST') {
      const body = await readBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      if (!email || !email.includes('@')) {
        return sendJson(res, 400, { ok: false, error: 'Please enter a valid email address.' });
      }

      if (!isSmtpConfigured(db)) {
        return sendJson(res, 503, {
          ok: false,
          error:
            'Password reset emails are not configured yet. Please contact support@nexacopier.com (or configure SMTP in /admin → Settings).',
        });
      }

      const existingReset = passwordResetStore.get(email);
      if (existingReset && Date.now() - existingReset.sentAt < 45 * 1000) {
        const waitSec = Math.ceil((45 * 1000 - (Date.now() - existingReset.sentAt)) / 1000);
        return sendJson(res, 429, {
          ok: false,
          error: `Please wait ${waitSec}s before requesting another reset code.`,
        });
      }

      const user = db.users.find((u) => u.email.toLowerCase() === email);
      if (user) {
        const code = String(crypto.randomInt(100000, 1000000));
        const codeHash = crypto.createHash('sha256').update(`${email}:${code}`).digest('hex');
        try {
          await sendPasswordResetEmail(db, {
            toEmail: user.email,
            userName: user.name,
            code,
          });
          passwordResetStore.set(email, {
            codeHash,
            expiresAt: Date.now() + 15 * 60 * 1000,
            sentAt: Date.now(),
            attempts: 0,
          });
        } catch (err) {
          console.error('[SMTP] Forgot password send failed:', err?.message || err);
          return sendJson(res, 502, {
            ok: false,
            error: 'Could not send reset email right now. Please try again shortly or contact support.',
          });
        }
      }

      return sendJson(res, 200, {
        ok: true,
        message: 'If an account exists for that email, a 6-digit reset code has been sent to your inbox.',
      });
    }

    // Forgot Password: Step 2 — Verify 6-digit code & update password
    if (pathname === '/api/auth/reset-password' && method === 'POST') {
      const body = await readBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const code = String(body.code || '').replace(/\s+/g, '');
      const newPassword = String(body.newPassword || '');

      if (!email || !code || code.length !== 6) {
        return sendJson(res, 400, { ok: false, error: 'Please enter your email and the 6-digit reset code.' });
      }
      if (newPassword.length < 6) {
        return sendJson(res, 400, {
          ok: false,
          error: 'New password must be at least 6 characters long.',
        });
      }

      const record = passwordResetStore.get(email);
      if (!record || Date.now() > record.expiresAt) {
        passwordResetStore.delete(email);
        return sendJson(res, 400, {
          ok: false,
          error: 'Reset code expired or not found. Please request a new code.',
        });
      }

      if (record.attempts >= 5) {
        passwordResetStore.delete(email);
        return sendJson(res, 429, {
          ok: false,
          error: 'Too many invalid attempts. Please request a fresh reset code.',
        });
      }

      const candidateHash = crypto.createHash('sha256').update(`${email}:${code}`).digest('hex');
      if (candidateHash !== record.codeHash) {
        record.attempts += 1;
        return sendJson(res, 400, { ok: false, error: 'Invalid 6-digit reset code. Please check your email.' });
      }

      const user = db.users.find((u) => u.email.toLowerCase() === email);
      if (!user) {
        passwordResetStore.delete(email);
        return sendJson(res, 404, { ok: false, error: 'Account not found.' });
      }

      user.passwordHash = hashPassword(newPassword);
      saveDb(db);
      passwordResetStore.delete(email);

      const token = createUserToken(user.id, user.email);
      return sendJson(res, 200, {
        ok: true,
        token,
        user: sanitizeUser(user),
        message: 'Password reset successful! Signing you in...',
      });
    }

    // Admin SMTP Test Endpoint
    if (pathname === '/api/admin/smtp-test' && method === 'POST') {
      if (!isAdminAuthorized(req, db)) {
        return sendJson(res, 401, { ok: false, error: 'Admin authentication required.' });
      }
      const body = await readBody(req);
      const toEmail = String(
        body.toEmail || db.settings?.supportEmail || db.settings?.adminEmail || ''
      ).trim();
      if (!toEmail || !toEmail.includes('@')) {
        return sendJson(res, 400, { ok: false, error: 'Please provide a valid recipient email.' });
      }
      try {
        await sendTestSmtpEmail(db, toEmail);
        return sendJson(res, 200, {
          ok: true,
          message: `Test email sent successfully to ${toEmail}!`,
        });
      } catch (err) {
        return sendJson(res, 400, {
          ok: false,
          error: err?.message || 'SMTP test failed. Check your host, port, username, and password.',
        });
      }
    }

    if (pathname === '/api/auth/me' && method === 'GET') {
      const user = getAuthenticatedUser(req, db);
      if (!user) {
        return sendJson(res, 401, { ok: false, error: 'Not authenticated' });
      }
      return sendJson(res, 200, {
        ok: true,
        user: sanitizeUser(user),
        mt5BridgeConfigured: Boolean(metaApiToken),
      });
    }

    if (pathname === '/api/auth/plan' && method === 'POST') {
      const user = getAuthenticatedUser(req, db);
      if (!user) {
        return sendJson(res, 401, { ok: false, error: 'Not authenticated' });
      }
      const body = await readBody(req);
      const nextPlan = String(body.plan || 'Pro Trader');
      const planLimits = { Starter: 2, 'Pro Trader': 10, 'Prop Firm Scale': 30 };
      if (planLimits[nextPlan]) {
        user.plan = nextPlan;
        user.accountsLimit =
          user.status === 'Trial' ? TRIAL_ACCOUNTS_LIMIT : planLimits[nextPlan];
        saveDb(db);
      }
      return sendJson(res, 200, {
        ok: true,
        user: sanitizeUser(user),
      });
    }

    // =================================================================
    // PAYMENT GATEWAYS: PAYPAL ORDERS v2 (LIVE/SANDBOX) + STRIPE-READY
    // =================================================================
    if (pathname === '/api/payments/config' && method === 'GET') {
      const pp = resolvePayPalConfig(db.settings);
      return sendJson(res, 200, {
        ok: true,
        paypalEnabled: pp.enabled,
        paypalClientId: pp.enabled ? pp.clientId : '',
        paypalMode: pp.mode,
        stripeEnabled: Boolean(db.settings?.stripePublishableKey && db.settings?.stripeSecretKey),
        plans: PLAN_CATALOG,
      });
    }

    if (pathname === '/api/payments/paypal/create-order' && method === 'POST') {
      const user = getAuthenticatedUser(req, db);
      if (!user) {
        return sendJson(res, 401, { ok: false, error: 'Please sign in before upgrading your plan.' });
      }
      const pp = resolvePayPalConfig(db.settings);
      if (!pp.enabled) {
        return sendJson(res, 400, {
          ok: false,
          error: 'PayPal is not configured yet. Add your PayPal Client ID and Secret in /admin → Settings.',
        });
      }
      const body = await readBody(req);
      const planName = String(body.plan || 'Pro Trader');
      const billingCycle = body.billingCycle === 'annual' ? 'annual' : 'monthly';
      const origin = req.headers.origin || 'https://nexacopier.com';
      const order = await createPayPalOrder({
        config: pp,
        planName,
        billingCycle,
        userEmail: user.email,
        returnUrl: `${origin}/cockpit?paypal=success`,
        cancelUrl: `${origin}/cockpit?paypal=cancel`,
      });
      return sendJson(res, 200, { ok: true, ...order });
    }

    if (pathname === '/api/payments/paypal/capture-order' && method === 'POST') {
      const user = getAuthenticatedUser(req, db);
      if (!user) {
        return sendJson(res, 401, { ok: false, error: 'Unauthorized' });
      }
      const pp = resolvePayPalConfig(db.settings);
      if (!pp.enabled) {
        return sendJson(res, 400, { ok: false, error: 'PayPal is not configured.' });
      }
      const body = await readBody(req);
      const orderId = String(body.orderId || '').trim();
      if (!orderId) {
        return sendJson(res, 400, { ok: false, error: 'Missing PayPal orderId.' });
      }

      const captured = await capturePayPalOrder({ config: pp, orderId });
      if (captured.status !== 'COMPLETED') {
        return sendJson(res, 400, {
          ok: false,
          error: `PayPal payment status is ${captured.status}. Please try again.`,
        });
      }

      const planKey = PLAN_CATALOG[captured.planName]
        ? captured.planName
        : PLAN_CATALOG[body.plan]
        ? body.plan
        : 'Pro Trader';
      const planSpec = PLAN_CATALOG[planKey];
      const isAnnual = captured.billingCycle === 'annual' || body.billingCycle === 'annual';

      user.plan = planSpec.name;
      user.status = 'Active';
      user.billing = isAnnual ? 'Annual (PayPal)' : 'Monthly (PayPal)';
      user.paymentRequired = false;
      user.accountsLimit = planSpec.accountsLimit;
      user.mrr = isAnnual ? Math.round(planSpec.annualUsd / 12) : planSpec.monthlyUsd;
      user.lastPaymentAt = new Date().toISOString();

      if (!Array.isArray(db.payments)) db.payments = [];
      db.payments.unshift({
        id: `pay-${Date.now()}`,
        gateway: 'PayPal',
        orderId: captured.orderId,
        captureId: captured.captureId,
        userId: user.id,
        userEmail: user.email,
        payerEmail: captured.payerEmail,
        plan: planSpec.name,
        billingCycle: isAnnual ? 'annual' : 'monthly',
        amountUsd: captured.amountUsd || (isAnnual ? planSpec.annualUsd : planSpec.monthlyUsd),
        currency: captured.currency || 'USD',
        status: 'Completed',
        createdAt: new Date().toISOString(),
      });
      if (db.payments.length > 200) db.payments = db.payments.slice(0, 200);

      saveDb(db);

      return sendJson(res, 200, {
        ok: true,
        user: sanitizeUser(user),
        payment: db.payments[0],
        message: `Payment successful! Upgraded to ${planSpec.name} (up to ${planSpec.accountsLimit} accounts).`,
      });
    }

    // =================================================================
    // AUTHENTICATED USER COCKPIT + REAL MT5 CLOUD CONNECTOR APIs
    // =================================================================
    if (pathname === '/api/cockpit' && method === 'GET') {
      const user = getAuthenticatedUser(req, db);
      if (!user) {
        return sendJson(res, 401, { ok: false, error: 'Please sign in to access your Cloud Cockpit.' });
      }
      let mutated = false;
      const userAccs = db.accounts.filter(
        (a) => a.ownerEmail.toLowerCase() === user.email.toLowerCase()
      );
      for (const a of userAccs) {
        if (!a.eaToken) {
          a.eaToken = `nx_ea_${crypto.randomBytes(10).toString('hex')}`;
          mutated = true;
        }
      }
      if (mutated) saveDb(db);

      const accounts = userAccs.map(sanitizeAccountForClient);
      const positions = [];
      for (const a of userAccs) {
        if (Array.isArray(a.livePositions)) {
          for (const p of a.livePositions) {
            positions.push({
              id: `${a.id}-${p.ticket}`,
              accountId: a.id,
              accountName: a.nickname,
              platform: a.platform,
              role: a.role,
              symbol: String(p.symbol || ''),
              side: p.side === 'SELL' ? 'SELL' : 'BUY',
              lots: Number(p.lots || 0),
              openPrice: roundPrice5(p.openPrice),
              currentPrice: roundPrice5(p.currentPrice || p.openPrice || 0),
              sl: roundPrice5(p.sl),
              tp: roundPrice5(p.tp),
              pnlUsd: Number(p.profit || 0),
              openedAt: 'Live EA',
            });
          }
        }
      }

      const orders = db.orders
        .filter(
          (o) =>
            o.ownerEmail &&
            o.ownerEmail.toLowerCase() === user.email.toLowerCase() &&
            o.status === 'Filled' &&
            !String(o.action || '').toUpperCase().startsWith('CLOSE')
        )
        .sort((a, b) => String(b.dateTime || '').localeCompare(String(a.dateTime || '')))
        .slice(0, 1000)
        .map((o) => ({
          ...o,
          price: roundPrice5(o.price),
        }));
      const copySettings = db.userCopySettings[user.id] || DEFAULT_COPY_SETTINGS;

      return sendJson(res, 200, {
        ok: true,
        user: sanitizeUser(user),
        accounts,
        positions,
        orders,
        copySettings,
        mt5BridgeConfigured: Boolean(metaApiToken),
      });
    }

    if (pathname === '/api/cockpit/accounts' && method === 'POST') {
      const user = getAuthenticatedUser(req, db);
      if (!user) {
        return sendJson(res, 401, { ok: false, error: 'Please sign in first.' });
      }

      const trialInfo = computeTrialInfo(user);
      if (trialInfo.trialExpired) {
        return sendJson(res, 403, {
          ok: false,
          error: 'Your 7-day free trial has ended. Please upgrade your plan to add more accounts.',
        });
      }

      const body = await readBody(req);
      const role = body.role === 'Master' ? 'Master' : 'Slave';

      const userAccounts = db.accounts.filter(
        (a) => a.ownerEmail.toLowerCase() === user.email.toLowerCase()
      );
      const effectiveLimit = trialInfo.isTrial
        ? TRIAL_ACCOUNTS_LIMIT
        : Number(user.accountsLimit || 15);

      if (trialInfo.isTrial) {
        const masterCount = userAccounts.filter((a) => a.role === 'Master').length;
        const slaveCount = userAccounts.filter((a) => a.role === 'Slave').length;

        if (role === 'Master' && masterCount >= 1) {
          return sendJson(res, 403, {
            ok: false,
            upgradeRequired: true,
            error:
              '7-Day Free Trial allows 1 Master and 1 Slave account (2 total). Upgrade your plan to add more Master accounts.',
          });
        }
        if (role === 'Slave' && slaveCount >= 1) {
          return sendJson(res, 403, {
            ok: false,
            upgradeRequired: true,
            error:
              '7-Day Free Trial allows 1 Master and 1 Slave account (2 total). Upgrade your plan to add more Slave accounts.',
          });
        }
      }

      if (userAccounts.length >= effectiveLimit) {
        return sendJson(res, 403, {
          ok: false,
          upgradeRequired: true,
          error: trialInfo.isTrial
            ? '7-Day Free Trial limit reached (2 accounts: 1 Master + 1 Slave). Upgrade your plan to connect more accounts.'
            : `Account limit reached (${effectiveLimit} accounts on ${user.plan}). Upgrade your plan to add more accounts.`,
        });
      }

      const platform = String(body.platform || 'MetaTrader 5');
      const isTradingView = platform.toLowerCase().includes('tradingview');
      const isBridgeOnlyPlatform =
        platform.toLowerCase().includes('ctrader') ||
        platform.toLowerCase().includes('ninjatrader') ||
        platform.toLowerCase().includes('fortex') ||
        platform.toLowerCase().includes('lmax') ||
        platform.toLowerCase().includes('fxcm');
      const brokerServer =
        String(body.brokerServer || '').trim() ||
        (isTradingView ? 'NexaCopier-Webhook-Bridge' : '');
      const loginId =
        String(body.loginId || '').trim() ||
        (isTradingView ? `TV-${Date.now().toString().slice(-6)}` : '');
      const password = String(body.password || '');
      const nickname =
        String(body.nickname || '').trim() || `${platform} ${role} #${loginId.slice(-4)}`;

      if (!loginId || !brokerServer || (!password && !isTradingView && !isBridgeOnlyPlatform)) {
        return sendJson(res, 400, {
          ok: false,
          error: 'Broker Server, Account Login, and Password are required.',
        });
      }

      const eaToken = `nx_ea_${crypto.randomBytes(10).toString('hex')}`;
      const accountId = `${role.toLowerCase()}-${Date.now()}`;
      const masterBinding =
        role === 'Master'
          ? { masterId: undefined, masterIds: [] }
          : normalizeSlaveMasterBinding(body, 'ALL', []);
      const parsedMult = Math.max(0.01, Number(body.multiplier) || 1.0);
      const parsedTemplate = body.template || `${parsedMult}x Lot Multiplier`;

      // Priority 1A: Ultra-Dense Direct Go MT5 Socket Engine (~2 MB RAM / ~0.03% CPU per account, 100-250+ accounts on KVM1, <2s login!)
      const isMetaTraderPlatform =
        platform.toLowerCase().includes('metatrader') ||
        platform.toLowerCase().includes('mt4') ||
        platform.toLowerCase().includes('mt5');
      const isExplicitMt5Server = /mt5/i.test(brokerServer);
      const autoDetectedMt4 =
        isMetaTraderPlatform &&
        !isExplicitMt5Server &&
        isVpsMt4EngineReady() &&
        hasMt4ServerFile(brokerServer);
      const isMt4 = isMetaTraderPlatform && (platform.toLowerCase().includes('4') || autoDetectedMt4);
      const isMt5 = isMetaTraderPlatform && !isMt4 && platform.toLowerCase().includes('5');
      const effectivePlatform = isMt4 ? 'MetaTrader 4' : platform;

      // Priority 0: Non-MT4/MT5 Multi-Platform Real Cloud & Bridge Engine
      // (DXtrade, TradeLocker, Tradovate, TradingView Webhook, cTrader, NinjaTrader 8, Fortex, LMAX, FXCM)
      if (!isMetaTraderPlatform) {
        try {
          const mpConn = await connectMultiPlatformAccount({
            platform,
            role,
            brokerServer,
            loginId,
            password,
            eaToken,
          });

          const newAcc = {
            id: accountId,
            ownerEmail: user.email,
            nickname,
            role,
            platform,
            brokerServer,
            loginId,
            eaToken,
            encryptedPassword: encryptSecret(password),
            currency: mpConn.currency || body.currency || 'USD',
            balance: Number(mpConn.balance || 0),
            credit: 0,
            equity: Number(mpConn.equity || 0),
            freeMargin: Number(mpConn.freeMargin || 0),
            openTrades: Number(mpConn.openTrades || 0),
            livePositions: Array.isArray(mpConn.positions) ? mpConn.positions : [],
            template: role === 'Master' ? undefined : parsedTemplate,
            multiplier: role === 'Master' ? undefined : parsedMult,
            masterId: masterBinding.masterId,
            masterIds: masterBinding.masterIds,
            platformMeta: mpConn.platformMeta || {},
            plan: user.status === 'Trial' ? '7-Day Free Trial' : user.plan,
            enabled: true,
            status: mpConn.status || (mpConn.connected ? 'Connected' : 'Connecting'),
            latencyMs: Number(mpConn.latencyMs || 12),
            connectionMode: mpConn.mode,
            lastHeartbeatAt: mpConn.connected ? new Date().toISOString() : null,
            lastSyncNote: mpConn.note,
            createdAt: new Date().toISOString(),
          };

          db.accounts.unshift(newAcc);
          user.accountsUsed = userAccounts.length + 1;
          saveDb(db);

          return sendJson(res, 201, {
            ok: true,
            account: sanitizeAccountForClient(newAcc),
            note: mpConn.note,
          });
        } catch (err) {
          return sendJson(res, 401, {
            ok: false,
            error: err?.message || `Failed to authenticate ${platform} account.`,
          });
        }
      }

      if (isMt5) {
        const directHealth = await getDirectMt5Health();
        if (directHealth.ok) {
          const directConn = await connectDirectMt5Account({
            accountId,
            loginId,
            password,
            brokerServer,
          });

          if (directConn.ok && directConn.state) {
            const st = directConn.state;
            const newAcc = {
              id: accountId,
              ownerEmail: user.email,
              nickname,
              role,
              platform: 'MetaTrader 5',
              brokerServer: st.server || brokerServer,
              loginId,
              eaToken,
              encryptedPassword: encryptSecret(password),
              currency: st.currency || body.currency || 'USD',
              balance: Number(st.balance || 0),
              credit: Number(st.credit || 0),
              equity: Number(st.equity || 0),
              freeMargin: Number(st.freeMargin || 0),
              openTrades: Number(st.openTrades || 0),
              livePositions: Array.isArray(st.positions) ? st.positions : [],
              template: role === 'Master' ? undefined : parsedTemplate,
              multiplier: role === 'Master' ? undefined : parsedMult,
              masterId: masterBinding.masterId,
              masterIds: masterBinding.masterIds,
              plan: user.status === 'Trial' ? '7-Day Free Trial' : user.plan,
              enabled: true,
              status: 'Connected',
              latencyMs: Math.max(4, Math.min(25, Math.round((directConn.latencyMs || 40) / 20))),
              connectionMode: 'nexadirect-go',
              lastHeartbeatAt: new Date().toISOString(),
              lastSyncNote: `Live MT5 Connected (${st.broker || brokerServer})`,
              createdAt: new Date().toISOString(),
            };

            db.accounts.unshift(newAcc);
            user.accountsUsed = userAccounts.length + 1;
            saveDb(db);

            const { encryptedPassword, ...safeAcc } = newAcc;
            return sendJson(res, 201, {
              ok: true,
              account: safeAcc,
              note: `Connected instantaneously to ${brokerServer} (${newAcc.currency} ${newAcc.balance.toFixed(2)}) via NexaDirect Socket Engine!`,
            });
          }

          if (directConn.authError) {
            return sendJson(res, 401, {
              ok: false,
              error: `Broker rejected login for ${loginId} on ${brokerServer}. Please double-check your Account Login ID, Password, and Server name.`,
            });
          }
          // Non-auth error (e.g., broker disables WebSocket protocol or custom MT4 server) -> seamlessly fall back to Wine v3.0 below!
        }
      }

      // Priority 1B: Self-hosted Headless MT4 & Fallback MT5 Wine v3.0 Engine (with ZSTD zram + KSM compression)
      if ((isMt5 && isVpsMt5EngineReady()) || (isMt4 && isVpsMt4EngineReady())) {
        const runner = isMt4
          ? startVpsMt4Node({
              accountId,
              loginId,
              password,
              brokerServer,
              eaToken,
            })
          : startVpsMt5Node({
              accountId,
              loginId,
              password,
              brokerServer,
              eaToken,
            });

        const newAcc = {
          id: accountId,
          ownerEmail: user.email,
          nickname,
          role,
          platform: effectivePlatform,
          brokerServer,
          loginId,
          eaToken,
          encryptedPassword: encryptSecret(password),
          currency: body.currency || 'USD',
          balance: 0,
          credit: 0,
          equity: 0,
          freeMargin: 0,
          openTrades: 0,
          livePositions: [],
          template: role === 'Master' ? undefined : parsedTemplate,
          multiplier: role === 'Master' ? undefined : parsedMult,
          masterId: masterBinding.masterId,
          masterIds: masterBinding.masterIds,
          plan: user.status === 'Trial' ? '7-Day Free Trial' : user.plan,
          enabled: true,
          status: 'Connecting',
          latencyMs: 9,
          connectionMode: 'nexacloud-vps',
          lastSyncNote: runner.started
            ? `Connecting to ${brokerServer} on NexaCloud VPS...`
            : runner.reason,
          createdAt: new Date().toISOString(),
        };

        db.accounts.unshift(newAcc);
        user.accountsUsed = userAccounts.length + 1;
        saveDb(db);

        const { encryptedPassword, ...safeAcc } = newAcc;
        return sendJson(res, 201, {
          ok: true,
          account: safeAcc,
          note: `Connecting ${loginId} (${brokerServer}) on NexaCloud — live balance will appear in ~10 seconds.`,
        });
      }

      // Priority 2: MetaApi Cloud Bridge (if funded token is configured) or Sandbox
      const cloudConn = await connectMtAccountCloud({
        metaApiToken,
        nickname,
        platform,
        loginId,
        password,
        brokerServer,
        role,
      });

      const newAcc = {
        id: accountId,
        ownerEmail: user.email,
        nickname,
        role,
        platform,
        brokerServer,
        loginId,
        eaToken,
        encryptedPassword: encryptSecret(password),
        currency: body.currency || cloudConn.currency || 'USD',
        balance: cloudConn.balance,
        credit: 0,
        equity: cloudConn.equity,
        freeMargin: cloudConn.freeMargin,
        openTrades: 0,
        livePositions: [],
        template: role === 'Master' ? undefined : body.template || '1.0x Lot Multiplier',
        multiplier: role === 'Master' ? undefined : Number(body.multiplier) || 1.0,
        masterId: role === 'Master' ? undefined : body.masterId || undefined,
        plan: user.status === 'Trial' ? '7-Day Free Trial' : user.plan,
        enabled: true,
        status: cloudConn.pending ? 'Connecting' : 'Connected',
        latencyMs: cloudConn.latencyMs,
        connectionMode: cloudConn.mode,
        metaApiAccountId: cloudConn.metaApiAccountId,
        metaApiRegion: cloudConn.metaApiRegion,
        lastSyncNote: cloudConn.note,
        createdAt: new Date().toISOString(),
      };

      db.accounts.unshift(newAcc);
      user.accountsUsed = userAccounts.length + 1;
      saveDb(db);

      // Kick off background MetaApi provisioning & live balance sync without blocking HTTP response
      if (cloudConn.mode === 'live-mt5-cloud') {
        const createdId = newAcc.id;
        finishProvisioningInBackground({
          metaApiToken,
          txId: cloudConn.metaApiTxId,
          payloadObj: cloudConn.payloadObj,
          initialAccountId: cloudConn.metaApiAccountId,
          onUpdate: (patch) => {
            const freshDb = loadDb();
            const target = freshDb.accounts.find((a) => a.id === createdId);
            if (target) {
              Object.assign(target, patch);
              saveDb(freshDb);
            }
          },
        });
      }

      const { encryptedPassword, ...safeAcc } = newAcc;
      return sendJson(res, 201, {
        ok: true,
        account: safeAcc,
        note: cloudConn.note,
      });
    }

    // Live Sync single MT5/MT4 account balance & positions
    if (pathname.startsWith('/api/cockpit/accounts/') && pathname.endsWith('/sync') && method === 'POST') {
      const user = getAuthenticatedUser(req, db);
      if (!user) return sendJson(res, 401, { ok: false, error: 'Unauthorized' });
      const parts = pathname.split('/');
      const accId = parts[parts.length - 2];
      const acc = db.accounts.find(
        (a) => a.id === accId && a.ownerEmail.toLowerCase() === user.email.toLowerCase()
      );
      if (!acc) return sendJson(res, 404, { ok: false, error: 'Account not found' });

      if (acc.connectionMode === 'nexadirect-go') {
        const directStates = await fetchAllDirectMt5States();
        const st = directStates?.[acc.id];
        if (st?.connected) {
          acc.balance = Number(st.balance ?? acc.balance);
          acc.credit = Number(st.credit ?? acc.credit);
          acc.equity = Number(st.equity ?? acc.equity);
          acc.freeMargin = Number(st.freeMargin ?? acc.freeMargin);
          acc.openTrades = Number(st.openTrades ?? 0);
          acc.livePositions = Array.isArray(st.positions) ? st.positions : [];
          acc.status = 'Connected';
          saveDb(db);
          return sendJson(res, 200, {
            ok: true,
            account: sanitizeAccountForClient(acc),
            liveSynced: true,
            positions: acc.livePositions,
          });
        }
      }

      if (acc.connectionMode === 'nexacloud-vps') {
        const st = readVpsNodeState(acc.id) || readVpsMt4NodeState(acc.id);
        if (st?.connected) {
          acc.balance = Number(st.balance ?? acc.balance);
          acc.equity = Number(st.equity ?? acc.equity);
          acc.freeMargin = Number(st.freeMargin ?? acc.freeMargin);
          acc.openTrades = Number(st.openTrades ?? 0);
          acc.livePositions = Array.isArray(st.positions) ? st.positions : [];
          acc.status = 'Connected';
          saveDb(db);
          return sendJson(res, 200, {
            ok: true,
            account: sanitizeAccountForClient(acc),
            liveSynced: true,
            positions: acc.livePositions,
          });
        }
      }

      if (acc.connectionMode === 'direct-platform-api') {
        const snap = await pollDirectPlatformAccount(acc, decryptSecret(acc.encryptedPassword));
        if (snap?.connected) {
          acc.balance = Number(snap.balance ?? acc.balance);
          acc.equity = Number(snap.equity ?? acc.equity);
          acc.freeMargin = Number(snap.freeMargin ?? acc.freeMargin);
          acc.openTrades = Array.isArray(snap.positions) ? snap.positions.length : acc.openTrades;
          acc.livePositions = Array.isArray(snap.positions) ? snap.positions : acc.livePositions;
          acc.status = 'Connected';
          saveDb(db);
          return sendJson(res, 200, {
            ok: true,
            account: sanitizeAccountForClient(acc),
            liveSynced: true,
            positions: acc.livePositions,
          });
        }
      }

      const live = await syncMtAccountLive({
        metaApiToken,
        metaApiAccountId: acc.metaApiAccountId,
        metaApiRegion: acc.metaApiRegion,
      });

      if (live?.region) {
        acc.metaApiRegion = live.region;
      }
      if (live?.info) {
        acc.balance = Number(live.info.balance ?? acc.balance);
        acc.equity = Number(live.info.equity ?? acc.equity);
        acc.freeMargin = Number(live.info.freeMargin ?? acc.freeMargin);
        acc.currency = live.info.currency || acc.currency || 'USD';
        acc.openTrades = live.positions.length;
        acc.status = 'Connected';
        saveDb(db);
      }

      return sendJson(res, 200, {
        ok: true,
        account: sanitizeAccountForClient(acc),
        liveSynced: Boolean(live?.info),
        connectionStatus: live?.connectionStatus || null,
        state: live?.state || null,
        positions: live?.positions || [],
      });
    }

    if (pathname.startsWith('/api/cockpit/accounts/') && (method === 'PATCH' || method === 'DELETE')) {
      const user = getAuthenticatedUser(req, db);
      if (!user) return sendJson(res, 401, { ok: false, error: 'Unauthorized' });
      const accId = pathname.split('/').pop();
      const idx = db.accounts.findIndex(
        (a) => a.id === accId && a.ownerEmail.toLowerCase() === user.email.toLowerCase()
      );
      if (idx === -1) return sendJson(res, 404, { ok: false, error: 'Account not found' });

      if (method === 'DELETE') {
        const removed = db.accounts[idx];
        await disconnectDirectMt5Account(removed.id);
        stopVpsMt5Node(removed.id, true);
        stopVpsMt4Node(removed.id, true);
        await removeMtAccountCloud({
          metaApiToken,
          metaApiAccountId: removed.metaApiAccountId,
        });
        db.accounts.splice(idx, 1);
        user.accountsUsed = db.accounts.filter(
          (a) => a.ownerEmail.toLowerCase() === user.email.toLowerCase()
        ).length;
        saveDb(db);
        return sendJson(res, 200, { ok: true });
      }

      const body = await readBody(req);
      const targetAcc = db.accounts[idx];
      const prevEnabled = Boolean(targetAcc.enabled);
      const nextEnabled = typeof body.enabled === 'boolean' ? body.enabled : prevEnabled;

      if (typeof body.enabled === 'boolean' && nextEnabled && computeTrialInfo(user).trialExpired) {
        return sendJson(res, 403, {
          ok: false,
          upgradeRequired: true,
          error: 'Your 7-day free trial has ended. Upgrade your plan to resume cloud trade copying.',
        });
      }

      const nextNickname =
        typeof body.nickname === 'string' && body.nickname.trim()
          ? body.nickname.trim()
          : targetAcc.nickname;
      const nextMultiplier =
        body.multiplier !== undefined
          ? Math.max(0.01, Number(body.multiplier) || 1.0)
          : targetAcc.multiplier;
      const nextTemplate =
        typeof body.template === 'string' && body.template.trim()
          ? body.template.trim()
          : body.multiplier !== undefined
          ? `${nextMultiplier}x Lot Multiplier`
          : targetAcc.template;

      const updatedBinding =
        targetAcc.role === 'Slave' &&
        (body.masterId !== undefined || Array.isArray(body.masterIds))
          ? normalizeSlaveMasterBinding(body, targetAcc.masterId, targetAcc.masterIds)
          : { masterId: targetAcc.masterId, masterIds: targetAcc.masterIds || [] };

      db.accounts[idx] = {
        ...targetAcc,
        nickname: nextNickname,
        enabled: nextEnabled,
        status:
          typeof body.enabled === 'boolean'
            ? nextEnabled
              ? targetAcc.connectionMode === 'tradingview-webhook' ||
                targetAcc.connectionMode === 'direct-platform-api'
                ? 'Connected'
                : 'Connecting'
              : 'Inactive'
            : targetAcc.status,
        multiplier: nextMultiplier,
        template: nextTemplate,
        masterId: targetAcc.role === 'Master' ? undefined : updatedBinding.masterId,
        masterIds: targetAcc.role === 'Master' ? [] : updatedBinding.masterIds,
      };

      // Hibernate Direct Socket / Wine process immediately when paused (0% CPU / 0 MB RAM); wake up when re-enabled
      const isLocalEngine =
        db.accounts[idx].connectionMode === 'nexacloud-vps' ||
        db.accounts[idx].connectionMode === 'nexadirect-go';

      if (isLocalEngine && prevEnabled !== nextEnabled) {
        if (!nextEnabled) {
          await disconnectDirectMt5Account(targetAcc.id);
          stopVpsMt5Node(targetAcc.id, false);
          stopVpsMt4Node(targetAcc.id, false);
          db.accounts[idx].lastSyncNote = 'Paused by user (Cloud session hibernated — 0% CPU)';
        } else {
          const plainPassword = decryptSecret(targetAcc.encryptedPassword);
          if (plainPassword) {
            const isMt4 = String(targetAcc.platform || '').toLowerCase().includes('4');
            if (!isMt4) {
              const directHealth = await getDirectMt5Health();
              if (directHealth.ok) {
                const directConn = await connectDirectMt5Account({
                  accountId: targetAcc.id,
                  loginId: targetAcc.loginId,
                  password: plainPassword,
                  brokerServer: targetAcc.brokerServer,
                });
                if (directConn.ok && directConn.state) {
                  const st = directConn.state;
                  db.accounts[idx].connectionMode = 'nexadirect-go';
                  db.accounts[idx].status = 'Connected';
                  db.accounts[idx].balance = Number(st.balance ?? db.accounts[idx].balance);
                  db.accounts[idx].equity = Number(st.equity ?? db.accounts[idx].equity);
                  db.accounts[idx].freeMargin = Number(st.freeMargin ?? db.accounts[idx].freeMargin);
                  db.accounts[idx].openTrades = Number(st.openTrades ?? 0);
                  db.accounts[idx].livePositions = Array.isArray(st.positions) ? st.positions : [];
                  db.accounts[idx].lastHeartbeatAt = new Date().toISOString();
                  db.accounts[idx].lastSyncNote = `Live MT5 Connected (${st.broker || targetAcc.brokerServer})`;
                } else if (!directConn.authError && isVpsMt5EngineReady()) {
                  db.accounts[idx].connectionMode = 'nexacloud-vps';
                  startVpsMt5Node({
                    accountId: targetAcc.id,
                    loginId: targetAcc.loginId,
                    password: plainPassword,
                    brokerServer: targetAcc.brokerServer,
                    eaToken: targetAcc.eaToken,
                  });
                  db.accounts[idx].lastSyncNote = `Waking cloud terminal for ${targetAcc.brokerServer}...`;
                }
              } else if (isVpsMt5EngineReady()) {
                db.accounts[idx].connectionMode = 'nexacloud-vps';
                startVpsMt5Node({
                  accountId: targetAcc.id,
                  loginId: targetAcc.loginId,
                  password: plainPassword,
                  brokerServer: targetAcc.brokerServer,
                  eaToken: targetAcc.eaToken,
                });
                db.accounts[idx].lastSyncNote = `Waking cloud terminal for ${targetAcc.brokerServer}...`;
              }
            } else if (isVpsMt4EngineReady()) {
              startVpsMt4Node({
                accountId: targetAcc.id,
                loginId: targetAcc.loginId,
                password: plainPassword,
                brokerServer: targetAcc.brokerServer,
                eaToken: targetAcc.eaToken,
              });
              db.accounts[idx].lastSyncNote = `Waking MT4 cloud terminal for ${targetAcc.brokerServer}...`;
            }
          }
        }
      }

      saveDb(db);
      return sendJson(res, 200, { ok: true, account: sanitizeAccountForClient(db.accounts[idx]) });
    }

    if (pathname === '/api/cockpit/settings' && method === 'PUT') {
      const user = getAuthenticatedUser(req, db);
      if (!user) return sendJson(res, 401, { ok: false, error: 'Unauthorized' });
      const body = await readBody(req);
      db.userCopySettings[user.id] = {
        ...(db.userCopySettings[user.id] || DEFAULT_COPY_SETTINGS),
        ...body,
      };
      saveDb(db);
      return sendJson(res, 200, { ok: true, copySettings: db.userCopySettings[user.id] });
    }

    // GitHub Push Webhook Auto-Deploy (HMAC-SHA256 verified)
    if (pathname === '/api/deploy' && method === 'POST') {
      const rawBody = await readRawBody(req);
      const signature = String(req.headers['x-hub-signature-256'] || '');
      const event = String(req.headers['x-github-event'] || '');

      if (!verifyGitHubSignature(rawBody, signature)) {
        return sendJson(res, 401, { ok: false, error: 'Invalid webhook signature' });
      }

      if (event === 'ping') {
        return sendJson(res, 200, { ok: true, event: 'ping', message: 'GitHub webhook connected!' });
      }

      let payload = {};
      try {
        payload = JSON.parse(rawBody || '{}');
      } catch {
        payload = {};
      }

      if (event === 'push' && payload.ref && payload.ref !== 'refs/heads/main') {
        return sendJson(res, 200, { ok: true, skipped: true, ref: payload.ref });
      }

      const result = triggerGitHubDeploy();
      return sendJson(res, 202, { ok: true, ...result });
    }

    // Admin Login (Authenticates against SQLite db.admins — no hardcoded default credentials)
    if (pathname === '/api/admin/login' && method === 'POST') {
      const body = await readBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');

      const teamAdmins = Array.isArray(db.admins) ? db.admins : [];
      const matched = teamAdmins.find((a) => String(a.email || '').toLowerCase() === email);
      if (matched && matched.passwordHash && verifyPassword(password, matched.passwordHash)) {
        const effectiveRole =
          email === PRIMARY_SUPER_ADMIN_EMAIL ? 'Super Admin' : matched.role || 'Admin';
        const token = createAdminToken(matched.email, effectiveRole);
        VALID_ADMIN_TOKENS.add(token);
        return sendJson(res, 200, {
          ok: true,
          token,
          admin: {
            id: matched.id,
            name: matched.name,
            email: matched.email,
            role: effectiveRole,
          },
        });
      }

      if (
        ENV_ADMIN_EMAIL &&
        ENV_ADMIN_PASSWORD &&
        email === ENV_ADMIN_EMAIL.toLowerCase() &&
        password === ENV_ADMIN_PASSWORD
      ) {
        const token = createAdminToken(ENV_ADMIN_EMAIL, 'Super Admin');
        VALID_ADMIN_TOKENS.add(token);
        return sendJson(res, 200, {
          ok: true,
          token,
          admin: { name: 'Super Admin', email: ENV_ADMIN_EMAIL, role: 'Super Admin' },
        });
      }

      return sendJson(res, 401, { ok: false, error: 'Invalid admin email or password.' });
    }

    // Public Bootstrap (used by homepage, pricing, blog, FAQs — RAM pre-gzipped cache + Cloudflare Edge CDN cache)
    if (pathname === '/api/public/content' && method === 'GET') {
      const isLite = url.searchParams.get('lite') === '1';
      const slot = isLite ? publicContentMemCache.lite : publicContentMemCache.full;
      const nowMs = Date.now();

      if (!slot.raw || nowMs - slot.ts > 15000) {
        const {
          metaApiToken: _hiddenMeta,
          paypalClientSecret: _hiddenPp,
          stripeSecretKey: _hiddenStripe,
          smtpPass: _hiddenSmtp,
          ...publicSettings
        } = db.settings || {};
        const publishedBlog = isLite
          ? []
          : (Array.isArray(db.blog) ? db.blog : []).filter((p) => p.status !== 'draft');
        const payloadObj = {
          settings: publicSettings,
          pricing: db.pricing,
          ...(isLite ? {} : { blog: publishedBlog }),
          pricingFaqs: db.pricingFaqs,
          generalFaqs: db.generalFaqs,
        };
        slot.raw = JSON.stringify(payloadObj);
        slot.gz = slot.raw.length > 512 ? zlib.gzipSync(Buffer.from(slot.raw, 'utf8')) : null;
        slot.ts = nowMs;
      }

      const acceptEnc = String(req.headers['accept-encoding'] || '');
      const headers = {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=30, stale-while-revalidate=300',
        'CDN-Cache-Control': 'public, max-age=120, stale-while-revalidate=3600',
        'Access-Control-Allow-Origin': '*',
      };
      if (acceptEnc.includes('gzip') && slot.gz) {
        res.writeHead(200, { ...headers, 'Content-Encoding': 'gzip', Vary: 'Accept-Encoding' });
        return res.end(slot.gz);
      }
      res.writeHead(200, headers);
      return res.end(slot.raw);
    }

    // Public Contact Inquiry Submission
    if (pathname === '/api/inquiries' && method === 'POST') {
      const body = await readBody(req);
      const inquiry = {
        id: `inq-${Date.now()}`,
        name: String(body.name || 'Anonymous'),
        phone: String(body.phone || ''),
        email: String(body.email || ''),
        subject: String(body.subject || 'General Inquiry'),
        message: String(body.message || ''),
        status: 'New',
        createdAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
        replies: [],
      };
      db.inquiries.unshift(inquiry);
      saveDb(db);
      if (isSmtpConfigured(db)) {
        sendNewInquiryAlertEmail(db, inquiry).catch((err) =>
          console.error('[SMTP] New inquiry alert failed:', err?.message || err)
        );
      }
      return sendJson(res, 201, { ok: true, inquiry });
    }

    // All /api/admin/* routes require admin token
    if (pathname.startsWith('/api/admin/')) {
      if (!isAdminAuthorized(req, db)) {
        return sendJson(res, 401, { ok: false, error: 'Unauthorized' });
      }

      if (pathname === '/api/admin/overview' && method === 'GET') {
        const totalMrr = db.users.reduce((sum, u) => sum + (Number(u.mrr) || 0), 0);
        return sendJson(res, 200, {
          stats: {
            totalUsers: db.users.length,
            activeUsers: db.users.filter((u) => u.status === 'Active').length,
            trialUsers: db.users.filter((u) => u.status === 'Trial').length,
            totalAccounts: db.accounts.length,
            connectedAccounts: db.accounts.filter((a) => a.status === 'Connected').length,
            newInquiries: db.inquiries.filter((i) => i.status === 'New').length,
            totalBlogPosts: db.blog.length,
            totalMrr,
          },
          ...db,
          users: db.users.map(sanitizeUser),
          accounts: db.accounts.map(({ encryptedPassword, ...safe }) => safe),
          admins: (Array.isArray(db.admins) ? db.admins : []).map(({ passwordHash, ...safe }) => safe),
          primaryAdminEmail: PRIMARY_SUPER_ADMIN_EMAIL,
        });
      }

      // Multi-Admin Management (Add / Update / Remove Admin Accounts)
      if (pathname === '/api/admin/admins' && method === 'POST') {
        const body = await readBody(req);
        const name = String(body.name || '').trim() || 'Team Admin';
        const email = String(body.email || '').trim().toLowerCase();
        const password = String(body.password || '');
        const role = ['Super Admin', 'Admin', 'Support Manager'].includes(body.role)
          ? body.role
          : 'Admin';

        if (!email || !email.includes('@')) {
          return sendJson(res, 400, { ok: false, error: 'Please enter a valid admin email address.' });
        }
        if (password.length < 6) {
          return sendJson(res, 400, { ok: false, error: 'Admin password must be at least 6 characters.' });
        }
        if (!Array.isArray(db.admins)) db.admins = [];
        if (db.admins.some((a) => String(a.email || '').toLowerCase() === email)) {
          return sendJson(res, 409, { ok: false, error: 'An admin with this email already exists.' });
        }

        const newAdmin = {
          id: `adm-${Date.now()}`,
          name,
          email,
          role: email === PRIMARY_SUPER_ADMIN_EMAIL ? 'Super Admin' : role,
          passwordHash: hashPassword(password),
          createdAt: new Date().toISOString().slice(0, 10),
        };
        db.admins.push(newAdmin);
        saveDb(db);
        const { passwordHash: _ph, ...safeAdmin } = newAdmin;
        return sendJson(res, 201, {
          ok: true,
          admin: safeAdmin,
          message: `Admin account created for ${email}!`,
        });
      }

      if (pathname.startsWith('/api/admin/admins/') && (method === 'PATCH' || method === 'DELETE')) {
        const id = pathname.split('/').pop();
        if (!Array.isArray(db.admins)) db.admins = [];
        const target = db.admins.find((a) => a.id === id);
        if (method === 'DELETE') {
          if (target && String(target.email || '').toLowerCase() === PRIMARY_SUPER_ADMIN_EMAIL) {
            return sendJson(res, 403, {
              ok: false,
              error: 'Primary Super Admin (paras88661@gmail.com) is protected and cannot be deleted.',
            });
          }
          db.admins = db.admins.filter((a) => a.id !== id);
          saveDb(db);
          return sendJson(res, 200, { ok: true, message: 'Admin removed.' });
        }
        const body = await readBody(req);
        db.admins = db.admins.map((a) => {
          if (a.id !== id) return a;
          const isPrimary = String(a.email || '').toLowerCase() === PRIMARY_SUPER_ADMIN_EMAIL;
          const updated = { ...a };
          if (body.name) updated.name = String(body.name).trim();
          if (body.role && !isPrimary) updated.role = String(body.role);
          if (isPrimary) updated.role = 'Super Admin';
          if (body.password && String(body.password).length >= 6) {
            updated.passwordHash = hashPassword(String(body.password));
          }
          return updated;
        });
        saveDb(db);
        return sendJson(res, 200, { ok: true, message: 'Admin updated.' });
      }

      if (pathname === '/api/admin/users' && method === 'POST') {
        const body = await readBody(req);
        const email = String(body.email || '').trim().toLowerCase();
        if (!email || !email.includes('@')) {
          return sendJson(res, 400, { ok: false, error: 'Please enter a valid email address.' });
        }
        if (db.users.some((u) => String(u.email || '').toLowerCase() === email)) {
          return sendJson(res, 409, {
            ok: false,
            error: 'A user with this email already exists. Click their account in Users to grant VIP Free access.',
          });
        }

        const planLimits = {
          'VIP Free Lifetime': 30,
          Starter: 2,
          'Pro Trader': 10,
          'Prop Firm Scale': 30,
        };
        const planMrr = {
          'VIP Free Lifetime': 0,
          Starter: 19,
          'Pro Trader': 49,
          'Prop Firm Scale': 99,
        };
        const plan = body.plan || 'VIP Free Lifetime';
        const isVipFree = plan === 'VIP Free Lifetime';
        const status = isVipFree ? 'Active' : body.status || 'Active';
        const customLimit = Number(body.accountsLimit);
        const rawPass = String(body.password || '');

        const user = {
          id: `usr-${Date.now()}`,
          name: String(body.name || email.split('@')[0] || 'VIP Trader').trim(),
          email,
          passwordHash: rawPass.length >= 6 ? hashPassword(rawPass) : null,
          plan,
          billing: isVipFree ? 'Free Lifetime ($0)' : body.billing || 'Monthly',
          status,
          paymentRequired: false,
          trialStartedAt: null,
          trialEndsAt: null,
          accountsUsed: Number(body.accountsUsed) || 0,
          accountsLimit: customLimit > 0 ? customLimit : planLimits[plan] || 10,
          joinedAt: new Date().toISOString().slice(0, 10),
          mrr: isVipFree ? 0 : status === 'Active' ? planMrr[plan] ?? 0 : 0,
        };
        db.users.unshift(user);
        saveDb(db);
        return sendJson(res, 201, { ok: true, user: sanitizeUser(user) });
      }

      if (pathname.startsWith('/api/admin/users/') && (method === 'PATCH' || method === 'DELETE')) {
        const id = pathname.split('/').pop();
        if (method === 'DELETE') {
          const targetUser = db.users.find((u) => u.id === id);
          if (targetUser) {
            const userEmailLower = String(targetUser.email || '').toLowerCase();
            const ownedAccs = db.accounts.filter(
              (a) => String(a.ownerEmail || '').toLowerCase() === userEmailLower
            );
            for (const a of ownedAccs) {
              disconnectDirectMt5Account(a.id).catch(() => {});
              stopVpsMt5Node(a.id, true);
              stopVpsMt4Node(a.id, true);
              removeMtAccountCloud({ metaApiToken, metaApiAccountId: a.metaApiAccountId }).catch(() => {});
            }
            db.accounts = db.accounts.filter(
              (a) => String(a.ownerEmail || '').toLowerCase() !== userEmailLower
            );
          }
          db.users = db.users.filter((u) => u.id !== id);
          saveDb(db);
          return sendJson(res, 200, { ok: true });
        }
        const body = await readBody(req);
        const planLimits = {
          'VIP Free Lifetime': 30,
          Starter: 2,
          'Pro Trader': 10,
          'Prop Firm Scale': 30,
        };
        const planMrr = {
          'VIP Free Lifetime': 0,
          Starter: 19,
          'Pro Trader': 49,
          'Prop Firm Scale': 99,
        };
        db.users = db.users.map((u) => {
          if (u.id !== id) return u;
          const nextPlan = body.plan || u.plan;
          const isVipFree = nextPlan === 'VIP Free Lifetime';
          const nextStatus = isVipFree ? 'Active' : body.status || u.status;
          const customLimit =
            body.accountsLimit !== undefined ? Number(body.accountsLimit) : null;
          const { password: rawPassword, ...safePatch } = body;

          const updated = {
            ...u,
            ...safePatch,
            plan: nextPlan,
            status: nextStatus,
            billing: isVipFree
              ? 'Free Lifetime ($0)'
              : body.billing || (u.billing === 'Free Lifetime ($0)' ? 'Monthly' : u.billing),
            paymentRequired: isVipFree ? false : Boolean(u.paymentRequired),
            trialEndsAt: isVipFree ? null : u.trialEndsAt,
            accountsLimit:
              customLimit && customLimit > 0
                ? customLimit
                : body.plan
                ? planLimits[nextPlan] || u.accountsLimit
                : u.accountsLimit,
            mrr: isVipFree ? 0 : nextStatus === 'Active' ? planMrr[nextPlan] ?? u.mrr : 0,
          };

          if (rawPassword && String(rawPassword).length >= 6) {
            updated.passwordHash = hashPassword(String(rawPassword));
          }
          return updated;
        });
        saveDb(db);
        return sendJson(res, 200, { ok: true });
      }

      if (pathname.startsWith('/api/admin/accounts/') && (method === 'PATCH' || method === 'DELETE')) {
        const id = pathname.split('/').pop();
        if (method === 'DELETE') {
          const removed = db.accounts.find((a) => a.id === id);
          disconnectDirectMt5Account(id).catch(() => {});
          stopVpsMt5Node(id, true);
          stopVpsMt4Node(id, true);
          if (removed?.metaApiAccountId) {
            removeMtAccountCloud({ metaApiToken, metaApiAccountId: removed.metaApiAccountId }).catch(() => {});
          }
          db.accounts = db.accounts.filter((a) => a.id !== id);
          saveDb(db);
          return sendJson(res, 200, { ok: true });
        }
        const body = await readBody(req);
        db.accounts = db.accounts.map((a) => (a.id === id ? { ...a, ...body } : a));
        saveDb(db);
        return sendJson(res, 200, { ok: true });
      }

      if (pathname === '/api/admin/pricing' && method === 'PUT') {
        const body = await readBody(req);
        if (Array.isArray(body.pricing)) {
          db.pricing = body.pricing;
          saveDb(db);
          return sendJson(res, 200, { ok: true, pricing: db.pricing });
        }
        return sendJson(res, 400, { ok: false, error: 'Invalid pricing array' });
      }

      if (pathname === '/api/admin/blog/upload-banner' && method === 'POST') {
        const body = await readBody(req);
        const dataUrl = String(body.dataUrl || '');
        const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/i);
        if (!match) {
          return sendJson(res, 400, {
            ok: false,
            error: 'Please upload a valid PNG, JPG, or WebP banner image.',
          });
        }
        const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
        const buf = Buffer.from(match[2], 'base64');
        if (buf.length > 5 * 1024 * 1024) {
          return sendJson(res, 400, { ok: false, error: 'Banner image must be under 5 MB.' });
        }
        const safeBase = slugify(body.name || 'blog-banner').slice(0, 42);
        const fileName = `${safeBase}-${Date.now().toString().slice(-6)}.${ext}`;
        const pubBlogDir = path.join(ROOT_DIR, 'public', 'blog');
        const distBlogDir = path.join(ROOT_DIR, 'dist', 'blog');
        fs.mkdirSync(pubBlogDir, { recursive: true });
        fs.writeFileSync(path.join(pubBlogDir, fileName), buf);
        if (fs.existsSync(path.join(ROOT_DIR, 'dist'))) {
          fs.mkdirSync(distBlogDir, { recursive: true });
          fs.writeFileSync(path.join(distBlogDir, fileName), buf);
        }
        return sendJson(res, 200, {
          ok: true,
          bannerUrl: `/blog/${fileName}`,
          message: 'Custom blog banner uploaded!',
        });
      }

      if (pathname === '/api/admin/blog' && method === 'POST') {
        const body = await readBody(req);
        const slug = slugify(body.slug || body.title);
        const status = body.status === 'draft' ? 'draft' : 'published';
        const formattedDate =
          status === 'draft'
            ? 'Draft • Ready to Publish'
            : new Date().toLocaleDateString('en-US', {
                month: 'long',
                day: 'numeric',
                year: 'numeric',
              });
        const post = {
          slug,
          status,
          tag: String(body.tag || 'Guides'),
          title: String(body.title || 'Untitled Guide'),
          seoTitle: body.seoTitle ? String(body.seoTitle).trim() : undefined,
          metaDescription: String(body.metaDescription || body.excerpt || ''),
          focusKeyword: body.focusKeyword ? String(body.focusKeyword).trim() : undefined,
          bannerImage: body.bannerImage
            ? String(body.bannerImage).trim()
            : '/blog/best-mt5-trade-copier-2027.webp',
          bannerAlt: String(body.bannerAlt || body.title || 'NexaCopier Guide'),
          readTime: String(body.readTime || '5 min read'),
          date: formattedDate,
          author: String(body.author || 'NexaCopier Team'),
          excerpt: String(body.excerpt || ''),
          sections: Array.isArray(body.sections)
            ? body.sections
            : [
                {
                  heading: 'Overview',
                  paragraphs: String(body.content || '')
                    .split('\n\n')
                    .map((p) => p.trim())
                    .filter(Boolean),
                },
              ],
          takeaways: Array.isArray(body.takeaways)
            ? body.takeaways
            : ['100% Cloud-hosted zero-VPS trade copying.'],
          faqs: Array.isArray(body.faqs) ? body.faqs : [],
        };
        db.blog = [post, ...db.blog.filter((p) => p.slug !== slug)];
        saveDb(db);
        rebuildPublishedBlogSeoArtifacts(db.blog);
        if (status === 'published') {
          pingIndexNowForBlogSlug(post.slug);
        }
        return sendJson(res, 201, { ok: true, post });
      }

      if (pathname.startsWith('/api/admin/blog/') && method === 'PATCH') {
        const currentSlug = decodeURIComponent(pathname.replace('/api/admin/blog/', ''));
        const idx = db.blog.findIndex((p) => p.slug === currentSlug);
        if (idx === -1) {
          return sendJson(res, 404, { ok: false, error: 'Blog post not found.' });
        }
        const body = await readBody(req);
        const existing = db.blog[idx];
        const prevStatus = existing.status || 'published';
        const nextStatus =
          body.status === 'draft'
            ? 'draft'
            : body.status === 'published'
            ? 'published'
            : prevStatus;
        const nextSlug = body.newSlug ? slugify(body.newSlug) : existing.slug;

        let nextDate = body.date !== undefined ? String(body.date) : existing.date;
        if (prevStatus === 'draft' && nextStatus === 'published') {
          nextDate = new Date().toLocaleDateString('en-US', {
            month: 'long',
            day: 'numeric',
            year: 'numeric',
          });
        } else if (nextStatus === 'draft' && !String(nextDate || '').includes('Draft')) {
          nextDate = 'Draft • Ready to Publish';
        }

        const updatedPost = {
          ...existing,
          slug: nextSlug,
          status: nextStatus,
          title: body.title !== undefined ? String(body.title).trim() : existing.title,
          seoTitle:
            body.seoTitle !== undefined
              ? String(body.seoTitle).trim() || undefined
              : existing.seoTitle,
          tag: body.tag !== undefined ? String(body.tag).trim() : existing.tag,
          readTime: body.readTime !== undefined ? String(body.readTime).trim() : existing.readTime,
          date: nextDate,
          author: body.author !== undefined ? String(body.author).trim() : existing.author,
          metaDescription:
            body.metaDescription !== undefined
              ? String(body.metaDescription).trim()
              : existing.metaDescription,
          focusKeyword:
            body.focusKeyword !== undefined
              ? String(body.focusKeyword).trim() || undefined
              : existing.focusKeyword,
          bannerImage:
            body.bannerImage !== undefined
              ? String(body.bannerImage).trim()
              : existing.bannerImage,
          bannerAlt:
            body.bannerAlt !== undefined ? String(body.bannerAlt).trim() : existing.bannerAlt,
          excerpt: body.excerpt !== undefined ? String(body.excerpt).trim() : existing.excerpt,
          takeaways: Array.isArray(body.takeaways) ? body.takeaways : existing.takeaways,
          sections: Array.isArray(body.sections) ? body.sections : existing.sections,
          faqs: Array.isArray(body.faqs) ? body.faqs : existing.faqs,
        };

        // If transitioning draft -> published, move it to the top (#1 newest) of the blog feed!
        if (prevStatus === 'draft' && nextStatus === 'published') {
          db.blog.splice(idx, 1);
          db.blog.unshift(updatedPost);
        } else {
          db.blog[idx] = updatedPost;
        }

        saveDb(db);
        rebuildPublishedBlogSeoArtifacts(db.blog);
        if (prevStatus === 'draft' && nextStatus === 'published') {
          pingIndexNowForBlogSlug(updatedPost.slug);
        }
        return sendJson(res, 200, { ok: true, post: updatedPost });
      }

      if (pathname.startsWith('/api/admin/blog/') && method === 'DELETE') {
        const slug = decodeURIComponent(pathname.replace('/api/admin/blog/', ''));
        db.blog = db.blog.filter((p) => p.slug !== slug);
        saveDb(db);
        rebuildPublishedBlogSeoArtifacts(db.blog);
        return sendJson(res, 200, { ok: true });
      }

      // Reply to a contact inquiry via SMTP email & store reply history
      if (pathname.startsWith('/api/admin/inquiries/') && pathname.endsWith('/reply') && method === 'POST') {
        const parts = pathname.split('/');
        const id = parts[parts.length - 2];
        const inquiry = db.inquiries.find((i) => i.id === id);
        if (!inquiry) {
          return sendJson(res, 404, { ok: false, error: 'Inquiry not found.' });
        }
        const body = await readBody(req);
        const replyMessage = String(body.message || '').trim();
        if (!replyMessage) {
          return sendJson(res, 400, { ok: false, error: 'Please enter a reply message.' });
        }
        if (!inquiry.email || !inquiry.email.includes('@')) {
          return sendJson(res, 400, { ok: false, error: 'This inquiry has no valid customer email.' });
        }
        try {
          const { fromEmail } = await sendInquiryReplyEmail(db, {
            toEmail: inquiry.email,
            toName: inquiry.name,
            subject: inquiry.subject,
            originalMessage: inquiry.message,
            replyMessage,
          });
          const replyEntry = {
            id: `rep-${Date.now()}`,
            message: replyMessage,
            sentBy: fromEmail || 'support@nexacopier.com',
            sentAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
            emailDelivered: true,
          };
          if (!Array.isArray(inquiry.replies)) inquiry.replies = [];
          inquiry.replies.push(replyEntry);
          inquiry.status = 'Replied';
          saveDb(db);
          return sendJson(res, 200, {
            ok: true,
            inquiry,
            reply: replyEntry,
            message: `Reply sent via email to ${inquiry.email}!`,
          });
        } catch (err) {
          return sendJson(res, 400, {
            ok: false,
            error: err?.message || 'Failed to send reply email. Check SMTP settings.',
          });
        }
      }

      if (pathname.startsWith('/api/admin/inquiries/') && (method === 'PATCH' || method === 'DELETE')) {
        const id = pathname.split('/').pop();
        if (method === 'DELETE') {
          db.inquiries = db.inquiries.filter((i) => i.id !== id);
          saveDb(db);
          return sendJson(res, 200, { ok: true });
        }
        const body = await readBody(req);
        db.inquiries = db.inquiries.map((i) => (i.id === id ? { ...i, ...body } : i));
        saveDb(db);
        return sendJson(res, 200, { ok: true });
      }

      if (pathname === '/api/admin/faqs' && method === 'PUT') {
        const body = await readBody(req);
        if (Array.isArray(body.pricingFaqs)) db.pricingFaqs = body.pricingFaqs;
        if (Array.isArray(body.generalFaqs)) db.generalFaqs = body.generalFaqs;
        saveDb(db);
        return sendJson(res, 200, { ok: true });
      }

      if (pathname === '/api/admin/deploy' && method === 'POST') {
        const result = triggerGitHubDeploy();
        return sendJson(res, 202, { ok: true, ...result, deploy: lastDeployLog });
      }

      if (pathname === '/api/admin/settings' && method === 'PUT') {
        const body = await readBody(req);
        db.settings = { ...db.settings, ...body };
        saveDb(db);
        return sendJson(res, 200, { ok: true, settings: db.settings });
      }
    }

    return sendJson(res, 404, { ok: false, error: 'Endpoint not found' });
  } catch (err) {
    return sendJson(res, 500, { ok: false, error: err?.message || 'Internal server error' });
  }
});

/**
 * Dispatches a Slave trade command across Direct Go MT5 Socket (~15ms) or Wine v3.0 File-IPC (~300ms),
 * auto-healing dropped Direct Go sessions and recording real broker fill status & execution price.
 */
function dispatchSlaveTradeCommand(slave, cmd, orderRecordId = null) {
  if (slave.connectionMode === 'nexadirect-go') {
    (async () => {
      let res = await executeDirectMt5Trade({
        accountId: slave.id,
        type: cmd.type,
        symbol: cmd.symbol,
        side: cmd.side,
        lots: cmd.lots,
        sl: cmd.sl,
        tp: cmd.tp,
        masterTicket: cmd.masterTicket,
      });

      // Auto-heal if Direct Go daemon restarted and hasn't re-registered this session yet
      if (
        !res.ok &&
        (res.status === 404 || /Session not active|unreachable|closed/i.test(String(res.error || '')))
      ) {
        const plainPassword = decryptSecret(slave.encryptedPassword);
        if (plainPassword) {
          const reconn = await connectDirectMt5Account({
            accountId: slave.id,
            loginId: slave.loginId,
            password: plainPassword,
            brokerServer: slave.brokerServer,
          });
          if (reconn.ok) {
            res = await executeDirectMt5Trade({
              accountId: slave.id,
              type: cmd.type,
              symbol: cmd.symbol,
              side: cmd.side,
              lots: cmd.lots,
              sl: cmd.sl,
              tp: cmd.tp,
              masterTicket: cmd.masterTicket,
            });
          }
        }
      }

      if (!res.ok) {
        console.error(
          `[NexaDirect] Slave ${slave.id} (${slave.nickname}) ${cmd.type} ${cmd.symbol} failed:`,
          res.error || res
        );
      }

      if (orderRecordId) {
        const freshDb = loadDb();
        const ord = freshDb.orders.find((o) => o.id === orderRecordId);
        if (ord) {
          ord.status = res.ok ? (cmd.type === 'CLOSE' ? 'Closed' : 'Filled') : 'Failed';
          if (res.ok && Number(res.price) > 0) {
            ord.price = roundPrice5(res.price);
          }
          if (Number(res.latencyMs) > 0) {
            ord.latencyMs = Math.max(4, Math.min(250, Number(res.latencyMs)));
          }
          if (!res.ok && res.error) {
            const targetAcc = freshDb.accounts.find((a) => a.id === slave.id);
            if (targetAcc) {
              targetAcc.lastSyncNote = `Copy warning: ${String(res.error).slice(0, 90)}`;
            }
          }
          saveDb(freshDb);
        }
      }
    })().catch((err) => {
      console.error(`[NexaDirect] Slave ${slave.id} ${cmd.type} fatal:`, err?.message || err);
    });
    return;
  }

  if (slave.connectionMode === 'direct-platform-api') {
    (async () => {
      const res = await executeDirectPlatformTrade(
        slave,
        cmd,
        decryptSecret(slave.encryptedPassword)
      );
      if (orderRecordId) {
        const freshDb = loadDb();
        const ord = freshDb.orders.find((o) => o.id === orderRecordId);
        if (ord) {
          ord.status = res.ok ? (cmd.type === 'CLOSE' ? 'Closed' : 'Filled') : 'Failed';
          if (Number(res.latencyMs) > 0) {
            ord.latencyMs = Math.max(6, Math.min(350, Number(res.latencyMs)));
          }
          if (!res.ok && res.error) {
            const targetAcc = freshDb.accounts.find((a) => a.id === slave.id);
            if (targetAcc) {
              targetAcc.lastSyncNote = `Copy warning: ${String(res.error).slice(0, 90)}`;
            }
          }
          saveDb(freshDb);
        }
      }
    })().catch((err) => {
      console.error(`[NexaMultiPlatform] Slave ${slave.id} ${cmd.type} error:`, err?.message || err);
    });
    return;
  }

  const isSlaveMt4 = String(slave.platform || '').toLowerCase().includes('4');
  if (isSlaveMt4) {
    appendVpsMt4NodeCommand(slave.id, cmd);
  } else {
    appendVpsNodeCommand(slave.id, cmd);
  }
  if (orderRecordId) {
    const freshDb = loadDb();
    const ord = freshDb.orders.find((o) => o.id === orderRecordId);
    if (ord) {
      ord.status = cmd.type === 'CLOSE' ? 'Closed' : 'Filled';
      saveDbDebounced(freshDb, 2000);
    }
  }
}

/**
 * Reconciles Direct Go MT5 sessions & VPS headless Wine nodes:
 * 1. Removes temporary automated demo accounts (youtube.demo.*@nexacopier.com)
 * 2. Hibernates sessions/terminals for expired 7-day trials, suspended users, or paused accounts (0% CPU)
 * 3. Auto-migrates & recovers active MT5 accounts onto the 2 MB Direct Go Socket Engine (falling back to Wine v3.0 only if needed)
 * 4. Purges orphaned /var/www/nexacopier-nodes/<id> folders & idle wineserver daemons
 */
let reconcileInProgress = false;
async function reconcileVpsNodes() {
  if (reconcileInProgress) return;
  reconcileInProgress = true;
  try {
    const directHealth = await getDirectMt5Health(true);
    if (!directHealth.ok && !isVpsMt5EngineReady() && !isVpsMt4EngineReady()) return;

    const directStates = directHealth.ok ? (await fetchAllDirectMt5States()) || {} : {};
    const db = loadDb();
    let mutated = false;

    // 1. Clean up automated video-recording demo users if present
    const demoEmails = new Set(
      db.users
        .filter((u) => /^youtube\.demo\.\d+@nexacopier\.com$/i.test(String(u.email || '')))
        .map((u) => String(u.email).toLowerCase())
    );
    if (demoEmails.size > 0) {
      for (const acc of db.accounts) {
        if (demoEmails.has(String(acc.ownerEmail || '').toLowerCase())) {
          await disconnectDirectMt5Account(acc.id);
          stopVpsMt5Node(acc.id, true);
          stopVpsMt4Node(acc.id, true);
        }
      }
      db.accounts = db.accounts.filter(
        (a) => !demoEmails.has(String(a.ownerEmail || '').toLowerCase())
      );
      db.users = db.users.filter(
        (u) => !demoEmails.has(String(u.email || '').toLowerCase())
      );
      mutated = true;
    }

    // 2. Enforce trial expiration hibernation & auto-wake active accounts
    const validWineAccountIds = new Set();
    let desiredWineRunningCount = 0;

    for (const acc of db.accounts) {
      const isManagedLocal =
        acc.connectionMode === 'nexacloud-vps' || acc.connectionMode === 'nexadirect-go';
      if (!isManagedLocal) continue;

      const owner = db.users.find(
        (u) => String(u.email || '').toLowerCase() === String(acc.ownerEmail || '').toLowerCase()
      );
      const trialInfo = owner ? computeTrialInfo(owner) : { trialExpired: true };

      if (!owner || owner.status === 'Suspended' || trialInfo.trialExpired) {
        if (acc.enabled || acc.status === 'Connected' || acc.status === 'Connecting') {
          acc.enabled = false;
          acc.status = 'Inactive';
          acc.lastSyncNote = trialInfo.trialExpired
            ? '7-Day Free Trial ended — upgrade plan to resume 24/7 cloud copying'
            : 'Account inactive';
          mutated = true;
        }
        await disconnectDirectMt5Account(acc.id);
        stopVpsMt5Node(acc.id, false);
        stopVpsMt4Node(acc.id, false);
        continue;
      }

      if (!acc.enabled) {
        if (directStates[acc.id]) {
          await disconnectDirectMt5Account(acc.id);
        }
        if (isVpsNodeProcessAlive(acc.id)) {
          stopVpsMt5Node(acc.id, false);
          stopVpsMt4Node(acc.id, false);
        }
        continue;
      }

      const isMt4 = String(acc.platform || '').toLowerCase().includes('4');

      // Prefer Direct Go Socket Engine for all MT5 accounts (~2 MB RAM, 0% Wine CPU!)
      if (!isMt4 && directHealth.ok) {
        if (directStates[acc.id]?.connected) {
          if (acc.connectionMode !== 'nexadirect-go') {
            acc.connectionMode = 'nexadirect-go';
            mutated = true;
          }
          if (isVpsNodeProcessAlive(acc.id)) {
            stopVpsMt5Node(acc.id, true);
          }
          continue;
        }

        const plainPassword = decryptSecret(acc.encryptedPassword);
        if (plainPassword) {
          const directConn = await connectDirectMt5Account({
            accountId: acc.id,
            loginId: acc.loginId,
            password: plainPassword,
            brokerServer: acc.brokerServer,
          });
          if (directConn.ok) {
            acc.connectionMode = 'nexadirect-go';
            acc.status = 'Connected';
            stopVpsMt5Node(acc.id, true);
            mutated = true;
            continue;
          }
          if (directConn.authError) {
            acc.status = 'Disconnected';
            acc.lastSyncNote = 'Broker rejected login credentials — please re-verify password';
            mutated = true;
            continue;
          }
        }
      }

      // Fallback Wine v3.0 Engine (MT4 accounts + rare non-WebSocket MT5 brokers)
      validWineAccountIds.add(acc.id);
      desiredWineRunningCount++;
      if (acc.connectionMode !== 'nexacloud-vps') {
        acc.connectionMode = 'nexacloud-vps';
        mutated = true;
      }
      if (!isVpsNodeProcessAlive(acc.id)) {
        const plainPassword = decryptSecret(acc.encryptedPassword);
        if (plainPassword) {
          if (isMt4 && isVpsMt4EngineReady()) {
            startVpsMt4Node({
              accountId: acc.id,
              loginId: acc.loginId,
              password: plainPassword,
              brokerServer: acc.brokerServer,
              eaToken: acc.eaToken,
            });
          } else if (isVpsMt5EngineReady()) {
            startVpsMt5Node({
              accountId: acc.id,
              loginId: acc.loginId,
              password: plainPassword,
              brokerServer: acc.brokerServer,
              eaToken: acc.eaToken,
            });
          }
        }
      }
    }

    // 3. Disconnect any orphaned Direct Go sessions not present in db.accounts
    const allDbIds = new Set(db.accounts.map((a) => a.id));
    for (const activeDirectId of Object.keys(directStates)) {
      if (!allDbIds.has(activeDirectId)) {
        await disconnectDirectMt5Account(activeDirectId);
      }
    }

    // 4. Reap orphaned Wine node directories
    const nodesDir = process.env.NEXA_NODES_DIR || '/var/www/nexacopier-nodes';
    if (fs.existsSync(nodesDir)) {
      for (const entry of fs.readdirSync(nodesDir)) {
        if (!validWineAccountIds.has(entry) && /^[a-zA-Z0-9_-]+$/.test(entry)) {
          stopVpsMt5Node(entry, true);
          stopVpsMt4Node(entry, true);
        }
      }
    }

    // 5. If zero Wine terminals are needed (e.g., 100% Direct Go MT5 accounts!), shut down idle wineserver completely!
    if (desiredWineRunningCount === 0 && process.platform === 'linux') {
      exec(
        'WINEPREFIX=/root/.wine wineserver -k 2>/dev/null; WINEPREFIX=/root/.wine-mt4 wineserver -k 2>/dev/null; true'
      );
    }

    if (mutated) saveDb(db);
  } catch (err) {
    console.error('[NexaCopier Reconciler] Error:', err?.message || err);
  } finally {
    reconcileInProgress = false;
  }
}

let syncTickInFlight = false;
let lastAutoReconcileAt = 0;

server.listen(PORT, () => {
  console.log(`[NexaCopier Backend] REST API listening on http://localhost:${PORT}`);

  // Ensure the 5 Priority SEO Draft Blog Posts are seeded into SQLite & rebuild published SEO artifacts
  try {
    const bootDb = loadDb();
    ensureSeoDraftsSeeded(bootDb, saveDb);
    rebuildPublishedBlogSeoArtifacts(bootDb.blog);
  } catch (err) {
    console.warn('[NexaCopier Blog Boot] Seed check warning:', err?.message || err);
  }

  // Initial reconciliation 3s after boot, then every 5 minutes
  setTimeout(() => reconcileVpsNodes(), 3000);
  setInterval(() => reconcileVpsNodes(), 5 * 60 * 1000);

  // Unified 500ms High-Density Replication Engine (Direct Go Socket + Wine v3.0 File-IPC)
  setInterval(async () => {
    if (syncTickInFlight) return;
    syncTickInFlight = true;
    try {
      const db = loadDb();
      const hasDirectAccounts = db.accounts.some(
        (a) => a.enabled && a.connectionMode === 'nexadirect-go'
      );
      const directStates = hasDirectAccounts ? await fetchAllDirectMt5States() : null;
      if (
        hasDirectAccounts &&
        directStates &&
        Date.now() - lastAutoReconcileAt > 15000 &&
        db.accounts.some(
          (a) =>
            a.enabled &&
            a.status !== 'Disconnected' &&
            a.connectionMode === 'nexadirect-go' &&
            !directStates[a.id]
        )
      ) {
        lastAutoReconcileAt = Date.now();
        reconcileVpsNodes();
      }

      let telemetryDirty = false;
      let tradeExecuted = false;

      for (const acc of db.accounts) {
        if (!acc.enabled) continue;
        const isDirect = acc.connectionMode === 'nexadirect-go';
        const isVpsWine = acc.connectionMode === 'nexacloud-vps';
        if (!isDirect && !isVpsWine) continue;

        const st = isDirect
          ? directStates?.[acc.id] || null
          : readVpsNodeState(acc.id) || readVpsMt4NodeState(acc.id);
        if (!st || !st.connected || !st.loginId || String(st.loginId) === '0') continue;

        const incomingPositions = Array.isArray(st.positions) ? st.positions : [];
        const prevPositions = Array.isArray(acc.livePositions) ? acc.livePositions : [];
        const hadInitial = Boolean(acc.lastHeartbeatAt);

        const nextBal = Number(st.balance ?? acc.balance ?? 0);
        const nextCr = Number(st.credit ?? acc.credit ?? 0);
        const nextEq = Number(st.equity ?? acc.equity ?? 0);
        const nextFm = Number(st.freeMargin ?? acc.freeMargin ?? 0);
        const nextOt = Number(st.openTrades ?? incomingPositions.length);

        if (
          acc.balance !== nextBal ||
          acc.credit !== nextCr ||
          acc.equity !== nextEq ||
          acc.freeMargin !== nextFm ||
          acc.openTrades !== nextOt ||
          acc.status !== 'Connected'
        ) {
          telemetryDirty = true;
        }

        acc.balance = nextBal;
        acc.credit = nextCr;
        acc.equity = nextEq;
        acc.freeMargin = nextFm;
        acc.currency = String(st.currency || acc.currency || 'USD');
        acc.openTrades = nextOt;
        if (st.server) acc.brokerServer = String(st.server);
        acc.status = 'Connected';
        acc.lastHeartbeatAt = new Date().toISOString();
        const platLabel = String(st.platform || acc.platform || 'MT5').includes('4') ? 'MT4' : 'MT5';
        acc.lastSyncNote = `Live ${platLabel} Connected (${st.broker || acc.brokerServer})`;

        // Real-time Master -> Any Slave Platform trade replication
        if (acc.role === 'Master' && acc.enabled && hadInitial) {
          const prevTickets = new Set(prevPositions.map((p) => String(p.ticket)));
          const currTickets = new Set(incomingPositions.map((p) => String(p.ticket)));

          for (const pos of incomingPositions) {
            if (!prevTickets.has(String(pos.ticket))) {
              tradeExecuted = true;
              fanOutMasterOpen(db, acc, pos, isDirect ? 5 : 8);
            }
          }

          for (const oldPos of prevPositions) {
            if (!currTickets.has(String(oldPos.ticket))) {
              tradeExecuted = true;
              fanOutMasterClose(db, acc, oldPos);
            }
          }
        }

        acc.livePositions = incomingPositions;
      }

      if (tradeExecuted) {
        saveDb(db);
      } else if (telemetryDirty) {
        saveDbDebounced(db, 20000);
      }
    } catch {
      // Ignore transient poll errors
    } finally {
      syncTickInFlight = false;
    }
  }, 500);

  // Background 2000ms Direct Cloud API Poller (DXtrade, TradeLocker, Tradovate Masters & Slaves)
  let multiPollInFlight = false;
  setInterval(async () => {
    if (multiPollInFlight) return;
    multiPollInFlight = true;
    try {
      const db = loadDb();
      const directPlatformAccs = db.accounts.filter(
        (a) => a.enabled && a.connectionMode === 'direct-platform-api'
      );
      if (directPlatformAccs.length === 0) return;

      let dirty = false;
      let traded = false;

      for (const acc of directPlatformAccs) {
        const snap = await pollDirectPlatformAccount(acc, decryptSecret(acc.encryptedPassword));
        if (!snap || !snap.connected) continue;

        const incomingPositions = Array.isArray(snap.positions) ? snap.positions : [];
        const prevPositions = Array.isArray(acc.livePositions) ? acc.livePositions : [];
        const hadInitial = Boolean(acc.lastHeartbeatAt);

        if (
          acc.balance !== snap.balance ||
          acc.equity !== snap.equity ||
          acc.openTrades !== incomingPositions.length ||
          snap.metaMutated
        ) {
          dirty = true;
        }

        acc.balance = snap.balance;
        acc.equity = snap.equity;
        acc.freeMargin = snap.freeMargin;
        acc.currency = snap.currency || acc.currency || 'USD';
        acc.openTrades = incomingPositions.length;
        acc.status = 'Connected';
        acc.lastHeartbeatAt = new Date().toISOString();
        acc.lastSyncNote = `Live ${acc.platform} Connected (${acc.brokerServer})`;

        if (acc.role === 'Master' && acc.enabled && hadInitial) {
          const prevTickets = new Set(prevPositions.map((p) => String(p.ticket)));
          const currTickets = new Set(incomingPositions.map((p) => String(p.ticket)));

          for (const pos of incomingPositions) {
            if (!prevTickets.has(String(pos.ticket))) {
              traded = true;
              fanOutMasterOpen(db, acc, pos, 12);
            }
          }
          for (const oldPos of prevPositions) {
            if (!currTickets.has(String(oldPos.ticket))) {
              traded = true;
              fanOutMasterClose(db, acc, oldPos);
            }
          }
        }

        acc.livePositions = incomingPositions;
      }

      if (traded) {
        saveDb(db);
      } else if (dirty) {
        saveDbDebounced(db, 15000);
      }
    } catch {
      // Ignore transient poll errors
    } finally {
      multiPollInFlight = false;
    }
  }, 2000);
});
