import React, { useState } from 'react';
import { Check, Sparkles, Shield, Zap, ChevronDown } from 'lucide-react';

interface PricingSectionProps {
  plans?: Plan[];
  faqs?: { q: string; a: string }[];
  onSelectPlan: (planName: string) => void;
}

interface Plan {
  id: string;
  name: string;
  tagline: string;
  monthlyPrice: number;
  annualPrice: number;
  accounts: string;
  accountCount?: number;
  popular?: boolean;
  badge?: string;
  features: string[];
  cta: string;
}

const PLANS: Plan[] = [
  {
    id: 'starter',
    name: 'Starter',
    tagline: 'Perfect for individual traders mirroring personal & evaluation accounts.',
    monthlyPrice: 19,
    annualPrice: 15,
    accounts: '2 Connected Accounts',
    accountCount: 2,
    features: [
      '1 Master + 1 Slave Cloud Accounts',
      'MT4, MT5, cTrader & DXtrade Supported',
      'Sub-20ms Cloud Execution (No VPS)',
      'Fixed Lot & Risk % Multiplier',
      'Auto Symbol Mapping',
      'Email & Ticket Support',
    ],
    cta: 'Start 7-Day Free Trial',
  },
  {
    id: 'pro',
    name: 'Pro Trader',
    tagline: 'Built for multi-funded prop traders & cross-platform automation.',
    monthlyPrice: 49,
    annualPrice: 39,
    accounts: 'Up to 10 Connected Accounts',
    accountCount: 10,
    popular: true,
    badge: 'Most Popular',
    features: [
      'Unlimited Masters & up to 10 Accounts',
      'All 10+ Platforms (incl. Tradovate, NinjaTrader, Fortex)',
      'Sub-20ms Cloud Execution (No VPS)',
      'Fixed Lot & Risk % Multiplier',
      'Auto Symbol Mapping',
      'Email & Ticket Support',
    ],
    cta: 'Start 7-Day Free Trial',
  },
  {
    id: 'scale',
    name: 'Prop Firm Scale',
    tagline: 'High-volume institutional cloud copying for signal rooms & account managers.',
    monthlyPrice: 99,
    annualPrice: 79,
    accounts: 'Up to 30 Simultaneous Accounts',
    accountCount: 30,
    badge: 'Best Value',
    features: [
      'Up to 30 Simultaneous Cloud Accounts',
      'All 10+ Platforms (incl. Tradovate, NinjaTrader, Fortex)',
      'Multi-Master Groups & Reverse Copying',
      'Sub-20ms Ultra-Low Latency Routing',
      'Auto Symbol Mapping',
      'Email & Ticket Support',
    ],
    cta: 'Start 7-Day Free Trial',
  },
];

function inferAccountCount(plan: Plan): number {
  if (plan.accountCount) return plan.accountCount;
  const n = plan.name.toLowerCase();
  if (n.includes('starter')) return 2;
  if (n.includes('pro trader')) return 10;
  if (n.includes('scale')) return 30;
  const m = String(plan.accounts || '').match(/(\d+)/);
  return m ? Number(m[1]) : 10;
}

const PRICING_QUESTIONS = [
  {
    q: 'Can I switch plans later?',
    a: 'Yes. Upgrade from your 7-Day Free Trial or switch between Starter ($19/mo), Pro Trader ($49/mo), and Prop Firm Scale ($99/mo)—or toggle Monthly/Annual (-20%) billing—anytime directly from your Cloud Cockpit.',
  },
  {
    q: 'What happens after the 7-day free trial?',
    a: 'Your 7-Day Free Trial lets you connect 2 cloud accounts (1 Master + 1 Slave) with $0 due and no card required. After day 7, upgrade to Starter ($19/mo), Pro Trader ($49/mo), or Prop Firm Scale ($99/mo) to keep copying uninterrupted—or walk away with zero charge.',
  },
  {
    q: 'How many accounts do I need for the trade copier?',
    a: 'You need at least 2 trading accounts: 1 Master (signal source) and 1 Slave (receiver). Starter ($19/mo) includes 2 accounts ($9.50/acct), Pro Trader ($49/mo) includes up to 10 accounts ($4.90/acct), and Prop Firm Scale ($99/mo) includes up to 30 simultaneous accounts ($3.30/acct).',
  },
  {
    q: 'Does one subscription cover unlimited accounts?',
    a: 'Each plan includes a dedicated cloud account slot tier—2 accounts on Starter, 10 on Pro Trader, and 30 on Prop Firm Scale—with unlimited trades per day and sub-20ms cloud execution. Need 30+ accounts? Contact us for a custom cluster.',
  },
  {
    q: 'Do you offer refunds?',
    a: 'Every account starts with a free 7-Day Trial (1 Master + 1 Slave) so you can verify execution speed and broker compatibility risk-free before paying. If you experience a verified technical issue within 7 days of your initial charge, reach out to our support team for a prompt review.',
  },
  {
    q: 'Is there a setup fee or VPS cost?',
    a: 'No setup fees and zero VPS cost. NexaCopier runs 100% in the cloud with sub-20ms execution—saving you $30–$60/month in third-party Windows VPS hosting.',
  },
  {
    q: 'What payment methods do you accept?',
    a: 'We accept PayPal as well as all major Credit and Debit Cards (Visa, Mastercard, American Express) via SSL-encrypted PayPal Checkout. Annual plans save 20% automatically.',
  },
  {
    q: 'Can I cancel anytime?',
    a: 'Yes. There are no long-term contracts or lock-ins. You can cancel or change your plan anytime from your Cloud Cockpit, and your cloud connections remain active through the end of your paid period.',
  },
];

