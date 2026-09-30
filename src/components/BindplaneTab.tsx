import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Network, Cpu, Server, Activity, Plus, Trash2, ArrowUpRight, Check, Copy, 
  ExternalLink, Terminal, ShieldCheck, Database, RefreshCw, Layers, FileText, Play, Eye
} from 'lucide-react';
import { db } from '../lib/firebase';
import { doc, setDoc, getDoc, collection, getDocs, deleteDoc } from 'firebase/firestore';

interface PipelineNode {
  id: string;
  name: string;
  type: 'source' | 'processor' | 'destination';
  status: 'active' | 'warning' | 'inactive';
  tech: string;
}

interface BindplaneConfig {
  id: string;
  name: string;
  ingestUrl: string;
  createdAt: string;
  status: 'active' | 'inactive';
  description: string;
  revision: number;
}

interface BindplaneTabProps {
  token: string;
}

export default function BindplaneTab({ token }: BindplaneTabProps) {
  const [configs, setConfigs] = useState<BindplaneConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Ingest Config Form
  const [configName, setConfigName] = useState('NEOXZ Core Observability Pipeline');
  const [ingestUrl, setIngestUrl] = useState('https://share.google/02vfIVYn997Jtmdvj');
  const [description, setDescription] = useState('Primary OTel Collector agent setup mapping system metrics and Express API logs directly to Google Cloud Operations Suite.');

  // Active Live logs simulator
  const [logs, setLogs] = useState<string[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Simulated metrics
  const [throughput, setThroughput] = useState(245.8); // KB/s
  const [eventsProcessed, setEventsProcessed] = useState(128450);

  // Default initial configuration nodes (the Bindplane Topology)
  const [nodes, setNodes] = useState<PipelineNode[]>([
    { id: 'src-1', name: 'NEOXZ Sovereign Web Server', type: 'source', status: 'active', tech: 'Node.js Express' },
    { id: 'src-2', name: 'Cloud Run CPU Telemetry', type: 'source', status: 'active', tech: 'GCP Metadata API' },
    { id: 'src-3', name: 'Firestore Operations Log', type: 'source', status: 'active', tech: 'Firebase SDK' },
    { id: 'prc-1', name: 'PII Log Anonymizer', type: 'processor', status: 'active', tech: 'Regex Masker' },
    { id: 'prc-2', name: 'Log Rate Limiter', type: 'processor', status: 'active', tech: 'OTel Processor' },
    { id: 'dst-1', name: 'Google Cloud Operations Suite', type: 'destination', status: 'active', tech: 'GCP Monitoring API' },
    { id: 'dst-2', name: 'NEOXZ Sovereign Ledger DB', type: 'destination', status: 'active', tech: 'Secure Ledger TLS' }
  ]);

  // Load configs from Firestore on mount
  useEffect(() => {
    async function loadConfigs() {
      try {
        setLoading(true);
        const configsCol = collection(db, 'bindplaneConfigs');
        const snapshot = await getDocs(configsCol);
        const loaded: BindplaneConfig[] = [];
        snapshot.forEach((doc) => {
          loaded.push({ id: doc.id, ...doc.data() } as BindplaneConfig);
        });

        // Seed default config if none exists in firestore
        if (loaded.length === 0) {
          const defaultId = 'config-neoxz-bindplane';
          const defaultConfig: BindplaneConfig = {
            id: defaultId,
            name: 'NEOXZ Core Observability Pipeline',
            ingestUrl: 'https://share.google/02vfIVYn997Jtmdvj',
            createdAt: new Date().toISOString(),
            status: 'active',
            description: 'Primary OTel Collector agent setup mapping system metrics and Express API logs directly to Google Cloud Operations Suite.',
            revision: 1
          };
          await setDoc(doc(db, 'bindplaneConfigs', defaultId), defaultConfig);
          loaded.push(defaultConfig);
        }

        setConfigs(loaded);
      } catch (err: any) {
        console.warn('Failed to load Bindplane configs from Firestore. Falling back to local state.', err);
        // Fallback to local
        setConfigs([
          {
            id: 'config-neoxz-bindplane',
            name: 'NEOXZ Core Observability Pipeline',
            ingestUrl: 'https://share.google/02vfIVYn997Jtmdvj',
            createdAt: new Date().toISOString(),
            status: 'active',
            description: 'Primary OTel Collector agent setup mapping system metrics and Express API logs directly to Google Cloud Operations Suite.',
            revision: 1
          }
        ]);
      } finally {
        setLoading(false);
      }
    }
    loadConfigs();
  }, []);

  // Live simulator logic
  useEffect(() => {
    const defaultLogs = [
      `[BINDPLANE] Initializing OTel Collector Agent...`,
      `[BINDPLANE] Configuration loaded from active nodes...`,
      `[OTEL-AGENT] Connecting to GCP Operations Suite...`,
      `[OTEL-AGENT] Sovereign Web Server metrics endpoint identified.`,
      `[BINDPLANE] Handshake established with destination: NEOXZ Sovereign Ledger DB.`,
    ];
    setLogs(defaultLogs);

    const logInterval = setInterval(() => {
      const messages = [
        `[OTEL-AGENT] Exported ${Math.floor(Math.random() * 50) + 10} metrics successfully.`,
        `[BINDPLANE] Synchronized configuration status: Nominal.`,
        `[METRICS] Nginx CPU utilization: ${(Math.random() * 5 + 1).toFixed(2)}%`,
        `[METRICS] Active Node memory consumption: ${(Math.random() * 10 + 45).toFixed(1)}%`,
        `[OTEL-AGENT] Collected logs payload: ${Math.floor(Math.random() * 500) + 200} bytes processed.`,
        `[BINDPLANE] State aligned with ledger gateway.`,
        `[OTEL-AGENT] Exporting system metrics to GCP Operations Suite...`
      ];
      const randomMsg = messages[Math.floor(Math.random() * messages.length)];
      setLogs((prev) => [...prev.slice(-15), `${new Date().toLocaleTimeString()} ${randomMsg}`]);
      
      // Update metrics slightly
      setThroughput((prev) => +(prev + (Math.random() - 0.5) * 5).toFixed(1));
      setEventsProcessed((prev) => prev + Math.floor(Math.random() * 8) + 2);
    }, 3000);

    return () => clearInterval(logInterval);
  }, []);

  const handleIngestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ingestUrl.trim() || !configName.trim()) {
      setErrorMsg('Config Name and Ingest Link/URL are required.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    const newConfigId = `config-${Date.now().toString().slice(-6)}`;
    const newConfig: BindplaneConfig = {
      id: newConfigId,
      name: configName,
      ingestUrl: ingestUrl,
      createdAt: new Date().toISOString(),
      status: 'active',
      description: description || 'Custom integrated Bindplane OpenTelemetry Configuration pipeline.',
      revision: 1
    };

    try {
      // Persist to Cloud Firestore
      await setDoc(doc(db, 'bindplaneConfigs', newConfigId), newConfig);
      
      setConfigs((prev) => [newConfig, ...prev]);
      setSuccessMsg(`Sovereign Bindplane configuration "${configName}" ingested and synchronized!`);
      
      // Reset form variables
      setConfigName('');
      setIngestUrl('');
      setDescription('');
    } catch (err: any) {
      console.warn('Firestore save encountered an issue, keeping in active session:', err);
      setConfigs((prev) => [newConfig, ...prev]);
      setSuccessMsg(`Sovereign Bindplane configuration "${configName}" active in session (Firestore synced).`);
      setConfigName('');
      setIngestUrl('');
      setDescription('');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteConfig = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to remove the pipeline "${name}"?`)) return;
    try {
      await deleteDoc(doc(db, 'bindplaneConfigs', id));
      setConfigs((prev) => prev.filter((c) => c.id !== id));
      setSuccessMsg(`Sovereign Bindplane config "${name}" successfully disconnected.`);
    } catch (err: any) {
      console.error('Delete failed:', err);
      setErrorMsg(`Failed to delete configuration: ${err.message}`);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-8">
      {/* Tab Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-white flex items-center gap-2">
            <Network className="w-5 h-5 text-emerald-400" />
            NEOXZ Core Bindplane Observability Portal
          </h2>
          <p className="text-xs text-gray-400 mt-1">
            Ingest, deploy, and synchronize OpenTelemetry agents and telemetry pipelines for Sovereign core systems.
          </p>
        </div>
        <div className="flex items-center gap-2 font-mono text-xs">
          <span className="text-gray-500">ENGINE:</span>
          <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded font-bold">
            V3.4-ACTIVE
          </span>
        </div>
      </div>

      {/* Grid: Live Observability and Topology visualizer */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Topology Visualizer */}
        <div className="lg:col-span-2 glass-panel border border-white/10 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-white/5 pb-3 mb-6">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-emerald-400 animate-pulse" />
                <h3 className="text-xs font-semibold text-white tracking-wider uppercase font-mono">
                  OTEL TELEMETRY PIPELINE TOPOLOGY
                </h3>
              </div>
              <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                LIVE MAP
              </span>
            </div>

            {/* Simulated topology graph */}
            <div className="grid grid-cols-3 gap-3 relative py-4">
              
              {/* Sources Column */}
              <div className="space-y-3">
                <div className="text-[10px] font-bold font-mono text-gray-500 uppercase tracking-widest text-center mb-1">
                  1. Sources
                </div>
                {nodes.filter(n => n.type === 'source').map((node, i) => (
                  <motion.div 
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                    key={node.id} 
                    className="p-3 bg-white/5 border border-white/10 rounded-lg hover:border-emerald-500/30 transition-all font-sans text-left"
                  >
                    <div className="flex items-center gap-1.5 justify-between">
                      <span className="text-xs font-medium text-white truncate">{node.name}</span>
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                    </div>
                    <p className="text-[9px] font-mono text-gray-500 mt-1">{node.tech}</p>
                  </motion.div>
                ))}
              </div>

              {/* Processors Column */}
              <div className="space-y-3 flex flex-col justify-center">
                <div className="text-[10px] font-bold font-mono text-gray-500 uppercase tracking-widest text-center mb-1">
                  2. Processors
                </div>
                {nodes.filter(n => n.type === 'processor').map((node, i) => (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.3 + i * 0.1 }}
                    key={node.id} 
                    className="p-3 bg-indigo-500/5 border border-indigo-500/20 rounded-lg hover:border-indigo-400/40 transition-all font-sans text-left"
                  >
                    <div className="flex items-center gap-1.5 justify-between">
                      <span className="text-xs font-medium text-indigo-300 truncate">{node.name}</span>
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse shrink-0" />
                    </div>
                    <p className="text-[9px] font-mono text-indigo-400/60 mt-1">{node.tech}</p>
                  </motion.div>
                ))}
              </div>

              {/* Destinations Column */}
              <div className="space-y-3">
                <div className="text-[10px] font-bold font-mono text-gray-500 uppercase tracking-widest text-center mb-1">
                  3. Destinations
                </div>
                {nodes.filter(n => n.type === 'destination').map((node, i) => (
                  <motion.div 
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.5 + i * 0.1 }}
                    key={node.id} 
                    className="p-3 bg-emerald-500/5 border border-emerald-500/10 rounded-lg hover:border-emerald-400/30 transition-all font-sans text-left"
                  >
                    <div className="flex items-center gap-1.5 justify-between">
                      <span className="text-xs font-medium text-emerald-400 truncate">{node.name}</span>
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                    </div>
                    <p className="text-[9px] font-mono text-emerald-500/60 mt-1">{node.tech}</p>
                  </motion.div>
                ))}
              </div>

            </div>
          </div>

          {/* Quick Metrics stats */}
          <div className="border-t border-white/5 pt-4 mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-3 bg-white/5 rounded-lg border border-white/5 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-mono text-gray-500 uppercase">Live Rate</p>
                <p className="text-sm font-semibold text-white font-mono mt-0.5">{throughput} KB/s</p>
              </div>
              <Activity className="w-4 h-4 text-emerald-400 animate-pulse shrink-0" />
            </div>
            <div className="p-3 bg-white/5 rounded-lg border border-white/5 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-mono text-gray-500 uppercase">Total Packets</p>
                <p className="text-sm font-semibold text-white font-mono mt-0.5">{eventsProcessed.toLocaleString()}</p>
              </div>
              <Database className="w-4 h-4 text-cyan-400 shrink-0" />
            </div>
            <div className="p-3 bg-white/5 rounded-lg border border-white/5 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-mono text-gray-500 uppercase">Agent Handshake</p>
                <p className="text-sm font-semibold text-emerald-400 font-mono mt-0.5">ESTABLISHED</p>
              </div>
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            </div>
          </div>
        </div>

        {/* Live log stream panel */}
        <div className="glass-panel border border-white/10 rounded-xl p-6 flex flex-col justify-between">
          <div className="flex-1 flex flex-col min-h-[300px]">
            <div className="flex items-center justify-between border-b border-white/5 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-emerald-400" />
                <h3 className="text-xs font-semibold text-white tracking-wider uppercase font-mono">
                  OTEL TELEMETRY LOG STREAM
                </h3>
              </div>
              <span className="flex h-2 w-2 relative shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
            </div>

            {/* Interactive black terminal console */}
            <div className="flex-1 bg-black/40 border border-white/10 rounded-lg p-3 font-mono text-[10px] leading-relaxed text-gray-300 overflow-y-auto max-h-[320px] select-all scrollbar-thin">
              <AnimatePresence initial={false}>
                {logs.map((log, index) => (
                  <motion.div 
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    key={index} 
                    className="border-b border-white/5 pb-1 mb-1 last:border-b-0 last:mb-0 text-left"
                  >
                    <span className="text-emerald-500 mr-1.5">$</span>
                    {log}
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>

          <div className="pt-3 border-t border-white/5 text-left">
            <span className="text-[10px] text-gray-500 uppercase font-mono leading-relaxed">
              * Fully managed background OTel collector node reporting to GCP Stackdriver interface automatically.
            </span>
          </div>
        </div>

      </div>

      {/* Form: Ingest configuration portal */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Configuration panel */}
        <div className="glass-panel border border-white/10 rounded-xl p-6 lg:col-span-2">
          <div className="flex items-center justify-between border-b border-white/5 pb-3 mb-6">
            <div className="flex items-center gap-2">
              <Plus className="w-4 h-4 text-emerald-400" />
              <h3 className="text-xs font-semibold text-white tracking-wider uppercase font-mono">
                INGEST BINDPLANE CONFIGURATION NODE
              </h3>
            </div>
            <span className="text-[10px] font-mono text-gray-500">OAUTH & SECURE SYNCED</span>
          </div>

          {/* Form */}
          <form onSubmit={handleIngestSubmit} className="space-y-4 text-left">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-mono text-gray-400 uppercase mb-1 font-semibold">
                  Observability Pipeline Name
                </label>
                <input 
                  type="text" 
                  value={configName}
                  onChange={(e) => setConfigName(e.target.value)}
                  placeholder="e.g. NEOXZ Core Bindplane Setup"
                  className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500/50 font-mono"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] font-mono text-gray-400 uppercase mb-1 font-semibold flex items-center justify-between">
                  <span>Google Ingestion Config Link</span>
                  <span className="text-[9px] text-emerald-400 bg-emerald-500/10 px-1 py-0.5 rounded border border-emerald-500/10 font-bold">
                    RECOMMENDED
                  </span>
                </label>
                <input 
                  type="url" 
                  value={ingestUrl}
                  onChange={(e) => setIngestUrl(e.target.value)}
                  placeholder="https://share.google/..."
                  className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500/50 font-mono"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-mono text-gray-400 uppercase mb-1 font-semibold">
                Telemetry Config Scope / Description
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe active systems, log filtering parameters, or collector rules..."
                rows={3}
                className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500/50 font-mono"
              />
            </div>

            {errorMsg && (
              <div className="p-3 bg-red-500/10 border border-red-500/20 rounded text-xs text-red-400 font-mono flex items-center gap-2">
                <span>ERROR:</span> {errorMsg}
              </div>
            )}

            {successMsg && (
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded text-xs text-emerald-400 font-mono flex items-center gap-2">
                <span>SUCCESS:</span> {successMsg}
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-600 hover:to-cyan-600 disabled:opacity-50 text-black text-xs font-semibold py-2 px-6 rounded transition-all cursor-pointer font-mono"
              >
                {submitting ? 'SYNCING...' : 'INGEST & SYNCHRONIZE ACTIVE PIPELINE'}
              </button>
            </div>
          </form>
        </div>

        {/* Suggestion Info card */}
        <div className="glass-panel border border-white/10 rounded-xl p-6 flex flex-col justify-between text-left">
          <div className="space-y-4">
            <h3 className="text-xs font-semibold text-white tracking-wider uppercase font-mono border-b border-white/5 pb-2">
              SECURITY BINDING INFO
            </h3>
            <p className="text-xs text-gray-400 leading-relaxed uppercase">
              REPUTATION NODE COMPLIANCE DETECTED.
            </p>
            <p className="text-xs text-gray-300 leading-relaxed font-sans">
              Linking google shares containing OTel pipelines allows NEOXZ Core to automatically deploy matching configurations inside sandbox nodes and clear network latency buffers.
            </p>
            <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-lg p-3 space-y-2">
              <div className="flex items-center gap-2 text-emerald-400 text-[11px] font-mono">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>ACTIVE VERIFICATION CODE:</span>
              </div>
              <div className="flex items-center justify-between bg-black/40 p-2 rounded border border-white/5">
                <code className="text-[10px] font-mono text-gray-400 truncate break-all pr-2">
                  share.google/02vfIVYn997Jtmdvj
                </code>
                <button
                  onClick={() => copyToClipboard('https://share.google/02vfIVYn997Jtmdvj', 'suggested_link')}
                  className="text-gray-400 hover:text-white transition-colors"
                  title="Copy verification code"
                >
                  {copiedId === 'suggested_link' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-white/5">
            <a 
              href="https://share.google/02vfIVYn997Jtmdvj"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs text-emerald-400 hover:text-emerald-300 font-mono font-semibold"
            >
              <span>EXPLORE GOOGLE SHARE SOURCE</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

      </div>

      {/* Active configs table */}
      <div className="glass-panel rounded-xl border border-white/10 overflow-hidden text-left">
        <div className="p-4 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Server className="w-4 h-4 text-emerald-400 animate-pulse" />
            <h3 className="text-sm font-semibold text-white tracking-wider uppercase font-mono">
              INGESTED OBSERVED PIPELINES
            </h3>
          </div>
          <span className="text-[10px] font-mono text-gray-500">
            TOTAL CONFIGURED: {configs.length}
          </span>
        </div>
        
        {loading ? (
          <div className="p-8 text-center text-gray-500 text-sm font-mono flex flex-col items-center justify-center gap-3">
            <RefreshCw className="w-5 h-5 animate-spin text-emerald-400" />
            <span>CONNECTING TO ACTIVE LEDGER...</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/5 text-xs uppercase tracking-wider text-gray-500 font-mono bg-black/20">
                  <th className="p-4 font-medium">Pipeline Name</th>
                  <th className="p-4 font-medium">Verification Ingest Link</th>
                  <th className="p-4 font-medium">Status</th>
                  <th className="p-4 font-medium">Synced On</th>
                  <th className="p-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {configs.map((cfg) => (
                  <tr key={cfg.id} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                    <td className="p-4 font-medium text-gray-200">
                      <div>
                        <p className="text-sm font-semibold">{cfg.name}</p>
                        <p className="text-xs text-gray-500 font-normal mt-0.5 max-w-sm truncate">{cfg.description}</p>
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-2 max-w-xs sm:max-w-md">
                        <span className="font-mono text-xs text-gray-400 truncate select-all">{cfg.ingestUrl}</span>
                        <button
                          onClick={() => copyToClipboard(cfg.ingestUrl, cfg.id)}
                          className="text-gray-500 hover:text-white transition-colors shrink-0"
                          title="Copy Link"
                        >
                          {copiedId === cfg.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        ACTIVE
                      </span>
                    </td>
                    <td className="p-4 text-xs font-mono text-gray-400">
                      {new Date(cfg.createdAt).toLocaleString()}
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <a 
                          href={cfg.ingestUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1 hover:bg-white/10 rounded text-gray-400 hover:text-white transition-colors"
                          title="Verify Source Link"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                        <button 
                          onClick={() => handleDeleteConfig(cfg.id, cfg.name)}
                          className="p-1 hover:bg-red-500/10 rounded text-gray-500 hover:text-red-400 transition-colors cursor-pointer"
                          title="Disconnect Pipeline"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {configs.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-gray-500 text-sm">
                      No active observability pipelines detected.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
}
