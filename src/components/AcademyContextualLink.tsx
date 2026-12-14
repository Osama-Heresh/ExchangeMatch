import { useState } from 'react';
import { BookOpen, HelpCircle, X } from 'lucide-react';
import { ACADEMY_CONTEXTUAL_CONCEPTS } from '../data/academyContent';
import { useI18n } from '../engine/i18n/i18nContext';
import type { AcademyContextualConceptId } from '../types/academy';
import type { AppView } from '../types/exchange';

interface AcademyContextualLinkProps {
  conceptId: AcademyContextualConceptId;
  onNavigate: (view: AppView) => void;
  variant?: 'inline' | 'subtle';
}

export function AcademyContextualLink({
  conceptId,
  onNavigate,
  variant = 'inline',
}: AcademyContextualLinkProps) {
  const { language, t } = useI18n();
  const [open, setOpen] = useState(false);

  const concept = ACADEMY_CONTEXTUAL_CONCEPTS[conceptId];
  if (!concept) return null;

  const label = language === 'ar' ? concept.triggerLabel.ar : concept.triggerLabel.en;
  const title = language === 'ar' ? concept.title.ar : concept.title.en;
  const explanation =
    language === 'ar' ? concept.conciseExplanation.ar : concept.conciseExplanation.en;
  const caution = language === 'ar' ? concept.importantCaution.ar : concept.importantCaution.en;

  return (
    <span className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={
          variant === 'subtle'
            ? 'inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 underline decoration-emerald-600/40 underline-offset-2 cursor-pointer'
            : 'inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-navy-900 bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 border border-slate-200 rounded-md transition-colors cursor-pointer'
        }
        aria-expanded={open}
      >
        <HelpCircle className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/40 p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-5 shadow-lg space-y-3 text-start"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wide">
                  {t('academy.brandShort')}
                </p>
                <h3 className="font-display text-base font-bold text-navy-900 mt-0.5">{title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1 text-slate-400 hover:text-navy-900 rounded cursor-pointer"
                aria-label={t('common.close')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-700 leading-relaxed">{explanation}</p>

            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-slate-700 leading-relaxed">
              <strong className="text-navy-900">
                {language === 'ar' ? 'نقطة انتباه: ' : 'Key Caution: '}
              </strong>
              {caution}
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onNavigate({
                    page: 'academy',
                    pathId: concept.targetPathId,
                    lessonId: concept.targetLessonId,
                  });
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-lg cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                <span>{t('academy.openFullLesson')}</span>
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-navy-900 cursor-pointer"
              >
                {t('common.close')}
              </button>
            </div>
          </div>
        </div>
      )}
    </span>
  );
}
