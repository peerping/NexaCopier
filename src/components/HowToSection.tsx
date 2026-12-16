import React, { useState } from 'react';
import {
  Link2,
  Layers,
  Sliders,
  Zap,
  ArrowRight,
  CheckCircle2,
  Server,
} from 'lucide-react';

interface HowToSectionProps {
  onLaunchCockpit: () => void;
}

const STEPS = [
  {
    number: '01',
    icon: Link2,
    title: 'Connect Your Master Account',
    short: 'MT4, MT5, cTrader, TradingView or Futures',
    description:
      'Add your signal or master trading account in under 30 seconds using encrypted cloud credentials or our instant TradingView Webhook URL. No VPS, no EA downloads, and no terminal left running.',
    highlight: 'Encrypted TLS 1.3 + Read-Only Master Option',
  },
  {
    number: '02',
    icon: Layers,
    title: 'Attach Unlimited Slave Accounts',
    short: 'Mix & match any supported broker or prop firm',
    description:
      'Link your funded prop accounts, personal brokerage accounts, or investor accounts across MT4, MT5, cTrader, DXtrade, Tradovate, NinjaTrader, LMax, FXCM, and Fortex.',
    highlight: 'Cross-Platform Symbol Auto-Mapping (e.g. XAUUSD ↔ GOLD)',
  },
  {
    number: '03',
    icon: Sliders,
    title: 'Configure Risk & Lot Multipliers',
    short: 'Risk %, fixed lot, equity ratio, or prop-safe mode',
    description:
      'Set per-account lot multipliers, max daily drawdown equity protectors, reverse-copying, news filters, and randomized micro-delays tailored for prop firm compliance.',
    highlight: 'Built-in Daily Drawdown & Equity Guard',
  },
  {
    number: '04',
    icon: Zap,
    title: 'Place One Trade — Copy Instantly',
    short: 'Sub-15ms institutional cloud replication',
    description:
      'Execute normally on your Master platform (desktop, mobile, or TradingView). NexaCopier mirrors entries, partial closes, SL/TP updates, and trailing stops to every account in milliseconds.',
    highlight: '99.99% Uptime across LD4, NY4 & TY3 Nodes',
  },
];

