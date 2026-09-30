export interface JotformDeploymentRecord {
  id: string;
  appName: string;
  username: string;
  jotformAppUrl: string;
  deployedAt: string;
  status: 'ACTIVE_PRODUCTION' | 'SYNCING' | 'DEPLOYED' | 'STANDBY';
  version: string;
  liveDomain: string;
  connectedForms: number;
  syncedRoutes: string[];
  productionReady: boolean;
  deploymentSummary?: string;
  qrCodeUrl?: string;
  features?: {
    payments: boolean;
    googleWorkspace: boolean;
    quantumTelemetry: boolean;
    notifications: boolean;
    dssHandshake: boolean;
  };
}

export interface EcosystemIntegrationInfo {
  id: string;
  name: string;
  service: string;
  category: 'APP_BUILDER' | 'PAYMENTS' | 'DOCUMENTATION' | 'CLOUD_IAM' | 'SECURITY_GOVERNANCE' | 'ECOMMERCE_API';
  status: 'CONNECTED' | 'VERIFIED' | 'ACTIVE';
  targetUrl?: string;
  identifierKey?: string;
  description: string;
  lastHandshake: string;
  notes?: string;
}

export interface DeploymentLog {
  timestamp: string;
  stage: 'INITIALIZATION' | 'HARVEST' | 'AI_SYNTHESIS' | 'GATEWAY_BIND' | 'CLOUD_VERIFICATION' | 'PRODUCTION_PUBLISH';
  message: string;
  status: 'SUCCESS' | 'IN_PROGRESS' | 'INFO';
}
