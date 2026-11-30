export type OidcFlowId = 'code' | 'implicit' | 'hybrid' | 'self_issued';

export type OidcSigningAlgorithm = 'RS256' | 'ES256' | 'PS256';

export type OidcSubjectType = 'public' | 'pairwise';

export type OidcCollabFocus =
  | 'id_token_validation'
  | 'authorization_code_pkce'
  | 'claims_userinfo_privacy'
  | 'security_considerations';

export interface OidcSpecMeta {
  sourceUrl: string;
  title: string;
  specVersion: string;
  editors: string;
  publishedDate: string;
  contentLengthBytes: number;
  sha256Digest: string;
  etag: string;
  lastModified: string;
  sectionCount: number;
  sourceMode: 'LIVE_SPEC_VERIFIED' | 'CANONICAL_CACHE';
  ingestedAt: string;
  sovereignChecksum: string;
}

export interface OidcFlowProfile {
  flowId: OidcFlowId;
  name: string;
  sectionRef: string;
  responseTypes: string[];
  tokenEndpointUsed: boolean;
  idTokenReturnedFrom: string;
  accessTokenReturnedFrom: string;
  recommendedForSovereign: boolean;
  enabled: boolean;
  securityNotes: string;
}

export interface OidcStandardClaim {
  claim: string;
  scope: 'openid' | 'profile' | 'email' | 'address' | 'phone';
  valueType: string;
  sectionRef: string;
  description: string;
  piiSensitivity: 'High' | 'Medium' | 'Low';
  enforcedInRules: boolean;
}

export interface OidcEndpointSpec {
  endpointId: string;
  name: string;
  sectionRef: string;
  httpMethods: string;
  authRequirement: string;
  targetIntegrationTab: string;
  targetIntegrationLabel: string;
  status: 'ACTIVE' | 'STANDBY';
}

export interface OidcSecurityConsideration {
  controlId: string;
  sectionRef: string;
  title: string;
  mitigationSummary: string;
  neoxzEnforcement: string;
  enforced: boolean;
}

export interface OidcRelyingPartyConfig {
  clientId: string;
  issuerUrl: string;
  preferredFlow: OidcFlowId;
  pkceRequired: boolean;
  nonceRequired: boolean;
  stateRequired: boolean;
  clockSkewToleranceSec: number;
  signingAlgorithm: OidcSigningAlgorithm;
  subjectType: OidcSubjectType;
  enabledScopes: Array<'openid' | 'profile' | 'email' | 'address' | 'phone' | 'offline_access'>;
  updatedAt: string;
}

export interface OidcComplianceMetrics {
  enabledFlowsCount: number;
  totalFlowsCount: number;
  requiredChecksPassed: number;
  totalRequiredChecks: number;
  conformancePct: number;
  verifiedClaimsCount: number;
  activeEndpointsCount: number;
}

export interface OidcClaimVerificationCheck {
  step: string;
  sectionRef: string;
  passed: boolean;
  detail: string;
}

export interface OidcClaimVerificationResult {
  valid: boolean;
  checkedAt: string;
  checks: OidcClaimVerificationCheck[];
}

export interface OidcCollaborationRecord {
  collabId: string;
  focusArea: OidcCollabFocus;
  prompt: string;
  summary: string;
  protocolSteps: string[];
  tokenValidationControls: string[];
  privacySafeguards: string[];
  recommendedNextAction: string;
  model: string;
  sovereignChecksum: string;
  enforcedBy: string;
  createdAt: string;
}

export interface OidcCoreStateResponse {
  spec: OidcSpecMeta;
  flows: OidcFlowProfile[];
  claims: OidcStandardClaim[];
  endpoints: OidcEndpointSpec[];
  securityConsiderations: OidcSecurityConsideration[];
  rpConfig: OidcRelyingPartyConfig;
  metrics: OidcComplianceMetrics;
  flowCoverageSeries: Array<{
    flow: string;
    secHardening: number;
    specCoverage: number;
  }>;
  collaborations: OidcCollaborationRecord[];
  enforcedBy: string;
  projectId: string;
}
