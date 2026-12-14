import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarClock,
  Database,
  Download,
  ExternalLink,
  History,
  Lock,
  Plus,
  RotateCcw,
  ShieldCheck,
  Unlock,
  Upload,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { EXCHANGES, getCategoryLabel, getExchangeById } from '../data/exchanges';
import { PLATFORM_ROLES } from '../engine/rbac';
import { saasApiClient } from '../services/apiClient';
import type { PlatformAuditLog, PlatformRole } from '../types/saas';
import {
  ALL_SOURCE_CATEGORIES,
  ALL_VERIFICATION_STATUSES,
  addCustomFieldToVenue,
  addSourceToRegistry,
  applyFieldVerificationReview,
  buildVerificationQueue,
  calculateVenueDataQuality,
  computeAdminDashboardSummary,
  evaluateFieldFreshness,
  exportVerificationAuditCsv,
  getTodayIsoDate,
  validateAndParseImportedDataset,
} from '../engine/verificationEngine';
import { AppView, VenueCategory } from '../types/exchange';
import {
  DevAdminSession,
  ExchangeFieldVerification,
  FieldDomainCategory,
  OverduePolicy,
  PersistedVerificationDataset,
  ReviewIntervalCategory,
  SourceCategory,
  SourceRecordStatus,
  SourceReliability,
  VerificationQueueCategory,
  VerificationStatus,
} from '../types/verification';
import { AdminAiDocAnalyzer } from './AdminAiDocAnalyzer';
import { PlatformBillingAdminTab } from './PlatformBillingAdminTab';
import { VenueMonogram } from './VenueMonogram';
import { getStatusVisualConfig } from './VerificationIndicator';

interface AdminConsoleProps {
  dataset: PersistedVerificationDataset;
  onUpdateDataset: (next: PersistedVerificationDataset) => void;
  onResetDataset: () => void;
  onNavigate: (view: AppView) => void;
}

type AdminTab =
  | 'overview'
  | 'venues'
  | 'queue'
  | 'sources'
  | 'history'
  | 'schedules'
  | 'ai-analyzer'
  | 'governance'
  | 'subscriptions';

