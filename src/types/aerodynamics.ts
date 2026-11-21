export type AeroSourceMode = 'LIVE_META_AI' | 'CANONICAL_CACHE';

export interface MetaAiArtifactMeta {
  shareUrl: string;
  artifactUuid: string;
  assetId: string;
  displayTitle: string;
  artifactType: string;
  assetType: string;
  deploymentUrl: string;
  buildHash: string;
  servedVersion: number;
  sourceMode: AeroSourceMode;
  ingestedAt: string;
  sovereignChecksum: string;
}

export interface InternalLiftParams {
  ductVelocityMs: number;
  plenumPressureKpa: number;
  statorPitchDeg: number;
  diffuserExpansionRatio: number;
  nozzleAreaCm2: number;
  airDensityKgM3: number;
}

export interface LiftSweepPoint {
  pitchDeg: number;
  liftN: number;
  dragN: number;
  ldRatio: number;
  attachmentPct: number;
}

export interface VelocitySweepPoint {
  velocityMs: number;
  liftN: number;
  dragN: number;
  ldRatio: number;
  dynamicPressurePa: number;
}

export interface InternalLiftMetrics {
  massFlowKgPerSec: number;
  dynamicPressurePa: number;
  pressureDifferentialKpa: number;
  netLiftForceN: number;
  equivalentLiftKgf: number;
  axialDragN: number;
  liftToDragRatio: number;
  boundaryAttachmentPct: number;
  shaftPowerKw: number;
  specificLiftEfficiencyNPkW: number;
  reynoldsNumber: number;
  stallWarning: boolean;
  sweepCurve: LiftSweepPoint[];
  velocityCurve?: VelocitySweepPoint[];
}

export interface InternalLiftSimulationResult {
  simId: string;
  params: InternalLiftParams;
  metrics: InternalLiftMetrics;
  simulatedAt: string;
  sovereignChecksum: string;
}

export interface AeroLicenseTier {
  tierId: string;
  sku: string;
  name: string;
  segment: string;
  unitPriceUsd: number;
  billingCycle: 'one_time_oem' | 'annual_enterprise' | 'perpetual_sovereign';
  annualRoyaltyPct: number;
  targetSegment: string;
  includedDeliverables: string[];
}

export interface AeroMonetizationQuote {
  quoteId: string;
  tierId: string;
  tierName: string;
  sku: string;
  customerOrg: string;
  units: number;
  unitPriceUsd: number;
  grossTotalUsd: number;
  projectedArrUsd: number;
  neoxzEngineeringShareUsd: number;
  founderReserveShareUsd: number;
  settlementRail: 'WALLETKIT_PAY_USDC' | 'TOKENIZED_NXZF_COALLOC';
  chainId: string;
  tokenizedAssetSymbol: string;
  walletPayLink: string;
  status: 'CHECKOUT_READY' | 'SETTLED_LEDGER';
  sovereignChecksum: string;
  createdAt: string;
}

export interface AeroCollaborationRecord {
  id: string;
  focusArea: 'aerodynamics' | 'commercialization' | 'pricing' | 'full_stack';
  prompt: string;
  summary: string;
  aerodynamicsRecommendations: string[];
  recommendedParams: {
    ductVelocityMs: number;
    plenumPressureKpa: number;
    statorPitchDeg: number;
    diffuserExpansionRatio: number;
  };
  gtmPositioning: string;
  recommendedTierId: string;
  pricingStrategy: string;
  nextMilestones: string[];
  model: string;
  sovereignChecksum: string;
  createdAt: string;
}

export interface AeroDesignSnapshotDoc {
  designId: string;
  artifactUuid: string;
  displayTitle: string;
  ductVelocityMs: number;
  plenumPressureKpa: number;
  statorPitchDeg: number;
  diffuserExpansionRatio: number;
  netLiftForceN: number;
  liftToDragRatio: number;
  activeTierId: string;
  projectedArrUsd: number;
  walletPayLink: string;
  sovereignChecksum: string;
  enforcedBy: string;
  capturedAt: string;
}

export interface AerodynamicsStateResponse {
  artifact: MetaAiArtifactMeta;
  defaultParams: InternalLiftParams;
  latestSimulation: InternalLiftSimulationResult;
  licenseTiers: AeroLicenseTier[];
  monetizationOrders: AeroMonetizationQuote[];
  collaborations: AeroCollaborationRecord[];
  revenueMetrics: {
    totalQuotedUsd: number;
    projectedAnnualArrUsd: number;
    ordersCount: number;
    activeSkuCount: number;
  };
}
