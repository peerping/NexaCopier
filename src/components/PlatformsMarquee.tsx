import React from 'react';
import { ArrowRight } from 'lucide-react';
import { SUPPORTED_PLATFORMS } from '../data/platforms';

interface PlatformsMarqueeProps {
  onOpenDisclaimer: () => void;
  onNavigatePath?: (path: string) => void;
}

export const PlatformsMarquee: React.FC<PlatformsMarqueeProps> = ({
  onOpenDisclaimer,
  onNavigatePath,
}) => {
  // Duplicate array for seamless infinite single-row loop
  const items = [...SUPPORTED_PLATFORMS, ...SUPPORTED_PLATFORMS];

  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (onNavigatePath) {
      e.preventDefault();
      onNavigatePath(path);
    }
  };

  return (
    <section
      id="platforms"
      className="relative py-16 sm:py-20 bg-[#F8F9FA] dark:bg-[#0A0D12] border-t border-slate-200/70 dark:border-white/10 overflow-hidden transition-colors"
    >
      {/* Centered Heading & Disclaimer */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center mb-10 sm:mb-12">
        <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Supported{' '}
          <span className="font-serif-accent text-emerald-600 dark:text-emerald-400 font-normal text-4xl sm:text-[54px]">
            Trading Platforms
          </span>
        </h2>
        <p className="mt-4 text-sm sm:text-lg text-slate-600 dark:text-slate-400 max-w-3xl mx-auto font-light leading-relaxed">
          NexaCopier can copy trades with the listed trading platforms but does not directly
          provide them (
          <a
            href="/trademarks-disclaimer"
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
              e.preventDefault();
              onOpenDisclaimer();
            }}
            className="text-emerald-600 dark:text-emerald-400 underline underline-offset-4 hover:text-emerald-500 font-medium"
          >
            read trademarks disclaimers
          </a>
          ).
        </p>
      </div>

      {/* Crawlable Single-Row Platform Logo Marquee (clicks open each platform's dedicated SEO/GEO page) */}
      <div className="relative bg-[#F8F9FA] dark:bg-[#F8F9FA] py-8 sm:py-10 border-y border-slate-200/80 dark:border-white/10 marquee-wrapper">
        <div className="pointer-events-none absolute left-0 top-0 bottom-0 w-16 sm:w-32 z-10 bg-gradient-to-r from-[#F8F9FA] to-transparent" />
        <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-16 sm:w-32 z-10 bg-gradient-to-l from-[#F8F9FA] to-transparent" />

        <div className="animate-marquee-single items-center">
          {items.map((platform, index) => (
            <a
              key={`${platform.id}-${index}`}
              href={`/supported-platforms/${platform.slug}`}
              onClick={(e) => handleLink(e, `/supported-platforms/${platform.slug}`)}
              title={platform.copierTitle}
              aria-label={platform.copierTitle}
              className="cursor-pointer flex-shrink-0 mx-8 sm:mx-12 inline-flex items-center justify-center transition-opacity duration-200 hover:opacity-75 focus:outline-none"
            >
              <img
                src={platform.logoUrl}
                alt={platform.copierTitle}
                width={150}
                height={44}
                loading="lazy"
                decoding="async"
                className="h-[36px] sm:h-[44px] w-auto max-w-[200px] object-contain rounded select-none"
                draggable={false}
              />
            </a>
          ))}
        </div>
      </div>

      {/* Direct Hub Link for Users & Search Crawlers */}
      <div className="mt-8 text-center px-4">
        <a
          href="/supported-platforms"
          onClick={(e) => handleLink(e, '/supported-platforms')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/18 border border-emerald-500/30 transition"
        >
          <span>View All 11 Supported Platforms &amp; 2,500+ Brokers</span>
          <ArrowRight className="w-4 h-4" />
        </a>
      </div>
    </section>
  );
};
