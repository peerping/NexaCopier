import React from 'react';
import { Star } from 'lucide-react';

interface Testimonial {
  initials: string;
  name: string;
  badge: string;
  quote: string;
}

const ROW_ONE: Testimonial[] = [
  {
    initials: 'AM',
    name: 'Alex Morgan',
    badge: 'MT5 → cTrader',
    quote: 'Copied my gold breakout across 8 funded accounts in 11ms with zero slippage. Best cloud copier I have ever used.',
  },
  {
    initials: 'PS',
    name: 'Priya Sharma',
    badge: 'Prop Trader',
    quote: 'Dropped my $60/mo Windows VPS completely. NexaCopier runs 24/7 in the cloud and even copies when I trade from mobile.',
  },
  {
    initials: 'DK',
    name: 'Daniel Kowalski',
    badge: 'TradingView',
    quote: 'Connected my Pine Script webhook to MT5 and Tradovate in 2 minutes. Symbol mapping worked right out of the box.',
  },
  {
    initials: 'LR',
    name: 'Lucas Ribeiro',
    badge: 'DXtrade & MT4',
    quote: 'The Equity Protector saved my prop firm evaluation during NFP volatility. Cleanest cockpit interface in the industry.',
  },
  {
    initials: 'ET',
    name: 'Elena Torres',
    badge: 'Multi-Broker',
    quote: 'Managing 14 client accounts across three brokers used to be stressful. Now one click on my Master handles everything.',
  },
];

const ROW_TWO: Testimonial[] = [
  {
    initials: 'MW',
    name: 'Marcus Weber',
    badge: 'MT4 → MT5',
    quote: 'Super fast execution and partial closes mirror accurately every single time. Lot multiplier controls are rock solid.',
  },
  {
    initials: 'RP',
    name: 'Rohan Patel',
    badge: 'Funded Trader',
    quote: 'Set up 1 Master and 6 Slaves in under 3 minutes. Zero EA headaches, zero disconnections, pure cloud reliability.',
  },
  {
    initials: 'SL',
    name: 'Sophie Laurent',
    badge: 'Tradovate CME',
    quote: 'Copying from MT5 straight into Tradovate futures with automatic contract scaling is a total game changer.',
  },
  {
    initials: 'JC',
    name: 'James Carter',
    badge: 'cTrader ECN',
    quote: 'Switched from a legacy desktop copier to NexaCopier—cut our execution delay by more than 80% immediately.',
  },
  {
    initials: 'NA',
    name: 'Nadia Al-Mansoor',
    badge: 'Prop Firm Scale',
    quote: 'Support replies fast, uptime has been spotless, and the randomized micro-delay mode keeps all our accounts compliant.',
  },
];

const ReviewCard: React.FC<{ item: Testimonial }> = ({ item }) => (
  <div className="flex-shrink-0 w-[330px] sm:w-[400px] mr-5 rounded-2xl bg-white dark:bg-[#10141C] border border-slate-200/90 dark:border-white/10 p-5 shadow-[0_2px_12px_rgba(0,0,0,0.04)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.08)] transition-shadow duration-200">
    {/* Top Row: Avatar + Name + 5 Amber Stars + Platform Pill (exact HexaDelta style) */}
    <div className="flex items-center justify-between gap-3 mb-3.5">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-white/10 border border-slate-200/80 dark:border-white/10 flex items-center justify-center text-xs font-bold text-slate-700 dark:text-slate-200 shrink-0">
          {item.initials}
        </div>
        <div className="min-w-0">
          <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
            {item.name}
          </div>
          <div className="flex items-center gap-0.5 mt-0.5">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star
                key={i}
                className="w-3.5 h-3.5 fill-amber-400 text-amber-400"
              />
            ))}
          </div>
        </div>
      </div>

      <span className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-50 dark:bg-white/5 text-slate-700 dark:text-slate-300 border border-slate-200/90 dark:border-white/10">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
        {item.badge}
      </span>
    </div>

    {/* Review Quote */}
    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
      {item.quote}
    </p>
  </div>
);

export const TestimonialsMarquee: React.FC = () => {
  const row1 = [...ROW_ONE, ...ROW_ONE];
  const row2 = [...ROW_TWO, ...ROW_TWO];

  return (
    <section
      id="testimonials"
      className="relative py-20 sm:py-24 dot-grid-surface border-t border-slate-200/70 dark:border-white/10 overflow-hidden transition-colors"
    >
      {/* Centered Header matching HexaDelta's "Take their word for it!" */}
      <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center mb-12 sm:mb-14">
        <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Take{' '}
          <span className="font-serif-accent text-emerald-600 dark:text-emerald-400 font-normal text-4xl sm:text-[54px]">
            their word
          </span>{' '}
          for it!
        </h2>
        <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-xl mx-auto leading-relaxed">
          Real feedback and ratings from active prop firm traders, portfolio managers, and
          multi-broker users on NexaCopier.
        </p>
      </div>

      {/* Two Opposing Infinite Marquee Rows with Edge Fade Masks */}
      <div className="relative marquee-wrapper space-y-5">
        {/* Left & Right Edge Fade Masks */}
        <div className="pointer-events-none absolute left-0 top-0 bottom-0 w-16 sm:w-32 z-10 bg-gradient-to-r from-[#FAFAFA] dark:from-[#0A0D12] to-transparent" />
        <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-16 sm:w-32 z-10 bg-gradient-to-l from-[#FAFAFA] dark:from-[#0A0D12] to-transparent" />

        {/* Row 1 -> Left */}
        <div className="animate-marquee-single py-1">
          {row1.map((item, idx) => (
            <ReviewCard key={`r1-${idx}`} item={item} />
          ))}
        </div>

        {/* Row 2 -> Right */}
        <div className="animate-marquee-right py-1">
          {row2.map((item, idx) => (
            <ReviewCard key={`r2-${idx}`} item={item} />
          ))}
        </div>
      </div>
    </section>
  );
};
