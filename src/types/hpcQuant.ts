export type HpcQuantStage =
  | 'On-Prem'
  | 'Input Data Sources'
  | 'HPC Cluster'
  | 'Output Storage'
  | 'Business Analysis';

export type HpcQuantGpuAccelerator = 'None' | 'NVIDIA T4' | 'NVIDIA L4' | 'NVIDIA H100';

export type HpcQuantCollabFocus =
  | 'cluster_autoscaling'
  | 'quant_pipeline_integration'
  | 'gpu_alpha_acceleration'
  | 'financial_security_compliance';

export interface HpcQuantDocumentMeta {
  sourceUrl: string;
  title: string;
  subtitle: string;
  tagline: string;
  publisherNote: string;
  pageCount: number;
  contentLengthBytes: number;
  sha256Digest: string;
  etag: string;
  lastModified: string;
  sourceMode: 'LIVE_PDF_VERIFIED' | 'CANONICAL_CACHE';
  ingestedAt: string;
  sovereignChecksum: string;
}

export interface HpcQuantValuePillar {
  pillarId: 'scalability' | 'efficiency' | 'speed' | 'performance' | 'security';
  rank: number;
  title: string;
  description: string;
  keyControl: string;
}

export interface HpcQuantProductBinding {
  productId: string;
  name: string;
  stage: HpcQuantStage;
  roleInArchitecture: string;
  targetTab: string;
  enabled: boolean;
  status: 'ACTIVE' | 'STANDBY';
  syncLatencyMs: number;
  lastSyncedAt: string;
}

export interface HpcClusterSimulationConfig {
  strategyName: string;
  targetWorkers: number;
  preemptiblePct: number;
  gpuAccelerator: HpcQuantGpuAccelerator;
  lookbackDays: number;
  universeSymbolsCount: number;
  updatedAt: string;
}

export interface HpcClusterEconomics {
  standardWorkers: number;
  preemptibleWorkers: number;
  estimatedRuntimeSec: number;
  onDemandCostUsd: number;
  preemptibleOptimizedCostUsd: number;
  savingsPct: number;
  speedupVsOnPrem: number;
  throughputEventsPerSec: number;
}

export interface HpcScalingPoint {
  minuteLabel: string;
  activeWorkers: number;
  preemptibleWorkers: number;
  utilizationPct: number;
}

export interface HpcQuantCollaborationRecord {
  collabId: string;
  focusArea: HpcQuantCollabFocus;
  prompt: string;
  summary: string;
  architectureSteps: string[];
  costOptimizations: string[];
  securityControls: string[];
  recommendedNextAction: string;
  model: string;
  sovereignChecksum: string;
  enforcedBy: string;
  createdAt: string;
}

export interface HpcQuantStateResponse {
  document: HpcQuantDocumentMeta;
  narratives: Array<{ id: string; heading: string; summary: string }>;
  pillars: HpcQuantValuePillar[];
  products: HpcQuantProductBinding[];
  clusterConfig: HpcClusterSimulationConfig;
  economics: HpcClusterEconomics;
  scalingSeries: HpcScalingPoint[];
  collaborations: HpcQuantCollaborationRecord[];
  enforcedBy: string;
  projectId: string;
}
