import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';

const MT5_BASE_DIR = process.env.NEXA_MT5_DIR || '/opt/nexacopier-mt5';
const NODES_DIR = process.env.NEXA_NODES_DIR || '/var/www/nexacopier-nodes';
const KNOWN_BROKERS_FILE = path.join(MT5_BASE_DIR, 'Config', 'known_brokers.json');
const DISCOVER_SCRIPT = path.join(MT5_BASE_DIR, 'discover_broker.sh');
const SHARED_DISPLAY = ':10';
// Use direct localhost inside the VPS for 0.4ms latency and zero Wine TLS/CA issues
const LOCAL_API_URL = `http://127.0.0.1:${process.env.PORT || 4000}`;

// Minimal 640x480x16 virtual framebuffer (85% less GDI memory & X11 repaint CPU than 1280x1024x24)
export function ensureSharedXvfb() {
  if (process.platform !== 'linux') return;
  const lockFile = '/tmp/.X10-lock';
  if (fs.existsSync(lockFile)) {
    try {
      const pid = Number(fs.readFileSync(lockFile, 'utf8').trim());
      if (pid > 0) {
        process.kill(pid, 0);
        return; // Xvfb :10 is genuinely alive
      }
    } catch {
      // Stale lockfile from exited Xvfb — remove it before respawning
      try {
        fs.rmSync(lockFile, { force: true });
        fs.rmSync('/tmp/.X11-unix/X10', { force: true });
      } catch {
        // ignore
      }
    }
  }
  try {
    const xvfb = spawn(
      'Xvfb',
      [SHARED_DISPLAY, '-screen', '0', '640x480x16', '-nolisten', 'tcp', '-noreset'],
      {
        stdio: 'ignore',
        detached: true,
      }
    );
    xvfb.unref();
  } catch {
    // ignore
  }
}

const runningProcs = new Map();
const symbolWatchdogs = new Map();
const stateMtimeCache = new Map();
const stateValueCache = new Map();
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

/**
 * Checks OS process list to see if a terminal process for this accountId is alive
 * (handles both POSIX / and Wine Z:\ backslash paths across API restarts).
 */
export function isVpsNodeProcessAlive(accountId) {
  if (process.platform !== 'linux' || !accountId || !/^[a-zA-Z0-9_-]+$/.test(accountId)) {
    return runningProcs.has(accountId);
  }
  try {
    const out = execFileSync(
      'pgrep',
      ['-f', `nexacopier-nodes[/\\\\]${accountId}[/\\\\]terminal`],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }
    ).trim();
    return out.length > 0;
  } catch {
    return false;
  }
}

