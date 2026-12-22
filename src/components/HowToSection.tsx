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
    short: 'Sub-20ms institutional cloud replication',
    description:
      'Execute normally on your Master platform (desktop, mobile, or TradingView). NexaCopier mirrors entries, partial closes, SL/TP updates, and trailing stops to every account in milliseconds.',
    highlight: '99.99% Uptime across LD4, NY4 & TY3 Nodes',
  },
];

interface OrbitSlave {
  id: string;
  name: string;
  symbol: string;
  scale: number;
  ms: string;
  unit?: string;
  left: string;
  top: string;
}

// 6 exact radial positions around center (50%, 50%) at 38% radius
const ORBIT_SLAVES: OrbitSlave[] = [
  { id: 'mt4', name: 'MT4', symbol: 'XAUUSD.m', scale: 1, ms: '9ms', left: '50%', top: '12%' },
  { id: 'mt5', name: 'MT5 Prop', symbol: 'XAUUSDm', scale: 1, ms: '11ms', left: '82.9%', top: '31%' },
  { id: 'ctrader', name: 'cTrader', symbol: 'XAUUSD', scale: 1, ms: '10ms', left: '82.9%', top: '69%' },
  { id: 'dxtrade', name: 'DXtrade', symbol: 'GOLD.pro', scale: 0.5, ms: '12ms', left: '50%', top: '88%' },
  { id: 'tradovate', name: 'Tradovate', symbol: 'MGCZ6', scale: 2, ms: '13ms', unit: 'cts', left: '17.1%', top: '69%' },
  { id: 'ninja', name: 'NinjaTrader', symbol: 'GC', scale: 1, ms: '11ms', unit: 'cts', left: '17.1%', top: '31%' },
];

