import React, { useState } from 'react';
import { X, Copy, Check, Download, Webhook, Terminal } from 'lucide-react';
import { CockpitAccount } from '../../types/cockpit';

interface BridgeSetupModalProps {
  account: CockpitAccount | null;
  onClose: () => void;
}

export const BridgeSetupModal: React.FC<BridgeSetupModalProps> = ({ account, onClose }) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (!account) return null;

  const origin =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : 'https://nexacopier.com';
  const token = account.eaToken || '';
  const plat = account.platform.toLowerCase();
  const isTradingView = plat.includes('tradingview');

  const copyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2200);
  };

  const webhookUrl = `${origin}/api/webhooks/tradingview/${token}`;
  const tvStrategyJson = `{"action":"{{strategy.order.action}}","symbol":"{{ticker}}","lots":0.10}`;
  const tvCloseJson = `{"action":"close","symbol":"{{ticker}}"}`;

  let downloadHref = '/ea/nexacopier_bridge.py';
  let downloadLabel = 'Download Universal REST/FIX Bridge (.py)';
  let steps: string[] = [
    'Download the official NexaCopier Bridge script below.',
    `Set NEXA_TOKEN="${token}" and start the bridge against your ${account.platform} account.`,
    'Status automatically switches to Connected once the first live heartbeat arrives.',
  ];

  if (plat.includes('ctrader')) {
    downloadHref = '/ea/NexaCopierCTraderBot.cs';
    downloadLabel = 'Download cTrader Automate cBot (NexaCopierCTraderBot.cs)';
    steps = [
      'Open cTrader Desktop → Automate tab → click "+ New" cBot and paste NexaCopierCTraderBot.cs, then click Build.',
      `Attach the cBot to any chart, paste your Account Token (${token}), and grant Full Access.`,
      'Click Start cBot — your real cTrader balance, equity, and live Master/Slave trades sync immediately!',
    ];
  } else if (plat.includes('ninjatrader')) {
    downloadHref = '/ea/NexaCopierNinjaBridge.cs';
    downloadLabel = 'Download NinjaTrader 8 Bridge (NexaCopierNinjaBridge.cs)';
    steps = [
      'Open NinjaTrader 8 → New → NinjaScript Editor → Strategies → create NexaCopierNinjaBridge and press F5 (Compile).',
      `Add NexaCopierNinjaBridge to any chart, paste Account Token (${token}), and enable the strategy.`,
      'Your real Rithmic / CQG / Continuum / Prop-Firm account connects live within 1 second.',
    ];
  } else if (plat.includes('5')) {
    downloadHref = '/ea/NexaCopierBridge.mq5';
    downloadLabel = 'Download MT5 Expert Advisor (NexaCopierBridge.mq5)';
  } else if (plat.includes('4')) {
    downloadHref = '/ea/NexaCopierBridge.mq4';
    downloadLabel = 'Download MT4 Expert Advisor (NexaCopierBridge.mq4)';
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="relative w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#0C1017] border border-slate-200 dark:border-white/15 p-5 sm:p-7 shadow-2xl text-slate-900 dark:text-white">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="cursor-pointer absolute top-4 right-4 sm:top-5 sm:right-5 p-2 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 transition"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3.5 mb-5 pr-8">
          <div className="w-11 h-11 rounded-2xl flex items-center justify-center border shrink-0 bg-emerald-500/15 border-emerald-500/35 text-emerald-600 dark:text-emerald-400">
            {isTradingView ? <Webhook className="w-5 h-5" /> : <Terminal className="w-5 h-5" />}
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              {isTradingView ? 'Live TradingView Signal Master' : `${account.platform} Live Bridge`}
            </span>
            <h3 className="text-lg sm:text-xl font-extrabold tracking-tight">{account.nickname}</h3>
          </div>
        </div>

        {isTradingView ? (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                1. Paste This Webhook URL in Your TradingView Alert
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={webhookUrl}
                  className="flex-1 rounded-xl bg-slate-50 dark:bg-[#070A0F] border border-slate-200 dark:border-white/15 px-3.5 py-2.5 text-xs font-mono text-emerald-600 dark:text-emerald-400"
                />
                <button
                  type="button"
                  onClick={() => copyText('url', webhookUrl)}
                  className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs shrink-0"
                >
                  {copiedKey === 'url' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedKey === 'url' ? 'Copied' : 'Copy URL'}</span>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                2. TradingView Alert Message JSON (Open Buy / Sell)
              </label>
              <div className="flex items-center gap-2">
                <code className="flex-1 rounded-xl bg-slate-50 dark:bg-[#070A0F] border border-slate-200 dark:border-white/15 px-3.5 py-2.5 text-xs font-mono overflow-x-auto">
                  {tvStrategyJson}
                </code>
                <button
                  type="button"
                  onClick={() => copyText('open', tvStrategyJson)}
                  className="cursor-pointer px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-white/10 font-bold text-xs shrink-0"
                >
                  {copiedKey === 'open' ? 'Copied!' : 'Copy'}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                3. Close Position Alert Message JSON
              </label>
              <div className="flex items-center gap-2">
                <code className="flex-1 rounded-xl bg-slate-50 dark:bg-[#070A0F] border border-slate-200 dark:border-white/15 px-3.5 py-2.5 text-xs font-mono overflow-x-auto">
                  {tvCloseJson}
                </code>
                <button
                  type="button"
                  onClick={() => copyText('close', tvCloseJson)}
                  className="cursor-pointer px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-white/10 font-bold text-xs shrink-0"
                >
                  {copiedKey === 'close' ? 'Copied!' : 'Copy'}
                </button>
              </div>
            </div>

            <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/25 p-3.5 text-xs text-slate-600 dark:text-slate-300">
              Every alert sent to this URL immediately executes across all Slave accounts linked to{' '}
              <strong>{account.nickname}</strong> (MT4, MT5, cTrader, DXtrade, TradeLocker, Tradovate, NinjaTrader &amp; Fortex).
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                Your Unique Account Token ({account.role})
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={token}
                  className="flex-1 rounded-xl bg-slate-50 dark:bg-[#070A0F] border border-slate-200 dark:border-white/15 px-3.5 py-2.5 text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400"
                />
                <button
                  type="button"
                  onClick={() => copyText('token', token)}
                  className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs shrink-0"
                >
                  {copiedKey === 'token' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedKey === 'token' ? 'Copied' : 'Copy Token'}</span>
                </button>
              </div>
            </div>

            <a
              href={downloadHref}
              download
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-gradient-to-r from-[#34D399] to-[#10B981] text-slate-950 font-bold text-sm shadow-sm hover:opacity-95 transition"
            >
              <Download className="w-4 h-4" />
              <span>{downloadLabel}</span>
            </a>

            <div className="rounded-2xl bg-slate-50 dark:bg-[#080C12] border border-slate-200 dark:border-white/10 p-4 space-y-2 text-xs text-slate-600 dark:text-slate-300">
              <div className="font-bold text-slate-900 dark:text-white uppercase tracking-wider text-[11px]">
                Quick 30-Second Live Activation
              </div>
              {steps.map((st, idx) => (
                <div key={idx} className="flex items-start gap-2">
                  <span className="font-mono font-bold text-emerald-500">{idx + 1}.</span>
                  <span>{st}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer px-5 py-2.5 rounded-xl border border-slate-300 dark:border-white/15 font-bold text-sm"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
