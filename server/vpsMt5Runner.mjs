import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const MT5_BASE_DIR = process.env.NEXA_MT5_DIR || '/opt/nexacopier-mt5';
const NODES_DIR = process.env.NEXA_NODES_DIR || '/var/www/nexacopier-nodes';
const KNOWN_BROKERS_FILE = path.join(MT5_BASE_DIR, 'Config', 'known_brokers.json');
const DISCOVER_SCRIPT = path.join(MT5_BASE_DIR, 'discover_broker.sh');
const SHARED_DISPLAY = ':10';
// Use direct localhost inside the VPS for 0.4ms latency and zero Wine TLS/CA issues
const LOCAL_API_URL = `http://127.0.0.1:${process.env.PORT || 4000}`;

function ensureSharedXvfb() {
  if (process.platform !== 'linux') return;
  if (fs.existsSync('/tmp/.X10-lock')) return;
  try {
    const xvfb = spawn('Xvfb', [SHARED_DISPLAY, '-screen', '0', '1280x1024x24', '-nolisten', 'tcp'], {
      stdio: 'ignore',
      detached: true,
    });
    xvfb.unref();
  } catch {
    // ignore
  }
}

const runningProcs = new Map();
const symbolWatchdogs = new Map();
let discoveryQueue = Promise.resolve();

const FALLBACK_CHART_SYMBOLS = [
  'EURUSD',
  'EURUSDm',
  'EURUSDc',
  'EURUSD.raw',
  'EURUSD.pro',
  'EURUSD+',
  'EURUSD#',
  'EURUSD.i',
  'XAUUSD',
  'XAUUSDm',
  'Volatility 75 Index',
];

const DIRECT_DNS_MAP = {
  'roboforex-pro': 'mt5-pro.roboforex.com:443',
  'roboforex-demo': 'mt5-pro.roboforex.com:443',
  'mt5 demo pro': 'mt5-pro.roboforex.com:443',
  'roboforex-ecn': 'mt5-ecn.roboforex.com:443',
};

function resolveEffectiveServer(brokerServer) {
  const key = String(brokerServer || '').trim().toLowerCase();
  return DIRECT_DNS_MAP[key] || String(brokerServer || '').trim();
}

function getInitialChartSymbol(brokerServer) {
  const s = String(brokerServer || '').toLowerCase();
  if (s.includes('exness')) return 'EURUSDm';
  if (s.includes('deriv')) return 'Volatility 75 Index';
  return 'EURUSD';
}

function didNodeSyncWithBroker(nodeDir) {
  try {
    const logsDir = path.join(nodeDir, 'logs');
    if (!fs.existsSync(logsDir)) return false;
    const files = fs.readdirSync(logsDir).filter((f) => f.endsWith('.log')).sort();
    if (files.length === 0) return false;
    const latest = path.join(logsDir, files[files.length - 1]);
    const text = fs.readFileSync(latest).toString('utf16le');
    return text.includes('terminal synchronized');
  } catch {
    return false;
  }
}

function extractBrokerKey(brokerServer) {
  const raw = String(brokerServer || '').trim();
  if (!raw) return '';
  return raw.split(/[-\s_]+/)[0].trim();
}

function loadKnownBrokers() {
  const defaults = ['octafx', 'octamarkets', 'vantagemarkets', 'exness', 'metaquotes'];
  try {
    if (fs.existsSync(KNOWN_BROKERS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(KNOWN_BROKERS_FILE, 'utf8'));
      if (Array.isArray(parsed)) {
        return new Set([...defaults, ...parsed.map((s) => String(s).toLowerCase())]);
      }
    }
  } catch {
    // ignore
  }
  return new Set(defaults);
}

function saveKnownBroker(key) {
  const set = loadKnownBrokers();
  set.add(String(key).toLowerCase());
  try {
    fs.writeFileSync(KNOWN_BROKERS_FILE, JSON.stringify([...set], null, 2), 'utf8');
  } catch {
    // ignore
  }
}

