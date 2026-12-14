import { EXCHANGES } from './exchanges';
import { getListingCostRecord } from './costTimelineRecords';
import { ExchangeRecord } from '../types/exchange';
import {
  ExchangeFieldVerification,
  ExchangeSource,
  PersistedVerificationDataset,
  ReviewSchedule,
  VerificationHistory,
} from '../types/verification';

export const BASELINE_COLLECTION_DATE = '2026-12-13';
export const LOCAL_STORAGE_AUDIT_NOTICE =
  'Stored in browser localStorage (append-only application log). Not tamper-proof; production Firebase/server audit enforcement is planned for a subsequent phase.';

export const DEFAULT_REVIEW_SCHEDULE: ReviewSchedule = {
  overduePolicy: 'mark-outdated',
  rules: [
    {
      category: 'official-website-contact',
      label: 'Official website and contact information',
      intervalDays: 90,
      notes: 'Internal review cadence for corporate domain, HQ disclosures, and official portals.',
    },
    {
      category: 'supported-blockchains-networks',
      label: 'Supported blockchains and networks',
      intervalDays: 60,
      notes: 'Internal review cadence for L1/L2 chain support and token standards.',
    },
    {
      category: 'listing-application-availability',
      label: 'Listing application availability',
      intervalDays: 30,
      notes: 'Internal review cadence for open/paused listing submission portals.',
    },
    {
      category: 'listing-fees',
      label: 'Listing fees',
      intervalDays: 30,
      notes: 'Internal review cadence for published listing fee schedules or disclosures.',
    },
    {
      category: 'application-requirements',
      label: 'Application requirements',
      intervalDays: 60,
      notes: 'Internal review cadence for required KYB, documentation, and technical checklists.',
    },
    {
      category: 'processing-times',
      label: 'Processing times',
      intervalDays: 30,
      notes: 'Internal review cadence for published review, due diligence, and onboarding SLAs.',
    },
    {
      category: 'trading-pairs-markets',
      label: 'Trading pairs and markets',
      intervalDays: 30,
      notes: 'Internal review cadence for active spot, perpetual, or marketplace market formats.',
    },
    {
      category: 'regulatory-disclosures',
      label: 'Regulatory disclosures',
      intervalDays: 30,
      notes: 'Internal review cadence for licenses, registrations, and restricted jurisdictions.',
    },
    {
      category: 'security-certifications',
      label: 'Security certifications',
      intervalDays: 90,
      notes: 'Internal review cadence for third-party audits, SOC/ISO attestations, and custody disclosures.',
    },
  ],
};

function buildBaselineSources(): ExchangeSource[] {
  return EXCHANGES.map((ex) => ({
    sourceId: `src_domain_${ex.id}`,
    title: `${ex.name} Official Domain Entry`,
    publisher: ex.name,
    category: 'Official exchange website',
    url: `https://${ex.officialDomain}`,
    publicationDate: null,
    dateAccessed: BASELINE_COLLECTION_DATE,
    reliability: 'Pending Assessment',
    relatedExchangeIds: [ex.id],
    relatedAttributeKeys: [
      'exchangeName',
      'officialWebsite',
      'venueCategory',
      'custodyModel',
      'supportedBlockchains',
      'tokenStandards',
      'apiAvailability',
    ],
    notes:
      'Baseline primary domain captured during Phase 1 demonstration audit. Individual technical, commercial, and regulatory claims still require manual primary-document review.',
    reviewer: null,
    status: 'Pending Review',
    supersededBySourceId: null,
  }));
}

function makeField(
  partial: Omit<
    ExchangeFieldVerification,
    'dateCollected' | 'dateLastVerified' | 'reviewer' | 'nextReviewDate'
  > & {
    dateLastVerified?: string | null;
    reviewer?: string | null;
    nextReviewDate?: string | null;
  }
): ExchangeFieldVerification {
  return {
    ...partial,
    dateCollected: BASELINE_COLLECTION_DATE,
    dateLastVerified: partial.dateLastVerified ?? null,
    reviewer: partial.reviewer ?? null,
    nextReviewDate: partial.nextReviewDate ?? null,
  };
}

