import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type {
  AiSimulationEvalSnapshot,
  BandwidthBaselineRecord,
  BandwidthChangeAuditEntry,
  BandwidthDecisionStatus,
  BandwidthEnhanceMethod,
  BandwidthEnhanceMethodId,
  BandwidthEnhanceSkillSpec,
  BandwidthEnhanceStateResponse,
  BandwidthEnhancementCycle,
  BandwidthMeasurementSnapshot,
  BandwidthMetricDelta,
  DashboardMetricsSnapshot,
} from '../src/types/bandwidthEnhance';

const PRINCIPAL_EMAIL = 'neilbalog07@gmail.com';
const SOURCE_PDF_FILE_NAME = '2026_12_19_SKILL-Bandwidth-Connection-Enhance-NeoXZ-EI__2__4abaa98b.pdf';
const SOURCE_PDF_URL = `/assets/aistudio/${SOURCE_PDF_FILE_NAME}`;
const SOURCE_PDF_DISK_PATH = path.resolve(process.cwd(), 'public', 'assets', 'aistudio', SOURCE_PDF_FILE_NAME);
const DEPLOYED_SKILL_REL_PATH = '.agents/skills/bandwidth-connection-enhance/SKILL.md';
const DEPLOYED_SKILL_DISK_PATH = path.resolve(process.cwd(), DEPLOYED_SKILL_REL_PATH);
const NOT_MEASURED_MESSAGE = 'Not measured — cannot enhance yet';

const ENHANCEMENT_METHODS: BandwidthEnhanceMethod[] = [
  {
    id: 'remove_human_vulnerability_window',
    order: 1,
    title: 'Remove Human Vulnerability Window',
    sourceDoc: 'DSS · Continuous Authentication + Trust Bond',
    bullets: [
      'Remove OTP / password re-entry loops. Log in once, automatic after that.',
      'Replace human-entered clearance with background node-to-node clearance.',
    ],
    resultToMeasure: 'Less waiting, less human delay, fewer failed logins.',
    evalClaimOnly: false,
  },
  {
    id: 'reduce_operational_packets',
    order: 2,
    title: 'Reduce Operational Packets',
    sourceDoc: 'SignaSovereign · NeoXZ EI Tech Core',
    bullets: [
      'Eliminate redundant notification messaging tiers.',
      'Eval claim: Reduce transaction by 70% via removing redundant tiers — keep as eval claim, re-measure in live test.',
    ],
    resultToMeasure: 'Lower packet count, lower compute, same delivery.',
    evalClaimOnly: true,
    evalClaimNote: '70% transaction reduction is an eval claim only — must be re-measured in a live test.',
  },
  {
    id: 'background_verification',
    order: 3,
    title: 'Background Verification, Not Interruption',
    sourceDoc: 'Continuous Authentication + Trust Bond + DSS',
    bullets: [
      'Continuous Authentication + Trust Bond + DSS background handshake.',
      'Verify session continuously in background, never interrupt user flow.',
    ],
    resultToMeasure: 'No lags, no stutter, no re-login prompts.',
    evalClaimOnly: false,
  },
  {
    id: 'self_healing_multi_cloud',
    order: 4,
    title: 'Self-Healing Multi-Cloud Connectivity',
    sourceDoc: 'NeoXZ EI Tech Core · Dual-Ledger Architecture',
    bullets: [
      'If one path stalls, flow moves to another path automatically.',
      'Zero-downtime architecture, REST-to-Firestore dual ledger as in eval.',
    ],
    resultToMeasure: 'Uptime, no single-point stall.',
    evalClaimOnly: false,
  },
  {
    id: 'light_flow',
    order: 5,
    title: 'Light Flow, Not Heavy Flow',
    sourceDoc: 'NeoXZ EI Tech Core Principle',
    bullets: [
      'Information is water. No dams. Only guidance.',
      'Do NOT add heavy layers to "enhance." Enhancement = remove dams, not add walls.',
    ],
    resultToMeasure: 'Faster load, lower compute, cleaner flow.',
    evalClaimOnly: false,
  },
  {
    id: 'quantum_co_processing',
    order: 6,
    title: 'Quantum Co-Processing Path — As In Eval',
    sourceDoc: 'Eval Document · IBM Quantum Eagle & Heron',
    bullets: [
      'Eval claim: Direct Qiskit Runtime pipeline to IBM Quantum Eagle & Heron hardware.',
      'Keep as eval claim. Do NOT claim live quantum production unless live test proves it.',
    ],
    resultToMeasure: 'Eval score vs live test score, kept separate.',
    evalClaimOnly: true,
    evalClaimNote: 'Qiskit Runtime Eagle & Heron pipeline is an eval claim — do NOT claim live production without live proof.',
  },
];

