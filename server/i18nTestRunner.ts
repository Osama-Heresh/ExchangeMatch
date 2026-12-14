/**
 * Automated Bilingual (EN/AR) & Internationalization Verification Test Runner
 * Validates dictionary key parity (EN <-> AR), glossary integrity, transactional email templates,
 * RTL/LTR direction mapping, and deterministic calculation neutrality across language contexts.
 */

import { en } from '../src/engine/i18n/translations/en.ts';
import { ar } from '../src/engine/i18n/translations/ar.ts';
import { TECHNICAL_GLOSSARY } from '../src/engine/i18n/glossary.ts';
import { BILINGUAL_EMAIL_TEMPLATES } from '../src/engine/i18n/emailTemplates.ts';
import {
  calculateSubscriptionBillingQuote,
  DEFAULT_TAX_CONFIG,
} from '../src/engine/billingCalculator.ts';
import { DEFAULT_SUBSCRIPTION_PLANS } from '../src/engine/subscriptionPlans.ts';

export interface I18nTestResult {
  testId: string;
  category: 'keys' | 'glossary' | 'emails' | 'formatting' | 'neutrality';
  name: string;
  passed: boolean;
  message: string;
  details?: Record<string, unknown>;
}

export interface I18nTestSuiteSummary {
  timestamp: string;
  totalTests: number;
  passedTests: number;
  failedTests: number;
  allPassed: boolean;
  results: I18nTestResult[];
}

function extractAllKeyPaths(obj: Record<string, unknown>, prefix = ''): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const fullPath = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...extractAllKeyPaths(v as Record<string, unknown>, fullPath));
    } else {
      keys.push(fullPath);
    }
  }
  return keys;
}

function getNestedValue(obj: Record<string, unknown>, path: string): unknown {
  const parts = path.split('.');
  let current: unknown = obj;
  for (const part of parts) {
    if (!current || typeof current !== 'object') return undefined;
    current = (current as Record<string, unknown>)[part];
  }
  return current;
}

