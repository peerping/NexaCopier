import crypto from 'node:crypto';
import { POPULAR_MT5_BROKERS, POPULAR_MT4_BROKERS } from './brokerDirectory.mjs';

const PROVISIONING_BASE = 'https://mt-provisioning-api-v1.agiliumtrade.agiliumtrade.ai';

function getClientBase(region) {
  const r = (region || 'new-york').trim();
  return `https://mt-client-api-v1.${r}.agiliumtrade.ai`;
}

const ENC_SECRET = crypto
  .createHash('sha256')
  .update(process.env.NEXA_ENC_KEY || 'nexacopier-cloud-aes256-key-2026')
  .digest();

export function encryptSecret(plaintext) {
  if (!plaintext) return '';
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', ENC_SECRET, iv);
  const encrypted = Buffer.concat([cipher.update(String(plaintext), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function decryptSecret(encoded) {
  if (!encoded || !encoded.includes(':')) return '';
  const [ivHex, tagHex, dataHex] = encoded.split(':');
  const decipher = crypto.createDecipheriv('aes-256-gcm', ENC_SECRET, Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataHex, 'hex')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchAccountProvisionState(token, metaApiAccountId) {
  const res = await fetch(`${PROVISIONING_BASE}/users/current/accounts/${metaApiAccountId}`, {
    headers: { 'auth-token': token },
  });
  if (!res.ok) return null;
  return res.json().catch(() => null);
}

/**
 * Non-blocking MetaApi Cloud Provisioning starter.
 * Performs 1 immediate request to MetaApi:
 * - 4xx -> throws exact MetaApi error immediately (no 504 timeout!)
 * - 201 -> returns final UUID immediately
 * - 202 -> returns pending txId so backend finishes provisioning asynchronously in background
 */
export async function connectMtAccountCloud({
  metaApiToken,
  nickname,
  platform,
  loginId,
  password,
  brokerServer,
  role,
}) {
  const token = (metaApiToken || process.env.METAAPI_TOKEN || '').trim();
  const normalizedPlatform = platform.toLowerCase().includes('4') ? 'mt4' : 'mt5';

  if (
    !token ||
    (!platform.toLowerCase().includes('metatrader') &&
      !platform.toLowerCase().includes('mt4') &&
      !platform.toLowerCase().includes('mt5'))
  ) {
    return {
      mode: 'cloud-sandbox',
      connected: true,
      pending: false,
      metaApiAccountId: null,
      metaApiRegion: null,
      metaApiTxId: null,
      balance: role === 'Master' ? 100000 : 50000,
      equity: role === 'Master' ? 100000 : 50000,
      freeMargin: role === 'Master' ? 96000 : 48000,
      currency: 'USD',
      latencyMs: 9 + Math.floor(Math.random() * 5),
      note: token
        ? 'Connected via NexaCopier Cloud Connector'
        : 'Connected in Cloud Sandbox (Add MetaApi Token in /admin → Settings for live MT4/MT5 broker bridge)',
    };
  }

  const txId = crypto.randomBytes(16).toString('hex');
  const payloadObj = {
    name: nickname || `Nexa ${role} ${loginId}`,
    type: 'cloud-g1',
    reliability: 'regular',
    login: String(loginId).trim(),
    password: String(password),
    server: String(brokerServer).trim(),
    platform: normalizedPlatform,
    magic: 202600,
    application: 'NexaCopier',
  };

  const createRes = await fetch(`${PROVISIONING_BASE}/users/current/accounts`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'auth-token': token,
      'transaction-id': txId,
    },
    body: JSON.stringify(payloadObj),
  });

  const createJson = await createRes.json().catch(() => ({}));

  if (createRes.status === 202) {
    return {
      mode: 'live-mt5-cloud',
      connected: false,
      pending: true,
      metaApiAccountId: null,
      metaApiRegion: null,
      metaApiTxId: txId,
      payloadObj,
      balance: 0,
      equity: 0,
      freeMargin: 0,
      currency: 'USD',
      latencyMs: 11,
      note: `Connecting to ${brokerServer}... MetaApi is verifying credentials & booting cloud terminal.`,
    };
  }

  if (!createRes.ok || typeof createJson.id !== 'string') {
    throw new Error(
      createJson.message ||
        createJson.error ||
        `MT5 Broker Login failed (HTTP ${createRes.status}). Please verify Login, Password, and Server (${brokerServer}).`
    );
  }

  return {
    mode: 'live-mt5-cloud',
    connected: true,
    pending: false,
    metaApiAccountId: createJson.id,
    metaApiRegion: createJson.region || null,
    metaApiTxId: null,
    payloadObj,
    balance: 0,
    equity: 0,
    freeMargin: 0,
    currency: 'USD',
    latencyMs: 11,
    note: `MT5 Cloud Terminal created (${createJson.id.slice(0, 8)}...) — syncing live balance & equity...`,
  };
}

/**
 * Background worker: completes MetaApi 202 provisioning, deploys terminal, and fetches live equity.
 */
export async function finishProvisioningInBackground({
  metaApiToken,
  txId,
  payloadObj,
  initialAccountId,
  onUpdate,
}) {
  const token = (metaApiToken || process.env.METAAPI_TOKEN || '').trim();
  if (!token) return;

  let metaApiAccountId = initialAccountId || null;
  let region = null;

  try {
    // Phase 1: If HTTP 202 pending, retry with same transaction-id up to 24 times (~90s)
    if (!metaApiAccountId && txId && payloadObj) {
      for (let i = 0; i < 24; i++) {
        await sleep(4000);
        const res = await fetch(`${PROVISIONING_BASE}/users/current/accounts`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'auth-token': token,
            'transaction-id': txId,
          },
          body: JSON.stringify(payloadObj),
        });
        const json = await res.json().catch(() => ({}));

        if (res.status === 202) {
          onUpdate({
            status: 'Connecting',
            lastSyncNote: json.message || `Verifying broker login (${i + 1}/24)...`,
          });
          continue;
        }

        if (!res.ok || typeof json.id !== 'string') {
          onUpdate({
            status: 'Disconnected',
            enabled: false,
            lastSyncNote:
              json.message ||
              json.error ||
              `Broker login failed (HTTP ${res.status}). Check login/password/server.`,
          });
          return;
        }

        metaApiAccountId = json.id;
        region = json.region || null;
        onUpdate({
          metaApiAccountId,
          metaApiRegion: region,
          status: 'Connecting',
          lastSyncNote: 'Account provisioned — deploying MT5 cloud terminal...',
        });
        break;
      }
    }

    if (!metaApiAccountId) {
      onUpdate({
        status: 'Disconnected',
        lastSyncNote: 'Timed out waiting for MetaApi provisioning. Please retry.',
      });
      return;
    }

    // Phase 2: Ensure deployed
    await fetch(`${PROVISIONING_BASE}/users/current/accounts/${metaApiAccountId}/deploy`, {
      method: 'POST',
      headers: { 'auth-token': token },
    }).catch(() => {});

    // Phase 3: Poll regional Client API up to 20 times (~60s) for live balance & equity
    for (let i = 0; i < 20; i++) {
      await sleep(3000);
      const live = await syncMtAccountLive({
        metaApiToken: token,
        metaApiAccountId,
        metaApiRegion: region,
      });

      if (live?.region) region = live.region;
      if (live?.info && typeof live.info.equity === 'number') {
        onUpdate({
          metaApiAccountId,
          metaApiRegion: region,
          balance: Number(live.info.balance ?? 0),
          equity: Number(live.info.equity ?? 0),
          freeMargin: Number(live.info.freeMargin ?? 0),
          currency: live.info.currency || 'USD',
          openTrades: live.positions.length,
          status: 'Connected',
          enabled: true,
          lastSyncNote: `Live MT5 Connected (${live.info.broker || 'Broker'})`,
        });
        return;
      }

      onUpdate({
        metaApiAccountId,
        metaApiRegion: region,
        status: 'Connecting',
        lastSyncNote: `Cloud terminal ${live?.connectionStatus || live?.state || 'booting'}...`,
      });
    }
  } catch (err) {
    onUpdate({
      status: 'Disconnected',
      lastSyncNote: err?.message || 'Cloud connection error',
    });
  }
}

/**
 * Pull live balance, equity, freeMargin & open positions using the account's exact MetaApi regional endpoint.
 */
export async function syncMtAccountLive({ metaApiToken, metaApiAccountId, metaApiRegion }) {
  const token = (metaApiToken || process.env.METAAPI_TOKEN || '').trim();
  if (!token || !metaApiAccountId) {
    return null;
  }
  if (typeof metaApiAccountId !== 'string' || metaApiAccountId.length < 16) {
    return {
      region: null,
      state: 'INVALID_ID',
      connectionStatus: 'Please remove and re-add this account to complete MetaApi broker verification',
      info: null,
      positions: [],
    };
  }

  // Always resolve the exact MetaApi region & connection state from Provisioning API
  const prov = await fetchAccountProvisionState(token, metaApiAccountId);
  const region = prov?.region || metaApiRegion || 'new-york';
  const connectionStatus = prov?.connectionStatus || 'UNKNOWN';
  const state = prov?.state || 'UNKNOWN';

  // Ensure deployed if still undeployed
  if (state === 'UNDEPLOYED') {
    await fetch(`${PROVISIONING_BASE}/users/current/accounts/${metaApiAccountId}/deploy`, {
      method: 'POST',
      headers: { 'auth-token': token },
    }).catch(() => {});
  }

  const clientBase = getClientBase(region);
  const [infoRes, posRes] = await Promise.all([
    fetch(`${clientBase}/users/current/accounts/${metaApiAccountId}/account-information`, {
      headers: { 'auth-token': token },
    }).catch(() => null),
    fetch(`${clientBase}/users/current/accounts/${metaApiAccountId}/positions`, {
      headers: { 'auth-token': token },
    }).catch(() => null),
  ]);

  const info = infoRes && infoRes.ok ? await infoRes.json().catch(() => null) : null;
  const positions = posRes && posRes.ok ? await posRes.json().catch(() => []) : [];

  return {
    region,
    state,
    connectionStatus,
    info,
    positions: Array.isArray(positions) ? positions : [],
  };
}

export async function removeMtAccountCloud({ metaApiToken, metaApiAccountId }) {
  const token = (metaApiToken || process.env.METAAPI_TOKEN || '').trim();
  if (!token || !metaApiAccountId) return;
  await fetch(`${PROVISIONING_BASE}/users/current/accounts/${metaApiAccountId}/undeploy`, {
    method: 'POST',
    headers: { 'auth-token': token },
  }).catch(() => {});
  await fetch(`${PROVISIONING_BASE}/users/current/accounts/${metaApiAccountId}`, {
    method: 'DELETE',
    headers: { 'auth-token': token },
  }).catch(() => {});
}

const FALLBACK_SERVERS = {
  mt5: [
    'OctaFX-Demo',
    'OctaFX-Real',
    'OctaFX-Real2',
    'OctaMarkets-Demo',
    'OctaMarkets-Real',
    'Exness-MT5Trial',
    'Exness-MT5Trial6',
    'Exness-MT5Real',
    'Exness-MT5Real8',
    'ICMarketsSC-MT5-2',
    'ICMarketsSC-Demo',
    'FTMO-Demo',
    'FTMO-Server3',
    'Pepperstone-MT5-Live01',
    'Pepperstone-Demo',
    'XMGlobal-MT5',
    'XMGlobal-MT5 2',
    'VantageInternational-Demo',
    'VantageInternational-Live',
    'JustMarkets-Demo',
    'JustMarkets-Live',
    'RoboForex-ECN',
    'FundingPips-Live',
  ],
  mt4: [
    'OctaFX-Demo',
    'OctaFX-Real',
    'Exness-Trial',
    'Exness-Real',
    'ICMarketsSC-Demo01',
    'ICMarketsSC-Live05',
    'Pepperstone-Demo01',
    'Pepperstone-Live01',
    'FTMO-Server2',
    'XMGlobal-Real 1',
    'VantageInternational-Demo',
    'Eightcap-Live',
  ],
};

/**
 * Search real MT4/MT5 broker server names across our 200+ popular broker directory
 * merged with live MetaApi Known MT Servers global lookup.
 */
export async function searchBrokerServers({ metaApiToken, platform = 'mt5', query = '' }) {
  const normPlatform = String(platform).toLowerCase().includes('4') ? 'mt4' : 'mt5';
  const q = String(query || '').trim();
  const qLower = q.toLowerCase();
  const token = (metaApiToken || process.env.METAAPI_TOKEN || '').trim();

  const directory = normPlatform === 'mt4' ? POPULAR_MT4_BROKERS : POPULAR_MT5_BROKERS;
  const seen = new Set();
  const results = [];

  const addItem = (server, broker) => {
    const key = String(server || '').trim().toLowerCase();
    if (!key || seen.has(key)) return;
    seen.add(key);
    results.push({ server: String(server).trim(), broker: String(broker || '').trim() });
  };

  // 1. Instant local directory matches (matches server name OR broker name)
  if (!q) {
    for (const entry of directory) addItem(entry.server, entry.broker);
  } else {
    // Starts-with matches first
    for (const entry of directory) {
      if (
        entry.server.toLowerCase().startsWith(qLower) ||
        entry.broker.toLowerCase().startsWith(qLower)
      ) {
        addItem(entry.server, entry.broker);
      }
    }
    // Contains matches next
    for (const entry of directory) {
      if (
        entry.server.toLowerCase().includes(qLower) ||
        entry.broker.toLowerCase().includes(qLower)
      ) {
        addItem(entry.server, entry.broker);
      }
    }
  }

  // 2. Live MetaApi Known MT Servers global lookup (covers thousands of regional brokers)
  if (token && q.length >= 2) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3500);
      const res = await fetch(
        `${PROVISIONING_BASE}/known-mt-servers/${normPlatform}/search?query=${encodeURIComponent(q)}`,
        { headers: { 'auth-token': token }, signal: controller.signal }
      );
      clearTimeout(timeout);
      if (res.ok) {
        const json = await res.json();
        if (json && typeof json === 'object') {
          for (const [brokerName, list] of Object.entries(json)) {
            if (Array.isArray(list)) {
              for (const srv of list) {
                if (typeof srv === 'string') {
                  addItem(srv, brokerName);
                }
              }
            }
          }
        }
      }
    } catch {
      // Directory results already populated
    }
  }

  return results.slice(0, 60);
}
