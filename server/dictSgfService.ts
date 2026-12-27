import type {
  DictSgfApplicantProfile,
  DictSgfAuditEntry,
  DictSgfCorrespondence,
  DictSgfDocumentItem,
  DictSgfDocumentStatus,
  DictSgfFilledDownload,
  DictSgfLinkCheck,
  DictSgfOfficialDownload,
  DictSgfStateResponse,
  DictSgfTrancheItem,
  DictSgfWfpLineItem,
} from '../src/types/dictSgf';

const PRINCIPAL_EMAIL = 'neilbalog07@gmail.com';
const TRACK_B_CEILING_PHP = 1_000_000;

const TRANCHE_DEFINITIONS: Array<{ tranche: 1 | 2 | 3 | 4; pct: 10 | 20 | 30 | 40; label: string; milestoneDescription: string }> = [
  {
    tranche: 1,
    pct: 40,
    label: 'Milestone 1 (40%) — Administrative Compliance',
    milestoneDescription: 'Executed SGA, dedicated business account, DTI BNN 7641964 registration, Startup PH verification, and prototype proof.',
  },
  {
    tranche: 2,
    pct: 20,
    label: 'Milestone 2 (20%) — MVP Development Plan & Technical Validation',
    milestoneDescription: 'Finalized MVP development plan, target user/pilot profiles, go-to-market assumptions, and validated prototype feasibility.',
  },
  {
    tranche: 3,
    pct: 20,
    label: 'Milestone 3 (20%) — MVP Building & Initial User/Pilot Engagement',
    milestoneDescription: 'Core MVP technical build completed to testable state, structured pilot testing records, feedback logs, and early onboarding.',
  },
  {
    tranche: 4,
    pct: 20,
    label: 'Milestone 4 (20%) — MVP Demonstration & Fundability Assessment',
    milestoneDescription: 'Live MVP demonstration, documented pilot outcomes, finalized go-to-market plan, fund utilization report, and next-stage roadmap.',
  },
];

const initialTs = new Date().toISOString();

const applicantState: DictSgfApplicantProfile = {
  businessName: 'NEOXZ Research and Experimental Development in Engineering and Technology',
  entityType: 'Sole Proprietorship (DTI)',
  founderName: 'Neil Rubio Balog',
  primaryEmail: 'neilbalog07@gmail.com',
  secondaryEmail: 'press.neoxz@gmail.com',
  track: 'Track B (Prototype to MVP)',
  programCircular: 'DICT SGF Guidelines (Department Circular No. RMDC-001 s. 2026)',
  grantCeilingPhp: TRACK_B_CEILING_PHP,
  dtiRegistrationNumber: '7641964',
  dtiStatus: 'ACTIVE_VERIFIED',
  dtiReferenceCode: 'CLHE480219304194',
  dtiValidityPeriod: 'December 19, 2025 - December 19, 2030',
  dtiTerritorialScope: 'BARANGAY - REGION VII (CENTRAL VISAYAS) NEGROS ORIENTAL, CITY OF DUMAGUETE (CAPITAL) - POBLACION NO. 6',
  dtiRegisteredAddress: '71 SAN JUAN STREET POBLACION NO. 6 CITY OF DUMAGUETE NEGROS ORIENTAL NEGROS ISLAND REGION (NIR) 6200',
  dtiIssuedAt: 'June 17, 2026, 12:47:24 PM',
  dtiSignatory: 'JEREMIAH C. REYES, Chief of Staff, Supervising Head, Business Name Registration Division',
  dtiDstPaidPhp: 30,
  dtiCertificateAssetPath: '/assets/aistudio/BNRS-Certificate-ReqCert_CLHE480219304194_756799b1-0436-4c95-8074-43b14538f3f4__1__8a743865.pdf',
  dtiCertificateSha256: '8a74386572ec108f1e4374eeff29da9ea8a1a5d0ada7014da560b60b811519b3',
  dtiCertificateBytes: 802445,
  startupPhProfileUrl: '',
  startupPhStatus: 'PENDING_VERIFICATION',
  prototypeSharedUrl: 'https://ais-pre-hhszw7y564yezqh3b4n3i7-81663091965.asia-southeast1.run.app',
  prototypeDevUrl: 'https://ais-dev-hhszw7y564yezqh3b4n3i7-81663091965.asia-southeast1.run.app',
  developerProfileUrl: 'https://g.dev/NEOXZ',
  alternateWebUrl: 'https://neoxz-engineering-inc.pages.dev/',
  submissionStatus: 'NOT_SUBMITTED',
  submissionReferenceId: '',
  submittedAt: null,
};

const linkChecks: DictSgfLinkCheck[] = [
  {
    id: 'submission_form',
    label: 'Mandatory SGF Submission Form',
    originalUrl: 'https://tinyurl.com/SGF-Submission-Form',
    resolvedUrl: 'https://forms.gle/936Eg8mrdTHAgXd59',
    httpStatus: 301,
    note: 'Redirects to official Google Form submission channel (mandatory online route).',
    lastCheckedAt: initialTs,
  },
  {
    id: 'application_templates',
    label: 'Official Application Templates Folder',
    originalUrl: 'https://tinyurl.com/SGF-ApplicationForm',
    resolvedUrl: 'https://drive.google.com/drive/folders/1u5UZnfAainbME5dasQNr5pKryPGK2Mir?usp=sharing',
    httpStatus: 301,
    note: 'Redirects to official Google Drive folder (Application Form, Track B Proposal, WFP, Portfolio, Sworn Affidavit).',
    lastCheckedAt: initialTs,
  },
  {
    id: 'guidelines_faq',
    label: 'Revised SGF Guidelines & FAQ',
    originalUrl: 'https://dict.gov.ph/startup-grant-fund',
    resolvedUrl: null,
    httpStatus: 403,
    note: 'Direct server probe returned HTTP 403 (bot protection). Open directly in your browser.',
    lastCheckedAt: initialTs,
  },
  {
    id: 'startup_philippines',
    label: 'Startup Philippines Portal',
    originalUrl: 'https://startup.gov.ph',
    resolvedUrl: 'https://startup.gov.ph',
    httpStatus: null,
    note: 'Required for Track B sole-proprietorship profile registration and verification.',
    lastCheckedAt: initialTs,
  },
];