const WORKFLOW_STEPS = [
  { step: 1, title: 'Baseline', detail: 'Record Analyzer output exactly. Save as Baseline v1.' },
  { step: 2, title: 'Pick ONE Bottleneck', detail: 'Only one change at a time. Name it and explain why it blocks flow.' },
  { step: 3, title: 'Apply ONE Enhancement', detail: 'From the 6 Founder methods, one method, one change, documented.' },
  { step: 4, title: 'Re-Measure', detail: 'Same app, same device, same network, same condition (same room, floor, closed door, 4G/no wifi).' },
  { step: 5, title: 'Compare', detail: 'Baseline vs After side by side under the same condition. Check throughput, latency, load, and experience.' },
  { step: 6, title: 'Keep or Revert', detail: 'If improved, keep as Enhancement vN. If not improved or worse, revert and record "Did not enhance — reverted."' },
  { step: 7, title: 'Report', detail: 'Document what changed, what was measured before/after, what is proven, and what is still pending.' },
];

const DO_NOT_SABOTAGE_RULES = [
  'No enhancement without baseline measurement.',
  'No claim of enhancement without re-measurement in same condition.',
  'No silent change. Every change shows what changed, when, why, who approved.',
  'No merging simulation + live into one number.',
  'No claiming chat bandwidth = NeoXZ bandwidth.',
  'No full account numbers, secrets, keys, IP, or precise location in report.',
  'No adding heavy layers in name of enhancement. Remove dams, don’t build new ones.',
  'Founder override always wins. Autonomy stops on Founder command.',
  'Founder words are signature. Record Founder Attested as Founder Attested, not as Verified.',
];

const INTEGRATION_TARGETS = [
  'Use after: Bandwidth_connect_analyzer.NeoXZ.EI',
  'Use with: NeoXZ Public Flagship Portal (client-only)',
  'Use with: Founder Command Center (private)',
  'Use with: Do Not Sabotage Layer',
  'Portal updates go to Telemetry / Enhancement section only, with source label, never to personal transaction sections.',
  'Authorized for Founder and others using their own measurements under the same rules: measure first, enhance second, re-measure after.',
];

function computeFileHash(filePath: string): { exists: boolean; sizeBytes: number; sha256: string } {
  try {
    if (!fs.existsSync(filePath)) {
      return { exists: false, sizeBytes: 0, sha256: '' };
    }
    const buf = fs.readFileSync(filePath);
    return {
      exists: true,
      sizeBytes: buf.length,
      sha256: crypto.createHash('sha256').update(buf).digest('hex'),
    };
  } catch {
    return { exists: false, sizeBytes: 0, sha256: '' };
  }
}

function isPdfHeaderValid(filePath: string): boolean {
  try {
    if (!fs.existsSync(filePath)) return false;
    const fd = fs.openSync(filePath, 'r');
    const buf = Buffer.alloc(5);
    fs.readSync(fd, buf, 0, 5, 0);
    fs.closeSync(fd);
    return buf.toString('utf8') === '%PDF-';
  } catch {
    return false;
  }
}

function containsSensitiveLeak(text: string): string | null {
  if (!text) return null;
  if (/-----BEGIN [A-Z ]*PRIVATE KEY-----/i.test(text)) return 'private key block';
  if (/\bAIza[0-9A-Za-z\-_]{20,}\b/.test(text)) return 'API key';
  if (/\bsk-[0-9A-Za-z\-_]{20,}\b/.test(text)) return 'secret API key';
  if (/\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/.test(text)) {
    return 'IPv4 address';
  }
  if (/\b\d{13,19}\b/.test(text.replace(/[\s-]/g, (m) => (m === ' ' || m === '-' ? '' : m)))) {
    // Only flag contiguous long account/card numbers
    const rawMatches = text.match(/\b(?:\d[ -]*?){13,19}\b/g);
    if (rawMatches) return 'full account or card number';
  }
  return null;
}

