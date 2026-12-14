import { EXCHANGES } from './exchanges';
import {
  CostComponent,
  DataSource,
  ListingCostRecord,
  ListingTimelineRecord,
  TimelineStage,
} from '../types/intelligence';
import { ExchangeRecord } from '../types/exchange';

const PHASE_22_DATE = '2026-12-13';

function buildExchangeSource(ex: ExchangeRecord): DataSource {
  return {
    sourceName: `${ex.name} Official Public Documentation`,
    sourceUrl: `https://${ex.officialDomain}`,
    dateCollected: PHASE_22_DATE,
    lastVerifiedDate: PHASE_22_DATE,
  };
}

function buildCostComponents(ex: ExchangeRecord): CostComponent[] {
  const venueSource = buildExchangeSource(ex);
  const industrySource: DataSource = {
    sourceName: 'ExchangeMatch™ Phase 2.2 Third-Party Market Range',
    dateCollected: PHASE_22_DATE,
    lastVerifiedDate: PHASE_22_DATE,
  };

  const isCex = ex.category === 'CEX';
  const isDex = ex.category === 'DEX';
  const isNft = ex.category === 'NFT';
  const isPermissionlessAmm = ex.custodyModel === 'Non-Custodial AMM';

  return [
    {
      id: 'exchange-listing-fee',
      label: isDex && isPermissionlessAmm
        ? 'Protocol Pool Deployment / Application Fee'
        : isNft
          ? 'Marketplace Listing / Collection Onboarding Fee'
          : 'Exchange Listing / Application Fee',
      group: 'mandatory',
      minAmount: null,
      maxAmount: null,
      expectedAmount: null,
      currency: 'USD',
      status: isDex && isPermissionlessAmm ? 'Not applicable' : 'Not publicly disclosed',
      confidence: isDex && isPermissionlessAmm ? 'Moderate' : 'Insufficient evidence',
      source: venueSource,
      notes:
        isDex && isPermissionlessAmm
          ? 'Permissionless AMM pool creation does not involve a centralized listing application fee (standard network gas applies; front-end token list inclusion policies are not publicly disclosed).'
          : 'Not publicly disclosed — contact the exchange.',
      isApplicable: !(isDex && isPermissionlessAmm),
    },
    {
      id: 'blockchain-integration',
      label: isNft
        ? 'Smart Contract & Metadata Integration'
        : 'Blockchain Integration & Technical Work',
      group: isCex ? 'mandatory' : 'recommended',
      minAmount: null,
      maxAmount: null,
      expectedAmount: null,
      currency: 'USD',
      status: 'Not publicly disclosed',
      confidence: 'Insufficient evidence',
      source: venueSource,
      notes: isCex
        ? 'Custody wallet, deposit/withdrawal node, or API integration terms are determined bilaterally — not publicly disclosed.'
        : 'On-chain contract deployment gas, RPC indexing, or subgraph integration costs vary by network congestion and scope.',
      isApplicable: true,
    },
    {
      id: 'security-audit',
      label: 'Smart Contract Audit & Security Assessment',
      group: 'recommended',
      minAmount: null,
      maxAmount: null,
      expectedAmount: null,
      currency: 'USD',
      status: 'Not publicly disclosed',
      confidence: 'Insufficient evidence',
      source: industrySource,
      notes:
        'Independent third-party security audit pricing depends on codebase complexity and firm tier. Enable illustrative preparation estimates or enter your vendor quote.',
      isApplicable: true,
    },
    {
      id: 'legal-regulatory',
      label: 'Legal & Regulatory Preparation',
      group: isCex ? 'mandatory' : 'recommended',
      minAmount: null,
      maxAmount: null,
      expectedAmount: null,
      currency: 'USD',
      status: 'Not publicly disclosed',
      confidence: 'Insufficient evidence',
      source: industrySource,
      notes: isCex
        ? 'Centralized venues commonly request formal legal classification memos or jurisdictional opinions; exact legal counsel fees depend on jurisdiction and asset structure.'
        : 'Recommended for regulated categories (stablecoins, security tokens, RWAs) and multi-jurisdictional compliance.',
      isApplicable: true,
    },
    {
      id: 'tokenomics-docs',
      label: 'Tokenomics & Technical Documentation',
      group: 'recommended',
      minAmount: null,
      maxAmount: null,
      expectedAmount: null,
      currency: 'USD',
      status: 'Not publicly disclosed',
      confidence: 'Insufficient evidence',
      source: industrySource,
      notes: isNft
        ? 'Collection metadata documentation, royalty specification, and creator verification materials.'
        : 'Whitepaper, circulating supply verification, and tokenomics audit documentation.',
      isApplicable: true,
    },
    {
      id: 'liquidity-provision',
      label: isNft
        ? 'Collection Bid Pool / Inventory Capital'
        : 'Liquidity Provision & Initial Trading Liquidity',
      group: 'capital',
      minAmount: null,
      maxAmount: null,
      expectedAmount: null,
      currency: 'USD',
      status: isNft && ex.id === 'foundation' ? 'Not applicable' : 'Not publicly disclosed',
      confidence: 'Insufficient evidence',
      source: industrySource,
      notes:
        'Capital requirement (not a sunk fee): quote asset and token reserves committed to pools or order books remain an asset subject to market and impermanent-loss risk.',
      isApplicable: !(isNft && ex.id === 'foundation'),
    },
    {
      id: 'market-making',
      label: 'Market-Making Services',
      group: 'capital',
      minAmount: null,
      maxAmount: null,
      expectedAmount: null,
      currency: 'USD',
      status: isCex || ex.custodyModel === 'Non-Custodial Order Book' ? 'Not publicly disclosed' : 'Not applicable',
      confidence: 'Insufficient evidence',
      source: industrySource,
      notes:
        isCex || ex.custodyModel === 'Non-Custodial Order Book'
          ? 'External market-maker retainers and inventory capital for order book depth; distinct from exchange fees and subject to market risk.'
          : 'Generally not applicable to automated constant-product/concentrated AMM or standard auction NFT marketplaces.',
      isApplicable: isCex || ex.custodyModel === 'Non-Custodial Order Book',
    },
    {
      id: 'marketing-launch',
      label: 'Marketing & Launch Campaigns',
      group: 'optional',
      minAmount: null,
      maxAmount: null,
      expectedAmount: null,
      currency: 'USD',
      status: 'Not publicly disclosed',
      confidence: 'Insufficient evidence',
      source: industrySource,
      notes: 'Optional community announcement, launch campaign, and ecosystem co-marketing budget.',
      isApplicable: true,
    },
    {
      id: 'operational-other',
      label: 'Other Operational Expenses',
      group: 'optional',
      minAmount: null,
      maxAmount: null,
      expectedAmount: null,
      currency: 'USD',
      status: 'Not publicly disclosed',
      confidence: 'Insufficient evidence',
      source: industrySource,
      notes: 'Travel, entity setup, treasury operations, or contingency overhead.',
      isApplicable: true,
    },
  ];
}