const officialDownloads: DictSgfOfficialDownload[] = [
  {
    id: '1VADrWwskfQv-PXxMJymnyRMGvVqdQ6f3',
    fileName: '1. SGF Application Form.docx',
    fileSize: '953 KB',
    modifiedLabel: 'Dec 21, 2026',
    requiredForTrackB: true,
    downloadUrl: 'https://drive.google.com/uc?export=download&id=1VADrWwskfQv-PXxMJymnyRMGvVqdQ6f3',
    viewUrl: 'https://drive.google.com/file/d/1VADrWwskfQv-PXxMJymnyRMGvVqdQ6f3/view?usp=sharing',
    note: 'Mandatory for Track B (HTTP 303 direct download verified).',
  },
  {
    id: '1Iurd0PexOx29Mm8m69Wlw-E7f_1Ac8QS',
    fileName: '2. Startup Portfolio.docx',
    fileSize: '946 KB',
    modifiedLabel: 'Dec 21, 2026',
    requiredForTrackB: true,
    downloadUrl: 'https://drive.google.com/uc?export=download&id=1Iurd0PexOx29Mm8m69Wlw-E7f_1Ac8QS',
    viewUrl: 'https://drive.google.com/file/d/1Iurd0PexOx29Mm8m69Wlw-E7f_1Ac8QS/view?usp=sharing',
    note: 'Mandatory for Track B (HTTP 303 direct download verified).',
  },
  {
    id: '17xYBZnDl8sNW9rIZIzJ-XYLV3gXV2tvF',
    fileName: '3. Sworn Affidavit of Undertaking.docx',
    fileSize: '965 KB',
    modifiedLabel: 'Dec 21, 2026',
    requiredForTrackB: true,
    downloadUrl: 'https://drive.google.com/uc?export=download&id=17xYBZnDl8sNW9rIZIzJ-XYLV3gXV2tvF',
    viewUrl: 'https://drive.google.com/file/d/17xYBZnDl8sNW9rIZIzJ-XYLV3gXV2tvF/view?usp=sharing',
    note: 'Mandatory legal doc — print, sign personally, and have notarized (HTTP 303 verified).',
  },
  {
    id: '155Znh7rXYmRl5xPTBmHzdeuozrLITles',
    fileName: '4.2. SGF Proposal Tracks B and C.docx',
    fileSize: '956 KB',
    modifiedLabel: 'Dec 14, 2026',
    requiredForTrackB: true,
    downloadUrl: 'https://drive.google.com/uc?export=download&id=155Znh7rXYmRl5xPTBmHzdeuozrLITles',
    viewUrl: 'https://drive.google.com/file/d/155Znh7rXYmRl5xPTBmHzdeuozrLITles/view?usp=sharing',
    note: 'Use THIS proposal template for Track B (includes Work & Financial Plan section). HTTP 303 verified.',
  },
  {
    id: '1e-91oTH9-B2EUyZU5a_mGsXqnnf80Cq1',
    fileName: 'SGF_Frequently Asked Questions.pdf',
    fileSize: '199 KB',
    modifiedLabel: 'Nov 27, 2026',
    requiredForTrackB: true,
    downloadUrl: 'https://drive.google.com/uc?export=download&id=1e-91oTH9-B2EUyZU5a_mGsXqnnf80Cq1',
    viewUrl: 'https://drive.google.com/file/d/1e-91oTH9-B2EUyZU5a_mGsXqnnf80Cq1/view?usp=sharing',
    note: 'Official FAQ PDF from DICT SGF Secretariat (HTTP 303 verified).',
  },
  {
    id: '1c0rf0M7r7U-R6VNyAukJzzkh5Fh9LMgP',
    fileName: '4.1. SGF Proposal Track A.docx',
    fileSize: '955 KB',
    modifiedLabel: 'Dec 14, 2026',
    requiredForTrackB: false,
    downloadUrl: 'https://drive.google.com/uc?export=download&id=1c0rf0M7r7U-R6VNyAukJzzkh5Fh9LMgP',
    viewUrl: 'https://drive.google.com/file/d/1c0rf0M7r7U-R6VNyAukJzzkh5Fh9LMgP/view?usp=sharing',
    note: 'Track A only (skip for Track B — use 4.2 instead).',
  },
];

