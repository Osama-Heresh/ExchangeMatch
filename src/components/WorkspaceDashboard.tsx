import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  ArrowRight,
  CloudUpload,
  Copy,
  Download,
  FileText,
  FolderPlus,
  History,
  Lock,
  MailWarning,
  MessageSquare,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { resendVerification } from '../lib/firebaseClient';
import { ApiClientError, saasApiClient } from '../services/apiClient';
import { scanLocalStorageForMigration } from '../services/cloudMigrationService';
import type { AiStrategyReport, PersistedPrepPlanSession } from '../types/ai';
import type { ProjectAssessment } from '../types/assessment';
import type { OrganizationBillingOverview } from '../types/billing';
import type { AppView } from '../types/exchange';
import type { CostCalculationInput, TimelineCalculationInput } from '../types/intelligence';
import type {
  AiUsageRecord,
  ProjectActivityItem,
  ProjectComment,
  WorkspaceDocumentCategory,
  WorkspaceDocumentRecord,
  WorkspaceProject,
} from '../types/saas';
import { MigrationModal } from './MigrationModal';
import { OnboardingWizard } from './OnboardingWizard';

interface WorkspaceDashboardProps {
  currentAssessment: ProjectAssessment;
  currentStep: number;
  hasCompletedAssessment: boolean;
  shortlistedIds: string[];
  compareIds: string[];
  costInput: CostCalculationInput;
  timelineInput: TimelineCalculationInput;
  prepPlanSession: PersistedPrepPlanSession;
  strategyReports: AiStrategyReport[];
  activeCloudProjectId: string | null;
  onSelectCloudProject: (project: WorkspaceProject | null) => void;
  onLoadProjectIntoLocalTools: (project: WorkspaceProject) => void;
  onNavigate: (view: AppView) => void;
}

