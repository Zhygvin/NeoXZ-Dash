import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Bot,
  Check,
  CheckCircle,
  Code2,
  Copy,
  Database,
  Download,
  ExternalLink,
  Layers,
  Lock,
  Play,
  Plus,
  RefreshCw,
  Server,
  ShieldCheck,
  Terminal,
  Wrench,
} from 'lucide-react';
import { doc, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  McpCollaborationRecord,
  McpCustomTool,
  McpDatabaseKind,
  McpToolboxStateResponse,
  McpToolExecutionResult,
} from '../types/mcpToolbox';

export const McpToolboxTab: React.FC = () => {
  const [state, setState] = useState<McpToolboxStateResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const [activeView, setActiveView] = useState<'sources' | 'yaml' | 'runner' | 'collaborate'>('sources');
  const [selectedPrebuiltKind, setSelectedPrebuiltKind] = useState<McpDatabaseKind>('firestore');
  const [prebuiltMcpJson, setPrebuiltMcpJson] = useState<string>('');

  // Custom Tool Builder state
  const [newToolName, setNewToolName] = useState<string>('');
  const [newToolKind, setNewToolKind] = useState<string>('postgres-sql');
  const [newToolSource, setNewToolSource] = useState<string>('neoxz-cloudsql-postgres');
  const [newToolToolset, setNewToolToolset] = useState<string>('sovereign-finance');
  const [newToolDesc, setNewToolDesc] = useState<string>('');
  const [newToolStatement, setNewToolStatement] = useState<string>(
    'SELECT id, type, status, time FROM events WHERE user = $1 LIMIT 25;'
  );
  const [isCreatingTool, setIsCreatingTool] = useState<boolean>(false);

  // Tool Runner state
  const [selectedToolName, setSelectedToolName] = useState<string>('list-sovereign-billing-receipts');
  const [execParams, setExecParams] = useState<Record<string, string>>({});
  const [execResult, setExecResult] = useState<McpToolExecutionResult | null>(null);
  const [isExecuting, setIsExecuting] = useState<boolean>(false);

  // AI Collaboration state
  const [collabPrompt, setCollabPrompt] = useState<string>(
    'Design a read-only Firestore and BigQuery audit toolset for inspecting NEOXZ DSS settlement compliance receipts by principal email.'
  );
  const [collabDatabase, setCollabDatabase] = useState<McpDatabaseKind>('firestore');
  const [isCollaborating, setIsCollaborating] = useState<boolean>(false);
  const [latestCollab, setLatestCollab] = useState<McpCollaborationRecord | null>(null);

  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyText = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2200);
  };

  const loadState = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/mcp-toolbox/state');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as { state: McpToolboxStateResponse };
      setState(json.state);
      if (json.state.collaborations.length > 0 && !latestCollab) {
        setLatestCollab(json.state.collaborations[0]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load MCP Toolbox state.');
    } finally {
      setLoading(false);
    }
  };

  const loadPrebuiltConfig = async (kind: McpDatabaseKind) => {
    try {
      const res = await fetch(`/api/mcp-toolbox/prebuilt/${encodeURIComponent(kind)}`);
      if (res.ok) {
        const json = (await res.json()) as { mcpJson: string };
        setPrebuiltMcpJson(json.mcpJson);
      }
    } catch (err) {
      console.warn('Failed to load prebuilt MCP config', err);
    }
  };

  useEffect(() => {
    loadState();
  }, []);

  useEffect(() => {
    loadPrebuiltConfig(selectedPrebuiltKind);
  }, [selectedPrebuiltKind]);

  const activeTool: McpCustomTool | undefined = useMemo(
    () => state?.tools.find((t) => t.name === selectedToolName) || state?.tools[0],
    [state, selectedToolName]
  );

  useEffect(() => {
    if (!activeTool) return;
    const defaults: Record<string, string> = {};
    activeTool.parameters.forEach((p) => {
      defaults[p.name] = execParams[p.name] ?? p.defaultValue ?? '';
    });
    setExecParams(defaults);
  }, [activeTool?.name]);

  const handleSyncAndBondFirestore = async () => {
    setIsSyncing(true);
    setSyncNotice(null);
    setError(null);
    try {
      const res = await fetch('/api/mcp-toolbox/sync', { method: 'POST' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as { state: McpToolboxStateResponse };
      setState(json.state);

      try {
        await setDoc(doc(db, 'mcpToolboxConfigs', 'googleapis_mcp_toolbox'), {
          id: 'googleapis_mcp_toolbox',
          canonicalRepo: json.state.repo.canonicalRepo,
          version: json.state.repo.version,
          sourcesCount: json.state.sources.length,
          toolsCount: json.state.tools.length,
          toolsYaml: json.state.toolsYaml.slice(0, 32000),
          sovereignHash: json.state.repo.sovereignHash,
          enforcedBy: 'neilbalog07@gmail.com',
          syncedAt: json.state.repo.syncedAt,
        });
      } catch (fsErr) {
        handleFirestoreError(fsErr, OperationType.WRITE, 'mcpToolboxConfigs/googleapis_mcp_toolbox');
      }

      setSyncNotice(
        `Synced ${json.state.repo.canonicalRepo} (${json.state.repo.version}) and bonded tools.yaml (${json.state.tools.length} tools) to Firestore.`
      );
      setTimeout(() => setSyncNotice(null), 6000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'GitHub / Firestore sync failed.');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleCreateCustomTool = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newToolName.trim() || !newToolStatement.trim()) return;
    setIsCreatingTool(true);
    setError(null);
    try {
      const res = await fetch('/api/mcp-toolbox/tools', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newToolName,
          kind: newToolKind,
          source: newToolSource,
          toolset: newToolToolset,
          description: newToolDesc || `Custom ${newToolKind} tool for ${newToolSource}`,
          statement: newToolStatement,
          parameters: [
            {
              name: 'param_1',
              type: 'string',
              description: 'Primary bound input parameter',
              required: true,
              defaultValue: 'neilbalog07@gmail.com',
            },
          ],
          readOnly: true,
        }),
      });
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || `HTTP ${res.status}`);
      }
      const json = (await res.json()) as { state: McpToolboxStateResponse; tool: McpCustomTool };
      setState(json.state);
      setSelectedToolName(json.tool.name);
      setNewToolName('');
      setNewToolDesc('');
      setSyncNotice(`Registered tool '${json.tool.name}' into live tools.yaml.`);
      setTimeout(() => setSyncNotice(null), 5000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to register custom tool.');
    } finally {
      setIsCreatingTool(false);
    }
  };

  const handleExecuteTool = async () => {
    if (!activeTool) return;
    setIsExecuting(true);
    setError(null);
    try {
      const res = await fetch('/api/mcp-toolbox/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toolName: activeTool.name,
          params: execParams,
        }),
      });
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || `HTTP ${res.status}`);
      }
      const json = (await res.json()) as { result: McpToolExecutionResult };
      setExecResult(json.result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Tool execution failed.');
    } finally {
      setIsExecuting(false);
    }
  };

  const handleCollaborateAi = async () => {
    if (!collabPrompt.trim()) return;
    setIsCollaborating(true);
    setError(null);
    try {
      const res = await fetch('/api/mcp-toolbox/collaborate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: collabPrompt,
          targetDatabase: collabDatabase,
        }),
      });
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || `HTTP ${res.status}`);
      }
      const json = (await res.json()) as {
        collaboration: McpCollaborationRecord;
        state: McpToolboxStateResponse;
      };
      setLatestCollab(json.collaboration);
      setState(json.state);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Collaboration request failed.');
    } finally {
      setIsCollaborating(false);
    }
  };

  const downloadToolsYaml = () => {
    if (!state?.toolsYaml) return;
    const blob = new Blob([state.toolsYaml], { type: 'text/yaml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tools.yaml';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading && !state) {
    return (
      <div className="space-y-4 max-w-7xl mx-auto pb-16">
        <div className="glass-panel border border-white/10 rounded-xl p-6 animate-pulse space-y-3">
          <div className="h-6 w-72 bg-white/10 rounded" />
          <div className="h-4 w-full max-w-2xl bg-white/5 rounded" />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="glass-panel border border-white/10 rounded-xl p-4 h-24 animate-pulse" />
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
              <span className="text-emerald-400 font-semibold">{state?.repo.canonicalRepo}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{state?.repo.version}</span>
              <span aria-hidden="true">·</span>
              <span>{state?.repo.license}</span>
              <span aria-hidden="true">·</span>
              <span className={state?.repo.sourceMode === 'LIVE_UPSTREAM' ? 'text-emerald-400' : 'text-amber-300'}>
                {state?.repo.sourceMode === 'LIVE_UPSTREAM' ? 'GitHub Live Sync' : 'Cached Snapshot'}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-semibold text-white tracking-tight text-balance flex items-center gap-3">
              <Database className="w-7 h-7 text-emerald-400 shrink-0" />
              MCP Toolbox for Databases (GenAI Toolbox)
            </h1>

            <p className="text-sm text-gray-300 leading-relaxed">
              Ingested from{' '}
              <a
                href="https://github.com/googleapis/genai-toolbox/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-emerald-400 hover:text-emerald-300 underline inline-flex items-center gap-1 font-mono text-xs"
              >
                github.com/googleapis/genai-toolbox
                <ExternalLink className="w-3 h-3" />
              </a>{' '}
              (evolved to <span className="font-mono text-white">googleapis/mcp-toolbox</span>). Connects ADK and Gemini 4 Hydrogen agents directly to Firestore, Cloud SQL, BigQuery, and Spanner with IAM &amp; OpenTelemetry.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 shrink-0">
            <button
              onClick={handleSyncAndBondFirestore}
              disabled={isSyncing}
              className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs px-4 py-2.5 rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'Syncing GitHub & Ledger...' : 'Sync Upstream & Save'}</span>
            </button>

            <div className="text-xs font-mono text-gray-400 flex items-center gap-2 tabular-nums">
              <Lock className="w-3.5 h-3.5 text-emerald-400" />
              <span title={state?.repo.sovereignHash}>{state?.repo.sovereignHash?.slice(0, 26)}...</span>
            </div>
          </div>
        </div>

        {syncNotice && (
          <div className="mt-4 p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-lg flex items-center gap-2 text-xs text-emerald-300 font-mono">
            <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{syncNotice}</span>
          </div>
        )}

        {error && (
          <div className="mt-4 p-3 bg-rose-500/10 border border-rose-500/30 rounded-lg flex items-center justify-between gap-2 text-xs text-rose-300 font-mono">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{error}</span>
            </div>
            <button onClick={() => setError(null)} className="underline hover:text-white cursor-pointer">
              Dismiss
            </button>
          </div>
        )}
      </div>

      {/* Key Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel border border-white/10 rounded-xl p-4 space-y-1">
          <span className="text-xs text-gray-400">GitHub Community</span>
          <div className="text-2xl font-semibold font-mono tabular-nums text-white">
            {state?.repo.stars.toLocaleString() ?? '0'} ★
          </div>
          <span className="text-xs text-gray-500 tabular-nums">
            {state?.repo.forks.toLocaleString() ?? '0'} forks · {state?.repo.version}
          </span>
        </div>

        <div className="glass-panel border border-white/10 rounded-xl p-4 space-y-1">
          <span className="text-xs text-gray-400">Configured Sources</span>
          <div className="text-2xl font-semibold font-mono tabular-nums text-emerald-400">
            {state?.sources.length ?? 0}
          </div>
          <span className="text-xs text-gray-500">Firestore, Cloud SQL, BigQuery, Spanner</span>
        </div>

        <div className="glass-panel border border-white/10 rounded-xl p-4 space-y-1">
          <span className="text-xs text-gray-400">Registered Tools</span>
          <div className="text-2xl font-semibold font-mono tabular-nums text-sky-400">
            {state?.tools.length ?? 0}
          </div>
          <span className="text-xs text-gray-500 tabular-nums">
            {state?.toolsets.length ?? 0} toolsets in tools.yaml
          </span>
        </div>

        <div className="glass-panel border border-white/10 rounded-xl p-4 space-y-1">
          <span className="text-xs text-gray-400">Server Package</span>
          <div className="text-base font-semibold font-mono text-indigo-300 truncate pt-1">
            {state?.repo.npmServerPkg}
          </div>
          <span className="text-xs text-gray-500 font-mono">SDK: {state?.repo.npmSdkPkg}</span>
        </div>
      </div>

      {/* View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          <button
            onClick={() => setActiveView('sources')}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0 ${
              activeView === 'sources'
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35'
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Server className="w-4 h-4" />
            <span>Sources &amp; Prebuilt MCP</span>
          </button>

          <button
            onClick={() => setActiveView('yaml')}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0 ${
              activeView === 'yaml'
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35'
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Code2 className="w-4 h-4" />
            <span>tools.yaml Studio ({state?.tools.length ?? 0})</span>
          </button>

          <button
            onClick={() => setActiveView('runner')}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0 ${
              activeView === 'runner'
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35'
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Play className="w-4 h-4" />
            <span>Tool Runner &amp; SDKs</span>
          </button>

          <button
            onClick={() => setActiveView('collaborate')}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0 ${
              activeView === 'collaborate'
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35'
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Bot className="w-4 h-4" />
            <span>Gemini Collaboration</span>
          </button>
        </div>

        <a
          href={state?.repo.docsUrl || 'https://mcp-toolbox.dev/'}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-gray-400 hover:text-emerald-300 flex items-center gap-1 whitespace-nowrap shrink-0"
        >
          <span>mcp-toolbox.dev Docs</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      {/* VIEW 1: SOURCES & PREBUILT MCP */}
      {activeView === 'sources' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-3">
            {state?.sources.map((src) => (
              <div
                key={src.id}
                className="glass-panel border border-white/10 rounded-xl p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-sm font-semibold text-white">{src.name}</span>
                    <span className="text-xs font-mono text-emerald-400">{src.kind}</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-mono">
                    <span className="text-gray-400">{src.provider}</span>
                    <span aria-hidden="true">·</span>
                    <span className={src.status === 'CONNECTED' ? 'text-emerald-400' : 'text-sky-300'}>
                      {src.status}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-gray-300 leading-relaxed">{src.description}</p>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/5 text-[11px] font-mono text-gray-400">
                  <span className="truncate max-w-md" title={`${src.hostOrProject} / ${src.databaseOrInstance}`}>
                    Target: <span className="text-gray-200">{src.databaseOrInstance}</span>
                  </span>
                  <button
                    onClick={() => setSelectedPrebuiltKind(src.kind)}
                    className="text-emerald-400 hover:underline cursor-pointer shrink-0"
                  >
                    Generate mcp.json ({src.prebuiltFlag})
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-5 glass-panel border border-white/10 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-emerald-400" />
                  Prebuilt MCP Server Config
                </h3>
                <p className="text-xs text-gray-400 mt-0.5">
                  Ready for Gemini CLI, Antigravity, or Claude Code
                </p>
              </div>
              <button
                onClick={() => copyText(prebuiltMcpJson, 'mcp-json')}
                className="px-2.5 py-1.5 rounded bg-white/5 hover:bg-white/10 text-xs font-mono text-gray-300 flex items-center gap-1.5 cursor-pointer"
              >
                {copiedKey === 'mcp-json' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'mcp-json' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(['firestore', 'cloud-sql-postgres', 'bigquery', 'spanner', 'postgres', 'redis', 'mongodb'] as McpDatabaseKind[]).map(
                (kind) => (
                  <button
                    key={kind}
                    onClick={() => setSelectedPrebuiltKind(kind)}
                    className={`px-2.5 py-1 rounded text-xs font-mono cursor-pointer transition-colors ${
                      selectedPrebuiltKind === kind
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-semibold'
                        : 'bg-white/5 text-gray-400 hover:text-white'
                    }`}
                  >
                    {kind}
                  </button>
                )
              )}
            </div>

            <pre className="p-3.5 bg-black/60 border border-white/10 rounded-lg text-xs font-mono text-emerald-300 overflow-x-auto whitespace-pre">
              {prebuiltMcpJson || 'Loading mcp.json configuration...'}
            </pre>

            <div className="text-xs text-gray-400 space-y-1 font-mono pt-1">
              <div>CLI quick run:</div>
              <div className="p-2.5 bg-white/[0.03] border border-white/10 rounded text-[11px] text-cyan-300 break-all">
                npx -y @toolbox-sdk/server --prebuilt={selectedPrebuiltKind} --stdio
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: CUSTOM TOOLS & TOOLS.YAML STUDIO */}
      {activeView === 'yaml' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleCreateCustomTool}
            className="lg:col-span-5 glass-panel border border-white/10 rounded-xl p-5 space-y-4"
          >
            <h3 className="text-sm font-semibold text-white flex items-center gap-2 border-b border-white/10 pb-3">
              <Plus className="w-4 h-4 text-emerald-400" />
              Register Custom Tool in tools.yaml
            </h3>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-mono text-gray-400 block mb-1">Tool Name</label>
                <input
                  type="text"
                  required
                  value={newToolName}
                  onChange={(e) => setNewToolName(e.target.value)}
                  placeholder="e.g. audit-sovereign-events"
                  className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-xs font-mono text-white focus:outline-none focus:border-emerald-500/50"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-mono text-gray-400 block mb-1">Tool Kind</label>
                  <select
                    value={newToolKind}
                    onChange={(e) => setNewToolKind(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0f172a] border border-white/10 rounded-lg text-xs font-mono text-white focus:outline-none focus:border-emerald-500/50"
                  >
                    <option value="postgres-sql">postgres-sql</option>
                    <option value="firestore-query-collection">firestore-query-collection</option>
                    <option value="bigquery-sql">bigquery-sql</option>
                    <option value="spanner-sql">spanner-sql</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-mono text-gray-400 block mb-1">Source</label>
                  <select
                    value={newToolSource}
                    onChange={(e) => setNewToolSource(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0f172a] border border-white/10 rounded-lg text-xs font-mono text-white focus:outline-none focus:border-emerald-500/50"
                  >
                    {state?.sources.map((s) => (
                      <option key={s.id} value={s.name}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-mono text-gray-400 block mb-1">Toolset Group</label>
                <input
                  type="text"
                  value={newToolToolset}
                  onChange={(e) => setNewToolToolset(e.target.value)}
                  className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-xs font-mono text-white focus:outline-none focus:border-emerald-500/50"
                />
              </div>

              <div>
                <label className="text-xs font-mono text-gray-400 block mb-1">Agent Description</label>
                <input
                  type="text"
                  value={newToolDesc}
                  onChange={(e) => setNewToolDesc(e.target.value)}
                  placeholder="Describes when the AI agent should invoke this tool"
                  className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-xs font-mono text-white focus:outline-none focus:border-emerald-500/50"
                />
              </div>

              <div>
                <label className="text-xs font-mono text-gray-400 block mb-1">Parameterized Statement</label>
                <textarea
                  rows={3}
                  required
                  value={newToolStatement}
                  onChange={(e) => setNewToolStatement(e.target.value)}
                  className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-xs font-mono text-white focus:outline-none focus:border-emerald-500/50"
                />
              </div>

              <button
                type="submit"
                disabled={isCreatingTool}
                className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs py-2.5 px-4 rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Wrench className="w-4 h-4" />
                <span>{isCreatingTool ? 'Adding Tool...' : 'Add Tool to tools.yaml'}</span>
              </button>
            </div>
          </form>

          <div className="lg:col-span-7 glass-panel border border-white/10 rounded-xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
              <h3 className="text-sm font-semibold text-white font-mono">tools.yaml</h3>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => copyText(state?.toolsYaml || '', 'tools-yaml')}
                  className="px-3 py-1.5 rounded bg-white/5 hover:bg-white/10 text-xs font-mono text-gray-300 flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedKey === 'tools-yaml' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedKey === 'tools-yaml' ? 'Copied' : 'Copy YAML'}</span>
                </button>
                <button
                  onClick={downloadToolsYaml}
                  className="px-3 py-1.5 rounded bg-emerald-500/15 hover:bg-emerald-500/25 text-xs font-mono text-emerald-300 border border-emerald-500/30 flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download tools.yaml</span>
                </button>
              </div>
            </div>

            <pre className="p-4 bg-black/60 border border-white/10 rounded-lg text-xs font-mono text-emerald-300 overflow-auto max-h-[520px] whitespace-pre leading-relaxed">
              {state?.toolsYaml}
            </pre>
          </div>
        </div>
      )}

      {/* VIEW 3: TOOL RUNNER & SDKS */}
      {activeView === 'runner' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 glass-panel border border-white/10 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2 border-b border-white/10 pb-3">
              <Play className="w-4 h-4 text-emerald-400" />
              Execute Parameterized Tool
            </h3>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-mono text-gray-400 block mb-1">Select Tool</label>
                <select
                  value={activeTool?.name || ''}
                  onChange={(e) => setSelectedToolName(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0f172a] border border-white/10 rounded-lg text-xs font-mono text-white focus:outline-none focus:border-emerald-500/50"
                >
                  {state?.tools.map((t) => (
                    <option key={t.id} value={t.name}>
                      {t.name} ({t.kind})
                    </option>
                  ))}
                </select>
              </div>

              {activeTool && (
                <div className="p-3 bg-white/[0.03] border border-white/10 rounded-lg text-xs text-gray-300 space-y-1">
                  <div className="font-mono text-emerald-300">{activeTool.source} · toolset: {activeTool.toolset}</div>
                  <div>{activeTool.description}</div>
                </div>
              )}

              {activeTool?.parameters.map((param) => (
                <div key={param.name} className="space-y-1">
                  <div className="flex justify-between text-xs font-mono">
                    <label className="text-gray-300">
                      {param.name}
                      {param.required && <span className="text-rose-400 ml-1">*</span>}
                    </label>
                    <span className="text-gray-500">{param.type}</span>
                  </div>
                  <input
                    type="text"
                    value={execParams[param.name] ?? ''}
                    onChange={(e) => setExecParams((prev) => ({ ...prev, [param.name]: e.target.value }))}
                    className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-xs font-mono text-white focus:outline-none focus:border-emerald-500/50"
                  />
                </div>
              ))}

              <button
                onClick={handleExecuteTool}
                disabled={isExecuting || !activeTool}
                className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs py-2.5 px-4 rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Activity className="w-4 h-4" />
                <span>{isExecuting ? 'Running MCP Tool...' : 'Run Tool & Capture OTel Span'}</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="glass-panel border border-white/10 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-sky-400" />
                  Execution Trace &amp; Bound Statement
                </h3>
                {execResult && (
                  <span className="text-xs font-mono text-emerald-400 tabular-nums">
                    {execResult.executionId} · {execResult.latencyMs}ms
                  </span>
                )}
              </div>

              {execResult ? (
                <div className="space-y-3 text-xs font-mono">
                  <div className="p-3 bg-black/50 border border-white/10 rounded-lg space-y-1 text-gray-300">
                    <div className="text-gray-500">OTel Trace / Span:</div>
                    <div className="text-cyan-300 break-all">
                      trace_id={execResult.otelTraceId} · span_id={execResult.otelSpanId}
                    </div>
                  </div>
                  <div className="p-3 bg-black/50 border border-white/10 rounded-lg space-y-1">
                    <div className="text-gray-500">Bound Statement Preview:</div>
                    <div className="text-emerald-300 break-all">{execResult.evaluatedStatement}</div>
                  </div>
                  <pre className="p-3 bg-black/60 border border-white/10 rounded-lg text-gray-200 overflow-x-auto">
                    {JSON.stringify(execResult.sampleRows, null, 2)}
                  </pre>
                </div>
              ) : (
                <div className="py-8 text-center text-xs font-mono text-gray-400">
                  Run any registered tool to inspect bound parameters and OpenTelemetry trace spans.
                </div>
              )}
            </div>

            <div className="glass-panel border border-white/10 rounded-xl p-5 space-y-3">
              <h4 className="text-xs font-semibold text-white font-mono flex items-center gap-2">
                <Layers className="w-4 h-4 text-indigo-400" />
                ADK &amp; Application SDK Integration (@toolbox-sdk/core)
              </h4>
              <pre className="p-3.5 bg-black/60 border border-white/10 rounded-lg text-xs font-mono text-sky-300 overflow-x-auto">
{`import { ToolboxClient } from "@toolbox-sdk/core";

const client = new ToolboxClient("http://127.0.0.1:5000");
const toolset = await client.loadToolset("${activeTool?.toolset || 'sovereign-finance'}");`}
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 4: GEMINI 4 HYDROGEN COLLABORATION */}
      {activeView === 'collaborate' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 glass-panel border border-white/10 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2 border-b border-white/10 pb-3">
              <Bot className="w-4 h-4 text-emerald-400" />
              Collaborate with Gemini 4 Hydrogen
            </h3>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-mono text-gray-400 block mb-1">Target Database Kind</label>
                <select
                  value={collabDatabase}
                  onChange={(e) => setCollabDatabase(e.target.value as McpDatabaseKind)}
                  className="w-full px-3 py-2 bg-[#0f172a] border border-white/10 rounded-lg text-xs font-mono text-white focus:outline-none focus:border-emerald-500/50"
                >
                  <option value="firestore">Google Cloud Firestore</option>
                  <option value="cloud-sql-postgres">Cloud SQL (PostgreSQL)</option>
                  <option value="bigquery">BigQuery Analytics</option>
                  <option value="spanner">Cloud Spanner</option>
                  <option value="postgres">PostgreSQL</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-mono text-gray-400 block mb-1">Workflow / Agent Objective</label>
                <textarea
                  rows={4}
                  value={collabPrompt}
                  onChange={(e) => setCollabPrompt(e.target.value)}
                  className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-emerald-500/50"
                />
              </div>

              <button
                onClick={handleCollaborateAi}
                disabled={isCollaborating}
                className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs py-2.5 px-4 rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${isCollaborating ? 'animate-spin' : ''}`} />
                <span>{isCollaborating ? 'Synthesizing MCP Spec...' : 'Generate tools.yaml & ADK Integration'}</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 glass-panel border border-white/10 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
              <h3 className="text-sm font-semibold text-white">Synthesized Collaboration Specification</h3>
              {latestCollab && (
                <span className="text-xs font-mono text-gray-400">
                  {latestCollab.model} · {latestCollab.dssChecksum.slice(0, 14)}
                </span>
              )}
            </div>

            {latestCollab ? (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-mono text-gray-400">
                    <span>Generated tools.yaml Tool Block</span>
                    <button
                      onClick={() => copyText(latestCollab.generatedYaml, 'collab-yaml')}
                      className="text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      {copiedKey === 'collab-yaml' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedKey === 'collab-yaml' ? 'Copied' : 'Copy YAML'}</span>
                    </button>
                  </div>
                  <pre className="p-3.5 bg-black/60 border border-white/10 rounded-lg text-xs font-mono text-emerald-300 overflow-x-auto whitespace-pre-wrap">
                    {latestCollab.generatedYaml}
                  </pre>
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs font-mono text-gray-400">TypeScript Client Integration</div>
                  <pre className="p-3.5 bg-black/60 border border-white/10 rounded-lg text-xs font-mono text-sky-300 overflow-x-auto whitespace-pre-wrap">
                    {latestCollab.sdkSnippetTs}
                  </pre>
                </div>

                <div className="p-3 bg-white/[0.03] border border-white/10 rounded-lg text-xs text-gray-300">
                  <span className="font-semibold text-white">Governance Notes:</span> {latestCollab.securityNotes}
                </div>
              </div>
            ) : (
              <div className="py-10 text-center text-xs text-gray-400">
                Submit an objective on the left to collaborate with Gemini 4 Hydrogen on a custom MCP Toolbox configuration.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default McpToolboxTab;