export function buildAuditFieldsForExchange(ex: ExchangeRecord): ExchangeFieldVerification[] {
  const isPermissionlessAmm = ex.custodyModel === 'Non-Custodial AMM';
  const isMarketplaceProtocol = ex.custodyModel === 'Non-Custodial Marketplace Protocol';
  const isSelfServiceOnChain = isPermissionlessAmm || isMarketplaceProtocol;
  const costRec = getListingCostRecord(ex.id);
  const domainSourceId = `src_domain_${ex.id}`;
  const domainUrl = `https://${ex.officialDomain}`;

  const hqDisclosed = ex.hqLocation !== 'Not publicly disclosed';

  return [
    // ================= GENERAL INFORMATION =================
    makeField({
      attributeKey: 'exchangeName',
      attributeLabel: 'Exchange Name',
      domainCategory: 'General',
      scheduleCategory: 'official-website-contact',
      currentValue: ex.name,
      verificationStatus: 'Publicly Reported',
      sourceType: 'Official exchange website',
      sourceId: domainSourceId,
      sourceName: `${ex.name} Official Domain Entry`,
      sourceUrl: domainUrl,
      verificationNotes:
        'Cataloged from official venue domain in Phase 1 demonstration dataset; awaiting formal reviewer sign-off.',
      confidenceLevel: 'Moderate',
    }),
    makeField({
      attributeKey: 'officialWebsite',
      attributeLabel: 'Official Website',
      domainCategory: 'General',
      scheduleCategory: 'official-website-contact',
      currentValue: domainUrl,
      verificationStatus: 'Publicly Reported',
      sourceType: 'Official exchange website',
      sourceId: domainSourceId,
      sourceName: `${ex.name} Official Domain Entry`,
      sourceUrl: domainUrl,
      verificationNotes:
        'Primary domain recorded during catalog setup; TLS/corporate entity ownership pending manual verification.',
      confidenceLevel: 'Moderate',
    }),
    makeField({
      attributeKey: 'hqLocation',
      attributeLabel: 'Headquarters (if publicly established)',
      domainCategory: 'General',
      scheduleCategory: 'official-website-contact',
      currentValue: ex.hqLocation,
      verificationStatus: hqDisclosed ? 'Not Verified' : 'Not Publicly Disclosed',
      sourceType: hqDisclosed ? 'Internal baseline catalog' : 'None',
      sourceId: hqDisclosed ? domainSourceId : null,
      sourceName: hqDisclosed ? `${ex.name} Official Domain Entry` : 'Not publicly disclosed',
      sourceUrl: hqDisclosed ? domainUrl : null,
      verificationNotes: hqDisclosed
        ? 'Jurisdiction requires manual verification against corporate Terms of Service or regulatory filings.'
        : 'Venue does not establish a single public headquarters jurisdiction in baseline catalog.',
      confidenceLevel: 'Insufficient evidence',
    }),
    makeField({
      attributeKey: 'venueCategory',
      attributeLabel: 'Venue Category',
      domainCategory: 'General',
      scheduleCategory: 'official-website-contact',
      currentValue: ex.category,
      verificationStatus: 'Publicly Reported',
      sourceType: 'Official exchange website',
      sourceId: domainSourceId,
      sourceName: `${ex.name} Official Domain Entry`,
      sourceUrl: domainUrl,
      verificationNotes: `Classified as ${ex.category} (${ex.custodyModel}) in Phase 1 audit.`,
      confidenceLevel: 'Moderate',
    }),
    makeField({
      attributeKey: 'supportedCountries',
      attributeLabel: 'Supported Countries & Restricted Regions',
      domainCategory: 'General',
      scheduleCategory: 'regulatory-disclosures',
      currentValue: 'Not verified — regional availability requires primary-source check',
      verificationStatus: 'Not Verified',
      sourceType: 'None',
      sourceId: null,
      sourceName: 'No primary source linked',
      sourceUrl: null,
      verificationNotes:
        'Supported/restricted jurisdictions have not yet been audited against official Terms of Service.',
      confidenceLevel: 'Insufficient evidence',
    }),
    makeField({
      attributeKey: 'contactInformation',
      attributeLabel: 'Official Contact & Listing Desk Info',
      domainCategory: 'General',
      scheduleCategory: 'official-website-contact',
      currentValue: 'Not verified — official listing contact channel pending review',
      verificationStatus: 'Not Verified',
      sourceType: 'None',
      sourceId: null,
      sourceName: 'No primary source linked',
      sourceUrl: null,
      verificationNotes: 'Requires manual confirmation of official issuer application/support portal.',
      confidenceLevel: 'Insufficient evidence',
    }),

    // ================= TECHNICAL INFORMATION =================
    makeField({
      attributeKey: 'supportedBlockchains',
      attributeLabel: 'Supported Blockchains',
      domainCategory: 'Technical',
      scheduleCategory: 'supported-blockchains-networks',
      currentValue: ex.supportedChains.join(', '),
      verificationStatus: 'Publicly Reported',
      sourceType: 'Official exchange website',
      sourceId: domainSourceId,
      sourceName: `${ex.name} Official Domain Entry`,
      sourceUrl: domainUrl,
      verificationNotes:
        'Baseline chain list recorded during Phase 1 inspection; live deposit/withdrawal parity requires technical docs verification.',
      confidenceLevel: 'Limited',
    }),
    makeField({
      attributeKey: 'tokenStandards',
      attributeLabel: 'Supported Token Standards',
      domainCategory: 'Technical',
      scheduleCategory: 'supported-blockchains-networks',
      currentValue: ex.tokenStandards.join(', '),
      verificationStatus: 'Publicly Reported',
      sourceType: 'Official exchange website',
      sourceId: domainSourceId,
      sourceName: `${ex.name} Official Domain Entry`,
      sourceUrl: domainUrl,
      verificationNotes: 'Baseline standard list from architectural audit; requires official asset-spec verification.',
      confidenceLevel: 'Limited',
    }),
    makeField({
      attributeKey: 'custodyModel',
      attributeLabel: 'Custody Model',
      domainCategory: 'Technical',
      scheduleCategory: 'security-certifications',
      currentValue: ex.custodyModel,
      verificationStatus: 'Publicly Reported',
      sourceType: 'Official exchange website',
      sourceId: domainSourceId,
      sourceName: `${ex.name} Official Domain Entry`,
      sourceUrl: domainUrl,
      verificationNotes: `Settlement architecture: ${ex.settlementLayer}.`,
      confidenceLevel: 'Moderate',
    }),
    makeField({
      attributeKey: 'depositWithdrawalNetworks',
      attributeLabel: 'Deposit & Withdrawal Networks',
      domainCategory: 'Technical',
      scheduleCategory: 'supported-blockchains-networks',
      currentValue: isSelfServiceOnChain
        ? `On-chain non-custodial settlement on ${ex.supportedChains.join(', ')}`
        : 'Per-asset deposit/withdrawal network support not verified',
      verificationStatus: isSelfServiceOnChain ? 'Publicly Reported' : 'Not Verified',
      sourceType: isSelfServiceOnChain ? 'Official exchange website' : 'None',
      sourceId: isSelfServiceOnChain ? domainSourceId : null,
      sourceName: isSelfServiceOnChain ? `${ex.name} Official Domain Entry` : 'No primary source linked',
      sourceUrl: isSelfServiceOnChain ? domainUrl : null,
      verificationNotes: isSelfServiceOnChain
        ? 'Self-custodied protocol interacts directly on supported chains.'
        : 'Custodial wallet network availability varies by asset and requires official API/docs check.',
      confidenceLevel: isSelfServiceOnChain ? 'Moderate' : 'Insufficient evidence',
    }),
    makeField({
      attributeKey: 'apiAvailability',
      attributeLabel: 'API & Developer Availability',
      domainCategory: 'Technical',
      scheduleCategory: 'supported-blockchains-networks',
      currentValue: ex.apiAccess.join(', '),
      verificationStatus: 'Publicly Reported',
      sourceType: 'Official exchange website',
      sourceId: domainSourceId,
      sourceName: `${ex.name} Official Domain Entry`,
      sourceUrl: domainUrl,
      verificationNotes: 'Baseline developer interface categories recorded; endpoint versions require official docs verification.',
      confidenceLevel: 'Limited',
    }),
    makeField({
      attributeKey: 'tradingPairs',
      attributeLabel: 'Trading Pairs & Market Structure',
      domainCategory: 'Technical',
      scheduleCategory: 'trading-pairs-markets',
      currentValue: `${ex.orderMechanisms.join('; ')} (live pair catalog not verified)`,
      verificationStatus: 'Not Verified',
      sourceType: 'Internal baseline catalog',
      sourceId: domainSourceId,
      sourceName: `${ex.name} Official Domain Entry`,
      sourceUrl: domainUrl,
      verificationNotes: 'Execution mechanisms cataloged; active pair count and quote-currency eligibility not verified.',
      confidenceLevel: 'Insufficient evidence',
    }),

    // ================= LISTING INFORMATION =================
    makeField({
      attributeKey: 'applicationAvailability',
      attributeLabel: 'Listing Application Availability',
      domainCategory: 'Listing',
      scheduleCategory: 'listing-application-availability',
      currentValue: isPermissionlessAmm
        ? 'Not Applicable for protocol pool creation (front-end token list rules not verified)'
        : ex.acceptanceStatus,
      verificationStatus: isPermissionlessAmm ? 'Not Applicable' : 'Not Verified',
      sourceType: 'None',
      sourceId: null,
      sourceName: isPermissionlessAmm ? 'Permissionless AMM protocol' : 'No primary source linked',
      sourceUrl: null,
      verificationNotes: isPermissionlessAmm
        ? 'Anyone can deploy a pool on-chain; curated UI inclusion policies remain separate and unverified.'
        : 'Application portal openness and acceptance criteria have not been verified.',
      confidenceLevel: 'Insufficient evidence',
    }),
    makeField({
      attributeKey: 'listingApplicationUrl',
      attributeLabel: 'Listing Application URL',
      domainCategory: 'Listing',
      scheduleCategory: 'listing-application-availability',
      currentValue: isPermissionlessAmm
        ? 'Not Applicable (permissionless smart contract pool deployment)'
        : 'Official application form URL not verified',
      verificationStatus: isPermissionlessAmm ? 'Not Applicable' : 'Not Verified',
      sourceType: 'None',
      sourceId: null,
      sourceName: 'No official application URL verified',
      sourceUrl: null,
      verificationNotes: 'Requires direct official listing application URL entry and inspection.',
      confidenceLevel: 'Insufficient evidence',
    }),
    makeField({
      attributeKey: 'listingRequirements',
      attributeLabel: 'Listing Eligibility Requirements',
      domainCategory: 'Listing',
      scheduleCategory: 'application-requirements',
      currentValue: isPermissionlessAmm
        ? 'Valid on-chain token contract compatible with supported VM'
        : 'Not publicly disclosed / not verified',
      verificationStatus: isPermissionlessAmm ? 'Publicly Reported' : 'Not Verified',
      sourceType: isPermissionlessAmm ? 'Official exchange website' : 'None',
      sourceId: isPermissionlessAmm ? domainSourceId : null,
      sourceName: isPermissionlessAmm ? `${ex.name} Official Domain Entry` : 'No primary source linked',
      sourceUrl: isPermissionlessAmm ? domainUrl : null,
      verificationNotes: isPermissionlessAmm
        ? 'Protocol pool creation is governed by smart contract compatibility.'
        : 'Quantitative traction, compliance, and distribution criteria are not verified.',
      confidenceLevel: isPermissionlessAmm ? 'Limited' : 'Insufficient evidence',
    }),
    makeField({
      attributeKey: 'requiredDocumentation',
      attributeLabel: 'Required Documentation',
      domainCategory: 'Listing',
      scheduleCategory: 'application-requirements',
      currentValue: isPermissionlessAmm
        ? 'Not Applicable for protocol deployment'
        : 'Required legal, audit, and KYB documents not verified',
      verificationStatus: isPermissionlessAmm ? 'Not Applicable' : 'Not Verified',
      sourceType: 'None',
      sourceId: null,
      sourceName: 'No primary source linked',
      sourceUrl: null,
      verificationNotes: 'Documentation checklist requires official listing policy verification.',
      confidenceLevel: 'Insufficient evidence',
    }),
    makeField({
      attributeKey: 'listingFees',
      attributeLabel: 'Listing Fees (Venue Application Charge)',
      domainCategory: 'Listing',
      scheduleCategory: 'listing-fees',
      currentValue: isPermissionlessAmm
        ? 'Not Applicable (no centralized listing fee; on-chain gas only)'
        : 'Not publicly disclosed — contact the exchange.',
      verificationStatus: isPermissionlessAmm ? 'Not Applicable' : 'Not Publicly Disclosed',
      sourceType: 'None',
      sourceId: null,
      sourceName: costRec?.source.sourceName ?? 'No public fee schedule',
      sourceUrl: null,
      verificationNotes:
        costRec?.summaryNote ??
        'Venue does not publish standardized listing fee schedules; never assumed to be $0.',
      confidenceLevel: 'Insufficient evidence',
    }),
    makeField({
      attributeKey: 'technicalIntegrationReqs',
      attributeLabel: 'Technical Integration Requirements',
      domainCategory: 'Listing',
      scheduleCategory: 'application-requirements',
      currentValue: ex.settlementLayer,
      verificationStatus: 'Not Verified',
      sourceType: 'Internal baseline catalog',
      sourceId: domainSourceId,
      sourceName: `${ex.name} Official Domain Entry`,
      sourceUrl: domainUrl,
      verificationNotes: 'Detailed custody node, RPC, or contract verification specs require technical documentation review.',
      confidenceLevel: 'Insufficient evidence',
    }),
    makeField({
      attributeKey: 'listingProcess',
      attributeLabel: 'Listing Process & Stages',
      domainCategory: 'Listing',
      scheduleCategory: 'application-requirements',
      currentValue: isPermissionlessAmm
        ? 'Permissionless smart contract pool creation'
        : 'Internal review workflow not verified',
      verificationStatus: isPermissionlessAmm ? 'Publicly Reported' : 'Not Verified',
      sourceType: isPermissionlessAmm ? 'Official exchange website' : 'None',
      sourceId: isPermissionlessAmm ? domainSourceId : null,
      sourceName: isPermissionlessAmm ? `${ex.name} Official Domain Entry` : 'No primary source linked',
      sourceUrl: isPermissionlessAmm ? domainUrl : null,
      verificationNotes: 'Stage-by-stage approval sequence requires official onboarding documentation.',
      confidenceLevel: isPermissionlessAmm ? 'Limited' : 'Insufficient evidence',
    }),

    // ================= COMMERCIAL INFORMATION =================
    makeField({
      attributeKey: 'listingCharges',
      attributeLabel: 'Commercial Listing & Onboarding Charges',
      domainCategory: 'Commercial',
      scheduleCategory: 'listing-fees',
      currentValue: isPermissionlessAmm
        ? 'Not Applicable (permissionless AMM)'
        : 'Not publicly disclosed — contact the exchange.',
      verificationStatus: isPermissionlessAmm ? 'Not Applicable' : 'Not Publicly Disclosed',
      sourceType: 'None',
      sourceId: null,
      sourceName: 'No public fee schedule',
      sourceUrl: null,
      verificationNotes: 'Commercial onboarding fees are not publicly disclosed. Unknown is never treated as $0.',
      confidenceLevel: 'Insufficient evidence',
    }),
    makeField({
      attributeKey: 'tradingFees',
      attributeLabel: 'Trading Fee Schedule (Maker/Taker or Swap Fee)',
      domainCategory: 'Commercial',
      scheduleCategory: 'listing-fees',
      currentValue: 'Not verified — official fee schedule link & audit pending',
      verificationStatus: 'Not Verified',
      sourceType: 'None',
      sourceId: null,
      sourceName: 'No fee schedule verified',
      sourceUrl: null,
      verificationNotes: 'Maker/taker, swap tier, or marketplace royalty fee schedule requires manual verification.',
      confidenceLevel: 'Insufficient evidence',
    }),
    makeField({
      attributeKey: 'depositWithdrawalFees',
      attributeLabel: 'Deposit & Withdrawal Fees',
      domainCategory: 'Commercial',
      scheduleCategory: 'listing-fees',
      currentValue: isSelfServiceOnChain
        ? 'Not Applicable (self-custodial wallet; on-chain network gas applies)'
        : 'Custodial deposit/withdrawal fee schedule not verified',
      verificationStatus: isSelfServiceOnChain ? 'Not Applicable' : 'Not Verified',
      sourceType: 'None',
      sourceId: null,
      sourceName: 'No fee schedule verified',
      sourceUrl: null,
      verificationNotes: 'Requires manual review against official fee documentation.',
      confidenceLevel: 'Insufficient evidence',
    }),
    makeField({
      attributeKey: 'marketMakingReqs',
      attributeLabel: 'Market-Making Requirements',
      domainCategory: 'Commercial',
      scheduleCategory: 'listing-fees',
      currentValue: isPermissionlessAmm
        ? 'Not Applicable (AMM curve replaces external market maker mandate)'
        : 'Not publicly disclosed',
      verificationStatus: isPermissionlessAmm ? 'Not Applicable' : 'Not Publicly Disclosed',
      sourceType: 'None',
      sourceId: null,
      sourceName: 'Not publicly disclosed',
      sourceUrl: null,
      verificationNotes: 'Spread/depth obligations for order-book venues are negotiated privately.',
      confidenceLevel: 'Insufficient evidence',
    }),
    makeField({
      attributeKey: 'liquidityReqs',
      attributeLabel: 'Initial Liquidity Requirements',
      domainCategory: 'Commercial',
      scheduleCategory: 'listing-fees',
      currentValue: isPermissionlessAmm
        ? 'Self-determined pool liquidity capital (no fixed protocol minimum)'
        : 'Not publicly disclosed',
      verificationStatus: isPermissionlessAmm ? 'Publicly Reported' : 'Not Publicly Disclosed',
      sourceType: 'None',
      sourceId: null,
      sourceName: 'Not publicly disclosed',
      sourceUrl: null,
      verificationNotes: 'Minimum depth or treasury liquidity thresholds are not publicly standardized.',
      confidenceLevel: 'Insufficient evidence',
    }),
    makeField({
      attributeKey: 'otherCommercialReqs',
      attributeLabel: 'Other Disclosed Commercial Requirements',
      domainCategory: 'Commercial',
      scheduleCategory: 'listing-fees',
      currentValue: 'Not publicly disclosed',
      verificationStatus: 'Not Publicly Disclosed',
      sourceType: 'None',
      sourceId: null,
      sourceName: 'Not publicly disclosed',
      sourceUrl: null,
      verificationNotes: 'Includes launch campaigns, security deposits, or promotional commitments if negotiated.',
      confidenceLevel: 'Insufficient evidence',
    }),

    // ================= TIMELINE INFORMATION =================
    makeField({
      attributeKey: 'publishedProcessingTime',
      attributeLabel: 'Published Application Processing Time',
      domainCategory: 'Timeline',
      scheduleCategory: 'processing-times',
      currentValue: isPermissionlessAmm
        ? 'Not Applicable (no centralized review; UI token-list timeline undisclosed)'
        : ex.processingTime,
      verificationStatus: isPermissionlessAmm ? 'Not Applicable' : 'Not Publicly Disclosed',
      sourceType: 'None',
      sourceId: null,
      sourceName: 'No published SLA',
      sourceUrl: null,
      verificationNotes: 'Official SLA is not publicly disclosed; unknown duration is never treated as 0 days.',
      confidenceLevel: 'Insufficient evidence',
    }),
    makeField({
      attributeKey: 'dueDiligenceDuration',
      attributeLabel: 'Due Diligence & Compliance Review Duration',
      domainCategory: 'Timeline',
      scheduleCategory: 'processing-times',
      currentValue: isPermissionlessAmm ? 'Not Applicable (permissionless AMM)' : 'Not publicly disclosed',
      verificationStatus: isPermissionlessAmm ? 'Not Applicable' : 'Not Publicly Disclosed',
      sourceType: 'None',
      sourceId: null,
      sourceName: 'No published SLA',
      sourceUrl: null,
      verificationNotes: 'Exchange-controlled compliance review timeframe varies by case and is not disclosed.',
      confidenceLevel: 'Insufficient evidence',
    }),
    makeField({
      attributeKey: 'technicalIntegrationDuration',
      attributeLabel: 'Technical Integration Duration',
      domainCategory: 'Timeline',
      scheduleCategory: 'processing-times',
      currentValue: isPermissionlessAmm
        ? 'Determined by project contract & pool readiness'
        : 'Not verified',
      verificationStatus: isPermissionlessAmm ? 'Publicly Reported' : 'Not Verified',
      sourceType: isPermissionlessAmm ? 'Official exchange website' : 'None',
      sourceId: isPermissionlessAmm ? domainSourceId : null,
      sourceName: isPermissionlessAmm ? `${ex.name} Official Domain Entry` : 'No primary source linked',
      sourceUrl: isPermissionlessAmm ? domainUrl : null,
      verificationNotes: 'Node syncing, custody wallet QA, or indexing turnaround is unverified.',
      confidenceLevel: isPermissionlessAmm ? 'Limited' : 'Insufficient evidence',
    }),
    makeField({
      attributeKey: 'approvalDuration',
      attributeLabel: 'Final Approval & Listing Sign-off Duration',
      domainCategory: 'Timeline',
      scheduleCategory: 'processing-times',
      currentValue: isPermissionlessAmm ? 'Not Applicable' : 'Not publicly disclosed',
      verificationStatus: isPermissionlessAmm ? 'Not Applicable' : 'Not Publicly Disclosed',
      sourceType: 'None',
      sourceId: null,
      sourceName: 'No published SLA',
      sourceUrl: null,
      verificationNotes: 'Committee sign-off window is internal to the venue.',
      confidenceLevel: 'Insufficient evidence',
    }),
    makeField({
      attributeKey: 'timeToTrading',
      attributeLabel: 'End-to-End Time to Trading',
      domainCategory: 'Timeline',
      scheduleCategory: 'processing-times',
      currentValue: isPermissionlessAmm
        ? 'Controlled by project smart contract & liquidity readiness (front-end listing undisclosed)'
        : 'Not publicly disclosed',
      verificationStatus: isPermissionlessAmm ? 'Publicly Reported' : 'Not Publicly Disclosed',
      sourceType: 'None',
      sourceId: null,
      sourceName: 'No published end-to-end SLA',
      sourceUrl: null,
      verificationNotes: 'Full critical-path timeline depends on undisclosed venue review stages.',
      confidenceLevel: 'Insufficient evidence',
    }),

    // ================= REGULATORY & SECURITY INFORMATION =================
    makeField({
      attributeKey: 'regulatoryRegistrations',
      attributeLabel: 'Regulatory Registrations & Licences',
      domainCategory: 'Regulatory',
      scheduleCategory: 'regulatory-disclosures',
      currentValue: 'Not verified — requires authoritative regulatory registry source',
      verificationStatus: 'Not Verified',
      sourceType: 'None',
      sourceId: null,
      sourceName: 'No regulatory registry linked',
      sourceUrl: null,
      verificationNotes:
        'Regulatory status cannot be marked verified without linking a specific regulatory authority or government registry record.',
      confidenceLevel: 'Insufficient evidence',
    }),
    makeField({
      attributeKey: 'coveredJurisdictions',
      attributeLabel: 'Jurisdictions Covered by Registrations',
      domainCategory: 'Regulatory',
      scheduleCategory: 'regulatory-disclosures',
      currentValue: 'Not verified — requires jurisdiction-by-jurisdiction review',
      verificationStatus: 'Not Verified',
      sourceType: 'None',
      sourceId: null,
      sourceName: 'No regulatory registry linked',
      sourceUrl: null,
      verificationNotes: 'Operating entity permissions vary by country/state and remain unverified.',
      confidenceLevel: 'Insufficient evidence',
    }),
    makeField({
      attributeKey: 'custodySecurityDisclosures',
      attributeLabel: 'Custody & Security Disclosures',
      domainCategory: 'Security',
      scheduleCategory: 'security-certifications',
      currentValue: `${ex.custodyModel} · ${ex.kycModel}`,
      verificationStatus: 'Publicly Reported',
      sourceType: 'Official exchange website',
      sourceId: domainSourceId,
      sourceName: `${ex.name} Official Domain Entry`,
      sourceUrl: domainUrl,
      verificationNotes: 'High-level custody architecture documented; reserve/key-management attestations unverified.',
      confidenceLevel: 'Limited',
    }),
    makeField({
      attributeKey: 'securityCertifications',
      attributeLabel: 'Public Security Certifications & Audits',
      domainCategory: 'Security',
      scheduleCategory: 'security-certifications',
      currentValue: 'Not verified — SOC 2 / ISO 27001 / smart-contract audits pending verification',
      verificationStatus: 'Not Verified',
      sourceType: 'None',
      sourceId: null,
      sourceName: 'No audit/certification linked',
      sourceUrl: null,
      verificationNotes: 'Requires link to official audit report or attestation summary.',
      confidenceLevel: 'Insufficient evidence',
    }),
    makeField({
      attributeKey: 'securityIncidents',
      attributeLabel: 'Published Security Incidents (Sourced)',
      domainCategory: 'Security',
      scheduleCategory: 'security-certifications',
      currentValue: 'Not verified — independent historical incident audit pending',
      verificationStatus: 'Not Verified',
      sourceType: 'None',
      sourceId: null,
      sourceName: 'No incident report linked',
      sourceUrl: null,
      verificationNotes: 'Must rely strictly on official post-mortems or reputable security researchers.',
      confidenceLevel: 'Insufficient evidence',
    }),
  ];
}