const documentsState: DictSgfDocumentItem[] = [
  {
    id: 'doc-application-form',
    title: 'Official SGF Application Form',
    requiredFor: 'Track B Mandatory',
    sourceTemplateNote: 'Sign-ready draft generated (NEOXZ_1_SGF_Application_Form_FILLED.docx) with Track B, DTI BNN 7641964, Sex: Male, Age: 50 (DOB: Nov 04, 1976), PHP 1,000,000.00, 6 months, and Dec 22, 2026 date.',
    status: 'DRAFT_READY',
    requiresExternalAction: true,
    externalActionNote: 'Tick Data Privacy consent, fill mobile number & social category, confirm Startup PH URL/ID & IP status, and sign.',
    updatedAt: initialTs,
  },
  {
    id: 'doc-track-b-proposal',
    title: 'Track B Grant Proposal (Prototype to MVP)',
    requiredFor: 'Track B Mandatory',
    sourceTemplateNote: 'Sign-ready draft generated (NEOXZ_4_2_SGF_Proposal_Track_B_FILLED.docx) with PHP 1,000,000.00 proposed budget, 6-month Gantt, cited market baselines, and Dec 22, 2026 date.',
    status: 'DRAFT_READY',
    requiresExternalAction: true,
    externalActionNote: 'Review proposed budget/narrative, optionally attach public Drive evidence folder link & pilot LOIs, then sign.',
    updatedAt: initialTs,
  },
  {
    id: 'doc-wfp',
    title: 'Work and Financial Plan (WFP — 40/20/20/20 Official Template)',
    requiredFor: 'Track B Mandatory',
    sourceTemplateNote: 'Embedded in 4.2. SGF Proposal Tracks B and C.docx — populated with proposed PHP 1,000,000.00 draft across 40% / 20% / 20% / 20% for Founder review.',
    status: 'DRAFT_READY',
    requiresExternalAction: true,
    externalActionNote: 'Review/adjust the proposed draft Line-Item Budget figures below to match actual quotes before signing.',
    updatedAt: initialTs,
  },
  {
    id: 'doc-startup-portfolio',
    title: 'Startup Portfolio & Prototype Evidence',
    requiredFor: 'Track B Mandatory',
    sourceTemplateNote: 'Pre-drafted with live AI Studio & Cloud Run prototype links and g.dev/NEOXZ.',
    status: 'DRAFT_READY',
    requiresExternalAction: false,
    externalActionNote: 'Attach screenshots/demo capture of the running prototype before exporting final PDF.',
    updatedAt: initialTs,
  },
  {
    id: 'doc-market-study',
    title: 'Market Study / Validation Summary',
    requiredFor: 'Track B Supporting',
    sourceTemplateNote: 'Structured outline ready in Drafts panel below.',
    status: 'DRAFT_READY',
    requiresExternalAction: true,
    externalActionNote: 'Populate with actual target-user discovery findings and pilot commitments.',
    updatedAt: initialTs,
  },
  {
    id: 'doc-sworn-affidavit',
    title: 'Sworn Affidavit (Notarized)',
    requiredFor: 'Track B Mandatory Legal',
    sourceTemplateNote: 'Standalone 2-page Track B-only print-ready DOCX (NEOXZ_3_Sworn_Affidavit_TRACK_B_ONLY_2PAGES_PRINT_READY.docx) generated with zero blank Track A pages, formatted signature block, Neil Rubio Balog + PhilSys ID (ending 9180, issued 17 Sept 2021 / PSA) in Acknowledgement, and 2-page count.',
    status: 'REQUIRES_SIGNATURE_NOTARIZATION',
    requiresExternalAction: true,
    externalActionNote: 'Print the 2-page Track B affidavit, appear personally before a commissioned Notary Public in Dumaguete City with the physical PhilSys card (plus a backup valid photo ID / ePhilID due to photo-area wear), sign in wet ink, have Doc/Page/Book/Series sealed, then scan to PDF.',
    updatedAt: initialTs,
  },
  {
    id: 'doc-dti-certificate',
    title: 'DTI Certificate of Business Name Registration',
    requiredFor: 'Track B Sole Proprietorship',
    sourceTemplateNote: 'Verified PDF ingested: BNN/Cert No. 7641964 · Ref CLHE480219304194 · Valid Dec 19, 2025 – Dec 19, 2030 (Issued June 17, 2026).',
    status: 'COMPLETE',
    requiresExternalAction: false,
    externalActionNote: 'Active and verified (Barangay scope: Poblacion No. 6, Dumaguete City). Optional advisory: confirm with DICT if Barangay scope suffices for Track B or if upgrading scope is recommended.',
    updatedAt: initialTs,
  },
  {
    id: 'doc-startup-ph',
    title: 'Startup Philippines Verified Profile Proof',
    requiredFor: 'Track B Sole Proprietorship',
    sourceTemplateNote: 'Portal: https://startup.gov.ph',
    status: 'PENDING_FOUNDER_VERIFICATION',
    requiresExternalAction: true,
    externalActionNote: 'Confirm verified active startup profile screenshot/URL on Startup Philippines Website.',
    updatedAt: initialTs,
  },
];

// Proposed Track B draft budget (PHP 1,000,000.00 across official 40/20/20/20 tranches) synced with NEOXZ_4_2_SGF_Proposal_Track_B_FILLED.docx.
// Clearly labeled as proposed draft for Founder review/adjustment before signing.
const wfpLineItems: DictSgfWfpLineItem[] = [
  // Milestone 1 (40% = PHP 400,000.00) — Administrative Compliance
  { id: 'WFP-M1-01', tranche: 1, category: 'Personnel / Technical Honoraria', description: '[Proposed Draft] Lead architecture, compliance baseline audit, and MVP spec preparation', amountPhp: 180000 },
  { id: 'WFP-M1-02', tranche: 1, category: 'Customer Discovery and Travel', description: '[Proposed Draft] Initial stakeholder coordination and administrative compliance filings', amountPhp: 20000 },
  { id: 'WFP-M1-03', tranche: 1, category: 'Prototype Supplies and Materials', description: '[Proposed Draft] Development workstations, test devices, and security hardware keys', amountPhp: 80000 },
  { id: 'WFP-M1-04', tranche: 1, category: 'Cloud and Software Subscription (if ICT related)', description: '[Proposed Draft] Cloud Run, Firebase, Cloudflare Edge, domain, and CI/CD baseline setup', amountPhp: 60000 },
  { id: 'WFP-M1-05', tranche: 1, category: 'Business Registration and Legal Fees', description: '[Proposed Draft] Dedicated account setup, notarization, and statutory compliance fees', amountPhp: 45000 },
  { id: 'WFP-M1-06', tranche: 1, category: 'Miscellaneous / Operations', description: '[Proposed Draft] Connectivity, documentation printing, and M1 administrative overhead', amountPhp: 15000 },

  // Milestone 2 (20% = PHP 200,000.00) — MVP Development Plan & Technical Validation
  { id: 'WFP-M2-01', tranche: 2, category: 'Personnel / Technical Honoraria', description: '[Proposed Draft] Multi-tenant auth design, DB schema hardening, and sprint engineering', amountPhp: 100000 },
  { id: 'WFP-M2-02', tranche: 2, category: 'Customer Discovery and Travel', description: '[Proposed Draft] Target SME/MSP interviews, pilot profiling, and validation workshops', amountPhp: 30000 },
  { id: 'WFP-M2-03', tranche: 2, category: 'Prototype Supplies and Materials', description: '[Proposed Draft] QA testing peripherals and network benchmarking accessories', amountPhp: 20000 },
  { id: 'WFP-M2-04', tranche: 2, category: 'Cloud and Software Subscription (if ICT related)', description: '[Proposed Draft] Staging cloud hosting, observability tooling, and security scanning', amountPhp: 35000 },
  { id: 'WFP-M2-05', tranche: 2, category: 'Miscellaneous / Operations', description: '[Proposed Draft] Validation workshop materials and M2 operational expenses', amountPhp: 15000 },

  // Milestone 3 (20% = PHP 200,000.00) — MVP Building & Initial User/Pilot Engagement
  { id: 'WFP-M3-01', tranche: 3, category: 'Personnel / Technical Honoraria', description: '[Proposed Draft] Core MVP build, automated QA suites, and pilot onboarding support', amountPhp: 100000 },
  { id: 'WFP-M3-02', tranche: 3, category: 'Customer Discovery and Travel', description: '[Proposed Draft] Structured pilot user onboarding sessions and field feedback collection', amountPhp: 30000 },
  { id: 'WFP-M3-03', tranche: 3, category: 'Prototype Supplies and Materials', description: '[Proposed Draft] Pilot deployment kits and endpoint verification consumables', amountPhp: 20000 },
  { id: 'WFP-M3-04', tranche: 3, category: 'Cloud and Software Subscription (if ICT related)', description: '[Proposed Draft] Production pilot compute, Firestore scaling, and payment-rail sandboxes', amountPhp: 35000 },
  { id: 'WFP-M3-05', tranche: 3, category: 'Miscellaneous / Operations', description: '[Proposed Draft] Pilot support communications and M3 operational expenses', amountPhp: 15000 },

  // Milestone 4 (20% = PHP 200,000.00) — MVP Demonstration & Fundability Assessment
  { id: 'WFP-M4-01', tranche: 4, category: 'Personnel / Technical Honoraria', description: '[Proposed Draft] Live demo stabilization, pilot outcome reporting, and GTM handover', amountPhp: 90000 },
  { id: 'WFP-M4-02', tranche: 4, category: 'Customer Discovery and Travel', description: '[Proposed Draft] Demo day presentation, stakeholder briefings, and regional outreach', amountPhp: 30000 },
  { id: 'WFP-M4-03', tranche: 4, category: 'Prototype Supplies and Materials', description: '[Proposed Draft] Printed demonstration collateral and final documentation binders', amountPhp: 10000 },
  { id: 'WFP-M4-04', tranche: 4, category: 'Cloud and Software Subscription (if ICT related)', description: '[Proposed Draft] Post-pilot hosting continuity, monitoring, and archival backups', amountPhp: 35000 },
  { id: 'WFP-M4-05', tranche: 4, category: 'Business Registration and Legal Fees', description: '[Proposed Draft] Final liquidation certification, audit attestation, and IP/legal filings', amountPhp: 15000 },
  { id: 'WFP-M4-06', tranche: 4, category: 'Miscellaneous / Operations', description: '[Proposed Draft] Final Fund Utilization Report compilation and closeout logistics', amountPhp: 20000 },
];

