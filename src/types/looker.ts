export type LookerInstanceType = 'LOOKER_CORE' | 'LOOKER_HOSTED' | 'LOOKER_PRIVATE_IP';

export interface LookerInstanceConfig {
  instanceUri: string;
  instanceType: LookerInstanceType;
  instanceId: string;
  region: string;
  biConnectorsEnabled: boolean;
  googleSheetsConnectorEnabled: boolean;
  allowExploreQuickLinks: boolean;
  requireMatchingGoogleEmail: boolean;
  userAccountEmail: string;
  lookerUserRole: 'Admin' | 'Developer' | 'Explore User';
  domainAllowlist: string[];
  oauthClientId: string;
  bigQueryBiEngineAccelerated: boolean;
  status: 'ACTIVE_ENABLED' | 'PROVISIONING' | 'PENDING_AUDIT';
  lastVerifiedAt: string;
  dssHandshakeBond: string;
  docsUrl: string;
}

export interface LookmlField {
  name: string;
  label: string;
  type: 'string' | 'number' | 'date' | 'timestamp' | 'boolean' | 'currency';
  category: 'dimension' | 'measure';
  description: string;
}

export interface LookmlExplore {
  id: string;
  name: string;
  label: string;
  model: string;
  description: string;
  dimensions: LookmlField[];
  measures: LookmlField[];
  biEngineCached: boolean;
  defaultSpreadsheetName: string;
  estimatedRows: number;
}

export interface LookmlModel {
  id: string;
  name: string;
  label: string;
  description: string;
  explores: LookmlExplore[];
}

export interface ConnectedSheetLink {
  id: string;
  title: string;
  spreadsheetId: string;
  spreadsheetUrl: string;
  model: string;
  explore: string;
  lookerInstanceUri: string;
  status: 'SYNCED' | 'REFRESHING' | 'SCHEDULED' | 'ERROR';
  lastRefreshedAt: string;
  refreshSchedule: 'MANUAL' | 'HOURLY' | 'EVERY_4_HOURS' | 'DAILY' | 'WEBHOOK_TRIGGER';
  rowsLoaded: number;
  latencyMs: number;
  cacheHit: boolean;
  biEngineSpeedup: string;
  dataSourceId: string;
  createdAt: string;
  ownerEmail: string;
}

export interface LookerAuditLog {
  id: string;
  timestamp: string;
  action: string;
  explore: string;
  userEmail: string;
  latencyMs: number;
  status: 'SUCCESS' | 'CACHED' | 'AUTHENTICATED';
  dssSignature: string;
  details: string;
}

export interface LookerAutomationScript {
  language: 'google_apps_script' | 'curl_rest' | 'nodejs_batch_update' | 'looker_sdk_python';
  title: string;
  description: string;
  codeSnippet: string;
}