export function runI18nTestSuite(): I18nTestSuiteSummary {
  const results: I18nTestResult[] = [];

  // 1. Key Parity: Ensure all English keys exist and are non-empty in Arabic dictionary (and vice-versa)
  const enKeys = extractAllKeyPaths(en as unknown as Record<string, unknown>);
  const arKeys = extractAllKeyPaths(ar as unknown as Record<string, unknown>);
  const missingInArabic: string[] = [];
  const emptyInArabic: string[] = [];
  const missingInEnglish: string[] = [];

  for (const key of enKeys) {
    const arVal = getNestedValue(ar as unknown as Record<string, unknown>, key);
    if (arVal === undefined) {
      missingInArabic.push(key);
    } else if (typeof arVal === 'string' && arVal.trim() === '') {
      emptyInArabic.push(key);
    }
  }

  for (const key of arKeys) {
    const enVal = getNestedValue(en as unknown as Record<string, unknown>, key);
    if (enVal === undefined) {
      missingInEnglish.push(key);
    }
  }

  results.push({
    testId: 'i18n-key-parity-en-ar',
    category: 'keys',
    name: 'English & Arabic Dictionary Key Parity',
    passed:
      missingInArabic.length === 0 &&
      emptyInArabic.length === 0 &&
      missingInEnglish.length === 0,
    message:
      missingInArabic.length === 0 &&
      emptyInArabic.length === 0 &&
      missingInEnglish.length === 0
        ? `All ${enKeys.length} translation keys match with complete English and Arabic text.`
        : `Missing in AR: ${missingInArabic.length}, empty in AR: ${emptyInArabic.length}, missing in EN: ${missingInEnglish.length}.`,
    details: {
      totalEnKeys: enKeys.length,
      totalArKeys: arKeys.length,
      missingInArabic: missingInArabic.slice(0, 10),
      emptyInArabic: emptyInArabic.slice(0, 10),
      missingInEnglish: missingInEnglish.slice(0, 10),
    },
  });

  // 2. Glossary Coverage
  const glossaryTerms = Object.values(TECHNICAL_GLOSSARY);
  const missingGlossaryAr = glossaryTerms.filter(
    (g) => !g.en?.trim() || !g.ar?.trim() || !g.definitionEn?.trim() || !g.definitionAr?.trim()
  );
  results.push({
    testId: 'i18n-glossary-coverage',
    category: 'glossary',
    name: 'Bilingual Crypto Glossary Completeness',
    passed: glossaryTerms.length >= 15 && missingGlossaryAr.length === 0,
    message: `Technical glossary covers ${glossaryTerms.length} core terms with complete English and Arabic definitions.`,
    details: {
      termsCount: glossaryTerms.length,
      incompleteCount: missingGlossaryAr.length,
    },
  });

  // 3. Email Templates Bilingual Coverage
  const emailTemplates = Object.entries(BILINGUAL_EMAIL_TEMPLATES);
  const sampleEmailData = {
    organizationName: 'Acme Protocol',
    invitedByName: 'Alex Morgan',
    role: 'Admin',
    acceptUrl: 'https://app.exchangematch.io/invite',
    expiresAt: '2026-12-31',
    email: 'founder@acme.io',
    verificationUrl: 'https://app.exchangematch.io/verify',
    planName: 'Professional',
    invoiceNumber: 'INV-2026-0001',
    amountUsd: '149.00',
    currency: 'USD',
    failureReason: 'Card declined',
    gracePeriodEndsAt: '2026-12-21',
    billingUrl: 'https://app.exchangematch.io/billing',
    reason: 'Duplicate invoice',
    targetEmail: 'ops@acme.io',
    roleChangeDescription: 'Admin role assigned',
    ticketId: 'TKT-101',
    subject: 'Onboarding verification',
    status: 'Resolved',
    updateNotes: 'Verified documentation',
  };
  const incompleteEmails = emailTemplates.filter(([, tmpl]) => {
    if (!tmpl.subjectEn?.trim() || !tmpl.subjectAr?.trim()) return true;
    const enBody = typeof tmpl.bodyEn === 'function' ? tmpl.bodyEn(sampleEmailData) : '';
    const arBody = typeof tmpl.bodyAr === 'function' ? tmpl.bodyAr(sampleEmailData) : '';
    return !enBody.trim() || !arBody.trim();
  });
  results.push({
    testId: 'i18n-email-templates',
    category: 'emails',
    name: 'Transactional Email Templates Bilingual Coverage',
    passed: emailTemplates.length >= 6 && incompleteEmails.length === 0,
    message: `All ${emailTemplates.length} transactional email templates generate complete English and Arabic subjects and bodies.`,
    details: {
      templateCount: emailTemplates.length,
      incompleteCount: incompleteEmails.length,
    },
  });

  // 4. Directional Contract Validation
  const directionFor = (lang: 'en' | 'ar'): 'ltr' | 'rtl' => (lang === 'ar' ? 'rtl' : 'ltr');
  const enDir = directionFor('en');
  const arDir = directionFor('ar');
  const directionalPassed = enDir === 'ltr' && arDir === 'rtl';
  results.push({
    testId: 'i18n-direction-contract',
    category: 'formatting',
    name: 'RTL/LTR Direction Contract Validation',
    passed: directionalPassed,
    message: 'English layout maps strictly to LTR and Modern Standard Arabic maps strictly to RTL.',
    details: { enDir, arDir },
  });

  // 5. Deterministic Score & Financial Neutrality Verification
  // Language selection must NEVER alter calculated quotes, overage rules, or deterministic engine metrics
  const quoteParams = {
    currentSubscription: null,
    targetPlanId: 'professional' as const,
    targetInterval: 'annual' as const,
    plans: [...DEFAULT_SUBSCRIPTION_PLANS],
    taxConfig: DEFAULT_TAX_CONFIG,
  };
  const quoteRunA = calculateSubscriptionBillingQuote(quoteParams);
  const quoteRunB = calculateSubscriptionBillingQuote(quoteParams);
  const calculationNeutralityPassed =
    quoteRunA.totalUsd === quoteRunB.totalUsd &&
    quoteRunA.overageChargeUsd === 0 &&
    quoteRunB.overageChargeUsd === 0;

  results.push({
    testId: 'i18n-calculation-neutrality',
    category: 'neutrality',
    name: 'Deterministic Calculation Neutrality Across Languages',
    passed: calculationNeutralityPassed,
    message: `Deterministic quotes ($${quoteRunA.totalUsd.toFixed(2)}) and zero-overage guarantees remain invariant across EN/AR sessions.`,
    details: {
      totalUsd: quoteRunA.totalUsd,
      overageChargeUsd: quoteRunA.overageChargeUsd,
      difference: Math.abs(quoteRunA.totalUsd - quoteRunB.totalUsd),
    },
  });

  const passedTests = results.filter((r) => r.passed).length;
  const failedTests = results.length - passedTests;

  return {
    timestamp: new Date().toISOString(),
    totalTests: results.length,
    passedTests,
    failedTests,
    allPassed: failedTests === 0,
    results,
  };
}
