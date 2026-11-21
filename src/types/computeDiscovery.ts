export type ComputeHttpVerb = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type ComputeInfrastructureDomain =
  | 'Compute & VMs'
  | 'VPC & Firewalls'
  | 'Storage & Disks'
  | 'Load Balancing & CDN'
  | 'Security & Policies'
  | 'Operations & Topology';

export interface ComputeMethodParameter {
  name: string;
  location: 'path' | 'query';
  type: string;
  required: boolean;
  description: string;
  defaultValue?: string;
  pattern?: string;
  enumValues?: string[];
}

export interface ComputeMethodSpec {
  name: string;
  id: string;
  httpMethod: ComputeHttpVerb;
  path: string;
  description: string;
  scopes: string[];
  parameterOrder: string[];
  parameters: ComputeMethodParameter[];
  requestRef?: string;
  responseRef?: string;
  riskTier: 'READ_ONLY' | 'MUTATING' | 'DESTRUCTIVE';
  supportsPageToken: boolean;
}

export interface ComputeResourceSummary {
  name: string;
  domain: ComputeInfrastructureDomain;
  methodCount: number;
  readMethodsCount: number;
  mutatingMethodsCount: number;
  scopesCount: number;
  pathScope: 'global' | 'regional' | 'zonal' | 'mixed';
  samplePaths: string[];
}

export interface ComputeResourceDetail {
  name: string;
  domain: ComputeInfrastructureDomain;
  methodCount: number;
  methods: ComputeMethodSpec[];
}

export interface ComputeSchemaProperty {
  name: string;
  type: string;
  format?: string;
  ref?: string;
  itemsType?: string;
  itemsRef?: string;
  description: string;
  enumValues?: string[];
}

export interface ComputeSchemaDetail {
  name: string;
  id: string;
  type: string;
  description: string;
  propertyCount: number;
  properties: ComputeSchemaProperty[];
}

export interface ComputeAuthScope {
  scope: string;
  shortName: string;
  description: string;
  privilegeLevel: 'READ_ONLY' | 'READ_WRITE' | 'FULL_CONTROL';
}

export interface ComputeGlobalParameter {
  name: string;
  type: string;
  location: string;
  description: string;
}

export interface ComputeDiscoverySummary {
  id: string;
  title: string;
  name: string;
  version: string;
  revision: string;
  discoveryRestUrl: string;
  rootUrl: string;
  servicePath: string;
  baseUrl: string;
  protocol: string;
  documentationLink: string;
  projectId: string;
  enforcedBy: string;
  sourceMode: 'LIVE_UPSTREAM' | 'LOCAL_RESILIENT_CACHE';
  liveFetchedAt: string;
  sovereignHash: string;
  totalResources: number;
  totalMethods: number;
  totalSchemas: number;
  categories: Array<{
    domain: ComputeInfrastructureDomain;
    resourceCount: number;
    methodCount: number;
  }>;
  authScopes: ComputeAuthScope[];
  globalParameters: ComputeGlobalParameter[];
  resources: ComputeResourceSummary[];
}

export interface ComputeRequestPreview {
  resource: string;
  methodId: string;
  httpMethod: ComputeHttpVerb;
  fullUrl: string;
  curlCommand: string;
  gcloudHint: string;
  requiredScopes: string[];
  riskTier: 'READ_ONLY' | 'MUTATING' | 'DESTRUCTIVE';
  missingRequiredParams: string[];
  requestSchemaRef?: string;
  responseSchemaRef?: string;
  auditTraceId: string;
  timestamp: string;
}
