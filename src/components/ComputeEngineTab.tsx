import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Database,
  ExternalLink,
  Filter,
  Globe,
  Layers,
  Lock,
  Network,
  Play,
  RefreshCw,
  Search,
  Server,
  ShieldCheck,
  Terminal,
  AlertTriangle,
  CheckCircle,
} from 'lucide-react';
import { doc, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  ComputeDiscoverySummary,
  ComputeHttpVerb,
  ComputeInfrastructureDomain,
  ComputeMethodSpec,
  ComputeRequestPreview,
  ComputeResourceDetail,
  ComputeSchemaDetail,
} from '../types/computeDiscovery';

const HTTP_VERB_STYLES: Record<ComputeHttpVerb, string> = {
  GET: 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30',
  POST: 'bg-sky-500/15 text-sky-300 border border-sky-500/30',
  PUT: 'bg-indigo-500/15 text-indigo-300 border border-indigo-500/30',
  PATCH: 'bg-amber-500/15 text-amber-300 border border-amber-500/30',
  DELETE: 'bg-rose-500/15 text-rose-300 border border-rose-500/30',
};

const RISK_TIER_STYLES: Record<'READ_ONLY' | 'MUTATING' | 'DESTRUCTIVE', string> = {
  READ_ONLY: 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/25',
  MUTATING: 'bg-amber-500/10 text-amber-300 border border-amber-500/25',
  DESTRUCTIVE: 'bg-rose-500/10 text-rose-300 border border-rose-500/25',
};

