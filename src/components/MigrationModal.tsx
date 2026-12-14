import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, CloudUpload, RefreshCw, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  clearMigratedProjectLocalStorage,
  runCloudMigration,
  scanLocalStorageForMigration,
} from '../services/cloudMigrationService';
import type { LocalMigrationSummary, MigrationConflictMode } from '../types/saas';

interface MigrationModalProps {
  onClose: () => void;
  onMigrated: () => void;
}

export function MigrationModal({ onClose, onMigrated }: MigrationModalProps) {
  const { organizations, activeOrgId } = useAuth();
  const snapshot = useMemo(() => scanLocalStorageForMigration(), []);
  const [selectedOrgId, setSelectedOrgId] = useState(
    activeOrgId || organizations[0]?.organization.orgId || ''
  );
  const [conflictMode, setConflictMode] = useState<MigrationConflictMode>('skip');
  const [running, setRunning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [summary, setSummary] = useState<LocalMigrationSummary | null>(null);
  const [localCleared, setLocalCleared] = useState(false);

  const handleRunMigration = async () => {
    if (!selectedOrgId || running) return;
    setRunning(true);
    setErrorMsg(null);
    try {
      const res = await runCloudMigration({
        orgId: selectedOrgId,
        conflictMode,
      });
      setSummary(res);
      onMigrated();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Migration failed. Your browser data remains safe.');
    } finally {
      setRunning(false);
    }
  };

  const handleClearLocal = () => {
    clearMigratedProjectLocalStorage();
    setLocalCleared(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-navy-950/70 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="migration-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <p className="text-xs font-semibold text-emerald-700 inline-flex items-center gap-1.5">
              <CloudUpload className="w-4 h-4" aria-hidden="true" />
              <span>Browser-to-Cloud Data Migration</span>
            </p>
            <h2 id="migration-modal-title" className="font-display text-xl font-bold text-navy-900 mt-0.5">
              Import Existing Browser Research to Cloud Firestore
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
            aria-label="Close migration dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Detected Items Summary */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-navy-900">
            Detected Local Browser Datasets ({snapshot.totalItemsDetected})
          </p>
          <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg text-xs">
            {snapshot.assessmentSession && (
              <div className="p-3 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-navy-900">
                    Project Assessment: {snapshot.assessmentSession.projectName}
                  </p>
                  <p className="text-slate-500">
                    {snapshot.assessmentSession.hasCompletedAssessment ? 'Completed' : 'In progress'} ·{' '}
                    {snapshot.assessmentSession.shortlistedCount} shortlisted venues
                  </p>
                </div>
                <span className="font-mono text-[11px] text-slate-500">
                  {snapshot.assessmentSession.fingerprintHash}
                </span>
              </div>
            )}
            {snapshot.intelligenceSession && (
              <div className="p-3 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-navy-900">Cost &amp; Timeline Parameters</p>
                  <p className="text-slate-500">
                    Focused venue: {snapshot.intelligenceSession.exchangeId}
                  </p>
                </div>
                <span className="font-mono text-[11px] text-slate-500">
                  {snapshot.intelligenceSession.fingerprintHash}
                </span>
              </div>
            )}
            {snapshot.prepPlanSession && (
              <div className="p-3 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-navy-900">
                    Preparation Plan ({snapshot.prepPlanSession.exchangeName})
                  </p>
                </div>
                <span className="font-mono text-[11px] text-slate-500">
                  {snapshot.prepPlanSession.fingerprintHash}
                </span>
              </div>
            )}
            {snapshot.strategyReports.count > 0 && (
              <div className="p-3 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-navy-900">
                    AI Listing Strategy Reports ({snapshot.strategyReports.count})
                  </p>
                </div>
                <span className="font-mono text-[11px] text-emerald-700">Ready</span>
              </div>
            )}
            {snapshot.verificationCustomChanges && (
              <div className="p-3 bg-amber-50/70">
                <p className="font-semibold text-amber-900">
                  Local Phase 2.3 Verification Dataset Edits Detected
                </p>
                <p className="text-amber-800 mt-0.5">
                  Platform-wide exchange verification records cannot be imported into tenant workspaces. Use the Admin Console JSON export if you hold a Platform Reviewer role.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Target Workspace & Duplicate Strategy */}
        {!summary && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1.5">
              <label className="block font-semibold text-navy-900">Target Workspace</label>
              <select
                value={selectedOrgId}
                onChange={(e) => setSelectedOrgId(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
              >
                {organizations.map((org) => (
                  <option key={org.organization.orgId} value={org.organization.orgId}>
                    {org.organization.name} ({org.myRole})
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block font-semibold text-navy-900">
                If Matching Cloud Record Exists
              </label>
              <select
                value={conflictMode}
                onChange={(e) => setConflictMode(e.target.value as MigrationConflictMode)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
              >
                <option value="skip">Skip duplicates safely (Recommended)</option>
                <option value="overwrite">Overwrite matching cloud project</option>
                <option value="copy">Create separate project copy</option>
              </select>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-900 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-semibold">Migration Paused Safely</p>
              <p>{errorMsg}</p>
            </div>
          </div>
        )}

        {summary && (
          <div className="space-y-3 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
            <div className="flex items-center justify-between">
              <p className="font-display text-sm font-bold text-navy-900 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                <span>Migration Summary</span>
              </p>
              <span className="font-mono text-slate-500">
                {summary.migratedCount} migrated · {summary.skippedCount} skipped · {summary.attentionCount} attention
              </span>
            </div>
            <div className="space-y-1.5">
              {summary.results.map((r, i) => (
                <div key={i} className="p-2.5 bg-white border border-slate-200 rounded-lg flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-navy-900">{r.label}</p>
                    <p className="text-slate-600">{r.detail}</p>
                  </div>
                  <span className="font-mono text-[11px] font-semibold uppercase text-emerald-700 shrink-0">
                    {r.status}
                  </span>
                </div>
              ))}
            </div>

            {!localCleared && summary.migratedCount > 0 && summary.errorCount === 0 && (
              <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-3">
                <span className="text-slate-600">
                  Local browser records were preserved for safety. Remove local copies?
                </span>
                <button
                  type="button"
                  onClick={handleClearLocal}
                  className="px-3 py-1.5 text-xs font-semibold text-navy-900 bg-white border border-slate-300 hover:bg-slate-100 rounded-md cursor-pointer shrink-0"
                >
                  Clear Migrated Local Copies
                </button>
              </div>
            )}
            {localCleared && (
              <p className="text-emerald-800 font-medium">
                Local project draft copies cleared. Cloud workspace remains your primary source of truth.
              </p>
            )}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
          >
            {summary ? 'Done' : 'Keep Local Only for Now'}
          </button>
          {!summary && (
            <button
              type="button"
              disabled={running || !selectedOrgId || snapshot.totalItemsDetected === 0}
              onClick={() => void handleRunMigration()}
              className="px-5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-300 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${running ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>{running ? 'Migrating to Firestore...' : 'Migrate to Cloud Workspace'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
