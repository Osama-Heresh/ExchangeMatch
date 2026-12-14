interface BrandLogoProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
}

export function BrandLogo({ variant = 'dark', size = 'md' }: BrandLogoProps) {
  const isLightText = variant === 'light';
  const iconDimensions = size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-10 h-10' : 'w-8 h-8';
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-xl' : 'text-lg';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${iconDimensions} shrink-0`}
        aria-hidden="true"
      >
        <rect
          x="1.5"
          y="1.5"
          width="33"
          height="33"
          rx="7"
          fill={isLightText ? '#122D52' : '#0B1F3A'}
          stroke={isLightText ? '#285591' : '#0B1F3A'}
          strokeWidth="1.5"
        />
        {/* Upper directional exchange vector (Emerald) */}
        <path
          d="M9.5 14H24.5L20.5 10"
          stroke="#10B981"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Lower opposing exchange vector (Crisp White) */}
        <path
          d="M26.5 22H11.5L15.5 26"
          stroke="#FFFFFF"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Precision alignment node */}
        <rect x="16.5" y="16.5" width="3" height="3" rx="0.75" fill="#10B981" />
      </svg>
      <span
        className={`font-display font-bold tracking-tight ${textSize} ${
          isLightText ? 'text-white' : 'text-navy-900'
        }`}
      >
        Exchange<span className={isLightText ? 'text-emerald-400' : 'text-emerald-600'}>Match</span>
        <sup className={`text-[0.6em] font-semibold ml-0.5 ${isLightText ? 'text-slate-300' : 'text-slate-500'}`}>
          ™
        </sup>
      </span>
    </span>
  );
}