function assertNoSensitiveData(fields: Record<string, string | null | undefined>): void {
  for (const [label, value] of Object.entries(fields)) {
    if (typeof value !== 'string' || !value.trim()) continue;
    const leak = containsSensitiveLeak(value);
    if (leak) {
      throw new Error(
        `Do Not Sabotage privacy guardrail blocked ${label}: remove ${leak} before recording.`
      );
    }
  }
}

function parseOptionalNumber(val: unknown, label: string, min = 0, max = 1_000_000_000): number | null {
  if (val === null || val === undefined || val === '') return null;
  const num = Number(val);
  if (!Number.isFinite(num) || num < min || num > max) {
    throw new Error(`${label} must be a finite number between ${min} and ${max}.`);
  }
  return Math.round(num * 1000) / 1000;
}

function sanitizeNetworkMetrics(raw: any): BandwidthMeasurementSnapshot {
  const input = raw && typeof raw === 'object' ? raw : {};
  return {
    downloadMbps: parseOptionalNumber(input.downloadMbps, 'Download (Mbps)', 0, 100_000),
    uploadMbps: parseOptionalNumber(input.uploadMbps, 'Upload (Mbps)', 0, 100_000),
    pingMs: parseOptionalNumber(input.pingMs, 'Ping (ms)', 0, 60_000),
    jitterMs: parseOptionalNumber(input.jitterMs, 'Jitter (ms)', 0, 60_000),
    packetLossPct: parseOptionalNumber(input.packetLossPct, 'Packet Loss (%)', 0, 100),
    portalLoadMs: parseOptionalNumber(input.portalLoadMs, 'Portal Load (ms)', 0, 300_000),
    loginPromptsCount: parseOptionalNumber(input.loginPromptsCount, 'Login Prompts', 0, 1000),
  };
}

function hasAtLeastOneMeasuredMetric(m: BandwidthMeasurementSnapshot): boolean {
  return Object.values(m).some((v) => typeof v === 'number' && Number.isFinite(v));
}

function computeDeltas(
  before: BandwidthMeasurementSnapshot,
  after: BandwidthMeasurementSnapshot
): BandwidthMetricDelta[] {
  const specs: Array<{
    field: keyof BandwidthMeasurementSnapshot;
    label: string;
    unit: string;
    higherIsBetter: boolean;
  }> = [
    { field: 'downloadMbps', label: 'Download', unit: 'Mbps', higherIsBetter: true },
    { field: 'uploadMbps', label: 'Upload', unit: 'Mbps', higherIsBetter: true },
    { field: 'pingMs', label: 'Ping', unit: 'ms', higherIsBetter: false },
    { field: 'jitterMs', label: 'Jitter', unit: 'ms', higherIsBetter: false },
    { field: 'packetLossPct', label: 'Packet Loss', unit: '%', higherIsBetter: false },
    { field: 'portalLoadMs', label: 'Portal Load', unit: 'ms', higherIsBetter: false },
    { field: 'loginPromptsCount', label: 'Login Prompts', unit: 'prompts', higherIsBetter: false },
  ];

  return specs.map(({ field, label, unit, higherIsBetter }) => {
    const b = before[field];
    const a = after[field];
    if (b === null || a === null) {
      return {
        field,
        label,
        unit,
        before: b,
        after: a,
        delta: null,
        direction: 'NOT_MEASURED',
      };
    }
    const delta = Math.round((a - b) * 1000) / 1000;
    let direction: BandwidthMetricDelta['direction'] = 'UNCHANGED';
    if (delta !== 0) {
      const improved = higherIsBetter ? delta > 0 : delta < 0;
      direction = improved ? 'IMPROVED' : 'REGRESSED';
    }
    return { field, label, unit, before: b, after: a, delta, direction };
  });
}

