export interface McpResourceEntry {
  uri: string;
  serverName: string;
  name: string;
  description: string;
  mimeType: string;
  kind: 'document' | 'dataset' | 'queue' | 'schema' | 'code' | 'agent' | 'status';
  sizeBytes?: number;
  lastUpdated?: string;
  metadata?: Record<string, any>;
}

export interface McpServerInfo {
  name: string;
  displayName: string;
  version: string;
  protocolVersion: string;
  status: 'CONNECTED' | 'READY' | 'STANDBY';
  transport: 'stdio' | 'sse' | 'http-in-process' | 'streamable-http';
  endpoint: string;
  totalResources: number;
  description: string;
}

export interface ListMcpResourcesParams {
  serverName?: string;
}

export interface ListMcpResourcesResult {
  resources: McpResourceEntry[];
  totalCount: number;
  filteredByServer?: string;
  formattedOutput: string;
}

export interface ReadMcpResourceParams {
  uri: string;
}

export interface ReadMcpResourceResult {
  uri: string;
  serverName: string;
  mimeType: string;
  text?: string;
  binaryPlaceholder?: string;
  sizeBytes: number;
  lastModified?: string;
  formattedOutput: string;
}
