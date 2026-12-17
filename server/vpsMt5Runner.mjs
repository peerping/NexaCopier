import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const MT5_BASE_DIR = process.env.NEXA_MT5_DIR || '/opt/nexacopier-mt5';
const NODES_DIR = process.env.NEXA_NODES_DIR || '/var/www/nexacopier-nodes';
// Use direct localhost inside the VPS for 0.4ms latency and zero Wine TLS/CA issues
const LOCAL_API_URL = `http://127.0.0.1:${process.env.PORT || 4000}`;

const runningProcs = new Map();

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
 * Starts an isolated headless MT5 terminal instance on the VPS for a user's account.
 */
export function startVpsMt5Node({ accountId, loginId, password, brokerServer, eaToken }) {
  if (!isVpsMt5EngineReady()) {
    return {
      started: false,
      reason: 'Headless MT5 engine not installed yet at /opt/nexacopier-mt5',
    };
  }

  stopVpsMt5Node(accountId);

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

  // Copy broker servers.dat from base MT5 Config if present (for OctaFX-Demo, etc.)
  const baseServersDat = path.join(MT5_BASE_DIR, 'Config', 'servers.dat');
  const nodeServersDat = path.join(configDir, 'servers.dat');
  if (fs.existsSync(baseServersDat) && !fs.existsSync(nodeServersDat)) {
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
    `Server=${brokerServer}`,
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
    `Server=${brokerServer}`,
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
    'Symbol=EURUSD',
    'Period=M1',
  ]);

  const wineIniPath = toWinePath(iniPath);
  const logOut = fs.openSync(path.join(nodeDir, 'mt5.log'), 'a');

  const child = spawn(
    'xvfb-run',
    ['-a', 'wine', nodeExe, '/portable', `/config:${wineIniPath}`],
    {
      cwd: nodeDir,
      env: {
        ...process.env,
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

  return {
    started: true,
    pid: child.pid,
    nodeDir,
  };
}

export function stopVpsMt5Node(accountId) {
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
