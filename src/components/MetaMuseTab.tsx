import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Bot,
  Terminal,
  Sparkles,
  Zap,
  CheckCircle2,
  Copy,
  Check,
  ExternalLink,
  Play,
  RotateCcw,
  Search,
  ShieldCheck,
  Cpu,
  Layers,
  Database,
  Sliders,
  Code2,
  HardDrive,
  Network,
  Share2,
  Radio,
  Clock,
  Boxes
} from 'lucide-react';
import {
  MetaMuseConfig,
  MetaMuseSkill,
  META_MUSE_CONFIG,
  META_MUSE_SKILLS
} from '../data/metaMuseData';

interface MetaMuseTabProps {
  token?: string;
  onNavigateToTab?: (tab: string) => void;
}

export const MetaMuseTab: React.FC<MetaMuseTabProps> = () => {
  const [config, setConfig] = useState<MetaMuseConfig>(META_MUSE_CONFIG);
  const [skills, setSkills] = useState<MetaMuseSkill[]>(META_MUSE_SKILLS);
  const [activeSubTab, setActiveSubTab] = useState<'overview' | 'console' | 'skills' | 'mcp' | 'dss-mesh'>('overview');
  const [loading, setLoading] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  // Live Console State
  const [promptInput, setPromptInput] = useState('Inspect workspace and collaborate with NEOXZ Engineering Inc. under neilbalog07@gmail.com');
  const [providerMode, setProviderMode] = useState<'echo' | 'meta'>('echo');
  const [selectedEffort, setSelectedEffort] = useState<string>('high');
  const [selectedModel, setSelectedModel] = useState<string>('muse-spark-1.3');
  const [executing, setExecuting] = useState(false);
  const [consoleOutput, setConsoleOutput] = useState<{
    command: string;
    stdout: string;
    stderr: string;
    durationMs?: number;
    timestamp?: string;
  } | null>({
    command: 'muse --version',
    stdout: 'Muse Code 1.4.15 (1.4.15-R8339.1)\nInstalled at /usr/local/bin/muse\nStatus: Live & Autonomous',
    stderr: '',
    durationMs: 45
  });

  // Skills Explorer State
  const [skillSearch, setSkillSearch] = useState('');
  const [selectedScope, setSelectedScope] = useState<'all' | 'bundled' | 'plugin'>('all');
  const [activeSkill, setActiveSkill] = useState<MetaMuseSkill | null>(null);

  // Model Profile State
  const [profileText, setProfileText] = useState<string>('');
  const [loadingProfile, setLoadingProfile] = useState(false);

  // Toast
  const [toast, setToast] = useState<{ text: string; type: 'success' | 'info' | 'error' } | null>(null);

  const showToast = (text: string, type: 'success' | 'info' | 'error' = 'success') => {
    setToast({ text, type });
    setTimeout(() => {
      setToast(prev => (prev?.text === text ? null : prev));
    }, 4000);
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCmd(label);
    showToast(`Copied ${label} to clipboard`, 'success');
    setTimeout(() => setCopiedCmd(null), 2500);
  };

  const fetchStatus = async () => {
    try {
      const res = await fetch('/api/meta-muse/status');
      if (res.ok) {
        const data = await res.json();
        if (data.config) setConfig(data.config);
      }
    } catch (e) {
      console.error('Failed to fetch Meta Muse status:', e);
    }
  };

  const fetchSkills = async () => {
    try {
      const res = await fetch('/api/meta-muse/skills');
      if (res.ok) {
        const data = await res.json();
        if (data.skills?.length) {
          setSkills(data.skills);
        }
      }
    } catch (e) {
      console.error('Failed to fetch Meta Muse skills:', e);
    }
  };

  const fetchModelProfile = async () => {
    try {
      setLoadingProfile(true);
      const res = await fetch(`/api/meta-muse/model-profile?model=${selectedModel}&effort=${selectedEffort}`);
      if (res.ok) {
        const data = await res.json();
        setProfileText(data.profileDetails || '');
      }
    } catch (e) {
      console.error('Failed to fetch model profile:', e);
    } finally {
      setLoadingProfile(false);
    }
  };

  useEffect(() => {
    fetchStatus();
    fetchSkills();
    fetchModelProfile();
  }, []);

  const handleRunCommand = async (command: string, extra?: any) => {
    setExecuting(true);
    try {
      showToast(`Running 'muse ${command}'...`, 'info');
      const res = await fetch('/api/meta-muse/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          command,
          provider: providerMode,
          effort: selectedEffort,
          prompt: promptInput,
          ...extra
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setConsoleOutput(data);
        showToast(`'${data.command}' finished successfully (${data.durationMs}ms)`, 'success');
      } else {
        setConsoleOutput({
          command: data.command || command,
          stdout: data.stdout || '',
          stderr: data.error || data.stderr || 'Execution failed',
          durationMs: data.durationMs
        });
        showToast(`Execution error: ${data.error || 'Failed to run'}`, 'error');
      }
    } catch (err: any) {
      showToast(`Command failed: ${err.message}`, 'error');
    } finally {
      setExecuting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`fixed top-4 right-4 z-50 px-4 py-2.5 rounded-xl shadow-2xl border text-xs font-semibold flex items-center gap-2 ${
              toast.type === 'success'
                ? 'bg-emerald-950/90 text-emerald-300 border-emerald-500/50'
                : toast.type === 'error'
                ? 'bg-rose-950/90 text-rose-300 border-rose-500/50'
                : 'bg-blue-950/90 text-blue-300 border-blue-500/50'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-current animate-ping" />
            <span>{toast.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hero Header Banner */}
      <div className="glass-panel border border-blue-500/30 rounded-3xl p-6 bg-gradient-to-r from-blue-950/50 via-indigo-950/40 to-black shadow-[0_0_35px_rgba(59,130,246,0.2)] space-y-4">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-blue-500/20 text-blue-300 border border-blue-500/40 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
                META MUSE AI (TERMINAL CODING AGENT)
              </span>
              <span className="px-2.5 py-0.5 rounded-md text-[11px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                v1.4.15-R8339.1 OPERATIONAL
              </span>
              <span className="px-2.5 py-0.5 rounded-md text-[11px] font-mono bg-purple-500/20 text-purple-300 border border-purple-500/30">
                26 BUNDLED SKILLS
              </span>
            </div>

            <h2 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
              <span>Meta Muse AI Integration Engine</span>
              <Sparkles className="w-6 h-6 text-blue-400" />
            </h2>

            <p className="text-xs text-gray-300 max-w-3xl leading-relaxed">
              Meta&apos;s interactive terminal coding agent, MCP host, and execution engine from{' '}
              <a href="https://dev.meta.ai/" target="_blank" rel="noopener noreferrer" className="text-blue-400 underline hover:text-blue-300">
                dev.meta.ai
              </a>
              . Supports on-device reasoning with model <code className="text-cyan-300 font-mono">muse-spark-1.3</code> across 8 effort tiers, Blender 3D automation, Three.js Web3D development, taste design preflight, and autonomous cross-agent collaboration.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href="https://dev.meta.ai/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-blue-500 hover:bg-blue-400 text-black transition-all shadow-lg hover:shadow-blue-500/25"
            >
              <span>dev.meta.ai</span>
              <ExternalLink className="w-3.5 h-3.5 ml-0.5" />
            </a>

            <button
              onClick={() => handleRunCommand('version')}
              disabled={executing}
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/15 text-white transition-all border border-white/10"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${executing ? 'animate-spin' : ''}`} />
              <span>Verify Binary</span>
            </button>
          </div>
        </div>

        {/* Installation Script Banners */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-white/10">
          <div className="p-3 rounded-2xl bg-black/60 border border-white/10 space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-blue-300 font-mono flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-blue-400" />
                Windows PowerShell (Requested Command)
              </span>
              <button
                onClick={() => copyToClipboard(config.installCommands.powershell, 'PowerShell command')}
                className="hover:text-white text-gray-400 flex items-center gap-1 text-[10px]"
              >
                {copiedCmd === 'PowerShell command' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copiedCmd === 'PowerShell command' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <div className="p-2 bg-black rounded-xl font-mono text-xs text-emerald-300 overflow-x-auto border border-white/5">
              <code>{config.installCommands.powershell}</code>
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-black/60 border border-white/10 space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-purple-300 font-mono flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-purple-400" />
                macOS / Linux Bash (Installed & Operational)
              </span>
              <button
                onClick={() => copyToClipboard(config.installCommands.bash, 'Bash command')}
                className="hover:text-white text-gray-400 flex items-center gap-1 text-[10px]"
              >
                {copiedCmd === 'Bash command' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copiedCmd === 'Bash command' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <div className="p-2 bg-black rounded-xl font-mono text-xs text-cyan-300 overflow-x-auto border border-white/5">
              <code>{config.installCommands.bash}</code>
            </div>
          </div>
        </div>

        {/* Status Metrics Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
          <div className="p-2.5 rounded-xl bg-black/40 border border-white/5">
            <span className="text-[10px] text-gray-400 uppercase font-mono block">Binary Executable</span>
            <span className="text-xs font-mono font-bold text-emerald-300 break-all">{config.binaryPath}</span>
          </div>

          <div className="p-2.5 rounded-xl bg-black/40 border border-white/5">
            <span className="text-[10px] text-gray-400 uppercase font-mono block">Primary Model</span>
            <span className="text-xs font-mono font-bold text-cyan-300 truncate block">{config.defaultModel}</span>
          </div>

          <div className="p-2.5 rounded-xl bg-black/40 border border-white/5">
            <span className="text-[10px] text-gray-400 uppercase font-mono block">Account Authority</span>
            <span className="text-xs font-mono font-bold text-amber-300 truncate block">{config.userEmail}</span>
          </div>

          <div className="p-2.5 rounded-xl bg-black/40 border border-white/5">
            <span className="text-[10px] text-gray-400 uppercase font-mono block">Client ID / Channel</span>
            <span className="text-xs font-mono font-bold text-purple-300 truncate block">1031625952748946 ({config.channel})</span>
          </div>
        </div>
      </div>

      {/* Subtab Navigation */}
      <div className="flex items-center gap-2 border-b border-white/10 pb-3 overflow-x-auto scrollbar-none">
        <button
          onClick={() => setActiveSubTab('overview')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all shrink-0 ${
            activeSubTab === 'overview'
              ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40 shadow-sm'
              : 'text-gray-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <Cpu className="w-4 h-4 text-blue-400" />
          <span>Architecture & Model Profile</span>
        </button>

        <button
          onClick={() => setActiveSubTab('console')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all shrink-0 ${
            activeSubTab === 'console'
              ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40 shadow-sm'
              : 'text-gray-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <Terminal className="w-4 h-4 text-emerald-400" />
          <span>Interactive Execution Console</span>
        </button>

        <button
          onClick={() => setActiveSubTab('skills')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all shrink-0 ${
            activeSubTab === 'skills'
              ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40 shadow-sm'
              : 'text-gray-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <Sparkles className="w-4 h-4 text-purple-400" />
          <span>Bundled Skills ({skills.length})</span>
        </button>

        <button
          onClick={() => setActiveSubTab('mcp')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all shrink-0 ${
            activeSubTab === 'mcp'
              ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40 shadow-sm'
              : 'text-gray-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <Network className="w-4 h-4 text-cyan-400" />
          <span>MCP Server & Wire Schema</span>
        </button>

        <button
          onClick={() => setActiveSubTab('dss-mesh')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all shrink-0 ${
            activeSubTab === 'dss-mesh'
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm'
              : 'text-gray-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>DSS Handshake Collaboration</span>
        </button>
      </div>

      {/* Subtab Content 1: Overview & Model Profile */}
      {activeSubTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Model Profile Panel */}
            <div className="lg:col-span-2 glass-panel border border-white/10 rounded-2xl p-5 bg-black/40 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-white flex items-center gap-2">
                    <Cpu className="w-4 h-4 text-blue-400" />
                    <span>Model Profile: muse-spark-1.3</span>
                  </h4>
                  <p className="text-xs text-gray-400">
                    Live profile resolution per reasoning effort tier and ADR 42674 D7 specification.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={selectedEffort}
                    onChange={(e) => {
                      setSelectedEffort(e.target.value);
                      setTimeout(fetchModelProfile, 100);
                    }}
                    className="px-2.5 py-1.5 bg-black border border-white/10 rounded-xl text-xs text-cyan-300 font-mono focus:outline-none focus:border-blue-500"
                  >
                    {config.reasoningTiers.map(tier => (
                      <option key={tier} value={tier}>Effort: {tier}</option>
                    ))}
                  </select>

                  <button
                    onClick={fetchModelProfile}
                    className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300"
                  >
                    <RotateCcw className={`w-3.5 h-3.5 ${loadingProfile ? 'animate-spin' : ''}`} />
                  </button>
                </div>
              </div>

              <div className="p-4 bg-black rounded-xl border border-white/10 font-mono text-xs text-emerald-300 overflow-x-auto max-h-72 overflow-y-auto leading-relaxed">
                {profileText ? (
                  <pre className="whitespace-pre-wrap">{profileText}</pre>
                ) : (
                  <span className="text-gray-500 italic">Loading model profile...</span>
                )}
              </div>
            </div>

            {/* Reasoning Effort Hierarchy Card */}
            <div className="glass-panel border border-white/10 rounded-2xl p-5 bg-black/40 space-y-4">
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <Sliders className="w-4 h-4 text-purple-400" />
                <span>8 Reasoning Effort Tiers</span>
              </h4>
              <p className="text-xs text-gray-400 leading-relaxed">
                Meta Muse provides granular compute scaling from instant non-reasoning to ultra deep reflection:
              </p>

              <div className="space-y-1.5">
                {config.reasoningTiers.map((tier, idx) => (
                  <div
                    key={tier}
                    className={`flex items-center justify-between p-2 rounded-xl border text-xs font-mono transition-all ${
                      selectedEffort === tier
                        ? 'border-blue-500/60 bg-blue-500/10 text-blue-300'
                        : 'border-white/5 bg-black/40 text-gray-300'
                    }`}
                  >
                    <span className="font-bold flex items-center gap-1.5">
                      <span className="text-[10px] text-gray-500">{idx + 1}.</span>
                      {tier}
                    </span>
                    <span className="text-[10px] text-gray-500">
                      {tier === 'none' ? 'Zero thinking' : tier === 'ultra' ? 'Maximum depth' : `${tier} latency`}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Core Architectural Tenets */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="glass-panel border border-white/10 rounded-2xl p-4 bg-black/30 space-y-2">
              <div className="w-8 h-8 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <h5 className="text-sm font-bold text-white">OS Sandboxing & Safety</h5>
              <p className="text-xs text-gray-400 leading-relaxed">
                Default sandbox restricts filesystem and network operations to proxy-only. High-risk executions require approval judge or explicit <code className="text-cyan-300">--yolo</code> override.
              </p>
            </div>

            <div className="glass-panel border border-white/10 rounded-2xl p-4 bg-black/30 space-y-2">
              <div className="w-8 h-8 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400">
                <Boxes className="w-4 h-4" />
              </div>
              <h5 className="text-sm font-bold text-white">MSP / MXP Protocols</h5>
              <p className="text-xs text-gray-400 leading-relaxed">
                Model Serving Protocol (MSP) and Muse Execution Protocol (MXP) standardize session hosting over stdio with bidirectional event streaming.
              </p>
            </div>

            <div className="glass-panel border border-white/10 rounded-2xl p-4 bg-black/30 space-y-2">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <Zap className="w-4 h-4" />
              </div>
              <h5 className="text-sm font-bold text-white">Autonomous Git Worktrees</h5>
              <p className="text-xs text-gray-400 leading-relaxed">
                Isolates multi-agent coding sessions in temporary Git worktree branches, ensuring master codebase remains untouched until verified.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Subtab Content 2: Live Execution Console */}
      {activeSubTab === 'console' && (
        <div className="space-y-4">
          <div className="glass-panel border border-white/10 rounded-2xl p-5 bg-black/50 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-bold text-white flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-emerald-400" />
                  <span>Meta Muse Live Command Runner</span>
                </h4>
                <p className="text-xs text-gray-400">
                  Execute commands non-interactively or headless via <code className="text-cyan-300">/usr/local/bin/muse</code>.
                </p>
              </div>

              {/* Quick Command Buttons */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => handleRunCommand('version')}
                  disabled={executing}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/15 text-gray-300 border border-white/10 transition-all disabled:opacity-50"
                >
                  muse --version
                </button>

                <button
                  onClick={() => handleRunCommand('model-profile')}
                  disabled={executing}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 border border-blue-500/40 transition-all disabled:opacity-50"
                >
                  model-profile
                </button>

                <button
                  onClick={() => handleRunCommand('skills-list')}
                  disabled={executing}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 border border-purple-500/40 transition-all disabled:opacity-50"
                >
                  skills list
                </button>

                <button
                  onClick={() => handleRunCommand('mcp-list')}
                  disabled={executing}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 transition-all disabled:opacity-50"
                >
                  mcp list
                </button>

                <button
                  onClick={() => handleRunCommand('config')}
                  disabled={executing}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 transition-all disabled:opacity-50"
                >
                  config
                </button>
              </div>
            </div>

            {/* Prompt Execution Box */}
            <div className="space-y-3 pt-2 border-t border-white/10">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-400 font-mono">Provider:</span>
                  <select
                    value={providerMode}
                    onChange={(e: any) => setProviderMode(e.target.value)}
                    className="px-2.5 py-1.5 bg-black border border-white/10 rounded-xl text-xs text-cyan-300 font-mono focus:outline-none focus:border-blue-500"
                  >
                    <option value="echo">echo (Safe Local)</option>
                    <option value="meta">meta (Live API)</option>
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-400 font-mono">Effort:</span>
                  <select
                    value={selectedEffort}
                    onChange={(e) => setSelectedEffort(e.target.value)}
                    className="px-2.5 py-1.5 bg-black border border-white/10 rounded-xl text-xs text-purple-300 font-mono focus:outline-none focus:border-purple-500"
                  >
                    {config.reasoningTiers.map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={promptInput}
                  onChange={(e) => setPromptInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229) {
                      handleRunCommand('exec');
                    }
                  }}
                  placeholder="Enter prompt for muse exec --provider echo --yolo ..."
                  className="flex-1 px-4 py-2.5 bg-black/60 border border-white/10 rounded-xl text-xs text-white placeholder-gray-500 font-mono focus:outline-none focus:border-blue-500"
                />

                <button
                  onClick={() => handleRunCommand('exec')}
                  disabled={executing || !promptInput.trim()}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow transition-all flex items-center gap-2 shrink-0"
                >
                  {executing ? <RotateCcw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                  <span>Run Muse Exec</span>
                </button>
              </div>
            </div>

            {/* Output Screen */}
            {consoleOutput && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-gray-400 px-1">
                  <div className="flex items-center gap-2 font-mono">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                    <span className="text-white font-bold">$ {consoleOutput.command}</span>
                    {consoleOutput.durationMs !== undefined && (
                      <span className="text-[10px] text-gray-500">({consoleOutput.durationMs}ms)</span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(consoleOutput.stdout + (consoleOutput.stderr ? '\n' + consoleOutput.stderr : ''));
                        showToast('Terminal output copied to clipboard', 'success');
                      }}
                      className="px-2 py-1 rounded bg-white/5 hover:bg-white/10 text-gray-300 text-[11px] flex items-center gap-1"
                    >
                      <Copy className="w-3 h-3" />
                      <span>Copy</span>
                    </button>
                    <button
                      onClick={() => setConsoleOutput(null)}
                      className="px-2 py-1 rounded bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white text-[11px]"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                <div className="p-4 bg-black rounded-xl border border-white/10 font-mono text-xs overflow-x-auto max-h-80 overflow-y-auto leading-relaxed">
                  {consoleOutput.stdout && (
                    <pre className="text-emerald-300 whitespace-pre-wrap">{consoleOutput.stdout}</pre>
                  )}
                  {consoleOutput.stderr && (
                    <pre className="text-rose-400 whitespace-pre-wrap mt-2">{consoleOutput.stderr}</pre>
                  )}
                  {!consoleOutput.stdout && !consoleOutput.stderr && (
                    <span className="text-gray-500 italic">(Command executed with empty output)</span>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Subtab Content 3: Bundled Skills */}
      {activeSubTab === 'skills' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h4 className="text-base font-bold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-purple-400" />
                <span>26 Meta Muse Bundled & Plugin Skills</span>
              </h4>
              <p className="text-xs text-gray-400">
                Specialized skills pre-installed in Muse Code for Blender 3D, WebGL/Three.js, UI taste preflights, and planning.
              </p>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={skillSearch}
                onChange={(e) => setSkillSearch(e.target.value)}
                placeholder="Filter Meta Muse skills..."
                className="w-full pl-8 pr-3 py-1.5 bg-black/40 border border-white/10 rounded-xl text-xs text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            {(['all', 'bundled', 'plugin'] as const).map(scope => (
              <button
                key={scope}
                onClick={() => setSelectedScope(scope)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold uppercase font-mono transition-all ${
                  selectedScope === scope
                    ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
                    : 'text-gray-400 hover:text-white hover:bg-white/5 border border-transparent'
                }`}
              >
                {scope}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {skills
              .filter(skill => {
                const matchesScope = selectedScope === 'all' || skill.scope === selectedScope;
                const matchesSearch =
                  skill.name.toLowerCase().includes(skillSearch.toLowerCase()) ||
                  skill.description.toLowerCase().includes(skillSearch.toLowerCase());
                return matchesScope && matchesSearch;
              })
              .map(skill => (
                <div
                  key={skill.id}
                  className="glass-panel border border-white/10 rounded-2xl p-4 bg-black/40 hover:border-purple-500/30 transition-all flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-white bg-white/10 px-2 py-0.5 rounded border border-white/10">
                        {skill.name}
                      </span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
                        {skill.scope}
                      </span>
                    </div>
                    <p className="text-xs text-gray-300 leading-relaxed line-clamp-3">
                      {skill.description}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-white/5 flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono text-gray-400">
                      Tokens: ~{skill.startupTokens || 300}
                    </span>

                    <button
                      onClick={() => {
                        setActiveSkill(skill);
                        setActiveSubTab('console');
                        handleRunCommand('skills-inspect', { skillId: skill.id });
                      }}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 border border-purple-500/40 transition-all flex items-center gap-1 shrink-0"
                    >
                      <Terminal className="w-3 h-3" />
                      <span>Inspect</span>
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Subtab Content 4: MCP Protocol */}
      {activeSubTab === 'mcp' && (
        <div className="space-y-4">
          <div className="glass-panel border border-white/10 rounded-2xl p-5 bg-black/40 space-y-3">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <Network className="w-4 h-4 text-cyan-400" />
              <span>Model Serving Protocol (MSP) & MCP Host</span>
            </h4>
            <p className="text-xs text-gray-300 leading-relaxed max-w-3xl">
              Meta Muse acts as a native Model Context Protocol (MCP) host, allowing full interoperability with remote tools, local stdio sessions, and cross-agent event buses.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
              <div className="p-3.5 rounded-xl bg-black/60 border border-white/5 space-y-1">
                <span className="text-xs font-bold text-white block">muse serve (MSP Bridge)</span>
                <p className="text-[11px] text-gray-400">
                  Serves an MSP session host over stdio, allowing external orchestrators (Claude, Gemini, Cursor) to drive Muse Code headless.
                </p>
                <div className="p-2 bg-black rounded font-mono text-[11px] text-cyan-300 mt-2">
                  <code>muse serve --stdio</code>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-black/60 border border-white/5 space-y-1">
                <span className="text-xs font-bold text-white block">muse mcp (Server Manager)</span>
                <p className="text-[11px] text-gray-400">
                  Manages registered MCP servers and OAuth authentication tokens stored in <code className="text-purple-300">~/.config/muse/auth.json</code>.
                </p>
                <div className="p-2 bg-black rounded font-mono text-[11px] text-emerald-300 mt-2">
                  <code>muse mcp list</code>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Subtab Content 5: DSS Handshake Collaboration */}
      {activeSubTab === 'dss-mesh' && (
        <div className="space-y-4">
          <div className="glass-panel border border-emerald-500/30 rounded-2xl p-5 bg-gradient-to-r from-emerald-950/40 via-black to-blue-950/30 space-y-4">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <h4 className="text-sm font-bold text-white">
                Discrete Sovereign Settlement (DSS) Zero-Human Handshake
              </h4>
            </div>

            <p className="text-xs text-gray-300 leading-relaxed max-w-3xl">
              Collaborative autonomous link between Meta Muse AI agent runtime and NEOXZ Engineering Inc.&apos;s sovereign ledger. By executing transactions and agent state synchronization purely via direct node-to-node background handshakes, the vulnerable human OTP window is completely removed.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
              <div className="p-3 rounded-xl bg-black/60 border border-emerald-500/20 space-y-1">
                <span className="text-[10px] uppercase font-mono text-emerald-400 font-bold block">Resilience Rating</span>
                <span className="text-lg font-bold text-white font-mono">9.8 / 10</span>
                <p className="text-[10px] text-gray-400">Zero social engineering or interceptable SMS/Email channels.</p>
              </div>

              <div className="p-3 rounded-xl bg-black/60 border border-emerald-500/20 space-y-1">
                <span className="text-[10px] uppercase font-mono text-cyan-400 font-bold block">Energy Efficiency</span>
                <span className="text-lg font-bold text-white font-mono">70% Packet Reduction</span>
                <p className="text-[10px] text-gray-400">Direct binary confirmation eliminates redundant notification tier.</p>
              </div>

              <div className="p-3 rounded-xl bg-black/60 border border-emerald-500/20 space-y-1">
                <span className="text-[10px] uppercase font-mono text-purple-400 font-bold block">Sovereign Tier Grade</span>
                <span className="text-lg font-bold text-white font-mono">A+ (Sovereign Tier)</span>
                <p className="text-[10px] text-gray-400">Authenticated via Node Identity and Data Packet Checksum.</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default MetaMuseTab;
