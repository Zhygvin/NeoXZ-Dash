export type SynthIdModality = 'text' | 'image' | 'audio' | 'video' | 'code' | 'document';

export type SynthIdPlatform = 
  | 'google_workspace' 
  | 'confluence' 
  | 'jotform' 
  | 'maya_hitpay' 
  | 'quantum_qpu' 
  | 'github_repo' 
  | 'sovereign_node';

export interface SynthIdAsset {
  id: string;
  title: string;
  modality: SynthIdModality;
  platform: SynthIdPlatform;
  owner: string;
  authorIdentity: string;
  watermarkSeed: string;
  synthidHash: string;
  status: 'WATERMARKED' | 'VERIFIED' | 'SYNCHRONIZED' | 'TAMPER_ALERT';
  confidenceScore: number;
  detectedWatermark: boolean;
  tamperProof: boolean;
  crossPlatformUrl: string;
  contentSnippet?: string;
  createdAt: string;
  lastSyncAt: string;
  metadata?: {
    format?: string;
    fileSize?: string;
    sha256?: string;
    samplingTournamentLogits?: boolean;
    spectralLayerEmbedded?: boolean;
    sovereignKeyVersion?: string;
  };
}

export interface SynthIdVerificationResult {
  id: string;
  assetId?: string;
  inputAnalyzed: string;
  modality: SynthIdModality;
  detectedWatermark: boolean;
  confidenceScore: number;
  pValue: number;
  likelihoodRatio: number;
  authorMatch: boolean;
  matchedAuthor: string;
  tamperStatus: 'CLEAN' | 'ALTERED' | 'UNWATERMARKED';
  detectorModel: string;
  timestamp: string;
  sovereignSignature: string;
  spectralDetails?: {
    perturbationScore: number;
    watermarkStrength: number;
    detectedFragments: number;
    totalTokensOrPixels: number;
  };
}

export interface SynthIdSyncWatcher {
  id: string;
  platform: SynthIdPlatform;
  targetResource: string;
  triggerEvent: string;
  autoWatermarkMode: 'IMPERCEPTIBLE_LOGITS' | 'SPECTRAL_PIXEL' | 'WAVEFORM_PHASE' | 'AST_TOKENS';
  status: 'ACTIVE_WATCHING' | 'PAUSED';
  itemsProcessed: number;
  lastTriggered: string;
  creatorBond: string;
}

export interface SynthIdOverview {
  technology: 'Google DeepMind SynthID';
  engineStatus: 'ACTIVE_SYNCHRONIZED';
  sovereignOwner: 'Neil Rubio Balog (aka NE.B.RU.)';
  authorizedEntity: 'NEOXZ Engineering Inc.';
  totalAssetsSynchronized: number;
  totalVerificationsRun: number;
  overallTamperRate: number;
  averageConfidenceScore: number;
  supportedModalities: {
    modality: SynthIdModality;
    model: string;
    status: 'ACTIVE' | 'CALIBRATED';
    imperceptibleRatio: string;
  }[];
  activeWatchersCount: number;
  sovereignMeshNode: string;
  lastGlobalSyncTime: string;
}
