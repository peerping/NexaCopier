import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Globe,
  HelpCircle,
  Mail,
  MessageSquare,
  Server,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import {
  SUPPORTED_PLATFORMS_SEO,
  getSupportedPlatformBySlug,
} from '../data/supportedPlatformsSeo';
import { SEO_SOLUTIONS } from '../data/seoSolutions';

interface SupportedPlatformsViewProps {
  platformSlug: string | null;
  onNavigatePath: (path: string) => void;
  onStartTrial: () => void;
}

const HUB_FAQS = [
  {
    q: 'Which trading platforms can NexaCopier copy trades between simultaneously?',
    a: 'NexaCopier supports cross-platform cloud trade copying across 11 major platforms: MetaTrader 4 (MT4), MetaTrader 5 (MT5), Spotware cTrader, Devexperts DXtrade, TradeLocker, Tradovate, NinjaTrader 8, TradingView Webhooks, Fortex XForce, FXCM Trading Station, and LMAX Global. Any Master platform can broadcast to up to 30 simultaneous Slave accounts across any combination of supported platforms.',
  },
  {
    q: 'Do I need a Windows VPS or local Expert Advisor (.ex4/.ex5) to copy MT4, MT5, DXtrade, or Tradovate?',
    a: 'No. NexaCopier connects to MT5, MT4, DXtrade, TradeLocker, Tradovate, and TradingView 100% from our 24/7 cloud infrastructure with zero Windows VPS and zero local Expert Advisor files—so trades placed from your mobile phone app replicate automatically in 9–18ms.',
  },
  {
    q: 'What if my broker or prop firm server is not yet listed in the NexaCopier Cockpit?',
    a: 'NexaCopier pre-indexes over 2,500 global broker and prop firm servers, allows instant custom server entry directly inside the Add Account modal, and adds any new broker server on demand at support@nexacopier.com free of charge.',
  },
  {
    q: 'How does NexaCopier handle different symbol names like XAUUSD, XAUUSDm, GOLD.pro, and CME GC Futures?',
    a: 'NexaCopier includes built-in Automatic Symbol Suffix & Asset Normalization that maps broker suffixes (EURUSD ↔ EURUSDm ↔ EURUSD.raw, XAUUSD ↔ GOLD.pro) and CFD-to-Futures tickers (NAS100 ↔ NQ/MNQ, US500 ↔ ES/MES, XAUUSD ↔ GC/MGC) automatically.',
  },
];

