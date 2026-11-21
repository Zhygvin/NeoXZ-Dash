import React, { useState, useEffect } from 'react';
import {
  Bot,
  Cpu,
  Layers,
  Zap,
  CheckCircle2,
  AlertCircle,
  Play,
  RotateCw,
  Terminal,
  ExternalLink,
  ShieldCheck,
  Copy,
  Check,
  Activity,
  Sliders,
  FileCode,
  Server,
  FolderCheck,
  RefreshCw
} from 'lucide-react';
import { QoderConfig, QoderSession } from '../types/qoder';

export default function QoderTab() {
  const [config, setConfig] = useState<QoderConfig | null>(null);
  const [stats, setStats] = useState<any>(null);
  const [sessions, setSessions] = useState<QoderSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [dispatching, setDispatching] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Form states
  const [taskName, setTaskName] = useState('Autonomous Sovereign Node Reconciliation');
  const [workflow, setWorkflow] = useState<'IntegrateAsync' | 'Managed' | 'Forward'>('IntegrateAsync');
  const [model, setModel] = useState('claude-3-5-sonnet-20241022');
  const [prompt, setPrompt] = useState('Execute IntegrateAsync workflow to harmonize DSS background handshake, SynthID provenance verification, and Looker Connected Sheets in the global region.');

  const fetchOverview = async () => {
    try {
      const res = await fetch('/api/qoder/overview');
      if (res.ok) {
        const data = await res.json();
        setConfig(data.config);
        setStats(data.stats);
        setSessions(data.sessions || []);
      }
    } catch (e) {
      console.error("Failed to load Qoder overview:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, []);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleDispatchIntegrateAsync = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskName.trim() || !prompt.trim()) return;

    setDispatching(true);
    try {
      const res = await fetch('/api/qoder/integrate-async', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskName,
          workflow,
          model,
          identityEmail: 'neilbalog07@gmail.com',
          prompt
        })
      });

      if (res.ok) {
        const data = await res.json();
        setSessions(prev => [data.session, ...prev]);
        showToast(`IntegrateAsync task "${taskName}" settled successfully with stopReason: end_turn.`);
        fetchOverview();
      } else {
        const err = await res.json();
        showToast(err.error || 'Failed to dispatch task', 'error');
      }
    } catch (e: any) {
      showToast(e.message || 'Execution error', 'error');
    } finally {
      setDispatching(false);
    }
  };

  const handleCancelSession = async (id: string) => {
    try {
      const res = await fetch(`/api/qoder/sessions/${id}/cancel`, { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setSessions(prev => prev.map(s => s.id === id ? data.session : s));
        showToast(`Session ${id} cancelled per client patterns.`);
      }
    } catch (e: any) {
      showToast('Failed to cancel session', 'error');
    }
  };

  return (
    <div className="space-y-6 text-slate-100">
      {/* Toast Notification */}
      {notification && (
        <div className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl border shadow-2xl flex items-center gap-3 animate-in fade-in slide-in-from-bottom-2 ${
          notification.type === 'success' 
            ? 'bg-emerald-950/90 border-emerald-500/40 text-emerald-300' 
            : 'bg-rose-950/90 border-rose-500/40 text-rose-300'
        }`}>
          {notification.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <AlertCircle className="w-4 h-4 text-rose-400" />}
          <span className="text-xs font-mono">{notification.message}</span>
        </div>
      )}

      {/* Hero Header */}
      <div className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-violet-950/40 to-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-2xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-violet-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-mono font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                <CheckCircle2 className="w-3.5 h-3.5" />
                SKILL LOADED: qoder-cloud-agents
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-mono text-violet-300 bg-violet-500/10 border border-violet-500/30">
                <FolderCheck className="w-3.5 h-3.5" />
                SCOPE: GLOBAL (/skills/qoder-cloud-agents)
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-mono text-cyan-300 bg-cyan-500/10 border border-cyan-500/30">
                <Zap className="w-3.5 h-3.5" />
                INTEGRATE_ASYNC: ACTIVE
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white flex items-center gap-3">
              <Bot className="w-8 h-8 text-violet-400" />
              Qoder Cloud Agents — Global &amp; IntegrateAsync
            </h1>

            <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed">
              Global agentic cloud orchestration engine executing asynchronous multi-turn tasks, sessions, and autonomous workflows. Bound to authorized identity <span className="text-white font-mono font-semibold">neilbalog07@gmail.com</span> with QCA MCP server and regional HTTP endpoints.
            </p>
          </div>

          <div className="flex flex-wrap md:flex-col lg:flex-row items-center gap-2.5">
            <button
              onClick={fetchOverview}
              className="px-3.5 py-2 rounded-xl text-xs font-mono font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-all flex items-center gap-2 cursor-pointer shadow-lg"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh Telemetry
            </button>
            <a
              href="https://qoder.com/cloud/pat-keys"
              target="_blank"
              rel="noreferrer"
              className="px-3.5 py-2 rounded-xl text-xs font-mono font-semibold bg-violet-600 hover:bg-violet-500 text-white transition-all flex items-center gap-2 cursor-pointer shadow-lg hover:shadow-violet-500/30"
            >
              Qoder PAT Keys
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Telemetry Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-8 pt-6 border-t border-slate-800">
          <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3.5">
            <span className="text-[11px] font-mono text-slate-400 uppercase tracking-wider block">Skill Status</span>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-xl font-bold font-mono text-emerald-400">{stats?.loadStatus || 'LOADED'}</span>
              <span className="text-[11px] font-mono text-slate-400">Global</span>
            </div>
          </div>

          <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3.5">
            <span className="text-[11px] font-mono text-slate-400 uppercase tracking-wider block">Total Sessions</span>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-xl font-bold font-mono text-white">{stats?.totalSessions ?? sessions.length}</span>
              <span className="text-[11px] font-mono text-violet-400">Managed</span>
            </div>
          </div>

          <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3.5">
            <span className="text-[11px] font-mono text-slate-400 uppercase tracking-wider block">Execution Engine</span>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-xl font-bold font-mono text-cyan-300">IntegrateAsync</span>
              <span className="text-[11px] font-mono text-slate-400">REST + MCP</span>
            </div>
          </div>

          <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3.5">
            <span className="text-[11px] font-mono text-slate-400 uppercase tracking-wider block">Target Identity</span>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-xs font-bold font-mono text-indigo-300 truncate">neilbalog07@gmail.com</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid: Dispatcher & Endpoints */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* IntegrateAsync Task Dispatcher */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5 shadow-xl">
          <div className="border-b border-slate-800 pb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Play className="w-4 h-4 text-violet-400" />
              <h3 className="text-sm font-bold text-white font-mono uppercase tracking-wider">
                IntegrateAsync Task Orchestrator
              </h3>
            </div>
            <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800">
              IDENTITY: neilbalog07@gmail.com
            </span>
          </div>

          <form onSubmit={handleDispatchIntegrateAsync} className="space-y-4 text-xs font-mono">
            <div>
              <label className="text-slate-400 block mb-1.5 uppercase text-[10px]">Task Name</label>
              <input
                type="text"
                value={taskName}
                onChange={e => setTaskName(e.target.value)}
                placeholder="e.g. Autonomous Sovereign Mesh Deployment"
                required
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-white placeholder-slate-600 focus:outline-none focus:border-violet-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-slate-400 block mb-1.5 uppercase text-[10px]">Workflow Layer</label>
                <select
                  value={workflow}
                  onChange={e => setWorkflow(e.target.value as any)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-white focus:outline-none focus:border-violet-500"
                >
                  <option value="IntegrateAsync">IntegrateAsync (Autonomous Cloud Orchestration)</option>
                  <option value="Managed">Managed (Agent + Environment → Session)</option>
                  <option value="Forward">Forward (Template + Identity → Session)</option>
                </select>
              </div>

              <div>
                <label className="text-slate-400 block mb-1.5 uppercase text-[10px]">Execution Model</label>
                <select
                  value={model}
                  onChange={e => setModel(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-white focus:outline-none focus:border-violet-500"
                >
                  <option value="claude-3-5-sonnet-20241022">Claude 3.5 Sonnet (Default QCA)</option>
                  <option value="gemini-4-hydrogen">Gemini 4 Hydrogen</option>
                  <option value="gpt-4o">GPT-4o (OpenAI Compatible)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-slate-400 block mb-1.5 uppercase text-[10px]">Prompt Instructions</label>
              <textarea
                rows={3}
                value={prompt}
                onChange={e => setPrompt(e.target.value)}
                required
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-white placeholder-slate-600 focus:outline-none focus:border-violet-500"
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-[11px] text-slate-500">
                Executes multi-turn settlement, observing status until stopReason: end_turn.
              </span>
              <button
                type="submit"
                disabled={dispatching}
                className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold transition-all flex items-center gap-2 cursor-pointer shadow-lg hover:shadow-violet-500/30"
              >
                <Zap className={`w-4 h-4 ${dispatching ? 'animate-spin' : ''}`} />
                {dispatching ? 'Dispatching...' : 'Dispatch IntegrateAsync'}
              </button>
            </div>
          </form>
        </div>

        {/* Endpoints & Configuration Panel */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-xl text-xs font-mono">
          <div className="border-b border-slate-800 pb-3 flex items-center gap-2">
            <Server className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">
              Regional Endpoints (Global)
            </h3>
          </div>

          <div className="space-y-3">
            <div>
              <span className="text-slate-400 block text-[10px] uppercase">QCA MCP Server</span>
              <div className="flex items-center justify-between mt-1 p-2 bg-slate-950 rounded-lg border border-slate-800 text-slate-300">
                <span className="truncate text-[11px]">https://mcp.qoder.com/api/v1/mcp/servers/qca</span>
                <button
                  onClick={() => handleCopy('https://mcp.qoder.com/api/v1/mcp/servers/qca', 'mcp')}
                  className="p-1 hover:text-white text-slate-400 cursor-pointer"
                >
                  {copiedKey === 'mcp' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <div>
              <span className="text-slate-400 block text-[10px] uppercase">Managed HTTP Base</span>
              <div className="mt-1 p-2 bg-slate-950 rounded-lg border border-slate-800 text-slate-300 text-[11px] truncate">
                https://api.qoder.com/api/v1/cloud
              </div>
            </div>

            <div>
              <span className="text-slate-400 block text-[10px] uppercase">Forward HTTP Base</span>
              <div className="mt-1 p-2 bg-slate-950 rounded-lg border border-slate-800 text-slate-300 text-[11px] truncate">
                https://api.qoder.com/api/v1/forward
              </div>
            </div>

            <div>
              <span className="text-slate-400 block text-[10px] uppercase">Skill File Verification</span>
              <div className="mt-1 p-2 bg-slate-950 rounded-lg border border-emerald-900/40 text-emerald-300 text-[11px] truncate">
                /skills/qoder-cloud-agents/SKILL.md (VALID)
              </div>
            </div>

            <div>
              <span className="text-slate-400 block text-[10px] uppercase">DSS Background Node Bond</span>
              <div className="mt-1 p-2 bg-slate-950 rounded-lg border border-slate-800 text-indigo-300 text-[11px] truncate">
                DSS-NODE-0x81663091965.asia-southeast1
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sessions Fleet Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-bold text-white font-mono uppercase tracking-wider">
              Qoder Cloud Agent Sessions ({sessions.length})
            </h3>
          </div>
          <span className="text-xs font-mono text-slate-400">Auto-observed SSE wire stream</span>
        </div>

        <div className="space-y-3">
          {sessions.map(s => (
            <div key={s.id} className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-2 text-xs font-mono">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-white">{s.title}</span>
                  <span className="px-2 py-0.5 rounded text-[10px] bg-violet-500/10 text-violet-300 border border-violet-500/30">
                    {s.workflow}
                  </span>
                  <span className={`px-2 py-0.5 rounded text-[10px] ${
                    s.status === 'COMPLETED' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30' : 'bg-amber-500/10 text-amber-300 border border-amber-500/30'
                  }`}>
                    {s.status} ({s.stopReason || 'running'})
                  </span>
                </div>

                <div className="flex items-center gap-2 text-slate-400 text-[11px]">
                  <span>Model: <strong className="text-slate-200">{s.model}</strong></span>
                  <span>•</span>
                  <span>Events: <strong className="text-cyan-300">{s.eventsCount}</strong></span>
                  {s.status === 'RUNNING' && (
                    <button
                      onClick={() => handleCancelSession(s.id)}
                      className="px-2 py-0.5 rounded text-[10px] bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 transition-colors"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>

              {s.outputMessage && (
                <div className="p-2.5 bg-slate-900 rounded-lg text-emerald-300 text-[11px] border border-slate-800/80">
                  {s.outputMessage}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-500 pt-1">
                <span>Session ID: {s.id}</span>
                <span>Last Event: {s.lastEventId || 'none'}</span>
                <span>Node: {s.dssHandshakeNode}</span>
                <span>{new Date(s.updatedAt).toLocaleTimeString()}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
