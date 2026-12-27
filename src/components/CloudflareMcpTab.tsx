import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle,
  Code2,
  Copy,
  Database,
  ExternalLink,
  Globe,
  Lock,
  Play,
  RefreshCw,
  Save,
  Search,
  Share2,
  ShieldCheck,
  Sliders,
  Sparkles,
  Zap,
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
  CloudflareExecuteRunResult,
  CloudflareMcpCollabFocus,
  CloudflareMcpCollaborationRecord,
  CloudflareMcpStateResponse,
  CloudflareSearchRunResult,
} from '../types/cloudflareMcp';

interface CloudflareMcpTabProps {
  onNavigateToTab?: (tab: string) => void;
}

type CfSubView = 'domains' | 'as-guide' | 'schema' | 'search' | 'execute' | 'collaborate';

interface FirestoreCloudflareMcpSnapshotDoc {
  snapshotId: string;
  schemaDigest: string;
  sourceMode: 'LIVE_SCHEMA_REACHABLE' | 'CANONICAL_INLINE_CACHE';
  toolCount: number;
  indexedEndpointsCount: number;
  allowReadOnlyOperationsOnly: boolean;
  strictStaticCodeGuard: boolean;
  tokenReductionPct: number;
  sovereignChecksum: string;
  enforcedBy: string;
  capturedAt: string;
}

const SEARCH_PRESETS = [
  {
    label: 'List GET DNS & Zone endpoints',
    code: `async () => {\n  return Object.entries(spec.paths)\n    .filter(([path, methods]) => (path.includes('/zones') || path.includes('dns')) && methods.get);\n}`,
  },
  {
    label: 'Workers & R2 Storage APIs',
    code: `async () => {\n  return Object.entries(spec.paths)\n    .filter(([path]) => path.includes('workers') || path.includes('r2'));\n}`,
  },
  {
    label: 'Zero Trust Access & WAF Rulesets',
    code: `async () => {\n  return Object.entries(spec.paths)\n    .filter(([path]) => path.includes('access') || path.includes('rulesets'));\n}`,
  },
];

const EXECUTE_PRESETS = [
  {
    label: 'Verify Token (GET /user/tokens/verify)',
    operationKey: 'verify_token',
    code: `async () => {\n  return await cloudflare.request({ method: 'GET', path: '/user/tokens/verify' });\n}`,
  },
  {
    label: 'List Zones (GET /zones)',
    operationKey: 'list_zones',
    code: `async () => {\n  return await cloudflare.request({ method: 'GET', path: '/zones', query: { per_page: 10 } });\n}`,
  },
  {
    label: 'List Workers Scripts (GET /workers/scripts)',
    operationKey: 'list_workers_scripts',
    code: `async () => {\n  return await cloudflare.request({ method: 'GET', path: '/accounts/{account_id}/workers/scripts' });\n}`,
  },
  {
    label: 'Test Read-Only Guard (POST dns_records)',
    operationKey: 'create_dns_record',
    code: `async () => {\n  return await cloudflare.request({ method: 'POST', path: '/zones/{zone_id}/dns_records' });\n}`,
  },
];

const COLLAB_FOCUS_OPTIONS: Array<{ id: CloudflareMcpCollabFocus; label: string }> = [
  { id: 'code_mode_search', label: 'Code Mode OpenAPI Search & $ref Inlining' },
  { id: 'worker_isolate_execution', label: 'Worker Isolate Execution & Safe Routing' },
  { id: 'token_budget_optimization', label: '99.9% Context Token Budget Optimization' },
  { id: 'zero_trust_api_scoping', label: 'Zero-Trust Read-Only Policy & Scopes' },
];

