import { useState } from 'react';
import {
  AlertTriangle,
  Download,
  FileText,
  Loader2,
  Printer,
  Trash2,
  X,
} from 'lucide-react';
import { EXCHANGES, getCategoryLabel } from '../data/exchanges';
import { buildStrategyReportContextBundle } from '../engine/aiContextBuilder';
import { aiClient, AiServiceError } from '../services/ai/aiClient';
import { aiPlanStorage } from '../services/ai/aiPlanStorage';
import type { AiStrategyReport, StrategyApproach } from '../types/ai';
import type { ProjectAssessment } from '../types/assessment';
import type { PersistedVerificationDataset } from '../types/verification';
import { AiBadgeNotice } from './AiBadgeNotice';

interface StrategyReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  assessment: ProjectAssessment;
  defaultExchangeIds: string[];
  verificationDataset: PersistedVerificationDataset;
}

const STRATEGY_OPTIONS: { value: StrategyApproach; label: string; desc: string }[] = [
  {
    value: 'balanced',
    label: 'Balanced Cost & Exposure',
    desc: 'Weighs liquidity depth, realistic preparation cost, and staged risk.',
  },
  {
    value: 'lowest-cost',
    label: 'Lowest-Cost Approach',
    desc: 'Minimizes upfront non-capital cash outlay while preserving technical reach.',
  },
  {
    value: 'fastest-launch',
    label: 'Fastest Realistic Launch',
    desc: 'Prioritizes venues with shortest documented or permissionless onboarding paths.',
  },
  {
    value: 'cex-focused',
    label: 'CEX-Focused Strategy',
    desc: 'Evaluates centralized order-book onboarding, compliance, and MM dependencies.',
  },
  {
    value: 'dex-first',
    label: 'DEX-First Strategy',
    desc: 'Builds verifiable on-chain liquidity prior to centralized applications.',
  },
  {
    value: 'nft-marketplace',
    label: 'NFT Marketplace Strategy',
    desc: 'Focuses on collection verification, metadata standards, and marketplace fit.',
  },
  {
    value: 'gradual-expansion',
    label: 'Gradual Market Expansion',
    desc: 'Phased rollout moving from core chain liquidity toward broader regional CEXs.',
  },
];

