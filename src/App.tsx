import { useCallback, useEffect, useMemo, useState } from 'react';
import { AccountSettingsView } from './components/AccountSettingsView';
import { AcademyView } from './components/AcademyView';
import { AdminConsole } from './components/AdminConsole';
import { AuthView } from './components/AuthView';
import { CheckoutView } from './components/CheckoutView';
import { PlatformBusinessControlCenter } from './components/PlatformBusinessControlCenter';
import { CompareTray } from './components/CompareTray';
import { ExchangeCompare } from './components/ExchangeCompare';
import { ExchangeExplorer } from './components/ExchangeExplorer';
import { ExchangeProfile } from './components/ExchangeProfile';
import { FindMyExchangeWizard } from './components/FindMyExchangeWizard';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HomePage } from './components/HomePage';
import { IntelligenceAssistant } from './components/IntelligenceAssistant';
import { LegalDocsView } from './components/LegalDocsView';
import { ListingCostCalculator } from './components/ListingCostCalculator';
import { ListingPreparationAdvisor } from './components/ListingPreparationAdvisor';
import { ListingTimelineIntelligence } from './components/ListingTimelineIntelligence';
import { MatchingResultsDashboard } from './components/MatchingResultsDashboard';
import { MethodologyView } from './components/MethodologyView';
import { OrganizationBillingView } from './components/OrganizationBillingView';
import { OrganizationSettingsView } from './components/OrganizationSettingsView';
import { PricingPlansView } from './components/PricingPlansView';
import { WorkspaceDashboard } from './components/WorkspaceDashboard';
import { getExchangeById } from './data/exchanges';
import { runMatchingAssessment } from './engine/matchingEngine';
import { aiPlanStorage } from './services/ai/aiPlanStorage';
import {
  assessmentStorage,
  createEmptyAssessment,
  createSampleAssessment,
} from './services/assessmentStorage';
import {
  createDefaultCostInput,
  createDefaultIntelligenceSession,
  createDefaultTimelineInput,
  intelligenceStorage,
} from './services/intelligenceStorage';
import { verificationStorage } from './services/verificationStorage';
import { ProjectAssessment } from './types/assessment';
import { AppView, VenueCategory } from './types/exchange';
import {
  CostCalculationInput,
  PersistedIntelligenceSession,
  TimelineCalculationInput,
} from './types/intelligence';
import type { WorkspaceProject } from './types/saas';
import { PersistedVerificationDataset } from './types/verification';

const MAX_COMPARE_VENUES = 5;

