import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileSearch,
  HelpCircle,
  Loader2,
  Send,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { EXCHANGES, getCategoryLabel, getExchangeById } from '../data/exchanges';
import { buildAssistantContextBundle } from '../engine/aiContextBuilder';
import { aiClient, AiServiceError } from '../services/ai/aiClient';
import type { AiAssistantAnswer, AiUsageSnapshot } from '../types/ai';
import type { ProjectAssessment } from '../types/assessment';
import type { AppView } from '../types/exchange';
import type { PersistedVerificationDataset } from '../types/verification';
import { useI18n } from '../engine/i18n/i18nContext';
import { AiBadgeNotice } from './AiBadgeNotice';

interface IntelligenceAssistantProps {
  assessment: ProjectAssessment | null;
  hasCompletedAssessment: boolean;
  verificationDataset: PersistedVerificationDataset;
  initialExchangeId?: string;
  onNavigate: (view: AppView) => void;
}

interface AssistantHistoryItem {
  id: string;
  question: string;
  focusedExchangeName: string;
  answer: AiAssistantAnswer;
}

const PRESET_QUESTIONS = [
  'Which exchanges support my blockchain?',
  'Which exchanges appear suitable for my token?',
  'Which venues have the lowest known listing costs?',
  'Which exchanges have the shortest estimated listing timelines?',
  'Which exchanges have undisclosed listing fees?',
  'What documentation will I need?',
  'Why did ExchangeMatch recommend this exchange?',
  'What are the biggest obstacles to listing my project?',
  'What should I prepare before submitting an application?',
];

