export type DictSgfDocumentStatus =
  | 'DRAFT_READY'
  | 'PENDING_TEMPLATE_FILL'
  | 'NEEDS_BUDGET_FIGURES'
  | 'PENDING_FOUNDER_VERIFICATION'
  | 'REQUIRES_SIGNATURE_NOTARIZATION'
  | 'COMPLETE';

export interface DictSgfLinkCheck {
  id: 'submission_form' | 'application_templates' | 'guidelines_faq' | 'startup_philippines';
  label: string;
  originalUrl: string;
  resolvedUrl: string | null;
  httpStatus: number | null;
  note: string;
  lastCheckedAt: string;
}

export interface DictSgfDocumentItem {
  id: string;
  title: string;
  requiredFor: string;
  sourceTemplateNote: string;
  status: DictSgfDocumentStatus;
  requiresExternalAction: boolean;
  externalActionNote: string;
  updatedAt: string;
}

export interface DictSgfTrancheItem {
  tranche: 1 | 2 | 3 | 4;
  pct: 10 | 20 | 30 | 40;
  label: string;
  milestoneDescription: string;
  amountPhp: number;
}

export interface DictSgfWfpLineItem {
  id: string;
  tranche: 1 | 2 | 3 | 4;
  category: string;
  description: string;
  amountPhp: number;
}

export interface DictSgfApplicantProfile {
  businessName: string;
  entityType: 'Sole Proprietorship (DTI)' | 'Corporation / OPC (SEC)';
  founderName: string;
  primaryEmail: string;
  secondaryEmail: string;
  track: 'Track B (Prototype to MVP)';
  programCircular: string;
  grantCeilingPhp: number;
  dtiRegistrationNumber: string;
  dtiStatus: 'PENDING_VERIFICATION' | 'ACTIVE_VERIFIED' | 'RENEWAL_NEEDED';
  dtiReferenceCode: string;
  dtiValidityPeriod: string;
  dtiTerritorialScope: string;
  dtiRegisteredAddress: string;
  dtiIssuedAt: string;
  dtiSignatory: string;
  dtiDstPaidPhp: number;
  dtiCertificateAssetPath: string;
  dtiCertificateSha256: string;
  dtiCertificateBytes: number;
  startupPhProfileUrl: string;
  startupPhStatus: 'PENDING_VERIFICATION' | 'VERIFIED_ACTIVE' | 'NOT_YET_REGISTERED';
  prototypeSharedUrl: string;
  prototypeDevUrl: string;
  developerProfileUrl: string;
  alternateWebUrl: string;
  submissionStatus: 'NOT_SUBMITTED' | 'READY_FOR_MANUAL_SUBMISSION' | 'SUBMITTED_EXTERNALLY';
  submissionReferenceId: string;
  submittedAt: string | null;
}

export interface DictSgfCorrespondence {
  id: string;
  direction: 'INBOUND' | 'OUTBOUND';
  from: string;
  to: string;
  subject: string;
  timestampLabel: string;
  summary: string;
}

export interface DictSgfAuditEntry {
  id: string;
  action: string;
  detail: string;
  actor: string;
  timestamp: string;
}

export interface DictSgfOfficialDownload {
  id: string;
  fileName: string;
  fileSize: string;
  modifiedLabel: string;
  requiredForTrackB: boolean;
  downloadUrl: string;
  viewUrl: string;
  note: string;
}

export interface DictSgfFilledDownload {
  id: string;
  fileName: string;
  fileSizeLabel: string;
  downloadUrl: string;
  statusLabel: 'PREFILLED_READY' | 'UNSIGNED_LEGAL_DRAFT';
  filledSummary: string;
  remainingFounderFields: string;
}

export interface DictSgfStateResponse {
  applicant: DictSgfApplicantProfile;
  links: DictSgfLinkCheck[];
  officialDownloads: DictSgfOfficialDownload[];
  filledDownloads: DictSgfFilledDownload[];
  documents: DictSgfDocumentItem[];
  wfpLineItems: DictSgfWfpLineItem[];
  wfpTotalPhp: number;
  exceedsGrantCeiling: boolean;
  tranches: DictSgfTrancheItem[];
  correspondence: DictSgfCorrespondence[];
  drafts: {
    trackBProposalDraft: string;
    startupPortfolioDraft: string;
    marketStudyOutline: string;
    swornAffidavitTemplate: string;
  };
  readinessSummary: {
    totalDocs: number;
    completedDocs: number;
    draftsReady: number;
    founderActionsRemaining: number;
    canClaimSubmitted: boolean;
  };
  automationBoundaryNotice: string;
  auditTrail: DictSgfAuditEntry[];
}
