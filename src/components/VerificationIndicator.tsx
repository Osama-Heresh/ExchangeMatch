import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileSearch,
  HelpCircle,
  Info,
  MinusCircle,
  X,
} from 'lucide-react';
import {
  ExchangeFieldVerification,
  FieldFreshnessEvaluation,
  VerificationStatus,
} from '../types/verification';

interface VerificationIndicatorProps {
  label?: string;
  field: ExchangeFieldVerification;
  freshness: FieldFreshnessEvaluation;
  compact?: boolean;
}

export function getStatusVisualConfig(status: VerificationStatus): {
  textColor: string;
  borderColor: string;
  bgColor: string;
  icon: typeof CheckCircle2;
} {
  switch (status) {
    case 'Verified Official':
      return {
        textColor: 'text-emerald-800',
        borderColor: 'border-emerald-300',
        bgColor: 'bg-emerald-50',
        icon: CheckCircle2,
      };
    case 'Verified Independent':
      return {
        textColor: 'text-emerald-700',
        borderColor: 'border-emerald-200',
        bgColor: 'bg-emerald-50/70',
        icon: CheckCircle2,
      };
    case 'Publicly Reported':
      return {
        textColor: 'text-navy-900',
        borderColor: 'border-slate-300',
        bgColor: 'bg-slate-50',
        icon: Info,
      };
    case 'Under Review':
    case 'User Submitted':
      return {
        textColor: 'text-amber-800',
        borderColor: 'border-amber-300',
        bgColor: 'bg-amber-50',
        icon: FileSearch,
      };
    case 'Outdated':
    case 'Conflicting Information':
      return {
        textColor: 'text-rose-800',
        borderColor: 'border-rose-300',
        bgColor: 'bg-rose-50',
        icon: AlertTriangle,
      };
    case 'Not Applicable':
      return {
        textColor: 'text-slate-600',
        borderColor: 'border-slate-200',
        bgColor: 'bg-slate-50',
        icon: MinusCircle,
      };
    case 'Not Publicly Disclosed':
    case 'Not Verified':
    default:
      return {
        textColor: 'text-slate-700',
        borderColor: 'border-slate-300',
        bgColor: 'bg-slate-100',
        icon: HelpCircle,
      };
  }
}

export function VerificationIndicator({
  label,
  field,
  freshness,
  compact = false,
}: VerificationIndicatorProps) {
  const [open, setOpen] = useState(false);
  const status = freshness.effectiveStatus;
  const visual = getStatusVisualConfig(status);
  const Icon = visual.icon;

  return (
    <>
      <span className="inline-flex items-center gap-1.5 flex-wrap">
        {label && <span className="text-slate-500 text-xs">{label}:</span>}
        <button
          type="button"
          onClick={() => setOpen(true)}
          title="Inspect source, verification date, and provenance notes"
          className={`inline-flex items-center gap-1 border rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${visual.bgColor} ${visual.borderColor} ${visual.textColor} hover:border-navy-900 ${
            compact ? 'px-1.5 py-0.5 text-[11px] font-medium' : 'px-2 py-0.5 text-xs font-semibold'
          }`}
        >
          <Icon className={compact ? 'w-3 h-3 shrink-0' : 'w-3.5 h-3.5 shrink-0'} aria-hidden="true" />
          <span>{status}</span>
          {freshness.isOverdue && (
            <span className="font-mono text-[10px] text-rose-700">
              ({freshness.daysOverdue}d overdue)
            </span>
          )}
        </button>
      </span>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Provenance details for ${field.attributeLabel}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-4 shadow-xl text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-slate-200">
              <div>
                <p className="text-xs font-semibold text-emerald-700">
                  Field Provenance &amp; Verification Record
                </p>
                <h3 className="font-display text-lg font-bold text-navy-900 mt-0.5">
                  {field.attributeLabel}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close provenance dialog"
                className="p-1.5 text-slate-400 hover:text-navy-900 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <dl className="space-y-3 text-xs">
              <div>
                <dt className="text-slate-500">Recorded Value</dt>
                <dd className="text-sm font-medium text-navy-900 mt-0.5 break-words">
                  {field.currentValue}
                </dd>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                <div>
                  <dt className="text-slate-500">Verification Status</dt>
                  <dd className={`font-semibold mt-0.5 ${visual.textColor}`}>{status}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Confidence Level</dt>
                  <dd className="font-semibold text-navy-900 mt-0.5">{field.confidenceLevel}</dd>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                <div>
                  <dt className="text-slate-500">Source Name</dt>
                  <dd className="font-medium text-navy-900 mt-0.5">{field.sourceName}</dd>
                  <dd className="text-[11px] text-slate-500">{field.sourceType}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Source Reference</dt>
                  <dd className="mt-0.5">
                    {field.sourceUrl ? (
                      <a
                        href={field.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-emerald-700 hover:text-emerald-800 font-semibold break-all"
                      >
                        <span>Open source URL</span>
                        <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                      </a>
                    ) : (
                      <span className="font-mono text-slate-500">No external URL linked</span>
                    )}
                  </dd>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 tabular-nums">
                <div>
                  <dt className="text-slate-500">Date Last Verified</dt>
                  <dd className="font-mono text-navy-900 mt-0.5">
                    {field.dateLastVerified ?? 'Not yet verified'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Next Scheduled Review</dt>
                  <dd className="font-mono text-navy-900 mt-0.5 inline-flex items-center gap-1">
                    {freshness.nextReviewDate ? (
                      <>
                        <Clock className="w-3 h-3 text-slate-400" aria-hidden="true" />
                        <span>{freshness.nextReviewDate}</span>
                      </>
                    ) : (
                      <span>Pending initial verification</span>
                    )}
                  </dd>
                </div>
              </div>

              {freshness.isOverdue && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-900">
                  <strong>Freshness Notice:</strong> This record is {freshness.daysOverdue} day(s)
                  past its scheduled review interval and must not be treated as currently verified.
                </div>
              )}

              {field.conflictingClaimNote && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-900">
                  <strong>Conflicting Source Note:</strong> {field.conflictingClaimNote}
                </div>
              )}

              <div className="pt-2 border-t border-slate-100">
                <dt className="text-slate-500">Verification Notes &amp; Reviewer</dt>
                <dd className="text-slate-700 leading-relaxed mt-1">{field.verificationNotes}</dd>
                <dd className="text-[11px] font-mono text-slate-500 mt-1">
                  Collected: {field.dateCollected} · Reviewer: {field.reviewer ?? 'Unassigned'}
                </dd>
              </div>
            </dl>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-lg cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
