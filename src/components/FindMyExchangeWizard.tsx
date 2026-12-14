import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookmarkCheck,
  Check,
  FileText,
  HelpCircle,
  RotateCcw,
} from 'lucide-react';
import {
  ALL_STANDARD_OPTIONS,
  ASSET_CATEGORY_OPTIONS,
  BLOCKCHAIN_OPTIONS,
  BUDGET_COST_ITEMS,
  BUDGET_RANGE_OPTIONS,
  FOUNDER_PRIORITY_OPTIONS,
  GEOGRAPHIC_REGION_OPTIONS,
  PROJECT_STAGE_OPTIONS,
  isRegulatedAssetCategory,
} from '../data/assessmentOptions';
import { computeNormalizedWeights } from '../engine/matchingEngine';
import {
  BlockchainOption,
  BudgetCostItem,
  FounderPriority,
  GeographicRegion,
  ProjectAssessment,
} from '../types/assessment';

interface FindMyExchangeWizardProps {
  assessment: ProjectAssessment;
  currentStep: number;
  onUpdateAssessment: (next: ProjectAssessment) => void;
  onStepChange: (step: number) => void;
  onSaveProgress: () => void;
  onLoadSample: () => void;
  onResetWizard: () => void;
  onCompleteAssessment: () => void;
}

const STEPS = [
  { number: 1, title: 'Project Identity', short: 'Identity' },
  { number: 2, title: 'Digital Asset Category', short: 'Category' },
  { number: 3, title: 'Blockchain Compatibility', short: 'Blockchains' },
  { number: 4, title: 'Development Stage', short: 'Stage' },
  { number: 5, title: 'Financial Capacity', short: 'Budget' },
  { number: 6, title: 'Geographic Preferences', short: 'Geography' },
  { number: 7, title: 'Founder Priorities', short: 'Priorities' },
];

function isValidOptionalUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    return Boolean(parsed.hostname && parsed.hostname.includes('.'));
  } catch {
    return false;
  }
}

