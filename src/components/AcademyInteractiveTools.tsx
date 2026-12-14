import { useState } from 'react';
import {
  Award,
  Check,
  CheckCircle2,
  ClipboardCheck,
  GitCompare,
  Layers,
  RotateCcw,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import {
  ACADEMY_QUIZ_QUESTIONS,
  CEX_DEX_MATRIX_ROWS,
  LISTING_READINESS_ITEMS,
  TOKEN_LAUNCH_STAGES,
} from '../data/academyContent';
import { useI18n } from '../engine/i18n/i18nContext';
import type { AcademyProgressState } from '../types/academy';

type InteractiveToolTab = 'matrix' | 'lifecycle' | 'checklist' | 'quiz';

interface AcademyInteractiveToolsProps {
  progress: AcademyProgressState;
  initialSubTab?: InteractiveToolTab;
  onToggleChecklistItem: (itemId: string) => void;
  onAnswerQuiz: (questionId: string, optionId: string, isCorrect: boolean) => void;
  onResetQuiz: () => void;
}

export function AcademyInteractiveTools({
  progress,
  initialSubTab = 'matrix',
  onToggleChecklistItem,
  onAnswerQuiz,
  onResetQuiz,
}: AcademyInteractiveToolsProps) {
  const { language, t, formatNumber } = useI18n();
  const isAr = language === 'ar';
  const [subTab, setSubTab] = useState<InteractiveToolTab>(initialSubTab);
  const [selectedStageId, setSelectedStageId] = useState<string>(TOKEN_LAUNCH_STAGES[0].id);

  const selectedStage =
    TOKEN_LAUNCH_STAGES.find((s) => s.id === selectedStageId) ?? TOKEN_LAUNCH_STAGES[0];

  const answeredCount = Object.keys(progress.quizAnswers).length;
  const correctCount = Object.values(progress.quizAnswers).filter((q) => q.isCorrect).length;
  const quizPercent =
    ACADEMY_QUIZ_QUESTIONS.length > 0
      ? Math.round((correctCount / ACADEMY_QUIZ_QUESTIONS.length) * 100)
      : 0;

  const badgeLabels: Record<string, { en: string; ar: string }> = {
    'crypto-foundations': { en: 'Crypto Foundations Explorer', ar: 'مستكشف أساسيات التشفير' },
    'beginner-journey-complete': { en: 'Beginner Track Completed', ar: 'إتمام مسار المبتدئ' },
    'founder-readiness-complete': { en: 'Founder Readiness Completed', ar: 'إتمام مسار جاهزية المؤسس' },
    'knowledge-assessment-distinction': { en: '75%+ Quiz Mastery', ar: 'إتقان الاختبار المعرفي (+75%)' },
    'listing-diligence-prepared': { en: 'Readiness Checklist Complete', ar: 'استيفاء قائمة الجاهزية' },
  };

  return (
    <div className="space-y-6">
      {/* Tool Selector Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-2 flex flex-wrap gap-1.5">
        {(
          [
            ['matrix', GitCompare, t('academy.toolCexDexTitle')],
            ['lifecycle', Layers, t('academy.toolLaunchJourneyTitle')],
            ['checklist', ClipboardCheck, t('academy.toolChecklistTitle')],
            ['quiz', Award, t('academy.toolQuizTitle')],
          ] as const
        ).map(([id, Icon, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSubTab(id)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              subTab === id
                ? 'bg-navy-900 text-white'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Icon className={`w-3.5 h-3.5 ${subTab === id ? 'text-emerald-400' : 'text-emerald-700'}`} aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* A. CEX vs DEX Neutral Matrix */}
      {subTab === 'matrix' && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div>
            <h2 className="font-display text-xl font-bold text-navy-900">
              {t('academy.toolCexDexTitle')}
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              {isAr
                ? 'مقارنة محايدة لخصائص المنصات المركزية واللامركزية دون تفضيل مطلق؛ يعتمد الاختيار الصحيح على أهداف المستخدم ومرحلة المشروع وبيئته القانونية.'
                : 'Objective trade-off comparison across centralized and decentralized venues. Neither category is universally superior across all user needs or project stages.'}
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-start text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wide">
                  <th className="py-3 pe-4">{isAr ? 'البُعد المقارن' : 'Dimension'}</th>
                  <th className="py-3 pe-4">{isAr ? 'المنصة المركزية (CEX)' : 'Centralized Exchange (CEX)'}</th>
                  <th className="py-3 pe-4">{isAr ? 'المنصة اللامركزية (DEX)' : 'Decentralized Exchange (DEX)'}</th>
                  <th className="py-3">{isAr ? 'ملاحظة الموازنة المحايدة' : 'Neutral Trade-Off'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {CEX_DEX_MATRIX_ROWS.map((row) => (
                  <tr key={row.dimensionId} className="align-top hover:bg-slate-50/70">
                    <td className="py-3.5 pe-4 font-semibold text-navy-900 whitespace-nowrap">
                      {isAr ? row.dimension.ar : row.dimension.en}
                    </td>
                    <td className="py-3.5 pe-4 text-slate-700 leading-relaxed">
                      {isAr ? row.cexDetail.ar : row.cexDetail.en}
                    </td>
                    <td className="py-3.5 pe-4 text-slate-700 leading-relaxed">
                      {isAr ? row.dexDetail.ar : row.dexDetail.en}
                    </td>
                    <td className="py-3.5 text-emerald-900 bg-emerald-50/40 px-3 rounded">
                      {isAr ? row.neutralTradeoffNote.ar : row.neutralTradeoffNote.en}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* B. Interactive Token Launch Journey */}
      {subTab === 'lifecycle' && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div>
            <h2 className="font-display text-xl font-bold text-navy-900">
              {t('academy.toolLaunchJourneyTitle')}
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              {isAr
                ? 'اضغط على أي مرحلة لفهم الاعتماديات المتسلسلة، والتمييز بين الخطوات الإلزامية والاختيارية، وما لا يتحقق تلقائياً عند كل خطوة.'
                : 'Select any stage to inspect sequential dependencies, mandatory vs. optional status, and what each milestone does NOT automatically grant.'}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 space-y-1.5">
              {TOKEN_LAUNCH_STAGES.map((stage) => {
                const active = stage.id === selectedStage.id;
                return (
                  <button
                    key={stage.id}
                    type="button"
                    onClick={() => setSelectedStageId(stage.id)}
                    className={`w-full text-start px-3.5 py-2.5 rounded-lg border text-xs transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                      active
                        ? 'bg-navy-900 text-white border-navy-900 font-semibold'
                        : 'bg-slate-50 text-navy-900 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <span>{isAr ? stage.title.ar : stage.title.en}</span>
                    <span
                      className={`text-[10px] font-semibold uppercase tracking-wide shrink-0 ${
                        active ? 'text-emerald-300' : 'text-slate-500'
                      }`}
                    >
                      {stage.requirementType === 'mandatory'
                        ? isAr ? 'أساسي' : 'Mandatory'
                        : stage.requirementType === 'conditional'
                          ? isAr ? 'شرطي (CEX)' : 'Conditional'
                          : isAr ? 'لاحق / اختياري' : 'Optional'}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-7 bg-slate-50 border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                <h3 className="font-display text-lg font-bold text-navy-900">
                  {isAr ? selectedStage.title.ar : selectedStage.title.en}
                </h3>
                <span className="text-xs font-mono font-semibold text-emerald-700 tabular-nums">
                  <bdi>{selectedStage.stageNumber} / {TOKEN_LAUNCH_STAGES.length}</bdi>
                </span>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-navy-900 uppercase tracking-wide">
                  {isAr ? 'ماذا يحدث في هذه المرحلة؟' : 'What Happens Here'}
                </p>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {isAr ? selectedStage.whatHappens.ar : selectedStage.whatHappens.en}
                </p>
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 space-y-1.5">
                <p className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
                  <span>
                    {isAr ? 'توضيح حاسم: ما لا يتحقق تلقائياً' : 'Critical Distinction: What Does NOT Happen Automatically'}
                  </span>
                </p>
                <p className="text-xs text-amber-900 leading-relaxed">
                  {isAr
                    ? selectedStage.whatDoesNotHappenAutomatically.ar
                    : selectedStage.whatDoesNotHappenAutomatically.en}
                </p>
              </div>

              <div className="text-xs text-slate-600">
                <strong className="text-navy-900">
                  {isAr ? 'يعتمد على: ' : 'Depends on: '}
                </strong>
                {selectedStage.dependsOnStageIds.length === 0
                  ? isAr ? 'نقطة البداية الأولى' : 'Initial starting milestone'
                  : selectedStage.dependsOnStageIds
                      .map((depId) => {
                        const found = TOKEN_LAUNCH_STAGES.find((s) => s.id === depId);
                        return found ? (isAr ? found.title.ar : found.title.en) : depId;
                      })
                      .join(' · ')}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* C. Interactive Listing Readiness Checklist */}
      {subTab === 'checklist' && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold text-navy-900">
                {t('academy.toolChecklistTitle')}
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                {isAr
                  ? 'تُحفظ اختياراتك محلياً في المتصفح لمساعدة فريق مشروعك على مراجعة الجاهزية القانونية والأمنية والتقنية.'
                  : 'Checklist state saves locally in your browser to help project teams audit technical, security, legal, and liquidity readiness.'}
              </p>
            </div>
            <div className="text-end tabular-nums">
              <p className="font-display text-2xl font-bold text-emerald-700">
                {formatNumber(progress.checklistCompletedIds.length)} / {formatNumber(LISTING_READINESS_ITEMS.length)}
              </p>
              <p className="text-[11px] text-slate-500">
                {isAr ? 'بنود مكتملة' : 'Items Checked'}
              </p>
            </div>
          </div>

          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
            {LISTING_READINESS_ITEMS.map((item) => {
              const checked = progress.checklistCompletedIds.includes(item.id);
              return (
                <label
                  key={item.id}
                  className={`flex items-start gap-3.5 p-4 cursor-pointer transition-colors ${
                    checked ? 'bg-emerald-50/40' : 'bg-white hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleChecklistItem(item.id)}
                    className="mt-1 w-4 h-4 accent-emerald-600 rounded cursor-pointer shrink-0"
                  />
                  <div className="space-y-1 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-navy-900">
                        {isAr ? item.title.ar : item.title.en}
                      </span>
                      <span className="text-[11px] font-mono uppercase text-slate-500">
                        {item.category}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700">
                      {isAr ? item.description.ar : item.description.en}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      <strong className="text-navy-900">
                        {isAr ? 'لماذا تطلبه المنصات: ' : 'Why exchanges ask: '}
                      </strong>
                      {isAr ? item.whyExchangesAsk.ar : item.whyExchangesAsk.en}
                      {' · '}
                      <strong className="text-navy-900">
                        {isAr ? 'الإثبات المقترح: ' : 'Evidence: '}
                      </strong>
                      {isAr ? item.recommendedEvidence.ar : item.recommendedEvidence.en}
                    </p>
                  </div>
                </label>
              );
            })}
          </div>
        </section>
      )}

      {/* D. Knowledge Quiz & Educational Badges */}
      {subTab === 'quiz' && (
        <section className="space-y-6">
          {/* Badges Summary */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-navy-900">
                  {t('academy.earnedBadgesTitle')}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">{t('academy.badgeNote')}</p>
              </div>
              <div className="text-end tabular-nums">
                <p className="text-sm font-bold text-navy-900">
                  {t('academy.quizScoreSummary', {
                    correct: correctCount,
                    total: ACADEMY_QUIZ_QUESTIONS.length,
                    percent: quizPercent,
                  })}
                </p>
                {answeredCount > 0 && (
                  <button
                    type="button"
                    onClick={onResetQuiz}
                    className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-navy-900 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" aria-hidden="true" />
                    <span>{t('academy.resetQuizBtn')}</span>
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {Object.entries(badgeLabels).map(([id, label]) => {
                const earned = progress.earnedBadges.includes(id);
                return (
                  <div
                    key={id}
                    className={`p-3 rounded-lg border text-xs space-y-1 ${
                      earned
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                        : 'bg-slate-50 border-slate-200 text-slate-500'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-semibold">
                      <Award
                        className={`w-4 h-4 shrink-0 ${earned ? 'text-emerald-700' : 'text-slate-400'}`}
                        aria-hidden="true"
                      />
                      <span>{isAr ? label.ar : label.en}</span>
                    </div>
                    <p className="text-[11px]">
                      {earned
                        ? isAr ? 'مكتسب (إنجاز تعليمي)' : 'Earned (Educational)'
                        : isAr ? 'قيد الإنجاز' : 'In Progress'}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Interactive Multiple-Choice Questions */}
          <div className="space-y-4">
            {ACADEMY_QUIZ_QUESTIONS.map((q, idx) => {
              const saved = progress.quizAnswers[q.id];
              return (
                <article
                  key={q.id}
                  className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-display text-base font-bold text-navy-900">
                      <span className="font-mono text-emerald-700 me-2 tabular-nums">
                        {idx + 1}.
                      </span>
                      {isAr ? q.question.ar : q.question.en}
                    </h3>
                    {saved && (
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 ${
                          saved.isCorrect ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {saved.isCorrect ? (
                          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <XCircle className="w-4 h-4" aria-hidden="true" />
                        )}
                        <span>
                          {saved.isCorrect
                            ? isAr ? 'إجابة صحيحة' : 'Correct'
                            : isAr ? 'إجابة غير دقيقة' : 'Needs Review'}
                        </span>
                      </span>
                    )}
                  </div>

                  <div className="space-y-2">
                    {q.options.map((opt) => {
                      const isPicked = saved?.selectedOptionId === opt.id;
                      const isRightOption = opt.id === q.correctOptionId;
                      let optionStyle =
                        'border-slate-200 bg-white hover:bg-slate-50 text-slate-800';
                      if (saved) {
                        if (isRightOption) {
                          optionStyle = 'border-emerald-400 bg-emerald-50 text-emerald-950';
                        } else if (isPicked && !isRightOption) {
                          optionStyle = 'border-rose-300 bg-rose-50 text-rose-950';
                        }
                      }

                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onAnswerQuiz(q.id, opt.id, isRightOption)}
                          className={`w-full text-start p-3.5 rounded-lg border text-xs transition-colors space-y-1.5 cursor-pointer ${optionStyle}`}
                        >
                          <div className="flex items-center justify-between gap-2 font-semibold">
                            <span>{isAr ? opt.text.ar : opt.text.en}</span>
                            {isPicked && <Check className="w-4 h-4 shrink-0" aria-hidden="true" />}
                          </div>
                          {saved && (isPicked || isRightOption) && (
                            <p className="text-[11px] leading-relaxed opacity-90">
                              {isAr ? opt.explanation.ar : opt.explanation.en}
                            </p>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