export function createInitialVerificationDataset(): PersistedVerificationDataset {
  const venueFields: Record<string, ExchangeFieldVerification[]> = {};
  for (const ex of EXCHANGES) {
    venueFields[ex.id] = buildAuditFieldsForExchange(ex);
  }

  const initialHistory: VerificationHistory[] = [
    {
      historyId: 'hist_baseline_audit_2026_12_13',
      exchangeId: 'ALL',
      attributeKey: 'baseline-audit',
      attributeLabel: '21-Venue Phase 2.3 Baseline Provenance Audit',
      previousValue: 'Unstructured Phase 1 venue attributes',
      newValue: `${EXCHANGES.length} venues audited into field-level provenance records (${Object.values(venueFields).reduce((acc, list) => acc + list.length, 0)} attributes)`,
      previousStatus: 'Not Verified',
      newStatus: 'Publicly Reported',
      sourceId: null,
      sourceTitle: 'Phase 2.3 Internal Baseline Audit',
      timestamp: '2026-12-13T11:00:00.000Z',
      reviewer: 'System Baseline Audit',
      reason:
        'Initial audit of existing 21 demonstration venues without inventing verification dates, fees, or regulatory licenses.',
      storageNotice: LOCAL_STORAGE_AUDIT_NOTICE,
    },
  ];

  return {
    schemaVersion: '2.3',
    lastUpdatedAt: new Date().toISOString(),
    venueFields,
    sources: buildBaselineSources(),
    history: initialHistory,
    reviewSchedule: DEFAULT_REVIEW_SCHEDULE,
    adminSession: {
      enabled: false,
      reviewerName: 'Internal Reviewer',
      reviewerRole: 'Lead Data Reviewer',
    },
  };
}
