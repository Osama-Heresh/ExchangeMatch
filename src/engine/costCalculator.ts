import {
  ILLUSTRATIVE_PREP_COST_ESTIMATES,
  getListingCostRecord,
} from '../data/costTimelineRecords';
import { getExchangeById } from '../data/exchanges';
import { BudgetRangeId, ProjectAssessment } from '../types/assessment';
import {
  CostCalculationInput,
  CostCalculationResult,
  CostCategoryId,
  CostVerificationStatus,
  EvaluatedCostComponent,
  LaunchRequirementsConfig,
} from '../types/intelligence';
import { PersistedVerificationDataset } from '../types/verification';
import { getEffectiveField } from './verificationEngine';

export function formatUsd(amount: number | null): string {
  if (amount === null || Number.isNaN(amount)) return 'Undisclosed';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatUsdRange(min: number | null, max: number | null): string {
  if (min === null || max === null) return 'Insufficient data';
  if (min === max) return formatUsd(min);
  return `${formatUsd(min)}–${formatUsd(max)}`;
}

export function getAssessmentBudgetMidpoint(range: BudgetRangeId | ''): number | null {
  switch (range) {
    case 'under-5k':
      return 4500;
    case '5k-10k':
      return 10000;
    case '10k-25k':
      return 25000;
    case '25k-50k':
      return 50000;
    case '50k-100k':
      return 100000;
    case '100k-250k':
      return 250000;
    case '250k-500k':
      return 500000;
    case 'above-500k':
      return 600000;
    case 'tbd':
    case '':
      return null;
  }
}

function isCategoryIncluded(
  categoryId: CostCategoryId,
  reqs: LaunchRequirementsConfig
): boolean {
  switch (categoryId) {
    case 'exchange-listing-fee':
      return true;
    case 'legal-regulatory':
      return reqs.includeLegal;
    case 'security-audit':
      return reqs.includeAudits;
    case 'tokenomics-docs':
      return reqs.includeDocs;
    case 'blockchain-integration':
      return reqs.includeIntegration;
    case 'market-making':
      return reqs.includeMarketMaking;
    case 'liquidity-provision':
      return reqs.includeLiquidity;
    case 'marketing-launch':
      return reqs.includeMarketing;
    case 'operational-other':
      return reqs.includeOperational;
  }
}

function isCoveredInAssessment(
  categoryId: CostCategoryId,
  assessment?: ProjectAssessment | null
): boolean {
  if (!assessment) return false;
  switch (categoryId) {
    case 'exchange-listing-fee':
      return assessment.expensesAlreadyCovered.includes('listing-fees');
    case 'legal-regulatory':
      return assessment.expensesAlreadyCovered.includes('legal-services');
    case 'security-audit':
      return assessment.expensesAlreadyCovered.includes('security-audits');
    case 'blockchain-integration':
      return assessment.expensesAlreadyCovered.includes('technical-integration');
    case 'market-making':
      return assessment.expensesAlreadyCovered.includes('market-making');
    case 'liquidity-provision':
      return assessment.expensesAlreadyCovered.includes('initial-liquidity');
    case 'marketing-launch':
      return assessment.expensesAlreadyCovered.includes('marketing');
    default:
      return false;
  }
}

export function calculateListingCosts(
  input: CostCalculationInput,
  assessment?: ProjectAssessment | null,
  verificationDataset?: PersistedVerificationDataset | null
): CostCalculationResult {
  const exchange = getExchangeById(input.exchangeId);
  const record = getListingCostRecord(input.exchangeId);

  if (!exchange || !record) {
    return {
      exchangeId: input.exchangeId,
      currency: 'USD',
      components: [],
      hasSufficientExpenseData: false,
      insufficientDataReason: 'Selected exchange cost record was not found.',
      minEstimatedExpense: null,
      maxEstimatedExpense: null,
      expectedPlanningExpense: null,
      verifiedSubtotal: { min: 0, max: 0 },
      estimatedSubtotal: { min: 0, max: 0 },
      userEnteredSubtotal: { min: 0, max: 0 },
      unknownExpenseCount: 0,
      unknownExpenseLabels: [],
      capitalRequirements: {
        minCapital: null,
        maxCapital: null,
        unknownCapitalCount: 0,
        items: [],
      },
      budgetAvailableUsd: null,
      budgetComparisonLabel: 'No budget specified',
      budgetRemainingMin: null,
      budgetRemainingMax: null,
      dataAvailabilityLabel: 'Unavailable',
      confidence: 'Insufficient evidence',
    };
  }

  const activeAssessment = input.useProjectAssessment ? assessment : null;

  const evaluated: EvaluatedCostComponent[] = record.components.map((comp) => {
    const reqIncluded = isCategoryIncluded(comp.id, input.launchRequirements);
    const applicable = comp.isApplicable && reqIncluded;
    const coveredSeparately = applicable && isCoveredInAssessment(comp.id, activeAssessment);
    const override = input.userOverrides[comp.id];

    const hasUserMin = override && override.minAmount !== null && override.minAmount >= 0;
    const hasUserMax = override && override.maxAmount !== null && override.maxAmount >= 0;
    const isUserEntered = Boolean(hasUserMin || hasUserMax);

    if (!applicable) {
      return {
        ...comp,
        isApplicable: false,
        effectiveStatus: comp.status === 'Not applicable' ? 'Not applicable' : 'Not applicable',
        effectiveMin: null,
        effectiveMax: null,
        effectiveExpected: null,
        isUserEntered: false,
        isCoveredSeparately: false,
      };
    }

    if (coveredSeparately) {
      return {
        ...comp,
        effectiveStatus: 'User-provided estimate',
        effectiveMin: 0,
        effectiveMax: 0,
        effectiveExpected: 0,
        isUserEntered: false,
        isCoveredSeparately: true,
        notes: `${comp.notes} Marked as already covered in your Project Assessment.`,
      };
    }

    if (isUserEntered && override) {
      const minVal = override.minAmount ?? override.maxAmount ?? 0;
      const maxVal = override.maxAmount ?? override.minAmount ?? 0;
      const orderedMin = Math.min(minVal, maxVal);
      const orderedMax = Math.max(minVal, maxVal);
      return {
        ...comp,
        effectiveStatus: 'User-provided estimate',
        effectiveMin: orderedMin,
        effectiveMax: orderedMax,
        effectiveExpected: Math.round((orderedMin + orderedMax) / 2),
        isUserEntered: true,
        isCoveredSeparately: false,
      };
    }

    // Apply illustrative third-party prep estimate ONLY if explicitly toggled AND never to exchange-listing-fee
    const illustrative =
      input.includeIllustrativePrep && comp.id !== 'exchange-listing-fee'
        ? ILLUSTRATIVE_PREP_COST_ESTIMATES[comp.id]
        : undefined;

    if (illustrative && comp.status === 'Not publicly disclosed') {
      return {
        ...comp,
        effectiveStatus: 'Third-party estimate',
        effectiveMin: illustrative.min,
        effectiveMax: illustrative.max,
        effectiveExpected: Math.round((illustrative.min + illustrative.max) / 2),
        isUserEntered: false,
        isCoveredSeparately: false,
        notes: illustrative.note,
      };
    }

    const effectiveExpected =
      comp.minAmount !== null && comp.maxAmount !== null
        ? Math.round((comp.minAmount + comp.maxAmount) / 2)
        : comp.expectedAmount;

    return {
      ...comp,
      effectiveStatus: comp.status,
      effectiveMin: comp.minAmount,
      effectiveMax: comp.maxAmount,
      effectiveExpected,
      isUserEntered: false,
      isCoveredSeparately: false,
    };
  });

  // Separate Service/Prep Expenses vs Capital Requirements
  const expenseItems = evaluated.filter((c) => c.isApplicable && c.group !== 'capital');
  const capitalItems = evaluated.filter((c) => c.isApplicable && c.group === 'capital');

  const verifiedSubtotal = { min: 0, max: 0 };
  const estimatedSubtotal = { min: 0, max: 0 };
  const userEnteredSubtotal = { min: 0, max: 0 };
  const unknownExpenseLabels: string[] = [];

  for (const item of expenseItems) {
    if (item.effectiveMin === null || item.effectiveMax === null) {
      unknownExpenseLabels.push(item.label);
      continue;
    }

    if (
      item.effectiveStatus === 'Verified official fee' ||
      item.effectiveStatus === 'Publicly reported fee'
    ) {
      verifiedSubtotal.min += item.effectiveMin;
      verifiedSubtotal.max += item.effectiveMax;
    } else if (item.effectiveStatus === 'User-provided estimate') {
      userEnteredSubtotal.min += item.effectiveMin;
      userEnteredSubtotal.max += item.effectiveMax;
    } else if (item.effectiveStatus === 'Third-party estimate') {
      estimatedSubtotal.min += item.effectiveMin;
      estimatedSubtotal.max += item.effectiveMax;
    }
  }

  const pricedExpenseCount = expenseItems.length - unknownExpenseLabels.length;
  const hasSufficientExpenseData = pricedExpenseCount > 0;

  const minEstimatedExpense = hasSufficientExpenseData
    ? verifiedSubtotal.min + estimatedSubtotal.min + userEnteredSubtotal.min
    : null;
  const maxEstimatedExpense = hasSufficientExpenseData
    ? verifiedSubtotal.max + estimatedSubtotal.max + userEnteredSubtotal.max
    : null;
  const expectedPlanningExpense =
    minEstimatedExpense !== null && maxEstimatedExpense !== null && unknownExpenseLabels.length === 0
      ? Math.round((minEstimatedExpense + maxEstimatedExpense) / 2)
      : null;

  let insufficientDataReason: string | null = null;
  if (!hasSufficientExpenseData) {
    insufficientDataReason = `${exchange.name} does not publicly disclose venue listing or integration fees, and no third-party or user-entered estimates are currently active. Unknown fees are never treated as $0.`;
  } else if (unknownExpenseLabels.length > 0) {
    insufficientDataReason = `Partial subtotal only: ${unknownExpenseLabels.length} applicable expense item(s) remain undisclosed (${unknownExpenseLabels.join(', ')}). Unknown costs are excluded rather than treated as $0.`;
  }

  // Capital Requirements (strictly separate from service fees)
  let capMinSum = 0;
  let capMaxSum = 0;
  let unknownCapitalCount = 0;
  let pricedCapitalCount = 0;
  for (const cap of capitalItems) {
    if (cap.effectiveMin === null || cap.effectiveMax === null) {
      unknownCapitalCount += 1;
    } else {
      capMinSum += cap.effectiveMin;
      capMaxSum += cap.effectiveMax;
      pricedCapitalCount += 1;
    }
  }

  const budgetAvailableUsd =
    input.customBudgetUsd !== null && input.customBudgetUsd >= 0
      ? input.customBudgetUsd
      : activeAssessment
        ? getAssessmentBudgetMidpoint(activeAssessment.budgetRange)
        : null;

  let budgetRemainingMin: number | null = null;
  let budgetRemainingMax: number | null = null;
  let budgetComparisonLabel = 'No budget configured';

  if (budgetAvailableUsd !== null && minEstimatedExpense !== null && maxEstimatedExpense !== null) {
    const totalCommittedMax = maxEstimatedExpense + (pricedCapitalCount > 0 ? capMaxSum : 0);
    const totalCommittedMin = minEstimatedExpense + (pricedCapitalCount > 0 ? capMinSum : 0);
    budgetRemainingMin = budgetAvailableUsd - totalCommittedMax;
    budgetRemainingMax = budgetAvailableUsd - totalCommittedMin;

    if (unknownExpenseLabels.length > 0) {
      budgetComparisonLabel =
        budgetRemainingMin < 0
          ? `Potential shortfall against known costs (undisclosed fees excluded)`
          : `Remaining against known costs only (undisclosed fees excluded)`;
    } else {
      budgetComparisonLabel =
        budgetRemainingMin < 0 ? 'Budget shortfall projected' : 'Within planned budget';
    }
  } else if (budgetAvailableUsd !== null) {
    budgetComparisonLabel = 'Cannot compare — all applicable venue costs are undisclosed';
  }

  // Honest data availability & confidence
  const hasVenueFeeDisclosed =
    record.overallStatus === 'Verified official fee' ||
    record.overallStatus === 'Publicly reported fee' ||
    record.overallStatus === 'Not applicable';

  let dataAvailabilityLabel = 'Venue fees not publicly disclosed';
  if (record.overallStatus === 'Not applicable') {
    dataAvailabilityLabel = 'No centralized listing fee (permissionless protocol)';
  } else if (userEnteredSubtotal.max > 0) {
    dataAvailabilityLabel = 'User estimates supplied · Venue fee undisclosed';
  } else if (input.includeIllustrativePrep) {
    dataAvailabilityLabel = 'Illustrative prep estimates · Venue fee undisclosed';
  }

  // Provenance check: if listingFees is Outdated or Conflicting in Phase 2.3 dataset, surface explicitly
  if (verificationDataset) {
    const feeProv = getEffectiveField(verificationDataset, input.exchangeId, 'listingFees');
    if (feeProv?.freshness.effectiveStatus === 'Outdated') {
      dataAvailabilityLabel = `Outdated listing fee provenance (${feeProv.freshness.daysOverdue}d overdue)`;
    } else if (feeProv?.freshness.effectiveStatus === 'Conflicting Information') {
      dataAvailabilityLabel = 'Conflicting fee sources — admin review required';
    } else if (
      feeProv?.freshness.effectiveStatus === 'Verified Official' ||
      feeProv?.freshness.effectiveStatus === 'Verified Independent'
    ) {
      dataAvailabilityLabel = `${feeProv.freshness.effectiveStatus} (${feeProv.field.sourceName})`;
    }
  }

  const confidence: CostCalculationResult['confidence'] =
    hasVenueFeeDisclosed && unknownExpenseLabels.length === 0
      ? 'Moderate'
      : pricedExpenseCount > 0
        ? 'Limited'
        : 'Insufficient evidence';

  return {
    exchangeId: input.exchangeId,
    currency: 'USD',
    components: evaluated,
    hasSufficientExpenseData,
    insufficientDataReason,
    minEstimatedExpense,
    maxEstimatedExpense,
    expectedPlanningExpense,
    verifiedSubtotal,
    estimatedSubtotal,
    userEnteredSubtotal,
    unknownExpenseCount: unknownExpenseLabels.length,
    unknownExpenseLabels,
    capitalRequirements: {
      minCapital: pricedCapitalCount > 0 ? capMinSum : null,
      maxCapital: pricedCapitalCount > 0 ? capMaxSum : null,
      unknownCapitalCount,
      items: capitalItems,
    },
    budgetAvailableUsd,
    budgetComparisonLabel,
    budgetRemainingMin,
    budgetRemainingMax,
    dataAvailabilityLabel,
    confidence,
  };
}

export function buildCostComparisonCsv(
  results: { exchangeName: string; category: string; result: CostCalculationResult }[]
): string {
  const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const headers = [
    'Exchange',
    'Category',
    'Availability Status',
    'Confidence',
    'Min Known Expenses (USD)',
    'Max Known Expenses (USD)',
    'Undisclosed Expense Items',
    'Min Liquidity/MM Capital (USD)',
    'Max Liquidity/MM Capital (USD)',
    'Budget Status',
  ];

  const rows = results.map(({ exchangeName, category, result }) => [
    exchangeName,
    category,
    result.dataAvailabilityLabel,
    result.confidence,
    result.minEstimatedExpense !== null ? String(result.minEstimatedExpense) : 'Insufficient data',
    result.maxEstimatedExpense !== null ? String(result.maxEstimatedExpense) : 'Insufficient data',
    String(result.unknownExpenseCount),
    result.capitalRequirements.minCapital !== null
      ? String(result.capitalRequirements.minCapital)
      : 'Undisclosed / N/A',
    result.capitalRequirements.maxCapital !== null
      ? String(result.capitalRequirements.maxCapital)
      : 'Undisclosed / N/A',
    result.budgetComparisonLabel,
  ]);

  return [headers, ...rows].map((r) => r.map(escape).join(',')).join('\n');
}

export function getCostStatusSummaryForVenue(
  exchangeId: string,
  assessment?: ProjectAssessment | null,
  verificationDataset?: PersistedVerificationDataset | null
): { availability: string; rangeLabel: string; status: CostVerificationStatus } {
  const rec = getListingCostRecord(exchangeId);
  if (!rec) {
    return {
      availability: 'Unavailable',
      rangeLabel: 'Not publicly disclosed',
      status: 'Not publicly disclosed',
    };
  }
  const res = calculateListingCosts(
    {
      exchangeId,
      useProjectAssessment: Boolean(assessment),
      includeIllustrativePrep: false,
      customBudgetUsd: null,
      launchRequirements: {
        includeLegal: true,
        includeAudits: true,
        includeDocs: true,
        includeIntegration: true,
        includeMarketMaking: true,
        includeLiquidity: true,
        includeMarketing: false,
        includeOperational: false,
      },
      userOverrides: {},
    },
    assessment,
    verificationDataset
  );
  return {
    availability: res.dataAvailabilityLabel,
    rangeLabel: res.hasSufficientExpenseData
      ? formatUsdRange(res.minEstimatedExpense, res.maxEstimatedExpense)
      : rec.overallStatus === 'Not applicable'
        ? 'No venue application fee (prep/liquidity vary)'
        : 'Not publicly disclosed',
    status: rec.overallStatus,
  };
}