export const SupportedPlatformsView: React.FC<SupportedPlatformsViewProps> = ({
  platformSlug,
  onNavigatePath,
  onStartTrial,
}) => {
  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigatePath(path);
  };

  const activePlatform = platformSlug ? getSupportedPlatformBySlug(platformSlug) || null : null;

  // ============================================================================
  // INDIVIDUAL PLATFORM DETAIL PAGE (/supported-platforms/:slug)
  // ============================================================================
  if (activePlatform) {
    const otherPlatforms = SUPPORTED_PLATFORMS_SEO.filter((p) => p.slug !== activePlatform.slug);

    return (
      <div className="min-h-screen pt-28 pb-24 bg-slate-50 dark:bg-[#070A0F] text-slate-900 dark:text-white transition-colors">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-10">
          {/* Breadcrumbs */}
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-8"
          >
            <a
              href="/"
              onClick={(e) => handleLink(e, '/')}
              className="hover:text-emerald-600 dark:hover:text-emerald-400 transition"
            >
              Home
            </a>
            <span>/</span>
            <a
              href="/supported-platforms"
              onClick={(e) => handleLink(e, '/supported-platforms')}
              className="hover:text-emerald-600 dark:hover:text-emerald-400 transition"
            >
              Supported Platforms
            </a>
            <span>/</span>
            <span className="text-slate-700 dark:text-slate-200 font-semibold">
              {activePlatform.copierTitle}
            </span>
          </nav>

          <article className="space-y-10">
            {/* Centered Header Section (clean Duplikium clarity + NexaCopier luxury emerald accents) */}
            <header className="text-center max-w-3xl mx-auto space-y-4">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-extrabold uppercase tracking-wider bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                <Zap className="w-3.5 h-3.5" />
                <span>
                  {activePlatform.avgLatency} Cloud Sync • {activePlatform.rolesSupported}
                </span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                {activePlatform.copierTitle}
              </h1>

              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
                {activePlatform.heroSubtitle}
              </p>

              <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={onStartTrial}
                  className="cursor-pointer inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#34D399] to-[#10B981] hover:from-[#6EE7B7] hover:to-[#10B981] text-slate-950 font-extrabold text-sm shadow-[0_0_26px_rgba(16,185,129,0.35)] transition"
                >
                  <span>Start 7-Day Free Trial ($0 Card)</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href="/supported-platforms"
                  onClick={(e) => handleLink(e, '/supported-platforms')}
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white dark:bg-white/[0.06] hover:bg-slate-100 dark:hover:bg-white/10 border border-slate-200 dark:border-white/15 font-bold text-sm transition"
                >
                  <span>All 11 Supported Platforms</span>
                </a>
              </div>
            </header>

            {/* Signature Featured Platform Showcase Card (Logo Left + GEO Direct Answer Right) */}
            <section className="rounded-3xl bg-white dark:bg-[#0D1118] border border-slate-200/90 dark:border-white/12 p-6 sm:p-10 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
              <div className="flex flex-col md:flex-row items-center gap-7 sm:gap-10">
                <div className="w-full md:w-64 shrink-0 rounded-2xl bg-[#F8FAFC] border border-slate-200/80 px-6 py-8 flex items-center justify-center shadow-xs">
                  <img
                    src={activePlatform.logoUrl}
                    alt={activePlatform.cardHeading}
                    width={200}
                    height={56}
                    className="h-12 sm:h-14 w-auto max-w-[210px] object-contain"
                  />
                </div>

                <div className="space-y-3 text-left">
                  <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                    {activePlatform.cardHeading}
                  </h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                    {activePlatform.cardSummary}
                  </p>
                  <div className="geo-direct-answer pt-2 border-t border-slate-100 dark:border-white/8">
                    <p className="text-sm sm:text-base text-slate-700 dark:text-slate-200 leading-relaxed">
                      {activePlatform.directAnswer}
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Cross-Platform Copy Directions + Popular Supported Brokers Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <section className="rounded-3xl bg-white dark:bg-[#0D1118] border border-slate-200 dark:border-white/10 p-6 sm:p-8 shadow-xs">
                <h2 className="text-lg sm:text-xl font-extrabold tracking-tight mb-4 flex items-center gap-2">
                  <Zap className="w-5 h-5 text-emerald-500" />
                  <span>Supported {activePlatform.shortName} Copy Combinations</span>
                </h2>
                <ul className="space-y-2.5 text-sm">
                  {activePlatform.copyRoutes.map((route) => (
                    <li
                      key={route}
                      className="flex items-start gap-2.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/8 px-3.5 py-2.5 font-medium text-slate-700 dark:text-slate-200"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{route}</span>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="rounded-3xl bg-white dark:bg-[#0D1118] border border-slate-200 dark:border-white/10 p-6 sm:p-8 shadow-xs">
                <h2 className="text-lg sm:text-xl font-extrabold tracking-tight mb-4 flex items-center gap-2">
                  <Server className="w-5 h-5 text-emerald-500" />
                  <span>Popular {activePlatform.shortName} Brokers &amp; Prop Firms</span>
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs sm:text-sm">
                  {activePlatform.popularBrokers.map((broker) => (
                    <div
                      key={broker}
                      className="flex items-center gap-2 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/8 px-3 py-2.5 font-semibold text-slate-700 dark:text-slate-200"
                    >
                      <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                      <span className="truncate" title={broker}>
                        {broker}
                      </span>
                    </div>
                  ))}
                </div>
                <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
                  Plus thousands more global {activePlatform.shortName} servers—or enter any custom
                  server name directly inside the Cloud Cockpit.
                </p>
              </section>
            </div>

            {/* Technical Specification Table (High AI / GEO Citability) */}
            <section className="rounded-3xl bg-white dark:bg-[#0D1118] border border-slate-200 dark:border-white/10 p-6 sm:p-8 shadow-xs">
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight mb-5">
                {activePlatform.name} Cloud Copier — Technical Specifications
              </h2>
              <div className="overflow-x-auto -mx-2 px-2">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-white/10">
                      <th className="py-3 px-3 font-extrabold text-slate-700 dark:text-slate-200 w-1/3">
                        Capability
                      </th>
                      <th className="py-3 px-3 font-extrabold text-emerald-700 dark:text-emerald-400 bg-emerald-500/[0.05] rounded-t-xl">
                        NexaCopier Cloud Specification
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/70 dark:divide-white/8">
                    {activePlatform.specRows.map(([k, v]) => (
                      <tr key={k}>
                        <td className="py-3.5 px-3 font-bold text-slate-900 dark:text-white">
                          {k}
                        </td>
                        <td className="py-3.5 px-3 text-slate-700 dark:text-slate-200 bg-emerald-500/[0.02]">
                          {v}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* "Your broker is not yet listed in the Cloud Cockpit?" On-Demand Broker Onboarding Card */}
            <section className="rounded-3xl bg-gradient-to-br from-white to-emerald-50/40 dark:from-[#0D131B] dark:to-[#091512] border border-emerald-500/30 p-6 sm:p-10 shadow-sm space-y-5">
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                Your broker is not yet listed in the NexaCopier Cloud Cockpit?
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                You can type any custom server name directly in our Cockpit{' '}
                <strong>Add Account</strong> search box and click{' '}
                <em>&ldquo;Use custom server&rdquo;</em> immediately—or contact our engineering team
                at{' '}
                <a
                  href="mailto:support@nexacopier.com"
                  className="font-bold text-emerald-600 dark:text-emerald-400 underline underline-offset-4"
                >
                  support@nexacopier.com
                </a>{' '}
                (or via our{' '}
                <a
                  href="/#contact"
                  onClick={(e) => handleLink(e, '/#contact')}
                  className="font-bold text-emerald-600 dark:text-emerald-400 underline underline-offset-4"
                >
                  Contact Form
                </a>
                ) to add your broker permanently on demand. Simply include:
              </p>

              <ol className="space-y-3 text-sm sm:text-base text-slate-700 dark:text-slate-200">
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-emerald-500 text-slate-950 font-extrabold text-xs flex items-center justify-center shrink-0 mt-0.5">
                    1
                  </span>
                  <span>
                    <strong>The platform technology</strong> of the broker server (
                    {activePlatform.brokerTechExample})?
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-emerald-500 text-slate-950 font-extrabold text-xs flex items-center justify-center shrink-0 mt-0.5">
                    2
                  </span>
                  <span>
                    <strong>The exact broker or prop-firm server name</strong> (or custom trading
                    portal URL)?
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-emerald-500 text-slate-950 font-extrabold text-xs flex items-center justify-center shrink-0 mt-0.5">
                    3
                  </span>
                  <span>
                    <strong>A test login ID and Investor / temporary password</strong> so our cloud
                    engine can discover and verify the broker&apos;s server endpoint.{' '}
                    <em className="text-slate-500 dark:text-slate-400">
                      (You can send a Read-Only Investor Password or change a temporary password
                      right after we index the server.)
                    </em>
                  </span>
                </li>
              </ol>

              <div className="pt-3 flex flex-wrap items-center gap-3">
                <a
                  href="/blog"
                  onClick={(e) => handleLink(e, '/blog')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow-sm transition"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>Learn more in our tutorials</span>
                </a>
                <a
                  href="/#contact"
                  onClick={(e) => handleLink(e, '/#contact')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white dark:bg-white/[0.06] hover:bg-slate-100 dark:hover:bg-white/10 border border-slate-200 dark:border-white/15 font-bold text-sm transition"
                >
                  <MessageSquare className="w-4 h-4 text-emerald-500" />
                  <span>Got questions? We&apos;re one message away</span>
                </a>
              </div>
            </section>

            {/* Platform-Specific FAQs */}
            <section className="rounded-3xl bg-white dark:bg-[#0D1118] border border-slate-200 dark:border-white/10 p-6 sm:p-10 shadow-xs">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-2">
                <HelpCircle className="w-4 h-4" />
                <span>Frequently Asked Questions</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight mb-6">
                {activePlatform.copierTitle} — Common Questions Answered
              </h2>
              <div className="space-y-4">
                {activePlatform.faqs.map((f) => (
                  <div
                    key={f.q}
                    className="geo-faq-item rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/8 p-5"
                  >
                    <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                      {f.q}
                    </h3>
                    <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                      {f.a}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Other Supported Trading Platforms Cross-Linking Grid */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-extrabold tracking-tight">
                  Other Supported Trading Platforms
                </h2>
                <a
                  href="/supported-platforms"
                  onClick={(e) => handleLink(e, '/supported-platforms')}
                  className="text-xs sm:text-sm font-bold text-emerald-600 dark:text-emerald-400 hover:underline"
                >
                  View all 11 platforms →
                </a>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {otherPlatforms.map((plat) => (
                  <a
                    key={plat.slug}
                    href={`/supported-platforms/${plat.slug}`}
                    onClick={(e) => handleLink(e, `/supported-platforms/${plat.slug}`)}
                    className="group rounded-2xl bg-white dark:bg-[#0D1118] border border-slate-200 dark:border-white/10 hover:border-emerald-500/60 p-4 flex flex-col items-center text-center gap-2.5 transition shadow-2xs"
                  >
                    <div className="w-full h-11 rounded-xl bg-[#F8FAFC] px-3 flex items-center justify-center">
                      <img
                        src={plat.logoUrl}
                        alt={plat.copierTitle}
                        className="h-7 w-auto max-w-[120px] object-contain"
                        loading="lazy"
                      />
                    </div>
                    <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition">
                      {plat.copierTitle}
                    </span>
                  </a>
                ))}
              </div>
            </section>
          </article>
        </div>
      </div>
    );
  }

  // ============================================================================
  // SUPPORTED PLATFORMS HUB PAGE (/supported-platforms)
  // ============================================================================
  return (
    <div className="min-h-screen pt-28 pb-24 bg-slate-50 dark:bg-[#070A0F] text-slate-900 dark:text-white transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
        {/* Breadcrumbs */}
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-8"
        >
          <a
            href="/"
            onClick={(e) => handleLink(e, '/')}
            className="hover:text-emerald-600 dark:hover:text-emerald-400 transition"
          >
            Home
          </a>
          <span>/</span>
          <span className="text-slate-700 dark:text-slate-200 font-semibold">
            Supported Trading Platforms
          </span>
        </nav>

        {/* Centered Hub Header (matching Screenshot 2 + GEO direct definition) */}
        <header className="text-center max-w-4xl mx-auto space-y-4 mb-12">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-extrabold uppercase tracking-wider bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
            <Globe className="w-3.5 h-3.5" />
            <span>11+ Platforms • 2,500+ Brokers &amp; Prop Firms Worldwide</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Copy Trades Across Multiple{' '}
            <span className="font-serif-accent font-normal text-emerald-600 dark:text-emerald-400">
              Trading Platforms
            </span>
          </h1>

          <p className="geo-direct-answer text-sm sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
            <strong>NexaCopier</strong> is a 100% cloud-hosted{' '}
            <strong>cross-platform Trade Copier</strong> that synchronizes trades in{' '}
            <strong>9–18 milliseconds</strong> between thousands of brokers and prop firms worldwide
            across Forex, Gold (XAUUSD), Stocks &amp; Indices, Crypto, Commodities, and CME
            Futures—connecting{' '}
            <strong>
              MetaTrader 4 (MT4), MetaTrader 5 (MT5), cTrader, DXtrade, TradeLocker, Tradovate,
              NinjaTrader 8, TradingView, Fortex, FXCM, and LMAX
            </strong>{' '}
            with zero Windows VPS required.
          </p>

          <p className="text-xs sm:text-sm italic text-slate-500 dark:text-slate-400">
            NexaCopier is compatible with the listed trading platforms but does not directly provide
            them (
            <a
              href="/trademarks-disclaimer"
              onClick={(e) => handleLink(e, '/trademarks-disclaimer')}
              className="text-emerald-600 dark:text-emerald-400 underline underline-offset-4 hover:text-emerald-500 not-italic font-semibold"
            >
              read trademarks disclaimers
            </a>
            ).
          </p>
        </header>

        {/* 3-Column Platform Cards Grid (matching Screenshot 2 with clickable detail pages!) */}
        <section
          aria-label="Supported Trading Platforms Directory"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-16"
        >
          {SUPPORTED_PLATFORMS_SEO.map((plat) => (
            <a
              key={plat.slug}
              href={`/supported-platforms/${plat.slug}`}
              onClick={(e) => handleLink(e, `/supported-platforms/${plat.slug}`)}
              className="group rounded-3xl bg-white dark:bg-[#0D1118] border border-slate-200/90 dark:border-white/10 hover:border-emerald-500/70 p-7 shadow-[0_12px_36px_rgba(15,23,42,0.06)] hover:shadow-[0_20px_50px_rgba(16,185,129,0.14)] transition-all duration-200 flex flex-col justify-between"
            >
              <div>
                {/* Crisp Light Logo Stage so every official platform logo pops cleanly */}
                <div className="w-full h-20 rounded-2xl bg-[#F8FAFC] border border-slate-200/70 px-6 flex items-center justify-center mb-6">
                  <img
                    src={plat.logoUrl}
                    alt={plat.cardHeading}
                    width={180}
                    height={50}
                    loading="lazy"
                    className="h-11 sm:h-12 w-auto max-w-[195px] object-contain group-hover:scale-[1.03] transition-transform"
                  />
                </div>

                <div className="flex items-center justify-center gap-2 mb-2.5">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                    ⚡ {plat.avgLatency}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300">
                    {plat.id === 'tradingview' ? 'Webhook Master' : 'Master & Slave'}
                  </span>
                </div>

                <h2 className="text-xl font-extrabold tracking-tight text-center text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition">
                  {plat.cardHeading}
                </h2>

                <p className="mt-3 text-sm text-center text-slate-600 dark:text-slate-300 leading-relaxed">
                  {plat.cardSummary}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 dark:border-white/8 text-center">
                <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-emerald-600 dark:text-emerald-400 group-hover:translate-x-0.5 transition-transform">
                  <span>See {plat.shortName} brokers &amp; setup guide</span>
                  <ArrowRight className="w-4 h-4" />
                </span>
              </div>
            </a>
          ))}
        </section>

        {/* Cross-Platform Compatibility Matrix Table (High AI / GEO Citability) */}
        <section className="rounded-3xl bg-white dark:bg-[#0D1118] border border-slate-200 dark:border-white/10 p-6 sm:p-10 shadow-xs mb-14">
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight mb-2">
            2027 Cross-Platform Cloud Trade Copier Compatibility Matrix
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
            Connect any Master platform below to up to 30 simultaneous Slave accounts across any
            other platform in the matrix.
          </p>

          <div className="overflow-x-auto -mx-2 px-2">
            <table className="w-full text-left border-collapse text-xs sm:text-sm min-w-[720px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10">
                  <th className="py-3.5 px-3 font-extrabold">Trading Platform</th>
                  <th className="py-3.5 px-3 font-extrabold">Supported Roles</th>
                  <th className="py-3.5 px-3 font-extrabold">Avg Cloud Sync</th>
                  <th className="py-3.5 px-3 font-extrabold">Connection Method</th>
                  <th className="py-3.5 px-3 font-extrabold">Primary Markets</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-white/8">
                {SUPPORTED_PLATFORMS_SEO.map((plat) => (
                  <tr key={plat.id} className="hover:bg-slate-50/80 dark:hover:bg-white/[0.02]">
                    <td className="py-3.5 px-3 font-extrabold">
                      <a
                        href={`/supported-platforms/${plat.slug}`}
                        onClick={(e) => handleLink(e, `/supported-platforms/${plat.slug}`)}
                        className="text-emerald-700 dark:text-emerald-400 hover:underline"
                      >
                        {plat.name}
                      </a>
                    </td>
                    <td className="py-3.5 px-3 font-medium text-slate-700 dark:text-slate-200">
                      {plat.rolesSupported}
                    </td>
                    <td className="py-3.5 px-3 font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {plat.avgLatency}
                    </td>
                    <td className="py-3.5 px-3 text-slate-600 dark:text-slate-300">
                      {plat.connectionMethod}
                    </td>
                    <td className="py-3.5 px-3 text-slate-500 dark:text-slate-400">
                      {plat.markets}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Custom Broker On-Demand Box + Hub FAQs */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-14">
          <section className="lg:col-span-5 rounded-3xl bg-gradient-to-br from-[#0B131A] to-[#07110E] border border-emerald-500/35 p-7 sm:p-8 text-white flex flex-col justify-between">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                <Mail className="w-3.5 h-3.5" />
                <span>2,500+ Brokers + On-Demand Indexing</span>
              </div>
              <h2 className="text-2xl font-extrabold tracking-tight">
                Using a Custom or Regional Broker Server?
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Enter any custom broker server name directly inside the Cloud Cockpit{' '}
                <strong>Add Account</strong> modal, or send your broker server name to{' '}
                <a
                  href="mailto:support@nexacopier.com"
                  className="text-emerald-300 font-bold underline"
                >
                  support@nexacopier.com
                </a>{' '}
                and our engineers will index it on demand at no extra cost.
              </p>
              <ul className="space-y-2 text-xs sm:text-sm text-slate-200 pt-1">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>7-Day Free Trial (1 Master + 1 Slave, $0 Card)</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Editable Slave Master Assignment in 1 Click</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Auto Cross-Broker Symbol &amp; Suffix Mapping</span>
                </li>
              </ul>
            </div>

            <div className="mt-7 flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={onStartTrial}
                className="cursor-pointer flex-1 inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-gradient-to-r from-[#34D399] to-[#10B981] text-slate-950 font-extrabold text-sm shadow-lg transition"
              >
                <span>Start Free Trial</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href="/#contact"
                onClick={(e) => handleLink(e, '/#contact')}
                className="inline-flex items-center justify-center px-5 py-3.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-bold text-sm transition"
              >
                Request a Broker
              </a>
            </div>
          </section>

          <section className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#0D1118] border border-slate-200 dark:border-white/10 p-7 sm:p-8 shadow-xs">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-2">
              <HelpCircle className="w-4 h-4" />
              <span>Supported Platforms FAQ</span>
            </div>
            <h2 className="text-2xl font-extrabold tracking-tight mb-5">
              Cross-Platform Trade Copying Questions
            </h2>
            <div className="space-y-4">
              {HUB_FAQS.map((faq) => (
                <div
                  key={faq.q}
                  className="geo-faq-item rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/8 p-4 sm:p-5"
                >
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                    {faq.q}
                  </h3>
                  <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {faq.a}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Related Solution Guides Footer Strip */}
        <section className="rounded-3xl bg-white dark:bg-[#0D1118] border border-slate-200 dark:border-white/10 p-6 sm:p-8">
          <h2 className="text-lg font-extrabold mb-4 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-500" />
            <span>Popular Cross-Platform Architecture Guides</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-sm">
            {SEO_SOLUTIONS.map((sol) => (
              <a
                key={sol.slug}
                href={`/${sol.slug}`}
                onClick={(e) => handleLink(e, `/${sol.slug}`)}
                className="group flex items-center justify-between rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/8 px-4 py-3 font-semibold text-slate-700 dark:text-slate-200 hover:border-emerald-500/50 hover:text-emerald-600 dark:hover:text-emerald-400 transition"
              >
                <span className="truncate pr-2">{sol.navLabel}</span>
                <ArrowRight className="w-4 h-4 shrink-0 opacity-60 group-hover:translate-x-0.5 transition-transform" />
              </a>
            ))}
          </div>
        </section>

        <div className="mt-8">
          <a
            href="/"
            onClick={(e) => handleLink(e, '/')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to NexaCopier Homepage
          </a>
        </div>
      </div>
    </div>
  );
};