const correspondenceLog: DictSgfCorrespondence[] = [
  {
    id: 'COR-001',
    direction: 'OUTBOUND',
    from: 'neilbalog07@gmail.com',
    to: 'startupgrant@dict.gov.ph',
    subject: 'DICT SGF 2026 Track B Inquiry — NEOXZ',
    timestampLabel: 'Sat, Dec 19, 2026 · 9:21 PM',
    summary:
      'Inquired on mandatory submission route, official Track B templates, Startup Philippines verification requirements for sole proprietorship, and current application window.',
  },
  {
    id: 'COR-002',
    direction: 'INBOUND',
    from: 'startupgrant@dict.gov.ph',
    to: 'neilbalog07@gmail.com',
    subject: 'Re: DICT SGF 2026 Track B Inquiry — NEOXZ',
    timestampLabel: 'Mon, Dec 21, 2026 · 10:55 AM',
    summary:
      'Confirmed online submission is mandatory (tinyurl.com/SGF-Submission-Form), shared official templates folder (tinyurl.com/SGF-ApplicationForm), confirmed Startup Philippines verified profile requirement for Track B sole proprietors, and noted rolling Call for Applications with periodic assessment windows.',
  },
  {
    id: 'COR-003',
    direction: 'OUTBOUND',
    from: 'neilbalog07@gmail.com',
    to: 'startupgrant@dict.gov.ph',
    subject: 'Acknowledgment — DICT SGF 2026 Track B',
    timestampLabel: 'Mon, Dec 21, 2026',
    summary:
      'Acknowledged online-only submission route, template links, DTI/Startup Philippines verification requirements, and rolling assessment windows.',
  },
];

const auditTrail: DictSgfAuditEntry[] = [
  {
    id: 'AUD-SGF-PHILSYS-FILL',
    action: 'FOUNDER_DEMOGRAPHICS_AND_ID_FILLED',
    detail:
      'Filled verified founder details from PhilSys National ID upload: Sex (Male), DOB (November 04, 1976), Age (50), Civil Status (Married, portfolio only), and PhilSys PCN (ending 9180, issued 17 Sept 2021 / PSA, PH — full PCN placed strictly inside the DOCX Affidavit Acknowledgement, masked here for RA 10173 privacy). Blood type omitted. Social category, mobile number, privacy consent box, Startup PH URL/ID, IP status, signature, and notary seal remain strictly unfabricated.',
    actor: PRINCIPAL_EMAIL,
    timestamp: initialTs,
  },
  {
    id: 'AUD-SGF-AFFIDAVIT-2P',
    action: 'TRACK_B_AFFIDAVIT_PRINT_READY',
    detail:
      'Built standalone 2-page Track B-only Sworn Affidavit DOCX (removed unused Track A pages, fixed signature block line breaks & overflow, pre-filled Neil Rubio Balog in Acknowledgement row 1, filled 2-page count, preserved official DICT header/footer & legal clauses, kept ID No./Date Issued/Notary Seal blank per 2004 Rules on Notarial Practice). Recorded verified DICT Legal Service, IIDB, and DICT NIR (Dumaguete) contacts.',
    actor: PRINCIPAL_EMAIL,
    timestamp: initialTs,
  },
  {
    id: 'AUD-SGF-SIGNREADY',
    action: 'SIGN_READY_DRAFTS_REGENERATED',
    detail:
      'Regenerated all 4 official DICT SGF Track B DOCX drafts with PHP 1,000,000.00 proposed 40/20/20/20 Line-Item Budget, 6-month Gantt timeline, cited PSA/DTI/Grand View Research market baselines, and December 22, 2026 dates. Strictly withheld personal/legal items (privacy consent tick, mobile/age/sex/social category, Startup PH URL/ID, IP filing status, government ID, signature, notarization).',
    actor: PRINCIPAL_EMAIL,
    timestamp: initialTs,
  },
  {
    id: 'AUD-SGF-DTI-INGEST',
    action: 'DTI_CERTIFICATE_INGESTED',
    detail:
      'Ingested official DTI BNRS Certification PDF (BNN 7641964, Ref CLHE480219304194, Valid Dec 19, 2025 – Dec 19, 2030, Barangay scope Dumaguete City, DST Php 30.00 paid, 802,445 bytes, SHA-256 8a743865...b811519b3).',
    actor: PRINCIPAL_EMAIL,
    timestamp: initialTs,
  },
  {
    id: `AUD-SGF-INIT`,
    action: 'PACKAGE_INITIALIZED',
    detail:
      'Initialized DICT SGF 2026 Track B workspace strictly from verified email correspondence and live prototype URLs. Resolved both tinyurl.com links via HTTP 301. Zero fabricated DTI IDs, budgets, affidavits, or fake submission claims.',
    actor: PRINCIPAL_EMAIL,
    timestamp: initialTs,
  },
];

