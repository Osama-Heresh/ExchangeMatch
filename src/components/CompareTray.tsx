import { ArrowRight, X } from 'lucide-react';
import { getExchangeById } from '../data/exchanges';
import { AppView } from '../types/exchange';

interface CompareTrayProps {
  selectedCompareIds: string[];
  maxCompareLimit: number;
  currentPage: AppView['page'];
  onNavigate: (view: AppView) => void;
  onRemoveCompare: (exchangeId: string) => void;
  onClearCompare: () => void;
}

export function CompareTray({
  selectedCompareIds,
  maxCompareLimit,
  currentPage,
  onNavigate,
  onRemoveCompare,
  onClearCompare,
}: CompareTrayProps) {
  if (selectedCompareIds.length === 0 || currentPage === 'compare') {
    return null;
  }

  const readyToCompare = selectedCompareIds.length >= 2;

  return (
    <div
      className="fixed bottom-0 inset-x-0 z-30 bg-navy-950/95 backdrop-blur-sm border-t border-navy-800 text-white"
      role="region"
      aria-label="Exchange comparison tray"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0 overflow-x-auto">
          <span className="text-xs font-semibold text-emerald-400 whitespace-nowrap shrink-0 tabular-nums">
            Compare ({selectedCompareIds.length}/{maxCompareLimit})
          </span>
          <div className="hidden sm:flex items-center gap-1.5 min-w-0">
            {selectedCompareIds.map((id) => {
              const ex = getExchangeById(id);
              if (!ex) return null;
              return (
                <span
                  key={id}
                  className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 bg-navy-800 border border-navy-700 rounded-md text-xs font-medium text-white whitespace-nowrap shrink-0"
                >
                  <span>{ex.name}</span>
                  <button
                    type="button"
                    onClick={() => onRemoveCompare(id)}
                    aria-label={`Remove ${ex.name}`}
                    className="p-0.5 text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onClearCompare}
            className="text-xs font-medium text-slate-300 hover:text-white whitespace-nowrap cursor-pointer"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'compare' })}
            disabled={!readyToCompare}
            className={`px-4 py-2 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
              readyToCompare
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                : 'bg-navy-800 text-slate-400 cursor-not-allowed'
            }`}
          >
            <span>{readyToCompare ? 'Compare Now' : 'Select 1 more'}</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
