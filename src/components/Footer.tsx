import React from 'react';
import { BrandLogo } from './BrandLogo';

interface FooterProps {
  onNavigatePath: (path: string) => void;
  onOpenAuth: (mode: 'register' | 'login') => void;
}

export const Footer: React.FC<FooterProps> = ({
  onNavigatePath,
  onOpenAuth,
}) => {
  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigatePath(path);
  };

  return (
    <footer className="relative bg-white dark:bg-[#0B0F16] overflow-hidden font-sans">
      {/* Top Curved Transition + Giant NEXA Gradient Watermark (Original Design) */}
      <div className="relative pt-14 sm:pt-20">
        {/* Giant NEXA Watermark sitting behind the curved black mask */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none w-full px-2 text-center overflow-hidden leading-[0.82] relative z-0"
          style={{ marginBottom: 'clamp(-6.2rem, -7vw, -1.25rem)' }}
        >
          <span
            className="font-brand font-extrabold block w-full leading-[0.82] tracking-[-0.04em] bg-gradient-to-r from-emerald-500 via-teal-400 to-purple-600 bg-clip-text text-transparent footer-watermark-mask"
            style={{ fontSize: 'clamp(4.75rem, 23vw, 19.5rem)' }}
          >
            NEXA
          </span>
        </div>

        {/* Curved Diagonal Black SVG Cutout */}
        <div className="relative z-10 w-full leading-none">
          <svg
            viewBox="0 0 1440 120"
            preserveAspectRatio="none"
            className="w-full block"
            style={{ height: 'clamp(44px, 8vw, 116px)' }}
          >
            <path
              d="M0,110 Q720,30 1440,5 L1440,120 L0,120 Z"
              fill="#000000"
            />
          </svg>
        </div>
      </div>

      {/* Pure Black Lower Footer Body */}
      <div className="relative z-10 bg-black text-slate-300 pt-6 pb-12 px-4 sm:px-6 lg:px-10">
        <div className="max-w-7xl mx-auto">
          {/* Top 12-Col Grid: Brand + 4 NexaCopier-Only Link Columns */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-12 border-b border-white/10">
            {/* Brand & Contact Column */}
            <div className="lg:col-span-4 space-y-4">
              <a
                href="/"
                onClick={(e) => handleLink(e, '/')}
                className="inline-block focus:outline-none"
              >
                <BrandLogo forceLightText size="lg" />
              </a>
              <p className="text-sm text-slate-400 leading-relaxed max-w-sm">
                One Trade. Every Account. Connected Instantly. Institutional-grade cloud trade
                copying across MT4, MT5, cTrader, DXtrade, Tradovate, NinjaTrader, Fortex &amp;
                TradingView.
              </p>
            </div>

            {/* 4 Link Columns (Strictly NexaCopier.com pages with real URLs) */}
            <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-8">
              {/* Column 1: Platform */}
              <div>
                <h4 className="text-sm font-bold text-white tracking-tight mb-4">Platform</h4>
                <ul className="space-y-2.5 text-sm text-slate-400">
                  <li>
                    <a
                      href="/"
                      onClick={(e) => handleLink(e, '/')}
                      className="hover:text-white transition"
                    >
                      Home
                    </a>
                  </li>
                  <li>
                    <a
                      href="/cockpit"
                      onClick={(e) => handleLink(e, '/cockpit')}
                      className="hover:text-white transition"
                    >
                      Cloud Cockpit
                    </a>
                  </li>
                  <li>
                    <a
                      href="/supported-platforms"
                      onClick={(e) => handleLink(e, '/supported-platforms')}
                      className="hover:text-white transition"
                    >
                      Supported Platforms
                    </a>
                  </li>
                  <li>
                    <a
                      href="/#how-to"
                      onClick={(e) => handleLink(e, '/#how-to')}
                      className="hover:text-white transition"
                    >
                      How To Use
                    </a>
                  </li>
                  <li>
                    <a
                      href="/#pricing"
                      onClick={(e) => handleLink(e, '/#pricing')}
                      className="hover:text-white transition"
                    >
                      Pricing Plans
                    </a>
                  </li>
                </ul>
              </div>

              {/* Column 2: Trade Copiers (Dedicated USA SEO & AI-Citable Solution Pages) */}
              <div>
                <h4 className="text-sm font-bold text-white tracking-tight mb-4">Trade Copiers</h4>
                <ul className="space-y-2.5 text-sm text-slate-400">
                  {[
                    { label: 'MT5 to MT5 Copier', path: '/mt5-to-mt5-trade-copier' },
                    { label: 'MT5 to MT4 Copier', path: '/mt5-to-mt4-trade-copier' },
                    { label: '1 Master to Many Slaves', path: '/one-master-to-multiple-slave-accounts' },
                    { label: 'USA Prop Firm Copier', path: '/prop-firm-trade-copier-usa' },
                    { label: 'TradingView Webhook Copier', path: '/tradingview-to-mt5-mt4-copier' },
                    { label: 'Cloud vs. VPS Copier', path: '/cloud-trade-copier-vs-vps-copier' },
                  ].map((item) => (
                    <li key={item.path}>
                      <a
                        href={item.path}
                        onClick={(e) => handleLink(e, item.path)}
                        className="hover:text-white transition"
                      >
                        {item.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Column 3: Resources */}
              <div>
                <h4 className="text-sm font-bold text-white tracking-tight mb-4">Resources</h4>
                <ul className="space-y-2.5 text-sm text-slate-400">
                  <li>
                    <a
                      href="/blog"
                      onClick={(e) => handleLink(e, '/blog')}
                      className="hover:text-white transition"
                    >
                      Blog &amp; Guides
                    </a>
                  </li>
                  <li>
                    <a
                      href="/#contact"
                      onClick={(e) => handleLink(e, '/#contact')}
                      className="hover:text-white transition"
                    >
                      Have Questions
                    </a>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => onOpenAuth('register')}
                      className="cursor-pointer hover:text-white transition text-left"
                    >
                      7 Days Free Trial
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => onOpenAuth('login')}
                      className="cursor-pointer hover:text-white transition text-left"
                    >
                      Member Login
                    </button>
                  </li>
                </ul>
              </div>

              {/* Column 4: Legal (Single authoritative location for all Legal page URLs) */}
              <div>
                <h4 className="text-sm font-bold text-white tracking-tight mb-4">Legal</h4>
                <ul className="space-y-2.5 text-sm text-slate-400">
                  <li>
                    <a
                      href="/privacy-policy"
                      onClick={(e) => handleLink(e, '/privacy-policy')}
                      className="hover:text-white transition"
                    >
                      Privacy Policy
                    </a>
                  </li>
                  <li>
                    <a
                      href="/terms-of-service"
                      onClick={(e) => handleLink(e, '/terms-of-service')}
                      className="hover:text-white transition"
                    >
                      Terms of Service
                    </a>
                  </li>
                  <li>
                    <a
                      href="/trademarks-disclaimer"
                      onClick={(e) => handleLink(e, '/trademarks-disclaimer')}
                      className="hover:text-white transition"
                    >
                      Trademarks Disclaimer
                    </a>
                  </li>
                  <li>
                    <a
                      href="/risk-disclosure"
                      onClick={(e) => handleLink(e, '/risk-disclosure')}
                      className="hover:text-white transition"
                    >
                      Risk Disclosure
                    </a>
                  </li>
                  <li>
                    <a
                      href="/refund-policy"
                      onClick={(e) => handleLink(e, '/refund-policy')}
                      className="hover:text-white transition"
                    >
                      Refund Policy
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Supported Platform Direct SEO Cross-Links */}
          <div className="py-6 border-b border-white/10">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-400">
              <a
                href="/supported-platforms"
                onClick={(e) => handleLink(e, '/supported-platforms')}
                className="font-bold text-emerald-400 hover:underline"
              >
                Supported Trading Platforms:
              </a>
              {[
                { label: 'MT4 Trade Copier', path: '/supported-platforms/mt4-trade-copier' },
                { label: 'MT5 Trade Copier', path: '/supported-platforms/mt5-trade-copier' },
                { label: 'cTrader Trade Copier', path: '/supported-platforms/ctrader-trade-copier' },
                { label: 'DXtrade Trade Copier', path: '/supported-platforms/dxtrade-trade-copier' },
                { label: 'TradeLocker Trade Copier', path: '/supported-platforms/tradelocker-trade-copier' },
                { label: 'Tradovate Trade Copier', path: '/supported-platforms/tradovate-trade-copier' },
                { label: 'NinjaTrader Trade Copier', path: '/supported-platforms/ninjatrader-trade-copier' },
                { label: 'TradingView Trade Copier', path: '/supported-platforms/tradingview-trade-copier' },
                { label: 'Fortex Trade Copier', path: '/supported-platforms/fortex-trade-copier' },
                { label: 'FXCM Trade Copier', path: '/supported-platforms/fxcm-trade-copier' },
                { label: 'LMAX Trade Copier', path: '/supported-platforms/lmax-trade-copier' },
              ].map((plat) => (
                <a
                  key={plat.path}
                  href={plat.path}
                  onClick={(e) => handleLink(e, plat.path)}
                  className="hover:text-white transition"
                >
                  {plat.label}
                </a>
              ))}
            </div>
          </div>

          {/* About NexaCopier & Risk Disclosure Prose */}
          <div className="py-8 border-b border-white/10 space-y-3 text-xs text-slate-500 leading-relaxed">
            <h5 className="text-slate-300 font-semibold text-xs uppercase tracking-wider">
              About NexaCopier &amp; Risk Disclosure
            </h5>
            <p>
              NexaCopier.com provides cloud-based trade synchronization and order routing software
              for self-directed traders. NexaCopier is not a broker, liquidity provider, prop firm,
              or financial advisor, and does not hold client funds or provide investment advice.
              Trading leveraged products such as Forex, Futures, Indices, and CFDs carries a high
              level of risk and may not be suitable for all investors.
            </p>
            <p>
              MetaTrader 4, MetaTrader 5, cTrader, TradingView, LMAX, FXCM, DXtrade, Tradovate,
              NinjaTrader, and Fortex are trademarks of their respective owners. NexaCopier can
              copy trades with these listed platforms via authorized connections and webhooks, but
              is not affiliated with, endorsed by, or directly providing those trading platforms.
            </p>
          </div>

          {/* Clean Bottom Copyright Bar */}
          <div className="pt-6 flex items-center justify-center sm:justify-start text-xs text-slate-500">
            <div>© {new Date().getFullYear()} NexaCopier.com. All rights reserved.</div>
          </div>
        </div>
      </div>
    </footer>
  );
};
