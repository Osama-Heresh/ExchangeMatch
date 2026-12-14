import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckSquare,
  ClipboardList,
  Loader2,
  RotateCcw,
  Sparkles,
  Square,
} from 'lucide-react';
import { EXCHANGES, getCategoryLabel, getExchangeById } from '../data/exchanges';
import { buildPreparationPlanContextBundle } from '../engine/aiContextBuilder';
import { aiClient, AiServiceError } from '../services/ai/aiClient';
import { aiPlanStorage } from '../services/ai/aiPlanStorage';
import type {
  AiPreparationPlan,
  PersistedPrepPlanSession,
  PrepChecklistItem,
  PrepRequirementClassification,
} from '../types/ai';
import type { ProjectAssessment } from '../types/assessment';
import type { AppView } from '../types/exchange';
import type { PersistedVerificationDataset } from '../types/verification';
import { AiBadgeNotice } from './AiBadgeNotice';

interface ListingPreparationAdvisorProps {
  assessment: ProjectAssessment | null;
  hasCompletedAssessment: boolean;
  verificationDataset: PersistedVerificationDataset;
  initialExchangeId?: string;
  onNavigate: (view: AppView) => void;
}

const CHECKLIST_CATEGORIES: PrepChecklistItem['category'][] = [
  'Project Documentation',
  'Technical Preparation',
  'Commercial Preparation',
  'Compliance Preparation',
];

function getClassificationStyle(classification: PrepRequirementClassification): string {
  switch (classification) {
    case 'Confirmed exchange requirement':
      return 'bg-emerald-50 text-emerald-800 border-emerald-300';
    case 'Recommended industry preparation':
      return 'bg-navy-900/5 text-navy-900 border-navy-900/20';
    case 'Potential requirement requiring confirmation':
      return 'bg-amber-50 text-amber-900 border-amber-300';
    case 'Not applicable':
      return 'bg-slate-100 text-slate-600 border-slate-200';
    case 'Unknown':
      return 'bg-slate-100 text-slate-700 border-slate-300';
  }
}

