import { VenueCategory } from '../types/exchange';

interface VenueMonogramProps {
  shortCode: string;
  category: VenueCategory;
  size?: 'sm' | 'md' | 'lg';
}

export function VenueMonogram({ shortCode, category, size = 'md' }: VenueMonogramProps) {
  const sizeClasses =
    size === 'sm'
      ? 'w-8 h-8 text-xs rounded-md'
      : size === 'lg'
        ? 'w-14 h-14 text-lg rounded-xl'
        : 'w-10 h-10 text-sm rounded-lg';

  const colorClasses =
    category === 'CEX'
      ? 'bg-navy-900 text-white border border-navy-800'
      : category === 'DEX'
        ? 'bg-emerald-700 text-white border border-emerald-600'
        : 'bg-slate-800 text-emerald-300 border border-slate-700';

  return (
    <div
      className={`inline-flex items-center justify-center font-display font-bold tracking-tight shrink-0 select-none ${sizeClasses} ${colorClasses}`}
      aria-hidden="true"
    >
      {shortCode}
    </div>
  );
}
