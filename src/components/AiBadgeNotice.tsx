import { AlertTriangle, CheckCircle2, Info, ShieldCheck } from 'lucide-react';
import type { AiResponseMeta } from '../types/ai';

interface AiBadgeNoticeProps {
  meta?: AiResponseMeta | null;
  label?: string;
  compact?: boolean;
}

export function AiBadgeNotice({
  meta,
  label = 'AI-Generated Analysis · Grounded in ExchangeMatch Records',
  compact = false,
}: AiBadgeNoticeProps) {
  const warnings = meta?.validation.warnings ?? [];
  const hasWarnings = warnings.length > 0 || meta?.validation.injectionSignalsDetected;

  return (
    <div
      className={`rounded-lg border ${
        hasWarnings
          ? 'bg-amber-50 border-amber-300 text-amber-950'
          : 'bg-slate-50 border-slate-200 text-slate-700'
      } ${compact ? 'px-3 py-2 text-xs' : 'p-3.5 text-xs'}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-semibold text-navy-900">
          {hasWarnings ? (
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
          ) : (
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
          )}
          <span>{label}</span>
        </div>

        {meta && (
          <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-slate-600 tabular-nums">
            <span>Model: {meta.model}</span>
            {meta.cached && <span className="text-emerald-700 font-semibold">Cached</span>}
            {typeof meta.totalTokens === 'number' && (
              <span>{meta.totalTokens.toLocaleString()} tokens</span>
            )}
            <span className="inline-flex items-center gap-1">
              {meta.validation.groundingPassed ? (
                <>
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" aria-hidden="true" />
                  <span className="text-emerald-700">Validation passed</span>
                </>
              ) : (
                <>
                  <Info className="w-3 h-3 text-amber-700" aria-hidden="true" />
                  <span className="text-amber-800">Filtered / guarded</span>
                </>
              )}
            </span>
          </div>
        )}
      </div>

      {warnings.length > 0 && (
        <ul className="mt-2 pt-2 border-t border-amber-200 space-y-1 text-[11px] text-amber-900">
          {warnings.map((w, idx) => (
            <li key={`${w}-${idx}`}>• {w}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
