export interface QoderConfig {
  skillName: string;
  scope: 'global' | 'workspace';
  installPath: string;
  loadStatus: 'LOADED' | 'ACTIVE' | 'ERROR';
  mcpEndpoint: string;
  managedHttpBase: string;
  forwardHttpBase: string;
  openapiBase: string;
  patSettingsUrl: string;
  registeredUser: string;
  region: 'Global';
  environment: 'production';
  integrateAsyncActive: boolean;
  lastSyncAt: string;
}

export interface QoderSession {
  id: string;
  title: string;
  workflow: 'Managed' | 'Forward' | 'IntegrateAsync';
  status: 'PENDING' | 'RUNNING' | 'IDLE' | 'COMPLETED' | 'CANCELLED' | 'REQUIRES_ACTION';
  model: string;
  identityId: string;
  environmentId: string;
  createdAt: string;
  updatedAt: string;
  stopReason?: string;
  lastEventId?: string;
  eventsCount: number;
  outputMessage?: string;
  dssHandshakeNode: string;
}

export interface QoderIntegrateAsyncRequest {
  taskName: string;
  workflow: 'Managed' | 'Forward' | 'IntegrateAsync';
  model?: string;
  identityEmail: string;
  prompt: string;
  autoObserveEvents?: boolean;
}
