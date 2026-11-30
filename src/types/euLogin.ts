export type EuLoginCollabFocus =
  | 'eu_identity_reconciliation'
  | 'eidas_ai_act_compliance'
  | 'eu_funding_tenders'
  | 'cross_platform_federation';

export type EuPlatformSyncStatus = 'SYNCHRONIZED' | 'READY' | 'PENDING_VERIFICATION';

export interface EuLoginAccountProfile {
  profileId: string;
  accountPortalUrl: string;
  casLoginEndpoint: string;
  submittedEmail: string;
  canonicalEmail: string;
  emailDiscrepancyDetected: boolean;
  emailDiscrepancyNote: string;
  accountHolder: string;
  organization: string;
  enforcedBy: string;
  sourceMode: 'LIVE_CAS_PROBE_VERIFIED' | 'CANONICAL_CATALOG_READY';
  httpStatus: number;
  casAliveStatus: number;
  ecasVersion: string;
  latestLoginRequestId: string;
  redirectLocation: string;
  securityHeaders: {
    xFrameOptions: string;
    cspSummary: string;
    coop: string;
    coep: string;
  };
  sovereignChecksum: string;
  ingestedAt: string;
  lastProbedAt: string;
}

export interface EuIntegratedSystem {
  systemId: string;
  name: string;
  domain: string;
  category: 'EU Digital Gateway' | 'Compliance & Regulation' | 'NEOXZ Cloud Mesh';
  bindingTarget: string;
  syncStatus: EuPlatformSyncStatus;
  lastSyncedAt: string;
}

export interface EuLoginCollaborationRecord {
  collabId: string;
  focusArea: EuLoginCollabFocus;
  prompt: string;
  summary: string;
  remediationSteps: string[];
  regulatoryAlignments: string[];
  recommendedNextAction: string;
  model: string;
  sovereignChecksum: string;
  enforcedBy: string;
  createdAt: string;
}

export interface EuLoginStateResponse {
  profile: EuLoginAccountProfile;
  integratedSystems: EuIntegratedSystem[];
  collaborations: EuLoginCollaborationRecord[];
  synchronizedCount: number;
}
