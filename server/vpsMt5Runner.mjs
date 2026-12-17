import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const MT5_BASE_DIR = process.env.NEXA_MT5_DIR || '/opt/nexacopier-mt5';
const NODES_DIR = process.env.NEXA_NODES_DIR || '/var/www/nexacopier-nodes';
const API_BASE_URL = process.env.NEXA_PUBLIC_URL || 'https://nexacopier.com';

const runningProcs = new Map();

/**
 * Checks whether the self-hosted headless MT5 + Wine engine is installed on this Linux VPS.
 */
export function isVpsMt5EngineReady() {
  const terminalExe = path.join(MT5_BASE_DIR, 'terminal64.exe');
  return process.platform === 'linux' && fs.existsSync(terminalExe);
}

/**
 * Starts a real headless MT5 terminal instance on the VPS for a user's account,
 * pre-configured with their broker Login, Password, Server, and invisible NexaCopierBridge EA.
 */
export function startVpsMt5Node({ accountId, loginId, password, brokerServer, eaToken }) {
  if (!isVpsMt5EngineReady()) {
    return {
      started: false,
      reason: 'Headless MT5 engine not installed yet at /opt/nexacopier-mt5',
    };
  }

  // Stop any existing instance for this account
  stopVpsMt5Node(accountId);

  const nodeDir = path.join(NODES_DIR, accountId);
  const configDir = path.join(nodeDir, 'config');
  const expertsDir = path.join(nodeDir, 'MQL5', 'Experts');
  const presetsDir = path.join(nodeDir, 'MQL5', 'Presets');
  fs.mkdirSync(configDir, { recursive: true });
  fs.mkdirSync(expertsDir, { recursive: true });
  fs.mkdirSync(presetsDir, { recursive: true });

  // Copy compiled NexaCopierBridge.ex5 if present in base MT5 dir
  const baseEx5 = path.join(MT5_BASE_DIR, 'MQL5', 'Experts', 'NexaCopierBridge.ex5');
  const nodeEx5 = path.join(expertsDir, 'NexaCopierBridge.ex5');
  if (fs.existsSync(baseEx5)) {
    fs.copyFileSync(baseEx5, nodeEx5);
  }

  // Write EA preset file with this account's unique token
  const presetPath = path.join(presetsDir, 'nexa.set');
  const presetContent = [
    `ApiBaseUrl=${API_BASE_URL}`,
    `AccountToken=${eaToken}`,
    `SyncIntervalMs=1500`,
    `MagicNumber=202600`,
    `MaxDeviationPts=30`,
  ].join('\r\n');
  fs.writeFileSync(presetPath, presetContent, 'utf8');

  // Write MT5 startup config (auto-login + auto-attach NexaCopierBridge EA + allow WebRequest)
  const iniPath = path.join(configDir, 'startup.ini');
  const iniContent = [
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
    `WebRequestUrl=${API_BASE_URL}`,
    '[StartUp]',
    'Expert=NexaCopierBridge',
    'ExpertParameters=nexa.set',
    'Symbol=EURUSD',
    'Period=M1',
  ].join('\r\n');
  fs.writeFileSync(iniPath, iniContent, 'utf8');

  // Also ensure common.ini allows WebRequest to https://nexacopier.com
  const commonIni = path.join(configDir, 'common.ini');
  if (!fs.existsSync(commonIni)) {
    fs.writeFileSync(
      commonIni,
      `[Experts]\r\nEnabled=1\r\nAllowLiveTrading=1\r\nWebRequest=1\r\nWebRequestUrl=${API_BASE_URL}\r\n`,
      'utf8'
    );
  }

  // Copy terminal64.exe symlink or run from nodeDir using /portable
  const terminalExe = path.join(MT5_BASE_DIR, 'terminal64.exe');
  const logOut = fs.openSync(path.join(nodeDir, 'mt5.log'), 'a');

  const child = spawn(
    'xvfb-run',
    ['-a', 'wine', terminalExe, '/portable', `/config:${iniPath}`],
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
