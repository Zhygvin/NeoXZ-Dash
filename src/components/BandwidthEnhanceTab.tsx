import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  ExternalLink,
  FileCheck2,
  Gauge,
  History,
  Lock,
  PauseCircle,
  PlayCircle,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Waves,
  X,
} from 'lucide-react';
import { useNotifications } from '../context/NotificationContext';
import { extractErrorMessage, safeJsonFetch } from '../lib/errorHandler';
import type {
  BandwidthEnhanceMethodId,
  BandwidthEnhanceStateResponse,
  BandwidthEnhancementCycle,
  BandwidthMeasurementSnapshot,
} from '../types/bandwidthEnhance';

interface BandwidthEnhanceTabProps {
  onNavigateToTab?: (tab: string) => void;
}

type SubView = 'telemetry' | 'baseline' | 'methods' | 'rules';

function fmtMetric(val: number | null | undefined, unit = ''): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return 'Not measured';
  return `${val}${unit ? ` ${unit}` : ''}`;
}

function buildReportText(c: BandwidthEnhancementCycle): string {
  const m = c.baselineMetrics;
  const a = c.afterMetrics;
  const baseLineNums = [
    m.downloadMbps !== null ? `Download ${m.downloadMbps} Mbps` : null,
    m.uploadMbps !== null ? `Upload ${m.uploadMbps} Mbps` : null,
    m.pingMs !== null ? `Ping ${m.pingMs} ms` : null,
    m.jitterMs !== null ? `Jitter ${m.jitterMs} ms` : null,
    m.packetLossPct !== null ? `Packet Loss ${m.packetLossPct}%` : null,
    m.portalLoadMs !== null ? `Portal Load ${m.portalLoadMs} ms` : null,
    m.loginPromptsCount !== null ? `Login Prompts ${m.loginPromptsCount}` : null,
  ]
    .filter(Boolean)
    .join(', ');

  const afterNums = a
    ? [
        a.downloadMbps !== null ? `Download ${a.downloadMbps} Mbps` : null,
        a.uploadMbps !== null ? `Upload ${a.uploadMbps} Mbps` : null,
        a.pingMs !== null ? `Ping ${a.pingMs} ms` : null,
        a.jitterMs !== null ? `Jitter ${a.jitterMs} ms` : null,
        a.packetLossPct !== null ? `Packet Loss ${a.packetLossPct}%` : null,
        a.portalLoadMs !== null ? `Portal Load ${a.portalLoadMs} ms` : null,
        a.loginPromptsCount !== null ? `Login Prompts ${a.loginPromptsCount}` : null,
      ]
        .filter(Boolean)
        .join(', ')
    : 'Pending re-measurement';

  const deltaSummary =
    c.deltas.filter((d) => d.delta !== null).length > 0
      ? c.deltas
          .filter((d) => d.delta !== null)
          .map((d) => `${d.label}: ${d.before} -> ${d.after} ${d.unit} (${d.delta! > 0 ? '+' : ''}${d.delta} ${d.unit})`)
          .join(' | ')
      : 'Not measured yet';

  return [
    `ENHANCEMENT REPORT — ${c.versionLabel} (${c.cycleId})`,
    `Attestation: Founder Attested (not labeled Verified)`,
    `Baseline: [${baseLineNums || 'Not measured'}] | Source: ${c.baselineSource} | Condition: ${c.baselineCondition} (${c.baselineDevice}, ${c.baselineNetworkType}) | Date: ${c.baselineMeasuredAt}`,
    `Bottleneck: ${c.bottleneckName} — ${c.bottleneckReason}`,
    `Enhancement Applied: ${c.methodTitle} — ${c.changeDescription} (Approved by: ${c.approvedBy})`,
    `After Measurement: [${afterNums}] | Source: ${c.afterSource || 'Pending'} | Condition: ${c.afterCondition || 'Pending'} (${c.afterDevice || 'Pending'}, ${c.afterNetworkType || 'Pending'}) | Date: ${c.afterMeasuredAt || 'Pending'}`,
    `Same-Condition Match: ${c.conditionMatched === null ? 'Pending' : c.conditionMatched ? 'YES' : 'MISMATCH'}`,
    `Delta: ${deltaSummary}`,
    `Experience: Before="${c.baselineExperience}" / After="${c.afterExperience || 'Pending'}"`,
    `Decision: ${c.status === 'KEPT' ? 'Keep' : c.status === 'REVERTED' ? 'Revert' : c.status} — ${c.decisionReason || 'Pending'}`,
    `Next Enhancement: ${c.nextBottleneck || 'None recorded'}`,
    `Eval vs Live Note: ${c.evalVsLiveSeparationNote}`,
  ].join('\n');
}

function toOptNum(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : null;
}

