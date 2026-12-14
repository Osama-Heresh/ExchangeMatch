import type { AiStrategyReport, PersistedPrepPlanSession } from '../../types/ai.ts';

const PREP_PLAN_KEY = 'exchangematch.phase24.prep_plan.v1';
const STRATEGY_REPORTS_KEY = 'exchangematch.phase24.strategy_reports.v1';

export const aiPlanStorage = {
  loadPrepPlan(): PersistedPrepPlanSession {
    try {
      const raw = localStorage.getItem(PREP_PLAN_KEY);
      if (!raw) {
        return { activePlan: null, completedTaskIds: [], completedChecklistIds: [] };
      }
      const parsed = JSON.parse(raw) as PersistedPrepPlanSession;
      return {
        activePlan: parsed.activePlan ?? null,
        completedTaskIds: Array.isArray(parsed.completedTaskIds)
          ? parsed.completedTaskIds
          : [],
        completedChecklistIds: Array.isArray(parsed.completedChecklistIds)
          ? parsed.completedChecklistIds
          : [],
      };
    } catch {
      return { activePlan: null, completedTaskIds: [], completedChecklistIds: [] };
    }
  },

  savePrepPlan(session: PersistedPrepPlanSession): void {
    try {
      localStorage.setItem(PREP_PLAN_KEY, JSON.stringify(session));
    } catch {
      // Ignore storage quota issues
    }
  },

  clearPrepPlan(): void {
    try {
      localStorage.removeItem(PREP_PLAN_KEY);
    } catch {
      // Ignore
    }
  },

  loadStrategyReports(): AiStrategyReport[] {
    try {
      const raw = localStorage.getItem(STRATEGY_REPORTS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as AiStrategyReport[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  },

  saveStrategyReport(report: AiStrategyReport): AiStrategyReport[] {
    const existing = this.loadStrategyReports().filter(
      (r) => r.reportId !== report.reportId
    );
    const updated = [report, ...existing].slice(0, 10);
    try {
      localStorage.setItem(STRATEGY_REPORTS_KEY, JSON.stringify(updated));
    } catch {
      // Ignore
    }
    return updated;
  },

  deleteStrategyReport(reportId: string): AiStrategyReport[] {
    const updated = this.loadStrategyReports().filter((r) => r.reportId !== reportId);
    try {
      localStorage.setItem(STRATEGY_REPORTS_KEY, JSON.stringify(updated));
    } catch {
      // Ignore
    }
    return updated;
  },
};
