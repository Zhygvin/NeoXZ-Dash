import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Check,
  CheckCircle,
  Copy,
  Database,
  ExternalLink,
  Layers,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  Sliders,
  Sparkles,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  SithLoveCollabFocus,
  SithLoveCollaborationRecord,
  SithLoveModuleCategory,
  SithLoveStateResponse,
} from '../types/sithLove';

interface SithLoveDashboardTabProps {
  token?: string;
  onNavigateToTab?: (tab: string) => void;
}

type SithLoveSubView = 'overview' | 'modules' | 'collaborate' | 'artifact';

interface FirestoreSithLoveSnapshotDoc {
  snapshotId: string;
  artifactUuid: string;
  assetId: string;
  displayTitle: string;
  aliasTitle: string;
  servedVersion: number;
  sourceMode: 'LIVE_META_AI' | 'CANONICAL_CACHE';
  requestsPerSec: number;
  computeLoadPct: number;
  activeNodes: number;
  latencyMs: number;
  healthyModules: number;
  sovereignChecksum: string;
  enforcedBy: string;
  capturedAt: string;
}

const COLLAB_FOCUS_OPTIONS: Array<{ id: SithLoveCollabFocus; label: string }> = [
  { id: 'telemetry_integration', label: 'Telemetry Mesh & Alerts' },
  { id: 'governance_automation', label: 'Firestore & Governance' },
  { id: 'security_hardening', label: 'Single-Principal Hardening' },
  { id: 'ui_ux_unification', label: 'Admin Dashboard Unification' },
];

const MODULE_CATEGORIES: Array<'ALL' | SithLoveModuleCategory> = [
  'ALL',
  'Telemetry',
  'Governance',
  'Security',
  'Automation',
];

function isSafeMetaShareUrl(url?: string): boolean {
  if (!url) return false;
  return /^https:\/\/(www\.)?meta\.ai\/share\/a\/[0-9a-f-]{36}$/i.test(url.trim());
}

