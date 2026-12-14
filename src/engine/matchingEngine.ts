import { EXCHANGES, getCategoryLabel } from '../data/exchanges';
import {
  getAssetCategoryLabel,
  getBudgetRangeLabel,
  isRegulatedAssetCategory,
} from '../data/assessmentOptions';
import { createInitialVerificationDataset } from '../data/verificationBaseline';
import {
  calculateVenueDataQuality,
  getEffectiveField,
} from './verificationEngine';
import { getCostStatusSummaryForVenue } from './costCalculator';
import { getTimelineStatusSummaryForVenue } from './timelineCalculator';
import {
  AssessmentMatchingSummary,
  CriterionBreakdown,
  DataConfidenceLevel,
  ExchangeMatchResult,
  FounderPriority,
  HardFilterStatus,
  MatchBucket,
  ProjectAssessment,
  ScoringWeights,
} from '../types/assessment';
import { ExchangeRecord } from '../types/exchange';
import {
  PersistedVerificationDataset,
  VerificationStatus,
} from '../types/verification';

export const BASE_SCORING_WEIGHTS: ScoringWeights = {
  eligibilityCompatibility: 20,
  financialAffordability: 20,
  processingTime: 20,
  marketExposure: 15,
  liquidityIndicators: 10,
  regulatoryGeographic: 10,
  documentationReadiness: 5,
};

function applyPriorityBoost(weights: ScoringWeights, priority: FounderPriority, factor: number): void {
  switch (priority) {
    case 'lowest-cost':
    case 'lowest-total-cost':
      weights.financialAffordability += 14 * factor;
      break;
    case 'fastest-listing':
    case 'shortest-time-to-trading':
      weights.processingTime += 14 * factor;
      break;
    case 'highest-exposure':
      weights.marketExposure += 12 * factor;
      weights.liquidityIndicators += 4 * factor;
      break;
    case 'strongest-credibility':
      weights.eligibilityCompatibility += 8 * factor;
      weights.regulatoryGeographic += 8 * factor;
      break;
    case 'highest-liquidity':
      weights.liquidityIndicators += 12 * factor;
      weights.marketExposure += 4 * factor;
      break;
    case 'regulatory-compatibility':
      weights.regulatoryGeographic += 14 * factor;
      break;
    case 'broadest-access':
      weights.marketExposure += 10 * factor;
      weights.eligibilityCompatibility += 6 * factor;
      break;
    case 'balanced':
      break;
  }
}

export function computeNormalizedWeights(
  primaryPriority: FounderPriority,
  selectedPriorities: FounderPriority[]
): ScoringWeights {
  const raw: ScoringWeights = { ...BASE_SCORING_WEIGHTS };

  if (primaryPriority !== 'balanced') {
    applyPriorityBoost(raw, primaryPriority, 1.0);
  }

  for (const p of selectedPriorities) {
    if (p !== primaryPriority && p !== 'balanced') {
      applyPriorityBoost(raw, p, 0.35);
    }
  }

  const keys = Object.keys(raw) as (keyof ScoringWeights)[];
  const total = keys.reduce((acc, k) => acc + raw[k], 0);

  // Normalize to sum strictly to 100
  const normalized: ScoringWeights = { ...raw };
  let runningSum = 0;
  keys.forEach((k, idx) => {
    if (idx === keys.length - 1) {
      normalized[k] = Math.max(1, Math.round((100 - runningSum) * 10) / 10);
    } else {
      const val = Math.round((raw[k] / total) * 1000) / 10;
      normalized[k] = val;
      runningSum += val;
    }
  });

  return normalized;
}

function standardsMatch(projectStandard: string, venueStandards: string[]): boolean {
  if (venueStandards.includes(projectStandard)) return true;
  if (
    projectStandard === 'Ordinals / BRC-20' &&
    (venueStandards.includes('BRC-20') || venueStandards.includes('Ordinals / BRC-20'))
  ) {
    return true;
  }
  return false;
}

function getBudgetTierScore(budgetRange: ProjectAssessment['budgetRange']): number {
  switch (budgetRange) {
    case 'under-5k':
      return 1;
    case '5k-10k':
      return 2;
    case '10k-25k':
      return 3;
    case '25k-50k':
      return 4;
    case '50k-100k':
      return 5;
    case '100k-250k':
      return 6;
    case '250k-500k':
      return 7;
    case 'above-500k':
      return 8;
    case 'tbd':
    case '':
      return 0;
  }
}

