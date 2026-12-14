import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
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
              Phase 2.4 · AI-Assisted Research Intelligence
            </p>
            {usage && (
              <div className="text-[11px] font-mono text-slate-300 tabular-nums">
                Model: {usage.activeModel} · {usage.configured ? 'API Ready' : 'Key Not Configured'} · Requests: {usage.totalRequests}
              </div>
            )}
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                ExchangeMatch Intelligence Assistant
              </h1>
              <p className="text-sm text-slate-300 mt-1.5 max-w-3xl">
                Evidence-grounded research analyst powered by Gemini. Answers strictly from ExchangeMatch venue profiles, deterministic matching, cost/timeline models, and verification records—never inventing fees, SLAs, or regulatory approvals.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate({ page: 'preparation-advisor' })}
                className="px-4 py-2 text-xs font-semibold text-white bg-navy-800 hover:bg-navy-700 border border-navy-700 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <span>Open Prep Advisor</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'find-exchange' })}
                className="px-4 py-2 text-xs font-semibold text-navy-900 bg-white hover:bg-slate-100 rounded-lg whitespace-nowrap cursor-pointer"
              >
                {hasCompletedAssessment ? 'View Match Results' : 'Run Project Assessment'}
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
              Research Context Scope
            </h2>

            {/* Project Assessment Status */}
            <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-navy-900">Project Assessment</span>
                <span
                  className={`text-[11px] font-semibold ${
                    hasCompletedAssessment ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {hasCompletedAssessment ? 'Active' : 'Not loaded'}
                </span>
              </div>
              {hasCompletedAssessment && assessment ? (
                <p className="text-xs text-slate-600 leading-relaxed">
                  <strong>{assessment.projectName}</strong> ({assessment.assetCategory || 'Asset'}) ·{' '}
                  {assessment.blockchains.join(', ')}
                </p>
              ) : (
                <p className="text-xs text-slate-600 leading-relaxed">
                  Complete Find My Exchange to include personalized blockchain, stage, and budget context.
                </p>
              )}
            </div>

            {/* Venue Focus Selector */}
            <div className="space-y-1.5">
              <label
                htmlFor="assistant-venue-select"
                className="block text-xs font-semibold text-navy-900"
              >
                Focus Exchange (Optional)
              </label>
              <select
                id="assistant-venue-select"
                value={selectedExchangeId}
                onChange={(e) => setSelectedExchangeId(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-navy-900 focus:outline-none focus:border-emerald-600"
              >
                <option value="ALL">Catalog-Wide (All 21 Exchanges)</option>
                {EXCHANGES.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.name} ({getCategoryLabel(ex.category)})
                  </option>
                ))}
              </select>
            </div>

            <div className="text-[11px] text-slate-500 leading-relaxed border-t border-slate-100 pt-3">
              AI outputs are validated server-side against Source Registry IDs and Phase 2.3 verification statuses. Undisclosed items remain explicitly labeled.
            </div>
          </div>

          {/* Preset Research Prompts */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h2 className="font-display text-sm font-bold text-navy-900">
              Suggested Research Questions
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
                  className="w-full text-left px-3 py-2 text-xs font-medium text-navy-900 bg-slate-50 hover:bg-emerald-50 hover:text-emerald-900 border border-slate-200 hover:border-emerald-300 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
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
              Ask ExchangeMatch Intelligence
            </label>
            <div className="flex flex-col sm:flex-row gap-3">
              <textarea
                id="assistant-query-input"
                rows={2}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask about supported blockchains, documentation readiness, fee disclosures, listing timelines, or exchange comparison..."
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
                    <span>Analyzing...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" aria-hidden="true" />
                    <span>Analyze Evidence</span>
                  </>
                )}
              </button>
            </div>

            {errorMsg && (
              <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-900 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold">AI Request Notice</p>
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
                Evidence-Backed Listing Research
              </h2>
              <p className="text-sm text-slate-600 max-w-lg mx-auto leading-relaxed">
                Select a suggested research prompt on the left or submit a custom question. Every answer distinguishes verified facts, estimated benchmarks, unknown/undisclosed data, and linked ExchangeMatch sources.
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
                      Scope: {item.focusedExchangeName}
                    </p>
                    <h2 className="font-display text-base font-bold mt-0.5">
                      {item.question}
                    </h2>
                  </div>
                  {ans.insufficientEvidence && (
                    <span className="px-2.5 py-1 text-[11px] font-semibold bg-amber-500/20 text-amber-200 border border-amber-400/40 rounded">
                      Insufficient Public Evidence Flagged
                    </span>
                  )}
                </div>

                <div className="p-6 space-y-5">
                  <AiBadgeNotice meta={ans.meta} compact />

                  {/* 1. Direct Answer */}
                  <section className="space-y-1.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-navy-900 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                      <span>1. Direct Answer</span>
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
                        <span>2. Supporting Evidence</span>
                      </h3>
                      {ans.supportingEvidence.length > 0 ? (
                        <ul className="space-y-1.5 text-xs text-slate-700 leading-relaxed">
                          {ans.supportingEvidence.map((line, i) => (
                            <li key={i}>• {line}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs text-slate-500">No additional evidence noted.</p>
                      )}
                    </div>

                    <div className="p-4 rounded-lg border border-emerald-200 bg-emerald-50/40 space-y-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-900 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                        <span>3. Verified Information</span>
                      </h3>
                      {ans.verifiedInformation.length > 0 ? (
                        <ul className="space-y-1.5 text-xs text-emerald-950 leading-relaxed">
                          {ans.verifiedInformation.map((line, i) => (
                            <li key={i}>• {line}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs text-slate-600">
                          No externally verified official claims for this query in current baseline.
                        </p>
                      )}
                    </div>

                    <div className="p-4 rounded-lg border border-slate-200 bg-white space-y-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-navy-900">
                        4. Estimated / Reported Information
                      </h3>
                      {ans.estimatedInformation.length > 0 ? (
                        <ul className="space-y-1.5 text-xs text-slate-700 leading-relaxed">
                          {ans.estimatedInformation.map((line, i) => (
                            <li key={i}>• {line}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs text-slate-500">None referenced.</p>
                      )}
                    </div>

                    <div className="p-4 rounded-lg border border-amber-200 bg-amber-50/50 space-y-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-amber-950 flex items-center gap-1.5">
                        <HelpCircle className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                        <span>5. Unknown or Undisclosed Information</span>
                      </h3>
                      {ans.unknownOrUndisclosed.length > 0 ? (
                        <ul className="space-y-1.5 text-xs text-amber-950 leading-relaxed">
                          {ans.unknownOrUndisclosed.map((line, i) => (
                            <li key={i}>• {line}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs text-slate-600">None flagged.</p>
                      )}
                    </div>
                  </div>

                  {/* 6. Risks & 7. Next Steps */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 rounded-lg border border-slate-200 bg-white space-y-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-navy-900 flex items-center gap-1.5">
                        <ShieldAlert className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                        <span>6. Risks &amp; Limitations</span>
                      </h3>
                      <ul className="space-y-1.5 text-xs text-slate-700 leading-relaxed">
                        {ans.risksAndLimitations.map((line, i) => (
                          <li key={i}>• {line}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-4 rounded-lg border border-slate-200 bg-white space-y-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-navy-900">
                        7. Recommended Next Steps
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
                      8. Validated Sources Referenced ({ans.citations.length})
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