function buildSkillSpec(ingestedAtOverride?: string): BandwidthEnhanceSkillSpec {
  const pdf = computeFileHash(SOURCE_PDF_DISK_PATH);
  const pdfValid = pdf.exists && isPdfHeaderValid(SOURCE_PDF_DISK_PATH);
  const skillFile = computeFileHash(DEPLOYED_SKILL_DISK_PATH);
  const now = new Date().toISOString();

  return {
    skillId: 'bandwidth-connection-enhance',
    displayName: 'Bandwidth_Connection_Enhance.NeoXZ.EI',
    tagline: 'NeoXZ EI Tech Core — Bandwidth Connection Enhance',
    founder: 'Neil Rubio Balog (NE.B.RU.)',
    attestationLabel: 'Founder Attested',
    attestationNote: 'Words are signature, accountable. Recorded as Founder Attested, not as Verified.',
    principle: 'Information is water. No dams. Only guidance. AI for humanity.',
    doNotSabotageMotto: 'No false record. No invented number. No silent change. No hidden code.',
    dependsOn: 'Bandwidth_connect_analyzer.NeoXZ.EI',
    purpose:
      'Enhance bandwidth / connection processing for NeoXZ EI platform using ONLY the numbers already measured by Bandwidth_connect_analyzer.NeoXZ.EI. No enhancement without measurement. No claim of enhancement without re-measurement.',
    ruleOne: [
      'Step 0 is always Analyzer: App measurement + Condition + Dashboard Snapshot + AI Simulation Eval.',
      'If no measured numbers exist, write "Not measured — cannot enhance yet" and stop. Do NOT invent a baseline.',
      'Enhancement target is set from measured baseline, not from wish.',
    ],
    sourcePdfUrl: SOURCE_PDF_URL,
    sourcePdfFileName: SOURCE_PDF_FILE_NAME,
    sourcePdfSizeBytes: pdf.sizeBytes,
    sourcePdfSha256: pdf.sha256,
    sourcePdfVerified: pdfValid,
    deployedSkillPath: DEPLOYED_SKILL_REL_PATH,
    deployedSkillSha256: skillFile.sha256,
    deployedSkillVerified: skillFile.exists,
    pageCount: 5,
    ingestedAt: ingestedAtOverride || now,
    lastVerifiedAt: now,
    methods: ENHANCEMENT_METHODS,
    workflowSteps: WORKFLOW_STEPS,
    doNotSabotageRules: DO_NOT_SABOTAGE_RULES,
    integrationTargets: INTEGRATION_TARGETS,
  };
}

// Strict zero-fabrication initial state: NO invented baselines or fake measurements.
const initialIngestedAt = new Date().toISOString();
let skillSpec: BandwidthEnhanceSkillSpec = buildSkillSpec(initialIngestedAt);
const baselines: BandwidthBaselineRecord[] = [];
const cycles: BandwidthEnhancementCycle[] = [];
const auditTrail: BandwidthChangeAuditEntry[] = [
  {
    auditId: `AUD-BWE-INIT-${Date.now().toString().slice(-6)}`,
    action: 'SKILL_INGESTED',
    whatChanged: `Ingested Bandwidth_Connection_Enhance.NeoXZ.EI (PDF SHA-256 ${skillSpec.sourcePdfSha256.slice(0, 12) || 'pending'}) and deployed ${DEPLOYED_SKILL_REL_PATH}.`,
    why: 'Founder submitted official 5-page skill specification PDF. No baseline numbers invented.',
    approvedBy: PRINCIPAL_EMAIL,
    timestamp: initialIngestedAt,
  },
];
let founderOverrideActive = false;

function recordAudit(action: string, whatChanged: string, why: string): void {
  auditTrail.unshift({
    auditId: `AUD-BWE-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 100)}`,
    action,
    whatChanged,
    why,
    approvedBy: PRINCIPAL_EMAIL,
    timestamp: new Date().toISOString(),
  });
  if (auditTrail.length > 50) auditTrail.pop();
}

export function getBandwidthEnhanceState(): BandwidthEnhanceStateResponse {
  const hasMeasuredBaseline = baselines.length > 0;
  return {
    skill: { ...skillSpec },
    hasMeasuredBaseline,
    gateMessage: hasMeasuredBaseline ? null : NOT_MEASURED_MESSAGE,
    baselines: baselines.map((b) => ({
      ...b,
      networkMetrics: { ...b.networkMetrics },
      dashboardSnapshot: { ...b.dashboardSnapshot },
      aiSimulationEval: b.aiSimulationEval ? { ...b.aiSimulationEval } : null,
    })),
    cycles: cycles.map((c) => ({
      ...c,
      baselineMetrics: { ...c.baselineMetrics },
      afterMetrics: c.afterMetrics ? { ...c.afterMetrics } : null,
      deltas: c.deltas.map((d) => ({ ...d })),
    })),
    auditTrail: auditTrail.map((a) => ({ ...a })),
    founderOverrideActive,
  };
}