export function IntelligenceAssistant({
  assessment,
  hasCompletedAssessment,
  verificationDataset,
  initialExchangeId,
  onNavigate,
}: IntelligenceAssistantProps) {
  const { t, isRTL } = useI18n();
  const [selectedExchangeId, setSelectedExchangeId] = useState<string>(
    initialExchangeId && getExchangeById(initialExchangeId) ? initialExchangeId : 'ALL'
  );
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [history, setHistory] = useState<AssistantHistoryItem[]>([]);
  const [usage, setUsage] = useState<AiUsageSnapshot | null>(null);

  useEffect(() => {
    aiClient
      .getUsageSnapshot()
      .then(setUsage)
      .catch(() => {
        // Silent; usage bar handles absent state cleanly
      });
  }, [history.length]);

  const focusedExchange = useMemo(
    () => (selectedExchangeId === 'ALL' ? null : getExchangeById(selectedExchangeId) ?? null),
    [selectedExchangeId]
  );

  const handleAsk = async (promptQuestion?: string) => {
    const query = (promptQuestion ?? question).trim();
    if (!query || loading) return;

    setErrorMsg(null);
    setLoading(true);
    try {
      const contextBundle = buildAssistantContextBundle({
        dataset: verificationDataset,
        assessment,
        hasCompletedAssessment,
        selectedExchangeId: focusedExchange?.id ?? null,
      });

      const answer = await aiClient.askAssistant({
        question: query,
        contextBundle,
        selectedExchangeName: focusedExchange?.name,
        hasProjectAssessment: hasCompletedAssessment,
      });

      setHistory((prev) => [
        {
          id: `qa_${Date.now()}`,
          question: query,
          focusedExchangeName: focusedExchange?.name ?? 'All 21 Venues',
          answer,
        },
        ...prev,
      ]);
      if (!promptQuestion) setQuestion('');
    } catch (err) {
      const msg =
        err instanceof AiServiceError
          ? err.message
          : 'Unable to complete research query. Please check server connectivity.';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-surface-canvas min-h-[calc(100vh-8rem)] pb-20">
      {/* Banner */}
      <div className="bg-navy-900 text-white border-b border-navy-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-semibold text-emerald-400">
              {t('ai.assistantTag')}
            </p>
            {usage && (
              <div className="text-[11px] font-mono text-slate-300 tabular-nums">
                <bdi>{usage.activeModel}</bdi> · {usage.configured ? 'API Ready' : 'Key Not Configured'} · {usage.totalRequests}
              </div>
            )}
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                {t('ai.assistantTitle')}
              </h1>
              <p className="text-sm text-slate-300 mt-1.5 max-w-3xl">
                {t('ai.assistantSubtitle')}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate({ page: 'preparation-advisor' })}
                className="px-4 py-2 text-xs font-semibold text-white bg-navy-800 hover:bg-navy-700 border border-navy-700 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <span>{t('ai.openPrepAdvisorBtn')}</span>
                {isRTL ? (
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'find-exchange' })}
                className="px-4 py-2 text-xs font-semibold text-navy-900 bg-white hover:bg-slate-100 rounded-lg whitespace-nowrap cursor-pointer"
              >
                {hasCompletedAssessment
                  ? t('ai.viewMatchResultsBtn')
                  : t('ai.runAssessmentBtn')}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Workspace */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Context & Prompt Panel */}
        <div className="lg:col-span-4 space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h2 className="font-display text-sm font-bold text-navy-900 uppercase tracking-wider">
              {t('ai.researchContextScope')}
            </h2>

            {/* Project Assessment Status */}
            <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-navy-900">
                  {t('ai.projectAssessmentLabel')}
                </span>
                <span
                  className={`text-[11px] font-semibold ${
                    hasCompletedAssessment ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {hasCompletedAssessment ? t('ai.activeLabel') : t('ai.notLoadedLabel')}
                </span>
              </div>
              {hasCompletedAssessment && assessment ? (
                <p className="text-xs text-slate-600 leading-relaxed">
                  <strong><bdi>{assessment.projectName}</bdi></strong> ({assessment.assetCategory || 'Asset'}) ·{' '}
                  <bdi>{assessment.blockchains.join(', ')}</bdi>
                </p>
              ) : (
                <p className="text-xs text-slate-600 leading-relaxed">
                  {t('intelligence.noAssessmentFound')}
                </p>
              )}
            </div>

            {/* Venue Focus Selector */}
            <div className="space-y-1.5">
              <label
                htmlFor="assistant-venue-select"
                className="block text-xs font-semibold text-navy-900"
              >
                {t('ai.focusExchangeLabel')}
              </label>
              <select
                id="assistant-venue-select"
                value={selectedExchangeId}
                onChange={(e) => setSelectedExchangeId(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-navy-900 focus:outline-none focus:border-emerald-600"
              >
                <option value="ALL">{t('ai.catalogWideOption')}</option>
                {EXCHANGES.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.name} ({getCategoryLabel(ex.category)})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Preset Research Prompts */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h2 className="font-display text-sm font-bold text-navy-900">
              {t('ai.suggestedQuestions')}
            </h2>
            <div className="space-y-2">
              {PRESET_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setQuestion(q);
                    void handleAsk(q);
                  }}
                  className="w-full text-start px-3 py-2 text-xs font-medium text-navy-900 bg-slate-50 hover:bg-emerald-50 hover:text-emerald-900 border border-slate-200 hover:border-emerald-300 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Query Input & Structured Answers */}
        <div className="lg:col-span-8 space-y-6">
          {/* Query Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleAsk();
            }}
            className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
          >
            <label
              htmlFor="assistant-query-input"
              className="block text-xs font-semibold text-navy-900"
            >
              {t('ai.askLabel')}
            </label>
            <div className="flex flex-col sm:flex-row gap-3">
              <textarea
                id="assistant-query-input"
                rows={2}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder={t('ai.askPlaceholder')}
                className="flex-1 px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-navy-900 focus:outline-none focus:border-emerald-600 resize-y"
              />
              <button
                type="submit"
                disabled={loading || !question.trim()}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-300 rounded-lg inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer transition-colors"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>{t('ai.analyzingBtn')}</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" aria-hidden="true" />
                    <span>{t('ai.sendBtn')}</span>
                  </>
                )}
              </button>
            </div>

            {errorMsg && (
              <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-900 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="mt-0.5">{errorMsg}</p>
                </div>
              </div>
            )}
          </form>

          {/* Empty State */}
          {history.length === 0 && !loading && (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
              <FileSearch className="w-8 h-8 text-navy-700 mx-auto" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-navy-900">
                {t('ai.emptyStateTitle')}
              </h2>
              <p className="text-sm text-slate-600 max-w-lg mx-auto leading-relaxed">
                {t('ai.emptyStateBody')}
              </p>
            </div>
          )}

          {/* Research Brief History */}
          {history.map((item) => {
            const ans = item.answer;
            return (
              <article
                key={item.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs"
              >
                <div className="bg-navy-950 text-white px-6 py-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-mono text-emerald-400">
                      {t('ai.scopeLabel')} <bdi>{item.focusedExchangeName}</bdi>
                    </p>
                    <h2 className="font-display text-base font-bold mt-0.5">
                      {item.question}
                    </h2>
                  </div>
                  {ans.insufficientEvidence && (
                    <span className="px-2.5 py-1 text-[11px] font-semibold bg-amber-500/20 text-amber-200 border border-amber-400/40 rounded">
                      {t('ai.insufficientPublicEvidence')}
                    </span>
                  )}
                </div>

                <div className="p-6 space-y-5">
                  <AiBadgeNotice meta={ans.meta} compact />

                  {/* 1. Direct Answer */}
                  <section className="space-y-1.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-navy-900 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                      <span>{t('ai.directAnswerHeading')}</span>
                    </h3>
                    <p className="text-sm text-slate-800 leading-relaxed bg-emerald-50/40 border border-emerald-200 rounded-lg p-4">
                      {ans.directAnswer}
                    </p>
                  </section>

                  {/* 2 & 3 & 4 & 5 Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 rounded-lg border border-slate-200 bg-slate-50 space-y-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-navy-900 flex items-center gap-1.5">
                        <BookOpen className="w-3.5 h-3.5 text-navy-700" aria-hidden="true" />
                        <span>{t('ai.evidenceHeading')}</span>
                      </h3>
                      {ans.supportingEvidence.length > 0 ? (
                        <ul className="space-y-1.5 text-xs text-slate-700 leading-relaxed">
                          {ans.supportingEvidence.map((line, i) => (
                            <li key={i}>• {line}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs text-slate-500">—</p>
                      )}
                    </div>

                    <div className="p-4 rounded-lg border border-emerald-200 bg-emerald-50/40 space-y-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-900 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                        <span>{t('ai.verifiedFacts')}</span>
                      </h3>
                      {ans.verifiedInformation.length > 0 ? (
                        <ul className="space-y-1.5 text-xs text-emerald-950 leading-relaxed">
                          {ans.verifiedInformation.map((line, i) => (
                            <li key={i}>• {line}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs text-slate-600">—</p>
                      )}
                    </div>

                    <div className="p-4 rounded-lg border border-slate-200 bg-white space-y-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-navy-900">
                        {t('ai.estimatedInfo')}
                      </h3>
                      {ans.estimatedInformation.length > 0 ? (
                        <ul className="space-y-1.5 text-xs text-slate-700 leading-relaxed">
                          {ans.estimatedInformation.map((line, i) => (
                            <li key={i}>• {line}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs text-slate-500">—</p>
                      )}
                    </div>

                    <div className="p-4 rounded-lg border border-amber-200 bg-amber-50/50 space-y-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-amber-950 flex items-center gap-1.5">
                        <HelpCircle className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                        <span>{t('ai.unknownNotice')}</span>
                      </h3>
                      {ans.unknownOrUndisclosed.length > 0 ? (
                        <ul className="space-y-1.5 text-xs text-amber-950 leading-relaxed">
                          {ans.unknownOrUndisclosed.map((line, i) => (
                            <li key={i}>• {line}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs text-slate-600">—</p>
                      )}
                    </div>
                  </div>

                  {/* 6. Risks & 7. Next Steps */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 rounded-lg border border-slate-200 bg-white space-y-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-navy-900 flex items-center gap-1.5">
                        <ShieldAlert className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                        <span>{t('ai.risksHeading')}</span>
                      </h3>
                      <ul className="space-y-1.5 text-xs text-slate-700 leading-relaxed">
                        {ans.risksAndLimitations.map((line, i) => (
                          <li key={i}>• {line}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-4 rounded-lg border border-slate-200 bg-white space-y-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-navy-900">
                        {t('ai.nextStepsHeading')}
                      </h3>
                      <ol className="space-y-1.5 text-xs text-slate-700 leading-relaxed">
                        {ans.recommendedNextSteps.map((step, i) => (
                          <li key={i} className="flex gap-2">
                            <span className="font-mono font-semibold text-emerald-700">
                              0{i + 1}.
                            </span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>

                  {/* 8. Citations */}
                  <section className="pt-3 border-t border-slate-200 space-y-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-navy-900">
                      {t('ai.citationsHeading', { count: ans.citations.length })}
                    </h3>
                    {ans.citations.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {ans.citations.map((c, idx) => (
                          <div
                            key={`${c.sourceId}-${idx}`}
                            className="px-3 py-2 rounded border border-slate-200 bg-slate-50 text-xs flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <p className="font-semibold text-navy-900 truncate">
                                {c.sourceTitle}
                              </p>
                              <p className="text-[11px] font-mono text-slate-500 truncate">
                                {c.sourceId}
                                {c.attributeKey ? ` · ${c.attributeKey}` : ''}
                              </p>
                            </div>
                            {c.verificationStatus && (
                              <span className="text-[10px] font-semibold text-slate-600 shrink-0">
                                {c.verificationStatus}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500">
                        No Source Registry citations matched this response. Verify primary exchange documentation directly.
                      </p>
                    )}
                  </section>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
