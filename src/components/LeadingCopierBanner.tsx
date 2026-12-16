import React from 'react';
import { RefreshCw, Zap, ShieldCheck, Globe } from 'lucide-react';

const NEXA_SLAVE_NODES = [
  {
    name: 'Nexa Funded Alpha',
    tier: 'Funded',
    platform: 'MetaTrader 5',
    balance: '$248,650.00',
    latency: '9ms',
    accent: 'emerald' as const,
  },
  {
    name: 'Nexa Prop Vault',
    tier: 'Funded',
    platform: 'cTrader ECN',
    balance: '$195,400.00',
    latency: '10ms',
    accent: 'emerald' as const,
  },
  {
    name: 'Nexa Futures Desk',
    tier: 'Evaluation',
    platform: 'Tradovate CME',
    balance: '$150,000.00',
    latency: '11ms',
    accent: 'gold' as const,
  },
];

export const LeadingCopierBanner: React.FC = () => {
  return (
    <section className="py-12 sm:py-16 bg-white dark:bg-[#080B10] transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
        {/* Luxury Bespoke NexaCloud Banner */}
        <div
          className="relative w-full min-h-[385px] rounded-[28px] overflow-hidden p-7 sm:p-10 lg:p-12 border border-emerald-500/25 shadow-[0_28px_80px_rgba(0,0,0,0.34)] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-10"
          style={{
            backgroundColor: '#070D10',
            backgroundImage: `
              radial-gradient(ellipse 60% 80% at 24% 50%, rgba(16, 185, 129, 0.2), transparent 70%),
              radial-gradient(ellipse 50% 65% at 88% 18%, rgba(52, 211, 153, 0.14), transparent 65%),
              radial-gradient(ellipse 40% 50% at 78% 90%, rgba(245, 158, 11, 0.08), transparent 65%),
              linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px),
              linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)
            `,
            backgroundSize: '100% 100%, 100% 100%, 100% 100%, 48px 48px, 48px 48px',
          }}
        >
          {/* Top Metallic Emerald Hairline Sheen */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/60 to-transparent" />

          {/* Left Column: Luxury NexaCopier Copy & Institutional Telemetry */}
          <div className="relative z-10 lg:max-w-[465px] space-y-5">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-400/30 text-[11px] font-mono font-semibold uppercase tracking-[0.16em] text-emerald-300">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>NexaCloud Institutional Engine</span>
            </div>

            <h3 className="text-2xl sm:text-3xl lg:text-[40px] font-extrabold tracking-[-0.03em] leading-[1.14] text-white">
              Institutional-Grade Speed. Collocated Next to Your{' '}
              <span className="font-serif-accent font-normal text-emerald-400 text-3xl sm:text-4xl lg:text-[46px]">
                Broker&rsquo;s Core.
              </span>
            </h3>

            <p className="text-sm sm:text-[15px] text-slate-300/80 leading-relaxed">
              Every trade executed on your Nexa Master Node fans out concurrently across Equinix
              LD4, NY4, and TY3 cloud clusters—keeping your entire funded portfolio synchronized
              with zero VPS overhead.
            </p>

            {/* Luxury Micro-Telemetry Pills */}
            <div className="pt-1 flex flex-wrap items-center gap-2.5 text-xs font-medium text-slate-200">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.05] border border-white/10">
                <Zap className="w-3.5 h-3.5 text-emerald-400" />
                <span>Sub-12ms Sync</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.05] border border-white/10">
                <Globe className="w-3.5 h-3.5 text-emerald-400" />
                <span>LD4 · NY4 · TY3</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.05] border border-white/10">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>AES-256 Encrypted</span>
              </span>
            </div>
          </div>

          {/* Right Column: Nexa Master Node -> Animated Pulse Branches -> 3 Luxury Slave Cards */}
          <div className="relative z-10 flex flex-col md:flex-row items-center justify-center lg:justify-end">
            {/* Master Node Luxury Glass Card */}
            <div
              className="relative w-full md:w-[264px] shrink-0 rounded-2xl border border-emerald-400/30 bg-gradient-to-b from-white/[0.10] to-white/[0.04] backdrop-blur-xl p-5 text-white shadow-[0_18px_45px_rgba(0,0,0,0.45)]"
              style={{ boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.22), 0 18px 45px rgba(0,0,0,0.45)' }}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="text-[17px] font-extrabold tracking-tight">
                  <span className="bg-gradient-to-r from-[#6EE7B7] to-[#10B981] bg-clip-text text-transparent">
                    Nexa
                  </span>{' '}
                  <span className="text-white">Master</span>
                </div>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  Live
                </span>
              </div>

              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/8">
                  <span className="text-slate-400">Account ID</span>
                  <span className="font-mono font-bold text-white">NX-904821</span>
                </div>
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/8">
                  <span className="text-slate-400">Portfolio</span>
                  <span className="font-semibold text-white">Nexa Prime Master</span>
                </div>
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/8">
                  <span className="text-slate-400">Cluster</span>
                  <span className="font-mono text-emerald-300">MT5 • LD4</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">Risk Engine</span>
                  <span className="font-mono font-bold text-white">1:1 Dynamic</span>
                </div>
              </div>
            </div>

            {/* Desktop Horizontal Branching SVG with Staggered Glowing Pulses */}
            <div className="hidden md:block w-[74px] h-[272px] shrink-0 relative">
              <svg
                viewBox="0 0 74 272"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="w-full h-full overflow-visible"
              >
                <defs>
                  <radialGradient id="nexaLuxuryOrb" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#FFFFFF" />
                    <stop offset="50%" stopColor="#34D399" stopOpacity="0.95" />
                    <stop offset="100%" stopColor="#10B981" stopOpacity="0.15" />
                  </radialGradient>
                  <radialGradient id="nexaGoldOrb" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#FFFFFF" />
                    <stop offset="55%" stopColor="#FBBF24" stopOpacity="0.95" />
                    <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.15" />
                  </radialGradient>
                  <filter id="nexaLuxuryGlow" x="-80%" y="-80%" width="260%" height="260%">
                    <feGaussianBlur stdDeviation="3.5" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>

                {/* Crisp Branching Paths */}
                <path
                  id="nexaPathTop"
                  d="M0 136 H34 Q42 136 42 128 V44 Q42 36 50 36 H74"
                  stroke="rgba(52,211,153,0.45)"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
                <path
                  id="nexaPathMid"
                  d="M0 136 H74"
                  stroke="rgba(52,211,153,0.45)"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
                <path
                  id="nexaPathBot"
                  d="M0 136 H34 Q42 136 42 144 V228 Q42 236 50 236 H74"
                  stroke="rgba(251,191,36,0.42)"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />

                {/* Traveling Glowing Pulses */}
                <circle r="4.5" fill="url(#nexaLuxuryOrb)" filter="url(#nexaLuxuryGlow)">
                  <animateMotion dur="2.2s" repeatCount="indefinite" begin="0s">
                    <mpath href="#nexaPathTop" />
                  </animateMotion>
                </circle>
                <circle r="4.5" fill="url(#nexaLuxuryOrb)" filter="url(#nexaLuxuryGlow)">
                  <animateMotion dur="2.2s" repeatCount="indefinite" begin="0.25s">
                    <mpath href="#nexaPathMid" />
                  </animateMotion>
                </circle>
                <circle r="4.5" fill="url(#nexaGoldOrb)" filter="url(#nexaLuxuryGlow)">
                  <animateMotion dur="2.2s" repeatCount="indefinite" begin="0.5s">
                    <mpath href="#nexaPathBot" />
                  </animateMotion>
                </circle>

                {/* Terminal Node Dots */}
                <circle cx="74" cy="36" r="3.4" fill="#34D399" filter="url(#nexaLuxuryGlow)" />
                <circle cx="74" cy="136" r="3.4" fill="#34D399" filter="url(#nexaLuxuryGlow)" />
                <circle cx="74" cy="236" r="3.4" fill="#FBBF24" filter="url(#nexaLuxuryGlow)" />
              </svg>
            </div>

            {/* Mobile Vertical Connector */}
            <div className="md:hidden h-8 w-px bg-gradient-to-b from-emerald-400 to-white/25 my-1" />

            {/* 3 Vertically Stacked Luxury Slave Cards */}
            <div className="w-full md:w-[280px] shrink-0 flex flex-col gap-5">
              {NEXA_SLAVE_NODES.map((slave) => {
                const isFunded = slave.accent === 'emerald';
                return (
                  <div
                    key={slave.name}
                    className={`rounded-2xl border backdrop-blur-xl px-4 py-3.5 flex items-center justify-between gap-3 text-white transition-all duration-200 hover:-translate-y-0.5 ${
                      isFunded
                        ? 'border-white/15 hover:border-emerald-400/45 bg-gradient-to-r from-white/[0.08] to-white/[0.04]'
                        : 'border-amber-400/20 hover:border-amber-400/50 bg-gradient-to-r from-amber-400/[0.07] to-white/[0.04]'
                    }`}
                    style={{ boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.16)' }}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                          isFunded
                            ? 'bg-emerald-500/15 border-emerald-400/25 text-emerald-300'
                            : 'bg-amber-400/15 border-amber-400/25 text-amber-300'
                        }`}
                      >
                        <RefreshCw className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[13px] font-bold text-white truncate leading-tight">
                          {slave.name}
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] mt-0.5">
                          <span
                            className={`font-semibold ${
                              isFunded ? 'text-emerald-400' : 'text-amber-300'
                            }`}
                          >
                            {slave.tier}
                          </span>
                          <span className="text-white/30">·</span>
                          <span className="text-slate-400 truncate">{slave.platform}</span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-[10px] font-mono text-emerald-400/90 leading-tight">
                        {slave.latency}
                      </div>
                      <div className="text-xs font-mono font-bold text-white mt-0.5">
                        {slave.balance}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
