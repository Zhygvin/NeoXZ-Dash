import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle,
  Copy,
  Database,
  ExternalLink,
  KeyRound,
  Lock,
  Play,
  RefreshCw,
  Save,
  Search,
  Server,
  ShieldCheck,
  Sliders,
  Sparkles,
  Terminal,
} from 'lucide-react';
import {
  Bar,
  BarChart,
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
  CloudRunMcpCollabFocus,
  CloudRunMcpCollaborationRecord,
  CloudRunMcpProbeMethod,
  CloudRunMcpProbeResult,
  CloudRunMcpStateResponse,
  CloudRunMcpTransportMode,
} from '../types/cloudRunMcp';

interface CloudRunMcpTabProps {
  onNavigateToTab?: (tab: string) => void;
}

type ProxySubView = 'tunnel' | 'tools' | 'security' | 'collaborate';

interface FirestoreCloudRunMcpSnapshotDoc {
  snapshotId: string;
  command: string;
  serviceName: string;
  region: string;
  projectId: string;
  localPort: number;
  transportMode: CloudRunMcpTransportMode;
  sourceMode: 'LIVE_VERIFIED' | 'CANONICAL_CACHE';
  gcloudCliDetected: boolean;
  enforcedControlsPct: number;
  exposedToolsCount: number;
  docDigest: string;
  sovereignChecksum: string;
  enforcedBy: string;
  capturedAt: string;
}

const REGION_OPTIONS = [
  'us-central1',
  'us-east1',
  'us-east4',
  'us-west1',
  'us-west2',
  'europe-west1',
  'europe-west4',
  'asia-southeast1',
  'asia-northeast1',
];

const COLLAB_FOCUS_OPTIONS: Array<{ id: CloudRunMcpCollabFocus; label: string }> = [
  { id: 'iam_proxy_tunnel', label: 'IAM Proxy & ID Token Injection' },
  { id: 'mcp_client_wiring', label: 'MCP Client & ADK Tool Wiring' },
  { id: 'telemetry_observability', label: 'Live Telemetry & Latency Profiling' },
  { id: 'zero_trust_hardening', label: 'Zero-Trust Loopback & VPC Egress' },
];

const TOOL_CATEGORIES = [
  'all',
  'mcp-toolbox',
  'telemetry',
  'firestore',
  'compute',
  'bigquery',
] as const;

