export interface NetwrixTenant {
  id: string;
  name: string;
  type: 'MSP_MANAGED_CLIENT' | 'CORE_ENTERPRISE' | 'HYBRID_INFRASTRUCTURE';
  adUsersCount: number;
  entraIdUsersCount: number;
  monitoredDataTB: number;
  riskScore: number; // 0-100 (lower is healthier)
  status: 'PROTECTED' | 'ATTENTION_REQUIRED' | 'AUDIT_PENDING';
  connectedServices: string[];
  lastSynced: string;
}

export interface NetwrixRiskItem {
  id: string;
  tenantId: string;
  tenantName: string;
  title: string;
  category: 'IDENTITY_THREAT' | 'DATA_EXPOSURE' | 'PRIVILEGE_CREEP' | 'M365_COPILOT_RISK' | 'STALE_ACCOUNT';
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  affectedEntity: string;
  entityType: 'USER_ACCOUNT' | 'SECURITY_GROUP' | 'SHAREPOINT_SITE' | 'SENSITIVE_FILE' | 'SERVICE_PRINCIPAL';
  description: string;
  detectedAt: string;
  status: 'ACTIVE' | 'REMEDIATING' | 'REMEDIATED' | 'ACCEPTED_RISK';
  remediationAction: string;
  remediationPayload?: Record<string, any>;
  frameworks: string[]; // e.g. ['NIST CSF', 'SOC 2', 'ISO 27001', 'GDPR']
}

export interface NetwrixDspmDataAsset {
  id: string;
  name: string;
  location: string; // e.g. SharePoint / Financial Records / Q3-2026
  classificationLevel: 'CONFIDENTIAL' | 'HIGHLY_SENSITIVE' | 'RESTRICTED' | 'INTERNAL_USE';
  dataTypes: string[]; // ['PCI-DSS Cardholder Data', 'PII', 'Intellectual Property', 'Source Code']
  exposedToEveryone: boolean;
  m365CopilotAccessible: boolean;
  shadowDataDetected: boolean;
  totalMatches: number;
  ownerEmail: string;
  lastAccessed: string;
  protectionStatus: 'LABELED_ENCRYPTED' | 'OVEREXPOSED' | 'QUARANTINED';
}

export interface NetwrixIdentityAccount {
  id: string;
  samAccountName: string;
  userPrincipalName: string;
  displayName: string;
  department: string;
  isAdmin: boolean;
  privilegedRoles: string[];
  mfaEnabled: boolean;
  passwordLastSet: string;
  lastLogon: string;
  isDormant: boolean;
  riskFlags: string[];
  zeroStandingPrivilegeEligible: boolean;
}

export interface NetwrixNeoBriefing {
  id: string;
  timestamp: string;
  prompt: string;
  headline: string;
  summary: string;
  recommendedActions: string[];
  priorityLevel: 'CRITICAL' | 'HIGH' | 'INFO';
  referencedRisksCount: number;
}

export interface NetwrixComplianceReport {
  id: string;
  framework: 'SOC 2 Type II' | 'ISO 27001:2022' | 'HIPAA Security Rule' | 'GDPR Article 32' | 'NIST CSF v2.0';
  complianceScorePercent: number;
  totalControlsChecked: number;
  passedControls: number;
  flaggedControls: number;
  lastAuditDate: string;
  certifiedBy: string;
  status: 'AUDIT_READY' | 'REMEDIATION_NEEDED';
}

export interface Netwrix1SecureStatus {
  trialToken: string;
  trialConfirmedUrl: string;
  status: 'TRIAL_ACTIVATED_CONFIRMED' | 'ACTIVE_SUBSCRIPTION' | 'TRIAL_PROVISIONING';
  activationDate: string;
  primaryAdminEmail: string;
  corporateEntity: string;
  platformVersion: string;
  cloudHostRegion: string;
  serverIngress: string;
  sslActive: boolean;
  httpStatus: number;
  latencyMs: number;
  multiTenantSummary: {
    totalTenants: number;
    managedAdUsers: number;
    totalMonitoredDataTB: number;
    activeCriticalRisks: number;
    overallPostureScore: number; // 0-100 (higher is better)
  };
  connectedDirectories: string[];
  capabilities: string[];
  lastHeartbeat: string;
}
