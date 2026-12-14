import type { AiStrategyReport } from '../types/ai';
import type { PersistedAssessmentSession } from '../types/assessment';
import type { PersistedIntelligenceSession } from '../types/intelligence';
import type {
  LocalMigrationSummary,
  LocalStorageSnapshot,
  MigrationConflictMode,
} from '../types/saas';
import type { PersistedVerificationDataset } from '../types/verification';
import { saasApiClient } from './apiClient';

const KEYS = {
  assessment: 'exchangematch.phase2.assessment.v1',
  intelligence: 'exchangematch.phase22.intelligence.v1',
  prepPlan: 'exchangematch.phase24.prep_plan.v1',
  strategyReports: 'exchangematch.phase24.strategy_reports.v1',
  verification: 'exchangematch.phase23.verification.v1',
  migrationCompletedAt: 'exchangematch.phase30.last_migration_at',
};

function quickHash(input: unknown): string {
  const s = JSON.stringify(input) || '';
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fp_${(h >>> 0).toString(16)}`;
}

function safeParse<T>(key: string): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function scanLocalStorageForMigration(): LocalStorageSnapshot {
  const asmt = safeParse<PersistedAssessmentSession>(KEYS.assessment);
  const hasAsmt = Boolean(
    asmt?.assessment &&
      (asmt.assessment.projectName?.trim() ||
        asmt.hasCompletedAssessment ||
        (asmt.shortlistedIds?.length ?? 0) > 0 ||
        asmt.assessment.blockchains.length > 0)
  );

  const intel = safeParse<PersistedIntelligenceSession>(KEYS.intelligence);
  const hasIntel = Boolean(
    intel &&
      (Object.keys(intel.costInput?.userOverrides ?? {}).length > 0 ||
        Object.keys(intel.timelineInput?.stageOverrides ?? {}).length > 0 ||
        intel.costInput?.customBudgetUsd != null)
  );

  const prep = safeParse<{ activePlan?: { planId?: string; exchangeName?: string } }>(KEYS.prepPlan);
  const hasPrep = Boolean(prep?.activePlan?.planId);

  const reports = safeParse<AiStrategyReport[]>(KEYS.strategyReports);
  const validReports = Array.isArray(reports) ? reports.filter((r) => Boolean(r?.reportId)) : [];

  const verif = safeParse<PersistedVerificationDataset>(KEYS.verification);
  const hasCustomVerif = Boolean(
    verif && (verif.history?.length > 0 || (verif.sources?.length ?? 0) > 10)
  );

  let total = 0;
  if (hasAsmt) total++;
  if (hasIntel) total++;
  if (hasPrep) total++;
  total += validReports.length;
  if (hasCustomVerif) total++;

  return {
    assessmentSession:
      hasAsmt && asmt
        ? {
            hasData: true,
            projectName: asmt.assessment.projectName?.trim() || 'Untitled Browser Assessment',
            hasCompletedAssessment: asmt.hasCompletedAssessment,
            shortlistedCount: asmt.shortlistedIds?.length ?? 0,
            fingerprintHash: quickHash(asmt.assessment),
            raw: asmt,
          }
        : null,
    intelligenceSession:
      hasIntel && intel
        ? {
            hasData: true,
            exchangeId: intel.costInput?.exchangeId || 'coinbase-exchange',
            fingerprintHash: quickHash(intel),
            raw: intel,
          }
        : null,
    prepPlanSession:
      hasPrep && prep?.activePlan
        ? {
            hasData: true,
            planId: prep.activePlan.planId || 'prep',
            exchangeName: prep.activePlan.exchangeName || 'Selected Venue',
            fingerprintHash: quickHash(prep),
            raw: prep,
          }
        : null,
    strategyReports: {
      count: validReports.length,
      items: validReports.map((r) => ({
        reportId: r.reportId,
        projectName: r.projectName || 'Listing Strategy Report',
        fingerprintHash: quickHash(r),
        raw: r,
      })),
    },
    verificationCustomChanges:
      hasCustomVerif && verif
        ? {
            hasData: true,
            sourcesCount: verif.sources.length,
            historyCount: verif.history.length,
            fingerprintHash: quickHash(verif.history),
            raw: verif,
          }
        : null,
    totalItemsDetected: total,
  };
}

export async function runCloudMigration(params: {
  orgId: string;
  conflictMode: MigrationConflictMode;
  targetProjectId?: string | null;
}): Promise<LocalMigrationSummary> {
  const snapshot = scanLocalStorageForMigration();
  const summary = await saasApiClient.migrateLocalData(params.orgId, {
    snapshot,
    conflictMode: params.conflictMode,
    targetProjectId: params.targetProjectId ?? null,
  });

  if (typeof window !== 'undefined' && summary.errorCount === 0 && summary.migratedCount > 0) {
    try {
      window.localStorage.setItem(KEYS.migrationCompletedAt, summary.completedAt);
    } catch {
      // Ignore storage quota issues
    }
  }
  return summary;
}

export function getLastMigrationTimestamp(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(KEYS.migrationCompletedAt);
  } catch {
    return null;
  }
}

export function clearMigratedProjectLocalStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(KEYS.assessment);
    window.localStorage.removeItem(KEYS.intelligence);
    window.localStorage.removeItem(KEYS.prepPlan);
    window.localStorage.removeItem(KEYS.strategyReports);
  } catch {
    // Ignore storage errors
  }
}
