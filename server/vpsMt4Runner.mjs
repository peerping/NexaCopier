import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { ensureSharedXvfb } from './vpsMt5Runner.mjs';

const MT4_BASE_DIR = process.env.NEXA_MT4_DIR || '/opt/nexacopier-mt4';
const NODES_DIR = process.env.NEXA_NODES_DIR || '/var/www/nexacopier-nodes';
const SHARED_DISPLAY = ':10';
const LOCAL_API_URL = `http://127.0.0.1:${process.env.PORT || 4000}`;

const runningMt4Procs = new Map();
const mt4Watchdogs = new Map();
const mt4StateMtimeCache = new Map();
const mt4StateValueCache = new Map();

const FALLBACK_MT4_SYMBOLS = [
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
];

export function isVpsMt4EngineReady() {
  const terminalExe = path.join(MT4_BASE_DIR, 'terminal.exe');
  return process.platform === 'linux' && fs.existsSync(terminalExe);
}

export function hasMt4ServerFile(brokerServer) {
  const target = `${String(brokerServer || '').trim().toLowerCase()}.srv`;
  if (!target || target === '.srv') return false;
  const srcConfigDir = path.join(MT4_BASE_DIR, 'config');
  if (!fs.existsSync(srcConfigDir)) return false;
  try {
    return fs.readdirSync(srcConfigDir).some((f) => f.toLowerCase() === target);
  } catch {
    return false;
  }
}

function getInitialMt4Symbol(brokerServer) {
  const s = String(brokerServer || '').toLowerCase();
  if (s.includes('exness')) return 'EURUSDm';
  return 'EURUSD';
}

function didMt4NodeSync(nodeDir) {
  try {
    const logsDir = path.join(nodeDir, 'logs');
    if (!fs.existsSync(logsDir)) return false;
    const files = fs.readdirSync(logsDir).filter((f) => f.endsWith('.log')).sort();
    if (files.length === 0) return false;
    const latest = path.join(logsDir, files[files.length - 1]);
    const text = fs.readFileSync(latest, 'utf8');
    return text.includes('login on') || text.includes('authorized') || text.includes('ping');
  } catch {
    return false;
  }
}

function copyMt4Servers(destConfigDir) {
  const srcConfigDir = path.join(MT4_BASE_DIR, 'config');
  if (!fs.existsSync(srcConfigDir)) return;
  for (const file of fs.readdirSync(srcConfigDir)) {
    if (file.toLowerCase().endsWith('.srv')) {
      try {
        fs.copyFileSync(path.join(srcConfigDir, file), path.join(destConfigDir, file));
      } catch {
        // ignore individual copy error
      }
    }
  }
}

/**
 * Strips multi-chart default indicators from nodeDir/profiles/default so MT4 opens ONLY
 * the single lightweight MN1 startup chart instead of 4 indicator-heavy default charts!
 */
function prepareMinimalMt4Profile(nodeDir) {
  const defaultProfileDir = path.join(nodeDir, 'profiles', 'default');
  fs.mkdirSync(defaultProfileDir, { recursive: true });
  try {
    for (const f of fs.readdirSync(defaultProfileDir)) {
      if (f.toLowerCase().endsWith('.chr')) {
        fs.rmSync(path.join(defaultProfileDir, f), { force: true });
      }
    }
  } catch {
    // ignore
  }
  const templatesDir = path.join(nodeDir, 'templates');
  fs.mkdirSync(templatesDir, { recursive: true });
}

