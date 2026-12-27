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

export type CloudflareDomainRole =
  | 'PRIMARY_GOING_LIVE'
  | 'CLOUDFLARE_ALTERNATE_ACTIVE'
  | 'CONNECTED_SITE';

export type CloudflareDomainProbeStatus =
  | 'ONLINE_CLOUDFLARE_EDGE'
  | 'GOING_LIVE_DNS_ACTIVE'
  | 'PROBE_FAILED';

export interface CloudflareIngestedManifestPackage {
  name: string;
  specifier: string;
}

export interface CloudflareIngestedSiteManifest {
  appTitle: string | null;
  mountNodeId: string | null;
  tailwindCdnUrl: string | null;
  googleFonts: string[];
  importMapPackages: CloudflareIngestedManifestPackage[];
  themeColors: string[];
  extractedAt: string;
}

export interface CloudflareIngestedSecurityHeaders {
  accessControlAllowOrigin: string | null;
  cacheControl: string | null;
  referrerPolicy: string | null;
  xContentTypeOptions: string | null;
  strictTransportSecurity: string | null;
}

export interface CloudflareIngestedDomainRecord {
  domainId: string;
  hostname: string;
  url: string;
  alternateForDomain: string;
  provider: string;
  role: CloudflareDomainRole;
  httpStatus: number | null;
  serverHeader: string | null;
  cfRay: string | null;
  pageTitle: string | null;
  httpProtocol: string | null;
  altSvc: string | null;
  contentType: string | null;
  contentBytes: number;
  contentSha256: string | null;
  dnsARecords: string[];
  dnsAaaaRecords: string[];
  dnsCnameRecords: string[];
  securityHeaders: CloudflareIngestedSecurityHeaders;
  ingestedManifest: CloudflareIngestedSiteManifest | null;
  tlsActive: boolean;
  latencyMs: number;
  status: CloudflareDomainProbeStatus;
  cloudflareZonesApiMatched: boolean;
  ingestedAt: string;
  sovereignChecksum: string;
}

export interface NeoxzSitePropagationTarget {
  siteId: string;
  siteName: string;
  primaryUrl: string;
  alternateUrl: string;
  category:
    | 'Core Domain'
    | 'Cloud Hosting'
    | 'Documentation'
    | 'Developer & API'
    | 'Security & Operations';
  tabId: string;
  propagationStatus: 'PROPAGATED' | 'PENDING';
  primaryStatus: 'GOING_LIVE' | 'ONLINE';
  alternateFailoverMode: 'CLOUDFLARE_PAGES_ALTERNATE';
  propagatedAt: string;
  attestationHash: string;
}

export interface CloudflareDomainMeshState {
  primaryDomain: string;
  primaryState: 'GOING_LIVE';
  alternateDomain: string;
  alternateHost: string;
  ingestedDomains: CloudflareIngestedDomainRecord[];
  propagatedSites: NeoxzSitePropagationTarget[];
  propagatedCount: number;
  totalSitesCount: number;
  lastPropagatedAt: string;
  sovereignChecksum: string;
}

export interface CloudflareAsConnectionType {
  id: 'stub' | 'multihomed' | 'transit';
  name: string;
  upstreamConnections: string;
  allowsThirdPartyTransit: boolean;
  typicalOperators: string;
  summary: string;
  resilienceNote: string;
}

export interface CloudflareAutonomousSystemGuide {
  sourceUrl: string;
  title: string;
  category: string;
  publisher: string;
  sourceMode: 'LIVE_HTML_FETCHED' | 'HTTP_CHALLENGE_REFERENCE_GROUNDED';
  httpStatus: number | null;
  cfMitigated: string | null;
  cfRay: string | null;
  definition: string;
  asnOverview: string;
  asnBitFormats: string[];
  asnExamples: Array<{ operator: string; asn: string; role: string }>;
  routingProtocols: Array<{ protocol: string; scope: string; role: string }>;
  connectionTypes: CloudflareAsConnectionType[];
  neoxzArchitectureAlignment: string[];
  honestyDisclosure: string;
  sha256Digest: string;
  ingestedAt: string;
  lastProbedAt: string;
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
  domainMesh: CloudflareDomainMeshState;
  autonomousSystemGuide?: CloudflareAutonomousSystemGuide;
  metrics: {
    toolCount: number;
    indexedEndpointsCount: number;
    preResolvedRefsTotal: number;
    tokenReductionPct: number;
    liveTokenConfigured: boolean;
  };
}

