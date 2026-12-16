import React from 'react';
import { ArrowLeft, ShieldCheck, FileText, Scale, AlertTriangle, RotateCcw } from 'lucide-react';

export type LegalSlug =
  | 'privacy-policy'
  | 'terms-of-service'
  | 'trademarks-disclaimer'
  | 'risk-disclosure'
  | 'refund-policy';

interface LegalPageViewProps {
  slug: LegalSlug;
  onNavigatePath: (path: string) => void;
}

const LEGAL_PAGES: Record<
  LegalSlug,
  {
    title: string;
    subtitle: string;
    updated: string;
    icon: React.ComponentType<{ className?: string }>;
    sections: { heading: string; body: string }[];
  }
> = {
  'privacy-policy': {
    title: 'Privacy Policy',
    subtitle: 'How NexaCopier.com protects your account credentials, trading telemetry, and personal data.',
    updated: 'Last updated: December 2026',
    icon: ShieldCheck,
    sections: [
      {
        heading: '1. Data We Collect',
        body: 'We collect only the information strictly required to operate your Cloud Trade Copier workspace: your email address, encrypted broker connection credentials, copy routing rules, and billing metadata handled via PCI-DSS compliant payment processors.',
      },
      {
        heading: '2. Zero-Knowledge Encryption & Cloud Security',
        body: 'All trading account passwords and API tokens are encrypted using AES-256 at rest and TLS 1.3 in transit across our Equinix LD4, NY4, and TY3 cloud nodes. NexaCopier never exposes your broker credentials in plaintext logs or client responses.',
      },
      {
        heading: '3. No Sale of Trading Data',
        body: 'We never sell, rent, or share your trading history, strategies, account balances, or personal information with brokers, prop firms, marketers, or third-party data aggregators.',
      },
      {
        heading: '4. Data Retention & Deletion',
        body: 'You may disconnect any Master or Slave account or permanently delete your NexaCopier workspace at any time. Upon deletion, encrypted credentials and routing logs are purged from active servers within 24 hours.',
      },
    ],
  },
  'terms-of-service': {
    title: 'Terms of Service',
    subtitle: 'Agreement governing access to NexaCopier.com and the NexaCopier Cloud Cockpit.',
    updated: 'Last updated: December 2026',
    icon: FileText,
    sections: [
      {
        heading: '1. Authorized Account Use',
        body: 'By using NexaCopier.com, you confirm that you own or hold explicit legal authorization to connect and execute trades on every Master and Slave trading account linked to your Cloud Cockpit.',
      },
      {
        heading: '2. Software-Only Service',
        body: 'NexaCopier provides automated cloud order-synchronization software. We are not a broker, dealer, liquidity provider, prop firm, or financial advisor, and we never hold or custody client funds.',
      },
      {
        heading: '3. User Configuration Responsibility',
        body: 'You are solely responsible for verifying lot multipliers, symbol mappings, equity protector limits, and ensuring that automated trade copying complies with your broker or proprietary trading firm rules.',
      },
      {
        heading: '4. Subscriptions & Trials',
        body: 'New workspaces include a 7-Day Free Trial. Paid plans renew automatically at the end of each monthly or annual billing period unless cancelled from your account settings prior to renewal.',
      },
    ],
  },
  'trademarks-disclaimer': {
    title: 'Trademarks Disclaimer',
    subtitle: 'Third-party platform compatibility notice and intellectual property attribution.',
    updated: 'Last updated: December 2026',
    icon: Scale,
    sections: [
      {
        heading: '1. Independent Software Provider',
        body: 'NexaCopier.com is an independent cloud trade copier SaaS. NexaCopier can copy trades with the listed trading platforms but does not directly provide, license, resell, or operate those trading platforms.',
      },
      {
        heading: '2. Third-Party Trademarks',
        body: 'MetaTrader 4 (MT4) and MetaTrader 5 (MT5) are registered trademarks of MetaQuotes Ltd. cTrader is a trademark of Spotware Systems Ltd. TradingView is a trademark of TradingView, Inc. DXtrade is a trademark of Devexperts. Tradovate and NinjaTrader are trademarks of NinjaTrader Group, LLC. LMAX Exchange, FXCM, and Fortex are trademarks of their respective owners.',
      },
      {
        heading: '3. No Affiliation or Endorsement',
        body: 'All third-party names, logos, and platform marks displayed on NexaCopier.com are used strictly for descriptive compatibility identification. No partnership, sponsorship, or official endorsement by any listed platform is implied.',
      },
    ],
  },
  'risk-disclosure': {
    title: 'Risk Disclosure',
    subtitle: 'Important disclosures regarding leveraged trading and automated cloud trade copying.',
    updated: 'Last updated: December 2026',
    icon: AlertTriangle,
    sections: [
      {
        heading: '1. High Risk of Leveraged Trading',
        body: 'Trading Foreign Exchange (Forex), Futures, Commodities, Indices, and CFDs on margin carries a high level of risk and may not be suitable for all investors. High leverage can work against you as well as for you, and you may lose more than your initial deposit.',
      },
      {
        heading: '2. Automated Execution & Slippage Risks',
        body: 'Cloud trade copying replicates executions across multiple connected accounts simultaneously, which can amplify both profits and losses. Broker liquidity, spreads, server maintenance, symbol mismatches, or network latency can cause price slippage or partial fills.',
      },
      {
        heading: '3. No Financial Advice',
        body: 'Nothing published on NexaCopier.com, its Blog, or its Cloud Cockpit constitutes investment, legal, or tax advice. Past performance of any trading strategy is not indicative of future results.',
      },
    ],
  },
  'refund-policy': {
    title: 'Refund Policy',
    subtitle: 'Fair and transparent billing, trial, and refund guidelines for NexaCopier.com.',
    updated: 'Last updated: December 2026',
    icon: RotateCcw,
    sections: [
      {
        heading: '1. 7-Day Free Trial',
        body: 'Every new NexaCopier.com workspace includes a 7-Day Free Trial so you can test execution speed, broker compatibility, and cross-platform copying before committing to a paid subscription.',
      },
      {
        heading: '2. Eligibility for Refunds',
        body: 'If you encounter a verified platform connectivity or technical defect within 7 days of your initial paid subscription charge that our engineering team cannot resolve, you are eligible for a full refund.',
      },
      {
        heading: '3. How to Request a Refund',
        body: 'Email support@nexacopier.com from your registered account address with your workspace email and invoice ID. Approved refunds are processed back to your original payment method within 5–7 business days.',
      },
    ],
  },
};

