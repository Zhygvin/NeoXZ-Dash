export type WebToolCategory =
  | 'security'
  | 'research_knowledge'
  | 'dev_showcase'
  | 'media_creative'
  | 'utilities';

export interface WebToolSite {
  id: string;
  name: string;
  domain: string;
  url: string;
  mirrors?: string[];
  tagline: string;
  category: WebToolCategory;
  primaryBenefit: string;
  operationalNotes: string;
  directUsagePattern: string;
  appliedFeatureKey?: string;
  iconName: string;
}

export interface PwnedCheckRequest {
  identifier: string; // email or username
}

export interface PwnedBreachRecord {
  title: string;
  name: string;
  domain: string;
  breachDate: string;
  pwnCount: number;
  description: string;
  dataClasses: string[];
  isVerified: boolean;
  isFabricated: boolean;
  isSensitive: boolean;
  isSpamList: boolean;
}

export interface PwnedCheckResponse {
  identifier: string;
  isCompromised: boolean;
  totalBreachesFound: number;
  breaches: PwnedBreachRecord[];
  pastesFound: number;
  riskScore: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  recommendations: string[];
  checkedAt: string;
}

export interface CodeCardConfig {
  code: string;
  language: string;
  title: string;
  theme: 'cyberpunk' | 'obsidian' | 'sunset' | 'matrix' | 'minimal';
  showLineNumbers: boolean;
  padding: 'sm' | 'md' | 'lg' | 'xl';
  windowControls: boolean;
}

export interface AlternativeAppRecord {
  id: string;
  proprietaryApp: string;
  category: string;
  license: string;
  alternatives: {
    name: string;
    description: string;
    license: 'Open Source' | 'Self-Hosted' | 'Free / Freemium' | 'Decentralized';
    url: string;
    githubStars?: string;
    pros: string[];
  }[];
}

export interface WaybackCheckResponse {
  url: string;
  isArchived: boolean;
  closestSnapshotUrl?: string;
  snapshotTimestamp?: string;
  statusCode?: number;
  checkedAt: string;
}