export default function BandwidthEnhanceTab({ onNavigateToTab }: BandwidthEnhanceTabProps) {
  const { notifyError, notifySuccess, notifyWarning } = useNotifications();
  const [state, setState] = useState<BandwidthEnhanceStateResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [subView, setSubView] = useState<SubView>('telemetry');
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  // Baseline form (all blank by default — NEVER pre-filled with fake numbers)
  const [bSource, setBSource] = useState('Bandwidth_connect_analyzer.NeoXZ.EI');
  const [bCondition, setBCondition] = useState('');
  const [bDevice, setBDevice] = useState('');
  const [bNetwork, setBNetwork] = useState('');
  const [bDownload, setBDownload] = useState('');
  const [bUpload, setBUpload] = useState('');
  const [bPing, setBPing] = useState('');
  const [bJitter, setBJitter] = useState('');
  const [bLoss, setBLoss] = useState('');
  const [bPortalLoad, setBPortalLoad] = useState('');
  const [bLoginPrompts, setBLoginPrompts] = useState('');
  const [bTotalReq, setBTotalReq] = useState('');
  const [bCompute, setBCompute] = useState('');
  const [bActiveNodes, setBActiveNodes] = useState('');
  const [bAvgLatency, setBAvgLatency] = useState('');
  const [bEvalDss, setBEvalDss] = useState('');
  const [bEvalIndustry, setBEvalIndustry] = useState('');
  const [bExperience, setBExperience] = useState('');
  const [bBottleneck, setBBottleneck] = useState('');

  // New Enhancement Cycle form
  const [showCycleForm, setShowCycleForm] = useState(false);
  const [cMethodId, setCMethodId] = useState<BandwidthEnhanceMethodId>('remove_human_vulnerability_window');
  const [cBottleneckName, setCBottleneckName] = useState('');
  const [cBottleneckReason, setCBottleneckReason] = useState('');
  const [cChangeDesc, setCChangeDesc] = useState('');

  // Re-measure modal/inline state
  const [activeRemeasureId, setActiveRemeasureId] = useState<string | null>(null);
  const [rCondition, setRCondition] = useState('');
  const [rDevice, setRDevice] = useState('');
  const [rNetwork, setRNetwork] = useState('');
  const [rDownload, setRDownload] = useState('');
  const [rUpload, setRUpload] = useState('');
  const [rPing, setRPing] = useState('');
  const [rJitter, setRJitter] = useState('');
  const [rLoss, setRLoss] = useState('');
  const [rPortalLoad, setRPortalLoad] = useState('');
  const [rLoginPrompts, setRLoginPrompts] = useState('');
  const [rExperience, setRExperience] = useState('');

  // Decision inline state
  const [decisionNotes, setDecisionNotes] = useState<Record<string, string>>({});
  const [nextBottlenecks, setNextBottlenecks] = useState<Record<string, string>>({});

  const loadState = async () => {
    try {
      setErrorBanner(null);
      const data = await safeJsonFetch<{ success: boolean } & BandwidthEnhanceStateResponse>(
        '/api/bandwidth-enhance/state'
      );
      if (!data.success) throw new Error('Failed to load Bandwidth Enhance skill state.');
      setState(data);
    } catch (err) {
      const msg = extractErrorMessage(err, 'Unable to load Bandwidth_Connection_Enhance.NeoXZ.EI state.');
      setErrorBanner(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadState();
  }, []);

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch (err) {
      notifyError('Clipboard Error', extractErrorMessage(err, 'Copy failed.'));
    }
  };

  const handleReverifySkill = async () => {
    setBusyAction('ingest');
    try {
      const data = await safeJsonFetch<{ success: boolean } & BandwidthEnhanceStateResponse>(
        '/api/bandwidth-enhance/ingest',
        { method: 'POST' }
      );
      setState(data);
      notifySuccess(
        'Skill Integrity Verified',
        `PDF & SKILL.md verified (${data.skill.sourcePdfSha256.slice(0, 12)}...). Recorded as Founder Attested.`
      );
    } catch (err) {
      notifyError('Skill Verification Failed', extractErrorMessage(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handleToggleOverride = async () => {
    if (!state) return;
    const nextActive = !state.founderOverrideActive;
    setBusyAction('override');
    try {
      const data = await safeJsonFetch<{ success: boolean } & BandwidthEnhanceStateResponse>(
        '/api/bandwidth-enhance/override',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            active: nextActive,
            reason: nextActive
              ? 'Founder manually halted autonomous enhancement cycles.'
              : 'Founder released override — Rule 1 baseline gate remains enforced.',
          }),
        }
      );
      setState(data);
      if (nextActive) {
        notifyWarning('Founder Override Engaged', 'Enhancement cycles halted on Founder command.');
      } else {
        notifySuccess('Founder Override Released', 'Rule 1 (Measure First, Enhance Second) remains active.');
      }
    } catch (err) {
      notifyError('Override Failed', extractErrorMessage(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveBaseline = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction('baseline');
    setErrorBanner(null);
    try {
      const networkMetrics: BandwidthMeasurementSnapshot = {
        downloadMbps: toOptNum(bDownload),
        uploadMbps: toOptNum(bUpload),
        pingMs: toOptNum(bPing),
        jitterMs: toOptNum(bJitter),
        packetLossPct: toOptNum(bLoss),
        portalLoadMs: toOptNum(bPortalLoad),
        loginPromptsCount: toOptNum(bLoginPrompts),
      };

      const data = await safeJsonFetch<{ success: boolean } & BandwidthEnhanceStateResponse>(
        '/api/bandwidth-enhance/baseline',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            source: bSource,
            condition: bCondition,
            device: bDevice,
            networkType: bNetwork,
            experienceWords: bExperience,
            identifiedBottleneck: bBottleneck,
            networkMetrics,
            dashboardSnapshot: {
              totalRequests: toOptNum(bTotalReq),
              computeUsagePct: toOptNum(bCompute),
              activeNodes: toOptNum(bActiveNodes),
              avgLatencyMs: toOptNum(bAvgLatency),
            },
            aiSimulationEval:
              bEvalDss.trim() || bEvalIndustry.trim()
                ? {
                    dssScore: toOptNum(bEvalDss),
                    industryScore: toOptNum(bEvalIndustry),
                    sourceLabel: 'Eval Screenshot (Kept Separate from Live)',
                  }
                : null,
          }),
        }
      );
      setState(data);
      setCBottleneckName(bBottleneck);
      setSubView('telemetry');
      setShowCycleForm(true);
      notifySuccess('Baseline Recorded', 'Measured baseline saved without inventing missing metrics.');
      setBDownload('');
      setBUpload('');
      setBPing('');
      setBJitter('');
      setBLoss('');
      setBPortalLoad('');
      setBLoginPrompts('');
    } catch (err) {
      const msg = extractErrorMessage(err);
      setErrorBanner(msg);
      notifyError('Baseline Rejected', msg);
    } finally {
      setBusyAction(null);
    }
  };

  const handleStartCycle = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction('cycle');
    setErrorBanner(null);
    try {
      const data = await safeJsonFetch<{ success: boolean } & BandwidthEnhanceStateResponse>(
        '/api/bandwidth-enhance/cycles',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            baselineId: state?.baselines[0]?.baselineId,
            methodId: cMethodId,
            bottleneckName: cBottleneckName,
            bottleneckReason: cBottleneckReason,
            changeDescription: cChangeDesc,
          }),
        }
      );
      setState(data);
      setShowCycleForm(false);
      setCBottleneckReason('');
      setCChangeDesc('');
      notifySuccess('Enhancement Cycle Started', 'Re-measure under the exact same condition before claiming improvement.');
    } catch (err) {
      const msg = extractErrorMessage(err);
      setErrorBanner(msg);
      notifyError('Cycle Blocked', msg);
    } finally {
      setBusyAction(null);
    }
  };

  const openRemeasure = (cycle: BandwidthEnhancementCycle) => {
    setActiveRemeasureId(cycle.cycleId);
    setRCondition(cycle.baselineCondition);
    setRDevice(cycle.baselineDevice);
    setRNetwork(cycle.baselineNetworkType);
    setRDownload('');
    setRUpload('');
    setRPing('');
    setRJitter('');
    setRLoss('');
    setRPortalLoad('');
    setRLoginPrompts('');
    setRExperience('');
  };

  const handleSubmitRemeasure = async (e: React.FormEvent, cycleId: string) => {
    e.preventDefault();
    setBusyAction(`remeasure-${cycleId}`);
    setErrorBanner(null);
    try {
      const data = await safeJsonFetch<{ success: boolean } & BandwidthEnhanceStateResponse>(
        `/api/bandwidth-enhance/cycles/${encodeURIComponent(cycleId)}/remeasure`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            afterCondition: rCondition,
            afterDevice: rDevice,
            afterNetworkType: rNetwork,
            afterExperience: rExperience,
            afterMetrics: {
              downloadMbps: toOptNum(rDownload),
              uploadMbps: toOptNum(rUpload),
              pingMs: toOptNum(rPing),
              jitterMs: toOptNum(rJitter),
              packetLossPct: toOptNum(rLoss),
              portalLoadMs: toOptNum(rPortalLoad),
              loginPromptsCount: toOptNum(rLoginPrompts),
            },
          }),
        }
      );
      setState(data);
      setActiveRemeasureId(null);
      notifySuccess('Re-Measurement Recorded', 'Side-by-side Baseline vs After deltas computed.');
    } catch (err) {
      const msg = extractErrorMessage(err);
      setErrorBanner(msg);
      notifyError('Re-Measurement Rejected', msg);
    } finally {
      setBusyAction(null);
    }
  };

  const handleDecision = async (cycleId: string, decision: 'KEPT' | 'REVERTED') => {
    setBusyAction(`decide-${cycleId}`);
    setErrorBanner(null);
    try {
      const data = await safeJsonFetch<{ success: boolean } & BandwidthEnhanceStateResponse>(
        `/api/bandwidth-enhance/cycles/${encodeURIComponent(cycleId)}/decide`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            decision,
            reason: decisionNotes[cycleId] || '',
            nextBottleneck: nextBottlenecks[cycleId] || '',
          }),
        }
      );
      setState(data);
      notifySuccess(
        decision === 'KEPT' ? 'Enhancement Kept' : 'Enhancement Reverted',
        decision === 'REVERTED' ? 'Did not enhance — reverted.' : 'Recorded with full audit trail.'
      );
    } catch (err) {
      const msg = extractErrorMessage(err);
      setErrorBanner(msg);
      notifyError('Decision Blocked', msg);
    } finally {
      setBusyAction(null);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto py-16 flex flex-col items-center justify-center gap-3 text-slate-400">
        <RefreshCw className="w-6 h-6 animate-spin text-cyan-400" />
        <p className="text-sm font-mono">Loading Bandwidth_Connection_Enhance.NeoXZ.EI...</p>
      </div>
    );
  }

  if (!state) {
    return (
      <div className="max-w-3xl mx-auto py-12 bg-slate-900 border border-rose-500/30 rounded-xl p-6 text-center space-y-3">
        <ShieldAlert className="w-7 h-7 text-rose-400 mx-auto" />
        <p className="text-sm text-rose-200">{errorBanner || 'Bandwidth Enhance skill state unavailable.'}</p>
        <button
          type="button"
          onClick={() => void loadState()}
          className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-white cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  const { skill } = state;

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-16 text-slate-100">
      {/* Header Panel */}
      <div className="bg-slate-900 border border-cyan-500/30 rounded-xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 font-semibold">
                <Waves className="w-3.5 h-3.5" />
                <span>SKILL INGESTED</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-amber-500/15 border border-amber-400/30 text-amber-200 font-semibold">
                <Lock className="w-3 h-3" />
                <span>{skill.attestationLabel}</span>
              </span>
              <span className="text-slate-400">·</span>
              <span className="text-slate-300">PDF {skill.pageCount} pages</span>
              <span className="text-slate-400">·</span>
              <span className={skill.sourcePdfVerified ? 'text-emerald-400' : 'text-rose-400'}>
                {skill.sourcePdfVerified ? 'PDF SHA-256 Checked' : 'PDF Missing'}
              </span>
            </div>

            <h1 className="text-2xl font-semibold tracking-tight text-white font-mono">
              {skill.displayName}
            </h1>
            <p className="text-sm text-slate-300 max-w-3xl leading-relaxed">
              {skill.principle} Depends on{' '}
              <span className="font-mono text-cyan-300">{skill.dependsOn}</span>.{' '}
              {skill.doNotSabotageMotto}
            </p>
            <p className="text-xs font-mono text-slate-400">
              Founder: <span className="text-slate-200">{skill.founder}</span> — {skill.attestationNote}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleToggleOverride()}
              disabled={busyAction === 'override'}
              className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-mono font-semibold inline-flex items-center gap-1.5 border transition-colors cursor-pointer disabled:opacity-50 ${
                state.founderOverrideActive
                  ? 'bg-rose-600 hover:bg-rose-500 text-white border-rose-400/40'
                  : 'bg-slate-800 hover:bg-slate-700 text-amber-200 border-amber-500/30'
              }`}
            >
              {state.founderOverrideActive ? (
                <>
                  <PlayCircle className="w-3.5 h-3.5" />
                  <span>Release Override</span>
                </>
              ) : (
                <>
                  <PauseCircle className="w-3.5 h-3.5" />
                  <span>Founder Override Stop</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => void handleReverifySkill()}
              disabled={busyAction === 'ingest'}
              className="min-h-[40px] px-3.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${busyAction === 'ingest' ? 'animate-spin' : ''}`} />
              <span>Verify Skill Digest</span>
            </button>

            <a
              href={skill.sourcePdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[40px] px-3.5 py-2 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5 text-cyan-400" />
              <span>Open PDF</span>
            </a>
          </div>
        </div>

        {/* Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-4 border-t border-slate-800 font-mono">
          <div className="bg-slate-950 border border-slate-800 rounded-lg p-3">
            <div className="text-[10px] uppercase text-slate-400">Rule 1 Gate</div>
            <div className={`text-sm font-semibold mt-1 ${state.hasMeasuredBaseline ? 'text-emerald-400' : 'text-amber-300'}`}>
              {state.hasMeasuredBaseline ? 'Baseline Recorded' : 'Not measured yet'}
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">Measure first, enhance second</div>
          </div>

          <div className="bg-slate-950 border border-slate-800 rounded-lg p-3">
            <div className="text-[10px] uppercase text-slate-400">Baselines / Cycles</div>
            <div className="text-sm font-semibold text-white mt-1 tabular-nums">
              {state.baselines.length} / {state.cycles.length}
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">Zero invented records</div>
          </div>

          <div className="bg-slate-950 border border-slate-800 rounded-lg p-3">
            <div className="text-[10px] uppercase text-slate-400">Source PDF SHA-256</div>
            <button
              type="button"
              onClick={() => void handleCopy(skill.sourcePdfSha256, 'pdf-sha')}
              className="text-xs text-cyan-300 hover:text-cyan-200 mt-1 inline-flex items-center gap-1 cursor-pointer"
            >
              <span>{skill.sourcePdfSha256.slice(0, 14)}...</span>
              {copiedKey === 'pdf-sha' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
            </button>
            <div className="text-[10px] text-slate-500 mt-0.5">{Math.round(skill.sourcePdfSizeBytes / 1024)} KB</div>
          </div>

          <div className="bg-slate-950 border border-slate-800 rounded-lg p-3">
            <div className="text-[10px] uppercase text-slate-400">Deployed SKILL.md</div>
            <div className={`text-xs font-semibold mt-1 truncate ${skill.deployedSkillVerified ? 'text-emerald-300' : 'text-rose-300'}`}>
              {skill.deployedSkillVerified ? 'Pinned in lockfile' : 'Not deployed'}
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5 truncate">{skill.deployedSkillPath}</div>
          </div>
        </div>
      </div>

      {/* Founder Override Warning */}
      {state.founderOverrideActive && (
        <div className="bg-rose-950/50 border border-rose-500/40 rounded-lg px-4 py-3 flex items-center gap-2.5 text-xs font-mono text-rose-200">
          <PauseCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>Founder Override is ACTIVE — autonomous enhancement cycles are halted until released.</span>
        </div>
      )}

      {errorBanner && (
        <div className="bg-rose-950/40 border border-rose-500/30 rounded-lg px-4 py-3 flex items-center justify-between gap-3 text-xs font-mono text-rose-200">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{errorBanner}</span>
          </div>
          <button type="button" onClick={() => setErrorBanner(null)} className="text-rose-300 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-3">
        {(
          [
            { id: 'telemetry', label: `Telemetry & Cycles (${state.cycles.length})`, icon: Activity },
            { id: 'baseline', label: 'Record Baseline (Step 1)', icon: Gauge },
            { id: 'methods', label: `6 Enhancement Methods`, icon: SlidersHorizontal },
            { id: 'rules', label: 'Workflow, Rules & Audit', icon: ShieldCheck },
          ] as Array<{ id: SubView; label: string; icon: React.ComponentType<{ className?: string }> }>
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setSubView(id)}
            className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              subView === id
                ? 'bg-cyan-600 text-white'
                : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{label}</span>
          </button>
        ))}
        {onNavigateToTab && (
          <button
            type="button"
            onClick={() => onNavigateToTab('do-not-sabotage')}
            className="min-h-[40px] ml-auto px-3.5 py-2 rounded-lg bg-emerald-950/50 hover:bg-emerald-900/50 border border-emerald-500/30 text-emerald-300 text-xs font-mono inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>DoNotSabotage Layer</span>
          </button>
        )}
      </div>

      {/* Sub-view 1: Telemetry & Enhancement Cycles */}
      {subView === 'telemetry' && (
        <div className="space-y-6">
          {!state.hasMeasuredBaseline ? (
            <div className="bg-slate-900 border border-amber-500/30 rounded-xl p-8 text-center space-y-4">
              <AlertTriangle className="w-8 h-8 text-amber-300 mx-auto" />
              <div className="space-y-1.5">
                <h2 className="text-lg font-semibold font-mono text-amber-200">
                  {state.gateMessage || 'Not measured — cannot enhance yet'}
                </h2>
                <p className="text-sm text-slate-300 max-w-xl mx-auto">
                  Rule 1 forbids inventing a baseline. Record your actual measurements from{' '}
                  <span className="font-mono text-cyan-300">{skill.dependsOn}</span> first, then pick ONE bottleneck
                  and ONE enhancement method to test under identical conditions.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSubView('baseline')}
                  className="min-h-[44px] px-5 py-2.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Record Measured Baseline</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSubView('methods')}
                  className="min-h-[44px] px-5 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium cursor-pointer"
                >
                  Review 6 Founder Methods
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Latest Recorded Baseline Card */}
              <div className="bg-slate-900 border border-emerald-500/30 rounded-xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-mono uppercase text-emerald-400">
                      Latest Measured Baseline · {state.baselines[0].source}
                    </span>
                    <h2 className="text-base font-semibold text-white font-mono">
                      {state.baselines[0].label} — {state.baselines[0].device} · {state.baselines[0].networkType}
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Condition: {state.baselines[0].condition} · Bottleneck:{' '}
                      <span className="text-amber-300">{state.baselines[0].identifiedBottleneck}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowCycleForm((v) => !v)}
                    disabled={state.founderOverrideActive}
                    className="min-h-[40px] px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{showCycleForm ? 'Close Cycle Form' : 'Start ONE Enhancement Cycle'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 text-xs font-mono">
                  {[
                    ['Download', fmtMetric(state.baselines[0].networkMetrics.downloadMbps, 'Mbps')],
                    ['Upload', fmtMetric(state.baselines[0].networkMetrics.uploadMbps, 'Mbps')],
                    ['Ping', fmtMetric(state.baselines[0].networkMetrics.pingMs, 'ms')],
                    ['Jitter', fmtMetric(state.baselines[0].networkMetrics.jitterMs, 'ms')],
                    ['Packet Loss', fmtMetric(state.baselines[0].networkMetrics.packetLossPct, '%')],
                    ['Portal Load', fmtMetric(state.baselines[0].networkMetrics.portalLoadMs, 'ms')],
                    ['Login Prompts', fmtMetric(state.baselines[0].networkMetrics.loginPromptsCount)],
                  ].map(([label, value]) => (
                    <div key={label} className="bg-slate-950 border border-slate-800 rounded-lg p-2.5">
                      <div className="text-[10px] text-slate-500 uppercase">{label}</div>
                      <div className="text-slate-100 mt-0.5">{value}</div>
                    </div>
                  ))}
                </div>

                {state.baselines[0].aiSimulationEval && (
                  <div className="bg-slate-950/70 border border-amber-500/20 rounded-lg px-3 py-2 text-[11px] font-mono text-amber-200 flex flex-wrap items-center justify-between gap-2">
                    <span>
                      AI Simulation Eval (KEPT SEPARATE FROM LIVE): DSS{' '}
                      {fmtMetric(state.baselines[0].aiSimulationEval.dssScore)} vs Industry{' '}
                      {fmtMetric(state.baselines[0].aiSimulationEval.industryScore)}
                    </span>
                    <span className="text-slate-400">{state.baselines[0].aiSimulationEval.sourceLabel}</span>
                  </div>
                )}
              </div>

              {/* Start ONE Enhancement Cycle Form */}
              {showCycleForm && (
                <form
                  onSubmit={(e) => void handleStartCycle(e)}
                  className="bg-slate-900 border border-cyan-500/30 rounded-xl p-5 space-y-4"
                >
                  <div className="space-y-1">
                    <h3 className="text-sm font-semibold font-mono text-cyan-300">
                      Steps 2 &amp; 3 — Pick ONE Bottleneck &amp; Apply ONE Method
                    </h3>
                    <p className="text-xs text-slate-400">
                      Only one change at a time. You must re-measure under the exact same condition before keeping or claiming improvement.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-mono text-slate-300 mb-1">Enhancement Method (ONE only)</label>
                      <select
                        value={cMethodId}
                        onChange={(e) => setCMethodId(e.target.value as BandwidthEnhanceMethodId)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                      >
                        {skill.methods.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.order}. {m.title}
                            {m.evalClaimOnly ? ' [Eval Claim Only]' : ''}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-mono text-slate-300 mb-1">Named Bottleneck (ONE only)</label>
                      <input
                        type="text"
                        required
                        value={cBottleneckName}
                        onChange={(e) => setCBottleneckName(e.target.value)}
                        placeholder="e.g. Repeated login prompts interrupting flow"
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-slate-300 mb-1">Why It Blocks Flow</label>
                    <input
                      type="text"
                      value={cBottleneckReason}
                      onChange={(e) => setCBottleneckReason(e.target.value)}
                      placeholder="Identified from baseline measurement (not guessed)"
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-slate-300 mb-1">Exact Single Change Applied</label>
                    <textarea
                      required
                      rows={3}
                      value={cChangeDesc}
                      onChange={(e) => setCChangeDesc(e.target.value)}
                      placeholder="Document the exact change — no silent changes."
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                    />
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowCycleForm(false)}
                      className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={busyAction === 'cycle'}
                      className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                      {busyAction === 'cycle' ? 'Recording...' : 'Apply & Log Cycle'}
                    </button>
                  </div>
                </form>
              )}

              {/* Cycle History & Side-by-Side Comparison */}
              <div className="space-y-4">
                {state.cycles.length === 0 ? (
                  <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 text-center text-xs font-mono text-slate-400">
                    No enhancement cycles started yet. Pick one bottleneck and click &ldquo;Start ONE Enhancement Cycle&rdquo;.
                  </div>
                ) : (
                  state.cycles.map((cycle) => (
                    <div
                      key={cycle.cycleId}
                      className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                            <span className="font-semibold text-white">{cycle.versionLabel}</span>
                            <span
                              className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${
                                cycle.status === 'KEPT'
                                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30'
                                  : cycle.status === 'REVERTED'
                                    ? 'bg-rose-500/15 text-rose-300 border-rose-400/30'
                                    : cycle.status === 'AWAITING_DECISION'
                                      ? 'bg-cyan-500/15 text-cyan-300 border-cyan-400/30'
                                      : 'bg-amber-500/15 text-amber-300 border-amber-400/30'
                              }`}
                            >
                              {cycle.status}
                            </span>
                            {cycle.conditionMatched !== null && (
                              <span
                                className={`px-2 py-0.5 rounded border text-[10px] ${
                                  cycle.conditionMatched
                                    ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                                    : 'bg-rose-500/10 text-rose-300 border-rose-500/30'
                                }`}
                              >
                                {cycle.conditionMatched ? 'Same Condition Verified' : 'Condition Mismatch'}
                              </span>
                            )}
                          </div>
                          <h3 className="text-sm font-semibold text-cyan-300">{cycle.methodTitle}</h3>
                          <p className="text-xs text-slate-300">
                            Bottleneck: <span className="text-white">{cycle.bottleneckName}</span> — {cycle.changeDescription}
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => void handleCopy(buildReportText(cycle), `rep-${cycle.cycleId}`)}
                            className="min-h-[36px] px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-mono text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            {copiedKey === `rep-${cycle.cycleId}` ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <ClipboardCheck className="w-3.5 h-3.5 text-cyan-400" />
                            )}
                            <span>Copy Report</span>
                          </button>

                          {cycle.status === 'PENDING_REMEASURE' && (
                            <button
                              type="button"
                              onClick={() => openRemeasure(cycle)}
                              className="min-h-[36px] px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white cursor-pointer"
                            >
                              Step 4: Re-Measure
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Re-measure Form */}
                      {activeRemeasureId === cycle.cycleId && (
                        <form
                          onSubmit={(e) => void handleSubmitRemeasure(e, cycle.cycleId)}
                          className="bg-slate-950 border border-cyan-500/30 rounded-lg p-4 space-y-3"
                        >
                          <div className="text-xs font-mono text-cyan-300 font-semibold">
                            Step 4 — Re-Measure in EXACT Same Condition (no silent keep)
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            <input
                              type="text"
                              required
                              value={rCondition}
                              onChange={(e) => setRCondition(e.target.value)}
                              placeholder="Same room, floor, closed door"
                              className="bg-slate-900 border border-slate-800 rounded px-3 py-2 text-xs text-white"
                            />
                            <input
                              type="text"
                              required
                              value={rDevice}
                              onChange={(e) => setRDevice(e.target.value)}
                              placeholder="Same device"
                              className="bg-slate-900 border border-slate-800 rounded px-3 py-2 text-xs text-white"
                            />
                            <input
                              type="text"
                              required
                              value={rNetwork}
                              onChange={(e) => setRNetwork(e.target.value)}
                              placeholder="Same network (e.g. 4G no wifi)"
                              className="bg-slate-900 border border-slate-800 rounded px-3 py-2 text-xs text-white"
                            />
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                            <input type="number" step="any" value={rDownload} onChange={(e) => setRDownload(e.target.value)} placeholder="Down Mbps" className="bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-white" />
                            <input type="number" step="any" value={rUpload} onChange={(e) => setRUpload(e.target.value)} placeholder="Up Mbps" className="bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-white" />
                            <input type="number" step="any" value={rPing} onChange={(e) => setRPing(e.target.value)} placeholder="Ping ms" className="bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-white" />
                            <input type="number" step="any" value={rJitter} onChange={(e) => setRJitter(e.target.value)} placeholder="Jitter ms" className="bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-white" />
                            <input type="number" step="any" value={rLoss} onChange={(e) => setRLoss(e.target.value)} placeholder="Loss %" className="bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-white" />
                            <input type="number" step="any" value={rPortalLoad} onChange={(e) => setRPortalLoad(e.target.value)} placeholder="Load ms" className="bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-white" />
                            <input type="number" step="any" value={rLoginPrompts} onChange={(e) => setRLoginPrompts(e.target.value)} placeholder="Logins" className="bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-white" />
                          </div>
                          <input
                            type="text"
                            value={rExperience}
                            onChange={(e) => setRExperience(e.target.value)}
                            placeholder="User experience words after (e.g. still fast, crisp, no lags, no re-login)"
                            className="w-full bg-slate-900 border border-slate-800 rounded px-3 py-2 text-xs text-white"
                          />
                          <div className="flex justify-end gap-2">
                            <button type="button" onClick={() => setActiveRemeasureId(null)} className="px-3 py-1.5 rounded bg-slate-800 text-xs text-slate-300 cursor-pointer">Cancel</button>
                            <button type="submit" disabled={busyAction === `remeasure-${cycle.cycleId}`} className="px-4 py-1.5 rounded bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white cursor-pointer">Save Re-Measurement</button>
                          </div>
                        </form>
                      )}

                      {/* Side-by-side Deltas */}
                      {cycle.deltas.length > 0 && (
                        <div className="overflow-x-auto">
                          <table className="w-full text-xs font-mono border-collapse">
                            <thead>
                              <tr className="text-slate-400 border-b border-slate-800 text-left">
                                <th className="py-2 pr-4">Metric</th>
                                <th className="py-2 pr-4">Before ({cycle.baselineLabel})</th>
                                <th className="py-2 pr-4">After</th>
                                <th className="py-2 pr-4">Delta</th>
                                <th className="py-2">Outcome</th>
                              </tr>
                            </thead>
                            <tbody>
                              {cycle.deltas.map((d) => (
                                <tr key={d.field} className="border-b border-slate-800/60">
                                  <td className="py-2 pr-4 text-slate-200">{d.label}</td>
                                  <td className="py-2 pr-4 text-slate-300">{fmtMetric(d.before, d.unit)}</td>
                                  <td className="py-2 pr-4 text-slate-100">{fmtMetric(d.after, d.unit)}</td>
                                  <td className="py-2 pr-4">
                                    {d.delta === null ? '—' : `${d.delta > 0 ? '+' : ''}${d.delta} ${d.unit}`}
                                  </td>
                                  <td className="py-2">
                                    <span
                                      className={
                                        d.direction === 'IMPROVED'
                                          ? 'text-emerald-400'
                                          : d.direction === 'REGRESSED'
                                            ? 'text-rose-400'
                                            : 'text-slate-400'
                                      }
                                    >
                                      {d.direction}
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}

                      {/* Keep / Revert Decision Controls */}
                      {cycle.status === 'AWAITING_DECISION' && (
                        <div className="bg-slate-950 border border-slate-800 rounded-lg p-3.5 space-y-3">
                          <div className="text-xs font-mono text-slate-300">
                            Step 6 — Decide Keep or Revert (failed changes are never silently kept)
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <input
                              type="text"
                              value={decisionNotes[cycle.cycleId] || ''}
                              onChange={(e) => setDecisionNotes((p) => ({ ...p, [cycle.cycleId]: e.target.value }))}
                              placeholder="Reason for Keep or Revert..."
                              className="bg-slate-900 border border-slate-800 rounded px-3 py-2 text-xs text-white"
                            />
                            <input
                              type="text"
                              value={nextBottlenecks[cycle.cycleId] || ''}
                              onChange={(e) => setNextBottlenecks((p) => ({ ...p, [cycle.cycleId]: e.target.value }))}
                              placeholder="Next bottleneck (optional, e.g. redundant messaging tiers)"
                              className="bg-slate-900 border border-slate-800 rounded px-3 py-2 text-xs text-white"
                            />
                          </div>
                          <div className="flex flex-wrap justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => void handleDecision(cycle.cycleId, 'REVERTED')}
                              disabled={busyAction === `decide-${cycle.cycleId}`}
                              className="min-h-[36px] px-4 py-1.5 rounded-lg bg-rose-700 hover:bg-rose-600 text-xs font-semibold text-white cursor-pointer"
                            >
                              Did Not Enhance — Revert
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDecision(cycle.cycleId, 'KEPT')}
                              disabled={busyAction === `decide-${cycle.cycleId}` || cycle.conditionMatched === false}
                              className="min-h-[36px] px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white cursor-pointer disabled:opacity-40"
                            >
                              Keep as {cycle.versionLabel}
                            </button>
                          </div>
                        </div>
                      )}

                      {cycle.decisionReason && (
                        <div className="text-xs font-mono text-slate-300 bg-slate-950/70 border border-slate-800 rounded-lg px-3 py-2">
                          Decision: <span className="text-white">{cycle.decisionReason}</span>
                          {cycle.nextBottleneck && (
                            <span className="text-cyan-300"> · Next: {cycle.nextBottleneck}</span>
                          )}
                        </div>
                      )}

                      <div className="text-[11px] font-mono text-amber-200/80">
                        {cycle.evalVsLiveSeparationNote}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Sub-view 2: Record Measured Baseline */}
      {subView === 'baseline' && (
        <form
          onSubmit={(e) => void handleSaveBaseline(e)}
          className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-5"
        >
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-white font-mono">
              Step 1 — Record Analyzer Baseline (Never Invented)
            </h2>
            <p className="text-xs text-slate-400">
              Leave any metric blank if it was not measured. Do not include account numbers, API keys, secrets, IP addresses, or precise location coordinates.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-mono text-slate-300 mb-1">Source</label>
              <input
                type="text"
                value={bSource}
                onChange={(e) => setBSource(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-mono text-slate-300 mb-1">Device (required)</label>
              <input
                type="text"
                required
                value={bDevice}
                onChange={(e) => setBDevice(e.target.value)}
                placeholder="As stated (e.g. Android Phone)"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500"
              />
            </div>
            <div>
              <label className="block text-xs font-mono text-slate-300 mb-1">Condition (required)</label>
              <input
                type="text"
                required
                value={bCondition}
                onChange={(e) => setBCondition(e.target.value)}
                placeholder="e.g. Inside room, 2nd floor, house has 3rd floor, room closed"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500"
              />
            </div>
            <div>
              <label className="block text-xs font-mono text-slate-300 mb-1">Network Type (required)</label>
              <input
                type="text"
                required
                value={bNetwork}
                onChange={(e) => setBNetwork(e.target.value)}
                placeholder="e.g. Phone data, 4G, no wifi"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-mono text-cyan-300 uppercase">
              1. Measured Network &amp; Flow Numbers (enter at least one)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
              <input type="number" step="any" value={bDownload} onChange={(e) => setBDownload(e.target.value)} placeholder="Download Mbps" className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500" />
              <input type="number" step="any" value={bUpload} onChange={(e) => setBUpload(e.target.value)} placeholder="Upload Mbps" className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500" />
              <input type="number" step="any" value={bPing} onChange={(e) => setBPing(e.target.value)} placeholder="Ping ms" className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500" />
              <input type="number" step="any" value={bJitter} onChange={(e) => setBJitter(e.target.value)} placeholder="Jitter ms" className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500" />
              <input type="number" step="any" value={bLoss} onChange={(e) => setBLoss(e.target.value)} placeholder="Packet Loss %" className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500" />
              <input type="number" step="any" value={bPortalLoad} onChange={(e) => setBPortalLoad(e.target.value)} placeholder="Portal Load ms" className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500" />
              <input type="number" step="any" value={bLoginPrompts} onChange={(e) => setBLoginPrompts(e.target.value)} placeholder="Login Prompts" className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500" />
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-mono text-slate-300 uppercase">
              4. Dashboard Snapshot (optional — exact as shown)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <input type="number" step="any" value={bTotalReq} onChange={(e) => setBTotalReq(e.target.value)} placeholder="Total Requests" className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500" />
              <input type="number" step="any" value={bCompute} onChange={(e) => setBCompute(e.target.value)} placeholder="Compute Usage %" className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500" />
              <input type="number" step="any" value={bActiveNodes} onChange={(e) => setBActiveNodes(e.target.value)} placeholder="Active Nodes" className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500" />
              <input type="number" step="any" value={bAvgLatency} onChange={(e) => setBAvgLatency(e.target.value)} placeholder="Avg Latency ms" className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500" />
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-mono text-amber-300 uppercase">
              5. AI Simulation Eval (optional — strictly separated from live numbers)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input type="number" step="any" value={bEvalDss} onChange={(e) => setBEvalDss(e.target.value)} placeholder="DSS Score (eval screenshot)" className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500" />
              <input type="number" step="any" value={bEvalIndustry} onChange={(e) => setBEvalIndustry(e.target.value)} placeholder="Industry Score (eval screenshot)" className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-mono text-slate-300 mb-1">6. User Experience Words</label>
              <input
                type="text"
                value={bExperience}
                onChange={(e) => setBExperience(e.target.value)}
                placeholder="e.g. fast / crisp / no lags"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500"
              />
            </div>
            <div>
              <label className="block text-xs font-mono text-slate-300 mb-1">7. Identified Bottleneck (required)</label>
              <input
                type="text"
                required
                value={bBottleneck}
                onChange={(e) => setBBottleneck(e.target.value)}
                placeholder="e.g. Login loop, OTP wait, redundant messaging, packet bloat"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={busyAction === 'baseline'}
              className="min-h-[44px] px-5 py-2.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              {busyAction === 'baseline' ? 'Saving Baseline...' : 'Save Measured Baseline'}
            </button>
          </div>
        </form>
      )}

      {/* Sub-view 3: 6 Enhancement Methods */}
      {subView === 'methods' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {skill.methods.map((method) => (
            <div
              key={method.id}
              className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-mono text-cyan-400">
                      Method {method.order} · {method.sourceDoc}
                    </div>
                    <h3 className="text-base font-semibold text-white mt-0.5">{method.title}</h3>
                  </div>
                  {method.evalClaimOnly ? (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/15 text-amber-200 border border-amber-400/30 shrink-0">
                      EVAL CLAIM ONLY
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-200 border border-cyan-400/30 shrink-0">
                      FOUNDER METHOD
                    </span>
                  )}
                </div>

                <ul className="space-y-1.5 text-xs text-slate-300">
                  {method.bullets.map((b, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>

                {method.evalClaimNote && (
                  <div className="bg-amber-950/30 border border-amber-500/20 rounded-lg px-3 py-2 text-[11px] font-mono text-amber-200">
                    {method.evalClaimNote}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-800 text-xs font-mono text-slate-400">
                Result to measure: <span className="text-emerald-300">{method.resultToMeasure}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Sub-view 4: Workflow, Do Not Sabotage Rules & Audit Trail */}
      {subView === 'rules' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 space-y-6">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
              <h2 className="text-sm font-semibold text-white font-mono flex items-center gap-2">
                <Activity className="w-4 h-4 text-cyan-400" />
                <span>7-Step Enhancement Workflow</span>
              </h2>
              <ol className="space-y-2 text-xs">
                {skill.workflowSteps.map((s) => (
                  <li key={s.step} className="bg-slate-950 border border-slate-800 rounded-lg p-3">
                    <div className="font-mono text-cyan-300 font-semibold">
                      Step {s.step} — {s.title}
                    </div>
                    <div className="text-slate-300 mt-0.5">{s.detail}</div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
              <h2 className="text-sm font-semibold text-white font-mono flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-emerald-400" />
                <span>Integration Scope</span>
              </h2>
              <ul className="space-y-2 text-xs text-slate-300">
                {skill.integrationTargets.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2 bg-slate-950 border border-slate-800 rounded-lg p-2.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-6">
            <div className="bg-slate-900 border border-emerald-500/20 rounded-xl p-5 space-y-3">
              <h2 className="text-sm font-semibold text-white font-mono flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Do Not Sabotage — Enhance Rules</span>
              </h2>
              <ul className="space-y-2 text-xs text-slate-200">
                {skill.doNotSabotageRules.map((rule, idx) => (
                  <li key={idx} className="flex items-start gap-2 bg-slate-950 border border-slate-800 rounded-lg p-2.5">
                    <Lock className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" />
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
              <h2 className="text-sm font-semibold text-white font-mono flex items-center gap-2">
                <History className="w-4 h-4 text-cyan-400" />
                <span>No-Silent-Change Audit Trail</span>
              </h2>
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {state.auditTrail.map((entry) => (
                  <div key={entry.auditId} className="bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono">
                      <span className="text-cyan-300 font-semibold">{entry.action}</span>
                      <span className="text-[10px] text-slate-500">{new Date(entry.timestamp).toLocaleString()}</span>
                    </div>
                    <div className="text-slate-200">{entry.whatChanged}</div>
                    <div className="text-[11px] text-slate-400">
                      Why: {entry.why} · Approved by: <span className="font-mono text-emerald-300">{entry.approvedBy}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