function launchMt4Process({
  accountId,
  loginId,
  password,
  brokerServer,
  eaToken,
  chartSymbol,
  retryIndex = 0,
}) {
  stopVpsMt4Node(accountId);

  const activeSymbol = chartSymbol || getInitialMt4Symbol(brokerServer);
  const nodeDir = path.join(NODES_DIR, accountId);
  const configDir = path.join(nodeDir, 'config');
  const expertsDir = path.join(nodeDir, 'MQL4', 'Experts');
  const presetsDir = path.join(nodeDir, 'MQL4', 'Presets');
  fs.mkdirSync(configDir, { recursive: true });
  fs.mkdirSync(expertsDir, { recursive: true });
  fs.mkdirSync(presetsDir, { recursive: true });

  const baseExe = path.join(MT4_BASE_DIR, 'terminal.exe');
  const nodeExe = path.join(nodeDir, 'terminal.exe');
  if (!fs.existsSync(nodeExe)) {
    try {
      fs.linkSync(baseExe, nodeExe);
    } catch {
      fs.copyFileSync(baseExe, nodeExe);
    }
  }

  prepareMinimalMt4Profile(nodeDir);
  copyMt4Servers(configDir);

  // Always refresh compiled NexaCopierBridge.ex4 from base engine
  const baseEx4 = path.join(MT4_BASE_DIR, 'MQL4', 'Experts', 'NexaCopierBridge.ex4');
  const nodeEx4 = path.join(expertsDir, 'NexaCopierBridge.ex4');
  if (fs.existsSync(baseEx4)) {
    fs.copyFileSync(baseEx4, nodeEx4);
  }

  fs.writeFileSync(
    path.join(presetsDir, 'nexa.set'),
    [
      `ApiBaseUrl=${LOCAL_API_URL}`,
      `AccountToken=${eaToken}`,
      'SyncIntervalMs=300',
      'MagicNumber=202600',
      'MaxDeviationPts=30',
    ].join('\r\n') + '\r\n',
    'utf8'
  );

  // Write MT4 startup.ini with Period=MN1 (Monthly), news disabled, DDE disabled
  const iniPath = path.join(configDir, 'startup.ini');
  fs.writeFileSync(
    iniPath,
    [
      `Login=${loginId}`,
      `Password=${password}`,
      `Server=${brokerServer}`,
      'AutoConfiguration=true',
      'EnableDDE=false',
      'EnableNews=false',
      `Symbol=${activeSymbol}`,
      'Period=MN1',
      'Expert=NexaCopierBridge',
      'ExpertParameters=nexa.set',
      'ExpertsEnable=true',
      'ExpertsDllImport=false',
      'ExpertsExpImport=false',
      'ExpertsTrades=true',
    ].join('\r\n') + '\r\n',
    'utf8'
  );

  const logOut = fs.openSync(path.join(nodeDir, 'mt4.log'), 'a');
  ensureSharedXvfb();

  const child = spawn(
    'nice',
    ['-n', '10', 'wine', nodeExe, '/portable', 'config/startup.ini'],
    {
      cwd: nodeDir,
      env: {
        ...process.env,
        DISPLAY: SHARED_DISPLAY,
        WINEPREFIX: process.env.MT4_WINEPREFIX || '/root/.wine-mt4',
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
  runningMt4Procs.set(accountId, child.pid);

  child.on('exit', () => {
    if (runningMt4Procs.get(accountId) === child.pid) {
      runningMt4Procs.delete(accountId);
    }
  });

  if (retryIndex < 5) {
    const timer = setTimeout(() => {
      mt4Watchdogs.delete(accountId);
      if (readVpsMt4NodeState(accountId)) return;
      if (!didMt4NodeSync(nodeDir)) return;
      const candidates = FALLBACK_MT4_SYMBOLS.filter((sym) => sym !== activeSymbol);
      const nextSymbol = candidates[retryIndex];
      if (nextSymbol) {
        launchMt4Process({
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
    mt4Watchdogs.set(accountId, timer);
  }

  return {
    started: true,
    pid: child.pid,
    nodeDir,
  };
}

export function startVpsMt4Node(opts) {
  if (!isVpsMt4EngineReady()) {
    return {
      started: false,
      reason: 'Headless MT4 engine not installed yet at /opt/nexacopier-mt4',
    };
  }
  return launchMt4Process(opts);
}

export function stopVpsMt4Node(accountId, removeDir = false) {
  const wd = mt4Watchdogs.get(accountId);
  if (wd) {
    clearTimeout(wd);
    mt4Watchdogs.delete(accountId);
  }
  mt4StateMtimeCache.delete(accountId);
  mt4StateValueCache.delete(accountId);

  const pid = runningMt4Procs.get(accountId);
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
    runningMt4Procs.delete(accountId);
  }
  // Crucial fix: match both POSIX `/` and Wine `Z:\var\www\nexacopier-nodes\<id>\terminal.exe` backslashes!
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

export function readVpsMt4NodeState(accountId) {
  const statePath = path.join(NODES_DIR, accountId, 'MQL4', 'Files', 'nexa_state.json');
  try {
    const stat = fs.statSync(statePath);
    const prevMtime = mt4StateMtimeCache.get(accountId);
    if (prevMtime === stat.mtimeMs && mt4StateValueCache.has(accountId)) {
      return mt4StateValueCache.get(accountId);
    }
    const raw = fs.readFileSync(statePath, 'utf8').trim();
    if (!raw) return mt4StateValueCache.get(accountId) || null;
    const parsed = JSON.parse(raw);
    mt4StateMtimeCache.set(accountId, stat.mtimeMs);
    mt4StateValueCache.set(accountId, parsed);
    return parsed;
  } catch {
    return null;
  }
}

export function appendVpsMt4NodeCommand(accountId, cmd) {
  const filesDir = path.join(NODES_DIR, accountId, 'MQL4', 'Files');
  if (!fs.existsSync(filesDir)) return false;
  const cmdPath = path.join(filesDir, 'nexa_commands.txt');
  const line = `${cmd.id}|${cmd.type}|${cmd.symbol}|${cmd.side}|${cmd.lots || 0}|${cmd.sl || 0}|${cmd.tp || 0}\n`;
  fs.appendFileSync(cmdPath, line, 'utf8');
  return true;
}
