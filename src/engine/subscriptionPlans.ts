import type { SubscriptionPlanDefinition, SubscriptionPlanId } from '../types/billing.ts';

export const DEFAULT_SUBSCRIPTION_PLANS: readonly SubscriptionPlanDefinition[] = [
  {
    planId: 'free',
    name: 'Free',
    targetAudience: 'Individual explorers and early-stage founders',
    summary:
      'Public exchange discovery, comparison, deterministic compatibility scoring, and an introductory personal workspace.',
    monthlyPriceUsd: 0,
    annualPriceUsd: 0,
    trialDays: 0,
    isActive: true,
    quotas: {
      maxSeats: 1,
      maxActiveProjects: 1,
      maxStorageMb: 5,
      maxMonthlyAiRequests: 10,
      maxMonthlyExports: 3,
      maxDocumentsPerProject: 3,
    },
    features: {
      cloudProjects: true,
      teamCollaboration: false,
      privateDocumentVault: false,
      aiAssistantAndMatch: true,
      aiPrepAndStrategyReports: false,
      csvJsonExport: true,
      usageAnalyticsDashboard: false,
      priorityVerificationQueue: false,
    },
  },
  {
    planId: 'starter',
    name: 'Starter',
    targetAudience: 'Individual founders and small projects',
    summary:
      'Cloud project synchronization, AI listing preparation plans, strategy reports, and starter document vault capacity.',
    monthlyPriceUsd: 49,
    annualPriceUsd: 468, // $39/mo billed annually
    trialDays: 14,
    isActive: true,
    quotas: {
      maxSeats: 3,
      maxActiveProjects: 3,
      maxStorageMb: 50,
      maxMonthlyAiRequests: 75,
      maxMonthlyExports: 25,
      maxDocumentsPerProject: 15,
    },
    features: {
      cloudProjects: true,
      teamCollaboration: true,
      privateDocumentVault: true,
      aiAssistantAndMatch: true,
      aiPrepAndStrategyReports: true,
      csvJsonExport: true,
      usageAnalyticsDashboard: true,
      priorityVerificationQueue: false,
    },
  },
  {
    planId: 'professional',
    name: 'Professional',
    targetAudience: 'Active token projects and small teams',
    summary:
      'Multi-member collaboration, expanded private diligence vault, high AI research throughput, and multi-scenario listing workspaces.',
    monthlyPriceUsd: 149,
    annualPriceUsd: 1428, // $119/mo billed annually
    trialDays: 14,
    highlighted: true,
    isActive: true,
    quotas: {
      maxSeats: 10,
      maxActiveProjects: 15,
      maxStorageMb: 500,
      maxMonthlyAiRequests: 400,
      maxMonthlyExports: 200,
      maxDocumentsPerProject: 50,
    },
    features: {
      cloudProjects: true,
      teamCollaboration: true,
      privateDocumentVault: true,
      aiAssistantAndMatch: true,
      aiPrepAndStrategyReports: true,
      csvJsonExport: true,
      usageAnalyticsDashboard: true,
      priorityVerificationQueue: false,
    },
  },
  {
    planId: 'business',
    name: 'Business',
    targetAudience: 'Established projects, multi-asset studios, and advisory teams',
    summary:
      'Enterprise organization capacity, 5 GB private storage vault, high-volume AI intelligence, priority verification requests, and custom overrides.',
    monthlyPriceUsd: 399,
    annualPriceUsd: 3828, // $319/mo billed annually
    trialDays: 14,
    isActive: true,
    quotas: {
      maxSeats: 30,
      maxActiveProjects: 50,
      maxStorageMb: 5000,
      maxMonthlyAiRequests: 2000,
      maxMonthlyExports: 2000,
      maxDocumentsPerProject: 200,
    },
    features: {
      cloudProjects: true,
      teamCollaboration: true,
      privateDocumentVault: true,
      aiAssistantAndMatch: true,
      aiPrepAndStrategyReports: true,
      csvJsonExport: true,
      usageAnalyticsDashboard: true,
      priorityVerificationQueue: true,
    },
  },
] as const;

export const PLAN_ORDER: readonly SubscriptionPlanId[] = [
  'free',
  'starter',
  'professional',
  'business',
] as const;

export function getPlanDefinition(
  planId: SubscriptionPlanId,
  catalog: readonly SubscriptionPlanDefinition[] = DEFAULT_SUBSCRIPTION_PLANS
): SubscriptionPlanDefinition {
  return (
    catalog.find((p) => p.planId === planId) ??
    DEFAULT_SUBSCRIPTION_PLANS.find((p) => p.planId === planId) ??
    DEFAULT_SUBSCRIPTION_PLANS[0]
  );
}

export function getNextUpgradePlanId(current: SubscriptionPlanId): SubscriptionPlanId | null {
  const idx = PLAN_ORDER.indexOf(current);
  if (idx < 0 || idx >= PLAN_ORDER.length - 1) return null;
  return PLAN_ORDER[idx + 1];
}
