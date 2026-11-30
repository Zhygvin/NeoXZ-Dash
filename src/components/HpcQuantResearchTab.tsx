import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle,
  Copy,
  Cpu,
  Database,
  ExternalLink,
  FileText,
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
  HpcQuantCollabFocus,
  HpcQuantCollaborationRecord,
  HpcQuantGpuAccelerator,
  HpcQuantStage,
  HpcQuantStateResponse,
} from '../types/hpcQuant';

interface HpcQuantResearchTabProps {
  onNavigateToTab?: (tab: string) => void;
}

type HpcSubView = 'architecture' | 'products' | 'pillars' | 'collaborate';

interface FirestoreHpcSnapshotDoc {
  snapshotId: string;
  sourceUrl: string;
  title: string;
  sha256Digest: string;
  sourceMode: 'LIVE_PDF_VERIFIED' | 'CANONICAL_CACHE';
  strategyName: string;
  targetWorkers: number;
  preemptiblePct: number;
  gpuAccelerator: HpcQuantGpuAccelerator;
  estimatedRuntimeSec: number;
  preemptibleOptimizedCostUsd: number;
  savingsPct: number;
  speedupVsOnPrem: number;
  sovereignChecksum: string;
  enforcedBy: string;
  capturedAt: string;
}

const COLLAB_FOCUS_OPTIONS: Array<{ id: HpcQuantCollabFocus; label: string }> = [
  { id: 'cluster_autoscaling', label: 'Cluster Autoscaling & Preemptible VMs' },
  { id: 'quant_pipeline_integration', label: 'Dataflow & BigQuery Pipeline' },
  { id: 'gpu_alpha_acceleration', label: 'GPU Alpha Backtest Acceleration' },
  { id: 'financial_security_compliance', label: 'Financial Security & Encryption' },
];

const ARCHITECTURE_STAGES: Array<{
  stage: HpcQuantStage;
  components: string[];
  role: string;
}> = [
  {
    stage: 'On-Prem',
    components: ['Quant Users', 'On-Prem Storage', 'External Sources', 'On-Prem HPC'],
    role: 'Researcher submission & market feed ingestion',
  },
  {
    stage: 'Input Data Sources',
    components: [
      'Bucket (Cloud Storage)',
      'Data Source (BigQuery)',
      'NFS Share (Filestore)',
      'Read-Only PD (Persistent Disk)',
      'ETL Pipeline (Dataflow)',
    ],
    role: 'Parallel normalized historical & tick storage',
  },
  {
    stage: 'HPC Cluster',
    components: [
      'Login (Compute Engine)',
      'Controller (Compute Engine Scheduler)',
      'Worker Nodes (Preemptible VMs Autoscaled)',
    ],
    role: 'Elastic compute execution billed per second',
  },
  {
    stage: 'Output Storage',
    components: [
      'Bucket (Cloud Storage)',
      'Database (Cloud Bigtable)',
      'NFS Share (Filestore)',
    ],
    role: 'Low-latency simulation factors & model checkpoints',
  },
  {
    stage: 'Business Analysis',
    components: [
      'AI Platform / Vertex AI',
      'Data Analysis (Datalab)',
      'Data Analysis (BigQuery)',
      'Visualization (Data Studio)',
    ],
    role: 'Interactive validation & trading alpha attribution',
  },
];

const STAGE_FILTERS: Array<'ALL' | HpcQuantStage> = [
  'ALL',
  'Input Data Sources',
  'HPC Cluster',
  'Output Storage',
  'Business Analysis',
];

const GPU_OPTIONS: HpcQuantGpuAccelerator[] = ['None', 'NVIDIA T4', 'NVIDIA L4', 'NVIDIA H100'];

function isSafeGoogleServicesPdfUrl(url?: string): boolean {
  if (!url) return false;
  return /^https:\/\/services\.google\.com\/fh\/files\/misc\/[a-z0-9_.\-]+\.pdf$/i.test(
    url.trim()
  );
}