const LEGAL_NAV: { slug: LegalSlug; label: string }[] = [
  { slug: 'privacy-policy', label: 'Privacy Policy' },
  { slug: 'terms-of-service', label: 'Terms of Service' },
  { slug: 'trademarks-disclaimer', label: 'Trademarks Disclaimer' },
  { slug: 'risk-disclosure', label: 'Risk Disclosure' },
  { slug: 'refund-policy', label: 'Refund Policy' },
];

export const LegalPageView: React.FC<LegalPageViewProps> = ({ slug, onNavigatePath }) => {
  const page = LEGAL_PAGES[slug];
  const Icon = page.icon;

  return (
    <div className="min-h-screen pt-28 pb-24 bg-slate-50 dark:bg-[#070A0F] text-slate-900 dark:text-white transition-colors">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-10">
        {/* Back link */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigatePath('/');
          }}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline mb-6"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to NexaCopier.com
        </a>

        {/* Legal Navigation Pills */}
        <div className="flex flex-wrap gap-2 mb-8">
          {LEGAL_NAV.map((item) => {
            const active = item.slug === slug;
            return (
              <a
                key={item.slug}
                href={`/${item.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigatePath(`/${item.slug}`);
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition ${
                  active
                    ? 'bg-emerald-500 text-slate-950 border-emerald-500'
                    : 'bg-white dark:bg-[#0E131B] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10 hover:border-emerald-500/40 hover:text-emerald-600 dark:hover:text-emerald-400'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </div>

        {/* Main Document Card */}
        <article className="rounded-3xl bg-white dark:bg-[#0D1118] border border-slate-200 dark:border-white/10 p-7 sm:p-10 shadow-sm">
          <div className="flex items-center gap-3 text-emerald-600 dark:text-emerald-400 mb-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/12 border border-emerald-500/25 flex items-center justify-center">
              <Icon className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold uppercase tracking-wider">
              NexaCopier.com Legal • /{slug}
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">{page.title}</h1>
          <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-400">
            {page.subtitle}
          </p>
          <div className="mt-3 text-xs font-mono text-slate-400 pb-6 border-b border-slate-200 dark:border-white/10">
            {page.updated}
          </div>

          <div className="mt-7 space-y-6">
            {page.sections.map((sec) => (
              <section key={sec.heading}>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
                  {sec.heading}
                </h2>
                <p className="text-sm sm:text-[15px] text-slate-600 dark:text-slate-300 leading-relaxed">
                  {sec.body}
                </p>
              </section>
            ))}
          </div>
        </article>
      </div>
    </div>
  );
};