export const HowToSection: React.FC<HowToSectionProps> = ({ onLaunchCockpit }) => {
  const [activeStep, setActiveStep] = useState(0);
  const [multiplier, setMultiplier] = useState<number>(1);
  const baseLots = 2.0;

  return (
    <section
      id="how-to"
      className="py-24 sm:py-28 bg-gradient-to-b from-white via-slate-50/40 to-white dark:from-[#080B10] dark:via-[#090D14] dark:to-[#080B10] border-t border-slate-200/70 dark:border-white/8 transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
        {/* Heading */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 shadow-sm mb-4">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            60-Second Cloud Setup
          </span>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            How to Use{' '}
            <span className="bg-gradient-to-r from-emerald-500 via-emerald-400 to-teal-400 bg-clip-text text-transparent">
              NexaCopier
            </span>
          </h2>
          <p className="mt-4 text-base sm:text-lg text-slate-600 dark:text-slate-400">
            Zero VPS servers. Zero complex scripts. Connect your accounts once and mirror every
            execution from the cloud automatically.
          </p>
        </div>

        {/* 12-Col Equal-Height Layout: Luxurious Steps on Left, Circular Orbital Cloud Hub on Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-8 items-stretch">
          {/* Left: 4 Luxurious Interactive Steps */}
          <div className="lg:col-span-6 flex flex-col lg:justify-between gap-3.5 sm:gap-4 min-w-0">
            {STEPS.map((step, idx) => {
              const Icon = step.icon;
              const isSelected = activeStep === idx;
              return (
                <button
                  key={step.number}
                  type="button"
                  onClick={() => setActiveStep(idx)}
                  className={`cursor-pointer group relative flex-none lg:flex-auto h-auto flex flex-col items-stretch justify-center w-full max-w-full min-w-0 text-left rounded-2xl p-4 sm:p-6 border transition-all duration-300 ${
                    isSelected
                      ? 'bg-gradient-to-br from-white via-emerald-50/50 to-teal-50/40 dark:from-[#0F1722] dark:via-emerald-500/[0.08] dark:to-[#0D131D] border-emerald-500/55 shadow-[0_14px_40px_rgba(16,185,129,0.14)] sm:-translate-y-0.5'
                      : 'bg-white/90 dark:bg-[#0C1018]/90 border-slate-200/90 dark:border-white/8 hover:border-emerald-500/35 hover:shadow-[0_10px_28px_rgba(15,23,42,0.06)] dark:hover:shadow-[0_10px_28px_rgba(0,0,0,0.35)] sm:hover:-translate-y-0.5'
                  }`}
                >
                  {/* Luxury Active Emerald Left Accent Bar */}
                  <div
                    className={`absolute left-0 top-3.5 bottom-3.5 w-1 rounded-r-full transition-all duration-300 ${
                      isSelected
                        ? 'bg-gradient-to-b from-emerald-400 via-emerald-500 to-teal-500 opacity-100'
                        : 'bg-emerald-500/40 opacity-0 group-hover:opacity-60'
                    }`}
                  />

                  <div className="flex items-start gap-3 sm:gap-4 pl-1.5 w-full min-w-0">
                    <div
                      className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl flex items-center justify-center shrink-0 font-bold text-sm transition-all duration-300 ${
                        isSelected
                          ? 'bg-gradient-to-br from-[#34D399] to-[#059669] text-slate-950 shadow-[0_8px_24px_rgba(16,185,129,0.42)]'
                          : 'bg-slate-50 dark:bg-white/[0.04] text-emerald-600 dark:text-emerald-400 border border-slate-200/80 dark:border-white/10 group-hover:border-emerald-500/35'
                      }`}
                    >
                      <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                    <div className="flex-1 min-w-0 max-w-full">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold tracking-wider ${
                            isSelected
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                              : 'bg-slate-100 dark:bg-white/[0.06] text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          STEP {step.number}
                        </span>
                        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 hidden sm:inline truncate">
                          {step.short}
                        </span>
                      </div>
                      <h3 className="mt-2 text-base sm:text-[19px] font-extrabold tracking-tight text-slate-900 dark:text-white break-words">
                        {step.title}
                      </h3>
                      <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed break-words whitespace-normal">
                        {step.description}
                      </p>
                      {isSelected && (
                        <div className="mt-3 flex sm:inline-flex items-start sm:items-center gap-1.5 max-w-full px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-[11px] sm:text-xs font-semibold leading-snug text-emerald-700 dark:text-emerald-300">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5 sm:mt-0" />
                          <span className="min-w-0 break-words whitespace-normal">{step.highlight}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Luxury Circular Orbital Hub (Equal Height & Fully Responsive) */}
          <div className="lg:col-span-6 flex">
            <div className="w-full h-full flex flex-col justify-between rounded-[28px] bg-gradient-to-br from-[#060B12] via-[#09131D] to-[#061815] border border-emerald-500/25 p-5 sm:p-7 text-white shadow-[0_28px_80px_rgba(0,0,0,0.34),0_0_50px_rgba(16,185,129,0.1)] relative overflow-hidden">
              {/* Top Luxury Emerald Shimmer Line */}
              <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-emerald-400 to-transparent opacity-80" />
              {/* Subtle Architectural Grid */}
              <div
                className="absolute inset-0 pointer-events-none opacity-35"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.035) 1px, transparent 1px)',
                  backgroundSize: '36px 36px',
                  maskImage: 'radial-gradient(ellipse at center, black 45%, transparent 92%)',
                }}
              />
              {/* Ambient Radial Emerald Glow */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-emerald-500/15 blur-[95px] pointer-events-none" />

              {/* Top Header Row */}
              <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center shadow-[0_0_18px_rgba(16,185,129,0.25)]">
                    <Server className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white tracking-tight">
                      NexaCloud Orbital Sync
                    </div>
                    <div className="text-[11px] text-slate-400">
                      1 Master → Every Account • Live Preview
                    </div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-400/35">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  ⚡ Sub-20ms Sync
                </span>
              </div>

              {/* Interactive Risk Multiplier Bar */}
              <div className="relative z-10 mt-4 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  Master Signal: <span className="text-emerald-400 font-mono">BUY {baseLots.toFixed(2)} XAUUSD</span>
                </span>
                <div className="inline-flex items-center gap-1 rounded-xl bg-white/[0.05] p-1 border border-white/10">
                  {[0.5, 1, 1.5, 2].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setMultiplier(val)}
                      className={`cursor-pointer px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                        multiplier === val
                          ? 'bg-emerald-500 text-slate-950 shadow-[0_0_14px_rgba(16,185,129,0.5)]'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {val}x
                    </button>
                  ))}
                </div>
              </div>

              {/* Circular Orbital Hub Stage — Centered vertically to match Left Column height */}
              <div className="relative z-10 flex-1 flex items-center justify-center py-5 sm:py-6">
              <div className="relative mx-auto w-full max-w-[300px] min-[400px]:max-w-[365px] sm:max-w-[430px] aspect-square">
                {/* SVG Orbital Rings, Radial Beams & Glowing Pulse Dots */}
                <svg
                  className="absolute inset-0 w-full h-full pointer-events-none"
                  viewBox="0 0 440 440"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <defs>
                    <linearGradient id="howToBeam" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#34D399" stopOpacity="0.95" />
                      <stop offset="100%" stopColor="#10B981" stopOpacity="0.3" />
                    </linearGradient>
                  </defs>

                  {/* Concentric Orbital Circles */}
                  <circle
                    cx="220"
                    cy="220"
                    r="204"
                    stroke="rgba(52,211,153,0.12)"
                    strokeWidth="1"
                    strokeDasharray="4 6"
                  />
                  <circle
                    cx="220"
                    cy="220"
                    r="167"
                    stroke={activeStep === 1 ? 'rgba(52,211,153,0.65)' : 'rgba(52,211,153,0.34)'}
                    strokeWidth="1.5"
                    strokeDasharray="7 7"
                  />
                  <circle
                    cx="220"
                    cy="220"
                    r="112"
                    stroke="rgba(52,211,153,0.2)"
                    strokeWidth="1"
                  />

                  {/* 6 Radial Spokes from Center (220,220) to Each Satellite */}
                  <line x1="220" y1="220" x2="220" y2="53" stroke="url(#howToBeam)" strokeWidth="2" />
                  <line x1="220" y1="220" x2="365" y2="136" stroke="url(#howToBeam)" strokeWidth="2" />
                  <line x1="220" y1="220" x2="365" y2="304" stroke="url(#howToBeam)" strokeWidth="2" />
                  <line x1="220" y1="220" x2="220" y2="387" stroke="url(#howToBeam)" strokeWidth="2" />
                  <line x1="220" y1="220" x2="75" y2="304" stroke="url(#howToBeam)" strokeWidth="2" />
                  <line x1="220" y1="220" x2="75" y2="136" stroke="url(#howToBeam)" strokeWidth="2" />

                  {/* Glowing Signal Pulse Dots on Each Spoke */}
                  <circle cx="220" cy="126" r="4" fill="#6EE7B7" className="animate-pulse" />
                  <circle cx="302" cy="173" r="4" fill="#6EE7B7" className="animate-pulse" />
                  <circle cx="302" cy="267" r="4" fill="#6EE7B7" className="animate-pulse" />
                  <circle cx="220" cy="314" r="4" fill="#6EE7B7" className="animate-pulse" />
                  <circle cx="138" cy="267" r="4" fill="#6EE7B7" className="animate-pulse" />
                  <circle cx="138" cy="173" r="4" fill="#6EE7B7" className="animate-pulse" />
                </svg>

                {/* Center Glowing MT5 Master Circle */}
                <div
                  className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[104px] h-[104px] min-[400px]:w-[122px] min-[400px]:h-[122px] sm:w-[144px] sm:h-[144px] rounded-full bg-[radial-gradient(circle_at_35%_30%,#14362C_0%,#091B18_65%,#061113_100%)] border-2 flex flex-col items-center justify-center text-center z-20 transition-all duration-300 ${
                    activeStep === 0 || activeStep === 3
                      ? 'border-emerald-300 shadow-[0_0_0_8px_rgba(16,185,129,0.14),0_0_0_18px_rgba(16,185,129,0.06),0_0_50px_rgba(16,185,129,0.5)] scale-105'
                      : 'border-emerald-400/80 shadow-[0_0_0_8px_rgba(16,185,129,0.1),0_0_40px_rgba(16,185,129,0.35)]'
                  }`}
                >
                  <span className="px-2 py-0.5 rounded-full bg-gradient-to-r from-emerald-300 to-emerald-400 text-slate-950 text-[8px] sm:text-[9px] font-black uppercase tracking-widest mb-0.5 sm:mb-1">
                    Master
                  </span>
                  <div className="text-xl min-[400px]:text-2xl sm:text-3xl font-black tracking-tight text-white leading-none">
                    MT5
                  </div>
                  <div className="mt-0.5 sm:mt-1 text-[9px] sm:text-[11px] font-bold text-emerald-300">
                    1 Trade Signal
                  </div>
                  <div className="text-[8px] sm:text-[10px] font-medium text-slate-400">
                    Auto-Broadcast
                  </div>
                </div>

                {/* 6 Surrounding Circular Slave Nodes */}
                {ORBIT_SLAVES.map((slave) => {
                  const qty = (baseLots * multiplier * slave.scale).toFixed(slave.unit ? 0 : 2);
                  return (
                    <div
                      key={slave.id}
                      style={{ left: slave.left, top: slave.top }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 w-[72px] h-[72px] min-[400px]:w-[84px] min-[400px]:h-[84px] sm:w-[104px] sm:h-[104px] rounded-full bg-gradient-to-br from-[#101B29]/95 to-[#080E18]/98 border flex flex-col items-center justify-center text-center z-10 transition-all duration-300 hover:scale-110 hover:border-emerald-300 ${
                        activeStep === 1 || activeStep === 2
                          ? 'border-emerald-400/65 shadow-[0_12px_28px_rgba(0,0,0,0.55),0_0_24px_rgba(16,185,129,0.25)]'
                          : 'border-emerald-400/40 shadow-[0_12px_28px_rgba(0,0,0,0.5),0_0_18px_rgba(16,185,129,0.14)]'
                      }`}
                    >
                      <span className="text-[7px] min-[400px]:text-[8px] sm:text-[9px] font-extrabold uppercase tracking-wider text-emerald-400 leading-none">
                        Slave
                      </span>
                      <span className="mt-0.5 text-[10px] min-[400px]:text-[11px] sm:text-sm font-extrabold text-white tracking-tight leading-tight">
                        {slave.name}
                      </span>
                      <span className="mt-0.5 text-[8px] min-[400px]:text-[9px] sm:text-[10px] font-mono font-bold text-emerald-300/95 leading-none">
                        {qty} {slave.unit || 'L'}
                      </span>
                      <span className="mt-0.5 sm:mt-1 px-1.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-[7px] min-[400px]:text-[8px] sm:text-[9px] font-bold text-emerald-300 leading-none">
                        ✓ {slave.ms}
                      </span>
                    </div>
                  );
                })}
              </div>
              </div>

              {/* Luxury Bottom Telemetry Strip + CTA */}
              <div className="relative z-10 space-y-3.5 pt-3 border-t border-white/10">
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-white/[0.04] border border-white/8 px-2 py-2">
                    <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                      Avg Speed
                    </div>
                    <div className="text-xs sm:text-sm font-extrabold text-emerald-400 mt-0.5">
                      11ms Cloud
                    </div>
                  </div>
                  <div className="rounded-xl bg-white/[0.04] border border-white/8 px-2 py-2">
                    <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                      Symbol Map
                    </div>
                    <div className="text-xs sm:text-sm font-extrabold text-white mt-0.5">
                      Automatic
                    </div>
                  </div>
                  <div className="rounded-xl bg-white/[0.04] border border-white/8 px-2 py-2">
                    <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                      Risk Mode
                    </div>
                    <div className="text-xs sm:text-sm font-extrabold text-emerald-300 mt-0.5">
                      {multiplier}x Scaled
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onLaunchCockpit}
                  className="cursor-pointer w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl bg-gradient-to-r from-[#34D399] to-[#10B981] hover:from-[#6EE7B7] hover:to-[#10B981] text-slate-950 font-bold text-sm shadow-[0_0_28px_rgba(16,185,129,0.32)] transition"
                >
                  <span>Open Interactive Cloud Cockpit</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
