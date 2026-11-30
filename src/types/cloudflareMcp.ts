export type CloudflareMcpCollabFocus =
  | 'code_mode_search'
  | 'worker_isolate_execution'
  | 'token_budget_optimization'
  | 'zero_trust_api_scoping';

export type CloudflareHttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';

export interface CloudflareMcpToolDefinition {
  name: 'search' | 'execute';
  description: string;
  inputSchema: {
    type: 'object';
    properties: {
      code: {
        type: 'string';
        description: string;
      };
    };
    required: string[];
  };
}

export interface CloudflareOpenApiEndpoint {
  endpointId: string;
  operationKey: string;
  method: CloudflareHttpMethod;
  path: string;
  operationId: string;
  tag: 'Zones' | 'DNS' | 'Workers' | 'R2' | 'Zero Trust' | 'WAF' | 'Auth & Tokens';
  summary: string;
  requiredScopes: string[];
  safeReadOnly: boolean;
  refsResolvedCount: number;
  parametersInline: Array<{
    name: string;
    in: 'path' | 'query' | 'header';
    required: boolean;
    schema: Record<string, any>;
  }>;
  requestBodyInline: Record<string, any> | null;
  responseSchemaInline: Record<string, any>;
}

export interface CloudflareCodeModeConfig {
  isolateEngine: 'dynamic-worker-loader-v8';
  allowReadOnlyOperationsOnly: boolean;
  strictStaticCodeGuard: boolean;
  maxResponseBytes: number;
  timeoutMs: number;
  preResolvedInlineRefs: boolean;
  updatedAt: string;
}

export interface CloudflareTokenMetricPoint {
  architecture: string;
  tokens: number;
}

export interface CloudflareSearchRunResult {
  runId: string;
  submittedCode: string;
  extractedFilters: {
    methods: CloudflareHttpMethod[];
    tags: string[];
    keywords: string[];
  };
  matches: CloudflareOpenApiEndpoint[];
  matchedCount: number;
  rawSpecTokensSavedPct: number;
  latencyMs: number;
  ranAt: string;
}

export interface CloudflareExecuteRunResult {
  runId: string;
  operationKey: string;
  httpMethod: CloudflareHttpMethod;
  endpointPath: string;
  submittedCode: string;
  executionMode: 'LIVE_CLOUDFLARE_API' | 'ISOLATE_POLICY_DRY_RUN';
  httpStatus: number;
  blockedByGuardrail: boolean;
  payload: Record<string, any>;
  latencyMs: number;
  sovereignChecksum: string;
  executedAt: string;
}

export interface CloudflareMcpCollaborationRecord {
  collabId: string;
  focusArea: CloudflareMcpCollabFocus;
  prompt: string;
  summary: string;
  codeModePatterns: string[];
  isolateSafeguards: string[];
  recommendedNextAction: string;
  model: string;
  sovereignChecksum: string;
  enforcedBy: string;
  createdAt: string;
}

export interface CloudflareMcpStateResponse {
  tools: CloudflareMcpToolDefinition[];
  sourceMode: 'LIVE_SCHEMA_REACHABLE' | 'CANONICAL_INLINE_CACHE';
  schemaDigest: string;
  specSourceUrl: string;
  ingestedAt: string;
  config: CloudflareCodeModeConfig;
  endpoints: CloudflareOpenApiEndpoint[];
  tokenComparisonSeries: CloudflareTokenMetricPoint[];
  lastSearch: CloudflareSearchRunResult | null;
  lastExecute: CloudflareExecuteRunResult | null;
  collaborations: CloudflareMcpCollaborationRecord[];
  metrics: {
    toolCount: number;
    indexedEndpointsCount: number;
    preResolvedRefsTotal: number;
    tokenReductionPct: number;
    liveTokenConfigured: boolean;
  };
}