export const HpcQuantResearchTab: React.FC<HpcQuantResearchTabProps> = ({
  onNavigateToTab,
}) => {
  const [subView, setSubView] = useState<HpcSubView>('architecture');
  const [state, setState] = useState<HpcQuantStateResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [ingesting, setIngesting] = useState<boolean>(false);
  const [savingSim, setSavingSim] = useState<boolean>(false);
  const [togglingProductId, setTogglingProductId] = useState<string | null>(null);
  const [savingSnapshot, setSavingSnapshot] = useState<boolean>(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // Simulation form state
  const [strategyName, setStrategyName] = useState<string>(
    'Intraday Cross-Asset Statistical Arbitrage'
  );
  const [targetWorkers, setTargetWorkers] = useState<number>(256);
  const [preemptiblePct, setPreemptiblePct] = useState<number>(80);
  const [gpuAccelerator, setGpuAccelerator] = useState<HpcQuantGpuAccelerator>('NVIDIA L4');
  const [lookbackDays, setLookbackDays] = useState<number>(730);
  const [universeSymbolsCount, setUniverseSymbolsCount] = useState<number>(3500);

  // Product filters
  const [stageFilter, setStageFilter] = useState<'ALL' | HpcQuantStage>('ALL');
  const [productSearch, setProductSearch] = useState<string>('');

  // Gemini 4 collaboration state
  const [collabFocus, setCollabFocus] = useState<HpcQuantCollabFocus>('cluster_autoscaling');
  const [collabPrompt, setCollabPrompt] = useState<string>(
    'Design an automated Google Cloud HPC quantitative research cluster combining autoscaled Preemptible Compute Engine worker nodes, Filestore NFS input datasets, Dataflow ETL normalization, Bigtable factor outputs, and Vertex AI model evaluation under strict single-principal governance.'
  );
  const [collaborating, setCollaborating] = useState<boolean>(false);
  const [collabError, setCollabError] = useState<string | null>(null);
  const [latestCollab, setLatestCollab] = useState<HpcQuantCollaborationRecord | null>(null);

  // Firestore history
  const [firestoreSnapshots, setFirestoreSnapshots] = useState<FirestoreHpcSnapshotDoc[]>([]);
  const [firestoreCollaborations, setFirestoreCollaborations] = useState<
    HpcQuantCollaborationRecord[]
  >([]);

  const loadState = async () => {
    try {
      setErrorBanner(null);
      const res = await fetch('/api/hpc-quant/state');
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to load Google Cloud HPC Quant Research state.');
      }
      const next: HpcQuantStateResponse = data.state;
      setState(next);
      setStrategyName(next.clusterConfig.strategyName);
      setTargetWorkers(next.clusterConfig.targetWorkers);
      setPreemptiblePct(next.clusterConfig.preemptiblePct);
      setGpuAccelerator(next.clusterConfig.gpuAccelerator);
      setLookbackDays(next.clusterConfig.lookbackDays);
      setUniverseSymbolsCount(next.clusterConfig.universeSymbolsCount);
      if (next.collaborations.length > 0 && !latestCollab) {
        setLatestCollab(next.collaborations[0]);
      }
    } catch (err: any) {
      setErrorBanner(err?.message || 'Unable to load Google Cloud HPC Quant Research workspace.');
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
      collection(db, 'hpcQuantSnapshots'),
      where('enforcedBy', '==', 'neilbalog07@gmail.com'),
      orderBy('capturedAt', 'desc'),
      limit(8)
    );
    const unsubSnaps = onSnapshot(
      snapQ,
      (snap) => {
        setFirestoreSnapshots(snap.docs.map((d) => d.data() as FirestoreHpcSnapshotDoc));
      },
      (err) => handleFirestoreError(err, OperationType.GET, 'hpcQuantSnapshots')
    );

    const collabQ = query(
      collection(db, 'hpcQuantCollaborations'),
      where('enforcedBy', '==', 'neilbalog07@gmail.com'),
      orderBy('createdAt', 'desc'),
      limit(8)
    );
    const unsubCollabs = onSnapshot(
      collabQ,
      (snap) => {
        setFirestoreCollaborations(snap.docs.map((d) => d.data() as HpcQuantCollaborationRecord));
      },
      (err) => handleFirestoreError(err, OperationType.GET, 'hpcQuantCollaborations')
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

  const handleIngestPdf = async () => {
    setIngesting(true);
    setErrorBanner(null);
    setStatusNotice(null);
    try {
      const res = await fetch('/api/hpc-quant/ingest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceUrl: state?.document.sourceUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to verify and re-ingest Google Cloud HPC PDF.');
      }
      setState(data.state);
      setStatusNotice(
        `Verified ${data.document.pageCount}-page PDF (${(
          data.document.contentLengthBytes / 1024
        ).toFixed(1)} KB, SHA-256 ${data.document.sha256Digest.slice(0, 12)}) via ${
          data.document.sourceMode
        }.`
      );
      setTimeout(() => setStatusNotice(null), 5000);
    } catch (err: any) {
      setErrorBanner(err?.message || 'Error ingesting Google Cloud HPC PDF.');
    } finally {
      setIngesting(false);
    }
  };

  const handleApplySimulation = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSim(true);
    setErrorBanner(null);
    setStatusNotice(null);
    try {
      const res = await fetch('/api/hpc-quant/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          strategyName: strategyName.trim().slice(0, 160),
          targetWorkers: Math.max(4, Math.min(2048, Math.round(Number(targetWorkers) || 256))),
          preemptiblePct: Math.max(0, Math.min(95, Math.round(Number(preemptiblePct) || 80))),
          gpuAccelerator,
          lookbackDays: Math.max(30, Math.min(3650, Math.round(Number(lookbackDays) || 730))),
          universeSymbolsCount: Math.max(
            50,
            Math.min(20000, Math.round(Number(universeSymbolsCount) || 3500))
          ),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to update HPC cluster simulation.');
      }
      setState(data.state);
      setStatusNotice('HPC cluster sizing and per-second billing economics updated.');
      setTimeout(() => setStatusNotice(null), 4000);
    } catch (err: any) {
      setErrorBanner(err?.message || 'Unable to apply cluster simulation settings.');
    } finally {
      setSavingSim(false);
    }
  };

  const handleToggleProduct = async (productId: string) => {
    setTogglingProductId(productId);
    setErrorBanner(null);
    try {
      const res = await fetch('/api/hpc-quant/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ toggleProductId: productId }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to toggle product integration.');
      }
      setState(data.state);
    } catch (err: any) {
      setErrorBanner(err?.message || 'Unable to update Google Cloud product state.');
    } finally {
      setTogglingProductId(null);
    }
  };

  const handleSaveSnapshot = async () => {
    if (!state) return;
    setSavingSnapshot(true);
    setErrorBanner(null);
    setStatusNotice(null);
    try {
      if (!auth.currentUser) {
        setStatusNotice(
          'Sign in with Google Auth to store verified HPC Quant snapshots in Firestore.'
        );
        setTimeout(() => setStatusNotice(null), 4500);
        return;
      }

      const snapshotId = `hpc_snap_${Date.now().toString(36)}`;
      const payload: FirestoreHpcSnapshotDoc = {
        snapshotId: snapshotId.slice(0, 128),
        sourceUrl: state.document.sourceUrl.slice(0, 512),
        title: state.document.title.slice(0, 256),
        sha256Digest: state.document.sha256Digest.slice(0, 128),
        sourceMode:
          state.document.sourceMode === 'LIVE_PDF_VERIFIED'
            ? 'LIVE_PDF_VERIFIED'
            : 'CANONICAL_CACHE',
        strategyName: state.clusterConfig.strategyName.slice(0, 160),
        targetWorkers: Math.max(4, Math.min(2048, Math.round(state.clusterConfig.targetWorkers))),
        preemptiblePct: Math.max(0, Math.min(95, Math.round(state.clusterConfig.preemptiblePct))),
        gpuAccelerator: state.clusterConfig.gpuAccelerator,
        estimatedRuntimeSec: Math.max(0, Math.round(state.economics.estimatedRuntimeSec)),
        preemptibleOptimizedCostUsd: Math.max(
          0,
          Number(state.economics.preemptibleOptimizedCostUsd)
        ),
        savingsPct: Math.max(0, Math.min(100, Math.round(state.economics.savingsPct))),
        speedupVsOnPrem: Math.max(0, Number(state.economics.speedupVsOnPrem)),
        sovereignChecksum: state.document.sovereignChecksum.slice(0, 128),
        enforcedBy: 'neilbalog07@gmail.com',
        capturedAt: new Date().toISOString(),
      };

      await setDoc(doc(db, 'hpcQuantSnapshots', payload.snapshotId), payload);
      setStatusNotice(`Saved snapshot ${payload.snapshotId} to Firestore.`);
      setTimeout(() => setStatusNotice(null), 4500);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'hpcQuantSnapshots');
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
      const res = await fetch('/api/hpc-quant/collaborate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          focusArea: collabFocus,
          prompt: collabPrompt.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Gemini 4 Hydrogen collaboration failed.');
      }

      const collab: HpcQuantCollaborationRecord = data.collaboration;
      setLatestCollab(collab);
      setState(data.state);

      if (auth.currentUser) {
        try {
          await setDoc(doc(db, 'hpcQuantCollaborations', collab.collabId), {
            ...collab,
            prompt: collab.prompt.slice(0, 2048),
            summary: collab.summary.slice(0, 4096),
            architectureSteps: collab.architectureSteps.map((s) => s.slice(0, 480)).slice(0, 12),
            costOptimizations: collab.costOptimizations.map((s) => s.slice(0, 480)).slice(0, 12),
            securityControls: collab.securityControls.map((s) => s.slice(0, 480)).slice(0, 12),
            recommendedNextAction: collab.recommendedNextAction.slice(0, 1024),
          });
        } catch (fsErr) {
          handleFirestoreError(fsErr, OperationType.WRITE, 'hpcQuantCollaborations');
        }
      }
    } catch (err: any) {
      setCollabError(err?.message || 'Unable to run Gemini 4 Hydrogen collaboration.');
    } finally {
      setCollaborating(false);
    }
  };

  const filteredProducts = useMemo(() => {
    if (!state) return [];
    const q = productSearch.trim().toLowerCase();
    return state.products.filter((p) => {
      const stageOk = stageFilter === 'ALL' || p.stage === stageFilter;
      const searchOk =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.roleInArchitecture.toLowerCase().includes(q) ||
        p.stage.toLowerCase().includes(q);
      return stageOk && searchOk;
    });
  }, [state, stageFilter, productSearch]);

  if (loading && !state) {
    return (
      <div className="space-y-4 p-6 bg-slate-900/60 border border-white/10 rounded-xl animate-pulse">
        <div className="h-6 w-80 bg-white/10 rounded" />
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
      {/* Primary Header */}
      <div className="bg-slate-900/70 border border-white/10 rounded-xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <h2 className="text-xl font-semibold text-white tracking-tight">
              Google Cloud HPC for Quantitative Research
            </h2>
            <p className="text-xs text-slate-400 font-mono truncate">
              {state?.document.subtitle} · {state?.document.pageCount}-Page One-Pager ·{' '}
              {state ? (state.document.contentLengthBytes / 1024).toFixed(1) : '370.0'} KB ·{' '}
              {state?.document.sourceMode === 'LIVE_PDF_VERIFIED'
                ? 'Live PDF Verified'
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
              <span>Refresh State</span>
            </button>

            <button
              type="button"
              onClick={handleIngestPdf}
              disabled={ingesting}
              className="px-3.5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs font-mono flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${ingesting ? 'animate-spin' : ''}`} />
              <span>{ingesting ? 'Ingesting PDF...' : 'Re-Ingest PDF'}</span>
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

            {isSafeGoogleServicesPdfUrl(state?.document.sourceUrl) && (
              <a
                href={state?.document.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-mono text-slate-200 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Open PDF</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>

        {/* Sub-view segmented tabs */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-black/40 border border-white/10 rounded-lg w-fit">
          {(
            [
              ['architecture', 'Architecture & Cluster'],
              ['products', 'Integrated Products'],
              ['pillars', '5 Reasons & PDF Provenance'],
              ['collaborate', 'Gemini 4 Collaboration'],
            ] as Array<[HpcSubView, string]>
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

      {/* VIEW 1: ARCHITECTURE & CLUSTER SIMULATOR */}
      {subView === 'architecture' && state && (
        <div className="space-y-6">
          {/* 4-column KPI strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-slate-900/60 border border-white/10 rounded-xl p-5 space-y-1">
              <span className="text-xs text-slate-400">Autoscaled Worker Pool</span>
              <div className="text-2xl font-bold text-white font-mono tabular-nums">
                {state.clusterConfig.targetWorkers} nodes
              </div>
              <span className="text-xs text-slate-400 font-mono tabular-nums">
                {state.economics.preemptibleWorkers} preemptible · {state.economics.standardWorkers}{' '}
                standard
              </span>
            </div>

            <div className="bg-slate-900/60 border border-white/10 rounded-xl p-5 space-y-1">
              <span className="text-xs text-slate-400">Per-Second Run Cost</span>
              <div className="text-2xl font-bold text-white font-mono tabular-nums">
                ${state.economics.preemptibleOptimizedCostUsd.toFixed(2)}
              </div>
              <span className="text-xs text-emerald-400 font-mono tabular-nums">
                {state.economics.savingsPct}% savings vs ${state.economics.onDemandCostUsd.toFixed(2)}{' '}
                on-demand
              </span>
            </div>

            <div className="bg-slate-900/60 border border-white/10 rounded-xl p-5 space-y-1">
              <span className="text-xs text-slate-400">Simulation Wall Time</span>
              <div className="text-2xl font-bold text-white font-mono tabular-nums">
                {state.economics.estimatedRuntimeSec}s
              </div>
              <span className="text-xs text-slate-400 font-mono tabular-nums">
                {state.economics.speedupVsOnPrem}x speedup vs 16-node on-prem
              </span>
            </div>

            <div className="bg-slate-900/60 border border-white/10 rounded-xl p-5 space-y-1">
              <span className="text-xs text-slate-400">Tick Evaluation Rate</span>
              <div className="text-2xl font-bold text-white font-mono tabular-nums">
                {state.economics.throughputEventsPerSec.toLocaleString()}/s
              </div>
              <span className="text-xs text-slate-400 font-mono tabular-nums">
                GPU: {state.clusterConfig.gpuAccelerator}
              </span>
            </div>
          </div>

          {/* 5-Stage Reference Architecture Strip */}
          <div className="bg-slate-900/60 border border-white/10 rounded-xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/10">
              <div>
                <h3 className="text-base font-semibold text-white flex items-center gap-2">
                  <Layers className="w-4 h-4 text-sky-400" />
                  Architecture: Quantitative Research on Google Cloud
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Five-stage data, scheduler, worker, storage, and analysis pipeline from the reference PDF
                </p>
              </div>
              <span className="text-xs font-mono text-slate-400 tabular-nums">
                {state.products.filter((p) => p.enabled).length} of {state.products.length} products
                active
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
              {ARCHITECTURE_STAGES.map((item, idx) => (
                <div
                  key={item.stage}
                  className="bg-black/30 border border-white/10 rounded-lg p-4 space-y-2.5 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="font-semibold text-sky-300">
                        0{idx + 1}. {item.stage}
                      </span>
                      {idx < ARCHITECTURE_STAGES.length - 1 && (
                        <ArrowRight className="w-3.5 h-3.5 text-slate-500 hidden md:inline" />
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 leading-snug">{item.role}</p>
                    <ul className="space-y-1 pt-1 border-t border-white/5 text-xs text-slate-200 font-mono">
                      {item.components.map((comp) => (
                        <li key={comp} className="truncate">
                          · {comp}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Autoscaling Chart */}
            <div className="lg:col-span-2 bg-slate-900/60 border border-white/10 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-semibold text-white flex items-center gap-2">
                    <Activity className="w-4 h-4 text-sky-400" />
                    Elastic Compute Engine Autoscaling Curve
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Rapid ramp-up and automatic tear-down across standard and preemptible worker nodes
                  </p>
                </div>
                <span className="text-xs font-mono text-slate-400 tabular-nums">
                  {state.clusterConfig.lookbackDays}d · {state.clusterConfig.universeSymbolsCount}{' '}
                  symbols
                </span>
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={state.scalingSeries}
                    margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="minuteLabel" stroke="#94a3b8" fontSize={11} />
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
                      dataKey="activeWorkers"
                      name="Total Workers"
                      stroke="#38bdf8"
                      fill="rgba(56, 189, 248, 0.18)"
                      strokeWidth={2}
                    />
                    <Area
                      type="monotone"
                      dataKey="preemptibleWorkers"
                      name="Preemptible VMs"
                      stroke="#10b981"
                      fill="rgba(16, 185, 129, 0.14)"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Interactive Simulation Parameters */}
            <form
              onSubmit={handleApplySimulation}
              className="bg-slate-900/60 border border-white/10 rounded-xl p-6 space-y-3.5"
            >
              <div className="pb-2.5 border-b border-white/10">
                <h3 className="text-base font-semibold text-white flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-emerald-400" />
                  Workload Modeler
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Configure Compute Engine scaling and preemptible mix
                </p>
              </div>

              <label className="block space-y-1 text-xs font-mono">
                <span className="text-slate-300 block">Strategy Name</span>
                <input
                  type="text"
                  maxLength={120}
                  value={strategyName}
                  onChange={(e) => setStrategyName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/15 text-white focus:outline-none focus:border-sky-400"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1 text-xs font-mono">
                  <span className="text-slate-300 block">Worker Nodes</span>
                  <input
                    type="number"
                    min={4}
                    max={2048}
                    value={targetWorkers}
                    onChange={(e) => setTargetWorkers(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/15 text-white tabular-nums focus:outline-none focus:border-sky-400"
                  />
                </label>

                <label className="block space-y-1 text-xs font-mono">
                  <span className="text-slate-300 block">Preemptible (%)</span>
                  <input
                    type="number"
                    min={0}
                    max={95}
                    value={preemptiblePct}
                    onChange={(e) => setPreemptiblePct(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/15 text-white tabular-nums focus:outline-none focus:border-sky-400"
                  />
                </label>
              </div>

              <label className="block space-y-1 text-xs font-mono">
                <span className="text-slate-300 block">GPU Accelerator Tier</span>
                <select
                  value={gpuAccelerator}
                  onChange={(e) => setGpuAccelerator(e.target.value as HpcQuantGpuAccelerator)}
                  className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/15 text-white focus:outline-none focus:border-sky-400"
                >
                  {GPU_OPTIONS.map((gpu) => (
                    <option key={gpu} value={gpu}>
                      {gpu}
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1 text-xs font-mono">
                  <span className="text-slate-300 block">Lookback (Days)</span>
                  <input
                    type="number"
                    min={30}
                    max={3650}
                    value={lookbackDays}
                    onChange={(e) => setLookbackDays(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/15 text-white tabular-nums focus:outline-none focus:border-sky-400"
                  />
                </label>

                <label className="block space-y-1 text-xs font-mono">
                  <span className="text-slate-300 block">Universe Symbols</span>
                  <input
                    type="number"
                    min={50}
                    max={20000}
                    value={universeSymbolsCount}
                    onChange={(e) => setUniverseSymbolsCount(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/15 text-white tabular-nums focus:outline-none focus:border-sky-400"
                  />
                </label>
              </div>

              <button
                type="submit"
                disabled={savingSim}
                className="w-full py-2.5 px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs font-mono transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
              >
                {savingSim ? 'Applying...' : 'Apply Simulation'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* VIEW 2: INTEGRATED PRODUCTS */}
      {subView === 'products' && state && (
        <div className="bg-slate-900/60 border border-white/10 rounded-xl p-6 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Filter Google Cloud HPC products..."
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-black/40 border border-white/15 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-400"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 bg-black/40 border border-white/10 rounded-lg">
              {STAGE_FILTERS.map((stage) => (
                <button
                  key={stage}
                  type="button"
                  onClick={() => setStageFilter(stage)}
                  className={`px-3 py-1 rounded-md text-xs font-mono transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    stageFilter === stage
                      ? 'bg-white text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {stage}
                </button>
              ))}
            </div>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-400 space-y-3">
              <p>No Google Cloud HPC products match your current filter.</p>
              <button
                type="button"
                onClick={() => {
                  setStageFilter('ALL');
                  setProductSearch('');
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
                    <th className="py-3 px-4">Product</th>
                    <th className="py-3 px-4">Stage</th>
                    <th className="py-3 px-4 text-right">Sync Latency</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredProducts.map((product) => (
                    <tr key={product.productId} className="hover:bg-white/[0.02]">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-white">{product.name}</div>
                        <div className="text-slate-400 mt-0.5">{product.roleInArchitecture}</div>
                      </td>
                      <td className="py-3 px-4 text-slate-300 font-mono whitespace-nowrap">
                        {product.stage}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-slate-300 tabular-nums whitespace-nowrap">
                        {product.syncLatencyMs} ms
                      </td>
                      <td className="py-3 px-4 font-mono whitespace-nowrap">
                        <span
                          className={
                            product.enabled
                              ? 'text-emerald-400 font-semibold'
                              : 'text-amber-400 font-semibold'
                          }
                        >
                          {product.enabled ? 'Active' : 'Standby'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleProduct(product.productId)}
                            disabled={togglingProductId === product.productId}
                            className="px-3 py-1.5 rounded bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 font-mono cursor-pointer whitespace-nowrap disabled:opacity-50"
                          >
                            {togglingProductId === product.productId
                              ? 'Updating...'
                              : product.enabled
                              ? 'Set Standby'
                              : 'Activate'}
                          </button>
                          {onNavigateToTab && (
                            <button
                              type="button"
                              onClick={() => onNavigateToTab(product.targetTab)}
                              className="px-3 py-1.5 rounded bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-300 font-mono inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                            >
                              <span>Open Console</span>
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

      {/* VIEW 3: 5 REASONS & PDF PROVENANCE */}
      {subView === 'pillars' && state && (
        <div className="space-y-6">
          {/* Narratives */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {state.narratives.map((n) => (
              <div
                key={n.id}
                className="bg-slate-900/60 border border-white/10 rounded-xl p-6 space-y-2"
              >
                <h3 className="text-base font-semibold text-white">{n.heading}</h3>
                <p className="text-xs text-slate-300 leading-relaxed">{n.summary}</p>
              </div>
            ))}
          </div>

          {/* 5 Reasons Table */}
          <div className="bg-slate-900/60 border border-white/10 rounded-xl p-6 space-y-4">
            <h3 className="text-base font-semibold text-white flex items-center gap-2">
              <Cpu className="w-4 h-4 text-sky-400" />
              05 Reasons to Run Quantitative Research on Google Cloud
            </h3>
            <div className="overflow-x-auto border border-white/10 rounded-lg">
              <table className="w-full text-left text-xs">
                <thead className="bg-white/5 text-slate-400 border-b border-white/10 font-mono">
                  <tr>
                    <th className="py-3 px-4">#</th>
                    <th className="py-3 px-4">Pillar</th>
                    <th className="py-3 px-4">Capability</th>
                    <th className="py-3 px-4">Platform Enforcement</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {state.pillars.map((pillar) => (
                    <tr key={pillar.pillarId} className="hover:bg-white/[0.02]">
                      <td className="py-3 px-4 font-mono text-sky-300 tabular-nums">
                        0{pillar.rank}
                      </td>
                      <td className="py-3 px-4 font-semibold text-white whitespace-nowrap">
                        {pillar.title}
                      </td>
                      <td className="py-3 px-4 text-slate-300">{pillar.description}</td>
                      <td className="py-3 px-4 font-mono text-emerald-300 whitespace-nowrap">
                        {pillar.keyControl}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Document Provenance */}
          <div className="bg-slate-900/60 border border-white/10 rounded-xl p-6 space-y-4">
            <h3 className="text-base font-semibold text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-emerald-400" />
              Ingested Document Provenance
            </h3>
            <div className="overflow-x-auto border border-white/10 rounded-lg">
              <table className="w-full text-left text-xs font-mono">
                <tbody className="divide-y divide-white/5">
                  {[
                    ['Document Title', state.document.title],
                    ['Source PDF URL', state.document.sourceUrl],
                    ['SHA-256 Digest', state.document.sha256Digest],
                    ['Size / Pages', `${state.document.contentLengthBytes.toLocaleString()} bytes · ${state.document.pageCount} pages`],
                    ['Ingestion Mode', state.document.sourceMode],
                    ['Last Modified', state.document.lastModified],
                    ['Sovereign Checksum', state.document.sovereignChecksum],
                    ['Ingested At', new Date(state.document.ingestedAt).toLocaleString()],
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
        </div>
      )}

      {/* VIEW 4: GEMINI 4 COLLABORATION */}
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
                Co-design HPC autoscaling topologies, Dataflow/BigQuery pipelines, GPU alpha models, and 24x7x365 security guardrails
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
              <span className="text-slate-300 block">Research & Architecture Objective</span>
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

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  <div className="space-y-1.5">
                    <div className="font-mono font-semibold text-sky-300">Architecture Steps</div>
                    <ul className="space-y-1 text-slate-300 list-disc pl-4">
                      {latestCollab.architectureSteps.map((step, i) => (
                        <li key={i}>{step}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-1.5">
                    <div className="font-mono font-semibold text-amber-300">Cost Optimizations</div>
                    <ul className="space-y-1 text-slate-300 list-disc pl-4">
                      {latestCollab.costOptimizations.map((opt, i) => (
                        <li key={i}>{opt}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-1.5">
                    <div className="font-mono font-semibold text-emerald-300">Security Controls</div>
                    <ul className="space-y-1 text-slate-300 list-disc pl-4">
                      {latestCollab.securityControls.map((ctrl, i) => (
                        <li key={i}>{ctrl}</li>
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
              Firestore Research Ledger
            </h3>

            <div className="space-y-3">
              <div className="text-xs font-mono text-slate-400">
                Saved Snapshots ({firestoreSnapshots.length})
              </div>
              {firestoreSnapshots.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No HPC Quant snapshots saved yet. Click Save Snapshot to persist the current cluster topology.
                </p>
              ) : (
                <ul className="divide-y divide-white/5 border border-white/10 rounded-lg">
                  {firestoreSnapshots.map((s) => (
                    <li key={s.snapshotId} className="p-3 text-xs font-mono space-y-1">
                      <div className="flex items-center justify-between text-white">
                        <span className="truncate">{s.strategyName}</span>
                        <span className="text-emerald-400 tabular-nums">{s.targetWorkers} workers</span>
                      </div>
                      <div className="text-slate-400 tabular-nums">
                        {new Date(s.capturedAt).toLocaleString()} · ${s.preemptibleOptimizedCostUsd.toFixed(2)}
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
    </div>
  );
};

export default HpcQuantResearchTab;