function addAudit(action: string, detail: string): void {
  auditTrail.unshift({
    id: `AUD-SGF-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 100)}`,
    action,
    detail,
    actor: PRINCIPAL_EMAIL,
    timestamp: new Date().toISOString(),
  });
  if (auditTrail.length > 40) auditTrail.pop();
}

function buildDraftTexts() {
  const dtiLine = applicantState.dtiRegistrationNumber
    ? `DTI BNN/Cert No.: ${applicantState.dtiRegistrationNumber} | Ref: ${applicantState.dtiReferenceCode} | Valid: ${applicantState.dtiValidityPeriod} | Scope: ${applicantState.dtiTerritorialScope} (${applicantState.dtiStatus})`
    : '[INSERT VERIFIED CURRENT DTI BUSINESS NAME NUMBER & VALIDITY DATE]';

  const spLine = applicantState.startupPhProfileUrl
    ? `Startup Philippines Profile: ${applicantState.startupPhProfileUrl} (${applicantState.startupPhStatus})`
    : '[INSERT VERIFIED STARTUP.GOV.PH PROFILE URL & SCREENSHOT REFERENCE]';

  const wfpTotal = wfpLineItems.reduce((acc, i) => acc + i.amountPhp, 0);

  const trackBProposalDraft = [
    'DICT STARTUP GRANT FUND (SGF) 2026 — TRACK B (PROTOTYPE TO MVP) GRANT PROPOSAL DRAFT',
    'Status: DRAFT FOR FOUNDER REVIEW — PASTE INTO OFFICIAL TEMPLATE FROM tinyurl.com/SGF-ApplicationForm',
    '',
    '1. APPLICANT & ENTITY INFORMATION',
    `Registered Business Name: ${applicantState.businessName}`,
    `Entity Type: ${applicantState.entityType}`,
    `Owner / Founder: ${applicantState.founderName}`,
    `Contact Emails: ${applicantState.primaryEmail} / ${applicantState.secondaryEmail}`,
    `Registered Business Address: ${applicantState.dtiRegisteredAddress}`,
    dtiLine,
    spLine,
    '',
    '2. EXECUTIVE SUMMARY',
    'NEOXZ is a founder-led Philippine technology venture developing an AI-enabled software platform uniting unified cloud operations, security-first identity governance, and low-overhead telemetry workflows. A functional prototype is already running on Google AI Studio with a recorded Cloud Run deployment. Track B grant support is requested to convert the validated prototype into a market-ready Minimum Viable Product (MVP), execute structured pilot testing, and complete commercial readiness.',
    '',
    '3. CURRENT PROTOTYPE STATUS (VERIFIABLE LINKS)',
    `- Running AI Studio / Cloud Run Shared Build: ${applicantState.prototypeSharedUrl}`,
    `- Alternate Edge Portal (Cloudflare Pages): ${applicantState.alternateWebUrl}`,
    `- Google Developer Profile: ${applicantState.developerProfileUrl}`,
    '',
    '4. OBJECTIVES & MILESTONE PLAN (OFFICIAL TRACK B 40% / 20% / 20% / 20% TRANCHES)',
    '- Milestone 1 (40%): Administrative compliance, SGA, dedicated account, DTI/Startup PH & prototype proof.',
    '- Milestone 2 (20%): MVP development plan, pilot profiles, and technical validation.',
    '- Milestone 3 (20%): Core MVP build, structured pilot testing, and user feedback logs.',
    '- Milestone 4 (20%): Live MVP demonstration, fund utilization report, and next-stage roadmap.',
    '',
    '5. TOTAL REQUESTED GRANT (PHP) & DURATION',
    wfpTotal > 0
      ? `Proposed Draft Total: PHP ${wfpTotal.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} across 6 months (Ceiling: PHP 1,000,000.00 — review/adjust line items before signing)`
      : '[TO BE COMPLETED FROM YOUR ITEMIZED WORK AND FINANCIAL PLAN — CEILING: PHP 1,000,000.00]',
    '',
    '6. EXPECTED IMPACT & PHILIPPINE DIGITAL ALIGNMENT',
    'Supports secure, low-overhead AI platform engineering led from the Philippines, aligned with resilient multi-cloud design and transparent measurement practices.',
  ].join('\n');

  const startupPortfolioDraft = [
    'NEOXZ — STARTUP PORTFOLIO DRAFT (TRACK B PROTOTYPE EVIDENCE)',
    `Entity: ${applicantState.businessName}`,
    `Founder: ${applicantState.founderName}`,
    `Email: ${applicantState.primaryEmail} | ${applicantState.secondaryEmail}`,
    '',
    'LIVE PROTOTYPE ARTIFACTS:',
    `• Shared App URL: ${applicantState.prototypeSharedUrl}`,
    `• Alternate Web Edge: ${applicantState.alternateWebUrl}`,
    `• Google Developer Program Profile: ${applicantState.developerProfileUrl}`,
    '',
    'CORE CAPABILITIES DEMONSTRATED IN PROTOTYPE:',
    '• Single-principal zero-trust administrative authentication & role-scoped Firestore rules',
    '• Modular integration hub (Google Cloud, Firebase, Cloudflare Edge, OpenAPI specs, Gemini AI workflows)',
    '• Real-time WebSocket notification hub with offline cache fallback and audit logging',
    '• Deterministic verification & anti-degradation guardrails (no invented baselines or metrics)',
    '',
    'FOUNDER ATTACHMENTS TO ADD BEFORE SUBMISSION:',
    '• [Attach current timestamped UI screenshots of the running prototype]',
    '• [Attach short 2-3 minute walkthrough video link]',
    `• [READY] DTI BNRS Certification PDF (BNN ${applicantState.dtiRegistrationNumber}, Ref ${applicantState.dtiReferenceCode})`,
    '• [PENDING] Startup Philippines verification screenshot',
  ].join('\n');

  const marketStudyOutline = [
    'MARKET STUDY & VALIDATION OUTLINE (TRACK B)',
    'Complete each bracketed item with verified user discovery data prior to submission:',
    '1. Target Customer Segment: [e.g., Philippine SMEs / engineering teams / institutions]',
    '2. Problem Statement & Evidence: [Cite interviews, workflow pain points, or pilot feedback]',
    '3. Solution Value Proposition: [Prototype-to-MVP outcomes & measurable time/cost savings]',
    '4. Competitive Landscape: [List 3-5 local/global alternatives and honest differentiation]',
    '5. Pilot Testing Plan: [Number of pilot users, duration, success criteria, feedback capture]',
    '6. Go-To-Market & Sustainability: [Pricing model, onboarding path, post-grant runway plan]',
  ].join('\n');

  const swornAffidavitTemplate = [
    'UNSIGNED PRINT-READY DRAFT — REQUIRES PERSONAL APPEARANCE, WET-INK SIGNATURE & NOTARIZATION',
    'Print-Ready 2-Page File: /assets/dict-sgf-filled/NEOXZ_3_Sworn_Affidavit_TRACK_B_ONLY_2PAGES_PRINT_READY.docx',
    '',
    'LEGAL & DICT ROUTING DIRECTORY (VERIFIED PUBLIC CONTACTS)',
    '• DICT Legal Service (Headquarters): C.P. Garcia Ave., Diliman, Quezon City 1101 (alt. footer: 807 EDSA, Diliman, QC 1103)',
    '  Director: Ma. Christina V. Abalos-Naig | christina.abalos@dict.gov.ph | Trunkline: +63 (2) 8-920-0101 loc. 1501',
    '• DICT ICT Industry Development Bureau (IIDB — SGF Owner): Director Emmy Lou V. Delfin | emmy.delfin@dict.gov.ph',
    '  Official SGF Secretariat Inbox: startupgrant@dict.gov.ph',
    '• DICT Negros Island Region (NIR) / Provincial Office (Dumaguete City):',
    '  Corner Sta. Catalina St. & E. Surban St., Dumaguete City, Negros Oriental 6200 | nir.dict@dict.gov.ph',
    '  OIC-Regional Director: Engr. Ramil Jeff N. Taboso',
    '',
    'NOTARIZATION REQUIREMENT (2004 RULES ON NOTARIAL PRACTICE — A.M. NO. 02-8-13-SC)',
    '• DICT Legal Service & DICT NIR handle program/agency legal compliance — they do NOT notarize external applicants’ affidavits.',
    '• Public Attorney’s Office (PAO) cannot notarize commercial/business grant affidavits for non-indigent businesses.',
    '• Bring the printed 2-page Track B affidavit + 1 valid government-issued photo/signature ID to a commissioned private',
    '  Philippine Notary Public (e.g., near Negros Oriental Hall of Justice / downtown Dumaguete City; IBP Negros Oriental Chapter).',
    '• Sign in wet ink before the Notary Public; let them fill ID Number, Date/Place Issued, Doc./Page/Book/Series of 2026 & seal.',
    '• Scan the notarized 2-page affidavit to PDF and upload via https://forms.gle/936Eg8mrdTHAgXd59.',
    '',
    'PRE-FILLED AFFIANT & ENTITY SUMMARY (VERBATIM DICT CLAUSES 1–9 IN DOCX)',
    `Affiant / Founder: ${applicantState.founderName} (Filipino, of legal age)`,
    `Business Name: ${applicantState.businessName}`,
    `DTI BNN/Cert No.: ${applicantState.dtiRegistrationNumber} (Ref: ${applicantState.dtiReferenceCode} | Valid: ${applicantState.dtiValidityPeriod})`,
    `Principal Address: ${applicantState.dtiRegisteredAddress}, Philippines`,
    'Date/Place of Execution: 22nd day of December, 2026, at City of Dumaguete, Negros Oriental, Philippines',
    'Instrument Length: 2 pages (Page 1: Affidavit + Signature Block; Page 2: Acknowledgement)',
  ].join('\n');

  return {
    trackBProposalDraft,
    startupPortfolioDraft,
    marketStudyOutline,
    swornAffidavitTemplate,
  };
}