export default function CloudRunMcpTab({ onNavigateToTab }: CloudRunMcpTabProps) {
  const [state, setState] = useState<CloudRunMcpStateResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [ingesting, setIngesting] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);
  const [probing, setProbing] = useState(false);
  const [collaborating, setCollaborating] = useState(false);
  const [persistingSnapshot, setPersistingSnapshot] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [activeView, setActiveView] = useState<ProxySubView>('tunnel');

  // Tunnel configurator state
  const [serviceName, setServiceName] = useState('mcp-server');
  const [region, setRegion] = useState('us-central1');
  const [port, setPort] = useState(8080);
  const [bindHost, setBindHost] = useState<'127.0.0.1' | 'localhost'>('127.0.0.1');
  const [projectId, setProjectId] = useState('neoxz-core-alpha-v16-pro');
  const [transportMode, setTransportMode] = useState<CloudRunMcpTransportMode>('streamable-http');
  const [autoInjectIdToken, setAutoInjectIdToken] = useState(true);
  const [maxConcurrency, setMaxConcurrency] = useState(80);
  const [timeoutSec, setTimeoutSec] = useState(60);

  // Probe state
  const [probeMethod, setProbeMethod] = useState<CloudRunMcpProbeMethod>('tools/list');
  const [probeResult, setProbeResult] = useState<CloudRunMcpProbeResult | null>(null);

  // Tools filter state
  const [toolSearch, setToolSearch] = useState('');
  const [toolCategory, setToolCategory] = useState<(typeof TOOL_CATEGORIES)[number]>('all');

  // Collaboration state
  const [collabFocus, setCollabFocus] = useState<CloudRunMcpCollabFocus>('iam_proxy_tunnel');
  const [collabPrompt, setCollabPrompt] = useState(
    'Design an end-to-end Zero-Trust workflow for `gcloud run services proxy mcp-server --region=us-central1` connecting NEOXZ Live Telemetry, MCP Toolbox, and ADK over loopback IAM-authenticated transport.'
  );

  // Firestore synced records
  const [snapshots, setSnapshots] = useState<FirestoreCloudRunMcpSnapshotDoc[]>([]);
  const [firestoreCollabs, setFirestoreCollabs] = useState<CloudRunMcpCollaborationRecord[]>([]);

  const applyConfigToForm = (next: CloudRunMcpStateResponse) => {
    setServiceName(next.config.serviceName);
    setRegion(next.config.region);
    setPort(next.config.port);
    setBindHost(next.config.bindHost);
    setProjectId(next.config.projectId);
    setTransportMode(next.config.transportMode);
    setAutoInjectIdToken(next.config.autoInjectIdToken);
    setMaxConcurrency(next.config.maxConcurrency);
    setTimeoutSec(next.config.timeoutSec);
    if (next.lastProbe) {
      setProbeResult(next.lastProbe);
    }
  };

  const fetchState = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/cloud-run-mcp/state');
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Failed to load Cloud Run MCP Proxy state.');
      }
      setState(data.state);
      applyConfigToForm(data.state);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to load Cloud Run MCP Proxy state.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchState();
  }, []);

  // Live Firestore snapshots & collaborations subscription
  useEffect(() => {
    const email = auth?.currentUser?.email;
    if (!db || !email) return;

    const snapQuery = query(
      collection(db, 'cloudRunMcpSnapshots'),
      where('enforcedBy', '==', 'neilbalog07@gmail.com'),
      orderBy('capturedAt', 'desc'),
      limit(8)
    );
    const unsubSnaps = onSnapshot(
      snapQuery,
      (snap) => {
        const docs: FirestoreCloudRunMcpSnapshotDoc[] = [];
        snap.forEach((d) => docs.push(d.data() as FirestoreCloudRunMcpSnapshotDoc));
        setSnapshots(docs);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'cloudRunMcpSnapshots')
    );

    const collabQuery = query(
      collection(db, 'cloudRunMcpCollaborations'),
      where('enforcedBy', '==', 'neilbalog07@gmail.com'),
      orderBy('createdAt', 'desc'),
      limit(8)
    );
    const unsubCollabs = onSnapshot(
      collabQuery,
      (snap) => {
        const docs: CloudRunMcpCollaborationRecord[] = [];
        snap.forEach((d) => docs.push(d.data() as CloudRunMcpCollaborationRecord));
        setFirestoreCollabs(docs);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'cloudRunMcpCollaborations')
    );

    return () => {
      unsubSnaps();
      unsubCollabs();
    };
  }, []);

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      setErrorMsg('Clipboard permission denied. Select and copy manually.');
    }
  };

  const handleIngest = async () => {
    setIngesting(true);
    setErrorMsg(null);
    setStatusNotice(null);
    try {
      const res = await fetch('/api/cloud-run-mcp/ingest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceName,
          region,
          port,
          projectId,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Failed to verify Cloud Run MCP Proxy specification.');
      }
      setState(data.state);
      applyConfigToForm(data.state);
      setStatusNotice(
        `Proxy verified (${data.spec.sourceMode}) · ${data.spec.gcloudCliDetected ? data.spec.gcloudVersion : 'SDK Reference Digest Checked'}`
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Proxy ingestion failed.');
    } finally {
      setIngesting(false);
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    setErrorMsg(null);
    setStatusNotice(null);
    try {
      const res = await fetch('/api/cloud-run-mcp/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceName,
          region,
          port,
          bindHost,
          projectId,
          transportMode,
          autoInjectIdToken,
          maxConcurrency,
          timeoutSec,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Failed to update Cloud Run MCP Proxy settings.');
      }
      setState(data.state);
      applyConfigToForm(data.state);
      setStatusNotice(`Updated tunnel policy: ${data.spec.command} -> ${data.spec.proxyTargetUrl}`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Invalid tunnel configuration.');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleRunProbe = async (methodOverride?: CloudRunMcpProbeMethod) => {
    const targetMethod = methodOverride || probeMethod;
    setProbeMethod(targetMethod);
    setProbing(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/cloud-run-mcp/probe-tunnel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ method: targetMethod }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Failed to probe Cloud Run MCP tunnel.');
      }
      setProbeResult(data.probe);
      if (data.state) setState(data.state);
      setStatusNotice(
        `JSON-RPC probe ${data.probe.method} completed with HTTP ${data.probe.httpStatus} (${data.probe.totalLatencyMs} ms)`
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Tunnel probe failed.');
    } finally {
      setProbing(false);
    }
  };

  const handlePersistSnapshot = async () => {
    if (!state) return;
    if (!db || !auth?.currentUser?.email) {
      setErrorMsg('Sign in with neilbalog07@gmail.com to save immutable Cloud Run MCP snapshots.');
      return;
    }
    setPersistingSnapshot(true);
    setErrorMsg(null);
    setStatusNotice(null);

    const snapshotId = `cr-mcp-snap-${Date.now().toString(36)}`;
    const docData: FirestoreCloudRunMcpSnapshotDoc = {
      snapshotId,
      command: state.spec.command.slice(0, 256),
      serviceName: state.spec.serviceName,
      region: state.spec.region,
      projectId: state.spec.projectId,
      localPort: state.spec.localPort,
      transportMode: state.config.transportMode,
      sourceMode: state.spec.sourceMode,
      gcloudCliDetected: state.spec.gcloudCliDetected,
      enforcedControlsPct: state.metrics.enforcedControlsPct,
      exposedToolsCount: state.metrics.exposedToolsCount,
      docDigest: state.spec.docDigest,
      sovereignChecksum: state.spec.sovereignChecksum,
      enforcedBy: 'neilbalog07@gmail.com',
      capturedAt: new Date().toISOString(),
    };

    try {
      await setDoc(doc(db, 'cloudRunMcpSnapshots', snapshotId), docData);
      setStatusNotice(`Saved immutable snapshot ${snapshotId} to Firestore.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `cloudRunMcpSnapshots/${snapshotId}`);
    } finally {
      setPersistingSnapshot(false);
    }
  };

  const handleCollaborate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!collabPrompt.trim()) {
      setErrorMsg('Enter an engineering prompt for Gemini 4 Hydrogen.');
      return;
    }
    setCollaborating(true);
    setErrorMsg(null);
    setStatusNotice(null);

    try {
      const res = await fetch('/api/cloud-run-mcp/collaborate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          focusArea: collabFocus,
          prompt: collabPrompt.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Gemini 4 Hydrogen collaboration failed.');
      }
      if (data.state) setState(data.state);

      if (db && auth?.currentUser?.email && data.collaboration) {
        try {
          await setDoc(
            doc(db, 'cloudRunMcpCollaborations', data.collaboration.collabId),
            data.collaboration
          );
        } catch (fsErr) {
          handleFirestoreError(
            fsErr,
            OperationType.CREATE,
            `cloudRunMcpCollaborations/${data.collaboration.collabId}`
          );
        }
      }

      setStatusNotice('Gemini 4 Hydrogen synthesis ready and recorded.');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Collaboration request failed.');
    } finally {
      setCollaborating(false);
    }
  };

  const filteredTools = useMemo(() => {
    if (!state) return [];
    const q = toolSearch.trim().toLowerCase();
    return state.tools.filter((tool) => {
      const catOk = toolCategory === 'all' || tool.category === toolCategory;
      if (!catOk) return false;
      if (!q) return true;
      return (
        tool.name.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        tool.requiredIamRole.toLowerCase().includes(q)
      );
    });
  }, [state, toolCategory, toolSearch]);

  const mergedCollaborations = useMemo(() => {
    const map = new Map<string, CloudRunMcpCollaborationRecord>();
    for (const item of state?.collaborations || []) {
      map.set(item.collabId, item);
    }
    for (const item of firestoreCollabs) {
      map.set(item.collabId, item);
    }
    return Array.from(map.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [state?.collaborations, firestoreCollabs]);

  if (loading && !state) {
    return (
      <div className="p-8 bg-[#0d111a] border border-white/10 rounded-xl flex items-center gap-3 text-slate-300">
        <RefreshCw className="w-5 h-5 text-cyan-400 animate-spin" />
        <span className="text-sm font-mono">Loading Cloud Run MCP Server Proxy telemetry...</span>
      </div>
    );
  }

  if (!state) {
    return (
      <div className="p-8 bg-[#0d111a] border border-red-500/30 rounded-xl space-y-3">
        <div className="flex items-center gap-2 text-red-400 font-semibold">
          <AlertTriangle className="w-5 h-5" />
          <span>Cloud Run MCP Proxy state unavailable</span>
        </div>
        {errorMsg && <p className="text-sm text-slate-300">{errorMsg}</p>}
        <button
          onClick={fetchState}
          className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-xs font-mono font-semibold cursor-pointer"
        >
          Retry Sync
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-[#0d111a] border border-white/10 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-medium tracking-wider uppercase text-cyan-400">
              <Terminal className="w-4 h-4" />
              <span>Google Cloud Run IAM Loopback Tunnel</span>
            </div>
            <h2 className="text-2xl font-semibold tracking-tight text-white">
              Cloud Run MCP Server Proxy ({state.spec.serviceName})
            </h2>
            <p className="text-sm text-slate-400 max-w-3xl">
              Terminates authenticated Cloud Run traffic locally with automatic OIDC ID Token bearer
              injection for <code className="text-cyan-300 font-mono">{state.spec.iamRole}</code>{' '}
              without exposing public unauthenticated endpoints.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleIngest}
              disabled={ingesting}
              className="flex items-center gap-2 px-3.5 py-2 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white rounded-lg text-xs font-mono font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${ingesting ? 'animate-spin' : ''}`} />
              <span>{ingesting ? 'Probing CLI & SDK...' : 'Ingest & Probe CLI'}</span>
            </button>
            <button
              onClick={handlePersistSnapshot}
              disabled={persistingSnapshot}
              className="flex items-center gap-2 px-3.5 py-2 bg-[#131926] hover:bg-[#1a2234] border border-white/15 disabled:opacity-50 text-slate-100 rounded-lg text-xs font-mono font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5 text-emerald-400" />
              <span>{persistingSnapshot ? 'Saving...' : 'Save Snapshot'}</span>
            </button>
            <a
              href={state.spec.docSourceUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 px-3 py-2 bg-[#131926] hover:bg-[#1a2234] border border-white/10 text-slate-300 rounded-lg text-xs font-mono transition-colors whitespace-nowrap"
            >
              <span>gcloud Docs</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Active Command Bar */}
        <div className="mt-5 p-3.5 bg-[#070a10] border border-cyan-500/30 rounded-lg flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex items-center gap-3 overflow-x-auto">
            <span className="text-[11px] font-mono uppercase tracking-wider text-cyan-400 shrink-0">
              CLI Command
            </span>
            <code className="text-sm font-mono text-emerald-300 whitespace-nowrap">
              {state.spec.command}
            </code>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-mono text-slate-400">
              Loopback: <span className="text-white">{state.spec.proxyTargetUrl}</span>
            </span>
            <button
              onClick={() => handleCopy('header-cmd', state.spec.command)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded text-xs font-mono text-slate-200 cursor-pointer"
            >
              {copiedKey === 'header-cmd' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy CLI</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* KPI Strip */}
        <div className="mt-5 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#070a10] border border-white/10 rounded-lg p-3.5">
            <div className="text-xs font-medium tracking-wider uppercase text-slate-400">
              Region & Target
            </div>
            <div className="mt-1 text-lg font-mono font-semibold text-white tabular-nums">
              {state.spec.region}
            </div>
            <div className="mt-0.5 text-xs font-mono text-slate-400 truncate">
              {state.spec.cloudRunServiceUrl}
            </div>
          </div>

          <div className="bg-[#070a10] border border-white/10 rounded-lg p-3.5">
            <div className="text-xs font-medium tracking-wider uppercase text-slate-400">
              Zero-Trust Posture
            </div>
            <div className="mt-1 text-lg font-mono font-semibold text-emerald-400 tabular-nums">
              {state.metrics.enforcedControlsPct}%
            </div>
            <div className="mt-0.5 text-xs font-mono text-slate-400">
              {state.config.bindHost}:{state.config.port} ({state.config.transportMode})
            </div>
          </div>

          <div className="bg-[#070a10] border border-white/10 rounded-lg p-3.5">
            <div className="text-xs font-medium tracking-wider uppercase text-slate-400">
              Est. Proxy Round-Trip
            </div>
            <div className="mt-1 text-lg font-mono font-semibold text-cyan-300 tabular-nums">
              {state.metrics.estRoundTripMs} ms
            </div>
            <div className="mt-0.5 text-xs font-mono text-slate-400">
              Concurrency cap {state.config.maxConcurrency}
            </div>
          </div>

          <div className="bg-[#070a10] border border-white/10 rounded-lg p-3.5">
            <div className="text-xs font-medium tracking-wider uppercase text-slate-400">
              MCP Tools & Modules
            </div>
            <div className="mt-1 text-lg font-mono font-semibold text-white tabular-nums">
              {state.metrics.exposedToolsCount} tools · {state.metrics.linkedModulesCount} hubs
            </div>
            <div className="mt-0.5 text-xs font-mono text-slate-400">
              Source: {state.spec.sourceMode}
            </div>
          </div>
        </div>
      </div>

      {/* Notices */}
      {errorMsg && (
        <div className="p-3.5 bg-red-950/40 border border-red-500/40 rounded-lg flex items-center gap-2.5 text-sm text-red-200">
          <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
      {statusNotice && (
        <div className="p-3.5 bg-emerald-950/30 border border-emerald-500/30 rounded-lg flex items-center gap-2.5 text-sm text-emerald-200">
          <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{statusNotice}</span>
        </div>
      )}

      {/* Sub-view Navigation */}
      <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
        {(
          [
            { id: 'tunnel', label: 'Proxy Tunnel & CLI Probe', icon: Terminal },
            { id: 'tools', label: 'MCP Tools & Client Configs', icon: Server },
            { id: 'security', label: 'IAM Auth & Provenance', icon: ShieldCheck },
            { id: 'collaborate', label: 'Gemini 4 Collaboration', icon: Sparkles },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeView === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveView(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-mono font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
                active
                  ? 'bg-cyan-600/20 border-cyan-400/50 text-cyan-200'
                  : 'bg-[#0d111a] border-white/10 text-slate-400 hover:text-white hover:border-white/20'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* SUBVIEW 1: TUNNEL & CLI PROBE */}
      {activeView === 'tunnel' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Configurator */}
          <form
            onSubmit={handleSaveConfig}
            className="xl:col-span-5 bg-[#0d111a] border border-white/10 rounded-xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-cyan-400" />
                <h3 className="text-base font-semibold text-white">Proxy Tunnel Policy</h3>
              </div>
              <span className="text-xs font-mono text-slate-400">
                Updated {new Date(state.config.updatedAt).toLocaleTimeString()}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Cloud Run Service
                </label>
                <input
                  type="text"
                  value={serviceName}
                  onChange={(e) => setServiceName(e.target.value)}
                  className="w-full px-3 py-2 bg-[#070a10] border border-white/15 rounded-lg text-sm font-mono text-white focus:outline-none focus:border-cyan-400"
                  placeholder="mcp-server"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Cloud Run Region
                </label>
                <select
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="w-full px-3 py-2 bg-[#070a10] border border-white/15 rounded-lg text-sm font-mono text-white focus:outline-none focus:border-cyan-400"
                >
                  {REGION_OPTIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Loopback Host
                </label>
                <select
                  value={bindHost}
                  onChange={(e) => setBindHost(e.target.value as '127.0.0.1' | 'localhost')}
                  className="w-full px-3 py-2 bg-[#070a10] border border-white/15 rounded-lg text-sm font-mono text-white focus:outline-none focus:border-cyan-400"
                >
                  <option value="127.0.0.1">127.0.0.1 (Loopback IPv4)</option>
                  <option value="localhost">localhost</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Local Port (--port)
                </label>
                <input
                  type="number"
                  min={1024}
                  max={65535}
                  value={port}
                  onChange={(e) => setPort(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-[#070a10] border border-white/15 rounded-lg text-sm font-mono text-white tabular-nums focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  MCP Transport
                </label>
                <select
                  value={transportMode}
                  onChange={(e) => setTransportMode(e.target.value as CloudRunMcpTransportMode)}
                  className="w-full px-3 py-2 bg-[#070a10] border border-white/15 rounded-lg text-sm font-mono text-white focus:outline-none focus:border-cyan-400"
                >
                  <option value="streamable-http">Streamable HTTP (/mcp)</option>
                  <option value="sse">Legacy SSE (/sse)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Timeout (sec) / Concurrency
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={5}
                    max={300}
                    value={timeoutSec}
                    onChange={(e) => setTimeoutSec(Number(e.target.value))}
                    className="w-full px-2.5 py-2 bg-[#070a10] border border-white/15 rounded-lg text-sm font-mono text-white tabular-nums focus:outline-none focus:border-cyan-400"
                    title="Timeout seconds"
                  />
                  <input
                    type="number"
                    min={1}
                    max={256}
                    value={maxConcurrency}
                    onChange={(e) => setMaxConcurrency(Number(e.target.value))}
                    className="w-full px-2.5 py-2 bg-[#070a10] border border-white/15 rounded-lg text-sm font-mono text-white tabular-nums focus:outline-none focus:border-cyan-400"
                    title="Max concurrency"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">
                GCP Project ID
              </label>
              <input
                type="text"
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full px-3 py-2 bg-[#070a10] border border-white/15 rounded-lg text-sm font-mono text-white focus:outline-none focus:border-cyan-400"
              />
            </div>

            <label className="flex items-start gap-2.5 p-3 bg-[#070a10] border border-white/10 rounded-lg cursor-pointer">
              <input
                type="checkbox"
                checked={autoInjectIdToken}
                onChange={(e) => setAutoInjectIdToken(e.target.checked)}
                className="mt-0.5 accent-cyan-500"
              />
              <span className="text-xs text-slate-300 leading-relaxed">
                Automatically mint and inject short-lived OIDC ID Token (`Authorization: Bearer`)
                for <code className="text-cyan-300">roles/run.invoker</code>
              </span>
            </label>

            <button
              type="submit"
              disabled={savingConfig}
              className="w-full py-2.5 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white rounded-lg text-xs font-mono font-semibold transition-colors cursor-pointer"
            >
              {savingConfig ? 'Applying Policy...' : 'Update Proxy Tunnel Policy'}
            </button>
          </form>

          {/* Chart + JSON-RPC Probe */}
          <div className="xl:col-span-7 space-y-6">
            <div className="bg-[#0d111a] border border-white/10 rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-cyan-400" />
                  <h3 className="text-base font-semibold text-white">
                    Hop Latency Profile (Loopback vs IAM Cloud Run Bridge)
                  </h3>
                </div>
                <span className="text-xs font-mono text-slate-400 tabular-nums">
                  Total ~{state.metrics.estRoundTripMs} ms
                </span>
              </div>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={state.latencySeries}
                    margin={{ top: 8, right: 12, left: -12, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis
                      dataKey="hop"
                      tick={{ fill: '#94a3b8', fontSize: 10 }}
                      axisLine={{ stroke: '#334155' }}
                    />
                    <YAxis
                      unit="ms"
                      tick={{ fill: '#94a3b8', fontSize: 11 }}
                      axisLine={{ stroke: '#334155' }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#070a10',
                        borderColor: '#1e293b',
                        color: '#e2e8f0',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="loopbackMs" name="Loopback Local (ms)" fill="#38bdf8" />
                    <Bar dataKey="iamBridgeMs" name="IAM Cloud Run Hop (ms)" fill="#10b981" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Interactive MCP JSON-RPC Probe */}
            <div className="bg-[#0d111a] border border-white/10 rounded-xl p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-white">
                    Authenticated MCP Tunnel Probe (JSON-RPC 2.0)
                  </h3>
                  <p className="text-xs text-slate-400">
                    Simulates local client request through `gcloud run services proxy` IAM bearer
                    injection.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {(['initialize', 'tools/list', 'resources/list', 'health'] as const).map(
                    (m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => handleRunProbe(m)}
                        disabled={probing}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono cursor-pointer border ${
                          probeMethod === m && probeResult
                            ? 'bg-emerald-600/20 border-emerald-400/50 text-emerald-200'
                            : 'bg-[#070a10] border-white/15 text-slate-300 hover:text-white'
                        }`}
                      >
                        <Play className="w-3 h-3" />
                        <span>{m}</span>
                      </button>
                    )
                  )}
                </div>
              </div>

              {probeResult ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono px-3 py-2 bg-[#070a10] border border-white/10 rounded-lg">
                    <span className="text-slate-300">
                      Target: <span className="text-cyan-300">{probeResult.endpointUrl}</span>
                    </span>
                    <span
                      className={
                        probeResult.httpStatus === 200 ? 'text-emerald-400' : 'text-amber-400'
                      }
                    >
                      HTTP {probeResult.httpStatus} · {probeResult.totalLatencyMs} ms
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {probeResult.steps.map((s) => (
                      <div
                        key={s.step}
                        className="p-2.5 bg-[#070a10] border border-white/10 rounded-lg space-y-1"
                      >
                        <div className="flex items-center justify-between text-xs font-mono">
                          <span className="text-white font-semibold">{s.step}</span>
                          <span
                            className={s.status === 'PASS' ? 'text-emerald-400' : 'text-amber-400'}
                          >
                            {s.status} ({s.latencyMs} ms)
                          </span>
                        </div>
                        <p className="text-xs text-slate-400">{s.detail}</p>
                      </div>
                    ))}
                  </div>

                  <pre className="p-3 bg-[#070a10] border border-white/10 rounded-lg text-xs font-mono text-slate-200 overflow-x-auto max-h-52">
                    {JSON.stringify(probeResult.responsePayload, null, 2)}
                  </pre>
                </div>
              ) : (
                <div className="p-4 bg-[#070a10] border border-white/10 rounded-lg text-xs font-mono text-slate-400">
                  Select any JSON-RPC method above (`initialize`, `tools/list`, `resources/list`,
                  or `health`) to test the authenticated Cloud Run MCP proxy pipeline.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SUBVIEW 2: MCP TOOLS & CLIENT CONFIGS */}
      {activeView === 'tools' && (
        <div className="space-y-6">
          {/* Exposed Tools */}
          <div className="bg-[#0d111a] border border-white/10 rounded-xl p-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-white">
                  Tools Exposed by `{state.spec.serviceName}` ({filteredTools.length})
                </h3>
                <p className="text-xs text-slate-400">
                  All MCP calls travel through `{state.spec.proxyTargetUrl}` with principal IAM
                  credentials injected automatically.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={toolSearch}
                    onChange={(e) => setToolSearch(e.target.value)}
                    placeholder="Filter tools or IAM roles..."
                    className="pl-8 pr-3 py-1.5 bg-[#070a10] border border-white/15 rounded-lg text-xs font-mono text-white focus:outline-none focus:border-cyan-400"
                  />
                </div>
                <select
                  value={toolCategory}
                  onChange={(e) =>
                    setToolCategory(e.target.value as (typeof TOOL_CATEGORIES)[number])
                  }
                  className="px-3 py-1.5 bg-[#070a10] border border-white/15 rounded-lg text-xs font-mono text-white focus:outline-none focus:border-cyan-400"
                >
                  {TOOL_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c === 'all' ? 'All Categories' : c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredTools.map((tool) => (
                <div
                  key={tool.toolId}
                  className="p-4 bg-[#070a10] border border-white/10 rounded-lg flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-mono font-semibold text-cyan-300 truncate">
                        {tool.name}
                      </span>
                      <span className="text-[11px] font-mono text-slate-400 tabular-nums shrink-0">
                        ~{tool.avgLatencyMs} ms
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">{tool.description}</p>
                  </div>

                  <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2 text-[11px] font-mono">
                    <span className="text-slate-400 truncate">{tool.requiredIamRole}</span>
                    {onNavigateToTab && (
                      <button
                        onClick={() => onNavigateToTab(tool.linkedTab)}
                        className="flex items-center gap-1 text-cyan-400 hover:text-cyan-300 shrink-0 cursor-pointer"
                      >
                        <span>Open Hub</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Client Snippets */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {state.clientSnippets.map((item) => (
              <div
                key={item.id}
                className="bg-[#0d111a] border border-white/10 rounded-xl p-5 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-semibold text-white">{item.clientName}</h4>
                      <span className="text-xs font-mono text-slate-400">{item.filename}</span>
                    </div>
                    <button
                      onClick={() => handleCopy(item.id, item.snippet)}
                      className="flex items-center gap-1 px-2.5 py-1 bg-white/5 hover:bg-white/10 border border-white/10 rounded text-xs font-mono text-slate-200 cursor-pointer"
                    >
                      {copiedKey === item.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedKey === item.id ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>

                  <pre className="p-3 bg-[#070a10] border border-white/10 rounded-lg text-xs font-mono text-emerald-200 overflow-x-auto max-h-56">
                    {item.snippet}
                  </pre>
                </div>
              </div>
            ))}
          </div>

          {/* Cross-Tab Collaborations */}
          <div className="bg-[#0d111a] border border-white/10 rounded-xl p-5 space-y-3">
            <h3 className="text-base font-semibold text-white">
              Collaborating NEOXZ Platform Modules
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {state.integrations.map((link) => (
                <div
                  key={link.id}
                  className="p-3.5 bg-[#070a10] border border-white/10 rounded-lg flex flex-col justify-between gap-2"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-white">{link.title}</span>
                      <span className="text-[11px] font-mono text-cyan-400">{link.iamScope}</span>
                    </div>
                    <p className="text-xs text-slate-400">{link.relationship}</p>
                  </div>
                  {onNavigateToTab && (
                    <button
                      onClick={() => onNavigateToTab(link.targetTab)}
                      className="flex items-center gap-1 text-xs font-mono text-cyan-400 hover:text-cyan-300 cursor-pointer self-start"
                    >
                      <span>Collaborate in {link.title}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SUBVIEW 3: IAM AUTH & PROVENANCE */}
      {activeView === 'security' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-[#0d111a] border border-white/10 rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-white/10 pb-3">
              <Lock className="w-4 h-4 text-emerald-400" />
              <h3 className="text-base font-semibold text-white">
                Zero-Trust IAM Controls ({state.metrics.enforcedControlsPct}% Enforced)
              </h3>
            </div>

            <div className="space-y-3">
              {state.securityControls.map((ctrl) => (
                <div
                  key={ctrl.controlId}
                  className="p-3.5 bg-[#070a10] border border-white/10 rounded-lg space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-white">{ctrl.title}</span>
                      <span className="text-[11px] font-mono text-slate-400">[{ctrl.layer}]</span>
                    </div>
                    <span
                      className={`text-xs font-mono font-semibold ${
                        ctrl.enforced ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {ctrl.enforced ? 'ENFORCED' : 'ATTENTION'} · {ctrl.severity}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">{ctrl.guidance}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#0d111a] border border-white/10 rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-white/10 pb-3">
              <KeyRound className="w-4 h-4 text-cyan-400" />
              <h3 className="text-base font-semibold text-white">
                CLI & SDK Ingestion Provenance
              </h3>
            </div>

            <dl className="space-y-2.5 text-xs font-mono">
              <div className="flex justify-between gap-2 py-1.5 border-b border-white/5">
                <dt className="text-slate-400">gcloud CLI Status</dt>
                <dd className="text-white text-right">{state.spec.gcloudVersion}</dd>
              </div>
              <div className="flex justify-between gap-2 py-1.5 border-b border-white/5">
                <dt className="text-slate-400">Verification Mode</dt>
                <dd className="text-cyan-300">{state.spec.sourceMode}</dd>
              </div>
              <div className="flex justify-between gap-2 py-1.5 border-b border-white/5">
                <dt className="text-slate-400">Authorized Invoker</dt>
                <dd className="text-emerald-400">neilbalog07@gmail.com</dd>
              </div>
              <div className="flex justify-between gap-2 py-1.5 border-b border-white/5">
                <dt className="text-slate-400">Required IAM Role</dt>
                <dd className="text-white">{state.spec.iamRole}</dd>
              </div>
              <div className="flex justify-between gap-2 py-1.5 border-b border-white/5">
                <dt className="text-slate-400">Doc SHA-256 Digest</dt>
                <dd className="text-slate-300">{state.spec.docDigest}</dd>
              </div>
              <div className="flex justify-between gap-2 py-1.5 border-b border-white/5">
                <dt className="text-slate-400">Sovereign Checksum</dt>
                <dd className="text-slate-300">{state.spec.sovereignChecksum}</dd>
              </div>
              <div className="flex justify-between gap-2 py-1.5">
                <dt className="text-slate-400">Ingested At</dt>
                <dd className="text-slate-300">{state.spec.ingestedAt}</dd>
              </div>
            </dl>
          </div>
        </div>
      )}

      {/* SUBVIEW 4: GEMINI 4 COLLABORATION & FIRESTORE LEDGERS */}
      {activeView === 'collaborate' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div className="xl:col-span-6 space-y-5">
            <form
              onSubmit={handleCollaborate}
              className="bg-[#0d111a] border border-white/10 rounded-xl p-5 space-y-4"
            >
              <div className="flex items-center gap-2 border-b border-white/10 pb-3">
                <Sparkles className="w-4 h-4 text-cyan-400" />
                <h3 className="text-base font-semibold text-white">
                  Gemini 4 Hydrogen Proxy Architecture Workbench
                </h3>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  Focus Area
                </label>
                <select
                  value={collabFocus}
                  onChange={(e) => setCollabFocus(e.target.value as CloudRunMcpCollabFocus)}
                  className="w-full px-3 py-2 bg-[#070a10] border border-white/15 rounded-lg text-sm font-mono text-white focus:outline-none focus:border-cyan-400"
                >
                  {COLLAB_FOCUS_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  Architecture / Hardening Prompt
                </label>
                <textarea
                  rows={4}
                  value={collabPrompt}
                  onChange={(e) => setCollabPrompt(e.target.value)}
                  className="w-full px-3 py-2 bg-[#070a10] border border-white/15 rounded-lg text-sm text-white focus:outline-none focus:border-cyan-400"
                />
              </div>

              <button
                type="submit"
                disabled={collaborating}
                className="w-full py-2.5 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white rounded-lg text-xs font-mono font-semibold cursor-pointer"
              >
                {collaborating
                  ? 'Synthesizing with Gemini 4 Hydrogen...'
                  : 'Synthesize Cloud Run MCP Blueprint'}
              </button>
            </form>

            {/* Latest Syntheses */}
            <div className="space-y-4">
              {mergedCollaborations.length === 0 ? (
                <div className="p-5 bg-[#0d111a] border border-white/10 rounded-xl text-xs font-mono text-slate-400">
                  Run Gemini 4 Hydrogen above to synthesize IAM proxy steps, client wiring checks,
                  and Zero-Trust Cloud Run hardening blueprints.
                </div>
              ) : (
                mergedCollaborations.map((rec) => (
                  <div
                    key={rec.collabId}
                    className="p-5 bg-[#0d111a] border border-white/10 rounded-xl space-y-3"
                  >
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-cyan-400 uppercase">{rec.focusArea}</span>
                      <span className="text-slate-400">
                        {new Date(rec.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-sm text-slate-200 leading-relaxed">{rec.summary}</p>
                    {rec.proxySteps.length > 0 && (
                      <div className="space-y-1">
                        <div className="text-xs font-mono text-slate-400 uppercase">
                          Proxy Workflow Steps
                        </div>
                        <ul className="list-disc list-inside text-xs text-slate-300 space-y-1">
                          {rec.proxySteps.map((s, idx) => (
                            <li key={idx}>{s}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {rec.iamHardeningControls.length > 0 && (
                      <div className="space-y-1">
                        <div className="text-xs font-mono text-emerald-400 uppercase">
                          IAM Hardening Controls
                        </div>
                        <ul className="list-disc list-inside text-xs text-slate-300 space-y-1">
                          {rec.iamHardeningControls.map((c, idx) => (
                            <li key={idx}>{c}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    <div className="p-2.5 bg-[#070a10] border border-cyan-500/20 rounded-lg text-xs font-mono text-cyan-200">
                      Next Action: {rec.recommendedNextAction}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Firestore Snapshots Ledger */}
          <div className="xl:col-span-6 bg-[#0d111a] border border-white/10 rounded-xl p-5 space-y-4 self-start">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-emerald-400" />
                <h3 className="text-base font-semibold text-white">
                  Immutable Firestore Snapshots (`cloudRunMcpSnapshots`)
                </h3>
              </div>
              <span className="text-xs font-mono text-slate-400 tabular-nums">
                {snapshots.length} synced
              </span>
            </div>

            {snapshots.length === 0 ? (
              <p className="text-xs font-mono text-slate-400">
                No snapshots recorded yet. Click "Save Snapshot" above while signed in as
                neilbalog07@gmail.com to record a cryptographic checkpoint.
              </p>
            ) : (
              <div className="space-y-3">
                {snapshots.map((snap) => (
                  <div
                    key={snap.snapshotId}
                    className="p-3.5 bg-[#070a10] border border-white/10 rounded-lg space-y-1.5 text-xs font-mono"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-cyan-300 font-semibold">{snap.snapshotId}</span>
                      <span className="text-slate-400">
                        {new Date(snap.capturedAt).toLocaleString()}
                      </span>
                    </div>
                    <div className="text-emerald-300 truncate">{snap.command}</div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-slate-400">
                      <span>Region: {snap.region}</span>
                      <span>Port: {snap.localPort}</span>
                      <span>Controls: {snap.enforcedControlsPct}%</span>
                      <span>Checksum: {snap.sovereignChecksum.slice(0, 12)}...</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