export function ingestAndVerifyBandwidthEnhanceSkill(): BandwidthEnhanceStateResponse {
  const next = buildSkillSpec(new Date().toISOString());
  if (!next.sourcePdfVerified) {
    throw new Error(`Source PDF missing or invalid at ${SOURCE_PDF_URL}.`);
  }
  skillSpec = next;
  recordAudit(
    'SKILL_REVERIFIED',
    `Re-verified PDF (${next.sourcePdfSha256.slice(0, 12)}) and deployed SKILL.md (${next.deployedSkillSha256.slice(0, 12)}).`,
    'Explicit Founder re-ingestion / integrity check.'
  );
  return getBandwidthEnhanceState();
}

export function setFounderOverride(active: boolean, reason?: string): BandwidthEnhanceStateResponse {
  founderOverrideActive = Boolean(active);
  recordAudit(
    founderOverrideActive ? 'FOUNDER_OVERRIDE_ENGAGED' : 'FOUNDER_OVERRIDE_RELEASED',
    `Founder override set to ${founderOverrideActive ? 'STOPPED' : 'ACTIVE'}.`,
    (reason && reason.trim()) || 'Founder override always wins. Autonomy stops on Founder command.'
  );
  return getBandwidthEnhanceState();
}

export function recordBandwidthBaseline(payload: any): {
  baseline: BandwidthBaselineRecord;
  state: BandwidthEnhanceStateResponse;
} {
  const source = String(payload?.source || 'Bandwidth_connect_analyzer.NeoXZ.EI').trim().slice(0, 160);
  const condition = String(payload?.condition || '').trim().slice(0, 400);
  const device = String(payload?.device || '').trim().slice(0, 160);
  const networkType = String(payload?.networkType || '').trim().slice(0, 120);
  const experienceWords = String(payload?.experienceWords || '').trim().slice(0, 300);
  const identifiedBottleneck = String(payload?.identifiedBottleneck || '').trim().slice(0, 300);

  if (!condition) {
    throw new Error('Measurement condition is required (e.g., room, floor, closed door, network).');
  }
  if (!device) {
    throw new Error('Device description is required for same-condition re-measurement parity.');
  }
  if (!networkType) {
    throw new Error('Network type is required (e.g., 4G phone data, no wifi).');
  }
  if (!identifiedBottleneck) {
    throw new Error('Identify the measured bottleneck before saving a baseline.');
  }

  assertNoSensitiveData({
    source,
    condition,
    device,
    networkType,
    experienceWords,
    identifiedBottleneck,
  });

  const networkMetrics = sanitizeNetworkMetrics(payload?.networkMetrics);
  if (!hasAtLeastOneMeasuredMetric(networkMetrics)) {
    throw new Error('Provide at least one measured baseline metric (do NOT invent blank numbers).');
  }

  const dashRaw = payload?.dashboardSnapshot || {};
  const dashboardSnapshot: DashboardMetricsSnapshot = {
    totalRequests: parseOptionalNumber(dashRaw.totalRequests, 'Total Requests', 0, 1_000_000_000),
    computeUsagePct: parseOptionalNumber(dashRaw.computeUsagePct, 'Compute Usage (%)', 0, 100),
    activeNodes: parseOptionalNumber(dashRaw.activeNodes, 'Active Nodes', 0, 100_000),
    avgLatencyMs: parseOptionalNumber(dashRaw.avgLatencyMs, 'Avg Latency (ms)', 0, 60_000),
  };

  let aiSimulationEval: AiSimulationEvalSnapshot | null = null;
  if (payload?.aiSimulationEval && typeof payload.aiSimulationEval === 'object') {
    const dssScore = parseOptionalNumber(payload.aiSimulationEval.dssScore, 'AI Eval DSS Score', 0, 1000);
    const industryScore = parseOptionalNumber(payload.aiSimulationEval.industryScore, 'AI Eval Industry Score', 0, 1000);
    const evalSource = String(payload.aiSimulationEval.sourceLabel || 'Eval Screenshot (Separate from Live)').trim().slice(0, 160);
    if (dssScore !== null || industryScore !== null) {
      assertNoSensitiveData({ evalSource });
      aiSimulationEval = { dssScore, industryScore, sourceLabel: evalSource };
    }
  }

  const versionNum = baselines.length + 1;
  const baseline: BandwidthBaselineRecord = {
    baselineId: `BSL-v${versionNum}-${Date.now().toString().slice(-5)}`,
    label: `Baseline v${versionNum}`,
    source,
    condition,
    device,
    networkType,
    measuredAt: new Date().toISOString(),
    recordedBy: PRINCIPAL_EMAIL,
    networkMetrics,
    dashboardSnapshot,
    aiSimulationEval,
    experienceWords: experienceWords || 'Not recorded',
    identifiedBottleneck,
  };

  baselines.unshift(baseline);
  recordAudit(
    'BASELINE_RECORDED',
    `Saved ${baseline.label} (${baseline.device} · ${baseline.networkType}) from ${baseline.source}.`,
    `Measured baseline captured for bottleneck: ${baseline.identifiedBottleneck}.`
  );

  return { baseline, state: getBandwidthEnhanceState() };
}