export function getDictSgfState(): DictSgfStateResponse {
  const wfpTotalPhp = Math.round(wfpLineItems.reduce((sum, item) => sum + item.amountPhp, 0) * 100) / 100;
  const tranches: DictSgfTrancheItem[] = TRANCHE_DEFINITIONS.map((t) => ({
    ...t,
    amountPhp: Math.round(
      wfpLineItems.filter((i) => i.tranche === t.tranche).reduce((s, i) => s + i.amountPhp, 0) * 100
    ) / 100,
  }));

  const completedDocs = documentsState.filter((d) => d.status === 'COMPLETE').length;
  const draftsReady = documentsState.filter((d) => d.status === 'DRAFT_READY').length;
  const founderActionsRemaining = documentsState.filter(
    (d) => d.status !== 'COMPLETE' && d.requiresExternalAction
  ).length;

  return {
    applicant: { ...applicantState },
    links: linkChecks.map((l) => ({ ...l })),
    officialDownloads: officialDownloads.map((d) => ({ ...d })),
    filledDownloads: [
      {
        id: 'filled-app-form',
        fileName: 'NEOXZ_1_SGF_Application_Form_FILLED.docx',
        fileSizeLabel: '953 KB',
        downloadUrl: '/assets/dict-sgf-filled/NEOXZ_1_SGF_Application_Form_FILLED.docx',
        statusLabel: 'PREFILLED_READY',
        filledSummary: 'Checked Track B, DTI Sole Proprietorship, AI/Data Analytics, Male; filled Neil Rubio Balog, Age 50 (DOB: Nov 04, 1976), Owner/Founder, emails, NEOXZ full name, Dumaguete address, BNN 7641964, Ref CLHE480219304194, validity, proposed PHP 1,000,000.00, 6 months, and Dec 22, 2026 date.',
        remainingFounderFields: 'Privacy consent checkbox, mobile number, social category, Startup PH URL/ID, IP status, and personal signature.',
      },
      {
        id: 'filled-portfolio',
        fileName: 'NEOXZ_2_Startup_Portfolio_FILLED.docx',
        fileSizeLabel: '948 KB',
        downloadUrl: '/assets/dict-sgf-filled/NEOXZ_2_Startup_Portfolio_FILLED.docx',
        statusLabel: 'PREFILLED_READY',
        filledSummary: 'Filled Sections I–V with verified founder bio (DOB: Nov 04, 1976, Age 50, Male, Married, Dumaguete), DTI history, live Cloud Run / Cloudflare Pages / Firebase links, g.dev/NEOXZ, ISC2 Credly ID, AI Studio Builder Passport, NEOXZ systems catalog, and cited PSA/DTI/Grand View Research market baselines. Raw National ID PCN intentionally omitted from portfolio.',
        remainingFounderFields: 'Attach CV, prototype UI screenshots, optional demo video link, and any verified Startup PH badge/screenshot.',
      },
      {
        id: 'filled-affidavit-2p',
        fileName: 'NEOXZ_3_Sworn_Affidavit_TRACK_B_ONLY_2PAGES_PRINT_READY.docx',
        fileSizeLabel: '961 KB',
        downloadUrl: '/assets/dict-sgf-filled/NEOXZ_3_Sworn_Affidavit_TRACK_B_ONLY_2PAGES_PRINT_READY.docx',
        statusLabel: 'UNSIGNED_LEGAL_DRAFT',
        filledSummary: 'RECOMMENDED FOR NOTARY: Standalone 2-page Track B-only official DICT affidavit (no unused Track A pages). 4-line Affiant signature block on Page 1, Acknowledgement Row 1 pre-filled (Neil Rubio Balog | PhilSys PCN ending 9180 | 17 Sept 2021 / PSA, PH), 2-page count filled, exact clauses 1–9 & DICT headers/footers preserved.',
        remainingFounderFields: 'Print 2 pages, appear before a Dumaguete City Notary Public with your physical PhilSys card (+ backup photo ID/ePhilID due to card photo wear), sign in wet ink, and have Doc/Page/Book/Series sealed.',
      },
      {
        id: 'filled-affidavit',
        fileName: 'NEOXZ_3_Sworn_Affidavit_Tracks_B_C_DRAFT.docx',
        fileSizeLabel: '964 KB',
        downloadUrl: '/assets/dict-sgf-filled/NEOXZ_3_Sworn_Affidavit_Tracks_B_C_DRAFT.docx',
        statusLabel: 'UNSIGNED_LEGAL_DRAFT',
        filledSummary: 'Full original combined file (blank Track A + filled Tracks B & C) with fixed signature block, normalized address spacing, Acknowledgement Row 1 pre-filled (Neil Rubio Balog | PhilSys PCN ending 9180 | 17 Sept 2021 / PSA, PH), and Dec 22, 2026 date.',
        remainingFounderFields: 'Use the standalone 2-page Track B file above when visiting the Notary Public to avoid paying for/stamping unused Track A pages.',
      },
      {
        id: 'filled-proposal-b',
        fileName: 'NEOXZ_4_2_SGF_Proposal_Track_B_FILLED.docx',
        fileSizeLabel: '959 KB',
        downloadUrl: '/assets/dict-sgf-filled/NEOXZ_4_2_SGF_Proposal_Track_B_FILLED.docx',
        statusLabel: 'PREFILLED_READY',
        filledSummary: 'Sign-ready Track B draft: PHP 1,000,000.00 proposed 40/20/20/20 budget across 6 categories, 6-month Gantt timeline, all 8 Milestone 1–4 deliverables, cited PSA/DTI/Grand View Research market baselines, live prototype URLs, Dec 22, 2026 date, and signatory block.',
        remainingFounderFields: 'Review proposed budget figures, optionally add public Drive evidence folder link & pilot LOIs/interviews, then sign.',
      },
    ] as DictSgfFilledDownload[],
    documents: documentsState.map((d) => ({ ...d })),
    wfpLineItems: wfpLineItems.map((i) => ({ ...i })),
    wfpTotalPhp,
    exceedsGrantCeiling: wfpTotalPhp > TRACK_B_CEILING_PHP,
    tranches,
    correspondence: correspondenceLog.map((c) => ({ ...c })),
    drafts: buildDraftTexts(),
    readinessSummary: {
      totalDocs: documentsState.length,
      completedDocs,
      draftsReady,
      founderActionsRemaining,
      canClaimSubmitted:
        applicantState.submissionStatus === 'SUBMITTED_EXTERNALLY' &&
        Boolean(applicantState.submissionReferenceId.trim()),
    },
    automationBoundaryNotice:
      'Autonomous completion cannot forge a notarized Sworn Affidavit, verify external DTI / Startup Philippines credentials on your behalf, or submit the mandatory external Google Form (https://forms.gle/936Eg8mrdTHAgXd59) without your direct review and legal signature. Everything preparable is drafted and ready for final Founder filing.',
    auditTrail: auditTrail.map((a) => ({ ...a })),
  };
}

