export type OasCollabFocus =
  | 'oas_321_migration'
  | 'security_schemes_zero_trust'
  | 'sdk_codegen_mcp'
  | 'spec_validation';

export interface OasEditorEntry {
  name: string;
  githubHandle: string;
  role: 'Active' | 'Emeritus';
}

export interface OasChangedFile {
  filename: string;
  status: 'added' | 'modified' | 'removed';
  additions: number;
  deletions: number;
  blobUrl: string;
}

export interface OasCommitMetadata {
  repository: string;
  commitSha: string;
  commitUrl: string;
  prNumber: number;
  versionTag: string;
  message: string;
  authorName: string;
  authorHandle: string;
  committedAt: string;
  pgpVerified: boolean;
  pgpReason: string;
  sourceMode: 'LIVE_GITHUB_VERIFIED' | 'CANONICAL_COMMIT_SNAPSHOT';
  stats: {
    total: number;
    additions: number;
    deletions: number;
  };
  files: OasChangedFile[];
  editors: OasEditorEntry[];
  objectSections: string[];
  sovereignChecksum: string;
  lastProbedAt: string;
}

export interface OasValidationFinding {
  severity: 'PASS' | 'WARN' | 'ERROR';
  ruleId: string;
  message: string;
  jsonPath: string;
}

export interface OasValidationReport {
  valid: boolean;
  detectedVersion: string;
  pathsCount: number;
  operationsCount: number;
  componentsCount: number;
  securitySchemesCount: number;
  findings: OasValidationFinding[];
  validatedAt: string;
}

export interface OasCollaborationRecord {
  collabId: string;
  focusArea: OasCollabFocus;
  prompt: string;
  summary: string;
  specRecommendations: string[];
  securityHardeningChecks: string[];
  recommendedNextAction: string;
  model: string;
  sovereignChecksum: string;
  enforcedBy: string;
  createdAt: string;
}

export interface OasStateResponse {
  enforcedBy: string;
  commit: OasCommitMetadata;
  neoxzOpenApiDocument: Record<string, any>;
  lastValidation: OasValidationReport;
  collaborations: OasCollaborationRecord[];
}