export const ComputeEngineTab: React.FC = () => {
  const [summary, setSummary] = useState<ComputeDiscoverySummary | null>(null);
  const [loadingSummary, setLoadingSummary] = useState<boolean>(true);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const [activeView, setActiveView] = useState<'catalog' | 'schemas' | 'builder' | 'scopes'>('catalog');

  // Resource catalog state
  const [selectedDomain, setSelectedDomain] = useState<'ALL' | ComputeInfrastructureDomain>('ALL');
  const [resourceSearch, setResourceSearch] = useState<string>('');
  const [verbFilter, setVerbFilter] = useState<'ALL' | ComputeHttpVerb>('ALL');
  const [selectedResourceName, setSelectedResourceName] = useState<string>('instances');
  const [resourceDetail, setResourceDetail] = useState<ComputeResourceDetail | null>(null);
  const [loadingResource, setLoadingResource] = useState<boolean>(false);

  // Schema inspector state
  const [schemaSearch, setSchemaSearch] = useState<string>('');
  const [schemaNames, setSchemaNames] = useState<string[]>([]);
  const [selectedSchemaName, setSelectedSchemaName] = useState<string>('Instance');
  const [schemaDetail, setSchemaDetail] = useState<ComputeSchemaDetail | null>(null);
  const [loadingSchema, setLoadingSchema] = useState<boolean>(false);

  // Request builder state
  const [builderResource, setBuilderResource] = useState<string>('instances');
  const [builderMethod, setBuilderMethod] = useState<ComputeMethodSpec | null>(null);
  const [paramValues, setParamValues] = useState<Record<string, string>>({
    project: 'neoxz-core-alpha-v16-pro',
    zone: 'asia-southeast1-a',
    region: 'asia-southeast1',
  });
  const [requestPreview, setRequestPreview] = useState<ComputeRequestPreview | null>(null);
  const [isBuildingRequest, setIsBuildingRequest] = useState<boolean>(false);

  // Clipboard helper state
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyToClipboard = (value: string, key: string) => {
    navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2200);
  };

  const loadSummary = async () => {
    setLoadingSummary(true);
    setSummaryError(null);
    try {
      const res = await fetch('/api/compute/discovery/summary');
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as { summary: ComputeDiscoverySummary };
      setSummary(data.summary);
      if (data.summary?.resources?.length > 0) {
        const hasInstances = data.summary.resources.some((r) => r.name === 'instances');
        const initialRes = hasInstances ? 'instances' : data.summary.resources[0].name;
        setSelectedResourceName((prev) => prev || initialRes);
      }
    } catch (err) {
      setSummaryError(err instanceof Error ? err.message : 'Failed to load Compute Engine v1 discovery metadata.');
    } finally {
      setLoadingSummary(false);
    }
  };

  const loadResourceDetail = async (resourceName: string) => {
    if (!resourceName) return;
    setLoadingResource(true);
    try {
      const res = await fetch(`/api/compute/discovery/resources/${encodeURIComponent(resourceName)}`);
      if (res.ok) {
        const data = (await res.json()) as { resource: ComputeResourceDetail };
        setResourceDetail(data.resource);
      }
    } catch (err) {
      console.warn('Failed to fetch resource detail', err);
    } finally {
      setLoadingResource(false);
    }
  };

  const loadSchemaNames = async (q = '') => {
    try {
      const res = await fetch(`/api/compute/discovery/schemas?q=${encodeURIComponent(q)}&limit=120`);
      if (res.ok) {
        const data = (await res.json()) as { schemas: string[] };
        setSchemaNames(data.schemas || []);
      }
    } catch (err) {
      console.warn('Failed to list schemas', err);
    }
  };

  const loadSchemaDetail = async (schemaName: string) => {
    if (!schemaName) return;
    setLoadingSchema(true);
    try {
      const res = await fetch(`/api/compute/discovery/schemas/${encodeURIComponent(schemaName)}`);
      if (res.ok) {
        const data = (await res.json()) as { schema: ComputeSchemaDetail };
        setSchemaDetail(data.schema);
      }
    } catch (err) {
      console.warn('Failed to fetch schema detail', err);
    } finally {
      setLoadingSchema(false);
    }
  };

  useEffect(() => {
    loadSummary();
    loadSchemaNames('');
  }, []);

  useEffect(() => {
    if (selectedResourceName) {
      loadResourceDetail(selectedResourceName);
    }
  }, [selectedResourceName]);

  useEffect(() => {
    if (activeView === 'schemas' && selectedSchemaName) {
      loadSchemaDetail(selectedSchemaName);
    }
  }, [activeView, selectedSchemaName]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadSchemaNames(schemaSearch);
    }, 180);
    return () => clearTimeout(timer);
  }, [schemaSearch]);

  const filteredResources = useMemo(() => {
    if (!summary) return [];
    const q = resourceSearch.trim().toLowerCase();
    return summary.resources.filter((res) => {
      const domainMatch = selectedDomain === 'ALL' || res.domain === selectedDomain;
      const searchMatch =
        !q ||
        res.name.toLowerCase().includes(q) ||
        res.domain.toLowerCase().includes(q) ||
        res.samplePaths.some((p) => p.toLowerCase().includes(q));
      return domainMatch && searchMatch;
    });
  }, [summary, selectedDomain, resourceSearch]);

  const filteredMethods = useMemo(() => {
    if (!resourceDetail) return [];
    const q = resourceSearch.trim().toLowerCase();
    return resourceDetail.methods.filter((m) => {
      const verbMatch = verbFilter === 'ALL' || m.httpMethod === verbFilter;
      const textMatch =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.path.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q);
      // Only filter methods by text if it matches a method directly (avoid hiding all methods when searching resource name)
      const resourceNameMatched = resourceDetail.name.toLowerCase().includes(q);
      return verbMatch && (!q || resourceNameMatched || textMatch);
    });
  }, [resourceDetail, verbFilter, resourceSearch]);

  const handleRefreshAndBondLedger = async () => {
    setIsRefreshing(true);
    setSyncNotice(null);
    try {
      const res = await fetch('/api/compute/discovery/refresh', { method: 'POST' });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as { summary: ComputeDiscoverySummary };
      setSummary(data.summary);

      try {
        await setDoc(doc(db, 'computeDiscoverySnapshots', 'compute_v1_rest'), {
          id: 'compute_v1_rest',
          apiId: data.summary.id,
          revision: data.summary.revision,
          discoveryRestUrl: data.summary.discoveryRestUrl,
          baseUrl: data.summary.baseUrl,
          totalResources: data.summary.totalResources,
          totalMethods: data.summary.totalMethods,
          totalSchemas: data.summary.totalSchemas,
          sourceMode: data.summary.sourceMode,
          ingestedAt: data.summary.liveFetchedAt,
          enforcedBy: 'neilbalog07@gmail.com',
          sovereignHash: data.summary.sovereignHash,
        });
      } catch (fsErr) {
        handleFirestoreError(fsErr, OperationType.WRITE, 'computeDiscoverySnapshots/compute_v1_rest');
      }

      setSyncNotice(
        `Synced Compute Engine v1 rev ${data.summary.revision} (${data.summary.totalResources} resources, ${data.summary.totalMethods} methods, ${data.summary.totalSchemas} schemas) and bonded to Firestore.`
      );
      setTimeout(() => setSyncNotice(null), 6000);
    } catch (err) {
      setSummaryError(err instanceof Error ? err.message : 'Discovery sync failed.');
    } finally {
      setIsRefreshing(false);
    }
  };

  const openMethodInBuilder = async (resourceName: string, method: ComputeMethodSpec) => {
    setBuilderResource(resourceName);
    setBuilderMethod(method);
    const nextParams: Record<string, string> = {
      project: paramValues.project || 'neoxz-core-alpha-v16-pro',
      zone: paramValues.zone || 'asia-southeast1-a',
      region: paramValues.region || 'asia-southeast1',
    };
    method.parameters.forEach((p) => {
      if (!(p.name in nextParams)) {
        nextParams[p.name] = p.defaultValue || (p.location === 'path' ? `neoxz-${p.name}` : '');
      }
    });
    setParamValues(nextParams);
    setActiveView('builder');
    await generateRequestPreview(resourceName, method.name, nextParams);
  };

  const generateRequestPreview = async (
    resourceName: string,
    methodName: string,
    values: Record<string, string>
  ) => {
    setIsBuildingRequest(true);
    try {
      const res = await fetch('/api/compute/discovery/build-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resourceName,
          methodName,
          paramValues: values,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { preview: ComputeRequestPreview };
        setRequestPreview(data.preview);
      }
    } catch (err) {
      console.warn('Failed to build request preview', err);
    } finally {
      setIsBuildingRequest(false);
    }
  };

  const openSchemaInspector = (schemaName: string) => {
    setSelectedSchemaName(schemaName);
    setActiveView('schemas');
  };

  if (loadingSummary && !summary) {
    return (
      <div className="space-y-4 max-w-7xl mx-auto pb-16">
        <div className="glass-panel border border-white/10 rounded-xl p-6 animate-pulse space-y-4">
          <div className="h-6 w-64 bg-white/10 rounded" />
          <div className="h-4 w-full max-w-xl bg-white/5 rounded" />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="glass-panel border border-white/10 rounded-xl p-4 h-24 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16 font-sans">
      {/* Header Banner */}
      <div className="glass-panel border border-white/10 bg-[#0b1322] rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-gray-400">
              <span className="text-sky-400 font-semibold">Google Cloud Discovery</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{summary?.id || 'compute:v1'}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Revision {summary?.revision || '20261106'}</span>
              <span aria-hidden="true">·</span>
              <span className={summary?.sourceMode === 'LIVE_UPSTREAM' ? 'text-emerald-400' : 'text-amber-300'}>
                {summary?.sourceMode === 'LIVE_UPSTREAM' ? 'Live Upstream Sync' : 'Resilient Cache'}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-semibold text-white tracking-tight text-balance flex items-center gap-3">
              <Server className="w-7 h-7 text-sky-400 shrink-0" />
              Compute Engine v1 REST Discovery Console
            </h1>

            <p className="text-sm text-gray-300 leading-relaxed">
              Live schema and endpoint ingestion from{' '}
              <a
                href="https://www.googleapis.com/discovery/v1/apis/compute/v1/rest"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sky-400 hover:text-sky-300 underline inline-flex items-center gap-1 font-mono text-xs"
              >
                googleapis.com/discovery/v1/apis/compute/v1/rest
                <ExternalLink className="w-3 h-3" />
              </a>{' '}
              under Sovereign Principal <span className="text-white font-mono">neilbalog07@gmail.com</span>.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 shrink-0">
            <button
              onClick={handleRefreshAndBondLedger}
              disabled={isRefreshing}
              className="bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs px-4 py-2.5 rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>{isRefreshing ? 'Syncing Upstream...' : 'Sync Discovery & Save'}</span>
            </button>

            <div className="text-xs font-mono text-gray-400 flex items-center gap-2 tabular-nums">
              <Lock className="w-3.5 h-3.5 text-emerald-400" />
              <span title={summary?.sovereignHash}>{summary?.sovereignHash?.slice(0, 26)}...</span>
            </div>
          </div>
        </div>

        {syncNotice && (
          <div className="mt-4 p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-lg flex items-center gap-2 text-xs text-emerald-300 font-mono">
            <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{syncNotice}</span>
          </div>
        )}

        {summaryError && (
          <div className="mt-4 p-3 bg-rose-500/10 border border-rose-500/30 rounded-lg flex items-center justify-between gap-2 text-xs text-rose-300 font-mono">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{summaryError}</span>
            </div>
            <button onClick={loadSummary} className="underline hover:text-white cursor-pointer">
              Retry
            </button>
          </div>
        )}
      </div>

      {/* Key Metrics Row (Tabular Numerals) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel border border-white/10 rounded-xl p-4 space-y-1">
          <span className="text-xs text-gray-400">API Resources</span>
          <div className="text-2xl font-semibold font-mono tabular-nums text-white">
            {summary?.totalResources.toLocaleString() ?? '0'}
          </div>
          <span className="text-xs text-gray-500">Global, regional &amp; zonal objects</span>
        </div>

        <div className="glass-panel border border-white/10 rounded-xl p-4 space-y-1">
          <span className="text-xs text-gray-400">REST Methods</span>
          <div className="text-2xl font-semibold font-mono tabular-nums text-sky-400">
            {summary?.totalMethods.toLocaleString() ?? '0'}
          </div>
          <span className="text-xs text-gray-500">Across {summary?.categories.length ?? 0} infrastructure domains</span>
        </div>

        <div className="glass-panel border border-white/10 rounded-xl p-4 space-y-1">
          <span className="text-xs text-gray-400">Discovery Schemas</span>
          <div className="text-2xl font-semibold font-mono tabular-nums text-emerald-400">
            {summary?.totalSchemas.toLocaleString() ?? '0'}
          </div>
          <span className="text-xs text-gray-500">Typed JSON Schema definitions</span>
        </div>

        <div className="glass-panel border border-white/10 rounded-xl p-4 space-y-1">
          <span className="text-xs text-gray-400">OAuth2 Scopes</span>
          <div className="text-2xl font-semibold font-mono tabular-nums text-indigo-300">
            {summary?.authScopes.length ?? 0}
          </div>
          <span className="text-xs text-gray-500 font-mono truncate">{summary?.baseUrl}</span>
        </div>
      </div>

      {/* View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          <button
            onClick={() => setActiveView('catalog')}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0 ${
              activeView === 'catalog'
                ? 'bg-sky-500/15 text-sky-300 border border-sky-500/35'
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Resources &amp; Methods ({summary?.totalResources ?? 0})</span>
          </button>

          <button
            onClick={() => setActiveView('schemas')}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0 ${
              activeView === 'schemas'
                ? 'bg-sky-500/15 text-sky-300 border border-sky-500/35'
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Database className="w-4 h-4" />
            <span>Schema Inspector ({summary?.totalSchemas ?? 0})</span>
          </button>

          <button
            onClick={() => setActiveView('builder')}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0 ${
              activeView === 'builder'
                ? 'bg-sky-500/15 text-sky-300 border border-sky-500/35'
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Terminal className="w-4 h-4" />
            <span>REST Request Builder</span>
          </button>

          <button
            onClick={() => setActiveView('scopes')}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0 ${
              activeView === 'scopes'
                ? 'bg-sky-500/15 text-sky-300 border border-sky-500/35'
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>OAuth Scopes &amp; Global Params</span>
          </button>
        </div>

        <a
          href={summary?.documentationLink || 'https://cloud.google.com/compute/docs/reference/rest/v1'}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-gray-400 hover:text-sky-300 flex items-center gap-1 whitespace-nowrap shrink-0"
        >
          <span>Compute REST Docs</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      {/* VIEW 1: RESOURCES & METHODS */}
      {activeView === 'catalog' && (
        <div className="space-y-4">
          {/* Domain & Search Bar */}
          <div className="glass-panel border border-white/10 rounded-xl p-4 space-y-3">
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={resourceSearch}
                  onChange={(e) => setResourceSearch(e.target.value)}
                  placeholder="Search Compute resources or paths (e.g. instances, firewalls, disks)..."
                  className="w-full pl-9 pr-3 py-2 bg-white/5 border border-white/10 rounded-lg text-xs font-mono text-white placeholder-gray-500 focus:outline-none focus:border-sky-500/50"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto">
                <span className="text-xs text-gray-400 mr-1 flex items-center gap-1 whitespace-nowrap shrink-0">
                  <Filter className="w-3.5 h-3.5" />
                  Verb:
                </span>
                {(['ALL', 'GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const).map((verb) => (
                  <button
                    key={verb}
                    onClick={() => setVerbFilter(verb)}
                    className={`px-2.5 py-1.5 rounded text-xs font-mono cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                      verbFilter === verb
                        ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40 font-semibold'
                        : 'bg-white/5 text-gray-400 hover:text-white'
                    }`}
                  >
                    {verb}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-white/10">
              <button
                onClick={() => setSelectedDomain('ALL')}
                className={`px-2.5 py-1 rounded text-xs font-mono cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                  selectedDomain === 'ALL'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-semibold'
                    : 'bg-white/5 text-gray-400 hover:text-white'
                }`}
              >
                All Domains ({summary?.totalResources ?? 0})
              </button>
              {summary?.categories.map((cat) => (
                <button
                  key={cat.domain}
                  onClick={() => setSelectedDomain(cat.domain)}
                  className={`px-2.5 py-1 rounded text-xs font-mono cursor-pointer whitespace-nowrap shrink-0 transition-colors tabular-nums ${
                    selectedDomain === cat.domain
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-semibold'
                      : 'bg-white/5 text-gray-400 hover:text-white'
                  }`}
                >
                  {cat.domain} ({cat.resourceCount})
                </button>
              ))}
            </div>
          </div>

          {/* Master-Detail Resource Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Left Resource List */}
            <div className="lg:col-span-4 glass-panel border border-white/10 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between text-xs font-mono text-gray-400">
                <span>Resources ({filteredResources.length})</span>
                <span>Methods</span>
              </div>
              <div className="max-h-[540px] overflow-y-auto divide-y divide-white/5">
                {filteredResources.map((res) => {
                  const isActive = selectedResourceName === res.name;
                  return (
                    <button
                      key={res.name}
                      onClick={() => setSelectedResourceName(res.name)}
                      className={`w-full text-left px-4 py-3 transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                        isActive ? 'bg-sky-500/15 text-white' : 'hover:bg-white/5 text-gray-300'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-mono text-xs font-semibold truncate">{res.name}</div>
                        <div className="text-[11px] text-gray-500 flex items-center gap-1.5 mt-0.5">
                          <span>{res.domain}</span>
                          <span aria-hidden="true">·</span>
                          <span>{res.pathScope}</span>
                        </div>
                      </div>
                      <span className="font-mono text-xs tabular-nums text-sky-300 shrink-0">
                        {res.methodCount}
                      </span>
                    </button>
                  );
                })}
                {filteredResources.length === 0 && (
                  <div className="p-8 text-center text-xs text-gray-400 space-y-2">
                    <p>No Compute resources matched your filter.</p>
                    <button
                      onClick={() => {
                        setSelectedDomain('ALL');
                        setResourceSearch('');
                      }}
                      className="text-sky-400 hover:underline cursor-pointer"
                    >
                      Reset filters
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Right Selected Resource Methods */}
            <div className="lg:col-span-8 glass-panel border border-white/10 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-white font-mono">
                    compute.{resourceDetail?.name || selectedResourceName}
                  </h2>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {resourceDetail?.domain || 'Compute & VMs'} ·{' '}
                    <span className="tabular-nums">{filteredMethods.length}</span> methods shown
                  </p>
                </div>
                <span className="text-xs font-mono text-gray-400 tabular-nums">
                  {summary?.baseUrl}
                </span>
              </div>

              {loadingResource ? (
                <div className="p-8 text-center text-xs font-mono text-gray-400">
                  Loading method definitions...
                </div>
              ) : (
                <div className="divide-y divide-white/5 max-h-[540px] overflow-y-auto">
                  {filteredMethods.map((method) => (
                    <div
                      key={method.id}
                      className="p-4 hover:bg-white/[0.02] transition-colors space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`text-[11px] font-mono font-semibold px-2 py-0.5 rounded shrink-0 ${
                              HTTP_VERB_STYLES[method.httpMethod]
                            }`}
                          >
                            {method.httpMethod}
                          </span>
                          <span className="font-mono text-xs font-semibold text-white">
                            {method.name}
                          </span>
                          <span
                            className={`text-[10px] font-mono px-2 py-0.5 rounded shrink-0 ${
                              RISK_TIER_STYLES[method.riskTier]
                            }`}
                          >
                            {method.riskTier}
                          </span>
                        </div>

                        <button
                          onClick={() => openMethodInBuilder(selectedResourceName, method)}
                          className="px-3 py-1.5 rounded bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-500/30 text-xs font-mono cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
                        >
                          <Play className="w-3 h-3" />
                          <span>Build Request</span>
                        </button>
                      </div>

                      <div className="font-mono text-xs text-cyan-300 break-all">
                        /{method.path}
                      </div>

                      {method.description && (
                        <p className="text-xs text-gray-400 leading-relaxed line-clamp-2">
                          {method.description}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono text-gray-400">
                        <span>
                          Params:{' '}
                          <span className="text-gray-200">
                            {method.parameterOrder.length > 0 ? method.parameterOrder.join(', ') : 'none'}
                          </span>
                        </span>
                        {method.requestRef && (
                          <button
                            onClick={() => openSchemaInspector(method.requestRef!)}
                            className="text-amber-300 hover:underline cursor-pointer"
                          >
                            Request: {method.requestRef}
                          </button>
                        )}
                        {method.responseRef && (
                          <button
                            onClick={() => openSchemaInspector(method.responseRef!)}
                            className="text-emerald-300 hover:underline cursor-pointer"
                          >
                            Response: {method.responseRef}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                  {filteredMethods.length === 0 && (
                    <div className="p-8 text-center text-xs text-gray-400">
                      No methods match the selected HTTP verb filter.
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: SCHEMA INSPECTOR */}
      {activeView === 'schemas' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-4 glass-panel border border-white/10 rounded-xl overflow-hidden">
            <div className="p-3 border-b border-white/10">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={schemaSearch}
                  onChange={(e) => setSchemaSearch(e.target.value)}
                  placeholder="Search 1,065 schemas (Instance, Disk, Firewall)..."
                  className="w-full pl-9 pr-3 py-2 bg-white/5 border border-white/10 rounded-lg text-xs font-mono text-white placeholder-gray-500 focus:outline-none focus:border-sky-500/50"
                />
              </div>
            </div>
            <div className="max-h-[540px] overflow-y-auto divide-y divide-white/5">
              {schemaNames.map((sName) => (
                <button
                  key={sName}
                  onClick={() => setSelectedSchemaName(sName)}
                  className={`w-full text-left px-4 py-2.5 text-xs font-mono transition-colors cursor-pointer truncate ${
                    selectedSchemaName === sName
                      ? 'bg-sky-500/15 text-sky-300 font-semibold'
                      : 'text-gray-300 hover:bg-white/5'
                  }`}
                >
                  {sName}
                </button>
              ))}
              {schemaNames.length === 0 && (
                <div className="p-6 text-center text-xs text-gray-400">No schemas matched.</div>
              )}
            </div>
          </div>

          <div className="lg:col-span-8 glass-panel border border-white/10 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-white font-mono">
                  {schemaDetail?.name || selectedSchemaName}
                </h2>
                <p className="text-xs text-gray-400 mt-0.5">
                  Type: {schemaDetail?.type || 'object'} ·{' '}
                  <span className="tabular-nums">{schemaDetail?.propertyCount ?? 0}</span> properties
                </p>
              </div>
              {schemaDetail && (
                <button
                  onClick={() => copyToClipboard(JSON.stringify(schemaDetail, null, 2), 'schema-json')}
                  className="px-3 py-1.5 rounded bg-white/5 hover:bg-white/10 text-gray-300 text-xs font-mono flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedKey === 'schema-json' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedKey === 'schema-json' ? 'Copied' : 'Copy Schema'}</span>
                </button>
              )}
            </div>

            {schemaDetail?.description && (
              <div className="px-5 py-3 border-b border-white/5 text-xs text-gray-300 leading-relaxed">
                {schemaDetail.description}
              </div>
            )}

            {loadingSchema ? (
              <div className="p-8 text-center text-xs font-mono text-gray-400">Loading schema...</div>
            ) : (
              <div className="max-h-[500px] overflow-y-auto overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-white/[0.03] text-gray-400 font-mono border-b border-white/10">
                    <tr>
                      <th className="py-2.5 px-4 font-medium">Property</th>
                      <th className="py-2.5 px-4 font-medium">Type / Ref</th>
                      <th className="py-2.5 px-4 font-medium">Description</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {schemaDetail?.properties.map((prop) => {
                      const linkedSchema = prop.ref || prop.itemsRef;
                      return (
                        <tr key={prop.name} className="hover:bg-white/[0.02]">
                          <td className="py-2.5 px-4 font-mono text-white align-top whitespace-nowrap">
                            {prop.name}
                          </td>
                          <td className="py-2.5 px-4 font-mono align-top whitespace-nowrap">
                            {linkedSchema ? (
                              <button
                                onClick={() => setSelectedSchemaName(linkedSchema)}
                                className="text-sky-400 hover:underline cursor-pointer"
                              >
                                {prop.itemsRef ? `array<${prop.itemsRef}>` : linkedSchema}
                              </button>
                            ) : (
                              <span className="text-emerald-300">
                                {prop.type}
                                {prop.format ? ` (${prop.format})` : ''}
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-4 text-gray-400 leading-relaxed">
                            {prop.description || '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* VIEW 3: REST REQUEST BUILDER */}
      {activeView === 'builder' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 glass-panel border border-white/10 rounded-xl p-5 space-y-4">
            <div className="border-b border-white/10 pb-3">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Terminal className="w-4 h-4 text-sky-400" />
                REST Parameter Constructor
              </h3>
              <p className="text-xs text-gray-400 mt-1 font-mono">
                {builderMethod
                  ? `${builderMethod.httpMethod} ${builderMethod.id}`
                  : 'Select a method from Resources & Methods to configure'}
              </p>
            </div>

            {builderMethod ? (
              <div className="space-y-3">
                {builderMethod.parameters.slice(0, 12).map((param) => (
                  <div key={param.name} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <label className="text-gray-300">
                        {param.name}
                        {param.required && <span className="text-rose-400 ml-1">*</span>}
                      </label>
                      <span className="text-[11px] text-gray-500">
                        {param.location} · {param.type}
                      </span>
                    </div>
                    <input
                      type="text"
                      value={paramValues[param.name] || ''}
                      onChange={(e) => {
                        const next = { ...paramValues, [param.name]: e.target.value };
                        setParamValues(next);
                      }}
                      placeholder={param.defaultValue || `Enter ${param.name}`}
                      className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-xs font-mono text-white focus:outline-none focus:border-sky-500/50"
                    />
                  </div>
                ))}

                <button
                  onClick={() => generateRequestPreview(builderResource, builderMethod.name, paramValues)}
                  disabled={isBuildingRequest}
                  className="w-full bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs py-2.5 px-4 rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Play className="w-4 h-4" />
                  <span>{isBuildingRequest ? 'Generating...' : 'Generate REST & gcloud Commands'}</span>
                </button>
              </div>
            ) : (
              <div className="py-8 text-center space-y-3">
                <p className="text-xs text-gray-400">
                  Pick any method in the catalog (for example{' '}
                  <span className="font-mono text-white">instances.list</span> or{' '}
                  <span className="font-mono text-white">firewalls.list</span>) to construct a verified Compute Engine v1 request.
                </p>
                <button
                  onClick={() => setActiveView('catalog')}
                  className="px-4 py-2 rounded-lg bg-sky-500/15 text-sky-300 border border-sky-500/30 text-xs font-mono cursor-pointer"
                >
                  Browse API Catalog
                </button>
              </div>
            )}
          </div>

          <div className="lg:col-span-7 space-y-4">
            {requestPreview ? (
              <div className="glass-panel border border-white/10 rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-xs font-mono font-semibold px-2 py-0.5 rounded ${
                        HTTP_VERB_STYLES[requestPreview.httpMethod]
                      }`}
                    >
                      {requestPreview.httpMethod}
                    </span>
                    <span className="text-xs font-mono text-white">{requestPreview.methodId}</span>
                  </div>
                  <span className="text-xs font-mono text-gray-400">{requestPreview.auditTraceId}</span>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-gray-400 font-mono">
                    <span>Resolved Endpoint URL</span>
                    <button
                      onClick={() => copyToClipboard(requestPreview.fullUrl, 'req-url')}
                      className="text-sky-400 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      {copiedKey === 'req-url' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedKey === 'req-url' ? 'Copied' : 'Copy URL'}</span>
                    </button>
                  </div>
                  <div className="p-3 bg-black/50 border border-white/10 rounded-lg text-xs font-mono text-cyan-300 break-all">
                    {requestPreview.fullUrl}
                  </div>
                </div>

                {requestPreview.missingRequiredParams.length > 0 && (
                  <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg text-xs font-mono text-amber-300">
                    Missing required parameters: {requestPreview.missingRequiredParams.join(', ')}
                  </div>
                )}

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-gray-400 font-mono">
                    <span>REST cURL Request</span>
                    <button
                      onClick={() => copyToClipboard(requestPreview.curlCommand, 'req-curl')}
                      className="text-sky-400 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      {copiedKey === 'req-curl' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedKey === 'req-curl' ? 'Copied' : 'Copy cURL'}</span>
                    </button>
                  </div>
                  <pre className="p-3.5 bg-black/60 border border-white/10 rounded-lg text-xs font-mono text-emerald-300 overflow-x-auto whitespace-pre-wrap">
                    {requestPreview.curlCommand}
                  </pre>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-gray-400 font-mono">
                    <span>Equivalent gcloud CLI</span>
                    <button
                      onClick={() => copyToClipboard(requestPreview.gcloudHint, 'req-gcloud')}
                      className="text-sky-400 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      {copiedKey === 'req-gcloud' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedKey === 'req-gcloud' ? 'Copied' : 'Copy gcloud'}</span>
                    </button>
                  </div>
                  <pre className="p-3.5 bg-black/60 border border-white/10 rounded-lg text-xs font-mono text-sky-300 overflow-x-auto whitespace-pre-wrap">
                    {requestPreview.gcloudHint}
                  </pre>
                </div>
              </div>
            ) : (
              <div className="glass-panel border border-white/10 rounded-xl p-10 text-center text-xs font-mono text-gray-400">
                Request preview output will appear here once generated.
              </div>
            )}
          </div>
        </div>
      )}

      {/* VIEW 4: OAUTH SCOPES & GLOBAL PARAMS */}
      {activeView === 'scopes' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="glass-panel border border-white/10 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2 border-b border-white/10 pb-3">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Compute Engine v1 OAuth2 Scopes ({summary?.authScopes.length ?? 0})
            </h3>
            <div className="space-y-3">
              {summary?.authScopes.map((s) => (
                <div key={s.scope} className="p-3.5 bg-white/[0.03] border border-white/10 rounded-lg space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-white break-all">{s.scope}</span>
                    <span className="text-[10px] font-mono text-sky-300 shrink-0">{s.privilegeLevel}</span>
                  </div>
                  <p className="text-xs text-gray-400">{s.description}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-panel border border-white/10 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2 border-b border-white/10 pb-3">
              <Globe className="w-4 h-4 text-cyan-400" />
              Global Discovery Parameters ({summary?.globalParameters.length ?? 0})
            </h3>
            <div className="divide-y divide-white/5 max-h-[520px] overflow-y-auto">
              {summary?.globalParameters.map((gp) => (
                <div key={gp.name} className="py-3 space-y-1">
                  <div className="flex items-center justify-between font-mono text-xs">
                    <span className="text-white font-semibold">{gp.name}</span>
                    <span className="text-gray-500">
                      {gp.location} · {gp.type}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 leading-relaxed">{gp.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ComputeEngineTab;