function buildTimelineStages(ex: ExchangeRecord): TimelineStage[] {
  const venueSource = buildExchangeSource(ex);
  const isCex = ex.category === 'CEX';
  const isPermissionlessAmm = ex.custodyModel === 'Non-Custodial AMM';
  const isNft = ex.category === 'NFT';

  return [
    {
      id: 'project-preparation',
      order: 1,
      label: 'Project preparation',
      owner: 'project',
      minDays: null,
      maxDays: null,
      expectedDays: null,
      unit: 'calendar-days',
      verificationStatus: 'Unknown / not disclosed',
      confidence: 'Limited',
      source: venueSource,
      dependencies: [],
      overlapsWith: [],
      possibleDelays: [
        'Incomplete smart contract security audits or unresolved critical findings',
        'Missing tokenomics supply schedule or technical documentation',
      ],
      isApplicable: true,
      notes: 'Project-controlled preparation prior to submission or on-chain pool deployment.',
    },
    {
      id: 'application-submission',
      order: 2,
      label: 'Application submission',
      owner: 'project',
      minDays: isPermissionlessAmm ? 0 : null,
      maxDays: isPermissionlessAmm ? 1 : null,
      expectedDays: isPermissionlessAmm ? 1 : null,
      unit: 'calendar-days',
      verificationStatus: isPermissionlessAmm
        ? 'Industry-informed estimate'
        : 'Unknown / not disclosed',
      confidence: isPermissionlessAmm ? 'Moderate' : 'Insufficient evidence',
      source: venueSource,
      dependencies: ['project-preparation'],
      overlapsWith: [],
      possibleDelays: ['Incomplete issuer disclosure forms or missing signatory documentation'],
      isApplicable: true,
      notes: isPermissionlessAmm
        ? 'No centralized application form required for permissionless pool creation; front-end token list PR submission if applicable.'
        : 'Submission of official onboarding/listing questionnaire to the venue.',
    },
    {
      id: 'initial-review',
      order: 3,
      label: 'Initial exchange review',
      owner: 'exchange',
      minDays: null,
      maxDays: null,
      expectedDays: null,
      unit: 'business-days',
      verificationStatus: 'Unknown / not disclosed',
      confidence: 'Insufficient evidence',
      source: venueSource,
      dependencies: ['application-submission'],
      overlapsWith: [],
      possibleDelays: [
        'Exchange listing committee queue volume',
        'Requests for supplemental project or traction metrics',
      ],
      isApplicable: !isPermissionlessAmm,
      notes: isPermissionlessAmm
        ? 'Not required for permissionless smart-contract pool creation.'
        : 'Venue-controlled screening timeline is not publicly disclosed; any estimate is non-binding.',
    },
    {
      id: 'due-diligence',
      order: 4,
      label: 'Due diligence and compliance',
      owner: 'exchange',
      minDays: null,
      maxDays: null,
      expectedDays: null,
      unit: 'business-days',
      verificationStatus: 'Unknown / not disclosed',
      confidence: 'Insufficient evidence',
      source: venueSource,
      dependencies: ['initial-review'],
      overlapsWith: ['legal-regulatory-review', 'technical-integration'],
      possibleDelays: [
        'Beneficial ownership (KYB/KYC) verification bottlenecks',
        'Historical on-chain provenance or sanctions screening checks',
      ],
      isApplicable: isCex || isNft,
      notes: isCex
        ? 'Exchange compliance and risk committee review; processing SLA is not publicly disclosed.'
        : 'Collection verification or creator authenticity screening where applicable.',
    },
    {
      id: 'legal-regulatory-review',
      order: 5,
      label: 'Legal and regulatory review',
      owner: 'external',
      minDays: null,
      maxDays: null,
      expectedDays: null,
      unit: 'business-days',
      verificationStatus: 'Unknown / not disclosed',
      confidence: 'Insufficient evidence',
      source: venueSource,
      dependencies: ['initial-review'],
      overlapsWith: ['due-diligence', 'technical-integration'],
      possibleDelays: [
        'Jurisdiction-specific securities or stablecoin framework analysis',
        'External legal opinion revisions requested by compliance counsel',
      ],
      isApplicable: isCex,
      notes: 'Can run concurrently with due diligence and technical integration.',
    },
    {
      id: 'technical-integration',
      order: 6,
      label: 'Technical integration and testing',
      owner: isPermissionlessAmm ? 'project' : 'exchange',
      minDays: isPermissionlessAmm ? 1 : null,
      maxDays: isPermissionlessAmm ? 3 : null,
      expectedDays: isPermissionlessAmm ? 2 : null,
      unit: 'calendar-days',
      verificationStatus: isPermissionlessAmm
        ? 'Industry-informed estimate'
        : 'Unknown / not disclosed',
      confidence: isPermissionlessAmm ? 'Moderate' : 'Insufficient evidence',
      source: venueSource,
      dependencies: [isPermissionlessAmm ? 'application-submission' : 'initial-review'],
      overlapsWith: ['due-diligence', 'legal-regulatory-review'],
      possibleDelays: [
        'Non-standard token mechanics (transfer taxes, rebasing, hooks)',
        'Custody wallet node synchronization and deposit/withdrawal QA testing',
      ],
      isApplicable: true,
      notes: isPermissionlessAmm
        ? 'Pool parameter configuration, price range setup, and testnet/mainnet verification.'
        : 'Venue custody, wallet, and matching engine integration timeline is not publicly disclosed.',
    },
    {
      id: 'final-approval',
      order: 7,
      label: 'Final approval',
      owner: 'exchange',
      minDays: null,
      maxDays: null,
      expectedDays: null,
      unit: 'business-days',
      verificationStatus: 'Unknown / not disclosed',
      confidence: 'Insufficient evidence',
      source: venueSource,
      dependencies: ['due-diligence', 'legal-regulatory-review', 'technical-integration'],
      overlapsWith: [],
      possibleDelays: [
        'Commercial agreement finalization',
        'Scheduling coordination with market-making and marketing teams',
      ],
      isApplicable: !isPermissionlessAmm,
      notes: 'Formal sign-off after due diligence, legal, and technical milestones complete.',
    },
    {
      id: 'pair-configuration',
      order: 8,
      label: 'Trading-pair configuration',
      owner: isPermissionlessAmm ? 'project' : 'exchange',
      minDays: isPermissionlessAmm ? 0 : null,
      maxDays: isPermissionlessAmm ? 1 : null,
      expectedDays: isPermissionlessAmm ? 1 : null,
      unit: 'calendar-days',
      verificationStatus: isPermissionlessAmm
        ? 'Industry-informed estimate'
        : 'Unknown / not disclosed',
      confidence: isPermissionlessAmm ? 'Moderate' : 'Insufficient evidence',
      source: venueSource,
      dependencies: [isPermissionlessAmm ? 'technical-integration' : 'final-approval'],
      overlapsWith: [],
      possibleDelays: ['Tick size, minimum order size, or oracle feed verification'],
      isApplicable: true,
      notes: isPermissionlessAmm
        ? 'On-chain pool initialization and initial liquidity seeding.'
        : 'Quote currency pair setup, pre-open auction scheduling, and announcement prep.',
    },
    {
      id: 'trading-launch',
      order: 9,
      label: 'Trading launch',
      owner: isPermissionlessAmm ? 'project' : 'exchange',
      minDays: isPermissionlessAmm ? 1 : null,
      maxDays: isPermissionlessAmm ? 1 : null,
      expectedDays: isPermissionlessAmm ? 1 : null,
      unit: 'calendar-days',
      verificationStatus: isPermissionlessAmm
        ? 'Industry-informed estimate'
        : 'Unknown / not disclosed',
      confidence: isPermissionlessAmm ? 'Moderate' : 'Insufficient evidence',
      source: venueSource,
      dependencies: ['pair-configuration'],
      overlapsWith: [],
      possibleDelays: ['Post-launch volatility circuit breakers or deposit congestion'],
      isApplicable: true,
      notes: 'Live order book or on-chain pool execution opens to market participants.',
    },
  ];
}

