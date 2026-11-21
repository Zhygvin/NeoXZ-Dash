export type McpDatabaseKind =
  | 'firestore'
  | 'bigquery'
  | 'postgres'
  | 'cloud-sql-postgres'
  | 'spanner'
  | 'alloydb-postgres'
  | 'mysql'
  | 'redis'
  | 'mongodb'
  | 'neo4j';

export interface McpToolboxRepoMetadata {
  requestedUrl: string;
  canonicalRepo: string;
  title: string;
  description: string;
  version: string;
  publishedAt: string;
  stars: number;
  forks: number;
  license: string;
  defaultBranch: string;
  docsUrl: string;
  npmServerPkg: string;
  npmSdkPkg: string;
  pythonSdkPkg: string;
  goSdkPkg: string;
  topics: string[];
  sourceMode: 'LIVE_UPSTREAM' | 'LOCAL_RESILIENT_CACHE';
  syncedAt: string;
  sovereignHash: string;
  enforcedBy: string;
}

export interface McpDatabaseSource {
  id: string;
  name: string;
  kind: McpDatabaseKind;
  provider: 'Google Cloud' | 'Open Source';
  description: string;
  prebuiltFlag: string;
  hostOrProject: string;
  databaseOrInstance: string;
  status: 'CONNECTED' | 'READY' | 'STANDBY';
  authMode: string;
  defaultToolsets: string[];
}

export interface McpToolParamSpec {
  name: string;
  type: 'string' | 'integer' | 'boolean' | 'float';
  description: string;
  required: boolean;
  defaultValue?: string;
}

export interface McpCustomTool {
  id: string;
  name: string;
  kind: string;
  source: string;
  toolset: string;
  description: string;
  parameters: McpToolParamSpec[];
  statement: string;
  authRequired: boolean;
  readOnly: boolean;
}

export interface McpToolExecutionResult {
  executionId: string;
  toolName: string;
  source: string;
  status: 'SUCCESS' | 'VALIDATION_ERROR';
  latencyMs: number;
  otelTraceId: string;
  otelSpanId: string;
  evaluatedStatement: string;
  boundParameters: Record<string, string | number | boolean>;
  sampleRows: Array<Record<string, unknown>>;
  timestamp: string;
}

export interface McpCollaborationRecord {
  id: string;
  prompt: string;
  targetDatabase: McpDatabaseKind;
  generatedYaml: string;
  sdkSnippetTs: string;
  securityNotes: string;
  model: string;
  dssChecksum: string;
  timestamp: string;
}

export interface McpToolboxStateResponse {
  repo: McpToolboxRepoMetadata;
  sources: McpDatabaseSource[];
  tools: McpCustomTool[];
  toolsets: Array<{ name: string; tools: string[] }>;
  toolsYaml: string;
  collaborations: McpCollaborationRecord[];
}
