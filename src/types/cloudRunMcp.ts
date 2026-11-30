export type CloudRunMcpCollabFocus =
  | 'iam_proxy_tunnel'
  | 'mcp_client_wiring'
  | 'telemetry_observability'
  | 'zero_trust_hardening';

export type CloudRunMcpTransportMode = 'streamable-http' | 'sse';

export type CloudRunMcpProbeMethod = 'initialize' | 'tools/list' | 'resources/list' | 'health';

export interface CloudRunMcpCommandSpec {
  command: string;
  canonicalCommand: string;
  serviceName: string;
  region: string;
  projectId: string;
  localBindHost: '127.0.0.1' | 'localhost';
  localPort: number;
  proxyTargetUrl: string;
  cloudRunServiceUrl: string;
  iamRole: string;
  docSourceUrl: string;
  sourceMode: 'LIVE_VERIFIED' | 'CANONICAL_CACHE';
  gcloudCliDetected: boolean;
  gcloudVersion: string;
  docDigest: string;
  ingestedAt: string;
  sovereignChecksum: string;
}

export interface CloudRunMcpTunnelConfig {
  serviceName: string;
  region: string;
  port: number;
  bindHost: '127.0.0.1' | 'localhost';
  projectId: string;
  autoInjectIdToken: boolean;
  maxConcurrency: number;
  timeoutSec: number;
  transportMode: CloudRunMcpTransportMode;
  updatedAt: string;
}

export interface CloudRunMcpToolCapability {
  toolId: string;
  name: string;
  category: 'mcp-toolbox' | 'firestore' | 'bigquery' | 'compute' | 'telemetry';
  description: string;
  requiredIamRole: string;
  readOnly: boolean;
  avgLatencyMs: number;
  linkedTab: string;
}

export interface CloudRunMcpIntegrationLink {
  id: string;
  title: string;
  targetTab: string;
  relationship: string;
  iamScope: string;
}

export interface CloudRunMcpClientSnippet {
  id: string;
  clientName: string;
  transport: string;
  filename: string;
  snippet: string;
}

export interface CloudRunMcpSecurityControl {
  controlId: string;
  title: string;
  layer: 'Loopback Binding' | 'IAM Bearer Auth' | 'Cloud Run Ingress' | 'Audit & Checksum';
  severity: 'Critical' | 'High';
  enforced: boolean;
  guidance: string;
}

export interface CloudRunMcpLatencyPoint {
  hop: string;
  loopbackMs: number;
  iamBridgeMs: number;
}

export interface CloudRunMcpProbeStep {
  step: string;
  status: 'PASS' | 'WARN';
  latencyMs: number;
  detail: string;
}

export interface CloudRunMcpProbeResult {
  probeId: string;
  method: CloudRunMcpProbeMethod;
  endpointUrl: string;
  command: string;
  httpStatus: number;
  totalLatencyMs: number;
  iamTokenInjected: boolean;
  loopbackSafe: boolean;
  steps: CloudRunMcpProbeStep[];
  responsePayload: Record<string, any>;
  sovereignChecksum: string;
  probedAt: string;
}

export interface CloudRunMcpCollaborationRecord {
  collabId: string;
  focusArea: CloudRunMcpCollabFocus;
  prompt: string;
  summary: string;
  proxySteps: string[];
  iamHardeningControls: string[];
  clientWiringChecks: string[];
  recommendedNextAction: string;
  model: string;
  sovereignChecksum: string;
  enforcedBy: string;
  createdAt: string;
}

export interface CloudRunMcpStateResponse {
  spec: CloudRunMcpCommandSpec;
  config: CloudRunMcpTunnelConfig;
  tools: CloudRunMcpToolCapability[];
  clientSnippets: CloudRunMcpClientSnippet[];
  integrations: CloudRunMcpIntegrationLink[];
  securityControls: CloudRunMcpSecurityControl[];
  latencySeries: CloudRunMcpLatencyPoint[];
  lastProbe: CloudRunMcpProbeResult | null;
  collaborations: CloudRunMcpCollaborationRecord[];
  metrics: {
    exposedToolsCount: number;
    enforcedControlsPct: number;
    estRoundTripMs: number;
    linkedModulesCount: number;
  };
}