function toWinePath(posixPath) {
  return 'Z:' + posixPath.replace(/\//g, '\\');
}

function writeUtf16LeIni(filePath, lines) {
  const text = '\uFEFF' + lines.join('\r\n') + '\r\n';
  fs.writeFileSync(filePath, Buffer.from(text, 'utf16le'));
}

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

  // Always copy latest base servers.dat
  const baseServersDat = path.join(MT5_BASE_DIR, 'Config', 'servers.dat');
  const nodeServersDat = path.join(configDir, 'servers.dat');
  if (fs.existsSync(baseServersDat)) {
    fs.copyFileSync(baseServersDat, nodeServersDat);
  }

  // Always refresh compiled NexaCopierBridge.ex5 from base engine
  const baseEx5 = path.join(MT5_BASE_DIR, 'MQL5', 'Experts', 'NexaCopierBridge.ex5');
  const nodeEx5 = path.join(expertsDir, 'NexaCopierBridge.ex5');
  if (fs.existsSync(baseEx5)) {
    fs.copyFileSync(baseEx5, nodeEx5);
  }

  // Write EA preset file (300ms lightweight FileIsExist check, event-driven state sync)
  const presetPath = path.join(presetsDir, 'nexa.set');
  writeUtf16LeIni(presetPath, [
    `ApiBaseUrl=${LOCAL_API_URL}`,
    `AccountToken=${eaToken}`,
    'SyncIntervalMs=300',
    'MagicNumber=202600',
    'MaxDeviationPts=30',
  ]);

  // Ultra-compressed headless terminal settings: disable news, audio, MQL5 community, events, excess bars
  const iniLines = [
    '[Common]',
    `Login=${loginId}`,
    `Server=${effectiveServer}`,
    'KeepPrivate=1',
    'NewsEnable=0',
    'SoundEnable=0',
    'EventsEnable=0',
    'Community=0',
    'MQL5Login=',
    '[Charts]',
    'MaxBars=100',
    '[Experts]',
    'Enabled=1',
    'AllowLiveTrading=1',
    'AllowDllImport=0',
    'WebRequest=1',
    `WebRequestUrl=${LOCAL_API_URL}`,
  ];
  writeUtf16LeIni(path.join(configDir, 'common.ini'), iniLines);
  writeUtf16LeIni(path.join(configDir, 'terminal.ini'), iniLines);

  // Use Period=MN1 (Monthly) + MaxBars=100 so MT5 downloads & maintains minimal bar history
  const iniPath = path.join(configDir, 'startup.ini');
  writeUtf16LeIni(iniPath, [
    '[Common]',
    `Login=${loginId}`,
    `Password=${password}`,
    `Server=${effectiveServer}`,
    'KeepPrivate=1',
    'NewsEnable=0',
    'SoundEnable=0',
    'EventsEnable=0',
    'CertInstall=0',
    '[Charts]',
    'MaxBars=100',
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
    'Period=MN1',
  ]);

  const wineIniPath = toWinePath(iniPath);
  const logOut = fs.openSync(path.join(nodeDir, 'mt5.log'), 'a');
  ensureSharedXvfb();

  // Launch with nice +10 scheduler priority & stripped Wine DLLs (no Mono, Gecko/WebView, GStreamer, MenuBuilder)
  const child = spawn(
    'nice',
    ['-n', '10', 'wine', nodeExe, '/portable', `/config:${wineIniPath}`],
    {
      cwd: nodeDir,
      env: {
        ...process.env,
        DISPLAY: SHARED_DISPLAY,
        WINEPREFIX: process.env.WINEPREFIX || '/root/.wine',
        WINEDEBUG: '-all',
        WINEDLLOVERRIDES: 'mscoree,mshtml,winegstreamer,winemenubuilder.exe,winedbg.exe=d',
      },
      stdio: ['ignore', logOut, logOut],
      detached: true,
    }
  );

  try {
    fs.closeSync(logOut);
  } catch {
    // ignore
  }

  child.unref();
  runningProcs.set(accountId, child.pid);

  child.on('exit', () => {
    if (runningProcs.get(accountId) === child.pid) {
      runningProcs.delete(accountId);
    }
  });

  if (retryIndex < 5) {
    const timer = setTimeout(() => {
      symbolWatchdogs.delete(accountId);
      if (readVpsNodeState(accountId)) return;
      if (!didNodeSyncWithBroker(nodeDir)) return;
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

export function stopVpsMt5Node(accountId, removeDir = false) {
  const wd = symbolWatchdogs.get(accountId);
  if (wd) {
    clearTimeout(wd);
    symbolWatchdogs.delete(accountId);
  }
  stateMtimeCache.delete(accountId);
  stateValueCache.delete(accountId);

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
  // Match both POSIX `/` and Wine `Z:\` backslash process cmdlines!
  if (process.platform === 'linux' && accountId && /^[a-zA-Z0-9_-]+$/.test(accountId)) {
    try {
      execFileSync('pkill', ['-f', `nexacopier-nodes[/\\\\]${accountId}[/\\\\]`], {
        stdio: 'ignore',
      });
    } catch {
      // no matching process
    }
  }
  if (removeDir && accountId && /^[a-zA-Z0-9_-]+$/.test(accountId)) {
    const nodeDir = path.join(NODES_DIR, accountId);
    try {
      fs.rmSync(nodeDir, { recursive: true, force: true });
    } catch {
      // ignore
    }
  }
}

export function getActiveVpsNodesCount() {
  if (process.platform !== 'linux') return runningProcs.size;
  try {
    const out = execFileSync('pgrep', ['-cf', 'nexacopier-nodes[/\\\\].*[/\\\\]terminal'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    return Number(out) || 0;
  } catch {
    return 0;
  }
}

/**
 * Reads live state written by NexaCopierBridge.ex5 with mtime stat caching
 * (0 JSON parse / file read overhead when nexa_state.json hasn't changed).
 */
export function readVpsNodeState(accountId) {
  const statePath = path.join(NODES_DIR, accountId, 'MQL5', 'Files', 'nexa_state.json');
  try {
    const stat = fs.statSync(statePath);
    const prevMtime = stateMtimeCache.get(accountId);
    if (prevMtime === stat.mtimeMs && stateValueCache.has(accountId)) {
      return stateValueCache.get(accountId);
    }
    const raw = fs.readFileSync(statePath, 'utf8').trim();
    if (!raw) return stateValueCache.get(accountId) || null;
    const parsed = JSON.parse(raw);
    stateMtimeCache.set(accountId, stat.mtimeMs);
    stateValueCache.set(accountId, parsed);
    return parsed;
  } catch {
    return null;
  }
}

export function appendVpsNodeCommand(accountId, cmd) {
  const filesDir = path.join(NODES_DIR, accountId, 'MQL5', 'Files');
  if (!fs.existsSync(filesDir)) return false;
  const cmdPath = path.join(filesDir, 'nexa_commands.txt');
  const line = `${cmd.id}|${cmd.type}|${cmd.symbol}|${cmd.side}|${cmd.lots || 0}|${cmd.sl || 0}|${cmd.tp || 0}\n`;
  fs.appendFileSync(cmdPath, line, 'utf8');
  return true;
}
