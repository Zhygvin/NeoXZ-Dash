export type PricingModel = 'PER_TRANSACTION' | 'SUBSCRIPTION_TIER' | 'USAGE_BASED_API' | 'EMBED_PARTNER_LICENSE';

export interface WorkatoProject {
  id: string;
  name: string;
  description: string;
  fid: string; // "projects", "fid=projects"
  folderPath: string;
  status: 'ACTIVE' | 'MONETIZING' | 'DRAFT';
  recipesCount: number;
  connectorsCount: number;
  geniesCount: number;
  pricingModel: PricingModel;
  monthlyRateUsd: number;
  monthlyRevenuePhp: number;
  clientSubscribersCount: number;
  monetizationEndpoint: string;
  tags: string[];
  createdAt: string;
  lastUpdated: string;
}

export interface WorkatoGenie {
  id: string;
  name: string;
  role: string;
  systemModel: string;
  status: 'ONLINE' | 'EXECUTING' | 'IDLE';
  marketplaceStatus: 'PUBLISHED_MARKETPLACE' | 'PRIVATE_ENTERPRISE';
  monetizationPricePerCallUsd: number;
  totalCallsHandled: number;
  grossEarnedUsd: number;
  triggeredRecipes: string[];
  samplePrompt: string;
  lastInteraction: string;
}

export interface WorkatoRecipe {
  id: string;
  projectId: string;
  name: string;
  triggerApp: string;
  actionApps: string[];
  status: 'RUNNING' | 'PAUSED';
  executionsTotal: number;
  successRatePercent: number;
  monetizedPerExecutionFeePhp: number;
  grossRevenuePhp: number;
  lastRunAt: string;
}

export interface WorkatoMonetizationPackage {
  id: string;
  packageName: string;
  targetClient: string;
  tier: 'ENTERPRISE_SOVEREIGN' | 'FINTECH_RAAS' | 'DEFENSE_MESH';
  monthlyRatePhp: number;
  transactionFeeRatePercent: number;
  payoutGateway: 'Maya PBM Rail (e88753cb-c40f)' | 'Wise Treasury (73418856)' | 'HitPay QR Merchant';
  status: 'ACTIVE_BILLING' | 'PENDING_SETTLEMENT';
  grossBilledToDatePhp: number;
  lastSettlementDate: string;
}

export interface WorkatoStatus {
  workspaceDomain: string; // "app.trial.workato.com"
  projectsUrl: string; // "https://app.trial.workato.com/?fid=projects"
  accountEmail: string; // "neilbalog07@gmail.com"
  organization: string; // "NEOXZ Engineering Inc."
  httpStatus: number;
  status: 'ACTIVE_TRIAL' | 'CONNECTED';
  latencyMs: number;
  metrics: {
    totalProjects: number;
    activeRecipesRunning: number;
    geniesActive: number;
    grossMonetizedMRRPhp: number;
    grossMonetizedMRRUsd: number;
    totalJobRunsLast30Days: number;
  };
  supportedSettlementRails: string[];
  lastSyncedAt: string;
}

export interface ArweaveMonetizedSite {
  id: string;
  txHash: string;
  targetUrl: string;
  googleRedirectUrl: string;
  subdomainUrl: string;
  title: string;
  description: string;
  protocol: 'SignaSovereign Digital Signature Protocol' | 'Light Web Perpetual Engine';
  status: 'ACTIVE_PERMAWEB' | 'INGESTED_MONETIZED';
  pricingModel: PricingModel;
  monthlyRevenuePhp: number;
  monthlyRateUsd: number;
  perExecutionFeePhp: number;
  totalSettledInvocations: number;
  grossBilledToDatePhp: number;
  linkedWorkatoProjectId: string;
  linkedGenieId: string;
  linkedRecipeId: string;
  payoutGateway: string;
  lastSyncedAt: string;
}