export function StrategyReportModal({
  isOpen,
  onClose,
  assessment,
  defaultExchangeIds,
  verificationDataset,
}: StrategyReportModalProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    defaultExchangeIds.length > 0 ? defaultExchangeIds.slice(0, 5) : ['uniswap', 'kraken']
  );
  const [strategyApproach, setStrategyApproach] = useState<StrategyApproach>('balanced');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedReports, setSavedReports] = useState<AiStrategyReport[]>(() =>
    aiPlanStorage.loadStrategyReports()
  );
  const [activeReport, setActiveReport] = useState<AiStrategyReport | null>(
    () => aiPlanStorage.loadStrategyReports()[0] ?? null
  );

  if (!isOpen) return null;

  const toggleVenue = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((x) => x !== id) : prev;
      }
      if (prev.length >= 5) return prev;
      return [...prev, id];
    });
  };

  const handleGenerate = async () => {
    if (loading || selectedIds.length === 0) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const contextBundle = buildStrategyReportContextBundle({
        exchangeIds: selectedIds,
        strategyApproach,
        assessment,
        dataset: verificationDataset,
      });

      const report = await aiClient.generateStrategyReport({
        projectName: assessment.projectName || 'Digital Asset Project',
        strategyApproach,
        selectedExchangeIds: selectedIds,
        contextBundle,
      });

      const updated = aiPlanStorage.saveStrategyReport(report);
      setSavedReports(updated);
      setActiveReport(report);
    } catch (err) {
      setErrorMsg(
        err instanceof AiServiceError
          ? err.message
          : 'Failed to generate listing strategy report.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleExportJson = () => {
    if (!activeReport) return;
    const blob = new Blob([JSON.stringify(activeReport, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `exchangematch-strategy-report-${activeReport.reportId}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handlePrintPdf = () => {
    window.print();
  };

  const handleDeleteSaved = (id: string) => {
    const updated = aiPlanStorage.deleteStrategyReport(id);
    setSavedReports(updated);
    if (activeReport?.reportId === id) {
      setActiveReport(updated[0] ?? null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-navy-950/70 backdrop-blur-xs overflow-y-auto p-4 sm:p-6 print:static print:bg-white print:p-0"
      role="dialog"
      aria-modal="true"
      aria-label="Generate My Listing Strategy Report"
    >
      <div className="max-w-5xl mx-auto bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden print:border-0 print:shadow-none">
        {/* Header */}
        <div className="bg-navy-900 text-white px-6 py-5 flex items-center justify-between gap-4 print:bg-white print:text-navy-900 print:border-b print:border-slate-300">
          <div>
            <p className="text-xs font-semibold text-emerald-400 print:text-emerald-700">
              Phase 2.4 · Personalized Listing Strategy Report
            </p>
            <h2 className="font-display text-xl font-bold mt-0.5">
              Generate My Listing Strategy — {assessment.projectName}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-navy-800 cursor-pointer print:hidden"
            aria-label="Close strategy report modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Builder Controls (hidden when printing) */}
        <div className="p-6 bg-slate-50 border-b border-slate-200 space-y-5 print:hidden">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            {/* Strategy Selection */}
            <div className="md:col-span-5 space-y-2">
              <label
                htmlFor="strategy-approach-select"
                className="block text-xs font-bold text-navy-900 uppercase tracking-wider"
              >
                Preferred Strategy Approach
              </label>
              <select
                id="strategy-approach-select"
                value={strategyApproach}
                onChange={(e) => setStrategyApproach(e.target.value as StrategyApproach)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-navy-900"
              >
                {STRATEGY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <p className="text-xs text-slate-600">
                {STRATEGY_OPTIONS.find((s) => s.value === strategyApproach)?.desc}
              </p>
            </div>

            {/* Exchange Multi-Selector (1–5) */}
            <div className="md:col-span-7 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-navy-900 uppercase tracking-wider">
                  Target Venues Included ({selectedIds.length}/5)
                </span>
                <span className="text-[11px] text-slate-500">Select 1–5 venues</span>
              </div>
              <div className="max-h-36 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-1.5 p-2 bg-white border border-slate-200 rounded-lg">
                {EXCHANGES.map((ex) => {
                  const active = selectedIds.includes(ex.id);
                  return (
                    <button
                      key={ex.id}
                      type="button"
                      onClick={() => toggleVenue(ex.id)}
                      className={`px-2.5 py-1.5 text-left text-xs rounded border transition-colors cursor-pointer truncate ${
                        active
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-950 font-semibold'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {ex.name} ({getCategoryLabel(ex.category).split(' ')[0]})
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex flex-wrap items-center gap-2">
              {savedReports.length > 0 && (
                <span className="text-xs font-semibold text-slate-600">
                  Saved Reports ({savedReports.length}):
                </span>
              )}
              {savedReports.slice(0, 3).map((r) => (
                <div
                  key={r.reportId}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded border text-xs ${
                    activeReport?.reportId === r.reportId
                      ? 'bg-navy-900 text-white border-navy-900'
                      : 'bg-white text-navy-900 border-slate-300'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveReport(r)}
                    className="cursor-pointer font-medium"
                  >
                    {r.strategyApproach} ({r.selectedExchangeIds.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteSaved(r.reportId)}
                    aria-label="Delete saved report"
                    className="opacity-70 hover:opacity-100 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {activeReport && (
                <>
                  <button
                    type="button"
                    onClick={handlePrintPdf}
                    className="px-3.5 py-2 text-xs font-semibold text-navy-900 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Print / Save PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="px-3.5 py-2 text-xs font-semibold text-navy-900 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Export JSON</span>
                  </button>
                </>
              )}
              <button
                type="button"
                disabled={loading || selectedIds.length === 0}
                onClick={() => void handleGenerate()}
                className="px-5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-300 rounded-lg inline-flex items-center gap-2 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    <span>Drafting 12-Section Report...</span>
                  </>
                ) : (
                  <>
                    <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Generate Strategy Report</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-900 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>

        {/* 12-Section Strategy Report Body */}
        <div className="p-6 sm:p-8 space-y-6">
          {!activeReport ? (
            <div className="py-12 text-center text-sm text-slate-600">
              Select 1–5 exchanges and click <strong>Generate Strategy Report</strong> to produce a print-ready 12-section institutional report grounded in your assessment and verification records.
            </div>
          ) : (
            <div className="space-y-6 text-sm text-slate-800">
              <AiBadgeNotice meta={activeReport.meta} />

              {/* 1. Executive Summary */}
              <section className="space-y-1.5">
                <h3 className="font-display text-base font-bold text-navy-900 border-b border-slate-200 pb-1.5">
                  1. Executive Summary
                </h3>
                <p className="leading-relaxed">{activeReport.executiveSummary}</p>
              </section>

              {/* 2. Project Overview */}
              <section className="space-y-1.5">
                <h3 className="font-display text-base font-bold text-navy-900 border-b border-slate-200 pb-1.5">
                  2. Project Overview
                </h3>
                <p className="leading-relaxed">{activeReport.projectOverview}</p>
              </section>

              {/* 3. Recommended Exchange Shortlist */}
              <section className="space-y-2">
                <h3 className="font-display text-base font-bold text-navy-900 border-b border-slate-200 pb-1.5">
                  3. Recommended Exchange Shortlist
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {activeReport.recommendedShortlist.map((item) => (
                    <div
                      key={item.exchangeId}
                      className="p-4 rounded-lg border border-slate-200 bg-slate-50 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display font-bold text-navy-900">
                          {item.exchangeName}
                        </span>
                        <span className="text-xs font-mono font-semibold text-emerald-700 tabular-nums">
                          Match {item.compatibilityScore}/100 · DQ {item.dataQualityScore}/100
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-slate-600">
                        Role: {item.roleInStrategy}
                      </p>
                      <p className="text-xs text-slate-700 leading-relaxed">{item.rationale}</p>
                    </div>
                  ))}
                </div>
              </section>

              {/* 4, 5, 6, 7 */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <section className="space-y-1.5">
                  <h3 className="font-display text-base font-bold text-navy-900 border-b border-slate-200 pb-1.5">
                    4. Compatibility Analysis
                  </h3>
                  <p className="text-xs sm:text-sm leading-relaxed">
                    {activeReport.compatibilityAnalysis}
                  </p>
                </section>
                <section className="space-y-1.5">
                  <h3 className="font-display text-base font-bold text-navy-900 border-b border-slate-200 pb-1.5">
                    5. Cost Comparison
                  </h3>
                  <p className="text-xs sm:text-sm leading-relaxed">
                    {activeReport.costComparison}
                  </p>
                </section>
                <section className="space-y-1.5">
                  <h3 className="font-display text-base font-bold text-navy-900 border-b border-slate-200 pb-1.5">
                    6. Timeline Comparison
                  </h3>
                  <p className="text-xs sm:text-sm leading-relaxed">
                    {activeReport.timelineComparison}
                  </p>
                </section>
                <section className="space-y-1.5">
                  <h3 className="font-display text-base font-bold text-navy-900 border-b border-slate-200 pb-1.5">
                    7. Documentation Readiness
                  </h3>
                  <p className="text-xs sm:text-sm leading-relaxed">
                    {activeReport.documentationReadiness}
                  </p>
                </section>
              </div>

              {/* 8 & 9 */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <section className="space-y-1.5">
                  <h3 className="font-display text-base font-bold text-navy-900 border-b border-slate-200 pb-1.5">
                    8. Main Obstacles
                  </h3>
                  <ul className="space-y-1 text-xs sm:text-sm">
                    {activeReport.mainObstacles.map((o, i) => (
                      <li key={i}>• {o}</li>
                    ))}
                  </ul>
                </section>
                <section className="space-y-1.5">
                  <h3 className="font-display text-base font-bold text-navy-900 border-b border-slate-200 pb-1.5">
                    9. Risk &amp; Uncertainty Assessment
                  </h3>
                  <p className="text-xs sm:text-sm leading-relaxed">
                    {activeReport.riskAndUncertaintyAssessment}
                  </p>
                </section>
              </div>

              {/* 10. Recommended Listing Strategy */}
              <section className="space-y-1.5 bg-emerald-50/40 border border-emerald-200 rounded-lg p-4">
                <h3 className="font-display text-base font-bold text-emerald-950">
                  10. Recommended Listing Strategy
                </h3>
                <p className="text-xs sm:text-sm text-emerald-950 leading-relaxed">
                  {activeReport.recommendedListingStrategy}
                </p>
              </section>

              {/* 11. Action Plan */}
              <section className="space-y-2">
                <h3 className="font-display text-base font-bold text-navy-900 border-b border-slate-200 pb-1.5">
                  11. Action Plan
                </h3>
                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        <th className="py-2.5 px-3">Phase</th>
                        <th className="py-2.5 px-3">Task</th>
                        <th className="py-2.5 px-3">Owner</th>
                        <th className="py-2.5 px-3">Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {activeReport.actionPlan.map((step, idx) => (
                        <tr key={idx}>
                          <td className="py-2.5 px-3 font-semibold text-navy-900 whitespace-nowrap">
                            {step.phase}
                          </td>
                          <td className="py-2.5 px-3 text-slate-800">{step.task}</td>
                          <td className="py-2.5 px-3 font-mono text-slate-600 whitespace-nowrap">
                            {step.owner}
                          </td>
                          <td className="py-2.5 px-3 text-slate-600">{step.notes}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* 12. Sources & Verification Status */}
              <section className="space-y-2">
                <h3 className="font-display text-base font-bold text-navy-900 border-b border-slate-200 pb-1.5">
                  12. Sources &amp; Verification Status
                </h3>
                <div className="space-y-2">
                  {activeReport.sourcesAndVerificationStatus.map((sv, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-lg border border-slate-200 bg-slate-50 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-navy-900">{sv.exchangeName}</span>
                        <span className="font-mono text-slate-600 tabular-nums">
                          Data Quality: {sv.dataQualityScore}/100
                        </span>
                      </div>
                      <p className="text-slate-700">{sv.statusSummary}</p>
                      {sv.keyUnknowns.length > 0 && (
                        <p className="text-amber-800">
                          Key Unknowns: {sv.keyUnknowns.join(' · ')}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </section>

              <p className="text-[11px] text-slate-500 border-t border-slate-200 pt-3">
                {activeReport.disclaimer}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
