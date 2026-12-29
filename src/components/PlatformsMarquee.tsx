import React from 'react';
import { SUPPORTED_PLATFORMS } from '../data/platforms';

interface PlatformsMarqueeProps {
  onOpenDisclaimer: () => void;
  onSelectPlatform?: (platformName: string) => void;
}

export const PlatformsMarquee: React.FC<PlatformsMarqueeProps> = ({
  onOpenDisclaimer,
  onSelectPlatform,
}) => {
  // Duplicate array for seamless infinite single-row loop
  const items = [...SUPPORTED_PLATFORMS, ...SUPPORTED_PLATFORMS];

  return (
    <section
      id="platforms"
      className="relative py-16 sm:py-20 bg-[#F8F9FA] dark:bg-[#0A0D12] border-t border-slate-200/70 dark:border-white/10 overflow-hidden transition-colors"
    >
      {/* Centered Heading & Disclaimer (matching trade-copier.com + NexaCopier accent) */}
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

      {/* Pure Logo-Only Single-Row Marquee (exact trade-copier.com logo aesthetic) */}
      <div className="relative bg-[#F8F9FA] dark:bg-[#F8F9FA] py-8 sm:py-10 border-y border-slate-200/80 dark:border-white/10 marquee-wrapper">
        {/* Left & Right Smooth Fade Masks */}
        <div className="pointer-events-none absolute left-0 top-0 bottom-0 w-16 sm:w-32 z-10 bg-gradient-to-r from-[#F8F9FA] to-transparent" />
        <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-16 sm:w-32 z-10 bg-gradient-to-l from-[#F8F9FA] to-transparent" />

        <div className="animate-marquee-single items-center">
          {items.map((platform, index) => (
            <button
              key={`${platform.id}-${index}`}
              type="button"
              onClick={() => onSelectPlatform?.(platform.name)}
              title={platform.copierTitle}
              aria-label={platform.copierTitle}
              className="cursor-pointer flex-shrink-0 mx-8 sm:mx-12 inline-flex items-center justify-center transition-opacity duration-200 hover:opacity-70 focus:outline-none"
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
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};