export function ListingPreparationAdvisor({
  assessment,
  hasCompletedAssessment,
  verificationDataset,
  initialExchangeId,
  onNavigate,
}: ListingPreparationAdvisorProps) {
  const [persisted, setPersisted] = useState<PersistedPrepPlanSession>(() =>
    aiPlanStorage.loadPrepPlan()
  );
  const [selectedExchangeId, setSelectedExchangeId] = useState<string>(
    initialExchangeId && getExchangeById(initialExchangeId)
      ? initialExchangeId
      : persisted.activePlan?.exchangeId ?? EXCHANGES[0].id
  );
  const [customProjectName, setCustomProjectName] = useState<string>(
    hasCompletedAssessment && assessment?.projectName
      ? assessment.projectName
      : persisted.activePlan?.projectName ?? 'Token Listing Candidate'
  );
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    aiPlanStorage.savePrepPlan(persisted);
  }, [persisted]);

  const selectedExchange = useMemo(
    () => getExchangeById(selectedExchangeId) ?? EXCHANGES[0],
    [selectedExchangeId]
  );

  const handleGenerate = async () => {
    if (loading) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const effectiveProjectName =
        hasCompletedAssessment && assessment?.projectName
          ? assessment.projectName
          : customProjectName.trim() || 'Digital Asset Project';

      const contextBundle = buildPreparationPlanContextBundle({
        exchangeId: selectedExchange.id,
        assessment,
        hasCompletedAssessment,
        dataset: verificationDataset,
      });

      const plan = await aiClient.generatePreparationPlan({
        exchangeId: selectedExchange.id,
        exchangeName: selectedExchange.name,
        projectName: effectiveProjectName,
        contextBundle,
      });

      setPersisted({
        activePlan: plan,
        completedTaskIds: [],
        completedChecklistIds: [],
      });
    } catch (err) {
      setErrorMsg(
        err instanceof AiServiceError
          ? err.message
          : 'Unable to generate preparation plan.'
      );
    } finally {
      setLoading(false);
    }
  };

  const toggleChecklistItem = (itemId: string) => {
    setPersisted((prev) => ({
      ...prev,
      completedChecklistIds: prev.completedChecklistIds.includes(itemId)
        ? prev.completedChecklistIds.filter((id) => id !== itemId)
        : [...prev.completedChecklistIds, itemId],
    }));
  };

  const toggleActionTask = (taskId: string) => {
    setPersisted((prev) => ({
      ...prev,
      completedTaskIds: prev.completedTaskIds.includes(taskId)
        ? prev.completedTaskIds.filter((id) => id !== taskId)
        : [...prev.completedTaskIds, taskId],
    }));
  };

  const handleClearPlan = () => {
    aiPlanStorage.clearPrepPlan();
    setPersisted({ activePlan: null, completedTaskIds: [], completedChecklistIds: [] });
  };

  const plan: AiPreparationPlan | null = persisted.activePlan;
  const totalTasks = plan?.actionPlan.length ?? 0;
  const doneTasks = plan
    ? plan.actionPlan.filter((t) => persisted.completedTaskIds.includes(t.taskId)).length
    : 0;

  return (
    <div className="bg-surface-canvas min-h-[calc(100vh-8rem)] pb-20">
      {/* Banner */}
      <div className="bg-navy-900 text-white border-b border-navy-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-semibold text-emerald-400">
              Phase 2.4 · Listing Preparation Advisor
            </p>
            <div className="flex flex-wrap items-center gap-3">
              {plan && (
                <button
                  type="button"
                  onClick={handleClearPlan}
                  className="text-xs font-semibold text-slate-300 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Clear Saved Plan</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate({ page: 'assistant' })}
                className="px-4 py-2 text-xs font-semibold text-white bg-navy-800 hover:bg-navy-700 border border-navy-700 rounded-lg cursor-pointer"
              >
                Open Intelligence Assistant
              </button>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                AI Listing Preparation Advisor
              </h1>
              <p className="text-sm text-slate-300 mt-1.5 max-w-3xl">
                Build a structured documentation, technical, commercial, and compliance readiness plan. Generic industry preparation is strictly separated from confirmed venue requirements and saved automatically in your browser.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Configuration Bar */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-5 space-y-1.5">
              <label
                htmlFor="prep-exchange-select"
                className="block text-xs font-semibold text-navy-900"
              >
                Target Exchange / Venue
              </label>
              <select
                id="prep-exchange-select"
                value={selectedExchangeId}
                onChange={(e) => setSelectedExchangeId(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-navy-900"
              >
                {EXCHANGES.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.name} ({getCategoryLabel(ex.category)})
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-4 space-y-1.5">
              <label
                htmlFor="prep-project-name"
                className="block text-xs font-semibold text-navy-900"
              >
                Project Context {hasCompletedAssessment ? '(From Assessment)' : '(Custom)'}
              </label>
              <input
                id="prep-project-name"
                type="text"
                disabled={hasCompletedAssessment}
                value={
                  hasCompletedAssessment && assessment
                    ? `${assessment.projectName} (${assessment.assetCategory})`
                    : customProjectName
                }
                onChange={(e) => setCustomProjectName(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-navy-900 disabled:bg-slate-50 disabled:text-slate-700"
              />
            </div>

            <div className="md:col-span-3">
              <button
                type="button"
                disabled={loading}
                onClick={() => void handleGenerate()}
                className="w-full px-4 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-300 rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Generating Plan...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" aria-hidden="true" />
                    <span>Generate Prep Plan</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {errorMsg && (
            <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-900 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>

        {/* Empty State */}
        {!plan && !loading && (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
            <ClipboardList className="w-8 h-8 text-navy-700 mx-auto" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-navy-900">
              No Preparation Plan Generated Yet
            </h2>
            <p className="text-sm text-slate-600 max-w-xl mx-auto leading-relaxed">
              Select a target exchange above and generate an actionable preparation checklist and ordered launch plan tailored to documented venue architecture and readiness gaps.
            </p>
          </div>
        )}

        {/* Active Plan */}
        {plan && (
          <div className="space-y-6">
            <AiBadgeNotice meta={plan.meta} />

            {/* Overview Card */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <p className="text-xs font-semibold text-emerald-700">
                    Saved Local Preparation Plan · Auto-Saved
                  </p>
                  <h2 className="font-display text-xl font-bold text-navy-900 mt-0.5">
                    {plan.projectName} → {plan.exchangeName}
                  </h2>
                </div>
                <div className="text-right tabular-nums">
                  <p className="text-xs text-slate-500">Action Plan Progress</p>
                  <p className="font-display text-lg font-bold text-navy-900">
                    {doneTasks} / {totalTasks} tasks complete
                  </p>
                </div>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">{plan.overview}</p>
            </div>

            {/* 4-Domain Readiness Checklist */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {CHECKLIST_CATEGORIES.map((category) => {
                const items = plan.checklist.filter((c) => c.category === category);
                return (
                  <section
                    key={category}
                    className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
                  >
                    <h3 className="font-display text-base font-bold text-navy-900 border-b border-slate-100 pb-3">
                      {category}
                    </h3>
                    {items.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        No checklist items categorized under {category}.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {items.map((item) => {
                          const checked = persisted.completedChecklistIds.includes(
                            item.itemId
                          );
                          return (
                            <div
                              key={item.itemId}
                              className={`p-3.5 rounded-lg border transition-colors ${
                                checked
                                  ? 'bg-emerald-50/40 border-emerald-200'
                                  : 'bg-slate-50/60 border-slate-200'
                              }`}
                            >
                              <div className="flex items-start gap-3">
                                <button
                                  type="button"
                                  onClick={() => toggleChecklistItem(item.itemId)}
                                  className="mt-0.5 text-navy-900 hover:text-emerald-700 cursor-pointer shrink-0"
                                  aria-label={`Mark ${item.title} completed`}
                                >
                                  {checked ? (
                                    <CheckSquare className="w-4 h-4 text-emerald-700" />
                                  ) : (
                                    <Square className="w-4 h-4 text-slate-400" />
                                  )}
                                </button>
                                <div className="flex-1 min-w-0 space-y-1.5">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <p
                                      className={`text-sm font-semibold ${
                                        checked
                                          ? 'line-through text-slate-500'
                                          : 'text-navy-900'
                                      }`}
                                    >
                                      {item.title}
                                    </p>
                                    <span
                                      className={`px-2 py-0.5 text-[10px] font-semibold border rounded ${getClassificationStyle(
                                        item.classification
                                      )}`}
                                    >
                                      {item.classification}
                                    </span>
                                  </div>
                                  <p className="text-xs text-slate-600 leading-relaxed">
                                    {item.rationale}
                                  </p>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>

            {/* Ordered Action Plan */}
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h3 className="font-display text-lg font-bold text-navy-900">
                Personalized Ordered Action Plan
              </h3>
              <div className="space-y-3">
                {plan.actionPlan
                  .slice()
                  .sort((a, b) => a.order - b.order)
                  .map((task) => {
                    const checked = persisted.completedTaskIds.includes(task.taskId);
                    return (
                      <div
                        key={task.taskId}
                        className={`p-4 rounded-lg border transition-colors ${
                          checked
                            ? 'bg-emerald-50/40 border-emerald-200'
                            : 'bg-white border-slate-200'
                        }`}
                      >
                        <div className="flex items-start gap-3.5">
                          <button
                            type="button"
                            onClick={() => toggleActionTask(task.taskId)}
                            className="mt-0.5 cursor-pointer shrink-0"
                            aria-label={`Toggle task ${task.task}`}
                          >
                            {checked ? (
                              <CheckSquare className="w-5 h-5 text-emerald-700" />
                            ) : (
                              <Square className="w-5 h-5 text-slate-400" />
                            )}
                          </button>

                          <div className="flex-1 min-w-0 space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-xs font-bold text-emerald-700">
                                  #{String(task.order).padStart(2, '0')}
                                </span>
                                <h4
                                  className={`text-sm font-bold ${
                                    checked
                                      ? 'line-through text-slate-500'
                                      : 'text-navy-900'
                                  }`}
                                >
                                  {task.task}
                                </h4>
                              </div>
                              <div className="flex items-center gap-2 text-[11px]">
                                <span className="px-2 py-0.5 font-semibold border border-slate-200 bg-slate-50 rounded text-navy-900">
                                  {task.priority}
                                </span>
                                <span className="px-2 py-0.5 font-medium border border-slate-200 bg-slate-50 rounded text-slate-700">
                                  Owner: {task.responsibleParty}
                                </span>
                              </div>
                            </div>
                            <p className="text-xs text-slate-700 leading-relaxed">
                              {task.reason}
                            </p>
                            <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-500 pt-1">
                              {task.dependencies.length > 0 && (
                                <span>Dependencies: {task.dependencies.join(', ')}</span>
                              )}
                              {task.relatedSourceId && (
                                <span className="font-mono">
                                  Source: {task.relatedSourceTitle || task.relatedSourceId}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </section>

            {/* Unknowns Note */}
            {plan.unknownOrDisputedNotes.length > 0 && (
              <section className="bg-amber-50 border border-amber-200 rounded-xl p-5 space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-950">
                  Undisclosed or Unverified Venue Requirements
                </h3>
                <ul className="space-y-1 text-xs text-amber-900">
                  {plan.unknownOrDisputedNotes.map((n, i) => (
                    <li key={i}>• {n}</li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
