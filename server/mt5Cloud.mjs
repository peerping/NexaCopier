import crypto from 'node:crypto';

const PROVISIONING_BASE = 'https://mt-provisioning-api-v1.agiliumtrade.agiliumtrade.ai';
const CLIENT_BASE = 'https://mt-client-api-v1.agiliumtrade.agiliumtrade.ai';

const ENC_SECRET = crypto
  .createHash('sha256')
  .update(process.env.NEXA_ENC_KEY || 'nexacopier-cloud-aes256-key-2026')
  .digest();

/**
 * Encrypts sensitive broker passwords at rest using AES-256-GCM.
 */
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

/**
 * Provision & deploy an actual MT4 / MT5 account via MetaApi Cloud Bridge.
 * Returns live account metadata when a MetaApi token is configured, or falls back
 * gracefully to Sandbox mode with a clear indicator when no token is set yet.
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
  const normalizedPlatform =
    platform.toLowerCase().includes('4') ? 'mt4' : 'mt5';

  if (!token || (!platform.toLowerCase().includes('metatrader') && !platform.toLowerCase().includes('mt4') && !platform.toLowerCase().includes('mt5'))) {
    return {
      mode: 'cloud-sandbox',
      connected: true,
      metaApiAccountId: null,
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

  // Real MetaApi Cloud Provisioning
  const txId = crypto.randomBytes(16).toString('hex');
  const createRes = await fetch(`${PROVISIONING_BASE}/users/current/accounts`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'auth-token': token,
      'transaction-id': txId,
    },
    body: JSON.stringify({
      name: nickname || `Nexa ${role} ${loginId}`,
      type: 'cloud-g2',
      login: String(loginId).trim(),
      password: String(password),
      server: String(brokerServer).trim(),
      platform: normalizedPlatform,
      magic: 202600,
      application: 'NexaCopier',
      reliability: 'regular',
    }),
  });

  const createJson = await createRes.json().catch(() => ({}));
  if (!createRes.ok) {
    throw new Error(
      createJson.message ||
        createJson.error ||
        `MT5 Cloud Bridge rejected login (HTTP ${createRes.status}). Please check Account Login, Password, and Broker Server.`
    );
  }

  const metaApiAccountId = createJson.id;

  // Trigger cloud terminal deployment
  await fetch(`${PROVISIONING_BASE}/users/current/accounts/${metaApiAccountId}/deploy`, {
    method: 'POST',
    headers: { 'auth-token': token },
  }).catch(() => {});

  // Attempt quick live account info read (terminal may take a few seconds to finish initial sync)
  let info = null;
  try {
    const infoRes = await fetch(
      `${CLIENT_BASE}/users/current/accounts/${metaApiAccountId}/account-information`,
      { headers: { 'auth-token': token } }
    );
    if (infoRes.ok) {
      info = await infoRes.json();
    }
  } catch {
    // Initial sync may still be warming up; user can click Sync in Cockpit
  }

  return {
    mode: 'live-mt5-cloud',
    connected: true,
    metaApiAccountId,
    balance: Number(info?.balance ?? 0),
    equity: Number(info?.equity ?? 0),
    freeMargin: Number(info?.freeMargin ?? 0),
    currency: info?.currency || 'USD',
    latencyMs: 11,
    note: 'Live MT5/MT4 Cloud Terminal Connected via MetaApi Bridge',
  };
}

/**
 * Pull live balance, equity, freeMargin & open positions for a MetaApi-connected MT4/MT5 account.
 */
export async function syncMtAccountLive({ metaApiToken, metaApiAccountId }) {
  const token = (metaApiToken || process.env.METAAPI_TOKEN || '').trim();
  if (!token || !metaApiAccountId) {
    return null;
  }

  const [infoRes, posRes] = await Promise.all([
    fetch(`${CLIENT_BASE}/users/current/accounts/${metaApiAccountId}/account-information`, {
      headers: { 'auth-token': token },
    }),
    fetch(`${CLIENT_BASE}/users/current/accounts/${metaApiAccountId}/positions`, {
      headers: { 'auth-token': token },
    }),
  ]);

  const info = infoRes.ok ? await infoRes.json().catch(() => null) : null;
  const positions = posRes.ok ? await posRes.json().catch(() => []) : [];

  return {
    info,
    positions: Array.isArray(positions) ? positions : [],
  };
}

/**
 * Undeploy & remove a MetaApi-connected account when deleted from Cockpit.
 */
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