export async function probeDictSgfLinks(): Promise<DictSgfStateResponse> {
  const ts = new Date().toISOString();
  for (const item of linkChecks) {
    if (item.id === 'startup_philippines') {
      item.lastCheckedAt = ts;
      continue;
    }
    try {
      const resp = await fetch(item.originalUrl, {
        method: 'HEAD',
        redirect: 'manual',
        signal: AbortSignal.timeout(7000),
        headers: { 'User-Agent': 'NEOXZ-SGF-Preparation-Check/1.0' },
      });
      item.httpStatus = resp.status;
      const loc = resp.headers.get('location');
      if (loc) {
        item.resolvedUrl = new URL(loc, item.originalUrl).toString();
      }
      if (resp.status >= 300 && resp.status < 400 && loc) {
        item.note = `Verified HTTP ${resp.status} redirect -> ${item.resolvedUrl}`;
      } else if (resp.ok) {
        item.note = `Reachable directly (HTTP ${resp.status}).`;
      } else {
        item.note = `Server returned HTTP ${resp.status} (automated access restricted; open in browser).`;
      }
    } catch {
      item.note = 'Automated probe timed out; verify directly in your browser.';
    }
    item.lastCheckedAt = ts;
  }
  addAudit('LINKS_PROBED', 'Re-probed official DICT SGF submission, template folder, and guidelines URLs.');
  return getDictSgfState();
}

