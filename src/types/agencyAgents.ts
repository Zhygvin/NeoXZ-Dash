export type AgencyDisciplineKey =
  | 'engineering'
  | 'security'
  | 'design_product'
  | 'quality_testing'
  | 'growth_marketing'
  | 'business_strategy'
  | 'research_intelligence'
  | 'support_success'
  | 'finance_tokenomics'
  | 'project_management';

export interface AgencyDisciplineMeta {
  key: AgencyDisciplineKey;
  label: string;
  description: string;
  iconName: string;
  defaultRoles: string[];
  color: string;
}

export interface SpecialistAgentRole {
  roleId: string;
  title: string;
  discipline: AgencyDisciplineKey;
  upstreamPath: string;
  mission: string;
  criticalRules: string[];
  capabilities: string[];
  standardDeliverables: string[];
}

export type WorkPacketStatus = 'pending' | 'in_progress' | 'completed' | 'blocked';
export type WorkPacketPriority = 'critical' | 'high' | 'medium';

export interface AgencyWorkPacket {
  packetId: string;
  roleId: string;
  roleTitle: string;
  discipline: AgencyDisciplineKey;
  scope: string;
  inputs: string[];
  expectedOutput: string;
  dependencies: string[];
  completionCriteria: string[];
  status: WorkPacketStatus;
  priority: WorkPacketPriority;
  estimatedEffortHours: number;
}

export type ReviewDimension =
  | 'correctness'
  | 'security'
  | 'privacy'
  | 'reliability'
  | 'maintainability'
  | 'user_impact';

export interface AgencyChallengeReview {
  reviewId: string;
  dimension: ReviewDimension;
  reviewerRoleId: string;
  reviewerRoleTitle: string;
  finding: string;
  passed: boolean;
  severity: 'pass' | 'warning' | 'critical';
  mitigation?: string;
}

export interface AgencyCollaborationRecord {
  collabId: string;
  taskObjective: string;
  constraints: string[];
  selectedDisciplines: AgencyDisciplineKey[];
  selectedRoleIds: string[];
  workPackets: AgencyWorkPacket[];
  challengeReviews: AgencyChallengeReview[];
  synthesisDecision: string;
  unresolvedRisks: string[];
  nextActions: string[];
  model: string;
  executionTimeMs: number;
  sovereignChecksum: string;
  enforcedBy: string;
  createdAt: string;
}

export interface AgencyOrchestratorSkillSpec {
  skillId: string;
  skillName: string;
  version: string;
  upstreamSource: string;
  license: string;
  filePath: string;
  deployedPath: string;
  lockfilePath: string;
  byteSize: number;
  sha256Digest: string;
  sourceMode: 'WORKSPACE_DISK_VERIFIED' | 'CANONICAL_FALLBACK';
  directivesCount: number;
  directives: string[];
  ingestedAt: string;
  sovereignChecksum: string;
}

export interface AgencyDeploymentStatus {
  deployedOnDisk: boolean;
  deployedDigestMatches: boolean;
  lockfileRegistered: boolean;
  lockfileHashMatches: boolean;
  workspaceCleanOfSymlinks: boolean;
  deployedAt: string;
  checksum: string;
}

export interface AgencyAgentsStateResponse {
  spec: AgencyOrchestratorSkillSpec;
  deployment: AgencyDeploymentStatus;
  disciplines: AgencyDisciplineMeta[];
  specialistRoles: SpecialistAgentRole[];
  recentPackets: AgencyWorkPacket[];
  collaborations: AgencyCollaborationRecord[];
  metrics: {
    totalRoles: number;
    totalDisciplines: number;
    totalCollaborations: number;
    totalActivePackets: number;
    completedPackets: number;
    averageIntegrityScorePct: number;
    lastIngestedAt: string;
  };
  lastCalibration?: AgencyCalibrationResult;
}

export interface AgencyCalibrationRoleBenchmark {
  roleId: string;
  title: string;
  discipline: AgencyDisciplineKey;
  latencyMs: number;
  alignmentScorePct: number;
  status: 'OPTIMAL' | 'ACCEPTABLE' | 'NEEDS_TUNING';
  ruleChecksPassed: number;
  ruleChecksTotal: number;
}

export interface AgencyCalibrationResult {
  calibrationId: string;
  timestamp: string;
  status: 'CALIBRATED_OPTIMAL' | 'CALIBRATED_WITH_WARNINGS' | 'CALIBRATION_FAILED';
  overallScorePct: number;
  disciplinesCalibrated: number;
  rolesCalibrated: number;
  testPacketsGenerated: number;
  challengeReviewsExecuted: number;
  challengeReviewsPassed: number;
  disciplineBreakdown: Record<string, { scorePct: number; status: string; rolesCount: number }>;
  roleBenchmarks: AgencyCalibrationRoleBenchmark[];
  lockfileVerified: boolean;
  zeroSymlinkVerified: boolean;
  sovereignSignature: string;
  calibrationLogs: string[];
}

