export type LighthouseCategoryKey =
  | 'performance'
  | 'accessibility'
  | 'best-practices'
  | 'seo';

export type LighthouseStrategy = 'desktop' | 'mobile';

export type LighthouseCheckStatus = 'pass' | 'warn' | 'fail';

export type LighthouseImpactLevel =
  | 'critical'
  | 'serious'
  | 'moderate'
  | 'minor'
  | 'info';

export interface LighthouseExtensionMetadata {
  extensionId: string;
  name: string;
  publisher: string;
  chromeWebStoreUrl: string;
  version: string;
  category: string;
  description: string;
  sourceMode: 'LIVE_WEB_STORE' | 'CACHED_REGISTRY';
  httpStatus: number;
  ingestedAt: string;
  enforcedBy: string;
  sovereignChecksum: string;
}

export interface LighthouseCategoryScore {
  key: LighthouseCategoryKey;
  label: string;
  score: number;
  passedChecks: number;
  totalChecks: number;
}

export interface LighthouseCheckItem {
  id: string;
  category: LighthouseCategoryKey;
  title: string;
  status: LighthouseCheckStatus;
  displayValue: string;
  impact: LighthouseImpactLevel;
  description: string;
}

export interface LighthouseHttpTelemetry {
  finalUrl: string;
  statusCode: number;
  ttfbMs: number;
  totalLoadMs: number;
  payloadBytes: number;
  contentEncoding: string;
  cacheControl: string;
  contentSecurityPolicyPresent: boolean;
  hstsPresent: boolean;
  xContentTypeOptionsPresent: boolean;
  xFrameOptionsPresent: boolean;
  titleText: string;
  titleLength: number;
  metaDescriptionLength: number;
  viewportPresent: boolean;
  canonicalPresent: boolean;
  htmlLang: string;
  h1Count: number;
  imgCount: number;
  imgMissingAltCount: number;
  renderBlockingHeadScripts: number;
  jsonLdCount: number;
  openGraphCount: number;
  psiStatus: 'live_psi' | 'http_dom_engine';
}

export interface LighthouseAuditReport {
  auditId: string;
  targetUrl: string;
  strategy: LighthouseStrategy;
  overallScore: number;
  categories: Record<LighthouseCategoryKey, LighthouseCategoryScore>;
  telemetry: LighthouseHttpTelemetry;
  checks: LighthouseCheckItem[];
  auditedAt: string;
  enforcedBy: string;
  sovereignChecksum: string;
}

export interface LighthouseCollaborationAction {
  priority: 'P0' | 'P1' | 'P2';
  category: LighthouseCategoryKey;
  title: string;
  expectedScoreLift: number;
  remediation: string;
}

export interface LighthouseCollaborationRecord {
  id: string;
  auditId: string;
  targetUrl: string;
  focusCategory: LighthouseCategoryKey | 'all';
  prompt: string;
  summary: string;
  actions: LighthouseCollaborationAction[];
  codePatchSnippet: string;
  model: string;
  sovereignChecksum: string;
  createdAt: string;
}

export interface LighthousePresetTarget {
  label: string;
  url: string;
}

export interface LighthouseStateResponse {
  extension: LighthouseExtensionMetadata;
  presetTargets: LighthousePresetTarget[];
  audits: LighthouseAuditReport[];
  collaborations: LighthouseCollaborationRecord[];
}

export interface LighthouseAuditFirestoreDoc {
  auditId: string;
  targetUrl: string;
  strategy: LighthouseStrategy;
  extensionId: string;
  overallScore: number;
  performanceScore: number;
  accessibilityScore: number;
  bestPracticesScore: number;
  seoScore: number;
  statusCode: number;
  ttfbMs: number;
  payloadBytes: number;
  psiStatus: 'live_psi' | 'http_dom_engine';
  sovereignChecksum: string;
  enforcedBy: string;
  auditedAt: string;
}