function discoverBrokerInBackground(brokerServer) {
  const fullServer = String(brokerServer || '').trim();
  const prefix = extractBrokerKey(fullServer) || fullServer;
  const fullKey = fullServer.toLowerCase();

  discoveryQueue = discoveryQueue.then(
    () =>
      new Promise((resolve) => {
        if (loadKnownBrokers().has(fullKey) || !fs.existsSync(DISCOVER_SCRIPT)) {
          return resolve();
        }
        const serversDatPath = path.join(MT5_BASE_DIR, 'Config', 'servers.dat');
        const sizeBefore = fs.existsSync(serversDatPath) ? fs.statSync(serversDatPath).size : 0;

        // Pass BOTH full exact server name AND broker prefix so multi-entity brokers (e.g. Valetax Global vs International) always resolve
        const proc = spawn('bash', [DISCOVER_SCRIPT, fullServer, prefix], {
          cwd: MT5_BASE_DIR,
          stdio: 'ignore',
        });
        const killer = setTimeout(() => {
          try {
            proc.kill('SIGKILL');
          } catch {
            // ignore
          }
          resolve();
        }, 55000);
        proc.on('exit', () => {
          clearTimeout(killer);
          const sizeAfter = fs.existsSync(serversDatPath) ? fs.statSync(serversDatPath).size : 0;
          // Only cache as known if servers.dat actually grew (prevent caching failed discoveries)
          if (sizeAfter > sizeBefore) {
            saveKnownBroker(fullKey);
            saveKnownBroker(prefix.toLowerCase());
          }
          resolve();
        });
        proc.on('error', () => {
          clearTimeout(killer);
          resolve();
        });
      })
  );

  return discoveryQueue;
}

export function isVpsMt5EngineReady() {
  const terminalExe = path.join(MT5_BASE_DIR, 'terminal64.exe');
  return process.platform === 'linux' && fs.existsSync(terminalExe);
}

