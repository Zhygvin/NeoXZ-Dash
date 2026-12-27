export type BandwidthEnhanceMethodId =
  | 'remove_human_vulnerability_window'
  | 'reduce_operational_packets'
  | 'background_verification'
  | 'self_healing_multi_cloud'
  | 'light_flow'
  | 'quantum_co_processing';

export type BandwidthDecisionStatus = 'PENDING_REMEASURE' | 'AWAITING_DECISION' | 'KEPT' | 'REVERTED';

export interface BandwidthEnhanceMethod {
  id: BandwidthEnhanceMethodId;
  order: number;
  title: string;
  sourceDoc: string;
  bullets: string[];
  resultToMeasure: string;
  evalClaimOnly: boolean;
  evalClaimNote?: string;
}

export interface BandwidthMeasurementSnapshot {
  downloadMbps: number | null;
  uploadMbps: number | null;
  pingMs: number | null;
  jitterMs: number | null;
  packetLossPct: number | null;
  portalLoadMs: number | null;
  loginPromptsCount: number | null;
}

export interface DashboardMetricsSnapshot {
  totalRequests: number | null;
  computeUsagePct: number | null;
  activeNodes: number | null;
  avgLatencyMs: number | null;
}

export interface AiSimulationEvalSnapshot {
  dssScore: number | null;
  industryScore: number | null;
  sourceLabel: string;
}

export interface BandwidthBaselineRecord {
  baselineId: string;
  label: string;
  source: string;
  condition: string;
  device: string;
  networkType: string;
  measuredAt: string;
  recordedBy: string;
  networkMetrics: BandwidthMeasurementSnapshot;
  dashboardSnapshot: DashboardMetricsSnapshot;
  aiSimulationEval: AiSimulationEvalSnapshot | null;
  experienceWords: string;
  identifiedBottleneck: string;
}

export interface BandwidthMetricDelta {
  field: string;
  label: string;
  unit: string;
  before: number | null;
  after: number | null;
  delta: number | null;
  direction: 'IMPROVED' | 'REGRESSED' | 'UNCHANGED' | 'NOT_MEASURED';
}

export interface BandwidthEnhancementCycle {
  cycleId: string;
  versionLabel: string;
  baselineId: string;
  baselineLabel: string;
  baselineCondition: string;
  baselineDevice: string;
  baselineNetworkType: string;
  baselineMeasuredAt: string;
  baselineSource: string;
  baselineExperience: string;
  baselineMetrics: BandwidthMeasurementSnapshot;
  bottleneckName: string;
  bottleneckReason: string;
  methodId: BandwidthEnhanceMethodId;
  methodTitle: string;
  changeDescription: string;
  appliedAt: string;
  approvedBy: string;
  afterCondition: string | null;
  afterDevice: string | null;
  afterNetworkType: string | null;
  afterSource: string | null;
  afterMeasuredAt: string | null;
  afterExperience: string | null;
  afterMetrics: BandwidthMeasurementSnapshot | null;
  conditionMatched: boolean | null;
  deltas: BandwidthMetricDelta[];
  status: BandwidthDecisionStatus;
  decisionReason: string | null;
  decisionRecordedAt: string | null;
  nextBottleneck: string | null;
  evalVsLiveSeparationNote: string;
}

export interface BandwidthChangeAuditEntry {
  auditId: string;
  action: string;
  whatChanged: string;
  why: string;
  approvedBy: string;
  timestamp: string;
}

export interface BandwidthEnhanceSkillSpec {
  skillId: string;
  displayName: string;
  tagline: string;
  founder: string;
  attestationLabel: 'Founder Attested';
  attestationNote: string;
  principle: string;
  doNotSabotageMotto: string;
  dependsOn: string;
  purpose: string;
  ruleOne: string[];
  sourcePdfUrl: string;
  sourcePdfFileName: string;
  sourcePdfSizeBytes: number;
  sourcePdfSha256: string;
  sourcePdfVerified: boolean;
  deployedSkillPath: string;
  deployedSkillSha256: string;
  deployedSkillVerified: boolean;
  pageCount: number;
  ingestedAt: string;
  lastVerifiedAt: string;
  methods: BandwidthEnhanceMethod[];
  workflowSteps: Array<{ step: number; title: string; detail: string }>;
  doNotSabotageRules: string[];
  integrationTargets: string[];
}

export interface BandwidthEnhanceStateResponse {
  skill: BandwidthEnhanceSkillSpec;
  hasMeasuredBaseline: boolean;
  gateMessage: string | null;
  baselines: BandwidthBaselineRecord[];
  cycles: BandwidthEnhancementCycle[];
  auditTrail: BandwidthChangeAuditEntry[];
  founderOverrideActive: boolean;
}
