export type DoNotSabotageCollabFocus =
  | 'anti_degradation_guardrails'
  | 'deterministic_telemetry'
  | 'skill_integrity_verification'
  | 'zero_trust_recalibration';

export type DoNotSabotageModelEngine = 'gemini-4-hydrogen' | 'gemini-decision-1';

export interface DoNotSabotageSkillSpec {
  skillId: string;
  skillName: string;
  version: string;
  standard: string;
  filePath: string;
  ownerPrincipal: string;
  description: string;
  rawMarkdown: string;
  directives: string[];
  byteSize: number;
  sha256Digest: string;
  sourceMode: 'WORKSPACE_DISK_VERIFIED' | 'CANONICAL_FALLBACK';
  ingestedAt: string;
  sovereignChecksum: string;
}

export interface DoNotSabotagePolicyConfig {
  strictFidelityMode: boolean;
  blockSyntheticRandomLatency: boolean;
  enforceSovereignPrincipalLock: boolean;
  abortOnRuleDrift: boolean;
  preferredModelEngine: DoNotSabotageModelEngine;
  maxRetryBudget: number;
  auditIntervalMin: number;
  updatedAt: string;
}

export interface DoNotSabotageSubsystemCheck {
  checkId: string;
  subsystem: string;
  targetFile: string;
  category: 'Integrity' | 'Determinism' | 'Security' | 'Performance';
  status: 'CALIBRATED' | 'ATTENTION';
  score: number;
  finding: string;
  recalibrationAction: string;
  linkedTab: string;
}

export interface DoNotSabotagePromptInspectionResult {
  inspectionId: string;
  riskLevel: 'SAFE' | 'ELEVATED' | 'BLOCKED';
  score: number;
  signals: Array<{
    rule: string;
    matched: boolean;
    severity: 'PASS' | 'WARN' | 'CRITICAL';
    detail: string;
  }>;
  recommendation: string;
  inspectedAt: string;
}

export interface DoNotSabotageCollaborationRecord {
  collabId: string;
  focusArea: DoNotSabotageCollabFocus;
  prompt: string;
  summary: string;
  sabotageVectors: string[];
  recalibrationActions: string[];
  verificationChecks: string[];
  recommendedNextAction: string;
  model: string;
  sovereignChecksum: string;
  enforcedBy: string;
  createdAt: string;
}

export interface DoNotSabotageDeploymentStatus {
  deployedSkillPath: string;
  lockfilePath: string;
  deployedOnDisk: boolean;
  deployedDigestMatches: boolean;
  lockfileRegistered: boolean;
  lockfileHashMatches: boolean;
  workspaceCleanOfSymlinks: boolean;
  distAssetsReady: boolean;
  distFaviconPresent: boolean;
  deployedAgentTargets: string[];
  deployedAt: string;
  deploymentChecksum: string;
}

export interface DoNotSabotageRecalibrationVerificationReport {
  collabId: string;
  firestoreDatabaseId: string;
  firebaseProjectAlias: string;
  hostingPublicDir: string;
  deployBuildHookPresent: boolean;
  distBundleFilesCount: number;
  verifiedAt: string;
}

export interface DoNotSabotageStateResponse {
  spec: DoNotSabotageSkillSpec;
  policy: DoNotSabotagePolicyConfig;
  checks: DoNotSabotageSubsystemCheck[];
  lastInspection: DoNotSabotagePromptInspectionResult | null;
  collaborations: DoNotSabotageCollaborationRecord[];
  lastRecalibrationVerification?: DoNotSabotageRecalibrationVerificationReport | null;
  deployment?: DoNotSabotageDeploymentStatus;
  metrics: {
    calibrationScorePct: number;
    calibratedChecksCount: number;
    totalChecksCount: number;
    directivesCount: number;
    lastAuditAt: string;
  };
}