function statusToDataConfidence(status?: VerificationStatus): DataConfidenceLevel {
  switch (status) {
    case 'Verified Official':
      return 'Officially verified';
    case 'Verified Independent':
      return 'Independently corroborated';
    case 'Publicly Reported':
      return 'Publicly reported';
    case 'User Submitted':
    case 'Under Review':
      return 'Estimated';
    case 'Outdated':
      return 'Outdated — reduced reliability';
    case 'Conflicting Information':
      return 'Conflicting — review required';
    case 'Not Applicable':
      return 'Publicly reported';
    case 'Not Publicly Disclosed':
    case 'Not Verified':
    default:
      return 'Unknown';
  }
}

export function evaluateExchangeMatch(
  exchange: ExchangeRecord,
  assessment: ProjectAssessment,
  weights: ScoringWeights,
  verificationDataset?: PersistedVerificationDataset
): ExchangeMatchResult {
  const dataset = verificationDataset ?? createInitialVerificationDataset();
  const qualityAssessment = calculateVenueDataQuality(exchange.id, dataset);
  const chainsProv = getEffectiveField(dataset, exchange.id, 'supportedBlockchains');
  const feeProv = getEffectiveField(dataset, exchange.id, 'listingFees');
  const timeProv = getEffectiveField(dataset, exchange.id, 'publishedProcessingTime');
  const regProv = getEffectiveField(dataset, exchange.id, 'regulatoryRegistrations');

  const chainsStatus = chainsProv?.freshness.effectiveStatus;
  const feeStatus = feeProv?.freshness.effectiveStatus;
  const timeStatus = timeProv?.freshness.effectiveStatus;
  const regStatus = regProv?.freshness.effectiveStatus;

  const provenanceAlerts: string[] = [];
  if (qualityAssessment.outdatedFieldCount > 0) {
    provenanceAlerts.push(
      `${qualityAssessment.outdatedFieldCount} field(s) marked Outdated — reduced reliability`
    );
  }
  if (qualityAssessment.conflictingFieldCount > 0) {
    provenanceAlerts.push(
      `${qualityAssessment.conflictingFieldCount} field(s) flagged Conflicting Information`
    );
  }
  const hasUserSubmittedCritical = [chainsStatus, feeStatus, timeStatus, regStatus].includes(
    'User Submitted'
  );
  if (hasUserSubmittedCritical) {
    provenanceAlerts.push(
      'Contains User Submitted claim(s) not yet verified against primary sources'
    );
  }
  const standardSelectedChains = assessment.blockchains.filter((b) => b !== 'Other');
  const hasOtherChain = assessment.blockchains.includes('Other');

  const matchingChains = standardSelectedChains.filter((chain) =>
    exchange.supportedChains.includes(chain)
  );

  const concreteStandards = assessment.tokenStandards.filter(
    (s) => s !== 'Not yet determined' && s !== 'Other'
  );
  const matchingStandards = concreteStandards.filter((std) =>
    standardsMatch(std, exchange.tokenStandards)
  );

  const reasonsForMatch: string[] = [];
  const potentialObstacles: string[] = [];
  const missingInformation: string[] = [];

  // Always disclose unverified / undisclosed Phase 1 fields honestly
  missingInformation.push(`Listing fee: ${exchange.listingFee}`);
  missingInformation.push(`Acceptance status: ${exchange.acceptanceStatus}`);
  missingInformation.push(`Application processing time: ${exchange.processingTime}`);
  missingInformation.push(`Regulatory authorization status: ${exchange.regulatoryStatus}`);
  if (exchange.fiatSupport === 'Not verified') {
    missingInformation.push('Fiat on-ramp support: Not verified');
  }
  if (exchange.hqLocation === 'Not publicly disclosed') {
    missingInformation.push('Corporate headquarters jurisdiction: Not publicly disclosed');
  }

  // ================= STAGE 1: HARD ELIGIBILITY FILTERS =================
  let hardFilterStatus: HardFilterStatus = 'eligible';
  let confirmedIncompatibility = false;
  let potentialIncompatibility = false;
  let hasCriticalMissingInfo = false;

  // 1A. Asset Category vs Venue Architecture
  if (assessment.assetCategory === 'nft' && exchange.category !== 'NFT') {
    confirmedIncompatibility = true;
    potentialObstacles.push(
      `${exchange.name} is a ${getCategoryLabel(exchange.category)} focused on fungible tokens/markets rather than standalone NFT collections.`
    );
  } else if (
    assessment.assetCategory !== '' &&
    assessment.assetCategory !== 'nft' &&
    assessment.assetCategory !== 'other' &&
    exchange.category === 'NFT'
  ) {
    confirmedIncompatibility = true;
    potentialObstacles.push(
      `${exchange.name} is an NFT marketplace protocol (${exchange.tokenStandards.join(', ')}) and does not list fungible ${getAssetCategoryLabel(assessment.assetCategory).toLowerCase()} assets.`
    );
  } else if (assessment.assetCategory === 'other') {
    hasCriticalMissingInfo = true;
    missingInformation.push(
      'Custom digital asset classification requires manual asset-eligibility review'
    );
  }

  // 1B. Blockchain Compatibility
  if (standardSelectedChains.length > 0 && matchingChains.length === 0) {
    if (hasOtherChain) {
      hasCriticalMissingInfo = true;
      potentialObstacles.push(
        `None of your standard selected chains match ${exchange.name} (${exchange.supportedChains.join(', ')}); custom blockchain compatibility ("${assessment.otherBlockchainName || 'Other'}") is unverified.`
      );
    } else {
      confirmedIncompatibility = true;
      potentialObstacles.push(
        `Blockchain incompatibility: ${exchange.name} supports ${exchange.supportedChains.join(', ')}, with no overlap with your selected networks (${standardSelectedChains.join(', ')}).`
      );
    }
  } else if (standardSelectedChains.length === 0 && hasOtherChain) {
    hasCriticalMissingInfo = true;
    missingInformation.push(
      `Custom blockchain ("${assessment.otherBlockchainName || 'Other'}") compatibility is not verified against ${exchange.name}.`
    );
  } else if (matchingChains.length > 0) {
    reasonsForMatch.push(
      `Supports ${matchingChains.join(', ')} from your selected blockchain architecture`
    );
  }

  // 1C. Token Standard Compatibility
  if (concreteStandards.length > 0) {
    if (matchingStandards.length === 0) {
      confirmedIncompatibility = true;
      potentialObstacles.push(
        `Token standard incompatibility: ${exchange.name} lists ${exchange.tokenStandards.join(', ')}, whereas your project specifies ${concreteStandards.join(', ')}.`
      );
    } else {
      reasonsForMatch.push(`Supports ${matchingStandards.join(', ')} token standard`);
    }
  } else if (assessment.tokenStandards.includes('Not yet determined')) {
    hasCriticalMissingInfo = true;
    missingInformation.push('Project token standard is not yet determined');
  }

  // 1D. Regulated Categories
  if (isRegulatedAssetCategory(assessment.assetCategory)) {
    potentialIncompatibility = true;
    potentialObstacles.push(
      `${getAssetCategoryLabel(assessment.assetCategory)} classification requires jurisdiction-specific legal review; ${exchange.name}'s asset acceptance and regulatory approvals are ${exchange.regulatoryStatus.toLowerCase()}.`
    );
  }

  // 1E. Project Development Stage
  if (
    assessment.developmentStage === 'idea' ||
    assessment.developmentStage === 'development'
  ) {
    potentialIncompatibility = true;
    potentialObstacles.push(
      `Project is currently in ${assessment.developmentStage === 'idea' ? 'Idea stage' : 'Under development'}; smart contract deployment is required before live exchange onboarding.`
    );
  } else if (
    assessment.developmentStage === 'dex-trading' ||
    assessment.developmentStage === 'cex-listed' ||
    assessment.developmentStage === 'seeking-additional'
  ) {
    reasonsForMatch.push(
      'Project has live on-chain/market traction supporting exchange evaluation'
    );
  }

  // 1F. Budget vs CEX Constraints
  const budgetTier = getBudgetTierScore(assessment.budgetRange);
  if (budgetTier === 0) {
    hasCriticalMissingInfo = true;
    missingInformation.push('Launch & listing budget is not yet determined');
  } else if (budgetTier === 1 && exchange.category === 'CEX') {
    potentialIncompatibility = true;
    potentialObstacles.push(
      'Total launch budget below $5,000 may be insufficient for centralized exchange onboarding, liquidity provisioning, and market-making requirements (venue listing fees are not publicly disclosed).'
    );
  }

  // 1G. Regional / Jurisdiction Notes
  if (assessment.regions.includes('North America') && exchange.hqLocation === 'Not publicly disclosed') {
    potentialObstacles.push(
      'North America regional preference selected, while venue headquarters and regional availability are not publicly disclosed or verified.'
    );
  }
  if (assessment.regions.includes('Specific countries')) {
    hasCriticalMissingInfo = true;
    missingInformation.push(
      `Country-specific availability (${assessment.specificCountries || 'specified jurisdictions'}) is not verified in Phase 1`
    );
  }

  if (confirmedIncompatibility) {
    hardFilterStatus = 'confirmed-incompatible';
  } else if (potentialIncompatibility) {
    hardFilterStatus = 'potential-incompatible';
  } else if (hasCriticalMissingInfo) {
    hardFilterStatus = 'missing-info';
  } else {
    hardFilterStatus = 'eligible';
  }

  // ================= STAGE 2: SUITABILITY SCORING =================
  // 1. Project eligibility & compatibility (0-100)
  let eligibilityScore = 0;
  if (confirmedIncompatibility) {
    eligibilityScore = 15;
  } else {
    const chainRatio =
      standardSelectedChains.length > 0
        ? matchingChains.length / standardSelectedChains.length
        : 0.4;
    const stdRatio =
      concreteStandards.length > 0
        ? matchingStandards.length / concreteStandards.length
        : 0.5;
    eligibilityScore = Math.round(chainRatio * 55 + stdRatio * 35 + (potentialIncompatibility ? 0 : 10));
    if (hasCriticalMissingInfo) eligibilityScore = Math.min(eligibilityScore, 75);
  }

  // 2. Financial affordability (0-100) — never treat unknown fees as $0 or give high scores on unknown data
  let financialScore = 45;
  let financialSuitability = '';
  const coversLiquidity =
    assessment.budgetIncludes.includes('initial-liquidity') ||
    assessment.expensesAlreadyCovered.includes('initial-liquidity');
  const coversMarketMaking =
    assessment.budgetIncludes.includes('market-making') ||
    assessment.expensesAlreadyCovered.includes('market-making');
  const coversAudits =
    assessment.budgetIncludes.includes('security-audits') ||
    assessment.expensesAlreadyCovered.includes('security-audits');

  if (budgetTier === 0) {
    financialScore = 45;
    financialSuitability = 'Insufficient evidence — budget not yet determined; venue fees not publicly disclosed';
  } else if (exchange.category === 'CEX') {
    const baseCexMap: Record<number, number> = {
      1: 25,
      2: 38,
      3: 48,
      4: 55,
      5: 60,
      6: 65,
      7: 68,
      8: 70,
    };
    financialScore = baseCexMap[budgetTier] ?? 45;
    if (coversMarketMaking) financialScore += 3;
    if (coversLiquidity) financialScore += 2;
    financialScore = Math.min(72, financialScore); // Capped due to insufficient evidence on listing fees
    financialSuitability =
      budgetTier <= 2
        ? `Insufficient evidence on fees & constrained CEX budget (${getBudgetRangeLabel(assessment.budgetRange)}); listing fees not publicly disclosed`
        : `Insufficient evidence on venue listing fees (${getBudgetRangeLabel(assessment.budgetRange)} budget available; commercial fees not publicly disclosed)`;
  } else {
    // DEX / NFT protocols: no centralized application fee for AMMs, though prep/liquidity/audits apply
    const baseDexMap: Record<number, number> = {
      1: 60,
      2: 68,
      3: 74,
      4: 78,
      5: 80,
      6: 82,
      7: 82,
      8: 82,
    };
    financialScore = baseDexMap[budgetTier] ?? 60;
    if (coversLiquidity) financialScore += 3;
    if (coversAudits) financialScore += 2;
    financialScore = Math.min(85, financialScore);
    financialSuitability =
      exchange.custodyModel === 'Non-Custodial AMM'
        ? 'No centralized application fee (on-chain pool); liquidity capital & preparation costs vary'
        : 'Venue onboarding terms not publicly disclosed (insufficient evidence for fee certainty)';
  }

  // 3. Processing time (0-100) — NEVER treat unknown processing time as zero delay or high speed score
  const isPermissionlessOnChain =
    exchange.custodyModel === 'Non-Custodial AMM' ||
    exchange.custodyModel === 'Non-Custodial Marketplace Protocol';
  const processingScore = exchange.custodyModel === 'Non-Custodial AMM' ? 68 : 48;
  const processingTimeInfo =
    exchange.custodyModel === 'Non-Custodial AMM'
      ? 'On-chain pool creation is permissionless; front-end listing curation timeline is unknown / not disclosed'
      : isPermissionlessOnChain
        ? 'Insufficient evidence — marketplace onboarding/verification timeline not publicly disclosed'
        : 'Insufficient evidence — processing time unknown / not disclosed (neutral baseline applied; never treated as zero)';

  // 4. Market exposure (0-100)
  const chainBreadthScore = Math.min(45, exchange.supportedChains.length * 6);
  const categoryExposureBase =
    exchange.category === 'CEX' ? 45 : exchange.category === 'DEX' ? 38 : 36;
  const fiatBonus = exchange.fiatSupport === 'Supported' ? 10 : 0;
  const exposureScore = Math.min(95, chainBreadthScore + categoryExposureBase + fiatBonus);
  if (exchange.supportedChains.length >= 6) {
    reasonsForMatch.push(
      `Broad multi-network footprint across ${exchange.supportedChains.length} blockchains`
    );
  }

  // 5. Liquidity indicators (0-100)
  let liquidityScore = 60;
  if (exchange.custodyModel === 'Custodial Order Book') {
    liquidityScore = exchange.apiAccess.includes('FIX Protocol') ? 90 : 82;
    reasonsForMatch.push('Central Limit Order Book (CLOB) infrastructure with API market data feeds');
  } else if (exchange.custodyModel === 'Non-Custodial Order Book') {
    liquidityScore = 82;
    reasonsForMatch.push('Decentralized order book execution architecture');
  } else if (exchange.custodyModel === 'Non-Custodial Aggregator') {
    liquidityScore = 86;
    reasonsForMatch.push('Smart liquidity aggregation across underlying on-chain pools');
  } else if (exchange.custodyModel === 'Non-Custodial AMM') {
    liquidityScore = 76;
    reasonsForMatch.push('Automated Market Maker (AMM) liquidity pool infrastructure');
  } else {
    liquidityScore = 72;
  }

  // 6. Regulatory & geographic compatibility (0-100)
  let regulatoryScore = 55;
  if (isRegulatedAssetCategory(assessment.assetCategory)) {
    regulatoryScore = 30;
  } else if (assessment.regions.includes('Specific countries')) {
    regulatoryScore = 45;
  } else if (
    exchange.category === 'CEX' &&
    exchange.fiatSupport === 'Supported' &&
    assessment.regions.some((r) => r === 'Europe' || r === 'North America' || r === 'Global')
  ) {
    regulatoryScore = 62; // Capped because regulatory status is Not verified
  } else if (exchange.category !== 'CEX') {
    regulatoryScore = 60; // Permissionless access, regulatory status Not verified
  }

  // 7. Documentation readiness (0-100)
  let docScore = 35;
  if (assessment.websiteUrl.trim()) docScore += 15;
  if (assessment.whitepaperUrl.trim()) docScore += 20;
  if (assessment.description.trim().length >= 30) docScore += 10;
  if (coversAudits) docScore += 10;
  if (
    assessment.budgetIncludes.includes('legal-services') ||
    assessment.expensesAlreadyCovered.includes('legal-services')
  ) {
    docScore += 10;
  }
  docScore = Math.min(100, docScore);

  const criteriaBreakdown: CriterionBreakdown[] = [
    {
      key: 'eligibilityCompatibility',
      label: 'Project eligibility & compatibility',
      weight: weights.eligibilityCompatibility,
      rawScore: eligibilityScore,
      weightedContribution: (eligibilityScore * weights.eligibilityCompatibility) / 100,
      rationale: confirmedIncompatibility
        ? 'Incompatible blockchain, asset category, or token standard.'
        : `${matchingChains.length} matching network(s) and ${matchingStandards.length || 'unconfirmed'} standard alignment.`,
    },
    {
      key: 'financialAffordability',
      label: 'Financial affordability',
      weight: weights.financialAffordability,
      rawScore: financialScore,
      weightedContribution: (financialScore * weights.financialAffordability) / 100,
      rationale: financialSuitability,
    },
    {
      key: 'processingTime',
      label: 'Processing time',
      weight: weights.processingTime,
      rawScore: processingScore,
      weightedContribution: (processingScore * weights.processingTime) / 100,
      rationale: processingTimeInfo,
    },
    {
      key: 'marketExposure',
      label: 'Market exposure',
      weight: weights.marketExposure,
      rawScore: exposureScore,
      weightedContribution: (exposureScore * weights.marketExposure) / 100,
      rationale: `${exchange.supportedChains.length} supported chains; fiat support: ${exchange.fiatSupport}.`,
    },
    {
      key: 'liquidityIndicators',
      label: 'Liquidity indicators',
      weight: weights.liquidityIndicators,
      rawScore: liquidityScore,
      weightedContribution: (liquidityScore * weights.liquidityIndicators) / 100,
      rationale: `${exchange.custodyModel} · ${exchange.orderMechanisms[0] ?? 'Standard execution'}.`,
    },
    {
      key: 'regulatoryGeographic',
      label: 'Regulatory & geographic compatibility',
      weight: weights.regulatoryGeographic,
      rawScore: regulatoryScore,
      weightedContribution: (regulatoryScore * weights.regulatoryGeographic) / 100,
      rationale: `Venue regulatory status: ${exchange.regulatoryStatus}; KYC model: ${exchange.kycModel}.`,
    },
    {
      key: 'documentationReadiness',
      label: 'Documentation readiness',
      weight: weights.documentationReadiness,
      rawScore: docScore,
      weightedContribution: (docScore * weights.documentationReadiness) / 100,
      rationale: `Reflects project website, whitepaper, audit, and legal readiness inputs.`,
    },
  ];

  const rawTotalScore = criteriaBreakdown.reduce((sum, c) => sum + c.weightedContribution, 0);
  const compatibilityScore = confirmedIncompatibility
    ? Math.min(35, Math.round(rawTotalScore))
    : Math.round(rawTotalScore);

  // ================= STAGE 3: DATA CONFIDENCE =================
  let dataConfidence: DataConfidenceLevel = 'Publicly reported';
  if (confirmedIncompatibility) {
    dataConfidence = 'Publicly reported';
  } else if (
    hasCriticalMissingInfo ||
    isRegulatedAssetCategory(assessment.assetCategory)
  ) {
    dataConfidence = 'Estimated';
  } else if (matchingChains.length === 0) {
    dataConfidence = 'Unknown';
  }

  // ================= STAGE 4: BUCKET ASSIGNMENT & EXPLANATION =================
  let bucket: MatchBucket;
  let eligibilityLabel: string;

  if (hardFilterStatus === 'confirmed-incompatible') {
    bucket = 'not-suitable';
    eligibilityLabel = 'Confirmed incompatibility';
  } else if (hardFilterStatus === 'potential-incompatible') {
    bucket = compatibilityScore >= 52 ? 'potential' : 'investigate';
    eligibilityLabel = 'Potential incompatibility — review required';
  } else if (hardFilterStatus === 'missing-info') {
    bucket = compatibilityScore >= 60 ? 'potential' : 'investigate';
    eligibilityLabel = 'Missing project/venue information';
  } else {
    if (compatibilityScore >= 66) {
      bucket = 'strong';
      eligibilityLabel = 'Technically compatible';
    } else if (compatibilityScore >= 50) {
      bucket = 'potential';
      eligibilityLabel = 'Technically compatible (moderate fit)';
    } else {
      bucket = 'investigate';
      eligibilityLabel = 'Requires further investigation';
    }
  }

  // Grounded provenance evidence qualifiers & adjustments
  if (
    chainsStatus === 'Outdated' ||
    feeStatus === 'Outdated' ||
    timeStatus === 'Outdated' ||
    regStatus === 'Outdated'
  ) {
    potentialObstacles.push(
      'One or more provenance-tracked attributes are marked Outdated and carry reduced reliability until re-verified.'
    );
  }
  if (
    chainsStatus === 'Conflicting Information' ||
    feeStatus === 'Conflicting Information' ||
    timeStatus === 'Conflicting Information' ||
    regStatus === 'Conflicting Information'
  ) {
    potentialObstacles.push(
      'Conflicting Information detected across sources for this venue; manual review is required before relying on affected attributes.'
    );
  }
  if (regStatus === 'Verified Official' || regStatus === 'Verified Independent') {
    reasonsForMatch.push(
      `Regulatory registrations have ${regStatus.toLowerCase()} source provenance`
    );
  }

  // Adjust overall match confidence based on verified vs unverified/outdated provenance (never inflating scores on missing data)
  const archConfidence = statusToDataConfidence(chainsStatus);
  const commConfidence = statusToDataConfidence(feeStatus);
  const regConfidence = statusToDataConfidence(regStatus);

  if (
    chainsStatus === 'Conflicting Information' ||
    feeStatus === 'Conflicting Information' ||
    timeStatus === 'Conflicting Information' ||
    regStatus === 'Conflicting Information'
  ) {
    dataConfidence = 'Conflicting — review required';
  } else if (
    chainsStatus === 'Outdated' ||
    feeStatus === 'Outdated' ||
    timeStatus === 'Outdated' ||
    regStatus === 'Outdated'
  ) {
    dataConfidence = 'Outdated — reduced reliability';
  } else if (
    (chainsStatus === 'Verified Official' || chainsStatus === 'Verified Independent') &&
    !hasCriticalMissingInfo
  ) {
    dataConfidence =
      chainsStatus === 'Verified Official'
        ? 'Officially verified'
        : 'Independently corroborated';
  }

  // Grounded natural-language explanation derived strictly from ExchangeRecord & Assessment
  const explanationParts: string[] = [];
  if (confirmedIncompatibility) {
    explanationParts.push(
      `${exchange.name} is currently marked not suitable for ${assessment.projectName || 'your project'} based on confirmed technical or asset-class incompatibility (${potentialObstacles[0] ?? 'incompatible specification'}).`
    );
  } else {
    const chainPhrase =
      matchingChains.length > 0
        ? `it supports ${matchingChains.join(', ')}`
        : `its ${exchange.custodyModel} architecture is documented`;
    const stdPhrase =
      matchingStandards.length > 0
        ? ` and is compatible with ${matchingStandards.join(', ')}`
        : '';
    explanationParts.push(
      `${exchange.name} matches your project because ${chainPhrase}${stdPhrase} using ${exchange.custodyModel.toLowerCase()} infrastructure.`
    );

    if (potentialObstacles.length > 0) {
      explanationParts.push(`Key consideration: ${potentialObstacles[0]}`);
    }

    explanationParts.push(
      `Provenance status — listing fee: ${feeStatus ?? exchange.listingFee}, processing time: ${timeStatus ?? exchange.processingTime}, regulatory status: ${regStatus ?? exchange.regulatoryStatus}.`
    );
  }

  const costSummary = getCostStatusSummaryForVenue(exchange.id, assessment, dataset);
  const timelineSummary = getTimelineStatusSummaryForVenue(exchange.id, assessment, dataset);

  return {
    exchangeId: exchange.id,
    bucket,
    hardFilterStatus,
    compatibilityScore,
    matchingChains,
    matchingStandards,
    eligibilityLabel,
    financialSuitability,
    processingTimeInfo,
    dataConfidence,
    confidenceDetails: {
      architecture: archConfidence,
      commercialTerms: commConfidence,
      regulatory: regConfidence,
    },
    reasonsForMatch:
      reasonsForMatch.length > 0
        ? reasonsForMatch
        : ['Venue architecture is documented in the ExchangeMatch™ directory'],
    potentialObstacles,
    missingInformation,
    explanation: explanationParts.join(' '),
    criteriaBreakdown,
    costAvailability: costSummary.availability,
    estimatedCostRange: costSummary.rangeLabel,
    timelineAvailability: timelineSummary.availability,
    estimatedTimelineRange: timelineSummary.rangeLabel,
    dataQualityScore: qualityAssessment.overallScore,
    dataQualityExplanation: qualityAssessment.explanation,
    provenanceAlerts,
  };
}

