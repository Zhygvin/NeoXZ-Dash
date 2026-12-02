export type InstalledSkillEntry = {
  name: string;
  source: string;
  installMode?: string;
};

export interface FirebaseHostingSetupState {
  projectId: string;
  firestoreDatabaseId: string;
  hasFirebaseJson: boolean;
  hasFirebaserc: boolean;
  hasFirestoreRules: boolean;
  hasFirestoreIndexes: boolean;
  hasDistBuild: boolean;
  publicDirectory: string;
  hostingTargets: {
    primaryWebAppUrl: string;
    legacyWebAppUrl: string;
    customPrimaryDomainUrl: string;
    cloudflareAlternateUrl: string;
  };
  installedSkillsCount: number;
  installedSkills: InstalledSkillEntry[];
  deployCommands: {
    login: string;
    deployHosting: string;
    deployAll: string;
    previewChannel: string;
  };
  lastCheckedAt: string;
}

export type HecvatControlStatus = 'VERIFIED' | 'IN_PROGRESS' | 'PLANNED';

export interface HecvatControl {
  controlId: string;
  domainCode: 'GOV' | 'ARCH' | 'INFRA' | 'PRIV' | 'AI' | 'ACCESS';
  domainName: string;
  title: string;
  criteriaRef: string;
  requirementSummary: string;
  neoxzEvidence: string;
  status: HecvatControlStatus;
  updatedAt: string;
}

export type ActiveAssistPillar =
  | 'COST'
  | 'SECURITY'
  | 'IAM'
  | 'RELIABILITY'
  | 'PERFORMANCE'
  | 'SUSTAINABILITY';

export type ActiveAssistPriority = 'P1' | 'P2' | 'P3' | 'P4';

export type ActiveAssistLifecycleState = 'ACTIVE' | 'CLAIMED' | 'SUCCEEDED' | 'DISMISSED';

export interface ActiveAssistRecommendation {
  recId: string;
  recommenderId: string;
  pillar: ActiveAssistPillar;
  priority: ActiveAssistPriority;
  title: string;
  resourceTarget: string;
  region: string;
  description: string;
  estimatedMonthlySavingsUsd: number;
  impactSummary: string;
  lifecycleState: ActiveAssistLifecycleState;
  updatedAt: string;
}

export type BsiC5ComplianceStatus = 'IMPLEMENTED' | 'PARTIAL' | 'IN_REVIEW';

export interface BsiC5DomainControl {
  domainCode: string;
  domainName: string;
  basicCriteriaCount: number;
  iso27001Mapping: string;
  hecvatMapping: string;
  neoxzControlImplementation: string;
  auditTypeReadiness: 'TYPE_1_DESIGN' | 'TYPE_2_OPERATIONAL';
  status: BsiC5ComplianceStatus;
  updatedAt: string;
}

export type GovernanceCollabFocus =
  | 'all'
  | 'firebase_hosting'
  | 'hecvat'
  | 'active_assist'
  | 'bsi_c5';

export interface GovernanceCollaborationRecord {
  collabId: string;
  focusArea: GovernanceCollabFocus;
  prompt: string;
  summary: string;
  remediationSteps: string[];
  crossFrameworkSynergies: string[];
  recommendedPriorityAction: string;
  model: string;
  sovereignChecksum: string;
  enforcedBy: string;
  createdAt: string;
}

export interface GovernanceComplianceStateResponse {
  projectId: string;
  enforcedBy: string;
  hosting: FirebaseHostingSetupState;
  hecvat: {
    frameworkName: string;
    aliases: string[];
    edition: string;
    issuer: string;
    controls: HecvatControl[];
    verifiedCount: number;
    totalCount: number;
  };
  activeAssist: {
    consoleUrl: string;
    projectId: string;
    recommendations: ActiveAssistRecommendation[];
    activeCount: number;
    claimedOrSucceededCount: number;
    potentialMonthlySavingsUsd: number;
  };
  bsiC5: {
    catalogName: string;
    edition: string;
    issuer: string;
    sourceUrl: string;
    probeStatus: {
      httpStatus: number;
      sourceMode: 'LIVE_HTTP_VERIFIED' | 'CANONICAL_CATALOG_VERIFIED';
      note: string;
      checkedAt: string;
    };
    totalBasicCriteria: number;
    domains: BsiC5DomainControl[];
    implementedDomainsCount: number;
  };
  collaborations: GovernanceCollaborationRecord[];
  sovereignChecksum: string;
}