export const HowToSection: React.FC<HowToSectionProps> = ({ onLaunchCockpit }) => {
  const [activeStep, setActiveStep] = useState(0);
  const [multiplier, setMultiplier] = useState<number>(1);
  const baseLots = 2.0;

  return (
    <section
      id="how-to"
      className="py-24 sm:py-28 bg-white dark:bg-[#080B10] border-t border-slate-200/70 dark:border-white/8 transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
        {/* Heading */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-semibold uppercase tracking-wider bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 mb-4">
            📘 60-Second Cloud Setup
          </span>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            How to Use{' '}
            <span className="bg-gradient-to-r from-emerald-500 to-teal-400 bg-clip-text text-transparent">
              NexaCopier
            </span>
          </h2>
          <p className="mt-4 text-base sm:text-lg text-slate-600 dark:text-slate-400">
            Zero VPS servers. Zero complex scripts. Connect your accounts once and mirror every
            execution from the cloud automatically.
          </p>
        </div>

        {/* 12-Col Layout: Steps on Left, Interactive Live Sync Simulator on Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Left: 4 Interactive Steps */}
          <div className="lg:col-span-6 space-y-3.5">
            {STEPS.map((step, idx) => {
              const Icon = step.icon;
              const isSelected = activeStep === idx;
              return (
                <button
                  key={step.number}
                  type="button"
                  onClick={() => setActiveStep(idx)}
                  className={`cursor-pointer w-full text-left rounded-2xl p-5 sm:p-6 border transition-all duration-200 ${
                    isSelected
                      ? 'bg-emerald-50/70 dark:bg-emerald-500/[0.08] border-emerald-500/50 shadow-[0_8px_30px_rgba(16,185,129,0.12)]'
                      : 'bg-slate-50/70 dark:bg-[#0D1118] border-slate-200/80 dark:border-white/8 hover:border-emerald-500/30'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 font-bold text-sm transition-colors ${
                        isSelected
                          ? 'bg-emerald-500 text-slate-950 shadow-[0_0_20px_rgba(16,185,129,0.4)]'
                          : 'bg-white dark:bg-white/5 text-emerald-600 dark:text-emerald-400 border border-slate-200 dark:border-white/10'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400">
                          STEP {step.number}
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 hidden sm:inline">
                          {step.short}
                        </span>
                      </div>
                      <h3 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                        {step.title}
                      </h3>
                      <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                        {step.description}
                      </p>
                      {isSelected && (
                        <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{step.highlight}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Interactive Cloud Sync Visualizer */}
          <div className="lg:col-span-6 lg:sticky lg:top-24">
            <div className="rounded-3xl bg-[#0B0F15] border border-slate-800 p-6 sm:p-8 text-white shadow-[0_24px_70px_rgba(0,0,0,0.28)] relative overflow-hidden">
              <div className="absolute -top-24 -right-24 w-64 h-64 rounded-full bg-emerald-500/15 blur-[90px] pointer-events-none" />

              {/* Top Window Header */}
              <div className="flex items-center justify-between pb-5 border-b border-white/10">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
                    <Server className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white">NexaCloud Routing Engine</div>
                    <div className="text-xs text-slate-400">LD4 Institutional Cluster • Live Preview</div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  11ms Sync
                </span>
              </div>

              {/* Master Execution Card */}
              <div className="mt-6 rounded-2xl bg-white/[0.04] border border-emerald-500/35 p-4">
                <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                  <span className="font-semibold text-emerald-400 uppercase tracking-wider">
                    Master Account • MetaTrader 5
                  </span>
                  <span className="font-mono">ID #882941</span>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-lg font-extrabold tracking-tight text-white">
                      BUY {baseLots.toFixed(2)} Lots{' '}
                      <span className="text-emerald-400">XAUUSD</span>
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      Entry: 2,648.40 • SL: 2,641.00 • TP: 2,665.00
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 text-xs font-mono font-bold">
                    EXECUTED
                  </span>
                </div>
              </div>

              {/* Interactive Multiplier Selector */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Test Risk Multiplier:
                </span>
                <div className="inline-flex rounded-xl bg-white/5 p-1 border border-white/10">
                  {[0.5, 1, 1.5, 2].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setMultiplier(val)}
                      className={`cursor-pointer px-3 py-1 rounded-lg text-xs font-bold transition ${
                        multiplier === val
                          ? 'bg-emerald-500 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {val}x
                    </button>
                  ))}
                </div>
              </div>

              {/* Replicated Slave Accounts */}
              <div className="mt-5 space-y-2.5">
                {[
                  { platform: 'cTrader Prop #104', symbol: 'XAUUSD', scale: 1, ms: '9ms' },
                  { platform: 'DXtrade Funded #209', symbol: 'GOLD.pro', scale: 0.5, ms: '12ms' },
                  { platform: 'Tradovate Futures #318', symbol: 'MGCZ6', scale: 2, ms: '11ms', unit: 'cts' },
                  { platform: 'MT4 Personal #412', symbol: 'XAUUSD.m', scale: 1, ms: '13ms' },
                ].map((slave) => {
                  const qty = (baseLots * multiplier * slave.scale).toFixed(slave.unit ? 0 : 2);
                  return (
                    <div
                      key={slave.platform}
                      className="flex items-center justify-between rounded-xl bg-[#070A0F] border border-white/8 px-4 py-3 hover:border-emerald-500/35 transition"
                    >
                      <div>
                        <div className="text-sm font-semibold text-white">{slave.platform}</div>
                        <div className="text-xs text-slate-400 font-mono">
                          Mapped → {slave.symbol}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-bold text-emerald-400 font-mono">
                          BUY {qty} {slave.unit || 'Lots'}
                        </div>
                        <div className="text-[11px] text-slate-400">Copied in {slave.ms}</div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* CTA */}
              <button
                type="button"
                onClick={onLaunchCockpit}
                className="cursor-pointer mt-6 w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl bg-gradient-to-r from-[#34D399] to-[#10B981] hover:from-[#6EE7B7] hover:to-[#10B981] text-slate-950 font-bold text-sm shadow-[0_0_28px_rgba(16,185,129,0.3)] transition"
              >
                <span>Open Interactive Cloud Cockpit</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