export function FindMyExchangeWizard({
  assessment,
  currentStep,
  onUpdateAssessment,
  onStepChange,
  onSaveProgress,
  onLoadSample,
  onResetWizard,
  onCompleteAssessment,
}: FindMyExchangeWizardProps) {
  const [validationError, setValidationError] = useState<string | null>(null);
  const [savedFeedback, setSavedFeedback] = useState(false);

  useEffect(() => {
    setValidationError(null);
  }, [currentStep]);

  const relevantStandards = useMemo(() => {
    if (assessment.blockchains.length === 0) return ALL_STANDARD_OPTIONS;
    const allowedIds = new Set<string>();
    for (const chain of assessment.blockchains) {
      const def = BLOCKCHAIN_OPTIONS.find((b) => b.id === chain);
      def?.standards.forEach((s) => allowedIds.add(s));
    }
    allowedIds.add('Not yet determined');
    return ALL_STANDARD_OPTIONS.filter((s) => allowedIds.has(s.id));
  }, [assessment.blockchains]);

  const previewWeights = useMemo(
    () =>
      computeNormalizedWeights(assessment.primaryPriority, assessment.selectedPriorities),
    [assessment.primaryPriority, assessment.selectedPriorities]
  );

  const validateStep = (step: number): string | null => {
    switch (step) {
      case 1:
        if (!assessment.projectName.trim()) {
          return 'Please enter your project name to continue.';
        }
        if (!isValidOptionalUrl(assessment.websiteUrl)) {
          return 'Please enter a valid website URL (e.g., https://example.org) or leave the field blank.';
        }
        if (!isValidOptionalUrl(assessment.whitepaperUrl)) {
          return 'Please enter a valid whitepaper URL or leave the field blank.';
        }
        if (assessment.description.trim().length < 15) {
          return 'Please provide a brief project description (at least 15 characters).';
        }
        return null;
      case 2:
        if (!assessment.assetCategory) {
          return 'Please select a digital asset category.';
        }
        if (assessment.assetCategory === 'other' && !assessment.customCategoryDetail.trim()) {
          return 'Please describe your custom asset category.';
        }
        return null;
      case 3:
        if (assessment.blockchains.length === 0) {
          return 'Select at least one target or deployed blockchain network.';
        }
        if (
          assessment.blockchains.includes('Other') &&
          !assessment.otherBlockchainName.trim()
        ) {
          return 'Please specify the name of your "Other" blockchain network.';
        }
        if (assessment.tokenStandards.length === 0) {
          return 'Select at least one token standard (or choose "Not yet determined").';
        }
        return null;
      case 4:
        if (!assessment.developmentStage) {
          return 'Please select your project’s current development stage.';
        }
        return null;
      case 5:
        if (!assessment.budgetRange) {
          return 'Please select an available total listing and launch budget range.';
        }
        return null;
      case 6:
        if (assessment.regions.length === 0) {
          return 'Select at least one target geographic preference.';
        }
        if (
          assessment.regions.includes('Specific countries') &&
          !assessment.specificCountries.trim()
        ) {
          return 'Please specify the target countries.';
        }
        return null;
      case 7:
        if (assessment.selectedPriorities.length === 0) {
          return 'Select at least one founder priority.';
        }
        return null;
      default:
        return null;
    }
  };

  const handleNext = () => {
    const err = validateStep(currentStep);
    if (err) {
      setValidationError(err);
      return;
    }
    setValidationError(null);
    if (currentStep < STEPS.length) {
      onStepChange(currentStep + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      onCompleteAssessment();
    }
  };

  const handleBack = () => {
    setValidationError(null);
    if (currentStep > 1) {
      onStepChange(currentStep - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSaveSession = () => {
    onSaveProgress();
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 2500);
  };

  const toggleBlockchain = (chain: BlockchainOption) => {
    const exists = assessment.blockchains.includes(chain);
    const nextChains = exists
      ? assessment.blockchains.filter((c) => c !== chain)
      : [...assessment.blockchains, chain];
    onUpdateAssessment({ ...assessment, blockchains: nextChains });
  };

  const toggleStandard = (std: string) => {
    const exists = assessment.tokenStandards.includes(std);
    const next = exists
      ? assessment.tokenStandards.filter((s) => s !== std)
      : [...assessment.tokenStandards, std];
    onUpdateAssessment({ ...assessment, tokenStandards: next });
  };

  const toggleBudgetItem = (field: 'budgetIncludes' | 'expensesAlreadyCovered', item: BudgetCostItem) => {
    const list = assessment[field];
    const next = list.includes(item) ? list.filter((i) => i !== item) : [...list, item];
    onUpdateAssessment({ ...assessment, [field]: next });
  };

  const toggleRegion = (region: GeographicRegion) => {
    const exists = assessment.regions.includes(region);
    const next = exists
      ? assessment.regions.filter((r) => r !== region)
      : [...assessment.regions, region];
    onUpdateAssessment({ ...assessment, regions: next });
  };

  const togglePriority = (priority: FounderPriority) => {
    const exists = assessment.selectedPriorities.includes(priority);
    let next = exists
      ? assessment.selectedPriorities.filter((p) => p !== priority)
      : [...assessment.selectedPriorities, priority];
    if (next.length === 0) next = [priority];
    const nextPrimary = next.includes(assessment.primaryPriority)
      ? assessment.primaryPriority
      : next[0];
    onUpdateAssessment({
      ...assessment,
      selectedPriorities: next,
      primaryPriority: nextPrimary,
    });
  };

  const progressPct = Math.round((currentStep / STEPS.length) * 100);

  return (
    <div className="bg-surface-canvas min-h-[calc(100vh-8rem)] pb-16">
      {/* Header Banner */}
      <div className="bg-navy-900 text-white border-b border-navy-800">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-emerald-400">
                Find My Exchange · Project Assessment
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mt-1">
                Structured Exchange Readiness &amp; Matching
              </h1>
              <p className="text-sm text-slate-300 mt-1.5 max-w-2xl">
                Complete the seven-step institutional questionnaire to evaluate technical, financial, and structural alignment across all ExchangeMatch™ venues.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={onLoadSample}
                className="px-3.5 py-2 text-xs font-semibold text-white bg-navy-800 hover:bg-navy-700 border border-navy-700 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                <span>Load Sample Project</span>
              </button>
              <button
                type="button"
                onClick={handleSaveSession}
                className="px-3.5 py-2 text-xs font-semibold text-navy-900 bg-white hover:bg-slate-100 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <BookmarkCheck className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                <span>{savedFeedback ? 'Saved in Session' : 'Save & Continue Later'}</span>
              </button>
              <button
                type="button"
                onClick={onResetWizard}
                className="px-3 py-2 text-xs font-medium text-slate-300 hover:text-white inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                title="Reset questionnaire"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          {/* Step Progress Bar */}
          <div className="mt-8 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-emerald-300 tabular-nums">
                Step 0{currentStep} of 0{STEPS.length} — {STEPS[currentStep - 1].title}
              </span>
              <span className="font-mono text-slate-300 tabular-nums">{progressPct}% complete</span>
            </div>
            <div className="h-1.5 w-full bg-navy-950 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-all duration-200"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="grid grid-cols-7 gap-1.5 pt-1">
              {STEPS.map((s) => {
                const isActive = s.number === currentStep;
                const isPast = s.number < currentStep;
                return (
                  <button
                    key={s.number}
                    type="button"
                    onClick={() => {
                      if (s.number <= currentStep) {
                        onStepChange(s.number);
                      }
                    }}
                    disabled={s.number > currentStep}
                    className={`py-1.5 px-2 rounded text-left transition-colors text-[11px] truncate ${
                      isActive
                        ? 'bg-emerald-600 text-white font-semibold'
                        : isPast
                          ? 'bg-navy-800 text-slate-200 hover:bg-navy-700 cursor-pointer'
                          : 'bg-navy-950/60 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <span className="font-mono mr-1">0{s.number}</span>
                    <span className="hidden sm:inline">{s.short}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Main Step Card */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          {validationError && (
            <div
              role="alert"
              className="p-4 rounded-lg bg-red-50 border border-red-200 text-red-900 text-sm flex items-start gap-2.5"
            >
              <AlertTriangle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{validationError}</span>
            </div>
          )}

          {/* STEP 1: PROJECT IDENTITY */}
          {currentStep === 1 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-xl font-bold text-navy-900">
                  01. Project Identity
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Provide foundational project identification and technical documentation links used to evaluate documentation readiness.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="sm:col-span-1">
                  <label htmlFor="projectName" className="block text-xs font-semibold text-navy-900 mb-1.5">
                    Project Name *
                  </label>
                  <input
                    id="projectName"
                    type="text"
                    value={assessment.projectName}
                    onChange={(e) =>
                      onUpdateAssessment({ ...assessment, projectName: e.target.value })
                    }
                    placeholder="e.g., Meridian Liquidity Protocol"
                    className="w-full h-11 px-3.5 text-sm bg-slate-50 border border-slate-300 rounded-lg text-navy-900 focus:outline-none focus:bg-white focus:border-emerald-600"
                  />
                </div>

                <div className="sm:col-span-1">
                  <label htmlFor="tokenTicker" className="block text-xs font-semibold text-navy-900 mb-1.5">
                    Token Ticker (Optional)
                  </label>
                  <input
                    id="tokenTicker"
                    type="text"
                    value={assessment.tokenTicker}
                    onChange={(e) =>
                      onUpdateAssessment({
                        ...assessment,
                        tokenTicker: e.target.value.toUpperCase(),
                      })
                    }
                    placeholder="e.g., MRDN"
                    maxLength={16}
                    className="w-full h-11 px-3.5 text-sm font-mono bg-slate-50 border border-slate-300 rounded-lg text-navy-900 focus:outline-none focus:bg-white focus:border-emerald-600"
                  />
                </div>

                <div>
                  <label htmlFor="websiteUrl" className="block text-xs font-semibold text-navy-900 mb-1.5">
                    Website URL (Optional)
                  </label>
                  <input
                    id="websiteUrl"
                    type="url"
                    value={assessment.websiteUrl}
                    onChange={(e) =>
                      onUpdateAssessment({ ...assessment, websiteUrl: e.target.value })
                    }
                    placeholder="https://yourproject.org"
                    className="w-full h-11 px-3.5 text-sm bg-slate-50 border border-slate-300 rounded-lg text-navy-900 focus:outline-none focus:bg-white focus:border-emerald-600"
                  />
                </div>

                <div>
                  <label htmlFor="whitepaperUrl" className="block text-xs font-semibold text-navy-900 mb-1.5">
                    Whitepaper / Technical Docs URL (Optional)
                  </label>
                  <input
                    id="whitepaperUrl"
                    type="url"
                    value={assessment.whitepaperUrl}
                    onChange={(e) =>
                      onUpdateAssessment({ ...assessment, whitepaperUrl: e.target.value })
                    }
                    placeholder="https://docs.yourproject.org"
                    className="w-full h-11 px-3.5 text-sm bg-slate-50 border border-slate-300 rounded-lg text-navy-900 focus:outline-none focus:bg-white focus:border-emerald-600"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="projectDescription" className="block text-xs font-semibold text-navy-900 mb-1.5">
                    Project Description *
                  </label>
                  <textarea
                    id="projectDescription"
                    rows={4}
                    value={assessment.description}
                    onChange={(e) =>
                      onUpdateAssessment({ ...assessment, description: e.target.value })
                    }
                    placeholder="Summarize your protocol, core utility, target users, and token function..."
                    className="w-full p-3.5 text-sm bg-slate-50 border border-slate-300 rounded-lg text-navy-900 focus:outline-none focus:bg-white focus:border-emerald-600"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: DIGITAL ASSET CATEGORY */}
          {currentStep === 2 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-xl font-bold text-navy-900">
                  02. Digital Asset Category
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Select the classification that best describes your asset. Venue architecture compatibility differs sharply between fungible tokens, NFTs, and regulated instruments.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {ASSET_CATEGORY_OPTIONS.map((opt) => {
                  const selected = assessment.assetCategory === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        onUpdateAssessment({ ...assessment, assetCategory: opt.id })
                      }
                      className={`text-left p-4 rounded-lg border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-emerald-50 border-emerald-600'
                          : 'bg-white border-slate-200 hover:border-navy-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display font-semibold text-sm text-navy-900">
                          {opt.label}
                        </span>
                        {opt.regulatedFlag && (
                          <span className="text-[11px] font-mono font-medium text-amber-800">
                            Legal review
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                        {opt.description}
                      </p>
                    </button>
                  );
                })}
              </div>

              {assessment.assetCategory === 'other' && (
                <div>
                  <label htmlFor="customCategoryDetail" className="block text-xs font-semibold text-navy-900 mb-1.5">
                    Specify Asset Classification *
                  </label>
                  <input
                    id="customCategoryDetail"
                    type="text"
                    value={assessment.customCategoryDetail}
                    onChange={(e) =>
                      onUpdateAssessment({ ...assessment, customCategoryDetail: e.target.value })
                    }
                    placeholder="Describe your token or digital asset mechanism"
                    className="w-full h-11 px-3.5 text-sm bg-slate-50 border border-slate-300 rounded-lg text-navy-900 focus:outline-none focus:bg-white focus:border-emerald-600"
                  />
                </div>
              )}

              {isRegulatedAssetCategory(assessment.assetCategory) && (
                <div className="p-4 rounded-lg bg-amber-50 border border-amber-300 text-amber-950 text-sm flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="font-semibold">Jurisdiction-Specific Legal Review Required</p>
                    <p className="text-xs text-amber-900 mt-1 leading-relaxed">
                      Stablecoins, security tokens, and asset-backed tokens are subject to strict securities, banking, and reserve-attestation frameworks across jurisdictions. ExchangeMatch™ will flag unverified exchange acceptance and regulatory compatibility in your matching report.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 3: BLOCKCHAIN COMPATIBILITY */}
          {currentStep === 3 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-xl font-bold text-navy-900">
                  03. Blockchain Compatibility &amp; Token Standards
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Select all blockchains where your asset is deployed or planned, along with its technical token standard.
                </p>
              </div>

              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-navy-900">
                  Target or Deployed Blockchains * (Multi-select)
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {BLOCKCHAIN_OPTIONS.map((chain) => {
                    const active = assessment.blockchains.includes(chain.id);
                    return (
                      <button
                        key={chain.id}
                        type="button"
                        onClick={() => toggleBlockchain(chain.id)}
                        className={`px-3 py-2.5 rounded-lg border text-xs font-semibold transition-colors inline-flex items-center justify-between gap-1.5 cursor-pointer ${
                          active
                            ? 'bg-navy-900 border-navy-900 text-white'
                            : 'bg-slate-50 border-slate-200 text-navy-900 hover:border-navy-700'
                        }`}
                      >
                        <span className="truncate">{chain.id}</span>
                        {active && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {assessment.blockchains.includes('Other') && (
                <div>
                  <label htmlFor="otherChainName" className="block text-xs font-semibold text-navy-900 mb-1.5">
                    Specify Other Blockchain Network *
                  </label>
                  <input
                    id="otherChainName"
                    type="text"
                    value={assessment.otherBlockchainName}
                    onChange={(e) =>
                      onUpdateAssessment({ ...assessment, otherBlockchainName: e.target.value })
                    }
                    placeholder="e.g., Sui, Aptos, Cosmos Hub, TON"
                    className="w-full h-11 px-3.5 text-sm bg-slate-50 border border-slate-300 rounded-lg text-navy-900 focus:outline-none focus:bg-white focus:border-emerald-600"
                  />
                </div>
              )}

              <div className="space-y-3 pt-4 border-t border-slate-200">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-semibold text-navy-900">
                    Token Standards * (Multi-select)
                  </h3>
                  <span className="text-xs text-slate-500 inline-flex items-center gap-1">
                    <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Filtered to your selected networks</span>
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {relevantStandards.map((std) => {
                    const active = assessment.tokenStandards.includes(std.id);
                    return (
                      <button
                        key={std.id}
                        type="button"
                        onClick={() => toggleStandard(std.id)}
                        className={`text-left p-3.5 rounded-lg border transition-colors cursor-pointer ${
                          active
                            ? 'bg-emerald-50 border-emerald-600'
                            : 'bg-white border-slate-200 hover:border-navy-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-semibold text-navy-900">
                            {std.label}
                          </span>
                          {active && <Check className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />}
                        </div>
                        <p className="text-xs text-slate-600 mt-1">{std.explanation}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: DEVELOPMENT STAGE */}
          {currentStep === 4 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-xl font-bold text-navy-900">
                  04. Project Development Stage
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Venues require live smart contracts or verifiable on-chain market history before onboarding. Pre-deployment projects are flagged with prerequisite milestones.
                </p>
              </div>

              <div className="space-y-2.5">
                {PROJECT_STAGE_OPTIONS.map((stage) => {
                  const selected = assessment.developmentStage === stage.id;
                  return (
                    <button
                      key={stage.id}
                      type="button"
                      onClick={() =>
                        onUpdateAssessment({ ...assessment, developmentStage: stage.id })
                      }
                      className={`w-full text-left p-4 rounded-lg border transition-colors flex items-start justify-between gap-4 cursor-pointer ${
                        selected
                          ? 'bg-emerald-50 border-emerald-600'
                          : 'bg-white border-slate-200 hover:border-navy-700'
                      }`}
                    >
                      <div>
                        <p className="font-display font-semibold text-sm text-navy-900">
                          {stage.label}
                        </p>
                        <p className="text-xs text-slate-600 mt-0.5">{stage.description}</p>
                      </div>
                      <span
                        className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                          selected
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'border-slate-300'
                        }`}
                      >
                        {selected && <Check className="w-3 h-3" aria-hidden="true" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 5: FINANCIAL CAPACITY */}
          {currentStep === 5 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-xl font-bold text-navy-900">
                  05. Financial Capacity &amp; Cost Coverage
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  ExchangeMatch™ never invents listing fees. Your budget helps distinguish capital readiness for centralized onboarding vs. on-chain protocol liquidity.
                </p>
              </div>

              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold text-navy-900">
                  Available Total Listing &amp; Launch Budget *
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {BUDGET_RANGE_OPTIONS.map((opt) => {
                    const active = assessment.budgetRange === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onUpdateAssessment({ ...assessment, budgetRange: opt.id })
                        }
                        className={`px-3.5 py-3 rounded-lg border text-xs font-semibold text-left transition-colors tabular-nums cursor-pointer ${
                          active
                            ? 'bg-navy-900 border-navy-900 text-white'
                            : 'bg-slate-50 border-slate-200 text-navy-900 hover:border-navy-700'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-200">
                <div className="space-y-2.5">
                  <h3 className="text-xs font-semibold text-navy-900">
                    What does this budget include?
                  </h3>
                  <div className="space-y-2">
                    {BUDGET_COST_ITEMS.map((item) => {
                      const checked = assessment.budgetIncludes.includes(item.id);
                      return (
                        <label
                          key={item.id}
                          className="flex items-start gap-2.5 p-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleBudgetItem('budgetIncludes', item.id)}
                            className="w-4 h-4 mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600 cursor-pointer"
                          />
                          <div>
                            <span className="text-xs font-semibold text-navy-900 block">
                              {item.label}
                            </span>
                            <span className="text-[11px] text-slate-500">{item.explanation}</span>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2.5">
                  <h3 className="text-xs font-semibold text-navy-900">
                    Which expenses are already covered separately?
                  </h3>
                  <div className="space-y-2">
                    {BUDGET_COST_ITEMS.map((item) => {
                      const checked = assessment.expensesAlreadyCovered.includes(item.id);
                      return (
                        <label
                          key={item.id}
                          className="flex items-start gap-2.5 p-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleBudgetItem('expensesAlreadyCovered', item.id)}
                            className="w-4 h-4 mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600 cursor-pointer"
                          />
                          <div>
                            <span className="text-xs font-semibold text-navy-900 block">
                              {item.label} (Already covered)
                            </span>
                            <span className="text-[11px] text-slate-500">{item.explanation}</span>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 6: GEOGRAPHIC PREFERENCES */}
          {currentStep === 6 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-xl font-bold text-navy-900">
                  06. Geographic Preferences
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Select target regions for market access, fiat rails, and user onboarding. Country-level regulatory verification is marked explicitly where unconfirmed.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {GEOGRAPHIC_REGION_OPTIONS.map((region) => {
                  const active = assessment.regions.includes(region);
                  return (
                    <button
                      key={region}
                      type="button"
                      onClick={() => toggleRegion(region)}
                      className={`px-3.5 py-3 rounded-lg border text-xs font-semibold text-left transition-colors inline-flex items-center justify-between gap-2 cursor-pointer ${
                        active
                          ? 'bg-navy-900 border-navy-900 text-white'
                          : 'bg-slate-50 border-slate-200 text-navy-900 hover:border-navy-700'
                      }`}
                    >
                      <span>{region}</span>
                      {active && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>

              {assessment.regions.includes('Specific countries') && (
                <div>
                  <label htmlFor="specificCountries" className="block text-xs font-semibold text-navy-900 mb-1.5">
                    Specify Target Countries *
                  </label>
                  <input
                    id="specificCountries"
                    type="text"
                    value={assessment.specificCountries}
                    onChange={(e) =>
                      onUpdateAssessment({ ...assessment, specificCountries: e.target.value })
                    }
                    placeholder="e.g., United Kingdom, UAE, Singapore, Germany"
                    className="w-full h-11 px-3.5 text-sm bg-slate-50 border border-slate-300 rounded-lg text-navy-900 focus:outline-none focus:bg-white focus:border-emerald-600"
                  />
                </div>
              )}
            </div>
          )}

          {/* STEP 7: FOUNDER PRIORITIES */}
          {currentStep === 7 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-xl font-bold text-navy-900">
                  07. Founder Priorities &amp; Weight Calibration
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Select your priorities and designate one primary priority. Scoring weights automatically adapt and normalize to 100%.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {FOUNDER_PRIORITY_OPTIONS.map((p) => {
                  const selected = assessment.selectedPriorities.includes(p.id);
                  const isPrimary = assessment.primaryPriority === p.id;
                  return (
                    <div
                      key={p.id}
                      className={`p-4 rounded-lg border transition-colors ${
                        isPrimary
                          ? 'bg-emerald-50 border-emerald-600'
                          : selected
                            ? 'bg-slate-50 border-navy-700'
                            : 'bg-white border-slate-200'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <label className="flex items-start gap-2.5 cursor-pointer flex-1">
                          <input
                            type="checkbox"
                            checked={selected}
                            onChange={() => togglePriority(p.id)}
                            className="w-4 h-4 mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600 cursor-pointer"
                          />
                          <div>
                            <span className="font-display font-semibold text-sm text-navy-900 block">
                              {p.label}
                            </span>
                            <span className="text-xs text-slate-600 mt-0.5 block">
                              {p.description}
                            </span>
                          </div>
                        </label>

                        {selected && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateAssessment({ ...assessment, primaryPriority: p.id })
                            }
                            className={`px-2.5 py-1 text-[11px] font-semibold rounded border whitespace-nowrap shrink-0 cursor-pointer ${
                              isPrimary
                                ? 'bg-emerald-600 border-emerald-600 text-white'
                                : 'bg-white border-slate-300 text-navy-900 hover:border-emerald-600'
                            }`}
                          >
                            {isPrimary ? 'Primary' : 'Set Primary'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Live Normalized Weights Preview */}
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-navy-900">
                    Active Normalized Scoring Weights (Total: 100%)
                  </h3>
                  <span className="text-xs font-mono text-emerald-700">
                    Primary: {FOUNDER_PRIORITY_OPTIONS.find((o) => o.id === assessment.primaryPriority)?.label}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 text-xs tabular-nums">
                  <div>
                    <span className="text-slate-500 block">Eligibility</span>
                    <span className="font-mono font-semibold text-navy-900">
                      {previewWeights.eligibilityCompatibility}%
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Affordability</span>
                    <span className="font-mono font-semibold text-navy-900">
                      {previewWeights.financialAffordability}%
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Processing</span>
                    <span className="font-mono font-semibold text-navy-900">
                      {previewWeights.processingTime}%
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Exposure</span>
                    <span className="font-mono font-semibold text-navy-900">
                      {previewWeights.marketExposure}%
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Liquidity</span>
                    <span className="font-mono font-semibold text-navy-900">
                      {previewWeights.liquidityIndicators}%
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Regulatory</span>
                    <span className="font-mono font-semibold text-navy-900">
                      {previewWeights.regulatoryGeographic}%
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Docs</span>
                    <span className="font-mono font-semibold text-navy-900">
                      {previewWeights.documentationReadiness}%
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Footer Navigation Controls */}
          <div className="pt-6 border-t border-slate-200 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={handleBack}
              disabled={currentStep === 1}
              className={`px-4 py-2.5 text-sm font-semibold rounded-lg border inline-flex items-center gap-2 transition-colors ${
                currentStep === 1
                  ? 'border-slate-200 text-slate-400 cursor-not-allowed'
                  : 'border-slate-300 text-navy-900 hover:bg-slate-50 cursor-pointer'
              }`}
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Previous</span>
            </button>

            <button
              type="button"
              onClick={handleNext}
              className="px-6 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <span>
                {currentStep === STEPS.length ? 'Generate Exchange Matches' : 'Next Step'}
              </span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
