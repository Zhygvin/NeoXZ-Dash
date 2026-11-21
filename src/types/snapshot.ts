export interface AppClientState {
  currentTab: string;
  chartTimeRange: '1h' | '6h' | '24h' | '7d';
  chartMetricFilter: 'all' | 'traffic' | 'compute';
  isSidebarOpen: boolean;
  amdProfile: {
    username: string;
    developerId: string;
    level: string;
    reputation: string;
    primaryGpu: string;
    ingestedAt: string;
  } | null;
  notificationPreferences?: {
    pushEnabled: boolean;
    soundEnabled: boolean;
    toastsEnabled: boolean;
    importantEvents: boolean;
    newFeatures: boolean;
    recommendations: boolean;
  };
}

export interface AppServerState {
  lookerConfig?: any;
  connectedSheets?: any[];
  usercentricsConfig?: any;
  consentModeV2?: any;
  consentCategories?: any[];
  qoderConfig?: any;
  qoderSessions?: any[];
  billingReceiptsCount?: number;
  billingReceiptsSummary?: {
    total: number;
    totalAmountPHP: number;
    verifiedPaid: number;
  };
  totalEvents?: number;
  dssHandshakeNode?: string;
}

export interface AppStateSnapshot {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  createdBy: string;
  version: string;
  activeTab: string;
  dssIntegrityHash: string;
  source: 'cloud_firestore' | 'local_storage' | 'imported_file' | 'auto_snapshot';
  tags: string[];
  clientState: AppClientState;
  serverState?: AppServerState;
  meta: {
    appletId: string;
    environment: string;
    userAgent: string;
    sizeBytes?: number;
  };
}
