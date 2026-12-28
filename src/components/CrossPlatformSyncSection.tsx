import React, { useState } from 'react';
import {
  ArrowRight,
  Zap,
  Layers,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  Repeat,
  Sliders,
} from 'lucide-react';

interface CrossPlatformSyncSectionProps {
  onStartTrial: () => void;
  onNavigatePath?: (path: string) => void;
}

type RouteKey = 'mt4-mt4' | 'mt4-mt5' | 'mt5-mt4' | 'mt5-mt5';

interface RouteMode {
  key: RouteKey;
  from: 'MT4' | 'MT5';
  to: 'MT4' | 'MT5';
  label: string;
  tagline: string;
  latency: string;
  masterBroker: string;
  masterSymbol: string;
  slaves: {
    name: string;
    platform: 'MT4' | 'MT5';
    broker: string;
    symbol: string;
    lotMode: string;
    lots: string;
  }[];
}

const COPY_ROUTES: RouteMode[] = [
  {
    key: 'mt4-mt4',
    from: 'MT4',
    to: 'MT4',
    label: 'MT4 → MT4',
    tagline: 'Mirror classic MT4 signal accounts to unlimited MT4 brokers & funded accounts.',
    latency: '11ms',
    masterBroker: 'Exness MT4 Master',
    masterSymbol: 'XAUUSDm',
    slaves: [
      { name: 'Slave #1', platform: 'MT4', broker: 'OctaFX Real', symbol: 'XAUUSD', lotMode: '1.0x Lot', lots: '1.00' },
      { name: 'Slave #2', platform: 'MT4', broker: 'Valetax Live', symbol: 'XAUUSD', lotMode: '0.5x Safe', lots: '0.50' },
      { name: 'Slave #3', platform: 'MT4', broker: 'XM Global', symbol: 'GOLD', lotMode: '2.0x Scale', lots: '2.00' },
      { name: 'Slave #4', platform: 'MT4', broker: 'FBS Standard', symbol: 'XAUUSD', lotMode: '1% Risk', lots: '0.80' },
    ],
  },
  {
    key: 'mt4-mt5',
    from: 'MT4',
    to: 'MT5',
    label: 'MT4 → MT5',
    tagline: 'Bridge your legacy MT4 EAs & manual trades straight into modern MT5 accounts.',
    latency: '13ms',
    masterBroker: 'OctaFX MT4 Master',
    masterSymbol: 'EURUSD',
    slaves: [
      { name: 'Slave #1', platform: 'MT5', broker: 'Vantage Markets', symbol: 'EURUSD', lotMode: '1.0x Lot', lots: '1.00' },
      { name: 'Slave #2', platform: 'MT5', broker: 'Exness MT5', symbol: 'EURUSDm', lotMode: '0.5x Prop', lots: '0.50' },
      { name: 'Slave #3', platform: 'MT5', broker: 'FTMO Funded', symbol: 'EURUSD', lotMode: 'Equity %', lots: '1.25' },
      { name: 'Slave #4', platform: 'MT5', broker: 'RoboForex Pro', symbol: 'EURUSD', lotMode: 'Fixed Lot', lots: '0.40' },
    ],
  },
  {
    key: 'mt5-mt4',
    from: 'MT5',
    to: 'MT4',
    label: 'MT5 → MT4',
    tagline: 'Execute once on MT5 and automatically replicate to any MT4 broker in real time.',
    latency: '12ms',
    masterBroker: 'Vantage MT5 Master',
    masterSymbol: 'XAUUSD',
    slaves: [
      { name: 'Slave #1', platform: 'MT4', broker: 'Exness MT4', symbol: 'XAUUSDm', lotMode: '1.0x Lot', lots: '1.00' },
      { name: 'Slave #2', platform: 'MT4', broker: 'Valetax Live', symbol: 'XAUUSD', lotMode: '0.5x Safe', lots: '0.50' },
      { name: 'Slave #3', platform: 'MT4', broker: 'JustMarkets', symbol: 'XAUUSD', lotMode: '1.5x Scale', lots: '1.50' },
      { name: 'Slave #4', platform: 'MT4', broker: 'FP Markets', symbol: 'XAUUSD.r', lotMode: 'Risk %', lots: '0.75' },
    ],
  },
  {
    key: 'mt5-mt5',
    from: 'MT5',
    to: 'MT5',
    label: 'MT5 → MT5',
    tagline: 'Ultra-fast native MT5-to-MT5 cloud copying across up to 30+ accounts at once.',
    latency: '9ms',
    masterBroker: 'Exness MT5 Master',
    masterSymbol: 'XAUUSDm',
    slaves: [
      { name: 'Slave #1', platform: 'MT5', broker: 'Vantage Markets', symbol: 'XAUUSD', lotMode: '1.0x Lot', lots: '1.00' },
      { name: 'Slave #2', platform: 'MT5', broker: 'FTMO 100K', symbol: 'XAUUSD', lotMode: '0.5x Prop', lots: '0.50' },
      { name: 'Slave #3', platform: 'MT5', broker: 'RoboForex Pro', symbol: 'XAUUSD', lotMode: '2.0x Scale', lots: '2.00' },
      { name: 'Slave #4', platform: 'MT5', broker: 'XM Global MT5', symbol: 'GOLD', lotMode: 'Equity %', lots: '1.10' },
    ],
  },
];