export const LISTING_COST_RECORDS: ListingCostRecord[] = EXCHANGES.map((ex) => {
  const isPermissionlessAmm = ex.custodyModel === 'Non-Custodial AMM';
  return {
    exchangeId: ex.id,
    venueType: ex.category,
    currency: 'USD',
    overallStatus: isPermissionlessAmm ? 'Not applicable' : 'Not publicly disclosed',
    overallConfidence: 'Insufficient evidence',
    dateCollected: PHASE_22_DATE,
    lastVerifiedDate: PHASE_22_DATE,
    source: buildExchangeSource(ex),
    summaryNote: isPermissionlessAmm
      ? `${ex.name} operates permissionless on-chain pools without centralized listing application fees. Network gas, security audits, and liquidity capital (asset risk, not a fee) still apply.`
      : `${ex.name} does not publicly disclose commercial listing fees or bilateral onboarding retainers. Contact the exchange directly or enter estimates to model your budget.`,
    components: buildCostComponents(ex),
  };
});

export const LISTING_TIMELINE_RECORDS: ListingTimelineRecord[] = EXCHANGES.map((ex) => {
  const isPermissionlessAmm = ex.custodyModel === 'Non-Custodial AMM';
  return {
    exchangeId: ex.id,
    venueType: ex.category,
    overallStatus: isPermissionlessAmm ? 'Industry-informed estimate' : 'Unknown / not disclosed',
    overallConfidence: isPermissionlessAmm ? 'Limited' : 'Insufficient evidence',
    dateCollected: PHASE_22_DATE,
    lastVerifiedDate: PHASE_22_DATE,
    source: buildExchangeSource(ex),
    summaryNote: isPermissionlessAmm
      ? `${ex.name} smart contract pools can be initialized on-chain once contracts are audited and deployed, though front-end token list inclusion timelines are not publicly disclosed.`
      : `${ex.name} does not publish official application-to-trading timelines. Any displayed duration using planning scenarios or user estimates is non-binding and not a guaranteed service level.`,
    stages: buildTimelineStages(ex),
  };
});

