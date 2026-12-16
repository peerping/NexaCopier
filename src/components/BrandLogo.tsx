import React from 'react';

interface BrandLogoProps {
  forceLightText?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  forceLightText = false,
  size = 'md',
}) => {
  const iconSize = size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-11 h-11' : 'w-9 h-9';
  const textSize = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-[21px]';

  return (
    <span className="inline-flex items-center gap-2.5 group select-none">
      <span className={`relative ${iconSize} flex items-center justify-center`}>
        {/* Subtle emerald luxury glow */}
        <span className="absolute inset-0 rounded-xl bg-emerald-500/25 blur-md opacity-70 group-hover:opacity-100 transition-opacity duration-300" />
        <svg
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="relative w-full h-full drop-shadow-[0_2px_10px_rgba(16,185,129,0.45)]"
        >
          <defs>
            <linearGradient id="nexaHexOuter" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#6EE7B7" />
              <stop offset="45%" stopColor="#10B981" />
              <stop offset="100%" stopColor="#0D9488" />
            </linearGradient>
            <linearGradient id="nexaHexInner" x1="8" y1="6" x2="40" y2="42" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#132522" />
              <stop offset="100%" stopColor="#071012" />
            </linearGradient>
            <linearGradient id="nexaGoldAccent" x1="16" y1="14" x2="34" y2="34" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="55%" stopColor="#D1FAE5" />
              <stop offset="100%" stopColor="#34D399" />
            </linearGradient>
          </defs>
          {/* Outer Luxury Hexagon */}
          <path
            d="M24 3L41.5 13V35L24 45L6.5 35V13L24 3Z"
            fill="url(#nexaHexInner)"
            stroke="url(#nexaHexOuter)"
            strokeWidth="2.4"
          />
          {/* Inner precision facet */}
          <path
            d="M24 7.5L37.5 15.2V32.8L24 40.5L10.5 32.8V15.2L24 7.5Z"
            stroke="#10B981"
            strokeOpacity="0.28"
            strokeWidth="1"
          />
          {/* Stylized Dual-Link N Monogram */}
          <path
            d="M16.5 31.5V16.5L31.5 31.5V16.5"
            stroke="url(#nexaGoldAccent)"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Instant Sync Pulse Node */}
          <circle cx="31.5" cy="16.5" r="2.7" fill="#34D399" />
          <circle cx="16.5" cy="31.5" r="2.2" fill="#6EE7B7" />
        </svg>
      </span>

      <span className={`font-brand font-bold tracking-tight leading-none ${textSize}`}>
        <span
          className={
            forceLightText
              ? 'text-white'
              : 'text-slate-900 dark:text-white transition-colors'
          }
        >
          Nexa
        </span>
        <span className="bg-gradient-to-r from-[#34D399] via-[#10B981] to-[#2CAA81] bg-clip-text text-transparent">
          Copier
        </span>
      </span>
    </span>
  );
};