export function runMatchingAssessment(
  assessment: ProjectAssessment,
  verificationDataset?: PersistedVerificationDataset
): AssessmentMatchingSummary {
  const dataset = verificationDataset ?? createInitialVerificationDataset();
  const normalizedWeights = computeNormalizedWeights(
    assessment.primaryPriority,
    assessment.selectedPriorities
  );

  const results = EXCHANGES.map((ex) =>
    evaluateExchangeMatch(ex, assessment, normalizedWeights, dataset)
  ).sort((a, b) => {
    const bucketRank: Record<MatchBucket, number> = {
      strong: 0,
      potential: 1,
      investigate: 2,
      'not-suitable': 3,
    };
    const diff = bucketRank[a.bucket] - bucketRank[b.bucket];
    if (diff !== 0) return diff;
    return b.compatibilityScore - a.compatibilityScore;
  });

  const strong = results.filter((r) => r.bucket === 'strong').length;
  const potential = results.filter((r) => r.bucket === 'potential').length;
  const investigate = results.filter((r) => r.bucket === 'investigate').length;
  const notSuitable = results.filter((r) => r.bucket === 'not-suitable').length;

  const requiresLegalReview = isRegulatedAssetCategory(assessment.assetCategory);

  const mainObstacles: string[] = [];
  if (requiresLegalReview) {
    mainObstacles.push(
      `${getAssetCategoryLabel(assessment.assetCategory)} classification requires jurisdiction-specific legal review before exchange applications.`
    );
  }
  if (assessment.developmentStage === 'idea' || assessment.developmentStage === 'development') {
    mainObstacles.push(
      'Smart contract and token deployment are incomplete; live trading venues require an audited or deployed on-chain contract.'
    );
  }
  if (assessment.budgetRange === 'under-5k') {
    mainObstacles.push(
      'Total budget below $5,000 limits centralized exchange readiness once liquidity, audits, and integration costs are factored.'
    );
  } else if (assessment.budgetRange === 'tbd') {
    mainObstacles.push(
      'Launch budget is not yet determined; commercial venue affordability cannot be evaluated precisely.'
    );
  }
  if (assessment.blockchains.includes('Other')) {
    mainObstacles.push(
      'Custom/Other blockchain compatibility cannot be verified against standard CEX/DEX listings in Phase 1.'
    );
  }
  mainObstacles.push(
    'Across all Phase 1 demonstration venues, commercial listing fees, acceptance status, and processing timelines are not publicly disclosed or verified.'
  );

  const suggestedNextSteps: string[] = [];
  if (requiresLegalReview) {
    suggestedNextSteps.push(
      'Obtain a jurisdiction-specific legal memorandum confirming token classification and transfer restrictions.'
    );
  }
  if (!assessment.expensesAlreadyCovered.includes('security-audits')) {
    suggestedNextSteps.push(
      'Schedule an independent smart contract security audit prior to submitting venue onboarding questionnaires.'
    );
  }
  if (!assessment.whitepaperUrl.trim()) {
    suggestedNextSteps.push(
      'Publish technical documentation or a whitepaper detailing tokenomics, supply schedule, and governance controls.'
    );
  }
  if (strong + potential >= 2) {
    suggestedNextSteps.push(
      'Shortlist 2 to 5 compatible venues below and open the Comparison Matrix to evaluate custody, network coverage, and API requirements side by side.'
    );
  } else {
    suggestedNextSteps.push(
      'Review the "Requires further investigation" venues and verify network/standard alignment before outreach.'
    );
  }

  return {
    assessment,
    normalizedWeights,
    results,
    counts: {
      strong,
      potential,
      investigate,
      notSuitable,
      compatibleTotal: strong + potential,
    },
    mainObstacles,
    suggestedNextSteps,
    requiresLegalReview,
  };
}