export function getListingCostRecord(exchangeId: string): ListingCostRecord | undefined {
  return LISTING_COST_RECORDS.find((r) => r.exchangeId === exchangeId);
}

export function getListingTimelineRecord(exchangeId: string): ListingTimelineRecord | undefined {
  return LISTING_TIMELINE_RECORDS.find((r) => r.exchangeId === exchangeId);
}

export const ILLUSTRATIVE_PREP_COST_ESTIMATES: Partial<
  Record<
    string,
    { min: number; max: number; note: string }
  >
> = {
  'security-audit': {
    min: 8000,
    max: 35000,
    note: 'Illustrative third-party smart contract audit range (not an exchange fee).',
  },
  'legal-regulatory': {
    min: 5000,
    max: 25000,
    note: 'Illustrative third-party token legal memo range (not an exchange fee).',
  },
  'tokenomics-docs': {
    min: 1500,
    max: 6000,
    note: 'Illustrative documentation & tokenomics review range.',
  },
  'blockchain-integration': {
    min: 2000,
    max: 12000,
    note: 'Illustrative engineering & RPC/contract deployment integration range.',
  },
  'liquidity-provision': {
    min: 15000,
    max: 100000,
    note: 'Illustrative initial liquidity capital (remains an asset subject to market risk, not a sunk fee).',
  },
  'market-making': {
    min: 10000,
    max: 40000,
    note: 'Illustrative market-making setup/capital allocation.',
  },
  'marketing-launch': {
    min: 3000,
    max: 20000,
    note: 'Illustrative optional launch campaign allocation.',
  },
  'operational-other': {
    min: 1000,
    max: 5000,
    note: 'Illustrative operational contingency.',
  },
};