export function AdminConsole({
  dataset,
  onUpdateDataset,
  onResetDataset,
  onNavigate,
}: AdminConsoleProps) {
  const { firebaseUser, userProfile, platformRole, platformCapabilities } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [selectedExchangeId, setSelectedExchangeId] = useState<string>(EXCHANGES[0].id);
  const [venueSearch, setVenueSearch] = useState('');
  const [venueCategoryFilter, setVenueCategoryFilter] = useState<'ALL' | VenueCategory>('ALL');
  const [domainFilter, setDomainFilter] = useState<'ALL' | FieldDomainCategory>('ALL');

  // Field verification drawer/editor state
  const [editingFieldKey, setEditingFieldKey] = useState<string | null>(null);
  const [draftValue, setDraftValue] = useState('');
  const [draftStatus, setDraftStatus] = useState<VerificationStatus>('Verified Official');
  const [draftSourceId, setDraftSourceId] = useState<string>('');
  const [draftNotes, setDraftNotes] = useState('');
  const [draftConflictNote, setDraftConflictNote] = useState('');
  const [draftReason, setDraftReason] = useState('');
  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: 'error' | 'success';
    text: string;
  } | null>(null);

  // Add custom field form
  const [showAddField, setShowAddField] = useState(false);
  const [newFieldLabel, setNewFieldLabel] = useState('');
  const [newFieldDomain, setNewFieldDomain] = useState<FieldDomainCategory>('General');
  const [newFieldSchedule, setNewFieldSchedule] = useState<ReviewIntervalCategory>(
    'official-website-contact'
  );
  const [newFieldValue, setNewFieldValue] = useState('');
  const [newFieldNotes, setNewFieldNotes] = useState('');

  // Queue filter
  const [queueFilter, setQueueFilter] = useState<'ALL' | VerificationQueueCategory>('ALL');

  // Source Registry state
  const [sourceSearch, setSourceSearch] = useState('');
  const [sourceStatusFilter, setSourceStatusFilter] = useState<'ALL' | SourceRecordStatus>('ALL');
  const [showAddSource, setShowAddSource] = useState(false);
  const [srcTitle, setSrcTitle] = useState('');
  const [srcPublisher, setSrcPublisher] = useState('');
  const [srcCategory, setSrcCategory] = useState<SourceCategory>('Official exchange documentation');
  const [srcUrl, setSrcUrl] = useState('');
  const [srcPubDate, setSrcPubDate] = useState('');
  const [srcReliability, setSrcReliability] = useState<SourceReliability>('Authoritative Primary');
  const [srcExchangeId, setSrcExchangeId] = useState<string>(EXCHANGES[0].id);
  const [srcNotes, setSrcNotes] = useState('');
  const [srcSupersedeId, setSrcSupersedeId] = useState<string>('');

  // History filter
  const [historySearch, setHistorySearch] = useState('');

  // Server-enforced Platform Governance state
  const [platformAuditLogs, setPlatformAuditLogs] = useState<PlatformAuditLog[]>([]);
  const [platformStaff, setPlatformStaff] = useState<
    Array<{ uid: string; role: PlatformRole; active: boolean }>
  >([]);
  const [assignRoleUid, setAssignRoleUid] = useState('');
  const [assignRoleValue, setAssignRoleValue] = useState<PlatformRole>('Verification Reviewer');
  const [loadingGovernance, setLoadingGovernance] = useState(false);

  // Import file input
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!firebaseUser || !platformCapabilities.canViewPlatformConsole) return;
    setLoadingGovernance(true);
    saasApiClient
      .getPlatformOverview()
      .then((res) => {
        setPlatformAuditLogs(res.auditLogs);
        setPlatformStaff(res.platformStaff);
      })
      .catch(() => undefined)
      .finally(() => setLoadingGovernance(false));
  }, [firebaseUser, platformCapabilities.canViewPlatformConsole]);

  const todayIso = useMemo(() => getTodayIsoDate(), []);
  const summary = useMemo(
    () => computeAdminDashboardSummary(dataset, todayIso),
    [dataset, todayIso]
  );
  const queueItems = useMemo(
    () => buildVerificationQueue(dataset, todayIso),
    [dataset, todayIso]
  );

  const venueAssessments = useMemo(() => {
    const map = new Map<string, ReturnType<typeof calculateVenueDataQuality>>();
    for (const ex of EXCHANGES) {
      map.set(ex.id, calculateVenueDataQuality(ex.id, dataset, todayIso));
    }
    return map;
  }, [dataset, todayIso]);

  const filteredVenues = useMemo(() => {
    const q = venueSearch.trim().toLowerCase();
    return EXCHANGES.filter((ex) => {
      if (venueCategoryFilter !== 'ALL' && ex.category !== venueCategoryFilter) return false;
      if (!q) return true;
      return (
        ex.name.toLowerCase().includes(q) ||
        ex.officialDomain.toLowerCase().includes(q) ||
        ex.id.toLowerCase().includes(q)
      );
    });
  }, [venueSearch, venueCategoryFilter]);

  const selectedExchange = useMemo(
    () => getExchangeById(selectedExchangeId) ?? EXCHANGES[0],
    [selectedExchangeId]
  );
  const selectedVenueQuality = venueAssessments.get(selectedExchange.id)!;
  const selectedVenueFields = useMemo(() => {
    const fields = dataset.venueFields[selectedExchange.id] ?? [];
    if (domainFilter === 'ALL') return fields;
    return fields.filter((f) => f.domainCategory === domainFilter);
  }, [dataset.venueFields, selectedExchange.id, domainFilter]);

  const filteredQueue = useMemo(() => {
    if (queueFilter === 'ALL') return queueItems;
    return queueItems.filter((item) => item.queueCategory === queueFilter);
  }, [queueItems, queueFilter]);

  const filteredSources = useMemo(() => {
    const q = sourceSearch.trim().toLowerCase();
    return dataset.sources.filter((src) => {
      if (sourceStatusFilter !== 'ALL' && src.status !== sourceStatusFilter) return false;
      if (!q) return true;
      return (
        src.title.toLowerCase().includes(q) ||
        src.publisher.toLowerCase().includes(q) ||
        src.url.toLowerCase().includes(q) ||
        src.category.toLowerCase().includes(q)
      );
    });
  }, [dataset.sources, sourceSearch, sourceStatusFilter]);

  const filteredHistory = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    if (!q) return dataset.history;
    return dataset.history.filter(
      (h) =>
        h.exchangeId.toLowerCase().includes(q) ||
        h.attributeLabel.toLowerCase().includes(q) ||
        h.reviewer.toLowerCase().includes(q) ||
        h.newStatus.toLowerCase().includes(q) ||
        h.reason.toLowerCase().includes(q)
    );
  }, [dataset.history, historySearch]);

  const isServerAuthorizedReviewer = Boolean(
    firebaseUser && platformCapabilities.canReviewAndVerifyFields
  );
  const isDevAdminUnlocked = isServerAuthorizedReviewer;
  const activeReviewerName =
    userProfile?.displayName || firebaseUser?.email || 'Platform Reviewer';

  const openFieldEditor = (field: ExchangeFieldVerification, presetStatus?: VerificationStatus) => {
    setFeedbackBanner(null);
    setEditingFieldKey(field.attributeKey);
    setDraftValue(field.currentValue);
    setDraftStatus(presetStatus ?? field.verificationStatus);
    setDraftSourceId(field.sourceId ?? '');
    setDraftNotes(field.verificationNotes);
    setDraftConflictNote(field.conflictingClaimNote ?? '');
    setDraftReason('');
  };

  const handleSaveFieldReview = async () => {
    if (!isServerAuthorizedReviewer) {
      setFeedbackBanner({
        type: 'error',
        text: 'Server-verified Platform Reviewer or Platform Administrator authorization is required to edit verification records.',
      });
      return;
    }
    if (!editingFieldKey) return;

    const outcome = applyFieldVerificationReview(
      dataset,
      {
        exchangeId: selectedExchange.id,
        attributeKey: editingFieldKey,
        newValue: draftValue,
        newStatus: draftStatus,
        sourceId: draftSourceId || null,
        verificationNotes: draftNotes,
        conflictingClaimNote: draftConflictNote,
        reviewer: `${activeReviewerName} (${platformRole})`,
        reason: draftReason || `Reviewer updated status to ${draftStatus}`,
      },
      todayIso
    );

    if (!outcome.ok) {
      setFeedbackBanner({ type: 'error', text: outcome.error });
      return;
    }

    try {
      const serverRes = await saasApiClient.submitPlatformVerificationReview({
        exchangeId: selectedExchange.id,
        attributeKey: editingFieldKey,
        newValue: draftValue,
        newStatus: draftStatus,
        sourceId: draftSourceId || null,
        verificationNotes: draftNotes,
        reason: draftReason || `Reviewer updated status to ${draftStatus}`,
      });
      setPlatformAuditLogs((prev) => [serverRes.auditLog, ...prev]);
      onUpdateDataset(outcome.dataset);
      setEditingFieldKey(null);
      setFeedbackBanner({
        type: 'success',
        text: `Recorded server-verified provenance update & audit log for ${selectedExchange.name} · ${outcome.historyEntry.attributeLabel} (${outcome.historyEntry.newStatus}).`,
      });
    } catch (err) {
      setFeedbackBanner({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Server verification commit failed; local change was not committed.',
      });
    }
  };

  const handleAddCustomField = () => {
    if (!isServerAuthorizedReviewer) {
      setFeedbackBanner({
        type: 'error',
        text: 'Authorized Platform Reviewer privileges required to add custom attributes.',
      });
      return;
    }
    const outcome = addCustomFieldToVenue(dataset, {
      exchangeId: selectedExchange.id,
      attributeLabel: newFieldLabel,
      domainCategory: newFieldDomain,
      scheduleCategory: newFieldSchedule,
      currentValue: newFieldValue,
      reviewer: `${activeReviewerName} (${platformRole})`,
      notes: newFieldNotes,
    });
    if (!outcome.ok) {
      setFeedbackBanner({ type: 'error', text: outcome.error });
      return;
    }
    onUpdateDataset(outcome.dataset);
    setNewFieldLabel('');
    setNewFieldValue('');
    setNewFieldNotes('');
    setShowAddField(false);
    setFeedbackBanner({
      type: 'success',
      text: `Added custom attribute to ${selectedExchange.name} and recorded history entry.`,
    });
  };

  const handleCreateSource = () => {
    if (!platformCapabilities.canManageSources) {
      setFeedbackBanner({
        type: 'error',
        text: 'Authorized Platform Staff privileges required to register sources.',
      });
      return;
    }
    const outcome = addSourceToRegistry(
      dataset,
      {
        title: srcTitle,
        publisher: srcPublisher,
        category: srcCategory,
        url: srcUrl,
        publicationDate: srcPubDate.trim() || null,
        dateAccessed: todayIso,
        reliability: srcReliability,
        relatedExchangeIds: srcExchangeId ? [srcExchangeId] : [],
        relatedAttributeKeys: [],
        notes: srcNotes.trim() || 'Manually registered source awaiting field assignment.',
        reviewer: `${activeReviewerName} (${platformRole})`,
        status: 'Active',
      },
      srcSupersedeId || null
    );
    if (!outcome.ok) {
      setFeedbackBanner({ type: 'error', text: outcome.error });
      return;
    }
    onUpdateDataset(outcome.dataset);
    setSrcTitle('');
    setSrcPublisher('');
    setSrcUrl('');
    setSrcPubDate('');
    setSrcNotes('');
    setSrcSupersedeId('');
    setShowAddSource(false);
    setFeedbackBanner({
      type: 'success',
      text: `Registered source "${outcome.createdSource.title}" in the central Source Registry.`,
    });
  };

  const handleIntervalChange = (category: ReviewIntervalCategory, days: number) => {
    if (!platformCapabilities.canEditSchedules) return;
    const clamped = Math.max(1, Math.min(365, days));
    onUpdateDataset({
      ...dataset,
      reviewSchedule: {
        ...dataset.reviewSchedule,
        rules: dataset.reviewSchedule.rules.map((r) =>
          r.category === category ? { ...r, intervalDays: clamped } : r
        ),
      },
    });
  };

  const handleOverduePolicyChange = (policy: OverduePolicy) => {
    if (!platformCapabilities.canEditSchedules) return;
    onUpdateDataset({
      ...dataset,
      reviewSchedule: {
        ...dataset.reviewSchedule,
        overduePolicy: policy,
      },
    });
  };

  const handleAssignPlatformRole = async () => {
    if (!assignRoleUid.trim()) return;
    try {
      const res = await saasApiClient.assignPlatformRole({
        targetUid: assignRoleUid.trim(),
        role: assignRoleValue,
        active: true,
      });
      setPlatformAuditLogs((prev) => [res.auditLog, ...prev]);
      const refreshed = await saasApiClient.getPlatformOverview();
      setPlatformStaff(refreshed.platformStaff);
      setAssignRoleUid('');
      setFeedbackBanner({
        type: 'success',
        text: `Assigned platform role "${assignRoleValue}" and recorded audit log.`,
      });
    } catch (err) {
      setFeedbackBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to assign platform role.',
      });
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(dataset, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `exchangematch-verification-dataset-${todayIso}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    const csv = exportVerificationAuditCsv(dataset, todayIso);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `exchangematch-audit-report-${todayIso}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '');
      const parsed = validateAndParseImportedDataset(text);
      if (!parsed.ok) {
        setFeedbackBanner({ type: 'error', text: parsed.error });
        return;
      }
      onUpdateDataset(parsed.dataset);
      setFeedbackBanner({
        type: 'success',
        text: `Imported Phase 2.3 dataset (${parsed.dataset.sources.length} sources, ${parsed.dataset.history.length} audit entries).`,
      });
    };
    reader.readAsText(file);
  };

  const jumpToQueueItem = (exchangeId: string, attributeKey: string) => {
    setSelectedExchangeId(exchangeId);
    setDomainFilter('ALL');
    setActiveTab('venues');
    const field = (dataset.venueFields[exchangeId] ?? []).find(
      (f) => f.attributeKey === attributeKey
    );
    if (field) {
      openFieldEditor(field);
    }
  };

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-8rem)] pb-20">
      {/* Admin Header Banner */}
      <div className="bg-navy-950 text-white border-b border-navy-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div>
              <p className="text-xs font-semibold text-emerald-400">
                Phase 2.3 · Verified Exchange Intelligence &amp; Data Management
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mt-1">
                Exchange Data Administration Console
              </h1>
              <p className="text-sm text-slate-300 mt-1.5 max-w-2xl">
                Manage field-level provenance, primary sources, review schedules, conflicting disclosures, and audit history across all {summary.totalVenues} ExchangeMatch venues.
              </p>
            </div>

            {/* Server-Enforced Platform Staff RBAC Gate */}
            <div className="bg-navy-900 border border-navy-700 rounded-xl p-4 space-y-2.5 lg:min-w-[360px]">
              <div className="flex items-center justify-between gap-3">
                <div className="inline-flex items-center gap-2 text-xs font-semibold">
                  {isServerAuthorizedReviewer ? (
                    <>
                      <Unlock className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                      <span className="text-emerald-300">
                        Verified Staff: {platformRole}
                      </span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4 text-amber-400" aria-hidden="true" />
                      <span className="text-amber-300">
                        {firebaseUser
                          ? platformRole
                            ? `Read-Only Role (${platformRole})`
                            : 'Read-Only (Non-Staff Account)'
                          : 'Read-Only (Sign In Required)'}
                      </span>
                    </>
                  )}
                </div>
                {!firebaseUser && (
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'auth', mode: 'login' })}
                    className="px-3 py-1.5 text-xs font-semibold rounded-md bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                  >
                    Staff Sign In
                  </button>
                )}
              </div>
              <p className="text-[11px] text-slate-300 leading-snug">
                Platform-wide verification edits, AI document extraction, and audit logs require server-verified ExchangeMatch Platform Staff privileges (separate from customer Organization Owners/Admins).
              </p>
            </div>
          </div>

          {/* Admin Console Navigation Tabs */}
          <nav
            aria-label="Admin console sections"
            className="flex flex-wrap items-center gap-2 pt-2 border-t border-navy-800"
          >
            {(
              [
                { id: 'overview', label: 'Dashboard Overview' },
                { id: 'venues', label: `Venues & Fields (${summary.totalVenues})` },
                { id: 'queue', label: `Review Queue (${queueItems.length})` },
                { id: 'sources', label: `Source Registry (${dataset.sources.length})` },
                { id: 'history', label: `Change History (${dataset.history.length})` },
                { id: 'schedules', label: 'Schedules & Export/Import' },
                { id: 'ai-analyzer', label: 'AI Doc Analyzer & Conflicts' },
                { id: 'governance', label: 'Platform Audit & Roles' },
                { id: 'subscriptions', label: 'Subscriptions & Metering' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer tabular-nums transition-colors ${
                  activeTab === tab.id
                    ? 'bg-emerald-600 text-white'
                    : 'bg-navy-900 text-slate-300 hover:text-white border border-navy-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {feedbackBanner && (
          <div
            role="status"
            className={`p-4 rounded-xl border text-xs font-medium flex items-start justify-between gap-3 ${
              feedbackBanner.type === 'error'
                ? 'bg-rose-50 border-rose-300 text-rose-900'
                : 'bg-emerald-50 border-emerald-300 text-emerald-900'
            }`}
          >
            <span>{feedbackBanner.text}</span>
            <button
              type="button"
              onClick={() => setFeedbackBanner(null)}
              className="text-xs font-semibold underline shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* ================= TAB 1: DASHBOARD OVERVIEW ================= */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <p className="text-xs text-slate-500">Total Venues</p>
                <p className="font-display text-2xl font-bold text-navy-900 mt-1 tabular-nums">
                  {summary.totalVenues}
                </p>
                <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
                  {summary.cexCount} CEX · {summary.dexCount} DEX · {summary.nftCount} NFT
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <p className="text-xs text-slate-500">Fully Reviewed</p>
                <p className="font-display text-2xl font-bold text-emerald-700 mt-1 tabular-nums">
                  {summary.fullyReviewedRecords}
                </p>
                <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
                  {summary.partiallyReviewedRecords} partially reviewed
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <p className="text-xs text-slate-500">Unverified Fields</p>
                <p className="font-display text-2xl font-bold text-amber-700 mt-1 tabular-nums">
                  {summary.unverifiedFields}
                </p>
                <p className="text-[11px] text-slate-500 mt-1">Pending evidence check</p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <p className="text-xs text-slate-500">Outdated Fields</p>
                <p className="font-display text-2xl font-bold text-rose-700 mt-1 tabular-nums">
                  {summary.outdatedFields}
                </p>
                <p className="text-[11px] text-slate-500 mt-1">Past review schedule</p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <p className="text-xs text-slate-500">Conflicting Records</p>
                <p className="font-display text-2xl font-bold text-rose-700 mt-1 tabular-nums">
                  {summary.conflictingRecords}
                </p>
                <p className="text-[11px] text-slate-500 mt-1">Competing sources</p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <p className="text-xs text-slate-500">Sources Awaiting Review</p>
                <p className="font-display text-2xl font-bold text-navy-900 mt-1 tabular-nums">
                  {summary.sourcesAwaitingReview}
                </p>
                <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
                  {summary.recordsRequiringAttention} venues need attention
                </p>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-navy-900">
                    21-Venue Data Quality &amp; Coverage Audit Matrix
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Average Data Quality Score: <strong className="text-navy-900 tabular-nums">{summary.averageDataQualityScore}/100</strong>. Scores measure documentation completeness, authority, and freshness—never venue safety or listing odds.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="px-3.5 py-2 text-xs font-semibold text-navy-900 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Export Full Audit CSV</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                      <th className="py-3 px-4">Venue</th>
                      <th className="py-3 px-3">Type</th>
                      <th className="py-3 px-3 text-right">Quality Score</th>
                      <th className="py-3 px-3">Review Status</th>
                      <th className="py-3 px-3 text-right">Verified</th>
                      <th className="py-3 px-3 text-right">Reported</th>
                      <th className="py-3 px-3 text-right">Undisclosed</th>
                      <th className="py-3 px-3 text-right">Unverified</th>
                      <th className="py-3 px-3 text-right">Outdated / Conflict</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 tabular-nums">
                    {EXCHANGES.map((ex) => {
                      const q = venueAssessments.get(ex.id)!;
                      return (
                        <tr key={ex.id} className="hover:bg-slate-50">
                          <td className="py-3 px-4 font-semibold text-navy-900">{ex.name}</td>
                          <td className="py-3 px-3 font-mono text-slate-600">{ex.category}</td>
                          <td className="py-3 px-3 text-right font-mono font-bold text-navy-900">
                            {q.overallScore}/100
                          </td>
                          <td className="py-3 px-3 text-slate-700">{q.reviewCompletionStatus}</td>
                          <td className="py-3 px-3 text-right font-mono text-emerald-700">
                            {q.verifiedFieldCount}
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-navy-900">
                            {q.publiclyReportedFieldCount}
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-slate-500">
                            {q.undisclosedFieldCount}
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-amber-700">
                            {q.unverifiedFieldCount}
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-rose-700">
                            {q.outdatedFieldCount + q.conflictingFieldCount}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedExchangeId(ex.id);
                                setActiveTab('venues');
                              }}
                              className="text-emerald-700 hover:text-emerald-800 font-semibold cursor-pointer"
                            >
                              Manage Fields →
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 2: VENUE MANAGEMENT & FIELD VERIFICATION ================= */}
        {activeTab === 'venues' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Venue Selector Rail */}
            <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="space-y-3">
                <h2 className="font-display text-base font-bold text-navy-900">
                  Select Venue ({filteredVenues.length})
                </h2>
                <input
                  type="search"
                  value={venueSearch}
                  onChange={(e) => setVenueSearch(e.target.value)}
                  placeholder="Search venue name or domain..."
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-600"
                />
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
                  {(['ALL', 'CEX', 'DEX', 'NFT'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setVenueCategoryFilter(cat)}
                      className={`flex-1 py-1.5 text-xs font-semibold rounded cursor-pointer ${
                        venueCategoryFilter === cat
                          ? 'bg-navy-900 text-white'
                          : 'text-slate-600 hover:text-navy-900'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto pr-1">
                {filteredVenues.map((ex) => {
                  const q = venueAssessments.get(ex.id)!;
                  const active = ex.id === selectedExchange.id;
                  return (
                    <button
                      key={ex.id}
                      type="button"
                      onClick={() => {
                        setSelectedExchangeId(ex.id);
                        setEditingFieldKey(null);
                      }}
                      className={`w-full text-left py-3 px-3 rounded-lg transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                        active ? 'bg-emerald-50 border border-emerald-300' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-xs text-navy-900 truncate">{ex.name}</p>
                        <p className="text-[11px] text-slate-500">
                          {ex.category} · {q.verifiedFieldCount} verified · {q.unverifiedFieldCount} unverified
                        </p>
                      </div>
                      <span className="font-mono text-xs font-bold text-navy-900 tabular-nums shrink-0">
                        {q.overallScore}
                      </span>
                    </button>
                  );
                })}
              </div>
            </aside>

            {/* Right Venue Provenance Workspace */}
            <div className="lg:col-span-8 space-y-6">
              {/* Venue Header & Data Quality Summary */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <VenueMonogram
                      shortCode={selectedExchange.shortCode}
                      category={selectedExchange.category}
                      size="md"
                    />
                    <div>
                      <h2 className="font-display text-xl font-bold text-navy-900">
                        {selectedExchange.name}
                      </h2>
                      <p className="text-xs text-slate-500">
                        {getCategoryLabel(selectedExchange.category)} · {selectedExchange.officialDomain} · {selectedVenueQuality.reviewCompletionStatus}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate({ page: 'profile', exchangeId: selectedExchange.id })
                      }
                      className="px-3 py-1.5 text-xs font-semibold text-navy-900 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                    >
                      View Public Profile
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAddField((p) => !p)}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Add Field</span>
                    </button>
                  </div>
                </div>

                {/* Data Quality Score Breakdown */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-4 border-t border-slate-100 text-xs">
                  <div className="p-3 rounded-lg bg-navy-900 text-white">
                    <p className="text-[11px] text-slate-300">Data Quality Score</p>
                    <p className="font-display text-xl font-bold mt-0.5 tabular-nums">
                      {selectedVenueQuality.overallScore}/100
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                    <p className="text-[11px] text-slate-500">Source Authority (30%)</p>
                    <p className="font-mono font-bold text-navy-900 mt-1 tabular-nums">
                      {selectedVenueQuality.sourceAuthorityScore}%
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                    <p className="text-[11px] text-slate-500">Coverage (30%)</p>
                    <p className="font-mono font-bold text-navy-900 mt-1 tabular-nums">
                      {selectedVenueQuality.verificationCoverageScore}%
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                    <p className="text-[11px] text-slate-500">Freshness (20%)</p>
                    <p className="font-mono font-bold text-navy-900 mt-1 tabular-nums">
                      {selectedVenueQuality.freshnessScore}%
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                    <p className="text-[11px] text-slate-500">Traceability (20%)</p>
                    <p className="font-mono font-bold text-navy-900 mt-1 tabular-nums">
                      {selectedVenueQuality.completenessTraceabilityScore}%
                    </p>
                  </div>
                </div>

                {/* Domain Filter Strip */}
                <div className="flex flex-wrap items-center gap-1.5 pt-2">
                  {(
                    [
                      'ALL',
                      'General',
                      'Technical',
                      'Listing',
                      'Commercial',
                      'Timeline',
                      'Regulatory',
                      'Security',
                    ] as const
                  ).map((dom) => (
                    <button
                      key={dom}
                      type="button"
                      onClick={() => setDomainFilter(dom)}
                      className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                        domainFilter === dom
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:text-navy-900'
                      }`}
                    >
                      {dom}
                    </button>
                  ))}
                </div>
              </div>

              {/* Add Custom Attribute Form */}
              {showAddField && (
                <div className="bg-white border border-emerald-300 rounded-xl p-5 space-y-4">
                  <h3 className="font-display text-base font-bold text-navy-900">
                    Add New Provenance Attribute to {selectedExchange.name}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <input
                      type="text"
                      value={newFieldLabel}
                      onChange={(e) => setNewFieldLabel(e.target.value)}
                      placeholder="Field label (e.g., Proof of Reserves URL)"
                      className="px-3 py-2 border border-slate-300 rounded-lg"
                    />
                    <select
                      value={newFieldDomain}
                      onChange={(e) => setNewFieldDomain(e.target.value as FieldDomainCategory)}
                      className="px-3 py-2 border border-slate-300 rounded-lg"
                    >
                      <option value="General">General</option>
                      <option value="Technical">Technical</option>
                      <option value="Listing">Listing</option>
                      <option value="Commercial">Commercial</option>
                      <option value="Timeline">Timeline</option>
                      <option value="Regulatory">Regulatory</option>
                      <option value="Security">Security</option>
                    </select>
                    <select
                      value={newFieldSchedule}
                      onChange={(e) =>
                        setNewFieldSchedule(e.target.value as ReviewIntervalCategory)
                      }
                      className="px-3 py-2 border border-slate-300 rounded-lg"
                    >
                      {dataset.reviewSchedule.rules.map((r) => (
                        <option key={r.category} value={r.category}>
                          {r.label} ({r.intervalDays}d)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <input
                      type="text"
                      value={newFieldValue}
                      onChange={(e) => setNewFieldValue(e.target.value)}
                      placeholder="Initial value (or Not verified)"
                      className="px-3 py-2 border border-slate-300 rounded-lg"
                    />
                    <input
                      type="text"
                      value={newFieldNotes}
                      onChange={(e) => setNewFieldNotes(e.target.value)}
                      placeholder="Notes for reviewers"
                      className="px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddField(false)}
                      className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-navy-900 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleAddCustomField}
                      className="px-4 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
                    >
                      Save Custom Field
                    </button>
                  </div>
                </div>
              )}

              {/* Field-Level Verification Ledger */}
              <div className="space-y-4">
                {selectedVenueFields.map((field) => {
                  const freshness = evaluateFieldFreshness(
                    field,
                    dataset.reviewSchedule,
                    todayIso
                  );
                  const visual = getStatusVisualConfig(freshness.effectiveStatus);
                  const isEditing = editingFieldKey === field.attributeKey;
                  const fieldHistory = dataset.history.filter(
                    (h) =>
                      h.exchangeId === selectedExchange.id &&
                      h.attributeKey === field.attributeKey
                  );

                  return (
                    <div
                      key={field.attributeKey}
                      className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[11px] font-mono text-slate-500">
                              {field.domainCategory}
                            </span>
                            <span
                              className={`px-2 py-0.5 text-[11px] font-semibold border rounded ${visual.bgColor} ${visual.borderColor} ${visual.textColor}`}
                            >
                              {freshness.effectiveStatus}
                            </span>
                            {freshness.isOverdue && (
                              <span className="px-2 py-0.5 text-[11px] font-mono font-semibold bg-rose-50 text-rose-800 border border-rose-200 rounded">
                                {freshness.daysOverdue}d overdue
                              </span>
                            )}
                          </div>
                          <h3 className="font-display text-base font-bold text-navy-900">
                            {field.attributeLabel}
                          </h3>
                          <p className="text-sm text-slate-800">{field.currentValue}</p>
                        </div>

                        <button
                          type="button"
                          onClick={() => openFieldEditor(field)}
                          className="px-3.5 py-2 text-xs font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          {isEditing ? 'Editing...' : 'Verify / Update'}
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-3 border-t border-slate-100">
                        <div>
                          <span className="text-slate-500">Source: </span>
                          <span className="font-medium text-navy-900">{field.sourceName}</span>
                          {field.sourceUrl && (
                            <a
                              href={field.sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="ml-1.5 inline-flex items-center text-emerald-700 hover:underline"
                            >
                              <ExternalLink className="w-3 h-3" aria-hidden="true" />
                            </a>
                          )}
                        </div>
                        <div className="tabular-nums">
                          <span className="text-slate-500">Last Verified: </span>
                          <span className="font-mono text-navy-900">
                            {field.dateLastVerified ?? 'Not yet verified'}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500">Confidence: </span>
                          <span className="font-semibold text-navy-900">
                            {field.confidenceLevel}
                          </span>
                        </div>
                      </div>

                      <p className="text-xs text-slate-600">{field.verificationNotes}</p>

                      {/* Quick Action Strip */}
                      <div className="flex flex-wrap items-center gap-2 pt-2">
                        {(
                          [
                            { label: 'Verify Official', status: 'Verified Official' },
                            { label: 'Verify Independent', status: 'Verified Independent' },
                            { label: 'Request Evidence', status: 'Under Review' },
                            { label: 'Mark Not Verified', status: 'Not Verified' },
                            { label: 'Mark Outdated', status: 'Outdated' },
                            { label: 'Flag Conflicting', status: 'Conflicting Information' },
                            { label: 'Mark Undisclosed', status: 'Not Publicly Disclosed' },
                            { label: 'Mark N/A', status: 'Not Applicable' },
                          ] as const
                        ).map((act) => (
                          <button
                            key={act.status}
                            type="button"
                            onClick={() => openFieldEditor(field, act.status)}
                            className="px-2.5 py-1 text-[11px] font-medium bg-slate-100 hover:bg-slate-200 text-navy-900 rounded cursor-pointer"
                          >
                            {act.label}
                          </button>
                        ))}
                      </div>

                      {/* Inline Field Verification Workflow Editor */}
                      {isEditing && (
                        <div className="mt-3 p-4 rounded-xl bg-slate-50 border border-slate-300 space-y-4 text-xs">
                          <h4 className="font-display font-bold text-sm text-navy-900">
                            Verification Workflow — {field.attributeLabel}
                          </h4>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block font-semibold text-slate-700 mb-1">
                                Current Value
                              </label>
                              <textarea
                                rows={2}
                                value={draftValue}
                                onChange={(e) => setDraftValue(e.target.value)}
                                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                              />
                            </div>
                            <div className="space-y-3">
                              <div>
                                <label className="block font-semibold text-slate-700 mb-1">
                                  Target Verification Status
                                </label>
                                <select
                                  value={draftStatus}
                                  onChange={(e) =>
                                    setDraftStatus(e.target.value as VerificationStatus)
                                  }
                                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                                >
                                  {ALL_VERIFICATION_STATUSES.map((st) => (
                                    <option key={st} value={st}>
                                      {st}
                                    </option>
                                  ))}
                                </select>
                              </div>
                              <div>
                                <label className="block font-semibold text-slate-700 mb-1">
                                  Linked Source Record (Authoritative required for Verified Official)
                                </label>
                                <select
                                  value={draftSourceId}
                                  onChange={(e) => setDraftSourceId(e.target.value)}
                                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                                >
                                  <option value="">-- No source linked --</option>
                                  {dataset.sources
                                    .filter((s) => s.status !== 'Superseded')
                                    .map((s) => (
                                      <option key={s.sourceId} value={s.sourceId}>
                                        {s.title} ({s.category})
                                      </option>
                                    ))}
                                </select>
                              </div>
                            </div>
                          </div>

                          <div>
                            <label className="block font-semibold text-slate-700 mb-1">
                              Evidence &amp; Verification Notes (Required for Verified Official)
                            </label>
                            <textarea
                              rows={2}
                              value={draftNotes}
                              onChange={(e) => setDraftNotes(e.target.value)}
                              placeholder="Cite exact section, document date, or verification findings observed in the source..."
                              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                            />
                          </div>

                          {draftStatus === 'Conflicting Information' && (
                            <div>
                              <label className="block font-semibold text-rose-800 mb-1">
                                Conflicting Claim Details
                              </label>
                              <input
                                type="text"
                                value={draftConflictNote}
                                onChange={(e) => setDraftConflictNote(e.target.value)}
                                placeholder="Describe both sources and the exact discrepancy..."
                                className="w-full px-3 py-2 bg-white border border-rose-300 rounded-lg"
                              />
                            </div>
                          )}

                          <div>
                            <label className="block font-semibold text-slate-700 mb-1">
                              Audit Reason for Change
                            </label>
                            <input
                              type="text"
                              value={draftReason}
                              onChange={(e) => setDraftReason(e.target.value)}
                              placeholder="e.g., Confirmed against official listing policy documentation"
                              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                            />
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                            <span className="text-[11px] text-slate-500">
                              Changes append to immutable-style history under reviewer:{' '}
                              <strong>{dataset.adminSession.reviewerName}</strong>
                            </span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setEditingFieldKey(null)}
                                className="px-3 py-2 text-xs font-semibold text-slate-600 hover:text-navy-900 cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={handleSaveFieldReview}
                                className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
                              >
                                Record Verification Update
                              </button>
                            </div>
                          </div>
                        </div>
                      )}

                      {fieldHistory.length > 0 && (
                        <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                          <span className="font-semibold text-navy-900">
                            Latest History ({fieldHistory.length}):
                          </span>{' '}
                          {fieldHistory[0].previousStatus} → {fieldHistory[0].newStatus} by{' '}
                          {fieldHistory[0].reviewer} ({fieldHistory[0].timestamp.slice(0, 10)})
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 3: REVIEW QUEUE ================= */}
        {activeTab === 'queue' && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-bold text-navy-900">
                  Prioritized Verification Review Queue
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Tracks newly submitted, overdue, conflicting, commercial, timeline, and regulatory items requiring review.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'ALL', label: `All (${queueItems.length})` },
                    { id: 'conflicting-sources', label: 'Conflicting' },
                    { id: 'outdated-overdue', label: 'Outdated / Overdue' },
                    { id: 'newly-submitted', label: 'User Submitted' },
                    { id: 'regulatory-scrutiny', label: 'Regulatory' },
                    { id: 'unverified-commercial', label: 'Commercial' },
                    { id: 'unverified-timelines', label: 'Timelines' },
                  ] as const
                ).map((qTab) => (
                  <button
                    key={qTab.id}
                    type="button"
                    onClick={() => setQueueFilter(qTab.id)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                      queueFilter === qTab.id
                        ? 'bg-navy-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:text-navy-900'
                    }`}
                  >
                    {qTab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                    <th className="py-3 px-4">Priority</th>
                    <th className="py-3 px-3">Venue</th>
                    <th className="py-3 px-3">Field</th>
                    <th className="py-3 px-3">Queue Category</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3">Reason</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredQueue.slice(0, 80).map((item) => (
                    <tr key={item.queueId} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-semibold">
                        <span
                          className={
                            item.priority === 'Critical'
                              ? 'text-rose-700'
                              : item.priority === 'High'
                                ? 'text-amber-700'
                                : 'text-slate-600'
                          }
                        >
                          {item.priority}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-semibold text-navy-900">
                        {item.exchangeName} ({item.venueCategory})
                      </td>
                      <td className="py-3 px-3 text-navy-900">{item.attributeLabel}</td>
                      <td className="py-3 px-3 font-mono text-slate-600">{item.queueCategory}</td>
                      <td className="py-3 px-3">{item.effectiveStatus}</td>
                      <td className="py-3 px-3 text-slate-600 max-w-xs">{item.reason}</td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => jumpToQueueItem(item.exchangeId, item.attributeKey)}
                          className="text-emerald-700 hover:text-emerald-800 font-semibold cursor-pointer whitespace-nowrap"
                        >
                          Inspect &amp; Verify →
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================= TAB 4: SOURCE REGISTRY ================= */}
        {activeTab === 'sources' && (
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-navy-900">
                    Central Source Registry ({dataset.sources.length} records)
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Primary sources take precedence over secondary commentary. Previous source records are preserved as Superseded rather than overwritten.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddSource((p) => !p)}
                  className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg inline-flex items-center gap-1.5 cursor-pointer self-start"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Register Primary Source</span>
                </button>
              </div>

              {showAddSource && (
                <div className="p-5 rounded-xl bg-slate-50 border border-emerald-300 space-y-4 text-xs">
                  <h3 className="font-display text-sm font-bold text-navy-900">
                    Manual Source Registry Entry
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    <input
                      type="text"
                      value={srcTitle}
                      onChange={(e) => setSrcTitle(e.target.value)}
                      placeholder="Source title (e.g., Official Fee Schedule)"
                      className="px-3 py-2 bg-white border border-slate-300 rounded-lg"
                    />
                    <input
                      type="text"
                      value={srcPublisher}
                      onChange={(e) => setSrcPublisher(e.target.value)}
                      placeholder="Publisher / Authority"
                      className="px-3 py-2 bg-white border border-slate-300 rounded-lg"
                    />
                    <select
                      value={srcCategory}
                      onChange={(e) => setSrcCategory(e.target.value as SourceCategory)}
                      className="px-3 py-2 bg-white border border-slate-300 rounded-lg"
                    >
                      {ALL_SOURCE_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                    <input
                      type="url"
                      value={srcUrl}
                      onChange={(e) => setSrcUrl(e.target.value)}
                      placeholder="https://..."
                      className="px-3 py-2 bg-white border border-slate-300 rounded-lg"
                    />
                    <input
                      type="date"
                      value={srcPubDate}
                      onChange={(e) => setSrcPubDate(e.target.value)}
                      aria-label="Publication date"
                      className="px-3 py-2 bg-white border border-slate-300 rounded-lg"
                    />
                    <select
                      value={srcReliability}
                      onChange={(e) => setSrcReliability(e.target.value as SourceReliability)}
                      className="px-3 py-2 bg-white border border-slate-300 rounded-lg"
                    >
                      <option value="Authoritative Primary">Authoritative Primary</option>
                      <option value="Authoritative Regulatory">Authoritative Regulatory</option>
                      <option value="Credible Independent">Credible Independent</option>
                      <option value="Unverified Secondary">Unverified Secondary</option>
                      <option value="Pending Assessment">Pending Assessment</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <select
                      value={srcExchangeId}
                      onChange={(e) => setSrcExchangeId(e.target.value)}
                      className="px-3 py-2 bg-white border border-slate-300 rounded-lg"
                    >
                      {EXCHANGES.map((ex) => (
                        <option key={ex.id} value={ex.id}>
                          Related venue: {ex.name}
                        </option>
                      ))}
                    </select>
                    <select
                      value={srcSupersedeId}
                      onChange={(e) => setSrcSupersedeId(e.target.value)}
                      className="px-3 py-2 bg-white border border-slate-300 rounded-lg"
                    >
                      <option value="">Does not supersede an existing source</option>
                      {dataset.sources
                        .filter((s) => s.status !== 'Superseded')
                        .map((s) => (
                          <option key={s.sourceId} value={s.sourceId}>
                            Supersede: {s.title}
                          </option>
                        ))}
                    </select>
                  </div>
                  <textarea
                    rows={2}
                    value={srcNotes}
                    onChange={(e) => setSrcNotes(e.target.value)}
                    placeholder="Evidence notes explaining what this source establishes..."
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddSource(false)}
                      className="px-3 py-1.5 font-semibold text-slate-600 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleCreateSource}
                      className="px-4 py-1.5 font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-lg cursor-pointer"
                    >
                      Save Source Record
                    </button>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="search"
                  value={sourceSearch}
                  onChange={(e) => setSourceSearch(e.target.value)}
                  placeholder="Search title, publisher, URL, or category..."
                  className="flex-1 min-w-[220px] px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg"
                />
                <select
                  value={sourceStatusFilter}
                  onChange={(e) =>
                    setSourceStatusFilter(e.target.value as 'ALL' | SourceRecordStatus)
                  }
                  className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="Active">Active</option>
                  <option value="Pending Review">Pending Review</option>
                  <option value="Superseded">Superseded</option>
                  <option value="Disputed">Disputed</option>
                  <option value="Archived">Archived</option>
                </select>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                      <th className="py-3 px-4">Source Title &amp; Publisher</th>
                      <th className="py-3 px-3">Category</th>
                      <th className="py-3 px-3">Reliability</th>
                      <th className="py-3 px-3">Accessed</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-4 text-right">URL</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filteredSources.map((src) => (
                      <tr key={src.sourceId} className="hover:bg-slate-50">
                        <td className="py-3 px-4">
                          <p className="font-semibold text-navy-900">{src.title}</p>
                          <p className="text-[11px] text-slate-500">
                            {src.publisher} · {src.relatedExchangeIds.join(', ') || 'General'}
                          </p>
                        </td>
                        <td className="py-3 px-3 text-slate-700">{src.category}</td>
                        <td className="py-3 px-3 font-medium text-navy-900">{src.reliability}</td>
                        <td className="py-3 px-3 font-mono text-slate-600 tabular-nums">
                          {src.dateAccessed}
                        </td>
                        <td className="py-3 px-3 font-semibold">{src.status}</td>
                        <td className="py-3 px-4 text-right">
                          <a
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-emerald-700 hover:underline font-semibold"
                          >
                            <span>Open</span>
                            <ExternalLink className="w-3 h-3" aria-hidden="true" />
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 5: CHANGE HISTORY & AUDIT TRAIL ================= */}
        {activeTab === 'history' && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-bold text-navy-900 inline-flex items-center gap-2">
                  <History className="w-5 h-5 text-emerald-700" aria-hidden="true" />
                  <span>Append-Only Verification Change History</span>
                </h2>
                <p className="text-xs text-slate-600 mt-1">
                  Every value or verification status change creates a new immutable-style entry. Note: stored in localStorage for Phase 2.3; not tamper-proof until server-enforced Firebase audit persistence is enabled.
                </p>
              </div>
              <input
                type="search"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Filter history by venue, reviewer, status..."
                className="px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg min-w-[260px]"
              />
            </div>

            <div className="space-y-3">
              {filteredHistory.map((h) => (
                <div
                  key={h.historyId}
                  className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-semibold text-navy-900">
                      {h.exchangeId} · {h.attributeLabel}
                    </div>
                    <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                      {h.timestamp} · Reviewer: {h.reviewer}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="p-2.5 rounded bg-white border border-slate-200">
                      <span className="text-[11px] text-slate-500">Previous ({h.previousStatus}):</span>
                      <p className="text-slate-700 mt-0.5 break-words">{h.previousValue}</p>
                    </div>
                    <div className="p-2.5 rounded bg-white border border-emerald-200">
                      <span className="text-[11px] text-emerald-700 font-semibold">
                        New ({h.newStatus}):
                      </span>
                      <p className="text-navy-900 mt-0.5 break-words">{h.newValue}</p>
                    </div>
                  </div>
                  <p className="text-slate-600">
                    <strong>Source:</strong> {h.sourceTitle} · <strong>Reason:</strong> {h.reason}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================= TAB 6: REVIEW SCHEDULES & EXPORT/IMPORT ================= */}
        {activeTab === 'schedules' && (
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-navy-900 inline-flex items-center gap-2">
                    <CalendarClock className="w-5 h-5 text-emerald-700" aria-hidden="true" />
                    <span>Configurable Data Freshness &amp; Review Intervals</span>
                  </h2>
                  <p className="text-xs text-slate-600 mt-1">
                    Internal ExchangeMatch audit intervals—not claims about how often an exchange changes its policies.
                  </p>
                </div>

                <div className="flex items-center gap-2 text-xs">
                  <span className="font-semibold text-slate-700">Overdue Policy:</span>
                  <select
                    value={dataset.reviewSchedule.overduePolicy}
                    disabled={!isDevAdminUnlocked}
                    onChange={(e) =>
                      handleOverduePolicyChange(e.target.value as OverduePolicy)
                    }
                    className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg disabled:opacity-60"
                  >
                    <option value="mark-outdated">Automatically mark Outdated</option>
                    <option value="flag-review">Flag overdue for review</option>
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                      <th className="py-3 px-4">Information Category</th>
                      <th className="py-3 px-3">Internal Audit Rationale</th>
                      <th className="py-3 px-4 text-right">Review Interval (Days)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {dataset.reviewSchedule.rules.map((rule) => (
                      <tr key={rule.category}>
                        <td className="py-3 px-4 font-semibold text-navy-900">{rule.label}</td>
                        <td className="py-3 px-3 text-slate-600">{rule.notes}</td>
                        <td className="py-3 px-4 text-right">
                          <input
                            type="number"
                            min={1}
                            max={365}
                            disabled={!isDevAdminUnlocked}
                            value={rule.intervalDays}
                            onChange={(e) =>
                              handleIntervalChange(rule.category, Number(e.target.value) || 30)
                            }
                            className="w-20 px-2.5 py-1 text-right font-mono border border-slate-300 rounded disabled:bg-slate-100"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* JSON Import/Export & CSV Reporting */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-navy-900 inline-flex items-center gap-2">
                <Database className="w-5 h-5 text-navy-900" aria-hidden="true" />
                <span>Dataset Persistence, JSON Import/Export &amp; Reporting</span>
              </h2>
              <p className="text-xs text-slate-600">
                Export structured Phase 2.3 provenance JSON snapshots (preserving sources, review intervals, and append-only audit history) or download CSV audit spreadsheets.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="px-4 py-2 text-xs font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Export JSON Dataset</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="px-4 py-2 text-xs font-semibold text-navy-900 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Export Audit CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Import JSON Dataset</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  className="hidden"
                  onChange={(e) => handleImportJson(e.target.files?.[0])}
                />
                <button
                  type="button"
                  onClick={onResetDataset}
                  className="px-4 py-2 text-xs font-semibold text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg inline-flex items-center gap-1.5 cursor-pointer ml-auto"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reset to Phase 2.3 Baseline</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 7: AI DOCUMENTATION ANALYZER & CONFLICTS ================= */}
        {activeTab === 'ai-analyzer' && (
          <AdminAiDocAnalyzer
            dataset={dataset}
            isDevAdminUnlocked={isDevAdminUnlocked}
            onUpdateDataset={onUpdateDataset}
            onNotify={setFeedbackBanner}
          />
        )}

        {/* ================= TAB 8: PLATFORM GOVERNANCE & AUDIT LOGS ================= */}
        {activeTab === 'governance' && (
          <div className="space-y-6">
            {!platformCapabilities.canViewPlatformConsole ? (
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
                <ShieldCheck className="w-9 h-9 text-navy-900 mx-auto" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-navy-900">
                  Platform Staff Authorization Required (403)
                </h2>
                <p className="text-xs text-slate-600 max-w-lg mx-auto">
                  Server-enforced Platform Governance logs and role management are restricted to verified ExchangeMatch Platform Staff (`Platform Owner`, `Platform Administrator`, `Verification Reviewer`, `Data Analyst`, or `Support Agent`).
                </p>
              </div>
            ) : (
              <>
                {platformCapabilities.canManagePlatformRoles && (
                  <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                    <h2 className="font-display text-base font-bold text-navy-900">
                      Assign Platform Staff Role (Platform Owner Only)
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <input
                        type="text"
                        value={assignRoleUid}
                        onChange={(e) => setAssignRoleUid(e.target.value)}
                        placeholder="Firebase User UID"
                        className="px-3 py-2 border border-slate-300 rounded-lg font-mono"
                      />
                      <select
                        value={assignRoleValue}
                        onChange={(e) => setAssignRoleValue(e.target.value as PlatformRole)}
                        className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
                      >
                        {PLATFORM_ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => void handleAssignPlatformRole()}
                        className="px-4 py-2 font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-lg cursor-pointer"
                      >
                        Assign Staff Role
                      </button>
                    </div>
                    {platformStaff.length > 0 && (
                      <div className="text-xs space-y-1 pt-2 border-t border-slate-100">
                        <p className="font-semibold text-slate-500 uppercase text-[10px]">
                          Active Platform Staff Records ({platformStaff.length})
                        </p>
                        {platformStaff.map((s) => (
                          <div key={s.uid} className="font-mono text-navy-900">
                            {s.uid} → {s.role} ({s.active ? 'Active' : 'Disabled'})
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                )}

                <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <h2 className="font-display text-base font-bold text-navy-900">
                    Immutable Server Platform Audit Trail ({platformAuditLogs.length})
                  </h2>
                  {loadingGovernance ? (
                    <p className="text-xs text-slate-500">Loading server audit logs...</p>
                  ) : platformAuditLogs.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No platform admin mutations logged in Cloud Firestore yet.
                    </p>
                  ) : (
                    <div className="space-y-2 text-xs">
                      {platformAuditLogs.map((log) => (
                        <div key={log.logId} className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-semibold text-navy-900">
                              {log.action} · {log.targetId}
                            </span>
                            <span className="font-mono text-[11px] text-slate-500">
                              {log.actorEmail} ({log.actorPlatformRole}) ·{' '}
                              {new Date(log.createdAt).toLocaleString()}
                            </span>
                          </div>
                          <p className="text-slate-600 mt-1">{log.details}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </>
            )}
          </div>
        )}

        {/* ================= TAB 9: SUBSCRIPTIONS, PLANS & USAGE METERING ================= */}
        {activeTab === 'subscriptions' && (
          <PlatformBillingAdminTab onNotify={setFeedbackBanner} />
        )}
      </div>
    </div>
  );
}
