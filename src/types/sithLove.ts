export interface SithLoveArtifactMeta {
  shareUrl: string;
  artifactUuid: string;
  assetId: string;
  displayTitle: string;
  aliasTitle: string;
  artifactType: string;
  assetType: string;
  deploymentUrl: string;
  buildHash: string;
  servedVersion: number;
  signedUrlExpiresAt: number | null;
  sourceMode: 'LIVE_META_AI' | 'CANONICAL_CACHE';
  ingestedAt: string;
  sovereignChecksum: string;
}

export type SithLoveModuleCategory = 'Telemetry' | 'Governance' | 'Security' | 'Automation';

export interface SithLoveIntegrationModule {
  moduleId: string;
  name: string;
  category: SithLoveModuleCategory;
  targetTab: string;
  enabled: boolean;
  syncFrequencySec: number;
  status: 'ACTIVE' | 'PAUSED';
  lastSyncAt: string;
  description: string;
}

export interface SithLoveAlertConfig {
  maxLatencyMs: number;
  maxComputePct: number;
  autoSyncSnapshots: boolean;
  realtimeWebSocketPush: boolean;
  updatedAt: string;
}

export interface SithLoveTelemetryPoint {
  label: string;
  requests: number;
  compute: number;
  latency: number;
}

export interface SithLoveTelemetrySummary {
  requestsPerSec: number;
  computeLoadPct: number;
  activeNodes: number;
  latencyMs: number;
  throughputMbps: number;
  healthyModules: number;
  totalModules: number;
  recentSeries: SithLoveTelemetryPoint[];
}

export type SithLoveCollabFocus =
  | 'telemetry_integration'
  | 'governance_automation'
  | 'security_hardening'
  | 'ui_ux_unification';

export interface SithLoveCollaborationRecord {
  collabId: string;
  focusArea: SithLoveCollabFocus;
  prompt: string;
  summary: string;
  integrationPlan: string[];
  telemetryOptimizations: string[];
  securityGuardrails: string[];
  recommendedNextAction: string;
  model: string;
  sovereignChecksum: string;
  enforcedBy: string;
  createdAt: string;
}

export interface SithLoveStateResponse {
  artifact: SithLoveArtifactMeta;
  telemetry: SithLoveTelemetrySummary;
  modules: SithLoveIntegrationModule[];
  alertConfig: SithLoveAlertConfig;
  collaborations: SithLoveCollaborationRecord[];
  enforcedBy: string;
  projectId: string;
}
