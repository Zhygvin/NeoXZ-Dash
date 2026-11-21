export interface GeminaDocument {
  id: string;
  name: string;
  fileName: string;
  fileSize: string;
  fileType: 'pdf' | 'docx' | 'xlsx' | 'md' | 'json' | 'image' | 'code' | 'archive';
  folderId: string;
  folderName: string;
  status: 'ARRANGED' | 'PENDING_REVIEW' | 'AUTO_CLUSTERED' | 'ARCHIVED';
  confidenceScore: number;
  arrangementReason: string;
  tags: string[];
  ownerEmail: string;
  createdAt: string;
  lastArrangedAt: string;
  dssHash: string;
  synthidWatermarked: boolean;
  sourceUrl?: string;
  previewUrl?: string;
  extractedMetadata?: {
    pageCount?: number;
    wordCount?: number;
    entityNames?: string[];
    governanceCategory?: string;
    fiscalQuarter?: string;
    securityClassification?: 'PUBLIC' | 'CONFIDENTIAL' | 'RESTRICTED' | 'SOVEREIGN_TIER';
  };
}

export interface GeminaFolder {
  id: string;
  name: string;
  path: string;
  description: string;
  color: string;
  iconName: string;
  documentCount: number;
  totalSize: string;
  complianceDirective?: string;
  autoArrangementRule?: string;
}

export interface GeminaMcpConfig {
  serverName: string;
  url: string;
  auth: 'oauth' | 'bearer' | 'none';
  status: 'ACTIVE' | 'CONNECTING' | 'ERROR';
  apiKeyConfigured?: boolean;
  apiKeyMasked?: string;
  availableTools: {
    name: string;
    description: string;
    parameters: any;
  }[];
  lastHandshake: string;
}

export interface GeminaArrangementConfig {
  consoleUrl: string;
  userEmail: string;
  organization: string;
  connectionStatus: 'CONNECTED' | 'SYNCHRONIZING' | 'OFFLINE';
  autoArrangementActive: boolean;
  autoClusteringThreshold: number;
  lastSyncTimestamp: string;
  totalDocuments: number;
  totalFolders: number;
  arrangedRatio: number;
  dssNodeBond: string;
  apiKeyConfigured?: boolean;
  apiKeyMasked?: string;
  authTier?: string;
  mcpServer: GeminaMcpConfig;
}

export interface GeminaArrangementRule {
  id: string;
  name: string;
  matchPattern: string; // keyword, tag, or regex
  targetFolderId: string;
  targetFolderName: string;
  priority: number;
  isActive: boolean;
  appliedCount: number;
}