export const ILLUSTRATIVE_TIMELINE_DAYS: Partial<
  Record<
    string,
    {
      cex: { min: number; max: number };
      dexOrderBook: { min: number; max: number };
      amm: { min: number; max: number };
      nft: { min: number; max: number };
    }
  >
> = {
  'project-preparation': {
    cex: { min: 14, max: 35 },
    dexOrderBook: { min: 7, max: 21 },
    amm: { min: 7, max: 21 },
    nft: { min: 5, max: 14 },
  },
  'application-submission': {
    cex: { min: 2, max: 5 },
    dexOrderBook: { min: 1, max: 3 },
    amm: { min: 0, max: 1 },
    nft: { min: 1, max: 3 },
  },
  'initial-review': {
    cex: { min: 7, max: 21 },
    dexOrderBook: { min: 5, max: 14 },
    amm: { min: 0, max: 0 },
    nft: { min: 3, max: 10 },
  },
  'due-diligence': {
    cex: { min: 10, max: 25 },
    dexOrderBook: { min: 3, max: 10 },
    amm: { min: 0, max: 0 },
    nft: { min: 2, max: 7 },
  },
  'legal-regulatory-review': {
    cex: { min: 7, max: 21 },
    dexOrderBook: { min: 2, max: 7 },
    amm: { min: 0, max: 0 },
    nft: { min: 0, max: 0 },
  },
  'technical-integration': {
    cex: { min: 7, max: 20 },
    dexOrderBook: { min: 3, max: 10 },
    amm: { min: 1, max: 3 },
    nft: { min: 2, max: 7 },
  },
  'final-approval': {
    cex: { min: 3, max: 7 },
    dexOrderBook: { min: 2, max: 5 },
    amm: { min: 0, max: 0 },
    nft: { min: 1, max: 3 },
  },
  'pair-configuration': {
    cex: { min: 2, max: 5 },
    dexOrderBook: { min: 1, max: 3 },
    amm: { min: 0, max: 1 },
    nft: { min: 1, max: 2 },
  },
  'trading-launch': {
    cex: { min: 1, max: 2 },
    dexOrderBook: { min: 1, max: 1 },
    amm: { min: 1, max: 1 },
    nft: { min: 1, max: 1 },
  },
};