export function startEnhancementCycle(payload: any): {
  cycle: BandwidthEnhancementCycle;
  state: BandwidthEnhanceStateResponse;
} {
  if (founderOverrideActive) {
    throw new Error('Founder override is engaged — autonomous enhancement cycles are halted.');
  }
  if (baselines.length === 0) {
    throw new Error(NOT_MEASURED_MESSAGE);
  }

  const baselineId = String(payload?.baselineId || baselines[0].baselineId).trim();
  const baseline = baselines.find((b) => b.baselineId === baselineId) || baselines[0];

  const methodId = String(payload?.methodId || '').trim() as BandwidthEnhanceMethodId;
  const method = ENHANCEMENT_METHODS.find((m) => m.id === methodId);
  if (!method) {
    throw new Error('Select exactly ONE valid enhancement method from the 6 Founder methods.');
  }

  const bottleneckName = String(payload?.bottleneckName || '').trim().slice(0, 240);
  const bottleneckReason = String(payload?.bottleneckReason || '').trim().slice(0, 500);
  const changeDescription = String(payload?.changeDescription || '').trim().slice(0, 600);

  if (!bottleneckName) {
    throw new Error('Name the single bottleneck you are addressing.');
  }
  if (!changeDescription) {
    throw new Error('Document the single change applied under this enhancement method.');
  }

  assertNoSensitiveData({ bottleneckName, bottleneckReason, changeDescription });

  const versionNum = cycles.length + 1;
  const cycle: BandwidthEnhancementCycle = {
    cycleId: `CYC-v${versionNum}-${Date.now().toString().slice(-5)}`,
    versionLabel: `Enhancement v${versionNum}`,
    baselineId: baseline.baselineId,
    baselineLabel: baseline.label,
    baselineCondition: baseline.condition,
    baselineDevice: baseline.device,
    baselineNetworkType: baseline.networkType,
    baselineMeasuredAt: baseline.measuredAt,
    baselineSource: baseline.source,
    baselineExperience: baseline.experienceWords,
    baselineMetrics: { ...baseline.networkMetrics },
    bottleneckName,
    bottleneckReason: bottleneckReason || 'Identified from recorded baseline measurement.',
    methodId: method.id,
    methodTitle: method.title,
    changeDescription,
    appliedAt: new Date().toISOString(),
    approvedBy: PRINCIPAL_EMAIL,
    afterCondition: null,
    afterDevice: null,
    afterNetworkType: null,
    afterSource: null,
    afterMeasuredAt: null,
    afterExperience: null,
    afterMetrics: null,
    conditionMatched: null,
    deltas: [],
    status: 'PENDING_REMEASURE',
    decisionReason: null,
    decisionRecordedAt: null,
    nextBottleneck: null,
    evalVsLiveSeparationNote: method.evalClaimOnly
      ? `${method.evalClaimNote} Simulation/eval scores are never merged with live test numbers.`
      : 'Live measurements kept strictly separate from AI simulation eval scores.',
  };

  cycles.unshift(cycle);
  recordAudit(
    'ENHANCEMENT_APPLIED',
    `${cycle.versionLabel}: Applied ONE method "${method.title}" against bottleneck "${bottleneckName}".`,
    cycle.changeDescription
  );

  return { cycle, state: getBandwidthEnhanceState() };
}