export function WorkspaceDashboard({
  currentAssessment,
  currentStep,
  hasCompletedAssessment,
  shortlistedIds,
  compareIds,
  costInput,
  timelineInput,
  prepPlanSession,
  strategyReports,
  activeCloudProjectId,
  onSelectCloudProject,
  onLoadProjectIntoLocalTools,
  onNavigate,
}: WorkspaceDashboardProps) {
  const {
    authReady,
    firebaseUser,
    userProfile,
    organizations,
    activeOrganization,
    activeOrgId,
    activeOrgRole,
    activeOrgCapabilities,
    pendingInvitations,
    bootstrapError,
    setActiveOrgId,
    refreshSession,
  } = useAuth();

  const [projects, setProjects] = useState<WorkspaceProject[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [projectStatusFilter, setProjectStatusFilter] = useState<'active' | 'archived'>('active');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(activeCloudProjectId);

  const [comments, setComments] = useState<ProjectComment[]>([]);
  const [activity, setActivity] = useState<ProjectActivityItem[]>([]);
  const [documents, setDocuments] = useState<WorkspaceDocumentRecord[]>([]);
  const [aiUsageLogs, setAiUsageLogs] = useState<AiUsageRecord[]>([]);
  const [billingOverview, setBillingOverview] = useState<OrganizationBillingOverview | null>(null);

  const [showCreateProject, setShowCreateProject] = useState(false);
  const [newProjName, setNewProjName] = useState('');
  const [newProjSymbol, setNewProjSymbol] = useState('');
  const [newProjCategory, setNewProjCategory] = useState('defi');
  const [newProjDesc, setNewProjDesc] = useState('');

  const [commentDraft, setCommentDraft] = useState('');
  const [docCategory, setDocCategory] = useState<WorkspaceDocumentCategory>('whitepaper');
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [showMigrationModal, setShowMigrationModal] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
    showUpgradeAction?: boolean;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const localMigrationSnapshot = useMemo(() => scanLocalStorageForMigration(), []);

  const loadWorkspaceData = useCallback(async (orgId: string) => {
    setLoadingProjects(true);
    try {
      const [projRes, aiRes, billingRes] = await Promise.all([
        saasApiClient.listProjects(orgId),
        saasApiClient.getOrganizationAiUsage(orgId).catch(() => ({ logs: [] })),
        saasApiClient.getOrganizationSubscription(orgId).catch(() => null),
      ]);
      setProjects(projRes.projects);
      setAiUsageLogs(aiRes.logs);
      setBillingOverview(billingRes);
      setSelectedProjectId((prev) => {
        if (prev && projRes.projects.some((p) => p.projectId === prev)) return prev;
        return projRes.projects[0]?.projectId ?? null;
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to load workspace projects.',
      });
    } finally {
      setLoadingProjects(false);
    }
  }, []);

  useEffect(() => {
    if (firebaseUser && activeOrgId) {
      void loadWorkspaceData(activeOrgId);
    }
  }, [firebaseUser, activeOrgId, loadWorkspaceData]);

  const selectedProject = useMemo(
    () => projects.find((p) => p.projectId === selectedProjectId) ?? null,
    [projects, selectedProjectId]
  );

  const loadProjectDetails = useCallback(async (orgId: string, projectId: string) => {
    try {
      const [cRes, aRes, dRes] = await Promise.all([
        saasApiClient.listProjectComments(orgId, projectId),
        saasApiClient.listProjectActivity(orgId, projectId),
        saasApiClient.listDocuments(orgId, projectId),
      ]);
      setComments(cRes.comments);
      setActivity(aRes.activity);
      setDocuments(dRes.documents);
    } catch {
      // Errors surfaced at workspace level when needed
    }
  }, []);

  useEffect(() => {
    if (activeOrgId && selectedProjectId) {
      void loadProjectDetails(activeOrgId, selectedProjectId);
      onSelectCloudProject(selectedProject);
    } else {
      setComments([]);
      setActivity([]);
      setDocuments([]);
    }
  }, [activeOrgId, selectedProjectId, selectedProject, loadProjectDetails, onSelectCloudProject]);

  if (!authReady) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center text-sm text-slate-600">
        Initializing authenticated workspace...
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <div className="bg-slate-50 min-h-[calc(100vh-8rem)] py-14 px-4">
        <div className="max-w-2xl mx-auto bg-white border border-slate-200 rounded-xl p-8 text-center space-y-5">
          <Lock className="w-10 h-10 text-navy-900 mx-auto" aria-hidden="true" />
          <h1 className="font-display text-2xl font-bold text-navy-900">
            Sign In Required for Cloud Workspaces
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Multi-tenant organization workspaces, cloud project storage, private file vaults, and team collaboration require Firebase Authentication. Public venue research remains accessible without signing in.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'auth', mode: 'login' })}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg cursor-pointer"
            >
              Sign In or Create Account
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'explorer' })}
              className="px-5 py-2.5 text-sm font-semibold text-navy-900 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              Browse Exchange Explorer
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (userProfile && !userProfile.onboardingCompleted && !userProfile.onboardingSkipped) {
    return <OnboardingWizard onComplete={() => void refreshSession()} />;
  }

  const visibleProjects = projects.filter((p) => p.status === projectStatusFilter);

  const handleCreateProject = async () => {
    if (!activeOrgId || !newProjName.trim()) return;
    setFeedback(null);
    try {
      const { project } = await saasApiClient.createProject(activeOrgId, {
        name: newProjName.trim(),
        tokenSymbol: newProjSymbol.trim(),
        assetCategory: newProjCategory,
        description: newProjDesc.trim(),
      });
      setProjects((prev) => [project, ...prev]);
      setSelectedProjectId(project.projectId);
      setShowCreateProject(false);
      setNewProjName('');
      setNewProjSymbol('');
      setNewProjDesc('');
      setFeedback({ type: 'success', text: `Created cloud project "${project.name}".` });
      void saasApiClient
        .getOrganizationSubscription(activeOrgId)
        .then(setBillingOverview)
        .catch(() => null);
    } catch (err) {
      const isEntitlementError =
        err instanceof ApiClientError &&
        (err.code === 'ENTITLEMENT_QUOTA_EXCEEDED' ||
          err.code === 'ENTITLEMENT_FEATURE_LOCKED' ||
          err.code === 'SUBSCRIPTION_SUSPENDED');
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to create project.',
        showUpgradeAction: isEntitlementError,
      });
    }
  };

  const handleSyncLocalToolsToProject = async () => {
    if (!activeOrgId || !selectedProject) return;
    setFeedback(null);
    try {
      const { project } = await saasApiClient.updateProject(
        activeOrgId,
        selectedProject.projectId,
        {
          assessment: currentAssessment,
          assessmentStep: currentStep,
          hasCompletedAssessment,
          shortlistedIds,
          compareIds,
          costInput,
          timelineInput,
          prepPlanSession,
          strategyReports,
        }
      );
      setProjects((prev) =>
        prev.map((p) => (p.projectId === project.projectId ? project : p))
      );
      await loadProjectDetails(activeOrgId, project.projectId);
      setFeedback({
        type: 'success',
        text: `Saved current Assessment, Cost/Timeline models, Prep Plan, and Strategy Reports to "${project.name}".`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to save workspace state.',
      });
    }
  };

  const handleProjectAction = async (
    project: WorkspaceProject,
    action: 'archive' | 'reopen' | 'duplicate' | 'delete'
  ) => {
    if (!activeOrgId) return;
    setFeedback(null);
    try {
      const res = await saasApiClient.projectAction(activeOrgId, project.projectId, action);
      if (action === 'delete' && res.deleted) {
        setProjects((prev) => prev.filter((p) => p.projectId !== project.projectId));
        if (selectedProjectId === project.projectId) setSelectedProjectId(null);
      } else if (res.project) {
        if (action === 'duplicate') {
          setProjects((prev) => [res.project!, ...prev]);
          setSelectedProjectId(res.project.projectId);
        } else {
          setProjects((prev) =>
            prev.map((p) => (p.projectId === res.project!.projectId ? res.project! : p))
          );
        }
      }
      setFeedback({ type: 'success', text: `Project action "${action}" completed.` });
      void saasApiClient
        .getOrganizationSubscription(activeOrgId)
        .then(setBillingOverview)
        .catch(() => null);
    } catch (err) {
      const isEntitlementError =
        err instanceof ApiClientError &&
        (err.code === 'ENTITLEMENT_QUOTA_EXCEEDED' ||
          err.code === 'ENTITLEMENT_FEATURE_LOCKED' ||
          err.code === 'SUBSCRIPTION_SUSPENDED');
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Action failed.',
        showUpgradeAction: isEntitlementError,
      });
    }
  };

  const handleAddComment = async () => {
    if (!activeOrgId || !selectedProject || !commentDraft.trim()) return;
    try {
      const { comment } = await saasApiClient.addProjectComment(
        activeOrgId,
        selectedProject.projectId,
        commentDraft.trim()
      );
      setComments((prev) => [comment, ...prev]);
      setCommentDraft('');
      void loadProjectDetails(activeOrgId, selectedProject.projectId);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to post comment.',
      });
    }
  };

  const handleUploadDoc = async (file: File | undefined) => {
    if (!file || !activeOrgId || !selectedProject) return;
    setUploadingDoc(true);
    setFeedback(null);
    try {
      const { document } = await saasApiClient.uploadDocument(
        activeOrgId,
        selectedProject.projectId,
        file,
        docCategory
      );
      setDocuments((prev) => [document, ...prev]);
      setFeedback({
        type: 'success',
        text: `Uploaded private file "${document.fileName}" to tenant storage.`,
      });
      void loadProjectDetails(activeOrgId, selectedProject.projectId);
      void saasApiClient
        .getOrganizationSubscription(activeOrgId)
        .then(setBillingOverview)
        .catch(() => null);
    } catch (err) {
      const isEntitlementError =
        err instanceof ApiClientError &&
        (err.code === 'ENTITLEMENT_QUOTA_EXCEEDED' ||
          err.code === 'ENTITLEMENT_FEATURE_LOCKED' ||
          err.code === 'SUBSCRIPTION_SUSPENDED');
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'File upload failed.',
        showUpgradeAction: isEntitlementError,
      });
    } finally {
      setUploadingDoc(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDownloadDoc = async (docItem: WorkspaceDocumentRecord) => {
    if (!activeOrgId || !selectedProject) return;
    try {
      const blob = await saasApiClient.downloadDocumentBlob(
        activeOrgId,
        selectedProject.projectId,
        docItem.docId
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = docItem.fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Download failed.',
      });
    }
  };

  const handleResendVerification = async () => {
    try {
      await resendVerification();
      setFeedback({
        type: 'success',
        text: 'Verification email resent. After clicking the link in your inbox, sign out and back in (or refresh) to update verification status.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to resend verification email.',
      });
    }
  };

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-8rem)] pb-16">
      {/* Workspace Header */}
      <div className="bg-navy-950 text-white border-b border-navy-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-emerald-400">
                Multi-Tenant Cloud Workspace · Role: {activeOrgRole || 'Loading...'}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mt-1">
                {activeOrganization?.organization.name || 'My ExchangeMatch Workspace'}
              </h1>
              <p className="text-sm text-slate-300 mt-1">
                Manage listing projects, collaborate with your organization team, store private documents, and persist AI strategy research.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {organizations.length > 0 && (
                <select
                  aria-label="Switch workspace organization"
                  value={activeOrgId || ''}
                  onChange={(e) => setActiveOrgId(e.target.value)}
                  className="px-3 py-2 text-xs font-semibold bg-navy-900 border border-navy-700 rounded-lg text-white"
                >
                  {organizations.map((org) => (
                    <option key={org.organization.orgId} value={org.organization.orgId}>
                      {org.organization.name} ({org.myRole})
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                onClick={() => onNavigate({ page: 'billing' })}
                className="px-3.5 py-2 text-xs font-semibold bg-navy-900 hover:bg-navy-800 border border-navy-700 rounded-lg cursor-pointer"
              >
                Plan &amp; Quotas
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'organization' })}
                className="px-3.5 py-2 text-xs font-semibold bg-navy-900 hover:bg-navy-800 border border-navy-700 rounded-lg cursor-pointer"
              >
                Org &amp; Team Settings
              </button>
              {activeOrgCapabilities.canCreateProjects && (
                <button
                  type="button"
                  onClick={() => setShowCreateProject((p) => !p)}
                  className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <FolderPlus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>New Project</span>
                </button>
              )}
            </div>
          </div>

          {/* KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            <div className="bg-navy-900 border border-navy-800 rounded-lg p-3.5">
              <p className="text-[11px] text-slate-400">Active Projects</p>
              <p className="font-display text-xl font-bold mt-0.5 tabular-nums">
                {projects.filter((p) => p.status === 'active').length}
              </p>
            </div>
            <div className="bg-navy-900 border border-navy-800 rounded-lg p-3.5">
              <p className="text-[11px] text-slate-400">Team Members</p>
              <p className="font-display text-xl font-bold mt-0.5 tabular-nums">
                {activeOrganization?.memberCount ?? 1}
              </p>
            </div>
            <div className="bg-navy-900 border border-navy-800 rounded-lg p-3.5">
              <p className="text-[11px] text-slate-400">Pending Invitations</p>
              <p className="font-display text-xl font-bold mt-0.5 tabular-nums text-emerald-400">
                {pendingInvitations.length}
              </p>
            </div>
            <div className="bg-navy-900 border border-navy-800 rounded-lg p-3.5">
              <p className="text-[11px] text-slate-400">Org AI Runs Logged</p>
              <p className="font-display text-xl font-bold mt-0.5 tabular-nums">
                {aiUsageLogs.length}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {billingOverview && (
          <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-navy-900">
                Subscription Plan: {billingOverview.effectiveEntitlements.basePlan.name} ·{' '}
                <span className="capitalize text-emerald-700">
                  {billingOverview.effectiveEntitlements.effectiveStatus.replace('_', ' ')}
                </span>
              </p>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-600 tabular-nums">
                <span>
                  Projects: {billingOverview.usage.activeProjectsCount} /{' '}
                  {billingOverview.effectiveEntitlements.quotas.maxActiveProjects}
                </span>
                <span>
                  Seats: {billingOverview.usage.seatsUsedCount} /{' '}
                  {billingOverview.effectiveEntitlements.quotas.maxSeats}
                </span>
                <span>
                  Monthly AI: {billingOverview.usage.aiRequestsUsed} /{' '}
                  {billingOverview.effectiveEntitlements.quotas.maxMonthlyAiRequests}
                </span>
                <span>
                  Monthly Exports: {billingOverview.usage.exportsUsed} /{' '}
                  {billingOverview.effectiveEntitlements.quotas.maxMonthlyExports}
                </span>
                <span>
                  Vault Storage:{' '}
                  {(billingOverview.usage.storageUsedBytes / (1024 * 1024)).toFixed(1)} /{' '}
                  {billingOverview.effectiveEntitlements.quotas.maxStorageMb} MB
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate({ page: 'billing' })}
                className="px-3.5 py-2 text-xs font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-lg cursor-pointer"
              >
                Manage Plan &amp; Quotas
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'pricing' })}
                className="px-3.5 py-2 text-xs font-semibold text-navy-900 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
              >
                Compare Plans
              </button>
            </div>
          </section>
        )}

        {bootstrapError && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900">
            <strong>Workspace Sync Notice:</strong> {bootstrapError}
          </div>
        )}

        {firebaseUser && !firebaseUser.emailVerified && (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <MailWarning className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-semibold">Verify your email address to unlock all cloud write and invitation actions</p>
                <p className="text-amber-800">Signed in as {firebaseUser.email}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void handleResendVerification()}
              className="px-3.5 py-1.5 font-semibold bg-amber-900 text-white rounded-lg cursor-pointer"
            >
              Resend Verification Email
            </button>
          </div>
        )}

        {localMigrationSnapshot.totalItemsDetected > 0 && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-xs text-emerald-950 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <CloudUpload className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-semibold">
                  {localMigrationSnapshot.totalItemsDetected} browser-local project dataset(s) detected
                </p>
                <p className="text-emerald-800">
                  Import your Phase 2.1–2.4 assessments, calculators, preparation plans, and strategy reports safely into Cloud Firestore.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowMigrationModal(true)}
              className="px-4 py-2 font-semibold bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg cursor-pointer shrink-0"
            >
              Review &amp; Migrate to Cloud
            </button>
          </div>
        )}

        {feedback && (
          <div
            role="status"
            className={`p-3.5 rounded-xl border text-xs font-medium flex flex-wrap items-center justify-between gap-3 ${
              feedback.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-900'
                : 'bg-emerald-50 border-emerald-200 text-emerald-900'
            }`}
          >
            <span>{feedback.text}</span>
            {feedback.showUpgradeAction && (
              <button
                type="button"
                onClick={() => onNavigate({ page: 'billing' })}
                className="px-3 py-1.5 font-semibold bg-navy-900 text-white hover:bg-navy-800 rounded-lg cursor-pointer shrink-0"
              >
                Manage Plan &amp; Quotas
              </button>
            )}
          </div>
        )}

        {showCreateProject && (
          <div className="bg-white border border-emerald-300 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-navy-900">
              Create New Cloud Project
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <input
                type="text"
                value={newProjName}
                onChange={(e) => setNewProjName(e.target.value)}
                placeholder="Project name (e.g., Meridian Protocol)"
                className="px-3 py-2 border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                value={newProjSymbol}
                onChange={(e) => setNewProjSymbol(e.target.value)}
                placeholder="Token symbol (e.g., MRDN)"
                className="px-3 py-2 border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                value={newProjCategory}
                onChange={(e) => setNewProjCategory(e.target.value)}
                placeholder="Asset category (defi, layer-1, nft...)"
                className="px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <textarea
              rows={2}
              value={newProjDesc}
              onChange={(e) => setNewProjDesc(e.target.value)}
              placeholder="Project summary or exchange listing objectives..."
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreateProject(false)}
                className="px-3 py-1.5 text-xs font-semibold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleCreateProject()}
                className="px-4 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg cursor-pointer"
              >
                Save Project
              </button>
            </div>
          </div>
        )}

        {/* Main Workspace Split Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Rail: Projects List */}
          <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-navy-900">
                Projects ({visibleProjects.length})
              </h2>
              <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setProjectStatusFilter('active')}
                  className={`px-2.5 py-1 rounded cursor-pointer ${
                    projectStatusFilter === 'active'
                      ? 'bg-navy-900 text-white'
                      : 'text-slate-600'
                  }`}
                >
                  Active
                </button>
                <button
                  type="button"
                  onClick={() => setProjectStatusFilter('archived')}
                  className={`px-2.5 py-1 rounded cursor-pointer ${
                    projectStatusFilter === 'archived'
                      ? 'bg-navy-900 text-white'
                      : 'text-slate-600'
                  }`}
                >
                  Archived
                </button>
              </div>
            </div>

            {loadingProjects ? (
              <p className="text-xs text-slate-500 py-4">Loading workspace projects...</p>
            ) : visibleProjects.length === 0 ? (
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-2">
                <p>No {projectStatusFilter} projects in this workspace yet.</p>
                {activeOrgCapabilities.canCreateProjects && projectStatusFilter === 'active' && (
                  <button
                    type="button"
                    onClick={() => setShowCreateProject(true)}
                    className="text-emerald-700 font-semibold hover:underline cursor-pointer"
                  >
                    + Create your first project
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                {visibleProjects.map((proj) => {
                  const active = proj.projectId === selectedProjectId;
                  return (
                    <button
                      key={proj.projectId}
                      type="button"
                      onClick={() => setSelectedProjectId(proj.projectId)}
                      className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                        active
                          ? 'bg-emerald-50 border-emerald-400'
                          : 'bg-white border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-display text-sm font-bold text-navy-900 truncate">
                          {proj.name}
                        </p>
                        {proj.tokenSymbol && (
                          <span className="font-mono text-[11px] font-semibold text-emerald-700">
                            ${proj.tokenSymbol}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">
                        {proj.hasCompletedAssessment ? 'Assessment Ready' : 'Draft'} ·{' '}
                        {proj.shortlistedIds.length} shortlisted · {proj.strategyReports.length} reports
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </aside>

          {/* Right Pane: Selected Project Hub */}
          <div className="lg:col-span-8 space-y-6">
            {!selectedProject ? (
              <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-600">
                Select or create a project on the left to manage assessments, private due-diligence files, team notes, and activity logs.
              </div>
            ) : (
              <>
                {/* Project Overview Card */}
                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="font-display text-xl font-bold text-navy-900">
                          {selectedProject.name}
                        </h2>
                        {selectedProject.tokenSymbol && (
                          <span className="px-2 py-0.5 font-mono text-xs font-semibold bg-slate-100 text-navy-900 rounded">
                            {selectedProject.tokenSymbol}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 mt-1">
                        {selectedProject.description || 'No description added yet.'}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {activeOrgCapabilities.canEditProjects && (
                        <button
                          type="button"
                          onClick={() => void handleSyncLocalToolsToProject()}
                          className="px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg cursor-pointer"
                        >
                          Save Browser Session Here
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          onLoadProjectIntoLocalTools(selectedProject);
                          setFeedback({
                            type: 'success',
                            text: `Loaded "${selectedProject.name}" into ExchangeMatch interactive tools.`,
                          });
                        }}
                        className="px-3.5 py-2 text-xs font-semibold text-navy-900 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                      >
                        Load Into Tools
                      </button>
                    </div>
                  </div>

                  {/* Quick Deep-Links */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-slate-100 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        onLoadProjectIntoLocalTools(selectedProject);
                        onNavigate({ page: 'find-exchange' });
                      }}
                      className="p-2.5 rounded-lg bg-slate-50 hover:bg-emerald-50 border border-slate-200 text-left cursor-pointer"
                    >
                      <p className="font-semibold text-navy-900">Assessment</p>
                      <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                        <span>Open Wizard</span>
                        <ArrowRight className="w-3 h-3" aria-hidden="true" />
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onLoadProjectIntoLocalTools(selectedProject);
                        onNavigate({ page: 'cost-calculator' });
                      }}
                      className="p-2.5 rounded-lg bg-slate-50 hover:bg-emerald-50 border border-slate-200 text-left cursor-pointer"
                    >
                      <p className="font-semibold text-navy-900">Cost Model</p>
                      <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                        <span>Calculator</span>
                        <ArrowRight className="w-3 h-3" aria-hidden="true" />
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onLoadProjectIntoLocalTools(selectedProject);
                        onNavigate({ page: 'timeline-intelligence' });
                      }}
                      className="p-2.5 rounded-lg bg-slate-50 hover:bg-emerald-50 border border-slate-200 text-left cursor-pointer"
                    >
                      <p className="font-semibold text-navy-900">Timeline Model</p>
                      <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                        <span>Milestones</span>
                        <ArrowRight className="w-3 h-3" aria-hidden="true" />
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onLoadProjectIntoLocalTools(selectedProject);
                        onNavigate({ page: 'preparation-advisor' });
                      }}
                      className="p-2.5 rounded-lg bg-slate-50 hover:bg-emerald-50 border border-slate-200 text-left cursor-pointer"
                    >
                      <p className="font-semibold text-navy-900">Prep Advisor</p>
                      <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                        <span>Checklist &amp; Plan</span>
                        <ArrowRight className="w-3 h-3" aria-hidden="true" />
                      </p>
                    </button>
                  </div>

                  {/* Project Lifecycle Controls */}
                  {activeOrgCapabilities.canDeleteOrArchiveProjects && (
                    <div className="flex flex-wrap items-center gap-2 pt-2 text-xs">
                      <button
                        type="button"
                        onClick={() => void handleProjectAction(selectedProject, 'duplicate')}
                        className="px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-50 rounded-md inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Duplicate</span>
                      </button>
                      {selectedProject.status === 'active' ? (
                        <button
                          type="button"
                          onClick={() => void handleProjectAction(selectedProject, 'archive')}
                          className="px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-50 rounded-md inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Archive</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void handleProjectAction(selectedProject, 'reopen')}
                          className="px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-50 rounded-md inline-flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Reopen</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleProjectAction(selectedProject, 'delete')}
                        className="px-3 py-1.5 bg-rose-50 text-rose-800 border border-rose-200 hover:bg-rose-100 rounded-md inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Private Document Vault */}
                <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="font-display text-base font-bold text-navy-900 flex items-center gap-2">
                        <FileText className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                        <span>Private Organization Document Vault</span>
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Tenant-isolated Firebase Storage files (PDF, DOCX, TXT, MD, CSV, PNG, JPEG · Max 10 MB). Served only via authenticated membership check.
                      </p>
                    </div>
                    {activeOrgCapabilities.canUploadDocuments && (
                      <div className="flex items-center gap-2">
                        <select
                          aria-label="Document category"
                          value={docCategory}
                          onChange={(e) => setDocCategory(e.target.value as WorkspaceDocumentCategory)}
                          className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                        >
                          <option value="whitepaper">Whitepaper</option>
                          <option value="tokenomics">Tokenomics</option>
                          <option value="audit">Security Audit</option>
                          <option value="legal">Legal Memo</option>
                          <option value="exchange-submission">Exchange Submission</option>
                          <option value="other">Other</option>
                        </select>
                        <button
                          type="button"
                          disabled={uploadingDoc}
                          onClick={() => fileInputRef.current?.click()}
                          className="px-3.5 py-1.5 text-xs font-semibold text-white bg-navy-900 hover:bg-navy-800 disabled:bg-slate-300 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <UploadCloud className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{uploadingDoc ? 'Uploading...' : 'Upload File'}</span>
                        </button>
                        <input
                          ref={fileInputRef}
                          type="file"
                          className="hidden"
                          accept=".pdf,.txt,.md,.csv,.json,.docx,.png,.jpg,.jpeg"
                          onChange={(e) => void handleUploadDoc(e.target.files?.[0])}
                        />
                      </div>
                    )}
                  </div>

                  {documents.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No private files uploaded for this project yet.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg text-xs">
                      {documents.map((d) => (
                        <div key={d.docId} className="p-3 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="font-semibold text-navy-900 truncate">{d.fileName}</p>
                            <p className="text-slate-500">
                              {d.category} · {Math.max(1, Math.round(d.sizeBytes / 1024))} KB · Uploaded by {d.uploadedByName}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => void handleDownloadDoc(d)}
                              className="px-2.5 py-1 font-semibold text-navy-900 bg-slate-100 hover:bg-slate-200 rounded inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Download className="w-3 h-3" aria-hidden="true" />
                              <span>Download</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Notes & Activity Split */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                    <h3 className="font-display text-base font-bold text-navy-900 flex items-center gap-2">
                      <MessageSquare className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                      <span>Team Notes ({comments.length})</span>
                    </h3>
                    {activeOrgCapabilities.canComment && (
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={commentDraft}
                          onChange={(e) => setCommentDraft(e.target.value)}
                          placeholder="Add due-diligence note for team..."
                          className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg"
                        />
                        <button
                          type="button"
                          onClick={() => void handleAddComment()}
                          className="px-3 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Post</span>
                        </button>
                      </div>
                    )}
                    <div className="space-y-2.5 max-h-60 overflow-y-auto">
                      {comments.length === 0 ? (
                        <p className="text-xs text-slate-500">No notes yet.</p>
                      ) : (
                        comments.map((c) => (
                          <div key={c.commentId} className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                            <div className="flex items-center justify-between text-[11px] text-slate-500">
                              <strong className="text-navy-900">{c.authorName}</strong>
                              <span>{new Date(c.createdAt).toLocaleDateString()}</span>
                            </div>
                            <p className="text-slate-700 mt-1">{c.body}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </section>

                  <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                    <h3 className="font-display text-base font-bold text-navy-900 flex items-center gap-2">
                      <History className="w-4 h-4 text-navy-900" aria-hidden="true" />
                      <span>Project Activity Feed</span>
                    </h3>
                    <div className="space-y-2 max-h-72 overflow-y-auto text-xs">
                      {activity.length === 0 ? (
                        <p className="text-slate-500">No recent activity recorded.</p>
                      ) : (
                        activity.map((act) => (
                          <div key={act.activityId} className="p-2.5 rounded-lg border border-slate-200">
                            <p className="font-medium text-navy-900">{act.summary}</p>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              {act.actorName} · {new Date(act.createdAt).toLocaleString()}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  </section>
                </div>

                {/* Org AI Usage Log */}
                {aiUsageLogs.length > 0 && (
                  <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                    <h3 className="font-display text-base font-bold text-navy-900 flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                      <span>Organization AI Usage History ({aiUsageLogs.length})</span>
                    </h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500">
                            <th className="py-2 pr-4">Task</th>
                            <th className="py-2 pr-4">Model</th>
                            <th className="py-2 pr-4 text-right">Tokens</th>
                            <th className="py-2 pr-4">Cached</th>
                            <th className="py-2">Timestamp</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 tabular-nums">
                          {aiUsageLogs.slice(0, 12).map((u) => (
                            <tr key={u.usageId}>
                              <td className="py-2 pr-4 font-semibold text-navy-900">{u.taskKind}</td>
                              <td className="py-2 pr-4 font-mono text-slate-600">{u.model}</td>
                              <td className="py-2 pr-4 text-right font-mono">{u.totalTokens}</td>
                              <td className="py-2 pr-4">{u.cached ? 'Cached' : 'Live'}</td>
                              <td className="py-2 text-slate-500">
                                {new Date(u.createdAt).toLocaleString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {showMigrationModal && (
        <MigrationModal
          onClose={() => setShowMigrationModal(false)}
          onMigrated={() => {
            if (activeOrgId) void loadWorkspaceData(activeOrgId);
          }}
        />
      )}
    </div>
  );
}
