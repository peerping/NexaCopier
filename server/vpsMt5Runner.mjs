import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const MT5_BASE_DIR = process.env.NEXA_MT5_DIR || '/opt/nexacopier-mt5';
const NODES_DIR = process.env.NEXA_NODES_DIR || '/var/www/nexacopier-nodes';
const API_BASE_URL = process.env.NEXA_PUBLIC_URL || 'https://nexacopier.com';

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
 * Uses a zero-disk hardlink of terminal64.exe inside nodeDir so `/portable` gives each
 * account its own isolated Data Folder, and passes a Wine `Z:\...` Windows path to `/config:`.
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

  // Hardlink terminal64.exe into nodeDir (0 extra bytes!) so /portable uses nodeDir as Data Folder
  const baseExe = path.join(MT5_BASE_DIR, 'terminal64.exe');
  const nodeExe = path.join(nodeDir, 'terminal64.exe');
  if (!fs.existsSync(nodeExe)) {
    try {
      fs.linkSync(baseExe, nodeExe);
    } catch {
      fs.copyFileSync(baseExe, nodeExe);
    }
  }

  // Copy compiled NexaCopierBridge.ex5 into this node's MQL5/Experts/
  const baseEx5 = path.join(MT5_BASE_DIR, 'MQL5', 'Experts', 'NexaCopierBridge.ex5');
  const nodeEx5 = path.join(expertsDir, 'NexaCopierBridge.ex5');
  if (fs.existsSync(baseEx5)) {
    fs.copyFileSync(baseEx5, nodeEx5);
  }

  // Write EA preset file with this account's unique token (UTF-16LE for MT5)
  const presetPath = path.join(presetsDir, 'nexa.set');
  writeUtf16LeIni(presetPath, [
    `ApiBaseUrl=${API_BASE_URL}`,
    `AccountToken=${eaToken}`,
    'SyncIntervalMs=1500',
    'MagicNumber=202600',
    'MaxDeviationPts=30',
  ]);

  // Write Config/common.ini so WebRequest to https://nexacopier.com is pre-authorized
  const commonIni = path.join(configDir, 'common.ini');
  writeUtf16LeIni(commonIni, [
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
    `WebRequestUrl=${API_BASE_URL}`,
  ]);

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
    `WebRequestUrl=${API_BASE_URL}`,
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