export function remeasureEnhancementCycle(
  cycleId: string,
  payload: any
): {
  cycle: BandwidthEnhancementCycle;
  state: BandwidthEnhanceStateResponse;
} {
  const cycle = cycles.find((c) => c.cycleId === cycleId);
  if (!cycle) {
    throw new Error(`Enhancement cycle not found: ${cycleId}`);
  }

  const afterCondition = String(payload?.afterCondition || '').trim().slice(0, 400);
  const afterDevice = String(payload?.afterDevice || '').trim().slice(0, 160);
  const afterNetworkType = String(payload?.afterNetworkType || '').trim().slice(0, 120);
  const afterSource = String(payload?.afterSource || cycle.baselineSource).trim().slice(0, 160);
  const afterExperience = String(payload?.afterExperience || '').trim().slice(0, 300);

  if (!afterCondition || !afterDevice || !afterNetworkType) {
    throw new Error('After condition, device, and network type are required to verify same-condition re-measurement.');
  }

  assertNoSensitiveData({
    afterCondition,
    afterDevice,
    afterNetworkType,
    afterSource,
    afterExperience,
  });

  const afterMetrics = sanitizeNetworkMetrics(payload?.afterMetrics);
  if (!hasAtLeastOneMeasuredMetric(afterMetrics)) {
    throw new Error('Provide at least one re-measured metric (do NOT claim enhancement without measurement).');
  }

  const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');
  const conditionMatched =
    norm(afterCondition) === norm(cycle.baselineCondition) &&
    norm(afterDevice) === norm(cycle.baselineDevice) &&
    norm(afterNetworkType) === norm(cycle.baselineNetworkType);

  cycle.afterCondition = afterCondition;
  cycle.afterDevice = afterDevice;
  cycle.afterNetworkType = afterNetworkType;
  cycle.afterSource = afterSource;
  cycle.afterMeasuredAt = new Date().toISOString();
  cycle.afterExperience = afterExperience || 'Not recorded';
  cycle.afterMetrics = afterMetrics;
  cycle.conditionMatched = conditionMatched;
  cycle.deltas = computeDeltas(cycle.baselineMetrics, afterMetrics);
  cycle.status = 'AWAITING_DECISION';

  recordAudit(
    'REMEASUREMENT_RECORDED',
    `${cycle.versionLabel} re-measured (same-condition match: ${conditionMatched ? 'YES' : 'MISMATCH'}).`,
    `After measurement recorded under ${afterCondition} (${afterDevice}, ${afterNetworkType}).`
  );

  return { cycle, state: getBandwidthEnhanceState() };
}

export function decideEnhancementCycle(
  cycleId: string,
  payload: any
): {
  cycle: BandwidthEnhancementCycle;
  state: BandwidthEnhanceStateResponse;
} {
  const cycle = cycles.find((c) => c.cycleId === cycleId);
  if (!cycle) {
    throw new Error(`Enhancement cycle not found: ${cycleId}`);
  }
  if (!cycle.afterMetrics) {
    throw new Error('Cannot keep or claim enhancement before re-measurement is recorded.');
  }

  const decisionRaw = String(payload?.decision || '').trim().toUpperCase();
  if (decisionRaw !== 'KEPT' && decisionRaw !== 'REVERTED') {
    throw new Error('Decision must be KEPT or REVERTED.');
  }

  const reason = String(payload?.reason || '').trim().slice(0, 400);
  const nextBottleneck = String(payload?.nextBottleneck || '').trim().slice(0, 240);

  if (decisionRaw === 'KEPT' && cycle.conditionMatched === false) {
    throw new Error(
      'Cannot mark as KEPT when re-measurement conditions did not match baseline. Re-measure under identical conditions or revert.'
    );
  }

  assertNoSensitiveData({ reason, nextBottleneck });

  cycle.status = decisionRaw as BandwidthDecisionStatus;
  cycle.decisionReason =
    decisionRaw === 'REVERTED'
      ? reason || 'Did not enhance — reverted.'
      : reason || 'Improved under matching baseline condition.';
  cycle.decisionRecordedAt = new Date().toISOString();
  cycle.nextBottleneck = nextBottleneck || null;

  recordAudit(
    decisionRaw === 'KEPT' ? 'ENHANCEMENT_KEPT' : 'ENHANCEMENT_REVERTED',
    `${cycle.versionLabel} marked ${decisionRaw === 'REVERTED' ? '"Did not enhance — reverted."' : 'KEPT'}.`,
    cycle.decisionReason
  );

  return { cycle, state: getBandwidthEnhanceState() };
}