export default function CloudflareMcpTab({ onNavigateToTab }: CloudflareMcpTabProps) {
  const [state, setState] = useState<CloudflareMcpStateResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [ingesting, setIngesting] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);
  const [searching, setSearching] = useState(false);
  const [executing, setExecuting] = useState(false);
  const [collaborating, setCollaborating] = useState(false);
  const [persistingSnapshot, setPersistingSnapshot] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [ingestingDomain, setIngestingDomain] = useState(false);
  const [propagatingDomain, setPropagatingDomain] = useState(false);
  const [domainInputUrl, setDomainInputUrl] = useState('https://neoxz-engineering-inc.pages.dev/');
  const [alternateForDomain, setAlternateForDomain] = useState('neoxz.com');

  const [activeView, setActiveView] = useState<CfSubView>('as-guide');
  const [probingAsGuide, setProbingAsGuide] = useState(false);
  const [asGuideNotice, setAsGuideNotice] = useState<string | null>(null);

  // Config state
  const [allowReadOnly, setAllowReadOnly] = useState(true);
  const [strictCodeGuard, setStrictCodeGuard] = useState(true);
  const [maxResponseBytes, setMaxResponseBytes] = useState(65536);
  const [timeoutMs, setTimeoutMs] = useState(5000);

  // Search workbench state
  const [searchCode, setSearchCode] = useState(SEARCH_PRESETS[0].code);
  const [searchResult, setSearchResult] = useState<CloudflareSearchRunResult | null>(null);
  const [expandedEndpointId, setExpandedEndpointId] = useState<string | null>('cf-op-dns-list');

  // Execute workbench state
  const [executeOpKey, setExecuteOpKey] = useState('verify_token');
  const [executeCode, setExecuteCode] = useState(EXECUTE_PRESETS[0].code);
  const [executeResult, setExecuteResult] = useState<CloudflareExecuteRunResult | null>(null);

  // Gemini 4 collaboration state
  const [collabFocus, setCollabFocus] = useState<CloudflareMcpCollabFocus>('code_mode_search');
  const [collabPrompt, setCollabPrompt] = useState(
    'Design how NEOXZ Sovereign Admin uses Cloudflare Code Mode (search + execute with inline $refs) alongside Cloud Run MCP Proxy and OAS 3.2.1 validation without runtime eval risks.'
  );

  // Firestore collections
  const [snapshots, setSnapshots] = useState<FirestoreCloudflareMcpSnapshotDoc[]>([]);
  const [firestoreCollabs, setFirestoreCollabs] = useState<CloudflareMcpCollaborationRecord[]>([]);

  const applyConfigFromState = (next: CloudflareMcpStateResponse) => {
    setAllowReadOnly(next.config.allowReadOnlyOperationsOnly);
    setStrictCodeGuard(next.config.strictStaticCodeGuard);
    setMaxResponseBytes(next.config.maxResponseBytes);
    setTimeoutMs(next.config.timeoutMs);
    if (next.lastSearch) setSearchResult(next.lastSearch);
    if (next.lastExecute) setExecuteResult(next.lastExecute);
  };

  const fetchState = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/cloudflare-mcp/state');
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Failed to load Cloudflare Code Mode MCP state.');
      }
      setState(data.state);
      applyConfigFromState(data.state);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to load Cloudflare Code Mode MCP state.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchState();
  }, []);

  useEffect(() => {
    const email = auth?.currentUser?.email;
    if (!db || !email) return;

    const snapQuery = query(
      collection(db, 'cloudflareMcpSnapshots'),
      where('enforcedBy', '==', 'neilbalog07@gmail.com'),
      orderBy('capturedAt', 'desc'),
      limit(8)
    );
    const unsubSnaps = onSnapshot(
      snapQuery,
      (snap) => {
        const docs: FirestoreCloudflareMcpSnapshotDoc[] = [];
        snap.forEach((d) => docs.push(d.data() as FirestoreCloudflareMcpSnapshotDoc));
        setSnapshots(docs);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'cloudflareMcpSnapshots')
    );

    const collabQuery = query(
      collection(db, 'cloudflareMcpCollaborations'),
      where('enforcedBy', '==', 'neilbalog07@gmail.com'),
      orderBy('createdAt', 'desc'),
      limit(8)
    );
    const unsubCollabs = onSnapshot(
      collabQuery,
      (snap) => {
        const docs: CloudflareMcpCollaborationRecord[] = [];
        snap.forEach((d) => docs.push(d.data() as CloudflareMcpCollaborationRecord));
        setFirestoreCollabs(docs);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'cloudflareMcpCollaborations')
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
      setErrorMsg('Clipboard access denied.');
    }
  };

  const handleReingest = async () => {
    setIngesting(true);
    setErrorMsg(null);
    setStatusNotice(null);
    try {
      const res = await fetch('/api/cloudflare-mcp/ingest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tools: state?.tools }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Schema re-ingestion failed.');
      }
      setState(data.state);
      applyConfigFromState(data.state);
      setStatusNotice(
        `Verified 2-tool Code Mode schema (${data.sourceMode}) · Digest ${data.schemaDigest.slice(0, 12)}`
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Ingestion failed.');
    } finally {
      setIngesting(false);
    }
  };

  const handleIngestDomain = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIngestingDomain(true);
    setErrorMsg(null);
    setStatusNotice(null);
    try {
      const res = await fetch('/api/cloudflare-mcp/ingest-domain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          domainUrl: domainInputUrl.trim(),
          alternateForDomain: alternateForDomain.trim() || 'neoxz.com',
          propagateAll: true,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Cloudflare domain ingestion failed.');
      }
      setState(data.state);
      applyConfigFromState(data.state);
      setStatusNotice(
        `Ingested ${data.ingestedDomain.url} (${data.ingestedDomain.status} · HTTP ${
          data.ingestedDomain.httpStatus ?? 'DNS'
        }) and propagated across ${data.domainMesh.propagatedCount}/${
          data.domainMesh.totalSitesCount
        } NEOXZ sites as alternate to ${data.domainMesh.primaryDomain}.`
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Cloudflare domain ingestion error.');
    } finally {
      setIngestingDomain(false);
    }
  };

  const handlePropagateAllSites = async () => {
    setPropagatingDomain(true);
    setErrorMsg(null);
    setStatusNotice(null);
    try {
      const res = await fetch('/api/cloudflare-mcp/propagate-domain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          alternateUrl: domainInputUrl.trim() || state?.domainMesh?.alternateDomain,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Failed to propagate alternate domain.');
      }
      setState(data.state);
      setStatusNotice(
        `Propagated ${data.domainMesh.alternateDomain} across ${data.domainMesh.propagatedCount}/${data.domainMesh.totalSitesCount} NEOXZ sites (alternate to ${data.domainMesh.primaryDomain}).`
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Propagation failed.');
    } finally {
      setPropagatingDomain(false);
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    setErrorMsg(null);
    setStatusNotice(null);
    try {
      const res = await fetch('/api/cloudflare-mcp/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          allowReadOnlyOperationsOnly: allowReadOnly,
          strictStaticCodeGuard: strictCodeGuard,
          maxResponseBytes,
          timeoutMs,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Failed to save isolate policy.');
      }
      setState(data.state);
      applyConfigFromState(data.state);
      setStatusNotice(
        `Updated Cloudflare Code Mode policy (readOnly=${data.config.allowReadOnlyOperationsOnly}, timeout=${data.config.timeoutMs}ms).`
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Policy update failed.');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleRunSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSearching(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/cloudflare-mcp/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: searchCode }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Cloudflare OpenAPI search failed.');
      }
      setSearchResult(data.result);
      if (data.state) setState(data.state);
      if (data.result?.matches?.[0]?.endpointId) {
        setExpandedEndpointId(data.result.matches[0].endpointId);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Search execution error.');
    } finally {
      setSearching(false);
    }
  };

  const handleRunExecute = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setExecuting(true);
    setErrorMsg(null);
    setStatusNotice(null);
    try {
      const res = await fetch('/api/cloudflare-mcp/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          operationKey: executeOpKey,
          code: executeCode,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Cloudflare API execute failed.');
      }
      setExecuteResult(data.result);
      if (data.state) setState(data.state);
      setStatusNotice(
        `execute() completed (${data.result.executionMode} · HTTP ${data.result.httpStatus} · ${data.result.latencyMs} ms)`
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Execute call error.');
    } finally {
      setExecuting(false);
    }
  };

  const handlePersistSnapshot = async () => {
    if (!state) return;
    if (!db || !auth?.currentUser?.email) {
      setErrorMsg('Sign in as neilbalog07@gmail.com to save Cloudflare MCP snapshots.');
      return;
    }
    setPersistingSnapshot(true);
    setErrorMsg(null);
    setStatusNotice(null);

    const snapshotId = `cf-mcp-snap-${Date.now().toString(36)}`;
    const docData: FirestoreCloudflareMcpSnapshotDoc = {
      snapshotId,
      schemaDigest: state.schemaDigest,
      sourceMode: state.sourceMode,
      toolCount: state.metrics.toolCount,
      indexedEndpointsCount: state.metrics.indexedEndpointsCount,
      allowReadOnlyOperationsOnly: state.config.allowReadOnlyOperationsOnly,
      strictStaticCodeGuard: state.config.strictStaticCodeGuard,
      tokenReductionPct: state.metrics.tokenReductionPct,
      sovereignChecksum: state.schemaDigest,
      enforcedBy: 'neilbalog07@gmail.com',
      capturedAt: new Date().toISOString(),
    };

    try {
      await setDoc(doc(db, 'cloudflareMcpSnapshots', snapshotId), docData);
      setStatusNotice(`Saved snapshot ${snapshotId} to Firestore.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `cloudflareMcpSnapshots/${snapshotId}`);
    } finally {
      setPersistingSnapshot(false);
    }
  };

  const handleCollaborate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!collabPrompt.trim()) {
      setErrorMsg('Enter an architecture prompt for Gemini 4 Hydrogen.');
      return;
    }
    setCollaborating(true);
    setErrorMsg(null);
    setStatusNotice(null);

    try {
      const res = await fetch('/api/cloudflare-mcp/collaborate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          focusArea: collabFocus,
          prompt: collabPrompt.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Gemini 4 collaboration failed.');
      }
      if (data.state) setState(data.state);

      if (db && auth?.currentUser?.email && data.collaboration) {
        try {
          await setDoc(
            doc(db, 'cloudflareMcpCollaborations', data.collaboration.collabId),
            data.collaboration
          );
        } catch (fsErr) {
          handleFirestoreError(
            fsErr,
            OperationType.CREATE,
            `cloudflareMcpCollaborations/${data.collaboration.collabId}`
          );
        }
      }

      setStatusNotice('Gemini 4 Hydrogen Code Mode blueprint ready.');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Collaboration request failed.');
    } finally {
      setCollaborating(false);
    }
  };

  const mergedCollaborations = useMemo(() => {
    const map = new Map<string, CloudflareMcpCollaborationRecord>();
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
        <RefreshCw className="w-5 h-5 text-orange-400 animate-spin" />
        <span className="text-sm font-mono">Loading Cloudflare Code Mode MCP schema...</span>
      </div>
    );
  }

  if (!state) {
    return (
      <div className="p-8 bg-[#0d111a] border border-red-500/30 rounded-xl space-y-3">
        <div className="flex items-center gap-2 text-red-400 font-semibold">
          <AlertTriangle className="w-5 h-5" />
          <span>Cloudflare Code Mode MCP state unavailable</span>
        </div>
        {errorMsg && <p className="text-sm text-slate-300">{errorMsg}</p>}
        <button
          onClick={fetchState}
          className="px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-lg text-xs font-mono font-semibold cursor-pointer"
        >
          Retry Sync
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-[#0d111a] border border-white/10 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-medium tracking-wider uppercase text-orange-400">
              <Zap className="w-4 h-4" />
              <span>Cloudflare Code Mode MCP (search + execute)</span>
            </div>
            <h2 className="text-2xl font-semibold tracking-tight text-white">
              Cloudflare OpenAPI Code Mode & Safe Isolate Bridge
            </h2>
            <p className="text-sm text-slate-400 max-w-3xl">
              Ingests the 2-tool MCP specification (<code className="text-orange-300 font-mono">search</code>{' '}
              over inline pre-resolved OpenAPI specs and <code className="text-orange-300 font-mono">execute</code>{' '}
              against Cloudflare v4 endpoints) cutting context overhead by 99.9%.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleReingest}
              disabled={ingesting}
              className="flex items-center gap-2 px-3.5 py-2 bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-white rounded-lg text-xs font-mono font-semibold cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${ingesting ? 'animate-spin' : ''}`} />
              <span>{ingesting ? 'Verifying Spec...' : 'Re-Ingest Tool Schema'}</span>
            </button>
            <button
              onClick={handlePersistSnapshot}
              disabled={persistingSnapshot}
              className="flex items-center gap-2 px-3.5 py-2 bg-[#131926] hover:bg-[#1a2234] border border-white/15 disabled:opacity-50 text-slate-100 rounded-lg text-xs font-mono font-semibold cursor-pointer whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5 text-emerald-400" />
              <span>{persistingSnapshot ? 'Saving...' : 'Save Snapshot'}</span>
            </button>
            <a
              href={state.specSourceUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 px-3 py-2 bg-[#131926] hover:bg-[#1a2234] border border-white/10 text-slate-300 rounded-lg text-xs font-mono whitespace-nowrap"
            >
              <span>Cloudflare OpenAPI</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* KPI Strip */}
        <div className="mt-5 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#070a10] border border-white/10 rounded-lg p-3.5">
            <div className="text-xs font-medium tracking-wider uppercase text-slate-400">
              Ingested MCP Tools
            </div>
            <div className="mt-1 text-lg font-mono font-semibold text-white tabular-nums">
              {state.metrics.toolCount} tools (`search`, `execute`)
            </div>
            <div className="mt-0.5 text-xs font-mono text-slate-400">
              {state.metrics.tokenReductionPct}% token footprint reduction
            </div>
          </div>

          <div className="bg-[#070a10] border border-white/10 rounded-lg p-3.5">
            <div className="text-xs font-medium tracking-wider uppercase text-slate-400">
              Inline $ref Endpoints
            </div>
            <div className="mt-1 text-lg font-mono font-semibold text-orange-300 tabular-nums">
              {state.metrics.indexedEndpointsCount} specs · {state.metrics.preResolvedRefsTotal} $refs
            </div>
            <div className="mt-0.5 text-xs font-mono text-slate-400">
              Zero runtime pointer lookups
            </div>
          </div>

          <div className="bg-[#070a10] border border-white/10 rounded-lg p-3.5">
            <div className="text-xs font-medium tracking-wider uppercase text-slate-400">
              Isolate Policy Guard
            </div>
            <div className="mt-1 text-lg font-mono font-semibold text-emerald-400">
              {state.config.allowReadOnlyOperationsOnly ? 'READ-ONLY LOCKED' : 'CUSTOM SCOPES'}
            </div>
            <div className="mt-0.5 text-xs font-mono text-slate-400">
              Static guard {state.config.strictStaticCodeGuard ? 'ON' : 'OFF'} · No runtime eval
            </div>
          </div>

          <div className="bg-[#070a10] border border-white/10 rounded-lg p-3.5">
            <div className="text-xs font-medium tracking-wider uppercase text-slate-400">
              API Credential State
            </div>
            <div className="mt-1 text-base font-mono font-semibold text-white">
              {state.metrics.liveTokenConfigured ? 'CLOUDFLARE TOKEN LIVE' : 'POLICY DRY-RUN'}
            </div>
            <div className="mt-0.5 text-xs font-mono text-slate-400">
              Source: {state.sourceMode}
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

      {/* Sub-view Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
        {(
          [
            { id: 'domains', label: 'Cloudflare Domain Mesh & Propagation', icon: Globe },
            { id: 'as-guide', label: 'AS & BGP Learning Guide', icon: Share2 },
            { id: 'schema', label: 'Code Mode Tools & Token Economics', icon: Code2 },
            { id: 'search', label: 'search() OpenAPI Explorer', icon: Search },
            { id: 'execute', label: 'execute() Safe Sandbox & Policy', icon: Play },
            { id: 'collaborate', label: 'Gemini 4 Collaboration & Ledger', icon: Sparkles },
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
                  ? 'bg-orange-600/20 border-orange-400/50 text-orange-200'
                  : 'bg-[#0d111a] border-white/10 text-slate-400 hover:text-white hover:border-white/20'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* SUBVIEW 0: CLOUDFLARE DOMAIN MESH & CROSS-SITE PROPAGATION */}
      {activeView === 'domains' && state.domainMesh && (
        <div className="space-y-6">
          {/* Domain Ingest & Propagate Control Bar */}
          <form
            onSubmit={handleIngestDomain}
            className="bg-[#0d111a] border border-orange-500/30 rounded-xl p-5 space-y-4"
          >
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 border-b border-white/10 pb-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-orange-400">
                  <Globe className="w-4 h-4" />
                  <span>Cloudflare Pages Alternate Edge &amp; NEOXZ Domain Propagation</span>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Ingest and live-probe Cloudflare domains (HTTPS + DNS A/CNAME + cf-ray) and
                  propagate <code className="text-orange-300">{state.domainMesh.alternateDomain}</code>{' '}
                  across every NEOXZ surface as active alternate while{' '}
                  <code className="text-emerald-300">{state.domainMesh.primaryDomain}</code> goes live.
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs font-mono">
                <span className="px-2.5 py-1 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300">
                  {state.domainMesh.propagatedCount}/{state.domainMesh.totalSitesCount} Sites Propagated
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
              <div className="lg:col-span-5">
                <label className="block text-xs font-mono text-slate-400 mb-1">
                  Cloudflare Domain URL to Ingest
                </label>
                <input
                  type="url"
                  value={domainInputUrl}
                  onChange={(e) => setDomainInputUrl(e.target.value)}
                  placeholder="https://neoxz-engineering-inc.pages.dev/"
                  className="w-full px-3 py-2 bg-[#070a10] border border-white/15 rounded-lg text-xs font-mono text-white focus:outline-none focus:border-orange-400"
                />
              </div>
              <div className="lg:col-span-3">
                <label className="block text-xs font-mono text-slate-400 mb-1">
                  Alternate For Primary Domain
                </label>
                <input
                  type="text"
                  value={alternateForDomain}
                  onChange={(e) => setAlternateForDomain(e.target.value)}
                  placeholder="neoxz.com"
                  className="w-full px-3 py-2 bg-[#070a10] border border-white/15 rounded-lg text-xs font-mono text-emerald-300 focus:outline-none focus:border-orange-400"
                />
              </div>
              <div className="lg:col-span-4 flex flex-wrap gap-2">
                <button
                  type="submit"
                  disabled={ingestingDomain}
                  className="flex-1 flex items-center justify-center gap-1.5 px-3.5 py-2 bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-white rounded-lg text-xs font-mono font-semibold cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${ingestingDomain ? 'animate-spin' : ''}`} />
                  <span>{ingestingDomain ? 'Probing Live...' : 'Ingest & Live Probe'}</span>
                </button>
                <button
                  type="button"
                  onClick={handlePropagateAllSites}
                  disabled={propagatingDomain}
                  className="flex-1 flex items-center justify-center gap-1.5 px-3.5 py-2 bg-emerald-700 hover:bg-emerald-600 disabled:opacity-50 text-white rounded-lg text-xs font-mono font-semibold cursor-pointer whitespace-nowrap"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>{propagatingDomain ? 'Propagating...' : 'Propagate All Sites'}</span>
                </button>
              </div>
            </div>
          </form>

          {/* Ingested Domain Telemetry Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {state.domainMesh.ingestedDomains.map((dom) => (
              <div
                key={dom.domainId}
                className="bg-[#0d111a] border border-white/10 rounded-xl p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
                      <span
                        className={
                          dom.role === 'CLOUDFLARE_ALTERNATE_ACTIVE'
                            ? 'text-orange-300 font-semibold'
                            : 'text-emerald-300 font-semibold'
                        }
                      >
                        {dom.role === 'CLOUDFLARE_ALTERNATE_ACTIVE'
                          ? 'Cloudflare Alternate Live'
                          : 'Primary Going Live'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{dom.provider}</span>
                      {dom.httpProtocol && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{dom.httpProtocol}</span>
                        </>
                      )}
                    </div>
                    <a
                      href={dom.url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1.5 inline-flex items-center gap-1.5 text-base font-mono font-semibold text-white hover:text-orange-300 break-all"
                    >
                      <span>{dom.url}</span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    </a>
                    {dom.pageTitle && (
                      <div className="text-xs text-slate-300 mt-1">
                        Title: <span className="text-white font-medium">{dom.pageTitle}</span>
                      </div>
                    )}
                  </div>
                  <div className="text-right font-mono text-xs shrink-0 tabular-nums">
                    <div
                      className={
                        dom.httpStatus && dom.httpStatus < 400
                          ? 'text-emerald-400 font-semibold'
                          : 'text-amber-300 font-semibold'
                      }
                    >
                      {dom.httpStatus ? `HTTP ${dom.httpStatus}` : dom.status}
                    </div>
                    <div className="text-slate-400 mt-0.5">
                      {dom.latencyMs} ms
                      {dom.contentBytes > 0 ? ` · ${dom.contentBytes.toLocaleString()} B` : ''}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2.5 text-xs font-mono">
                  <div className="py-1.5 border-b border-white/5">
                    <div className="text-slate-400 text-[11px]">DNS A (IPv4)</div>
                    <div className="text-white mt-0.5 truncate tabular-nums">
                      {dom.dnsARecords.length > 0 ? dom.dnsARecords.join(', ') : 'Pending resolve'}
                    </div>
                  </div>
                  <div className="py-1.5 border-b border-white/5">
                    <div className="text-slate-400 text-[11px]">DNS AAAA (IPv6)</div>
                    <div className="text-white mt-0.5 truncate tabular-nums">
                      {dom.dnsAaaaRecords?.length > 0 ? dom.dnsAaaaRecords.join(', ') : 'None / IPv4 Edge'}
                    </div>
                  </div>
                  <div className="py-1.5 border-b border-white/5">
                    <div className="text-slate-400 text-[11px]">Cloudflare Edge / CF-RAY</div>
                    <div className="text-orange-300 mt-0.5 truncate">
                      {dom.cfRay || dom.serverHeader || 'cloudflare'}
                    </div>
                  </div>
                  <div className="py-1.5 border-b border-white/5">
                    <div className="text-slate-400 text-[11px]">Paired / Alternate Target</div>
                    <div className="text-emerald-300 mt-0.5 truncate">{dom.alternateForDomain}</div>
                  </div>
                  <div className="py-1.5 border-b border-white/5 sm:col-span-2">
                    <div className="text-slate-400 text-[11px]">TLS &amp; Payload SHA-256</div>
                    <div className="text-slate-200 mt-0.5 truncate tabular-nums">
                      {dom.tlsActive ? 'TLS HTTPS' : 'DNS'}
                      {dom.contentSha256 ? ` · sha256:${dom.contentSha256.slice(0, 24)}...` : ''}
                      {` · chk:${dom.sovereignChecksum.slice(0, 10)}`}
                    </div>
                  </div>
                </div>

                {dom.securityHeaders &&
                  (dom.securityHeaders.cacheControl ||
                    dom.securityHeaders.referrerPolicy ||
                    dom.securityHeaders.xContentTypeOptions) && (
                    <div className="pt-2 border-t border-white/10 space-y-1.5 text-xs font-mono">
                      <div className="text-[11px] uppercase tracking-wider text-slate-400">
                        Edge Security &amp; Cache Headers
                      </div>
                      <div className="text-slate-300 flex flex-wrap gap-x-4 gap-y-1 text-[11px]">
                        {dom.securityHeaders.cacheControl && (
                          <span>cache-control: {dom.securityHeaders.cacheControl}</span>
                        )}
                        {dom.securityHeaders.referrerPolicy && (
                          <span>referrer-policy: {dom.securityHeaders.referrerPolicy}</span>
                        )}
                        {dom.securityHeaders.xContentTypeOptions && (
                          <span>x-content-type-options: {dom.securityHeaders.xContentTypeOptions}</span>
                        )}
                        {dom.securityHeaders.accessControlAllowOrigin && (
                          <span>acao: {dom.securityHeaders.accessControlAllowOrigin}</span>
                        )}
                      </div>
                    </div>
                  )}

                {dom.ingestedManifest && (
                  <div className="pt-3 border-t border-white/10 space-y-2.5 text-xs font-mono">
                    <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-orange-300">
                      <span>Ingested Runtime Manifest</span>
                      <span className="text-slate-400 normal-case">
                        {dom.ingestedManifest.mountNodeId
                          ? `Mount #${dom.ingestedManifest.mountNodeId}`
                          : 'HTML Document'}
                        {dom.ingestedManifest.tailwindCdnUrl ? ' · Tailwind CDN' : ''}
                      </span>
                    </div>

                    {dom.ingestedManifest.importMapPackages.length > 0 && (
                      <div className="space-y-1">
                        <div className="text-[11px] text-slate-400">
                          Import Map Modules ({dom.ingestedManifest.importMapPackages.length})
                        </div>
                        <div className="divide-y divide-white/5 border-t border-white/5">
                          {dom.ingestedManifest.importMapPackages.map((pkg) => (
                            <div
                              key={`${pkg.name}-${pkg.specifier}`}
                              className="py-1 flex items-center justify-between gap-3 text-[11px]"
                            >
                              <span className="text-white font-semibold truncate">{pkg.name}</span>
                              <span className="text-slate-400 truncate text-right">{pkg.specifier}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Propagated NEOXZ Sites Table */}
          <div className="bg-[#0d111a] border border-white/10 rounded-xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <h3 className="text-base font-semibold text-white">
                  Propagated NEOXZ Site Registry (Alternate Failover Active)
                </h3>
              </div>
              <span className="text-xs font-mono text-slate-400">
                Checksum: {state.domainMesh.sovereignChecksum.slice(0, 14)}...
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs font-mono">
                <thead>
                  <tr className="border-b border-white/10 text-slate-400 uppercase text-[11px]">
                    <th className="py-2.5 pr-3">NEOXZ Site / Service</th>
                    <th className="py-2.5 pr-3">Primary Endpoint</th>
                    <th className="py-2.5 pr-3">Cloudflare Alternate</th>
                    <th className="py-2.5 pr-3">State</th>
                    <th className="py-2.5 text-right">Hub</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {state.domainMesh.propagatedSites.map((site) => (
                    <tr key={site.siteId} className="hover:bg-white/[0.02]">
                      <td className="py-2.5 pr-3">
                        <div className="text-white font-semibold">{site.siteName}</div>
                        <div className="text-[11px] text-slate-400">{site.category}</div>
                      </td>
                      <td className="py-2.5 pr-3 text-slate-300">
                        <span className="break-all">{site.primaryUrl}</span>
                        <span
                          className={`ml-2 text-[10px] px-1.5 py-0.5 rounded border ${
                            site.primaryStatus === 'GOING_LIVE'
                              ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                              : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                          }`}
                        >
                          {site.primaryStatus}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3">
                        <a
                          href={site.alternateUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-orange-300 hover:underline inline-flex items-center gap-1"
                        >
                          <span>{site.alternateUrl}</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      </td>
                      <td className="py-2.5 pr-3">
                        <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px]">
                          {site.propagationStatus}
                        </span>
                      </td>
                      <td className="py-2.5 text-right">
                        {onNavigateToTab && site.tabId !== 'cloudflare-mcp' ? (
                          <button
                            type="button"
                            onClick={() => onNavigateToTab(site.tabId)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#070a10] hover:bg-[#131926] border border-white/10 rounded text-slate-200 cursor-pointer"
                          >
                            <span>Open</span>
                            <ArrowRight className="w-3 h-3 text-orange-400" />
                          </button>
                        ) : (
                          <span className="text-slate-500">Active</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUBVIEW 1: SCHEMA & TOKEN ECONOMICS */}
      {activeView === 'schema' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div className="xl:col-span-6 space-y-4">
            <div className="bg-[#0d111a] border border-white/10 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <h3 className="text-base font-semibold text-white">
                  Ingested MCP Tool Definitions (Verbatim)
                </h3>
                <button
                  onClick={() =>
                    handleCopy('cf-schema', JSON.stringify(state.tools, null, 2))
                  }
                  className="flex items-center gap-1.5 px-2.5 py-1 bg-white/5 hover:bg-white/10 border border-white/10 rounded text-xs font-mono text-slate-200 cursor-pointer"
                >
                  {copiedKey === 'cf-schema' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedKey === 'cf-schema' ? 'Copied' : 'Copy JSON'}</span>
                </button>
              </div>

              <pre className="p-3.5 bg-[#070a10] border border-white/10 rounded-lg text-xs font-mono text-orange-200 overflow-x-auto max-h-96">
                {JSON.stringify(state.tools, null, 2)}
              </pre>
            </div>
          </div>

          <div className="xl:col-span-6 space-y-6">
            <div className="bg-[#0d111a] border border-white/10 rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-orange-400" />
                  <h3 className="text-base font-semibold text-white">
                    Context Window Token Footprint Comparison
                  </h3>
                </div>
                <span className="text-xs font-mono text-emerald-400">99.9% savings</span>
              </div>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={state.tokenComparisonSeries}
                    margin={{ top: 8, right: 12, left: 10, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis
                      dataKey="architecture"
                      tick={{ fill: '#94a3b8', fontSize: 10 }}
                      axisLine={{ stroke: '#334155' }}
                    />
                    <YAxis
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
                    <Bar dataKey="tokens" name="Prompt Tokens Consumed" fill="#f97316" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {onNavigateToTab && (
              <div className="bg-[#0d111a] border border-white/10 rounded-xl p-5 space-y-3">
                <h3 className="text-sm font-semibold text-white">
                  Collaborating NEOXZ Platform Hubs
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
                  {[
                    { tab: 'oas-spec', label: 'OpenAPI v3.2.1 Specification Hub' },
                    { tab: 'cloud-run-mcp', label: 'Cloud Run MCP Server Proxy' },
                    { tab: 'mcp-toolbox', label: 'MCP Toolbox for Databases' },
                    { tab: 'do-not-sabotage', label: 'DoNotSabotage Calibration' },
                  ].map((link) => (
                    <button
                      key={link.tab}
                      onClick={() => onNavigateToTab(link.tab)}
                      className="flex items-center justify-between p-3 bg-[#070a10] hover:bg-[#131926] border border-white/10 rounded-lg text-slate-200 cursor-pointer"
                    >
                      <span>{link.label}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-orange-400" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUBVIEW 2: search() EXPLORER */}
      {activeView === 'search' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <form
            onSubmit={handleRunSearch}
            className="xl:col-span-5 bg-[#0d111a] border border-white/10 rounded-xl p-5 space-y-4 self-start"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Search className="w-4 h-4 text-orange-400" />
                <h3 className="text-base font-semibold text-white">
                  `search(&#123; code &#125;)` Runner
                </h3>
              </div>
              <span className="text-xs font-mono text-slate-400">Safe Static Evaluator</span>
            </div>

            <div className="flex flex-wrap gap-2">
              {SEARCH_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setSearchCode(preset.code)}
                  className="px-2.5 py-1 bg-[#070a10] hover:bg-[#131926] border border-white/10 rounded text-[11px] font-mono text-slate-300 cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <textarea
              rows={6}
              value={searchCode}
              onChange={(e) => setSearchCode(e.target.value)}
              className="w-full p-3 bg-[#070a10] border border-white/15 rounded-lg text-xs font-mono text-orange-200 focus:outline-none focus:border-orange-400"
            />

            <button
              type="submit"
              disabled={searching}
              className="w-full py-2.5 bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-white rounded-lg text-xs font-mono font-semibold cursor-pointer"
            >
              {searching ? 'Querying Inline Spec...' : 'Run search({ code })'}
            </button>
          </form>

          <div className="xl:col-span-7 bg-[#0d111a] border border-white/10 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-white">
                Pre-Resolved Inline OpenAPI Matches (
                {searchResult ? searchResult.matchedCount : state.endpoints.length})
              </h3>
              {searchResult && (
                <span className="text-xs font-mono text-emerald-400 tabular-nums">
                  {searchResult.latencyMs} ms · Saved {searchResult.rawSpecTokensSavedPct}% tokens
                </span>
              )}
            </div>

            <div className="space-y-3">
              {(searchResult ? searchResult.matches : state.endpoints).map((ep) => {
                const isOpen = expandedEndpointId === ep.endpointId;
                return (
                  <div
                    key={ep.endpointId}
                    className="bg-[#070a10] border border-white/10 rounded-lg overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedEndpointId(isOpen ? null : ep.endpointId)
                      }
                      className="w-full p-3.5 text-left flex items-center justify-between gap-3 hover:bg-white/[0.02] cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`text-xs font-mono font-bold px-2 py-0.5 rounded border ${
                            ep.method === 'GET'
                              ? 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10'
                              : 'text-amber-300 border-amber-500/30 bg-amber-500/10'
                          }`}
                        >
                          {ep.method}
                        </span>
                        <span className="text-sm font-mono text-white truncate">{ep.path}</span>
                      </div>
                      <span className="text-xs font-mono text-slate-400 shrink-0">
                        {ep.tag} · {ep.refsResolvedCount} $refs inline
                      </span>
                    </button>

                    {isOpen && (
                      <div className="px-3.5 pb-3.5 pt-2 border-t border-white/10 space-y-2.5 text-xs">
                        <p className="text-slate-300">{ep.summary}</p>
                        <div className="font-mono text-slate-400">
                          Scopes: <span className="text-orange-300">{ep.requiredScopes.join(', ')}</span>
                        </div>
                        <pre className="p-3 bg-[#05070c] border border-white/10 rounded text-[11px] font-mono text-slate-200 overflow-x-auto max-h-56">
                          {JSON.stringify(
                            {
                              operationId: ep.operationId,
                              parametersInline: ep.parametersInline,
                              requestBodyInline: ep.requestBodyInline,
                              responseSchemaInline: ep.responseSchemaInline,
                            },
                            null,
                            2
                          )}
                        </pre>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* SUBVIEW 3: execute() SANDBOX & POLICY */}
      {activeView === 'execute' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div className="xl:col-span-5 space-y-6">
            <form
              onSubmit={handleRunExecute}
              className="bg-[#0d111a] border border-white/10 rounded-xl p-5 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <Play className="w-4 h-4 text-orange-400" />
                  <h3 className="text-base font-semibold text-white">
                    `execute(&#123; code &#125;)` Bridge
                  </h3>
                </div>
                <span className="text-xs font-mono text-slate-400">Allowlisted Ops</span>
              </div>

              <div className="space-y-2">
                {EXECUTE_PRESETS.map((p) => (
                  <button
                    key={p.operationKey}
                    type="button"
                    onClick={() => {
                      setExecuteOpKey(p.operationKey);
                      setExecuteCode(p.code);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs font-mono border cursor-pointer ${
                      executeOpKey === p.operationKey
                        ? 'bg-orange-600/20 border-orange-400/50 text-orange-200'
                        : 'bg-[#070a10] border-white/10 text-slate-300 hover:text-white'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <textarea
                rows={4}
                value={executeCode}
                onChange={(e) => setExecuteCode(e.target.value)}
                className="w-full p-3 bg-[#070a10] border border-white/15 rounded-lg text-xs font-mono text-orange-200 focus:outline-none focus:border-orange-400"
              />

              <button
                type="submit"
                disabled={executing}
                className="w-full py-2.5 bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-white rounded-lg text-xs font-mono font-semibold cursor-pointer"
              >
                {executing ? 'Executing safely...' : 'Run execute({ code })'}
              </button>
            </form>

            {/* Policy Editor */}
            <form
              onSubmit={handleSaveConfig}
              className="bg-[#0d111a] border border-white/10 rounded-xl p-5 space-y-3.5"
            >
              <div className="flex items-center gap-2 border-b border-white/10 pb-2.5">
                <Sliders className="w-4 h-4 text-emerald-400" />
                <h3 className="text-base font-semibold text-white">Isolate Execution Policy</h3>
              </div>

              <label className="flex items-start gap-2.5 p-2.5 bg-[#070a10] border border-white/10 rounded-lg cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowReadOnly}
                  onChange={(e) => setAllowReadOnly(e.target.checked)}
                  className="mt-0.5 accent-orange-500"
                />
                <span className="text-xs text-slate-300">
                  Read-Only Operations Lock (block mutating POST/PUT/DELETE Cloudflare endpoints)
                </span>
              </label>

              <label className="flex items-start gap-2.5 p-2.5 bg-[#070a10] border border-white/10 rounded-lg cursor-pointer">
                <input
                  type="checkbox"
                  checked={strictCodeGuard}
                  onChange={(e) => setStrictCodeGuard(e.target.checked)}
                  className="mt-0.5 accent-orange-500"
                />
                <span className="text-xs text-slate-300">
                  Strict Static Code Guard (block runtime escape identifiers cleanly)
                </span>
              </label>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Timeout (ms)</label>
                  <input
                    type="number"
                    min={500}
                    max={15000}
                    value={timeoutMs}
                    onChange={(e) => setTimeoutMs(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 bg-[#070a10] border border-white/15 rounded-lg text-xs font-mono text-white tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Max Response (bytes)</label>
                  <input
                    type="number"
                    min={4096}
                    max={262144}
                    value={maxResponseBytes}
                    onChange={(e) => setMaxResponseBytes(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 bg-[#070a10] border border-white/15 rounded-lg text-xs font-mono text-white tabular-nums"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={savingConfig}
                className="w-full py-2 bg-[#131926] hover:bg-[#1a2234] border border-white/15 text-white rounded-lg text-xs font-mono font-semibold cursor-pointer"
              >
                {savingConfig ? 'Saving Policy...' : 'Save Isolate Policy'}
              </button>
            </form>
          </div>

          <div className="xl:col-span-7 bg-[#0d111a] border border-white/10 rounded-xl p-5 space-y-4 self-start">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-emerald-400" />
                <h3 className="text-base font-semibold text-white">Execution Response & Trace</h3>
              </div>
              {executeResult && (
                <span
                  className={`text-xs font-mono font-semibold ${
                    executeResult.httpStatus === 200 ? 'text-emerald-400' : 'text-amber-400'
                  }`}
                >
                  HTTP {executeResult.httpStatus} · {executeResult.executionMode} ·{' '}
                  {executeResult.latencyMs} ms
                </span>
              )}
            </div>

            {executeResult ? (
              <div className="space-y-3">
                <div className="p-3 bg-[#070a10] border border-white/10 rounded-lg text-xs font-mono text-slate-300 flex flex-wrap justify-between gap-2">
                  <span>
                    {executeResult.httpMethod} {executeResult.endpointPath}
                  </span>
                  <span>Checksum: {executeResult.sovereignChecksum.slice(0, 16)}...</span>
                </div>
                <pre className="p-3.5 bg-[#070a10] border border-white/10 rounded-lg text-xs font-mono text-slate-200 overflow-x-auto max-h-[30rem]">
                  {JSON.stringify(executeResult.payload, null, 2)}
                </pre>
              </div>
            ) : (
              <p className="text-xs font-mono text-slate-400">
                Choose an operation on the left and click Run execute(&#123; code &#125;) to inspect
                the isolate dry-run or live Cloudflare v4 response.
              </p>
            )}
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
                <Sparkles className="w-4 h-4 text-orange-400" />
                <h3 className="text-base font-semibold text-white">
                  Gemini 4 Hydrogen Code Mode Architecture Workbench
                </h3>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  Focus Area
                </label>
                <select
                  value={collabFocus}
                  onChange={(e) => setCollabFocus(e.target.value as CloudflareMcpCollabFocus)}
                  className="w-full px-3 py-2 bg-[#070a10] border border-white/15 rounded-lg text-sm font-mono text-white focus:outline-none focus:border-orange-400"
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
                  Architecture Prompt
                </label>
                <textarea
                  rows={4}
                  value={collabPrompt}
                  onChange={(e) => setCollabPrompt(e.target.value)}
                  className="w-full px-3 py-2 bg-[#070a10] border border-white/15 rounded-lg text-sm text-white focus:outline-none focus:border-orange-400"
                />
              </div>

              <button
                type="submit"
                disabled={collaborating}
                className="w-full py-2.5 bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-white rounded-lg text-xs font-mono font-semibold cursor-pointer"
              >
                {collaborating
                  ? 'Synthesizing with Gemini 4 Hydrogen...'
                  : 'Synthesize Code Mode Blueprint'}
              </button>
            </form>

            <div className="space-y-4">
              {mergedCollaborations.map((rec) => (
                <div
                  key={rec.collabId}
                  className="p-5 bg-[#0d111a] border border-white/10 rounded-xl space-y-3"
                >
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-orange-400 uppercase">{rec.focusArea}</span>
                    <span className="text-slate-400">
                      {new Date(rec.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-sm text-slate-200 leading-relaxed">{rec.summary}</p>
                  {rec.codeModePatterns.length > 0 && (
                    <ul className="list-disc list-inside text-xs text-slate-300 space-y-1">
                      {rec.codeModePatterns.map((p, idx) => (
                        <li key={idx}>{p}</li>
                      ))}
                    </ul>
                  )}
                  <div className="p-2.5 bg-[#070a10] border border-orange-500/20 rounded-lg text-xs font-mono text-orange-200">
                    Next Action: {rec.recommendedNextAction}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="xl:col-span-6 bg-[#0d111a] border border-white/10 rounded-xl p-5 space-y-4 self-start">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-emerald-400" />
                <h3 className="text-base font-semibold text-white">
                  Immutable Snapshots (`cloudflareMcpSnapshots`)
                </h3>
              </div>
              <span className="text-xs font-mono text-slate-400 tabular-nums">
                {snapshots.length} synced
              </span>
            </div>

            {snapshots.length === 0 ? (
              <p className="text-xs font-mono text-slate-400">
                No snapshots recorded yet. Click "Save Snapshot" above while signed in as
                neilbalog07@gmail.com to record a checkpoint.
              </p>
            ) : (
              <div className="space-y-3">
                {snapshots.map((snap) => (
                  <div
                    key={snap.snapshotId}
                    className="p-3.5 bg-[#070a10] border border-white/10 rounded-lg space-y-1.5 text-xs font-mono"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-orange-300 font-semibold">{snap.snapshotId}</span>
                      <span className="text-slate-400">
                        {new Date(snap.capturedAt).toLocaleString()}
                      </span>
                    </div>
                    <div className="text-white">
                      {snap.toolCount} Code Mode tools · {snap.indexedEndpointsCount} endpoints ·{' '}
                      {snap.tokenReductionPct}% saved
                    </div>
                    <div className="text-slate-400">
                      Digest: {snap.schemaDigest.slice(0, 16)}...
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUBVIEW: AUTONOMOUS SYSTEM (AS) & BGP LEARNING GUIDE */}
      {activeView === 'as-guide' && state.autonomousSystemGuide && (() => {
        const guide = state.autonomousSystemGuide;
        const handleReprobeAsGuide = async () => {
          setProbingAsGuide(true);
          setAsGuideNotice(null);
          try {
            const resp = await fetch('/api/cloudflare-mcp/ingest-autonomous-system', {
              method: 'POST',
            });
            const data = await resp.json();
            if (!resp.ok || !data.success) {
              throw new Error(data.error || 'Failed to probe Cloudflare AS guide URL.');
            }
            if (data.state) setState(data.state);
            setAsGuideNotice(
              `Re-probed ${guide.sourceUrl} (HTTP ${data.guide.httpStatus ?? 'N/A'} · ${data.guide.sourceMode}).`
            );
          } catch (err: any) {
            setAsGuideNotice(err?.message || 'Unable to re-probe source URL.');
          } finally {
            setProbingAsGuide(false);
          }
        };

        return (
          <div className="space-y-6">
            <div className="bg-[#0d111a] border border-orange-500/30 rounded-xl p-6 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                    <span className="px-2 py-0.5 rounded bg-orange-500/15 border border-orange-400/30 text-orange-300 font-semibold">
                      {guide.publisher}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/30 text-amber-200">
                      HTTP {guide.httpStatus ?? 'N/A'} · {guide.sourceMode}
                    </span>
                    {guide.cfMitigated && (
                      <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300">
                        cf-mitigated: {guide.cfMitigated}
                      </span>
                    )}
                  </div>
                  <h2 className="text-xl font-semibold text-white">{guide.title}</h2>
                  <p className="text-sm text-slate-300 max-w-3xl leading-relaxed">{guide.definition}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleReprobeAsGuide()}
                    disabled={probingAsGuide}
                    className="min-h-[40px] px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-mono font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${probingAsGuide ? 'animate-spin' : ''}`} />
                    <span>{probingAsGuide ? 'Probing...' : 'Re-probe Source URL'}</span>
                  </button>
                  <a
                    href={guide.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[40px] px-4 py-2 rounded-lg bg-[#070a10] hover:bg-slate-800 border border-white/10 text-orange-300 text-xs font-mono inline-flex items-center gap-1.5"
                  >
                    <span>Open Article</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              <div className="bg-amber-950/30 border border-amber-500/20 rounded-lg px-4 py-2.5 text-xs font-mono text-amber-200 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                <span>{guide.honestyDisclosure}</span>
              </div>

              {asGuideNotice && (
                <div className="bg-emerald-950/30 border border-emerald-500/30 rounded-lg px-4 py-2 text-xs font-mono text-emerald-200">
                  {asGuideNotice}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10 text-[11px] font-mono text-slate-400">
                <span className="break-all">Source: {guide.sourceUrl}</span>
                <span>
                  SHA-256: <span className="text-slate-200">{guide.sha256Digest.slice(0, 16)}...</span>
                  {guide.cfRay ? ` · Ray: ${guide.cfRay}` : ''}
                </span>
              </div>
            </div>

            {/* ASN & Routing Protocols */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-[#0d111a] border border-white/10 rounded-xl p-5 space-y-4">
                <h3 className="text-sm font-semibold font-mono text-orange-300 uppercase">
                  Autonomous System Numbers (ASNs)
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">{guide.asnOverview}</p>
                <div className="flex flex-wrap gap-2">
                  {guide.asnBitFormats.map((fmt) => (
                    <span
                      key={fmt}
                      className="text-[11px] font-mono px-2.5 py-1 rounded bg-[#070a10] border border-white/10 text-cyan-300"
                    >
                      {fmt}
                    </span>
                  ))}
                </div>
                <div className="space-y-2">
                  {guide.asnExamples.map((ex) => (
                    <div
                      key={ex.asn}
                      className="bg-[#070a10] border border-white/10 rounded-lg p-3 flex items-center justify-between gap-3 text-xs font-mono"
                    >
                      <div>
                        <span className="text-white font-semibold">{ex.operator}</span>
                        <span className="text-slate-400 block text-[11px] font-sans mt-0.5">{ex.role}</span>
                      </div>
                      <span className="px-2.5 py-1 rounded bg-orange-500/15 border border-orange-400/30 text-orange-300 shrink-0">
                        {ex.asn}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-[#0d111a] border border-white/10 rounded-xl p-5 space-y-4">
                <h3 className="text-sm font-semibold font-mono text-cyan-300 uppercase">
                  Inter-AS vs Intra-AS Routing
                </h3>
                <div className="space-y-3">
                  {guide.routingProtocols.map((p) => (
                    <div
                      key={p.protocol}
                      className="bg-[#070a10] border border-white/10 rounded-lg p-4 space-y-1.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                        <span className="text-white font-semibold">{p.protocol}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-400/30">
                          {p.scope}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">{p.role}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 3 Connection Types */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold font-mono text-white uppercase">
                Three Autonomous System Connection Types
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {guide.connectionTypes.map((ct) => (
                  <div
                    key={ct.id}
                    className="bg-[#0d111a] border border-white/10 rounded-xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 font-mono">
                        <h4 className="text-base font-semibold text-white">{ct.name}</h4>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded border ${
                            ct.allowsThirdPartyTransit
                              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30'
                              : 'bg-slate-800 text-slate-300 border-slate-700'
                          }`}
                        >
                          {ct.allowsThirdPartyTransit ? 'TRANSIT ENABLED' : 'NO TRANSIT'}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-orange-300">{ct.upstreamConnections}</div>
                      <p className="text-xs text-slate-300 leading-relaxed">{ct.summary}</p>
                      <div className="text-[11px] text-slate-400">
                        Typical: <span className="text-slate-200">{ct.typicalOperators}</span>
                      </div>
                    </div>
                    <div className="pt-3 border-t border-white/10 text-[11px] font-mono text-cyan-300">
                      {ct.resilienceNote}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* NEOXZ Architecture Alignment */}
            <div className="bg-[#0d111a] border border-emerald-500/20 rounded-xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-sm font-semibold font-mono text-emerald-300 uppercase flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4" />
                  <span>NEOXZ Architecture &amp; Do Not Sabotage Alignment</span>
                </h3>
                {onNavigateToTab && (
                  <button
                    type="button"
                    onClick={() => onNavigateToTab('bandwidth-enhance')}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg bg-cyan-700/40 hover:bg-cyan-700/60 border border-cyan-400/30 text-cyan-200 text-xs font-mono inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Open Bandwidth Enhance</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <ul className="space-y-2 text-xs text-slate-300">
                {guide.neoxzArchitectureAlignment.map((line, i) => (
                  <li key={i} className="flex items-start gap-2 bg-[#070a10] border border-white/10 rounded-lg p-3">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