export const SithLoveDashboardTab: React.FC<SithLoveDashboardTabProps> = ({
  token,
  onNavigateToTab,
}) => {
  const [subView, setSubView] = useState<SithLoveSubView>('overview');
  const [state, setState] = useState<SithLoveStateResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [ingesting, setIngesting] = useState<boolean>(false);
  const [savingConfig, setSavingConfig] = useState<boolean>(false);
  const [togglingModuleId, setTogglingModuleId] = useState<string | null>(null);
  const [savingSnapshot, setSavingSnapshot] = useState<boolean>(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // Module filters
  const [moduleCategory, setModuleCategory] = useState<'ALL' | SithLoveModuleCategory>('ALL');
  const [moduleSearch, setModuleSearch] = useState<string>('');

  // Threshold form state
  const [maxLatencyMs, setMaxLatencyMs] = useState<number>(250);
  const [maxComputePct, setMaxComputePct] = useState<number>(85);
  const [autoSyncSnapshots, setAutoSyncSnapshots] = useState<boolean>(true);
  const [realtimeWebSocketPush, setRealtimeWebSocketPush] = useState<boolean>(true);

  // Gemini 4 Collaboration state
  const [collabFocus, setCollabFocus] = useState<SithLoveCollabFocus>('telemetry_integration');
  const [collabPrompt, setCollabPrompt] = useState<string>(
    'Integrate the Meta AI Neoxz Telemetry Dashboard (Live Admin Dashboard, artifact c79a406a-b8ff-477d-ba2e-54d163b04c3b) cleanly with live WebSocket alert thresholds, Vertex AI runtime telemetry, and immutable Firestore audit snapshots.'
  );
  const [collaborating, setCollaborating] = useState<boolean>(false);
  const [collabError, setCollabError] = useState<string | null>(null);
  const [latestCollab, setLatestCollab] = useState<SithLoveCollaborationRecord | null>(null);

  // Firestore real-time history
  const [firestoreSnapshots, setFirestoreSnapshots] = useState<FirestoreSithLoveSnapshotDoc[]>([]);
  const [firestoreCollaborations, setFirestoreCollaborations] = useState<SithLoveCollaborationRecord[]>([]);

  const authHeaders = useMemo<Record<string, string>>(() => {
    const headers: Record<string, string> = {};
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    return headers;
  }, [token]);

  const loadState = async () => {
    try {
      setErrorBanner(null);
      const res = await fetch('/api/sith-love/state', { headers: authHeaders });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to load Live Admin Dashboard telemetry state.');
      }
      const next: SithLoveStateResponse = data.state;
      setState(next);
      setMaxLatencyMs(next.alertConfig.maxLatencyMs);
      setMaxComputePct(next.alertConfig.maxComputePct);
      setAutoSyncSnapshots(next.alertConfig.autoSyncSnapshots);
      setRealtimeWebSocketPush(next.alertConfig.realtimeWebSocketPush);
      if (next.collaborations.length > 0 && !latestCollab) {
        setLatestCollab(next.collaborations[0]);
      }
    } catch (err: any) {
      setErrorBanner(err?.message || 'Unable to reach Live Admin Dashboard backend.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadState();
  }, []);

  useEffect(() => {
    if (!auth.currentUser) return;

    const snapQ = query(
      collection(db, 'sithLoveSnapshots'),
      where('enforcedBy', '==', 'neilbalog07@gmail.com'),
      orderBy('capturedAt', 'desc'),
      limit(8)
    );
    const unsubSnaps = onSnapshot(
      snapQ,
      (snap) => {
        setFirestoreSnapshots(snap.docs.map((d) => d.data() as FirestoreSithLoveSnapshotDoc));
      },
      (err) => handleFirestoreError(err, OperationType.GET, 'sithLoveSnapshots')
    );

    const collabQ = query(
      collection(db, 'sithLoveCollaborations'),
      where('enforcedBy', '==', 'neilbalog07@gmail.com'),
      orderBy('createdAt', 'desc'),
      limit(8)
    );
    const unsubCollabs = onSnapshot(
      collabQ,
      (snap) => {
        setFirestoreCollaborations(snap.docs.map((d) => d.data() as SithLoveCollaborationRecord));
      },
      (err) => handleFirestoreError(err, OperationType.GET, 'sithLoveCollaborations')
    );

    return () => {
      unsubSnaps();
      unsubCollabs();
    };
  }, []);

  const handleCopy = (value: string, key: string) => {
    navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleIngestArtifact = async () => {
    setIngesting(true);
    setErrorBanner(null);
    setStatusNotice(null);
    try {
      const res = await fetch('/api/sith-love/ingest', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
        },
        body: JSON.stringify({
          shareUrl: state?.artifact.shareUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to re-ingest Meta AI share artifact.');
      }
      setState(data.state);
      setStatusNotice(
        `Ingested '${data.artifact.displayTitle}' (v${data.artifact.servedVersion}) via ${data.artifact.sourceMode}.`
      );
      setTimeout(() => setStatusNotice(null), 4500);
    } catch (err: any) {
      setErrorBanner(err?.message || 'Error while re-ingesting Meta AI artifact.');
    } finally {
      setIngesting(false);
    }
  };

  const handleSaveThresholds = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    setErrorBanner(null);
    setStatusNotice(null);
    try {
      const clampedLatency = Math.max(50, Math.min(5000, Math.round(Number(maxLatencyMs) || 250)));
      const clampedCompute = Math.max(40, Math.min(99, Math.round(Number(maxComputePct) || 85)));
      const res = await fetch('/api/sith-love/config', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
        },
        body: JSON.stringify({
          maxLatencyMs: clampedLatency,
          maxComputePct: clampedCompute,
          autoSyncSnapshots,
          realtimeWebSocketPush,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to save telemetry thresholds.');
      }
      setState(data.state);
      setStatusNotice('Telemetry alert thresholds saved.');
      setTimeout(() => setStatusNotice(null), 4000);
    } catch (err: any) {
      setErrorBanner(err?.message || 'Unable to save alert configuration.');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleToggleModule = async (moduleId: string) => {
    setTogglingModuleId(moduleId);
    setErrorBanner(null);
    try {
      const res = await fetch('/api/sith-love/config', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
        },
        body: JSON.stringify({ toggleModuleId: moduleId }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to toggle module state.');
      }
      setState(data.state);
    } catch (err: any) {
      setErrorBanner(err?.message || 'Unable to update module status.');
    } finally {
      setTogglingModuleId(null);
    }
  };

  const handleSaveSnapshot = async () => {
    if (!state) return;
    setSavingSnapshot(true);
    setErrorBanner(null);
    setStatusNotice(null);
    try {
      const snapshotId = `sith_snap_${Date.now().toString(36)}`;
      const payload: FirestoreSithLoveSnapshotDoc = {
        snapshotId: snapshotId.slice(0, 128),
        artifactUuid: state.artifact.artifactUuid.slice(0, 64),
        assetId: state.artifact.assetId.slice(0, 64),
        displayTitle: state.artifact.displayTitle.slice(0, 160),
        aliasTitle: state.artifact.aliasTitle.slice(0, 160),
        servedVersion: Math.max(1, Math.min(10000, Math.round(state.artifact.servedVersion))),
        sourceMode:
          state.artifact.sourceMode === 'LIVE_META_AI' ? 'LIVE_META_AI' : 'CANONICAL_CACHE',
        requestsPerSec: Math.max(0, Math.round(state.telemetry.requestsPerSec)),
        computeLoadPct: Math.max(0, Math.min(100, Math.round(state.telemetry.computeLoadPct))),
        activeNodes: Math.max(0, Math.round(state.telemetry.activeNodes)),
        latencyMs: Math.max(0, Math.round(state.telemetry.latencyMs)),
        healthyModules: Math.max(0, Math.round(state.telemetry.healthyModules)),
        sovereignChecksum: state.artifact.sovereignChecksum.slice(0, 128),
        enforcedBy: 'neilbalog07@gmail.com',
        capturedAt: new Date().toISOString(),
      };

      if (!auth.currentUser) {
        setStatusNotice(
          'Sign in with Google Auth to write immutable snapshots directly into Firestore.'
        );
        setTimeout(() => setStatusNotice(null), 4500);
        return;
      }

      await setDoc(doc(db, 'sithLoveSnapshots', payload.snapshotId), payload);
      setStatusNotice(`Saved snapshot ${payload.snapshotId} to Firestore.`);
      setTimeout(() => setStatusNotice(null), 4500);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'sithLoveSnapshots');
    } finally {
      setSavingSnapshot(false);
    }
  };

  const handleCollaborate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!collabPrompt.trim()) return;
    setCollaborating(true);
    setCollabError(null);
    try {
      const res = await fetch('/api/sith-love/collaborate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
        },
        body: JSON.stringify({
          focusArea: collabFocus,
          prompt: collabPrompt.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Gemini 4 Hydrogen collaboration failed.');
      }

      const collab: SithLoveCollaborationRecord = data.collaboration;
      setLatestCollab(collab);
      setState(data.state);

      if (auth.currentUser) {
        try {
          await setDoc(doc(db, 'sithLoveCollaborations', collab.collabId), {
            ...collab,
            prompt: collab.prompt.slice(0, 2048),
            summary: collab.summary.slice(0, 4096),
            integrationPlan: collab.integrationPlan.map((s) => s.slice(0, 480)).slice(0, 12),
            telemetryOptimizations: collab.telemetryOptimizations
              .map((s) => s.slice(0, 480))
              .slice(0, 12),
            securityGuardrails: collab.securityGuardrails.map((s) => s.slice(0, 480)).slice(0, 12),
            recommendedNextAction: collab.recommendedNextAction.slice(0, 1024),
          });
        } catch (fsErr) {
          handleFirestoreError(fsErr, OperationType.WRITE, 'sithLoveCollaborations');
        }
      }
    } catch (err: any) {
      setCollabError(err?.message || 'Unable to run Gemini 4 Hydrogen collaboration.');
    } finally {
      setCollaborating(false);
    }
  };

  const filteredModules = useMemo(() => {
    if (!state) return [];
    const q = moduleSearch.trim().toLowerCase();
    return state.modules.filter((m) => {
      const catOk = moduleCategory === 'ALL' || m.category === moduleCategory;
      const searchOk =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q);
      return catOk && searchOk;
    });
  }, [state, moduleCategory, moduleSearch]);

  if (loading && !state) {
    return (
      <div className="space-y-4 p-6 bg-slate-900/60 border border-white/10 rounded-xl animate-pulse">
        <div className="h-6 w-72 bg-white/10 rounded" />
        <div className="h-4 w-96 bg-white/5 rounded" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-24 bg-white/5 border border-white/10 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Header Surface */}
      <div className="bg-slate-900/70 border border-white/10 rounded-xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <h2 className="text-xl font-semibold text-white tracking-tight">
              {state?.artifact.aliasTitle || 'Live Admin Dashboard'} ·{' '}
              {state?.artifact.displayTitle || 'Neoxz Telemetry Dashboard'}
            </h2>
            <p className="text-xs text-slate-400 font-mono truncate">
              Artifact {state?.artifact.artifactUuid} · Asset {state?.artifact.assetId} ·{' '}
              {state?.artifact.artifactType} v{state?.artifact.servedVersion} ·{' '}
              {state?.artifact.sourceMode === 'LIVE_META_AI'
                ? 'Live Meta AI Verified'
                : 'Canonical Snapshot'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={loadState}
              disabled={loading}
              className="px-3.5 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-mono text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh Telemetry</span>
            </button>

            <button
              type="button"
              onClick={handleIngestArtifact}
              disabled={ingesting}
              className="px-3.5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs font-mono flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${ingesting ? 'animate-spin' : ''}`} />
              <span>{ingesting ? 'Ingesting...' : 'Re-Ingest Meta AI Share'}</span>
            </button>

            <button
              type="button"
              onClick={handleSaveSnapshot}
              disabled={savingSnapshot || !state}
              className="px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs font-mono flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{savingSnapshot ? 'Saving...' : 'Save Snapshot'}</span>
            </button>
          </div>
        </div>

        {/* Sub-view segmented tabs */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-black/40 border border-white/10 rounded-lg w-fit">
          {(
            [
              ['overview', 'Overview & Telemetry'],
              ['modules', 'Integrated Modules'],
              ['collaborate', 'Gemini 4 Collaboration'],
              ['artifact', 'Artifact Provenance'],
            ] as Array<[SithLoveSubView, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubView(id)}
              className={`px-3.5 py-1.5 rounded-md text-xs font-mono transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                subView === id
                  ? 'bg-white text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {errorBanner && (
          <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs font-mono text-rose-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{errorBanner}</span>
          </div>
        )}

        {statusNotice && (
          <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs font-mono text-emerald-300 flex items-center gap-2">
            <CheckCircle className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{statusNotice}</span>
          </div>
        )}
      </div>

      {/* VIEW 1: OVERVIEW & TELEMETRY */}
      {subView === 'overview' && state && (
        <div className="space-y-6">
          {/* 4-column KPI strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-slate-900/60 border border-white/10 rounded-xl p-5 space-y-1">
              <span className="text-xs text-slate-400">Requests per Second</span>
              <div className="text-2xl font-bold text-white font-mono tabular-nums">
                {state.telemetry.requestsPerSec.toLocaleString()} req/s
              </div>
              <span className="text-xs text-slate-400 font-mono tabular-nums">
                {state.telemetry.throughputMbps} MB/s aggregate
              </span>
            </div>

            <div className="bg-slate-900/60 border border-white/10 rounded-xl p-5 space-y-1">
              <span className="text-xs text-slate-400">Compute Load</span>
              <div className="text-2xl font-bold text-white font-mono tabular-nums">
                {state.telemetry.computeLoadPct}%
              </div>
              <span className="text-xs text-slate-400 font-mono tabular-nums">
                {state.telemetry.computeLoadPct > state.alertConfig.maxComputePct
                  ? `Exceeds ceiling (${state.alertConfig.maxComputePct}%)`
                  : `Nominal (ceiling ${state.alertConfig.maxComputePct}%)`}
              </span>
            </div>

            <div className="bg-slate-900/60 border border-white/10 rounded-xl p-5 space-y-1">
              <span className="text-xs text-slate-400">Active Nodes & Modules</span>
              <div className="text-2xl font-bold text-white font-mono tabular-nums">
                {state.telemetry.activeNodes} / {state.telemetry.healthyModules} active
              </div>
              <span className="text-xs text-slate-400 font-mono tabular-nums">
                {state.telemetry.totalModules} integrated controls
              </span>
            </div>

            <div className="bg-slate-900/60 border border-white/10 rounded-xl p-5 space-y-1">
              <span className="text-xs text-slate-400">Pipeline Latency</span>
              <div className="text-2xl font-bold text-white font-mono tabular-nums">
                {state.telemetry.latencyMs} ms
              </div>
              <span className="text-xs text-slate-400 font-mono tabular-nums">
                {state.telemetry.latencyMs > state.alertConfig.maxLatencyMs
                  ? `Alert above ${state.alertConfig.maxLatencyMs} ms`
                  : `Healthy below ${state.alertConfig.maxLatencyMs} ms`}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Telemetry Chart */}
            <div className="lg:col-span-2 bg-slate-900/60 border border-white/10 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-semibold text-white flex items-center gap-2">
                    <Activity className="w-4 h-4 text-sky-400" />
                    Unified Telemetry Trend
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Server throughput and compute utilization over the recent window
                  </p>
                </div>
                <span className="text-xs font-mono text-slate-400 tabular-nums">
                  {state.telemetry.recentSeries.length} intervals
                </span>
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={state.telemetry.recentSeries}
                    margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} />
                    <YAxis stroke="#94a3b8" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: 'rgba(255,255,255,0.12)',
                        borderRadius: '8px',
                        fontSize: '12px',
                        color: '#f8fafc',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="requests"
                      name="Requests/sec"
                      stroke="#38bdf8"
                      fill="rgba(56, 189, 248, 0.16)"
                      strokeWidth={2}
                    />
                    <Area
                      type="monotone"
                      dataKey="compute"
                      name="Compute %"
                      stroke="#10b981"
                      fill="rgba(16, 185, 129, 0.12)"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Alert Threshold Controls */}
            <form
              onSubmit={handleSaveThresholds}
              className="bg-slate-900/60 border border-white/10 rounded-xl p-6 space-y-4"
            >
              <div className="pb-3 border-b border-white/10">
                <h3 className="text-base font-semibold text-white flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-emerald-400" />
                  Alert Thresholds
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Configure operational guardrails for live telemetry streams
                </p>
              </div>

              <label className="block space-y-1.5 text-xs font-mono">
                <span className="text-slate-300 block">Max Latency Threshold (ms)</span>
                <input
                  type="number"
                  min={50}
                  max={5000}
                  value={maxLatencyMs}
                  onChange={(e) => setMaxLatencyMs(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/15 text-white tabular-nums focus:outline-none focus:border-sky-400"
                />
              </label>

              <label className="block space-y-1.5 text-xs font-mono">
                <span className="text-slate-300 block">Max Compute Load (%)</span>
                <input
                  type="number"
                  min={40}
                  max={99}
                  value={maxComputePct}
                  onChange={(e) => setMaxComputePct(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/15 text-white tabular-nums focus:outline-none focus:border-sky-400"
                />
              </label>

              <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={autoSyncSnapshots}
                  onChange={(e) => setAutoSyncSnapshots(e.target.checked)}
                  className="rounded border-white/20 bg-black/40 text-emerald-500"
                />
                <span>Auto-sync snapshots after live ingestion</span>
              </label>

              <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={realtimeWebSocketPush}
                  onChange={(e) => setRealtimeWebSocketPush(e.target.checked)}
                  className="rounded border-white/20 bg-black/40 text-emerald-500"
                />
                <span>Broadcast updates via WebSocket notifications</span>
              </label>

              <button
                type="submit"
                disabled={savingConfig}
                className="w-full py-2.5 px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs font-mono transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
              >
                {savingConfig ? 'Applying...' : 'Apply Thresholds'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* VIEW 2: INTEGRATED MODULES */}
      {subView === 'modules' && state && (
        <div className="bg-slate-900/60 border border-white/10 rounded-xl p-6 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={moduleSearch}
                onChange={(e) => setModuleSearch(e.target.value)}
                placeholder="Search modules by name or description..."
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-black/40 border border-white/15 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-400"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 bg-black/40 border border-white/10 rounded-lg">
              {MODULE_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setModuleCategory(cat)}
                  className={`px-3 py-1 rounded-md text-xs font-mono transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    moduleCategory === cat
                      ? 'bg-white text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {filteredModules.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-400 space-y-3">
              <p>No integrated modules match your current search or category filter.</p>
              <button
                type="button"
                onClick={() => {
                  setModuleCategory('ALL');
                  setModuleSearch('');
                }}
                className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-mono text-white cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto border border-white/10 rounded-lg">
              <table className="w-full text-left text-xs">
                <thead className="bg-white/5 text-slate-400 border-b border-white/10 font-mono">
                  <tr>
                    <th className="py-3 px-4">Module</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4 text-right">Sync Interval</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredModules.map((mod) => (
                    <tr key={mod.moduleId} className="hover:bg-white/[0.02]">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-white">{mod.name}</div>
                        <div className="text-slate-400 mt-0.5">{mod.description}</div>
                      </td>
                      <td className="py-3 px-4 text-slate-300 font-mono whitespace-nowrap">
                        {mod.category}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-slate-300 tabular-nums whitespace-nowrap">
                        {mod.syncFrequencySec}s
                      </td>
                      <td className="py-3 px-4 font-mono whitespace-nowrap">
                        <span
                          className={
                            mod.enabled ? 'text-emerald-400 font-semibold' : 'text-amber-400 font-semibold'
                          }
                        >
                          {mod.enabled ? 'Active' : 'Paused'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleModule(mod.moduleId)}
                            disabled={togglingModuleId === mod.moduleId}
                            className="px-3 py-1.5 rounded bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 font-mono cursor-pointer whitespace-nowrap disabled:opacity-50"
                          >
                            {togglingModuleId === mod.moduleId
                              ? 'Updating...'
                              : mod.enabled
                              ? 'Pause'
                              : 'Enable'}
                          </button>
                          {onNavigateToTab && (
                            <button
                              type="button"
                              onClick={() => onNavigateToTab(mod.targetTab)}
                              className="px-3 py-1.5 rounded bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-300 font-mono inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                            >
                              <span>Open</span>
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* VIEW 3: GEMINI 4 COLLABORATION */}
      {subView === 'collaborate' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleCollaborate}
            className="lg:col-span-2 bg-slate-900/60 border border-white/10 rounded-xl p-6 space-y-5"
          >
            <div className="pb-3 border-b border-white/10">
              <h3 className="text-base font-semibold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-sky-400" />
                Collaborate with Gemini 4 Hydrogen
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Synthesize architecture, telemetry optimization, and security plans against the ingested Meta AI dashboard
              </p>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-mono text-slate-300 block">Collaboration Focus</span>
              <div className="flex flex-wrap gap-2">
                {COLLAB_FOCUS_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setCollabFocus(opt.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      collabFocus === opt.id
                        ? 'bg-sky-500 text-slate-950 border-sky-400 font-semibold'
                        : 'bg-black/40 text-slate-300 border-white/10 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="block space-y-1.5 text-xs font-mono">
              <span className="text-slate-300 block">Engineering Objective</span>
              <textarea
                rows={4}
                value={collabPrompt}
                onChange={(e) => setCollabPrompt(e.target.value)}
                maxLength={2048}
                className="w-full px-3 py-2.5 rounded-lg bg-black/40 border border-white/15 text-white placeholder-slate-500 focus:outline-none focus:border-sky-400 font-sans text-sm"
              />
            </label>

            {collabError && (
              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs font-mono text-rose-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{collabError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={collaborating || !collabPrompt.trim()}
              className="px-4 py-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs font-mono inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
            >
              <Sparkles className={`w-4 h-4 ${collaborating ? 'animate-spin' : ''}`} />
              <span>{collaborating ? 'Synthesizing...' : 'Run Gemini 4 Collaboration'}</span>
            </button>

            {latestCollab && (
              <div className="pt-4 border-t border-white/10 space-y-4">
                <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                  <span>Latest Synthesis · {latestCollab.model}</span>
                  <span>{new Date(latestCollab.createdAt).toLocaleTimeString()}</span>
                </div>
                <p className="text-sm text-slate-100 leading-relaxed">{latestCollab.summary}</p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="space-y-1.5">
                    <div className="font-mono font-semibold text-sky-300">Integration Plan</div>
                    <ul className="space-y-1 text-slate-300 list-disc pl-4">
                      {latestCollab.integrationPlan.map((step, i) => (
                        <li key={i}>{step}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-1.5">
                    <div className="font-mono font-semibold text-emerald-300">Security Guardrails</div>
                    <ul className="space-y-1 text-slate-300 list-disc pl-4">
                      {latestCollab.securityGuardrails.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-black/40 border border-white/10 text-xs text-slate-200">
                  <span className="font-mono text-slate-400 mr-2">Next Action:</span>
                  {latestCollab.recommendedNextAction}
                </div>
              </div>
            )}
          </form>

          {/* Firestore Ledger History */}
          <div className="bg-slate-900/60 border border-white/10 rounded-xl p-6 space-y-4">
            <h3 className="text-base font-semibold text-white flex items-center gap-2">
              <Database className="w-4 h-4 text-emerald-400" />
              Firestore Audit History
            </h3>

            <div className="space-y-3">
              <div className="text-xs font-mono text-slate-400">
                Saved Snapshots ({firestoreSnapshots.length})
              </div>
              {firestoreSnapshots.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No snapshots saved in Firestore yet. Click Save Snapshot above to record the current dashboard state.
                </p>
              ) : (
                <ul className="divide-y divide-white/5 border border-white/10 rounded-lg">
                  {firestoreSnapshots.map((s) => (
                    <li key={s.snapshotId} className="p-3 text-xs font-mono space-y-1">
                      <div className="flex items-center justify-between text-white">
                        <span className="truncate">{s.displayTitle}</span>
                        <span className="text-emerald-400 tabular-nums">{s.requestsPerSec} req/s</span>
                      </div>
                      <div className="text-slate-400 tabular-nums">
                        {new Date(s.capturedAt).toLocaleString()} · {s.latencyMs}ms
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="space-y-3 pt-2">
              <div className="text-xs font-mono text-slate-400">
                Collaborations ({firestoreCollaborations.length})
              </div>
              {firestoreCollaborations.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Collaboration syntheses persist here automatically when signed in.
                </p>
              ) : (
                <ul className="divide-y divide-white/5 border border-white/10 rounded-lg">
                  {firestoreCollaborations.map((c) => (
                    <li key={c.collabId} className="p-3 text-xs space-y-1">
                      <div className="font-mono text-sky-300">{c.focusArea}</div>
                      <p className="text-slate-300 line-clamp-2">{c.summary}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 4: ARTIFACT PROVENANCE */}
      {subView === 'artifact' && state && (
        <div className="bg-slate-900/60 border border-white/10 rounded-xl p-6 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-white/10">
            <div>
              <h3 className="text-base font-semibold text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                Meta AI Artifact Provenance
              </h3>
              <p className="text-xs text-slate-400 mt-0.5 font-mono">
                Cryptographically verified metadata extracted from {state.artifact.shareUrl}
              </p>
            </div>

            {isSafeMetaShareUrl(state.artifact.shareUrl) && (
              <a
                href={state.artifact.shareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-mono text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <span>Open Meta AI Share</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>

          <div className="overflow-x-auto border border-white/10 rounded-lg">
            <table className="w-full text-left text-xs font-mono">
              <tbody className="divide-y divide-white/5">
                {[
                  ['Display Title', state.artifact.displayTitle],
                  ['Admin Integration Title', state.artifact.aliasTitle],
                  ['Share URL', state.artifact.shareUrl],
                  ['Artifact UUID', state.artifact.artifactUuid],
                  ['Asset ID', state.artifact.assetId],
                  ['Artifact Type / Format', `${state.artifact.artifactType} (${state.artifact.assetType})`],
                  ['Served Version', `v${state.artifact.servedVersion}`],
                  ['Source Mode', state.artifact.sourceMode],
                  ['Deployment Origin', state.artifact.deploymentUrl],
                  ['Build SHA-256 Hash', state.artifact.buildHash],
                  ['Sovereign Checksum', state.artifact.sovereignChecksum],
                  ['Ingested Timestamp', new Date(state.artifact.ingestedAt).toLocaleString()],
                ].map(([label, value]) => (
                  <tr key={label} className="hover:bg-white/[0.02]">
                    <td className="py-2.5 px-4 text-slate-400 whitespace-nowrap">{label}</td>
                    <td className="py-2.5 px-4 text-white break-all">{value}</td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleCopy(String(value), label)}
                        className="p-1.5 rounded bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer"
                        aria-label={`Copy ${label}`}
                      >
                        {copiedKey === label ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default SithLoveDashboardTab;
