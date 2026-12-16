import React, { useState } from 'react';
import { ArrowRight, Rocket, ShieldCheck, Zap, Globe, Activity } from 'lucide-react';

interface HeroSectionProps {
  onStartTrial: () => void;
  onLaunchCockpit: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onStartTrial,
  onLaunchCockpit,
}) => {
  const [heroTab, setHeroTab] = useState<'copier' | 'webhook'>('copier');

  return (
    <section
      id="hero"
      className="hero-space-root relative min-h-screen flex flex-col justify-center items-center pt-28 pb-20 px-4 sm:px-6 text-white"
    >
      {/* Background Earth-from-Space Horizon Image */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <img
          src="/hero-space-earth.jpg"
          alt="Earth horizon from space"
          className="w-full h-full object-cover object-center opacity-80 animate-earth-drift select-none"
        />
        {/* Deep dark space vignettes for crystal-clear typography */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#080d0f]/85 via-[#080d0f]/35 to-[#080d0f]/92" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_25%,rgba(8,13,15,0.78)_100%)]" />
      </div>

      {/* Animated CSS Starfields & Nebula */}
      <div className="hero-starfield absolute inset-0 pointer-events-none opacity-80" />
      <div className="hero-starfield-2 absolute inset-0 pointer-events-none opacity-65" />
      <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[720px] h-[340px] rounded-full bg-emerald-500/12 blur-[120px] animate-glow-pulse pointer-events-none" />
      <div className="absolute bottom-12 right-[12%] w-[360px] h-[220px] rounded-full bg-teal-400/12 blur-[100px] animate-glow-pulse pointer-events-none" />

      {/* Shooting Stars */}
      <div className="shooting-star top-[18%] right-[14%]" style={{ animationDelay: '1.2s' }} />
      <div className="shooting-star top-[34%] right-[28%]" style={{ animationDelay: '4.8s' }} />

      {/* Main Content */}
      <div className="relative z-10 max-w-5xl mx-auto text-center flex flex-col items-center">
        {/* HexaDelta-inspired Top 2-column Glass Switcher Pill */}
        <div className="inline-grid grid-cols-2 rounded-2xl border border-white/20 bg-white/[0.04] backdrop-blur-md p-1.5 mb-10 shadow-[0_10px_40px_rgba(0,0,0,0.45)]">
          <button
            onClick={() => setHeroTab('copier')}
            className={`cursor-pointer flex flex-col items-center justify-center px-6 sm:px-9 py-2.5 rounded-xl transition-all duration-200 ${
              heroTab === 'copier'
                ? 'bg-white/[0.08] text-white'
                : 'text-white/60 hover:text-white/85'
            }`}
          >
            <Zap className="w-4 h-4 text-[#10B981] mb-1" />
            <span className="text-xs sm:text-sm font-semibold tracking-tight">Cloud Copier</span>
            <span
              className={`mt-1 h-[2px] w-7 rounded-full transition-opacity ${
                heroTab === 'copier' ? 'bg-white opacity-100' : 'opacity-0'
              }`}
            />
          </button>

          <button
            onClick={() => setHeroTab('webhook')}
            className={`cursor-pointer flex flex-col items-center justify-center px-6 sm:px-9 py-2.5 rounded-xl transition-all duration-200 ${
              heroTab === 'webhook'
                ? 'bg-white/[0.08] text-white'
                : 'text-white/60 hover:text-white/85'
            }`}
          >
            <Globe className="w-4 h-4 text-[#10B981] mb-1" />
            <span className="text-xs sm:text-sm font-semibold tracking-tight">Multi-Platform Sync</span>
            <span
              className={`mt-1 h-[2px] w-7 rounded-full transition-opacity ${
                heroTab === 'webhook' ? 'bg-white opacity-100' : 'opacity-0'
              }`}
            />
          </button>
        </div>

        {/* Main Hero Heading */}
        <h1 className="text-4xl sm:text-6xl lg:text-[74px] font-extrabold tracking-[-0.035em] leading-[1.06] text-white drop-shadow-[0_6px_30px_rgba(0,0,0,0.55)]">
          One Trade. Every Account.
          <span className="block mt-2">
            Connected{' '}
            <span className="bg-gradient-to-r from-[#34D399] via-[#10B981] to-[#00C087] bg-clip-text text-transparent">
              Instantly.
            </span>
          </span>
        </h1>

        {/* Subtitle */}
        <p className="mt-6 max-w-3xl text-base sm:text-lg lg:text-[19px] leading-relaxed text-slate-200/85 font-normal">
          NexaCopier is the best Trade Copier for{' '}
          <span className="text-white font-medium">
            MT4, MT5, cTrader, DXtrade, Tradovate, NinjaTrader, Fortex, TradingView
          </span>{' '}
          &amp; more.{' '}
          <span className="text-emerald-300 font-semibold">Quite Possible.</span>
        </p>

        {/* Context pill based on switcher */}
        <div className="mt-5 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-400/25 text-xs sm:text-sm text-emerald-200">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          {heroTab === 'copier'
            ? 'Zero VPS required — 100% cloud-hosted institutional execution under 15ms'
            : 'Copy seamlessly across Forex, Futures, Indices & Prop Firm accounts in real time'}
        </div>

        {/* CTA Buttons: 7 Days Free Trial + Launch Cockpit */}
        <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4 w-full sm:w-auto">
          <button
            onClick={onStartTrial}
            className="cursor-pointer group w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-full bg-white text-slate-950 font-bold text-base tracking-tight shadow-[0_0_0_6px_rgba(255,255,255,0.08),0_0_55px_rgba(16,185,129,0.38)] hover:shadow-[0_0_0_7px_rgba(255,255,255,0.14),0_0_70px_rgba(16,185,129,0.6)] hover:-translate-y-0.5 transition-all duration-200"
          >
            <span>7 Days Free Trial</span>
            <ArrowRight className="w-4 h-4 text-emerald-600 group-hover:translate-x-1 transition-transform" />
          </button>

          <button
            onClick={onLaunchCockpit}
            className="cursor-pointer group w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-full bg-emerald-500/15 hover:bg-emerald-500/25 text-white font-semibold text-base border border-emerald-400/40 hover:border-emerald-300/70 backdrop-blur-md shadow-[0_8px_32px_rgba(0,0,0,0.35)] hover:-translate-y-0.5 transition-all duration-200"
          >
            <Rocket className="w-4 h-4 text-emerald-400 group-hover:-translate-y-0.5 transition-transform" />
            <span>Launch Cockpit</span>
          </button>
        </div>

        {/* Floating Metrics Bar */}
        <div className="mt-14 grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 w-full max-w-3xl">
          {[
            { icon: Zap, label: 'Avg. Copy Speed', value: '12 ms' },
            { icon: Globe, label: 'Supported Platforms', value: '10+ Engines' },
            { icon: Activity, label: 'Cloud Uptime', value: '99.99%' },
            { icon: ShieldCheck, label: 'Prop Firm Safe', value: 'Zero VPS' },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-white/12 bg-black/35 backdrop-blur-md px-4 py-3.5 text-left hover:border-emerald-500/35 transition"
            >
              <div className="flex items-center gap-2 text-emerald-400 text-xs font-medium mb-1">
                <stat.icon className="w-3.5 h-3.5" />
                <span>{stat.label}</span>
              </div>
              <div className="text-lg sm:text-xl font-bold text-white tracking-tight">
                {stat.value}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Subtle Floating Orbital Telemetry Card (bottom-right on large screens) */}
      <div className="hidden xl:flex flex-col gap-2.5 absolute bottom-10 right-10 z-10 w-64 rounded-2xl border border-white/15 bg-[#0A1014]/75 backdrop-blur-xl p-4 shadow-[0_20px_50px_rgba(0,0,0,0.6)] animate-float-slow">
        <div className="flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1.5 text-emerald-400 font-semibold">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            LIVE CLOUD SYNC
          </span>
          <span className="text-slate-400 font-mono">11ms</span>
        </div>
        <div className="text-xs text-slate-300 space-y-1.5 font-mono">
          <div className="flex justify-between">
            <span className="text-slate-400">MT5 Master</span>
            <span className="text-emerald-400 font-semibold">BUY 2.00 XAUUSD</span>
          </div>
          <div className="h-px bg-white/10" />
          <div className="flex justify-between text-[11px]">
            <span>→ cTrader #01</span>
            <span className="text-white">Filled 2.00</span>
          </div>
          <div className="flex justify-between text-[11px]">
            <span>→ DXtrade #02</span>
            <span className="text-white">Filled 1.00</span>
          </div>
          <div className="flex justify-between text-[11px]">
            <span>→ Tradovate #03</span>
            <span className="text-white">Filled 4 cts</span>
          </div>
        </div>
      </div>
    </section>
  );
};