export const CrossPlatformSyncSection: React.FC<CrossPlatformSyncSectionProps> = ({
  onStartTrial,
  onNavigatePath,
}) => {
  const [activeKey, setActiveKey] = useState<RouteKey>('mt5-mt4');
  const activeRoute = COPY_ROUTES.find((r) => r.key === activeKey) || COPY_ROUTES[2];

  const handleSolutionLink = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (!onNavigatePath || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigatePath(path);
  };

  return (
    <section
      id="cross-platform"
      className="relative py-20 sm:py-28 bg-white dark:bg-[#070B0E] border-t border-slate-200/70 dark:border-white/8 overflow-hidden transition-colors"
    >
      {/* Subtle Ambient Emerald Glow */}
      <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[780px] h-[300px] rounded-full bg-emerald-500/10 dark:bg-emerald-500/12 blur-[110px]" />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
        {/* Section Heading */}
        <div className="text-center max-w-3xl mx-auto">
          <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25 mb-4">
            <Repeat className="w-3.5 h-3.5" />
            Universal Cross-Platform Copier
          </span>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.12]">
            MT4, MT5 &amp; Beyond.{' '}
            <span className="font-serif-accent font-normal text-emerald-600 dark:text-emerald-400 text-4xl sm:text-[54px]">
              One Master, Many Slaves.
            </span>
          </h2>
          <p className="mt-4 text-sm sm:text-lg text-slate-600 dark:text-slate-400 leading-relaxed">
            Place a trade once on your <strong className="text-slate-900 dark:text-white">Master account</strong> — NexaCopier instantly mirrors it across{' '}
            <strong className="text-slate-900 dark:text-white">MT4 → MT4, MT4 → MT5, MT5 → MT4, and MT5 → MT5</strong> to as many Slave accounts and brokers as you want.
          </p>
        </div>

        {/* 4 Interactive Copy Direction Cards */}
        <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {COPY_ROUTES.map((route) => {
            const isActive = route.key === activeKey;
            return (
              <button
                key={route.key}
                type="button"
                onClick={() => setActiveKey(route.key)}
                className={`cursor-pointer text-left rounded-2xl p-4 sm:p-5 border transition-all duration-200 ${
                  isActive
                    ? 'bg-slate-950 dark:bg-emerald-500/15 text-white border-emerald-500 shadow-[0_14px_40px_rgba(16,185,129,0.18)] -translate-y-0.5'
                    : 'bg-slate-50 dark:bg-[#0D131A] text-slate-900 dark:text-white border-slate-200 dark:border-white/10 hover:border-emerald-500/45'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1.5 sm:gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-lg text-xs font-extrabold font-mono ${
                        route.from === 'MT5'
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : 'bg-sky-500/20 text-sky-400'
                      }`}
                    >
                      {route.from}
                    </span>
                    <ArrowRight
                      className={`w-3.5 h-3.5 ${
                        isActive ? 'text-emerald-400' : 'text-slate-400'
                      }`}
                    />
                    <span
                      className={`px-2 py-0.5 rounded-lg text-xs font-extrabold font-mono ${
                        route.to === 'MT5'
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : 'bg-sky-500/20 text-sky-400'
                      }`}
                    >
                      {route.to}
                    </span>
                  </div>
                  <span
                    className={`text-[11px] font-mono font-bold ${
                      isActive ? 'text-emerald-400' : 'text-slate-400'
                    }`}
                  >
                    {route.latency}
                  </span>
                </div>

                <div className="mt-3 text-sm sm:text-base font-extrabold tracking-tight">
                  {route.label}
                </div>
                <p
                  className={`mt-1 text-xs leading-relaxed line-clamp-2 ${
                    isActive ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {route.tagline}
                </p>
              </button>
            );
          })}
        </div>

        {/* Interactive 1 Master -> Many Slaves Visual Hub */}
        <div className="mt-8 rounded-[32px] bg-gradient-to-br from-[#0B1217] via-[#090F14] to-[#070B0E] border border-emerald-500/30 p-5 sm:p-8 lg:p-10 text-white shadow-[0_28px_90px_rgba(15,23,42,0.22)] relative overflow-hidden">
          {/* Subtle grid texture */}
          <div className="pointer-events-none absolute inset-0 opacity-[0.06] bg-[radial-gradient(#34D399_1px,transparent_1px)] [background-size:22px_22px]" />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-4 items-center">
            {/* LEFT: 1 MASTER ACCOUNT */}
            <div className="lg:col-span-4">
              <div className="rounded-3xl bg-white/[0.04] backdrop-blur-md border border-emerald-400/40 p-5 sm:p-6 shadow-[0_0_40px_rgba(16,185,129,0.12)]">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    1 Master Account
                  </span>
                  <span className="px-2.5 py-0.5 rounded-lg text-xs font-mono font-bold bg-white/10 text-white">
                    {activeRoute.from}
                  </span>
                </div>

                <div className="text-lg font-extrabold tracking-tight text-white">
                  {activeRoute.masterBroker}
                </div>
                <div className="text-xs text-slate-400 mt-0.5">
                  You place 1 trade here (Phone, Desktop, or EA)
                </div>

                {/* Example Live Signal Order Card */}
                <div className="mt-5 rounded-2xl bg-[#060A0D] border border-white/10 p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400 font-semibold">Live Master Signal</span>
                    <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 font-bold">
                      BUY 1.00 LOT
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="text-xl font-mono font-extrabold text-white">
                      {activeRoute.masterSymbol}
                    </span>
                    <span className="text-xs font-mono text-emerald-400">
                      SL &amp; TP Synced
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* CENTER: NEXACLOUD ROUTING CORE */}
            <div className="lg:col-span-3 flex flex-col items-center justify-center py-2">
              <div className="hidden lg:flex items-center w-full mb-3">
                <div className="h-[2px] flex-1 bg-gradient-to-r from-emerald-500/20 via-emerald-400 to-emerald-500" />
                <ArrowRight className="w-4 h-4 text-emerald-400 -ml-1 shrink-0" />
              </div>

              <div className="rounded-3xl bg-emerald-500/12 border border-emerald-400/40 px-5 py-4 text-center shadow-[0_0_50px_rgba(16,185,129,0.22)] w-full max-w-[240px]">
                <div className="w-10 h-10 mx-auto rounded-2xl bg-gradient-to-br from-[#34D399] to-[#10B981] text-slate-950 flex items-center justify-center shadow-lg">
                  <Zap className="w-5 h-5" />
                </div>
                <div className="mt-2.5 text-sm font-extrabold tracking-tight text-white">
                  NexaCloud Engine
                </div>
                <div className="mt-1 text-xs font-mono font-bold text-emerald-300">
                  {activeRoute.label} • {activeRoute.latency}
                </div>
                <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5 text-[10px] font-semibold text-slate-300">
                  <span className="px-2 py-0.5 rounded-md bg-white/8">Auto Symbol Map</span>
                  <span className="px-2 py-0.5 rounded-md bg-white/8">Risk Scaling</span>
                </div>
              </div>

              <div className="hidden lg:flex items-center w-full mt-3">
                <div className="h-[2px] flex-1 bg-gradient-to-r from-emerald-500 via-emerald-400 to-emerald-500/20" />
                <ArrowRight className="w-4 h-4 text-emerald-400 -ml-1 shrink-0" />
              </div>
            </div>

            {/* RIGHT: MANY SLAVE ACCOUNTS */}
            <div className="lg:col-span-5">
              <div className="flex items-center justify-between mb-3 px-1">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-400">
                  <Layers className="w-4 h-4" />
                  Connected Slave Accounts (Unlimited Brokers)
                </span>
                <span className="text-xs font-mono text-slate-400">Up to 30+ Slaves</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {activeRoute.slaves.map((slave) => (
                  <div
                    key={slave.name}
                    className="rounded-2xl bg-white/[0.04] border border-white/10 hover:border-emerald-400/40 p-4 transition"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white truncate">{slave.broker}</span>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-extrabold ${
                          slave.platform === 'MT5'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-sky-500/20 text-sky-300'
                        }`}
                      >
                        {slave.platform}
                      </span>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between text-xs">
                      <span className="font-mono font-bold text-emerald-300">{slave.symbol}</span>
                      <span className="font-mono text-slate-300">{slave.lots} lots</span>
                    </div>
                    <div className="mt-2 pt-2 border-t border-white/8 flex items-center justify-between text-[11px]">
                      <span className="text-slate-400">{slave.lotMode}</span>
                      <span className="inline-flex items-center gap-1 text-emerald-400 font-bold">
                        <CheckCircle2 className="w-3 h-3" />
                        Copied
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom Value Strip + CTA */}
          <div className="relative z-10 mt-8 pt-6 border-t border-white/10 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 sm:gap-6 text-xs sm:text-sm text-slate-300">
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                Zero VPS or EA Setup
              </span>
              <span className="inline-flex items-center gap-2">
                <Sliders className="w-4 h-4 text-emerald-400 shrink-0" />
                Custom Lot &amp; Risk per Slave
              </span>
              <span className="inline-flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
                Works Across Different Brokers
              </span>
            </div>

            <button
              type="button"
              onClick={onStartTrial}
              className="cursor-pointer inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#34D399] to-[#10B981] hover:from-[#6EE7B7] hover:to-[#10B981] text-slate-950 font-extrabold text-sm shadow-[0_0_28px_rgba(16,185,129,0.4)] whitespace-nowrap transition"
            >
              <span>Start Free 7-Day Trial</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Dedicated Solution Pillar Deep-Links (1-Click Discovery for Traders, Google/Bing & AI Search) */}
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {[
            {
              title: 'MT5 to MT5 Cloud Copier',
              desc: 'Direct cloud socket sync (9–15ms) across 200+ MT5 brokers with zero VPS.',
              href: '/mt5-to-mt5-trade-copier',
            },
            {
              title: 'MT5 to MT4 & MT4 to MT5 Copier',
              desc: 'Bidirectional cross-platform ticket & symbol mapping in 11–14ms.',
              href: '/mt5-to-mt4-trade-copier',
            },
            {
              title: '1 Master to 30+ Slave Accounts',
              desc: 'Parallel multi-account fan-out with independent Equity % & Lot scaling.',
              href: '/one-master-to-multiple-slave-accounts',
            },
            {
              title: 'US & Global Prop Firm Copier',
              desc: 'Tradovate, NinjaTrader, DXtrade, cTrader & MT5 with stealth execution.',
              href: '/prop-firm-trade-copier-usa',
            },
            {
              title: 'TradingView Webhook Copier',
              desc: 'Turn Pine Script & chart alerts into sub-25ms live multi-account fills.',
              href: '/tradingview-to-mt5-mt4-copier',
            },
            {
              title: 'Cloud Copier vs. Windows VPS',
              desc: '2026 latency & total cost benchmark ($19/mo cloud vs. $65+/mo VPS + EA).',
              href: '/cloud-trade-copier-vs-vps-copier',
            },
          ].map((card) => (
            <a
              key={card.href}
              href={card.href}
              onClick={(e) => handleSolutionLink(e, card.href)}
              className="group rounded-2xl bg-slate-50 dark:bg-[#0D131A] border border-slate-200/80 dark:border-white/10 hover:border-emerald-500/50 p-4 sm:p-5 transition flex items-start justify-between gap-3"
            >
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                  {card.title}
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {card.desc}
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5 group-hover:translate-x-1 transition-transform" />
            </a>
          ))}
        </div>
      </div>
    </section>
  );
};