export const PricingSection: React.FC<PricingSectionProps> = ({
  plans,
  faqs,
  onSelectPlan,
}) => {
  const [billing, setBilling] = useState<'monthly' | 'annual'>('monthly');
  const [openQuestion, setOpenQuestion] = useState<number | null>(0);
  const activePlans = plans && plans.length > 0 ? plans : PLANS;
  const activeFaqs = faqs && faqs.length > 0 ? faqs : PRICING_QUESTIONS;

  return (
    <section
      id="pricing"
      className="py-24 sm:py-28 bg-slate-50 dark:bg-[#0B0F16] border-t border-slate-200/70 dark:border-white/8 transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
        {/* Heading */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-semibold uppercase tracking-wider bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 mb-4">
            💎 Transparent Cloud Pricing
          </span>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Simple Plans.{' '}
            <span className="font-serif-accent text-emerald-600 dark:text-emerald-400 font-normal text-4xl sm:text-[54px]">
              Zero Hidden Fees.
            </span>
          </h2>
          <p className="mt-4 text-base sm:text-lg text-slate-600 dark:text-slate-400">
            Every plan includes a full-featured <strong className="text-slate-900 dark:text-white">7-Day Free Trial</strong>. Cancel anytime in one click.
          </p>

          {/* Monthly / Annual Billing Toggle */}
          <div className="mt-8 inline-flex items-center gap-3 p-1.5 rounded-full bg-white dark:bg-[#111620] border border-slate-200 dark:border-white/10 shadow-sm">
            <button
              type="button"
              onClick={() => setBilling('monthly')}
              className={`cursor-pointer px-5 py-2 rounded-full text-sm font-semibold transition ${
                billing === 'monthly'
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setBilling('annual')}
              className={`cursor-pointer inline-flex items-center gap-2 px-5 py-2 rounded-full text-sm font-semibold transition ${
                billing === 'annual'
                  ? 'bg-emerald-500 text-slate-950 shadow-[0_0_20px_rgba(16,185,129,0.35)]'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <span>Annual</span>
              <span
                className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                  billing === 'annual'
                    ? 'bg-slate-950/15 text-slate-950'
                    : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                }`}
              >
                Save 20%
              </span>
            </button>
          </div>
        </div>

        {/* Pricing Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-7 items-stretch">
          {activePlans.map((plan) => {
            const price = billing === 'annual' ? plan.annualPrice : plan.monthlyPrice;
            const acctCount = inferAccountCount(plan);
            const perAcct = (price / Math.max(1, acctCount)).toFixed(2);
            const isScale = plan.id === 'scale' || plan.name.toLowerCase().includes('scale');
            return (
              <div
                key={plan.id}
                className={`relative flex flex-col rounded-[28px] p-7 sm:p-8 border transition-all duration-300 ${
                  plan.popular
                    ? 'bg-gradient-to-b from-[#0E181D] via-[#0A1116] to-[#080D11] text-white border-emerald-500/65 shadow-[0_28px_80px_rgba(16,185,129,0.20)] lg:-translate-y-3'
                    : 'bg-white dark:bg-[#10151E] text-slate-900 dark:text-white border-slate-200/90 dark:border-white/10 hover:border-emerald-500/45 shadow-[0_10px_34px_rgba(15,23,42,0.05)] hover:-translate-y-1'
                }`}
              >
                {plan.popular && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 px-4 py-1 rounded-full bg-gradient-to-r from-[#34D399] to-[#10B981] text-slate-950 text-xs font-extrabold uppercase tracking-wider shadow-[0_0_28px_rgba(16,185,129,0.55)] whitespace-nowrap">
                    <Sparkles className="w-3.5 h-3.5" />
                    Most Popular
                  </div>
                )}
                {!plan.popular && isScale && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 px-4 py-1 rounded-full bg-slate-900 dark:bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-xs font-extrabold uppercase tracking-wider shadow-md whitespace-nowrap">
                    Best Value • ${perAcct}/acct
                  </div>
                )}

                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                      {plan.name}
                    </h3>
                    <p
                      className={`mt-2 text-sm leading-relaxed ${
                        plan.popular ? 'text-slate-300' : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {plan.tagline}
                    </p>
                  </div>
                </div>

                {/* Price + Luxury Per-Account Value Strip */}
                <div
                  className={`mt-6 pb-6 border-b ${
                    plan.popular ? 'border-white/12' : 'border-slate-200/80 dark:border-white/10'
                  }`}
                >
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-4xl sm:text-5xl font-extrabold tracking-tight font-mono">
                      ${price}
                    </span>
                    <span
                      className={`text-sm font-medium ${
                        plan.popular ? 'text-slate-400' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      / month
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                        plan.popular
                          ? 'bg-emerald-500/18 text-emerald-300 border border-emerald-400/30'
                          : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20'
                      }`}
                    >
                      <Zap className="w-3.5 h-3.5" />
                      {acctCount} {acctCount === 2 ? 'Cloud Accounts' : 'Accounts Max'}
                    </span>
                    <span
                      className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-mono font-bold ${
                        plan.popular
                          ? 'bg-white/10 text-slate-200'
                          : 'bg-slate-100 dark:bg-white/8 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      ${perAcct} / account
                    </span>
                  </div>
                </div>

                {/* Feature List */}
                <ul className="mt-6 space-y-3.5 flex-1">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-3 text-sm">
                      <span
                        className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                          plan.popular
                            ? 'bg-emerald-500/20 text-emerald-400'
                            : 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </span>
                      <span
                        className={
                          plan.popular ? 'text-slate-200' : 'text-slate-700 dark:text-slate-300'
                        }
                      >
                        {feat}
                      </span>
                    </li>
                  ))}
                </ul>

                {/* CTA */}
                <button
                  type="button"
                  onClick={() => onSelectPlan(plan.name)}
                  className={`cursor-pointer mt-8 w-full py-3.5 px-6 rounded-xl font-bold text-sm transition-all duration-200 ${
                    plan.popular
                      ? 'bg-gradient-to-r from-[#34D399] to-[#10B981] hover:from-[#6EE7B7] hover:to-[#10B981] text-slate-950 shadow-[0_0_30px_rgba(16,185,129,0.4)]'
                      : 'bg-slate-900 dark:bg-white/10 hover:bg-emerald-600 dark:hover:bg-emerald-500 text-white hover:text-slate-950'
                  }`}
                >
                  {plan.cta}
                </button>
              </div>
            );
          })}
        </div>

        {/* Bottom Trust Strip */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-2">
            <Shield className="w-4 h-4 text-emerald-500" />
            No credit card required to explore Cockpit
          </span>
          <span className="inline-flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-500" />
            Instant upgrade or downgrade anytime
          </span>
          <span className="inline-flex items-center gap-2">
            <Zap className="w-4 h-4 text-emerald-500" />
            Need 100+ Institutional Accounts? Contact us below
          </span>
        </div>

        {/* Pricing Questions Accordion (TradersConnect-inspired single unified card) */}
        <div className="mt-14 w-full max-w-[760px] mx-auto">
          <h3 className="text-base sm:text-lg font-semibold text-center text-slate-900 dark:text-white mb-4">
            Pricing questions
          </h3>
          <div className="rounded-2xl overflow-hidden bg-white/90 dark:bg-[#10141C] border border-slate-200/80 dark:border-white/10 shadow-[0_6px_24px_rgba(0,0,0,0.04)]">
            {activeFaqs.map((item, idx) => {
              const isOpen = openQuestion === idx;
              return (
                <div
                  key={item.q}
                  className="border-b border-slate-200/80 dark:border-white/8 last:border-b-0"
                >
                  <button
                    type="button"
                    onClick={() => setOpenQuestion(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className={`cursor-pointer w-full flex items-center justify-between gap-3 px-5 py-4 text-left text-sm font-semibold transition-colors ${
                      isOpen
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-slate-900 dark:text-slate-100 hover:text-emerald-600 dark:hover:text-emerald-400'
                    }`}
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 transition-transform duration-300 ${
                        isOpen
                          ? 'rotate-180 text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-400'
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-[13px] sm:text-sm font-normal leading-relaxed text-slate-600 dark:text-slate-400">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