function toWinePath(posixPath) {
  return 'Z:' + posixPath.replace(/\//g, '\\');
}

function writeUtf16LeIni(filePath, lines) {
  const text = '\uFEFF' + lines.join('\r\n') + '\r\n';
  fs.writeFileSync(filePath, Buffer.from(text, 'utf16le'));
}

/**
 * Internal helper that actually writes configs, copies the latest servers.dat,
 * and launches the isolated headless MT5 terminal instance.
 */
function launchMt5Process({
  accountId,
  loginId,
  password,
  brokerServer,
  eaToken,
  chartSymbol,
  retryIndex = 0,
}) {
  stopVpsMt5Node(accountId);

  const activeSymbol = chartSymbol || getInitialChartSymbol(brokerServer);
  const effectiveServer = resolveEffectiveServer(brokerServer);
  const nodeDir = path.join(NODES_DIR, accountId);
  const configDir = path.join(nodeDir, 'Config');
  const expertsDir = path.join(nodeDir, 'MQL5', 'Experts');
  const presetsDir = path.join(nodeDir, 'MQL5', 'Presets');
  fs.mkdirSync(configDir, { recursive: true });
  fs.mkdirSync(expertsDir, { recursive: true });
  fs.mkdirSync(presetsDir, { recursive: true });

  // Hardlink terminal64.exe into nodeDir (0 extra bytes) so /portable uses nodeDir as Data Folder
  const baseExe = path.join(MT5_BASE_DIR, 'terminal64.exe');
  const nodeExe = path.join(nodeDir, 'terminal64.exe');
  if (!fs.existsSync(nodeExe)) {
    try {
      fs.linkSync(baseExe, nodeExe);
    } catch {
      fs.copyFileSync(baseExe, nodeExe);
    }
  }

  // Always copy latest base servers.dat (contains OctaFX, VantageMarkets, and all auto-discovered brokers)
  const baseServersDat = path.join(MT5_BASE_DIR, 'Config', 'servers.dat');
  const nodeServersDat = path.join(configDir, 'servers.dat');
  if (fs.existsSync(baseServersDat)) {
    fs.copyFileSync(baseServersDat, nodeServersDat);
  }

  // Copy compiled NexaCopierBridge.ex5 into this node's MQL5/Experts/
  const baseEx5 = path.join(MT5_BASE_DIR, 'MQL5', 'Experts', 'NexaCopierBridge.ex5');
  const nodeEx5 = path.join(expertsDir, 'NexaCopierBridge.ex5');
  if (fs.existsSync(baseEx5)) {
    fs.copyFileSync(baseEx5, nodeEx5);
  }

  // Write EA preset file with localhost API URL + unique account token (UTF-16LE for MT5)
  const presetPath = path.join(presetsDir, 'nexa.set');
  writeUtf16LeIni(presetPath, [
    `ApiBaseUrl=${LOCAL_API_URL}`,
    `AccountToken=${eaToken}`,
    'SyncIntervalMs=1500',
    'MagicNumber=202600',
    'MaxDeviationPts=30',
  ]);

  // Write Config/common.ini and Config/terminal.ini so WebRequest to localhost:4000 is pre-authorized
  const iniLines = [
    '[Common]',
    `Login=${loginId}`,
    `Server=${effectiveServer}`,
    'KeepPrivate=1',
    'NewsEnable=0',
    '[Experts]',
    'Enabled=1',
    'AllowLiveTrading=1',
    'AllowDllImport=0',
    'WebRequest=1',
    `WebRequestUrl=${LOCAL_API_URL}`,
  ];
  writeUtf16LeIni(path.join(configDir, 'common.ini'), iniLines);
  writeUtf16LeIni(path.join(configDir, 'terminal.ini'), iniLines);

  // Write Config/startup.ini with auto-login + auto-start NexaCopierBridge EA
  const iniPath = path.join(configDir, 'startup.ini');
  writeUtf16LeIni(iniPath, [
    '[Common]',
    `Login=${loginId}`,
    `Password=${password}`,
    `Server=${effectiveServer}`,
    'KeepPrivate=1',
    'NewsEnable=0',
    'CertInstall=0',
    '[Charts]',
    'MaxBars=5000',
    '[Experts]',
    'AllowLiveTrading=1',
    'AllowDllImport=0',
    'Enabled=1',
    'Account=0',
    'Profile=0',
    'WebRequest=1',
    `WebRequestUrl=${LOCAL_API_URL}`,
    '[StartUp]',
    'Expert=NexaCopierBridge',
    'ExpertParameters=nexa.set',
    `Symbol=${activeSymbol}`,
    'Period=M1',
  ]);

  const wineIniPath = toWinePath(iniPath);
  const logOut = fs.openSync(path.join(nodeDir, 'mt5.log'), 'a');
  ensureSharedXvfb();

  const child = spawn(
    'wine',
    [nodeExe, '/portable', `/config:${wineIniPath}`],
    {
      cwd: nodeDir,
      env: {
        ...process.env,
        DISPLAY: SHARED_DISPLAY,
        WINEPREFIX: process.env.WINEPREFIX || '/root/.wine',
        WINEDEBUG: '-all',
      },
      stdio: ['ignore', logOut, logOut],
      detached: true,
    }
  );

  child.unref();
  runningProcs.set(accountId, child.pid);

  child.on('exit', () => {
    if (runningProcs.get(accountId) === child.pid) {
      runningProcs.delete(accountId);
    }
  });

  // Auto-heal symbol suffix (e.g. EURUSDm, EURUSDc, EURUSD.raw, EURUSD+, XAUUSDm):
  // If MT5 logged in & synchronized with the broker, but nexa_state.json isn't written after 24s,
  // automatically retry with the next common symbol suffix!
  if (retryIndex < 5) {
    const timer = setTimeout(() => {
      symbolWatchdogs.delete(accountId);
      if (readVpsNodeState(accountId)) return; // Already connected & reporting live state!
      if (!didNodeSyncWithBroker(nodeDir)) return; // Not a symbol-suffix issue
      const candidates = FALLBACK_CHART_SYMBOLS.filter((sym) => sym !== activeSymbol);
      const nextSymbol = candidates[retryIndex];
      if (nextSymbol) {
        launchMt5Process({
          accountId,
          loginId,
          password,
          brokerServer,
          eaToken,
          chartSymbol: nextSymbol,
          retryIndex: retryIndex + 1,
        });
      }
    }, 24000);
    symbolWatchdogs.set(accountId, timer);
  }

  return {
    started: true,
    pid: child.pid,
    nodeDir,
  };
}

/**
 * Starts an isolated headless MT5 terminal instance on the VPS for a user's account.
 * Automatically discovers any new broker into servers.dat via MetaQuotes if not yet cached.
 */
export function startVpsMt5Node(opts) {
  if (!isVpsMt5EngineReady()) {
    return {
      started: false,
      reason: 'Headless MT5 engine not installed yet at /opt/nexacopier-mt5',
    };
  }

  const fullKey = String(opts.brokerServer || '').trim().toLowerCase();
  const prefixKey = extractBrokerKey(opts.brokerServer).toLowerCase();
  const known = loadKnownBrokers();

  if (
    fullKey &&
    !known.has(fullKey) &&
    !known.has(prefixKey) &&
    fs.existsSync(DISCOVER_SCRIPT)
  ) {
    // Discover broker in background (non-blocking), then launch MT5 automatically
    discoverBrokerInBackground(opts.brokerServer).then(() => {
      launchMt5Process(opts);
    });
    return {
      started: true,
      discovering: true,
      nodeDir: path.join(NODES_DIR, opts.accountId),
    };
  }

  return launchMt5Process(opts);
}

export function stopVpsMt5Node(accountId) {
  const wd = symbolWatchdogs.get(accountId);
  if (wd) {
    clearTimeout(wd);
    symbolWatchdogs.delete(accountId);
  }
  const pid = runningProcs.get(accountId);
  if (pid) {
    try {
      process.kill(-pid, 'SIGTERM');
    } catch {
      try {
        process.kill(pid, 'SIGTERM');
      } catch {
        // already exited
      }
    }
    runningProcs.delete(accountId);
  }
  // Also clean up any surviving process for this accountId (e.g. across API restarts)
  if (process.platform === 'linux' && accountId && /^[a-zA-Z0-9_-]+$/.test(accountId)) {
    try {
      const killer = spawn('pkill', ['-f', `/nexacopier-nodes/${accountId}/`], {
        stdio: 'ignore',
      });
      killer.unref();
    } catch {
      // ignore
    }
  }
}

export function getActiveVpsNodesCount() {
  return runningProcs.size;
}

/**
 * Reads live state written by NexaCopierBridge.ex5 (MQL5/Files/nexa_state.json)
 */
export function readVpsNodeState(accountId) {
  const statePath = path.join(NODES_DIR, accountId, 'MQL5', 'Files', 'nexa_state.json');
  if (!fs.existsSync(statePath)) return null;
  try {
    const raw = fs.readFileSync(statePath, 'utf8').trim();
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * Writes copy command(s) for a Slave VPS node into MQL5/Files/nexa_commands.txt
 */
export function appendVpsNodeCommand(accountId, cmd) {
  const filesDir = path.join(NODES_DIR, accountId, 'MQL5', 'Files');
  if (!fs.existsSync(filesDir)) return false;
  const cmdPath = path.join(filesDir, 'nexa_commands.txt');
  const line = `${cmd.id}|${cmd.type}|${cmd.symbol}|${cmd.side}|${cmd.lots || 0}|${cmd.sl || 0}|${cmd.tp || 0}\n`;
  fs.appendFileSync(cmdPath, line, 'utf8');
  return true;
}