function parseHashToView(): AppView {
  if (typeof window === 'undefined') return { page: 'home' };
  const raw = window.location.hash.replace(/^#\/?/, '');
  if (!raw || raw === 'home') return { page: 'home' };
  if (raw === 'find-my-exchange') return { page: 'find-exchange' };
  if (raw === 'compare') return { page: 'compare' };
  if (raw === 'methodology') return { page: 'methodology' };
  if (raw === 'admin') return { page: 'admin' };
  if (raw === 'platform-dashboard') return { page: 'platform-dashboard' };
  if (raw === 'platform-customers') return { page: 'platform-customers' };
  if (raw === 'account') return { page: 'account' };
  if (raw === 'pricing') return { page: 'pricing' };
  if (raw === 'billing') return { page: 'billing' };
  if (raw.startsWith('checkout')) {
    const parts = raw.split('?');
    const params = new URLSearchParams(parts[1] || '');
    const planId = params.get('plan') || undefined;
    const interval =
      params.get('interval') === 'annual'
        ? 'annual'
        : params.get('interval') === 'monthly'
          ? 'monthly'
          : undefined;
    const sessionId = params.get('session') || undefined;
    return { page: 'checkout', planId, interval, sessionId };
  }
  if (raw === 'terms') return { page: 'terms' };
  if (raw === 'privacy') return { page: 'privacy' };
  if (raw.startsWith('academy')) {
    const parts = raw.split('?');
    const params = new URLSearchParams(parts[1] || '');
    const pathId = params.get('path') || undefined;
    const lessonId = params.get('lesson') || undefined;
    const rawTab = params.get('tab');
    const tab =
      rawTab === 'curriculum' ||
      rawTab === 'journeys' ||
      rawTab === 'tools' ||
      rawTab === 'glossary' ||
      rawTab === 'assistant'
        ? rawTab
        : undefined;
    return { page: 'academy', pathId, lessonId, tab };
  }
  if (raw.startsWith('workspace')) {
    const parts = raw.split('?');
    const params = new URLSearchParams(parts[1] || '');
    const projectId = params.get('project') || undefined;
    return { page: 'workspace', projectId };
  }
  if (raw.startsWith('organization')) {
    const parts = raw.split('?');
    const params = new URLSearchParams(parts[1] || '');
    const inviteToken = params.get('invite') || undefined;
    return { page: 'organization', inviteToken };
  }
  if (raw.startsWith('auth')) {
    const parts = raw.split('?');
    const params = new URLSearchParams(parts[1] || '');
    const rawMode = params.get('mode');
    const mode =
      rawMode === 'register' || rawMode === 'reset' || rawMode === 'login'
        ? rawMode
        : 'login';
    const inviteToken = params.get('invite') || undefined;
    return { page: 'auth', mode, inviteToken };
  }
  if (raw.startsWith('cost-calculator')) {
    const parts = raw.split('?');
    const params = new URLSearchParams(parts[1] || '');
    const exId = params.get('exchange') || undefined;
    return {
      page: 'cost-calculator',
      exchangeId: exId && getExchangeById(exId) ? exId : undefined,
    };
  }
  if (raw.startsWith('timeline-intelligence')) {
    const parts = raw.split('?');
    const params = new URLSearchParams(parts[1] || '');
    const exId = params.get('exchange') || undefined;
    return {
      page: 'timeline-intelligence',
      exchangeId: exId && getExchangeById(exId) ? exId : undefined,
    };
  }
  if (raw.startsWith('assistant')) {
    const parts = raw.split('?');
    const params = new URLSearchParams(parts[1] || '');
    const exId = params.get('exchange') || undefined;
    return {
      page: 'assistant',
      exchangeId: exId && getExchangeById(exId) ? exId : undefined,
    };
  }
  if (raw.startsWith('preparation-advisor')) {
    const parts = raw.split('?');
    const params = new URLSearchParams(parts[1] || '');
    const exId = params.get('exchange') || undefined;
    return {
      page: 'preparation-advisor',
      exchangeId: exId && getExchangeById(exId) ? exId : undefined,
    };
  }
  if (raw.startsWith('profile/')) {
    const exchangeId = decodeURIComponent(raw.slice('profile/'.length));
    if (getExchangeById(exchangeId)) {
      return { page: 'profile', exchangeId };
    }
  }
  if (raw.startsWith('explorer')) {
    const parts = raw.split('?');
    const params = new URLSearchParams(parts[1] || '');
    const cat = params.get('category');
    const q = params.get('q') || '';
    const initialCategory: 'ALL' | VenueCategory =
      cat === 'CEX' || cat === 'DEX' || cat === 'NFT' ? cat : 'ALL';
    return { page: 'explorer', initialCategory, initialSearch: q };
  }
  return { page: 'home' };
}

function viewToHash(view: AppView): string {
  switch (view.page) {
    case 'home':
      return '#home';
    case 'find-exchange':
      return '#find-my-exchange';
    case 'compare':
      return '#compare';
    case 'methodology':
      return '#methodology';
    case 'admin':
      return '#admin';
    case 'platform-dashboard':
      return '#platform-dashboard';
    case 'platform-customers':
      return '#platform-customers';
    case 'account':
      return '#account';
    case 'pricing':
      return '#pricing';
    case 'billing':
      return '#billing';
    case 'checkout': {
      const params = new URLSearchParams();
      if (view.planId) params.set('plan', view.planId);
      if (view.interval) params.set('interval', view.interval);
      if (view.sessionId) params.set('session', view.sessionId);
      const q = params.toString();
      return q ? `#checkout?${q}` : '#checkout';
    }
    case 'terms':
      return '#terms';
    case 'privacy':
      return '#privacy';
    case 'academy': {
      const params = new URLSearchParams();
      if (view.pathId) params.set('path', view.pathId);
      if (view.lessonId) params.set('lesson', view.lessonId);
      if (view.tab) params.set('tab', view.tab);
      const q = params.toString();
      return q ? `#academy?${q}` : '#academy';
    }
    case 'workspace':
      return view.projectId
        ? `#workspace?project=${encodeURIComponent(view.projectId)}`
        : '#workspace';
    case 'organization':
      return view.inviteToken
        ? `#organization?invite=${encodeURIComponent(view.inviteToken)}`
        : '#organization';
    case 'auth': {
      const params = new URLSearchParams();
      if (view.mode && view.mode !== 'login') params.set('mode', view.mode);
      if (view.inviteToken) params.set('invite', view.inviteToken);
      const q = params.toString();
      return q ? `#auth?${q}` : '#auth';
    }
    case 'cost-calculator':
      return view.exchangeId
        ? `#cost-calculator?exchange=${encodeURIComponent(view.exchangeId)}`
        : '#cost-calculator';
    case 'timeline-intelligence':
      return view.exchangeId
        ? `#timeline-intelligence?exchange=${encodeURIComponent(view.exchangeId)}`
        : '#timeline-intelligence';
    case 'assistant':
      return view.exchangeId
        ? `#assistant?exchange=${encodeURIComponent(view.exchangeId)}`
        : '#assistant';
    case 'preparation-advisor':
      return view.exchangeId
        ? `#preparation-advisor?exchange=${encodeURIComponent(view.exchangeId)}`
        : '#preparation-advisor';
    case 'profile':
      return `#profile/${encodeURIComponent(view.exchangeId)}`;
    case 'explorer': {
      const params = new URLSearchParams();
      if (view.initialCategory && view.initialCategory !== 'ALL') {
        params.set('category', view.initialCategory);
      }
      if (view.initialSearch) {
        params.set('q', view.initialSearch);
      }
      const query = params.toString();
      return query ? `#explorer?${query}` : '#explorer';
    }
  }
}

export default function App() {
  const [view, setView] = useState<AppView>(() => parseHashToView());
  const [selectedCompareIds, setSelectedCompareIds] = useState<string[]>([
    'coinbase-exchange',
    'uniswap',
    'opensea',
  ]);
  const [compareWarning, setCompareWarning] = useState<string | null>(null);
  const [activeCloudProjectId, setActiveCloudProjectId] = useState<string | null>(null);

  // Phase 2.1: Project Assessment & Shortlist session state
  const initialSession = useMemo(() => assessmentStorage.loadSession(), []);
  const [assessment, setAssessment] = useState<ProjectAssessment>(
    () => initialSession?.assessment ?? createEmptyAssessment()
  );
  const [assessmentStep, setAssessmentStep] = useState<number>(
    () => initialSession?.currentStep ?? 1
  );
  const [hasCompletedAssessment, setHasCompletedAssessment] = useState<boolean>(
    () => initialSession?.hasCompletedAssessment ?? false
  );
  const [shortlistedIds, setShortlistedIds] = useState<string[]>(
    () => initialSession?.shortlistedIds ?? []
  );

  // Phase 2.2: Cost & Timeline Intelligence session state
  const initialIntel = useMemo(() => intelligenceStorage.loadSession(), []);
  const [intelSession, setIntelSession] = useState<PersistedIntelligenceSession>(
    () => initialIntel ?? createDefaultIntelligenceSession()
  );

  // Phase 2.3: Field-Level Verification & Source Registry dataset
  const [verificationDataset, setVerificationDataset] = useState<PersistedVerificationDataset>(
    () => verificationStorage.loadDataset()
  );

  // Auto-persist Phase 2.1 assessment session
  useEffect(() => {
    assessmentStorage.saveSession({
      assessment,
      currentStep: assessmentStep,
      hasCompletedAssessment,
      shortlistedIds,
    });
  }, [assessment, assessmentStep, hasCompletedAssessment, shortlistedIds]);

  // Auto-persist Phase 2.2 intelligence session
  useEffect(() => {
    intelligenceStorage.saveSession(intelSession);
  }, [intelSession]);

  // Auto-persist Phase 2.3 verification dataset
  useEffect(() => {
    verificationStorage.saveDataset(verificationDataset);
  }, [verificationDataset]);

  // Sync deep-linked exchangeId when arriving via hash
  useEffect(() => {
    if (view.page === 'cost-calculator' && view.exchangeId) {
      setIntelSession((prev) =>
        prev.costInput.exchangeId === view.exchangeId
          ? prev
          : {
              ...prev,
              costInput: { ...prev.costInput, exchangeId: view.exchangeId! },
            }
      );
    } else if (view.page === 'timeline-intelligence' && view.exchangeId) {
      setIntelSession((prev) =>
        prev.timelineInput.exchangeId === view.exchangeId
          ? prev
          : {
              ...prev,
              timelineInput: { ...prev.timelineInput, exchangeId: view.exchangeId! },
            }
      );
    }
  }, [view]);

  const matchingSummary = useMemo(() => {
    if (!hasCompletedAssessment) return null;
    return runMatchingAssessment(assessment, verificationDataset);
  }, [assessment, hasCompletedAssessment, verificationDataset]);

  useEffect(() => {
    const onHashChange = () => {
      setView(parseHashToView());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = (nextView: AppView) => {
    setCompareWarning(null);
    if (nextView.page === 'cost-calculator' && nextView.exchangeId) {
      setIntelSession((prev) => ({
        ...prev,
        costInput: { ...prev.costInput, exchangeId: nextView.exchangeId! },
      }));
    } else if (nextView.page === 'timeline-intelligence' && nextView.exchangeId) {
      setIntelSession((prev) => ({
        ...prev,
        timelineInput: { ...prev.timelineInput, exchangeId: nextView.exchangeId! },
      }));
    }
    setView(nextView);
    const nextHash = viewToHash(nextView);
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleCompare = (exchangeId: string) => {
    setCompareWarning(null);
    setSelectedCompareIds((prev) => {
      if (prev.includes(exchangeId)) {
        return prev.filter((id) => id !== exchangeId);
      }
      if (prev.length >= MAX_COMPARE_VENUES) {
        setCompareWarning(
          `Maximum of ${MAX_COMPARE_VENUES} exchanges can be compared at once. Remove a venue before adding another.`
        );
        return prev;
      }
      return [...prev, exchangeId];
    });
  };

  const handleAddCompare = (exchangeId: string) => {
    setCompareWarning(null);
    setSelectedCompareIds((prev) => {
      if (prev.includes(exchangeId) || prev.length >= MAX_COMPARE_VENUES) return prev;
      return [...prev, exchangeId];
    });
  };

  const handleRemoveCompare = (exchangeId: string) => {
    setCompareWarning(null);
    setSelectedCompareIds((prev) => prev.filter((id) => id !== exchangeId));
  };

  const handleClearCompare = () => {
    setCompareWarning(null);
    setSelectedCompareIds([]);
  };

  const handleLoadPresetCompare = (exchangeIds: string[]) => {
    setCompareWarning(null);
    setSelectedCompareIds(exchangeIds.slice(0, MAX_COMPARE_VENUES));
    navigate({ page: 'compare' });
  };

  // Phase 2.1 Handlers
  const handleToggleShortlist = (exchangeId: string) => {
    setShortlistedIds((prev) =>
      prev.includes(exchangeId)
        ? prev.filter((id) => id !== exchangeId)
        : [...prev, exchangeId]
    );
  };

  const handleCompareShortlisted = () => {
    if (shortlistedIds.length < 2) return;
    handleLoadPresetCompare(shortlistedIds.slice(0, MAX_COMPARE_VENUES));
  };

  const handleSaveAssessmentProgress = () => {
    assessmentStorage.saveSession({
      assessment,
      currentStep: assessmentStep,
      hasCompletedAssessment,
      shortlistedIds,
    });
  };

  const handleLoadSampleProject = () => {
    setAssessment(createSampleAssessment());
    setAssessmentStep(1);
    setHasCompletedAssessment(false);
  };

  const handleResetAssessment = () => {
    assessmentStorage.clearSession();
    setAssessment(createEmptyAssessment());
    setAssessmentStep(1);
    setHasCompletedAssessment(false);
    setShortlistedIds([]);
  };

  const handleCompleteAssessment = () => {
    setHasCompletedAssessment(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEditAssessment = (step = 1) => {
    setHasCompletedAssessment(false);
    setAssessmentStep(step);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Phase 2.2 Handlers
  const handleUpdateCostInput = (next: CostCalculationInput) => {
    setIntelSession((prev) => ({
      ...prev,
      costInput: next,
    }));
  };

  const handleUpdateTimelineInput = (next: TimelineCalculationInput) => {
    setIntelSession((prev) => ({
      ...prev,
      timelineInput: next,
    }));
  };

  const handleResetCostCalculator = () => {
    setIntelSession((prev) => ({
      ...prev,
      costInput: createDefaultCostInput(prev.costInput.exchangeId),
    }));
  };

  const handleResetTimeline = () => {
    setIntelSession((prev) => ({
      ...prev,
      timelineInput: createDefaultTimelineInput(prev.timelineInput.exchangeId),
    }));
  };

  const handleUpdateCompareVenueIds = (ids: string[]) => {
    setSelectedCompareIds(ids.slice(0, MAX_COMPARE_VENUES));
  };

  const handleSelectCloudProject = useCallback((project: WorkspaceProject | null) => {
    setActiveCloudProjectId(project?.projectId ?? null);
  }, []);

  const handleLoadProjectIntoLocalTools = useCallback((project: WorkspaceProject) => {
    setActiveCloudProjectId(project.projectId);
    setAssessment(project.assessment ?? createEmptyAssessment());
    setAssessmentStep(project.assessmentStep || 1);
    setHasCompletedAssessment(Boolean(project.hasCompletedAssessment));
    setShortlistedIds(project.shortlistedIds || []);
    if (project.compareIds && project.compareIds.length > 0) {
      setSelectedCompareIds(project.compareIds.slice(0, MAX_COMPARE_VENUES));
    }
    setIntelSession((prev) => ({
      ...prev,
      costInput: project.costInput ?? prev.costInput,
      timelineInput: project.timelineInput ?? prev.timelineInput,
    }));
    if (project.prepPlanSession) {
      aiPlanStorage.savePrepPlan(project.prepPlanSession);
    }
    if (Array.isArray(project.strategyReports) && project.strategyReports.length > 0) {
      for (let i = project.strategyReports.length - 1; i >= 0; i -= 1) {
        aiPlanStorage.saveStrategyReport(project.strategyReports[i]);
      }
    }
  }, []);

  const currentPrepPlanSession = useMemo(() => aiPlanStorage.loadPrepPlan(), [view.page]);
  const currentStrategyReports = useMemo(() => aiPlanStorage.loadStrategyReports(), [view.page]);

  return (
    <div className="min-h-screen flex flex-col bg-surface-canvas text-slate-900">
      <Header
        currentView={view}
        compareCount={selectedCompareIds.length}
        onNavigate={navigate}
      />

      <main className="flex-1">
        {view.page === 'home' && (
          <HomePage
            selectedCompareIds={selectedCompareIds}
            onNavigate={navigate}
            onToggleCompare={handleToggleCompare}
            onLoadPresetCompare={handleLoadPresetCompare}
          />
        )}

        {view.page === 'explorer' && (
          <ExchangeExplorer
            initialCategory={view.initialCategory}
            initialSearch={view.initialSearch}
            selectedCompareIds={selectedCompareIds}
            maxCompareLimit={MAX_COMPARE_VENUES}
            compareWarning={compareWarning}
            verificationDataset={verificationDataset}
            onNavigate={navigate}
            onToggleCompare={handleToggleCompare}
          />
        )}

        {view.page === 'find-exchange' &&
          (!hasCompletedAssessment || !matchingSummary ? (
            <FindMyExchangeWizard
              assessment={assessment}
              currentStep={assessmentStep}
              onUpdateAssessment={setAssessment}
              onStepChange={setAssessmentStep}
              onSaveProgress={handleSaveAssessmentProgress}
              onLoadSample={handleLoadSampleProject}
              onResetWizard={handleResetAssessment}
              onCompleteAssessment={handleCompleteAssessment}
              onNavigate={navigate}
            />
          ) : (
            <MatchingResultsDashboard
              summary={matchingSummary}
              shortlistedIds={shortlistedIds}
              selectedCompareIds={selectedCompareIds}
              maxCompareLimit={MAX_COMPARE_VENUES}
              compareWarning={compareWarning}
              verificationDataset={verificationDataset}
              onToggleShortlist={handleToggleShortlist}
              onToggleCompare={handleToggleCompare}
              onCompareShortlisted={handleCompareShortlisted}
              onEditAssessment={handleEditAssessment}
              onRestartAssessment={handleResetAssessment}
              onNavigate={navigate}
            />
          ))}

        {view.page === 'cost-calculator' && (
          <ListingCostCalculator
            costInput={intelSession.costInput}
            assessment={assessment}
            hasCompletedAssessment={hasCompletedAssessment}
            compareVenueIds={selectedCompareIds}
            verificationDataset={verificationDataset}
            onUpdateInput={handleUpdateCostInput}
            onUpdateCompareIds={handleUpdateCompareVenueIds}
            onResetCalculator={handleResetCostCalculator}
            onNavigate={navigate}
          />
        )}

        {view.page === 'timeline-intelligence' && (
          <ListingTimelineIntelligence
            timelineInput={intelSession.timelineInput}
            assessment={assessment}
            hasCompletedAssessment={hasCompletedAssessment}
            compareVenueIds={selectedCompareIds}
            verificationDataset={verificationDataset}
            onUpdateInput={handleUpdateTimelineInput}
            onUpdateCompareIds={handleUpdateCompareVenueIds}
            onResetTimeline={handleResetTimeline}
            onNavigate={navigate}
          />
        )}

        {view.page === 'profile' && (
          <ExchangeProfile
            exchangeId={view.exchangeId}
            selectedCompareIds={selectedCompareIds}
            compareWarning={compareWarning}
            verificationDataset={verificationDataset}
            onNavigate={navigate}
            onToggleCompare={handleToggleCompare}
            onLoadPresetCompare={handleLoadPresetCompare}
          />
        )}

        {view.page === 'compare' && (
          <ExchangeCompare
            selectedCompareIds={selectedCompareIds}
            maxCompareLimit={MAX_COMPARE_VENUES}
            verificationDataset={verificationDataset}
            onNavigate={navigate}
            onRemoveCompare={handleRemoveCompare}
            onAddCompare={handleAddCompare}
            onClearCompare={handleClearCompare}
            onLoadPresetCompare={handleLoadPresetCompare}
          />
        )}

        {view.page === 'methodology' && <MethodologyView onNavigate={navigate} />}

        {view.page === 'assistant' && (
          <IntelligenceAssistant
            assessment={assessment}
            hasCompletedAssessment={hasCompletedAssessment}
            verificationDataset={verificationDataset}
            initialExchangeId={view.exchangeId}
            onNavigate={navigate}
          />
        )}

        {view.page === 'preparation-advisor' && (
          <ListingPreparationAdvisor
            assessment={assessment}
            hasCompletedAssessment={hasCompletedAssessment}
            verificationDataset={verificationDataset}
            initialExchangeId={view.exchangeId}
            onNavigate={navigate}
          />
        )}

        {view.page === 'admin' && (
          <AdminConsole
            dataset={verificationDataset}
            onUpdateDataset={setVerificationDataset}
            onResetDataset={() => setVerificationDataset(verificationStorage.resetDataset())}
            onNavigate={navigate}
          />
        )}

        {(view.page === 'platform-dashboard' || view.page === 'platform-customers') && (
          <PlatformBusinessControlCenter onNavigate={navigate} />
        )}

        {view.page === 'workspace' && (
          <WorkspaceDashboard
            currentAssessment={assessment}
            currentStep={assessmentStep}
            hasCompletedAssessment={hasCompletedAssessment}
            shortlistedIds={shortlistedIds}
            compareIds={selectedCompareIds}
            costInput={intelSession.costInput}
            timelineInput={intelSession.timelineInput}
            prepPlanSession={currentPrepPlanSession}
            strategyReports={currentStrategyReports}
            activeCloudProjectId={activeCloudProjectId}
            onSelectCloudProject={handleSelectCloudProject}
            onLoadProjectIntoLocalTools={handleLoadProjectIntoLocalTools}
            onNavigate={navigate}
          />
        )}

        {view.page === 'organization' && (
          <OrganizationSettingsView
            inviteTokenFromUrl={view.inviteToken}
            onNavigate={navigate}
          />
        )}

        {view.page === 'pricing' && <PricingPlansView onNavigate={navigate} />}

        {view.page === 'billing' && <OrganizationBillingView onNavigate={navigate} />}

        {view.page === 'checkout' && (
          <CheckoutView
            initialPlanId={view.planId}
            initialInterval={view.interval}
            initialSessionId={view.sessionId}
            onNavigate={navigate}
          />
        )}

        {view.page === 'account' && <AccountSettingsView onNavigate={navigate} />}

        {view.page === 'auth' && (
          <AuthView
            initialMode={view.mode}
            inviteToken={view.inviteToken}
            onNavigate={navigate}
          />
        )}

        {(view.page === 'terms' || view.page === 'privacy') && (
          <LegalDocsView docType={view.page} onNavigate={navigate} />
        )}

        {view.page === 'academy' && (
          <AcademyView
            initialPathId={view.pathId}
            initialLessonId={view.lessonId}
            initialTab={view.tab}
            onNavigate={navigate}
          />
        )}
      </main>

      <Footer onNavigate={navigate} />

      <CompareTray
        selectedCompareIds={selectedCompareIds}
        maxCompareLimit={MAX_COMPARE_VENUES}
        currentPage={view.page}
        onNavigate={navigate}
        onRemoveCompare={handleRemoveCompare}
        onClearCompare={handleClearCompare}
      />
    </div>
  );
}
