export type DigitalFinancingSourceMode =
  | 'LOCAL_ATTACHMENT_VERIFIED'
  | 'LIVE_RSS_VERIFIED'
  | 'ATTACHMENT_AND_LIVE';

export type DigitalFinancingCollabFocus =
  | 'bullion_treasury_integration'
  | 'ira_fiduciary_compliance'
  | 'meloc_liquidity_modeling'
  | 'quant_precious_metals_alpha';

export interface DigitalFinancingKeyMetric {
  label: string;
  value: string;
}

export interface DigitalFinancingStructuredTable {
  title: string;
  headers: string[];
  rows: string[][];
}

export interface DigitalFinancingArticle {
  articleId: string;
  guid: string;
  title: string;
  link: string;
  pubDate: string;
  pubDateIso: string;
  creator: string;
  categories: string[];
  primaryCategory: string;
  excerpt: string;
  bodyParagraphs: string[];
  wordCount: number;
  readingMinutes: number;
  entitiesMentioned: string[];
  regulatoryTags: string[];
  keyMetrics: DigitalFinancingKeyMetric[];
  structuredTables: DigitalFinancingStructuredTable[];
}

export interface DigitalFinancingChannelMeta {
  title: string;
  link: string;
  feedUrl: string;
  description: string;
  lastBuildDate: string;
  language: string;
  generator: string;
  faviconUrl: string;
  ttlMinutes: number;
}

export interface PreciousMetalsInstitution {
  institutionId: string;
  name: string;
  category:
    | 'Precious Metals Bank'
    | 'Allocated Vault Platform'
    | 'Gold IRA Dealer'
    | 'Traditional Brokerage'
    | 'Local Coin & Bullion Dealer';
  regulatoryOrRating: string;
  minimumUsd: number | null;
  minimumLabel: string;
  annualFeeUsd: number | null;
  feeStructure: string;
  spreadRangePct: string;
  custodianOrVault: string;
  supportsPhysicalIra: boolean;
  keyStrength: string;
  primaryCaution: string;
  sourceArticleLink: string;
}

export interface DigitalFinancingIntegrationBinding {
  bindingId: string;
  targetTab: string;
  targetLabel: string;
  protocol: string;
  enabled: boolean;
  syncStatus: 'SYNCHRONIZED' | 'STANDBY';
  dataFlowSummary: string;
  lastSyncedAt: string;
}

export interface DigitalFinancingSimConfig {
  goldSpotUsdPerOz: number;
  iraAllocationUsd: number;
  dealerSpreadPct: number;
  annualCustodianFeeUsd: number;
  melocVaultedBullionUsd: number;
  melocRequestedAdvanceUsd: number;
  scrapGrams: number;
  scrapKarat: '10K' | '14K' | '18K' | '22K' | '24K';
  updatedAt: string;
}

export interface DigitalFinancingSimComputed {
  iraFeeDragYear1Pct: number;
  iraBreakevenPriceIncreasePct: number;
  goldSpotRequiredForBreakevenUsd: number;
  bullionVaultAnnualStorageUsd: number;
  goldAvenueAnnualStorageUsd: number;
  preferredVaultPlatform: 'BullionVault' | 'Gold Avenue';
  melocMaxAdvanceUsd: number;
  melocCurrentLtvPct: number;
  melocMarginCallDropPct: number;
  melocForcedSaleDropPct: number;
  melocEligible: boolean;
  scrapMeltValueUsd: number;
  scrapKaratMultiplier: number;
}

export interface DigitalFinancingCollaborationRecord {
  collabId: string;
  focusArea: DigitalFinancingCollabFocus;
  prompt: string;
  summary: string;
  integrationActions: string[];
  riskAndComplianceControls: string[];
  treasuryAllocationInsights: string[];
  recommendedNextAction: string;
  model: string;
  sovereignChecksum: string;
  enforcedBy: string;
  createdAt: string;
}

export interface DigitalFinancingMetrics {
  articlesCount: number;
  institutionsCount: number;
  tablesExtractedCount: number;
  activeIntegrationsCount: number;
  totalIntegrationsCount: number;
  collaborationsCount: number;
  macroSpotMedianForecastUsd: number;
  q2CentralBankDemandTonnes: number;
  h1GlobalDemandUsdBillions: number;
  feedByteSize: number;
}

export interface DigitalFinancingStateResponse {
  channel: DigitalFinancingChannelMeta;
  sourceMode: DigitalFinancingSourceMode;
  attachmentPath: string;
  feedDigest: string;
  sovereignChecksum: string;
  ingestedAt: string;
  liveFeedHttpStatus: number | null;
  liveFeedCheckedAt: string | null;
  articles: DigitalFinancingArticle[];
  institutions: PreciousMetalsInstitution[];
  integrations: DigitalFinancingIntegrationBinding[];
  simConfig: DigitalFinancingSimConfig;
  simComputed: DigitalFinancingSimComputed;
  metrics: DigitalFinancingMetrics;
  collaborations: DigitalFinancingCollaborationRecord[];
  macroBenchmarks: {
    jan2026PeakRangeUsd: string;
    currentRangeUsd: string;
    reutersMedianForecastUsd: number;
    lbmaQ2AvgUsd: number;
    h1DemandTonnes: number;
    h1DemandUsdBillions: number;
    q2CentralBankTonnes: number;
    q2EtfOutflowTonnes: number;
    q2BarCoinTonnes: number;
    wgcBanksExpectingHigherReservesPct: number;
    iraContributionUnder50Usd: number;
    iraContribution50PlusUsd: number;
    rmdAge: number;
    irsPurityStandards: Array<{
      metal: string;
      minFineness: string;
      notes: string;
    }>;
  };
}
