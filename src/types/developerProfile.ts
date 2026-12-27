export type ProfileSourceMode = 'LIVE_REDIRECT_VERIFIED' | 'CANONICAL_FALLBACK';

export type PlatformCategory =
  | 'Google & Cloud'
  | 'AI & Agents'
  | 'FinTech & Web3'
  | 'Engineering & Ops';

export type PlatformSyncStatus = 'SYNCHRONIZED' | 'PENDING_SYNC';

export interface RedirectHop {
  step: number;
  url: string;
  statusCode: number;
  location?: string;
}

export interface FounderDeveloperProfile {
  profileId: string;
  handle: string;
  displayName: string;
  programRole: string;
  enforcedBy: string;
  vanityUrl: string;
  redirectHopUrl: string;
  canonicalUrl: string;
  pageTitle: string;
  ogTitle?: string;
  ogDescription?: string;
  sourceMode: ProfileSourceMode;
  httpStatus: number;
  redirectChain: RedirectHop[];
  bio: string;
  organization: string;
  projectId: string;
  specialties: string[];
  badges: string[];
  syncedPlatformsCount: number;
  sovereignChecksum: string;
  ingestedAt: string;
  lastSyncedAt: string;
}

export interface PlatformIntegrationNode {
  platformId: string;
  name: string;
  category: PlatformCategory;
  tabId: string;
  bindingTarget: string;
  boundHandle: string;
  syncStatus: PlatformSyncStatus;
  capabilities: string[];
  attestationHash: string;
  lastSyncedAt: string;
}

export type CollabFocusArea =
  | 'cross_platform_identity'
  | 'developer_ecosystem'
  | 'cloud_distribution'
  | 'monetization_gtm';

export interface CreatorCollaborationRecord {
  collabId: string;
  focusArea: CollabFocusArea;
  prompt: string;
  summary: string;
  platformRolloutSteps: string[];
  recommendedSpecialties: string[];
  integrationSynergies: string[];
  nextMilestone: string;
  model: string;
  sovereignChecksum: string;
  enforcedBy: string;
  createdAt: string;
}

export interface BuilderPassportRecord {
  passId: string;
  title: string;
  program: string;
  year: number;
  holderDisplayName: string;
  boundPrincipalEmail: string;
  boundVanityUrl: string;
  wrappedUrl: string;
  assetUrl: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  sha256Digest: string;
  signatureVerified: boolean;
  status: 'VERIFIED_INGESTED' | 'ASSET_MISSING';
  ingestedAt: string;
  lastVerifiedAt: string;
}

export interface DeveloperProfileStateResponse {
  profile: FounderDeveloperProfile;
  platforms: PlatformIntegrationNode[];
  collaborations: CreatorCollaborationRecord[];
  builderPassport?: BuilderPassportRecord;
  summary: {
    totalPlatforms: number;
    synchronizedPlatforms: number;
    categoriesCovered: number;
    handleBound: string;
    canonicalEndpoint: string;
  };
}