export function updateDictSgfApplicant(payload: any): DictSgfStateResponse {
  if (typeof payload?.dtiRegistrationNumber === 'string') {
    applicantState.dtiRegistrationNumber = payload.dtiRegistrationNumber.trim().slice(0, 80);
  }
  if (['PENDING_VERIFICATION', 'ACTIVE_VERIFIED', 'RENEWAL_NEEDED'].includes(payload?.dtiStatus)) {
    applicantState.dtiStatus = payload.dtiStatus;
  }
  if (typeof payload?.startupPhProfileUrl === 'string') {
    applicantState.startupPhProfileUrl = payload.startupPhProfileUrl.trim().slice(0, 300);
  }
  if (['PENDING_VERIFICATION', 'VERIFIED_ACTIVE', 'NOT_YET_REGISTERED'].includes(payload?.startupPhStatus)) {
    applicantState.startupPhStatus = payload.startupPhStatus;
  }
  if (typeof payload?.submissionReferenceId === 'string') {
    applicantState.submissionReferenceId = payload.submissionReferenceId.trim().slice(0, 160);
  }
  if (['NOT_SUBMITTED', 'READY_FOR_MANUAL_SUBMISSION', 'SUBMITTED_EXTERNALLY'].includes(payload?.submissionStatus)) {
    if (payload.submissionStatus === 'SUBMITTED_EXTERNALLY' && !applicantState.submissionReferenceId) {
      throw new Error('Provide the real confirmation/reference ID from Google Forms before marking as submitted.');
    }
    applicantState.submissionStatus = payload.submissionStatus;
    applicantState.submittedAt =
      payload.submissionStatus === 'SUBMITTED_EXTERNALLY' ? new Date().toISOString() : null;
  }

  addAudit(
    'APPLICANT_UPDATED',
    `Updated applicant verification fields (DTI=${applicantState.dtiStatus}, StartupPH=${applicantState.startupPhStatus}, Submission=${applicantState.submissionStatus}).`
  );
  return getDictSgfState();
}

export function updateDictSgfDocumentStatus(docId: string, status: DictSgfDocumentStatus): DictSgfStateResponse {
  const valid: DictSgfDocumentStatus[] = [
    'DRAFT_READY',
    'PENDING_TEMPLATE_FILL',
    'NEEDS_BUDGET_FIGURES',
    'PENDING_FOUNDER_VERIFICATION',
    'REQUIRES_SIGNATURE_NOTARIZATION',
    'COMPLETE',
  ];
  if (!valid.includes(status)) {
    throw new Error('Invalid document status.');
  }
  const doc = documentsState.find((d) => d.id === docId);
  if (!doc) {
    throw new Error(`Document item not found: ${docId}`);
  }
  doc.status = status;
  doc.updatedAt = new Date().toISOString();
  addAudit('DOCUMENT_STATUS_UPDATED', `Marked "${doc.title}" as ${status}.`);
  return getDictSgfState();
}

export function addDictSgfWfpItem(payload: any): DictSgfStateResponse {
  const tranche = Number(payload?.tranche);
  if (![1, 2, 3, 4].includes(tranche)) {
    throw new Error('Tranche must be 1 (40%), 2 (20%), 3 (20%), or 4 (20%) per official Track B template.');
  }
  const category = String(payload?.category || '').trim().slice(0, 80);
  const description = String(payload?.description || '').trim().slice(0, 240);
  const amountPhp = Number(payload?.amountPhp);
  if (!category || !description) {
    throw new Error('Budget category and description are required.');
  }
  if (!Number.isFinite(amountPhp) || amountPhp <= 0 || amountPhp > TRACK_B_CEILING_PHP) {
    throw new Error('Amount must be a positive number up to PHP 1,000,000.');
  }

  const item: DictSgfWfpLineItem = {
    id: `WFP-${Date.now().toString().slice(-6)}`,
    tranche: tranche as 1 | 2 | 3 | 4,
    category,
    description,
    amountPhp: Math.round(amountPhp * 100) / 100,
  };
  wfpLineItems.push(item);
  const wfpDoc = documentsState.find((d) => d.id === 'doc-wfp');
  if (wfpDoc && wfpDoc.status === 'NEEDS_BUDGET_FIGURES') {
    wfpDoc.status = 'DRAFT_READY';
    wfpDoc.updatedAt = new Date().toISOString();
  }
  addAudit(
    'WFP_ITEM_ADDED',
    `Added Tranche ${item.tranche} item "${item.category}" (PHP ${item.amountPhp.toLocaleString('en-PH')}).`
  );
  return getDictSgfState();
}

export function deleteDictSgfWfpItem(itemId: string): DictSgfStateResponse {
  const idx = wfpLineItems.findIndex((i) => i.id === itemId);
  if (idx === -1) {
    throw new Error(`WFP line item not found: ${itemId}`);
  }
  const [removed] = wfpLineItems.splice(idx, 1);
  addAudit('WFP_ITEM_REMOVED', `Removed "${removed.category}" (PHP ${removed.amountPhp.toLocaleString('en-PH')}).`);
  return getDictSgfState();
}
