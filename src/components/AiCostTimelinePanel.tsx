import { useState } from 'react';
import { AlertTriangle, HelpCircle, Loader2, Sparkles } from 'lucide-react';
import { buildCostTimelineExplanationBundle } from '../engine/aiContextBuilder';
import { aiClient, AiServiceError } from '../services/ai/aiClient';
import type { AiCostTimelineExplanation } from '../types/ai';
import type { ProjectAssessment } from '../types/assessment';
import type {
  CostCalculationInput,
  CostCalculationResult,
  TimelineCalculationInput,
  TimelineCalculationResult,
} from '../types/intelligence';
import type { PersistedVerificationDataset } from '../types/verification';
import { AiBadgeNotice } from './AiBadgeNotice';

interface AiCostTimelinePanelProps {
  focus: 'cost' | 'timeline';
  exchangeId: string;
  exchangeName: string;
  verificationDataset: PersistedVerificationDataset;
  assessment?: ProjectAssessment | null;
  costInput?: CostCalculationInput;
  costResult?: CostCalculationResult;
  timelineInput?: TimelineCalculationInput;
  timelineResult?: TimelineCalculationResult;
}

const COST_PROMPTS = [
  'Why is this exchange estimated to cost more or remain undisclosed?',
  'Which costs are mandatory vs optional?',
  'How much capital may be required for liquidity?',
  'Which costs are still unknown?',
  'How could I reduce preparation expenses?',
];

const TIMELINE_PROMPTS = [
  'Why does this exchange take longer?',
  'Which stages are likely to delay the process?',
  'Which tasks can be completed in parallel?',
  'What can my team do to shorten the preparation period?',
  'Which timelines are officially published vs estimated?',
];

export function AiCostTimelinePanel({
  focus,
  exchangeId,
  exchangeName,
  verificationDataset,
  assessment,
  costInput,
  costResult,
  timelineInput,
  timelineResult,
}: AiCostTimelinePanelProps) {
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [explanation, setExplanation] = useState<AiCostTimelineExplanation | null>(null);

  const presets = focus === 'cost' ? COST_PROMPTS : TIMELINE_PROMPTS;

  const handleExplain = async (promptText?: string) => {
    const q = (promptText ?? question).trim();
    if (!q || loading) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const contextBundle = buildCostTimelineExplanationBundle({
        focus,
        exchangeId,
        dataset: verificationDataset,
        assessment,
        costInput,
        costResult,
        timelineInput,
        timelineResult,
      });

      const res = await aiClient.explainCostOrTimeline({
        focus,
        exchangeId,
        exchangeName,
        question: q,
        contextBundle,
      });
      setExplanation(res);
      if (!promptText) setQuestion('');
    } catch (err) {
      setErrorMsg(
        err instanceof AiServiceError
          ? err.message
          : 'Unable to generate explanation at this time.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <p className="text-xs font-semibold text-emerald-700 inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              AI {focus === 'cost' ? 'Cost Structure' : 'Critical-Path Timeline'} Interpreter
            </span>
          </p>
          <h2 className="font-display text-lg font-bold text-navy-900 mt-0.5">
            Ask Gemini About {exchangeName} {focus === 'cost' ? 'Costs' : 'Timelines'}
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Strictly separates verified venue facts, third-party/user estimates, illustrative benchmarks, and undisclosed figures.
          </p>
        </div>
      </div>

      {/* Quick Prompts */}
      <div className="flex flex-wrap gap-2">
        {presets.map((p) => (
          <button
            key={p}
            type="button"
            disabled={loading}
            onClick={() => {
              setQuestion(p);
              void handleExplain(p);
            }}
            className="px-3 py-1.5 text-xs font-medium text-navy-900 bg-slate-50 hover:bg-emerald-50 hover:text-emerald-900 border border-slate-200 hover:border-emerald-300 rounded-lg cursor-pointer transition-colors disabled:opacity-50"
          >
            {p}
          </button>
        ))}
      </div>

      {/* Custom Question */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleExplain();
        }}
        className="flex flex-col sm:flex-row gap-2.5"
      >
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={
            focus === 'cost'
              ? 'Ask about fee breakdowns, liquidity capital, or savings...'
              : 'Ask about critical-path delays, parallel stages, or preparation timing...'
          }
          className="flex-1 px-3.5 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg text-navy-900 focus:outline-none focus:border-emerald-600"
        />
        <button
          type="submit"
          disabled={loading || !question.trim()}
          className="px-4 py-2 text-xs font-semibold text-white bg-navy-900 hover:bg-navy-800 disabled:bg-slate-300 rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
        >
          {loading ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              <span>Explaining...</span>
            </>
          ) : (
            <>
              <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Explain Output</span>
            </>
          )}
        </button>
      </form>

      {errorMsg && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-900 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {explanation && explanation.exchangeId === exchangeId && (
        <div className="space-y-4 pt-2">
          <AiBadgeNotice meta={explanation.meta} compact />

          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
            <p className="text-[11px] font-mono text-slate-500">Question: {explanation.question}</p>
            <p className="text-sm text-navy-900 leading-relaxed font-medium">
              {explanation.directExplanation}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            <div className="p-3.5 rounded-lg border border-emerald-200 bg-emerald-50/40 space-y-1">
              <p className="font-bold text-emerald-900">Verified Facts</p>
              {explanation.verifiedVsEstimatedBreakdown.verifiedFacts.length > 0 ? (
                <ul className="space-y-1 text-emerald-950">
                  {explanation.verifiedVsEstimatedBreakdown.verifiedFacts.map((v, i) => (
                    <li key={i}>• {v}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-slate-600">None officially verified in baseline.</p>
              )}
            </div>

            <div className="p-3.5 rounded-lg border border-slate-200 bg-white space-y-1">
              <p className="font-bold text-navy-900">Third-Party / User Estimates</p>
              {explanation.verifiedVsEstimatedBreakdown.thirdPartyOrUserEstimates.length > 0 ? (
                <ul className="space-y-1 text-slate-700">
                  {explanation.verifiedVsEstimatedBreakdown.thirdPartyOrUserEstimates.map((v, i) => (
                    <li key={i}>• {v}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-slate-500">None active.</p>
              )}
            </div>

            <div className="p-3.5 rounded-lg border border-amber-200 bg-amber-50/40 space-y-1">
              <p className="font-bold text-amber-950">Undisclosed / Illustrative Only</p>
              <ul className="space-y-1 text-amber-900">
                {explanation.verifiedVsEstimatedBreakdown.illustrativeBenchmarks.map((v, i) => (
                  <li key={`il-${i}`}>• [Illustrative] {v}</li>
                ))}
                {explanation.verifiedVsEstimatedBreakdown.undisclosedItems.map((v, i) => (
                  <li key={`un-${i}`}>• [Undisclosed] {v}</li>
                ))}
                {explanation.verifiedVsEstimatedBreakdown.illustrativeBenchmarks.length === 0 &&
                  explanation.verifiedVsEstimatedBreakdown.undisclosedItems.length === 0 && (
                    <li>None flagged.</li>
                  )}
              </ul>
            </div>
          </div>

          {explanation.optimizationOrAccelerationNotes.length > 0 && (
            <div className="p-3.5 rounded-lg border border-slate-200 bg-white text-xs space-y-1">
              <p className="font-bold text-navy-900">
                {focus === 'cost' ? 'Cost Optimization Considerations' : 'Realistic Preparation Shortcuts'}
              </p>
              <ul className="space-y-1 text-slate-700">
                {explanation.optimizationOrAccelerationNotes.map((n, i) => (
                  <li key={i}>• {n}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
