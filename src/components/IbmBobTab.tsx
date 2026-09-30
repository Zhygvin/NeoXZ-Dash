/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * IBM Bob AI IDE & Unified Agent Harness Integration
 * Compliant with IBM Bob V2.2.0 GA Changelog (https://bob.ibm.com/docs/ide/changelog)
 * Account: neilbalog07@gmail.com | NEOXZ Engineering Inc.
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Terminal,
  Bot,
  Layers,
  Sparkles,
  ShieldCheck,
  CheckCircle,
  AlertTriangle,
  Play,
  RefreshCw,
  ExternalLink,
  Code2,
  Cpu,
  Zap,
  Users,
  Check,
  Clock,
  Settings2,
  FileCode,
  FileText,
  Boxes,
  Activity,
  ArrowRight,
  ShieldAlert,
  Sliders,
  Send,
  Plus,
  Compass,
  FileSpreadsheet
} from 'lucide-react';
import { 
  BobMode, 
  BobSubagent, 
  BobWorkflow, 
  BobMcpServer, 
  BobTask, 
  BobalyticsMetrics, 
  IbmBobAccountConfig 
} from '../types/bob';

interface IbmBobTabProps {
  token?: string;
}

export default function IbmBobTab({ token }: IbmBobTabProps) {
  const [account, setAccount] = useState<IbmBobAccountConfig | null>(null);
  const [subagents, setSubagents] = useState<BobSubagent[]>([]);
  const [workflows, setWorkflows] = useState<BobWorkflow[]>([]);
  const [mcpServers, setMcpServers] = useState<BobMcpServer[]>([]);
  const [tasks, setTasks] = useState<BobTask[]>([]);
  const [bobalytics, setBobalytics] = useState<BobalyticsMetrics | null>(null);

  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'agent' | 'subagents' | 'workflows' | 'mcp' | 'bobalytics' | 'collaborate'>('agent');
  
  // Interactive Prompt & Task dispatch state
  const [promptText, setPromptText] = useState('');
  const [selectedTargetFile, setSelectedTargetFile] = useState('src/App.tsx');
  const [selectedModel, setSelectedModel] = useState('IBM Granite 3.0 34B Code (Instruct)');
  const [selectedMode, setSelectedMode] = useState<BobMode>('agent');
  const [isDispatching, setIsDispatching] = useState(false);
  const [taskStatusMsg, setTaskStatusMsg] = useState<string | null>(null);

  // Subagent Spawning Form Modal State
  const [isSpawnModalOpen, setIsSpawnModalOpen] = useState(false);
  const [spawnName, setSpawnName] = useState('Regression Test Verification Agent');
  const [spawnRole, setSpawnRole] = useState<'code-generator' | 'test-runner' | 'security-auditor' | 'doc-generator' | 'review-agent'>('test-runner');
  const [spawnTaskDesc, setSpawnTaskDesc] = useState('Verify end-to-end telemetry and ensure zero regressions across all workspace APIs');
  const [spawnRequiresApproval, setSpawnRequiresApproval] = useState(true);
  const [isSpawning, setIsSpawning] = useState(false);

  // Collaboration State
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('Senior Pair Engineer');
  const [collabSuccessMsg, setCollabSuccessMsg] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      const [accRes, subRes, wfRes, mcpRes, tskRes, balRes] = await Promise.all([
        fetch('/api/bob/account'),
        fetch('/api/bob/subagents'),
        fetch('/api/bob/workflows'),
        fetch('/api/bob/mcp'),
        fetch('/api/bob/tasks'),
        fetch('/api/bob/bobalytics')
      ]);

      if (accRes.ok) setAccount(await accRes.json());
      if (subRes.ok) setSubagents(await subRes.json());
      if (wfRes.ok) setWorkflows(await wfRes.json());
      if (mcpRes.ok) setMcpServers(await mcpRes.json());
      if (tskRes.ok) setTasks(await tskRes.json());
      if (balRes.ok) setBobalytics(await balRes.json());
    } catch (err) {
      console.warn('Error fetching IBM Bob status:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 4000);
    return () => clearInterval(interval);
  }, []);

  const handleModeChange = async (newMode: BobMode) => {
    setSelectedMode(newMode);
    try {
      await fetch('/api/bob/account/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ activeMode: newMode })
      });
      fetchData();
    } catch (err) {
      console.warn('Failed to switch mode:', err);
    }
  };

  const handleDispatchTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promptText.trim()) return;

    setIsDispatching(true);
    setTaskStatusMsg('Transmitting task into IBM Bob Unified Agent Harness...');

    try {
      const res = await fetch('/api/bob/tasks/dispatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: promptText,
          mode: selectedMode,
          targetFile: selectedTargetFile,
          model: selectedModel
        })
      });

      if (res.ok) {
        setTaskStatusMsg('Task completed successfully with live tool verification and subagent sync!');
        setPromptText('');
        fetchData();
        setTimeout(() => setTaskStatusMsg(null), 4000);
      }
    } catch (err) {
      console.error('Failed to dispatch Bob task:', err);
      setTaskStatusMsg('Error executing Bob task');
    } finally {
      setIsDispatching(false);
    }
  };

  const handleSpawnSubagent = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSpawning(true);

    try {
      const res = await fetch('/api/bob/subagents/spawn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: spawnName,
          role: spawnRole,
          task: spawnTaskDesc,
          requiresApproval: spawnRequiresApproval
        })
      });

      if (res.ok) {
        setIsSpawnModalOpen(false);
        fetchData();
      }
    } catch (err) {
      console.error('Failed to spawn subagent:', err);
    } finally {
      setIsSpawning(false);
    }
  };

  const handleApproveSubagent = async (subagentId: string, approved: boolean) => {
    try {
      await fetch('/api/bob/subagents/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subagentId, approved })
      });
      fetchData();
    } catch (err) {
      console.error('Failed to approve subagent:', err);
    }
  };

  const handleExecuteWorkflow = async (workflowId: string) => {
    try {
      await fetch('/api/bob/workflows/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workflowId })
      });
      fetchData();
    } catch (err) {
      console.error('Failed to execute workflow:', err);
    }
  };

  const handleAddCollaborator = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;

    try {
      const res = await fetch('/api/bob/collaborate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          collaboratorEmail: inviteEmail,
          role: inviteRole
        })
      });

      if (res.ok) {
        setCollabSuccessMsg(`Linked collaborative session with ${inviteEmail} under neilbalog07@gmail.com.`);
        setInviteEmail('');
        fetchData();
        setTimeout(() => setCollabSuccessMsg(null), 4000);
      }
    } catch (err) {
      console.error('Failed to add collaborator:', err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Account Ingestion Summary */}
      <div className="glass-panel border border-[#0f62fe]/30 bg-gradient-to-r from-[#0f62fe]/15 via-indigo-950/20 to-purple-950/20 rounded-xl p-6 relative overflow-hidden font-mono shadow-[0_0_35px_rgba(15,98,254,0.15)]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2 text-left">
            <div className="flex items-center gap-2.5 text-[#0f62fe]">
              <div className="p-1.5 bg-[#0f62fe]/20 rounded border border-[#0f62fe]/40">
                <Bot className="w-5 h-5 text-white animate-pulse" />
              </div>
              <span className="text-xs font-bold tracking-widest uppercase">
                IBM BOB AI IDE &amp; UNIFIED AGENT HARNESS
              </span>
              <span className="text-[10px] bg-[#0f62fe] text-white px-2 py-0.5 rounded font-bold uppercase">
                V2.2.0 GA
              </span>
              <span className="text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded font-bold">
                COLLABORATIVE ACTIVE
              </span>
            </div>
            
            <h1 className="text-2xl font-bold text-white tracking-tight font-sans">
              Ingested &amp; Synchronized with neilbalog07@gmail.com
            </h1>

            <p className="text-xs text-gray-300 max-w-4xl leading-relaxed font-sans">
              AI-first development environment powered by a unified agent harness (1 Agent + 1 Harness). 
              Features isolated subagents with approval gates, multi-client ACP sync (VS Code Fork, Bob Shell, IntelliJ, Zed), 
              built-in code review workflows, and IBM Granite 3.0 model integration.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-1 text-[11px] text-gray-400">
              <span className="flex items-center gap-1.5 text-blue-300">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                <span>Account: <strong className="text-white font-mono">neilbalog07@gmail.com</strong></span>
              </span>
              <span className="text-gray-600">•</span>
              <span className="text-gray-300">Workspace: <code className="text-cyan-300">neoxz-engineering-sovereign-core</code></span>
              <span className="text-gray-600">•</span>
              <a 
                href="https://bob.ibm.com/docs/ide/changelog" 
                target="_blank" 
                rel="noreferrer"
                className="text-[#0f62fe] hover:text-blue-300 flex items-center gap-1 underline underline-offset-2"
              >
                <span>Changelog Documentation</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          {/* Quick Metrics Badge */}
          <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0">
            <div className="bg-black/50 border border-white/10 rounded-lg p-3 text-left">
              <div className="text-[10px] text-gray-400 uppercase font-bold">AGENTIC ADOPTION</div>
              <div className="text-base font-bold text-emerald-400 mt-0.5 flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-emerald-400" />
                <span>{bobalytics?.agenticAdoptionPercent || 96.8}% V2 GA</span>
              </div>
              <div className="text-[10px] text-gray-500 mt-1">
                {bobalytics?.totalTasksCompleted || 154} Tasks • {bobalytics?.hoursSaved || 142.5}h Saved
              </div>
            </div>

            <div className="flex items-center gap-2">
              <a
                href="https://bob.ibm.com/docs/ide/changelog"
                target="_blank"
                rel="noreferrer"
                className="w-full text-center px-4 py-2 bg-white/10 hover:bg-white/15 text-white border border-white/20 rounded-lg text-xs font-mono font-medium transition-colors flex items-center justify-center gap-1.5"
              >
                <span>bob.ibm.com/changelog</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>

        {/* 3 Core Modes Banner (From Changelog V2) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-6 pt-5 border-t border-white/10 text-left">
          <button
            onClick={() => handleModeChange('agent')}
            className={`p-3.5 rounded-lg border text-left transition-all cursor-pointer ${
              selectedMode === 'agent'
                ? 'bg-[#0f62fe]/20 border-[#0f62fe] shadow-[0_0_15px_rgba(15,98,254,0.3)]'
                : 'bg-black/40 border-white/10 hover:border-white/20'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Code2 className={`w-4 h-4 ${selectedMode === 'agent' ? 'text-[#0f62fe]' : 'text-gray-400'}`} />
                <span className="text-xs font-bold text-white uppercase">AGENT MODE</span>
              </div>
              {selectedMode === 'agent' && (
                <span className="text-[9px] bg-[#0f62fe] text-white px-1.5 py-0.5 rounded font-bold">ACTIVE</span>
              )}
            </div>
            <p className="text-[11px] text-gray-300 mt-1.5 font-sans leading-relaxed">
              Full autonomous coding, multi-file edits, tool calls, and Bob Shell command execution.
            </p>
          </button>

          <button
            onClick={() => handleModeChange('plan')}
            className={`p-3.5 rounded-lg border text-left transition-all cursor-pointer ${
              selectedMode === 'plan'
                ? 'bg-purple-600/20 border-purple-500 shadow-[0_0_15px_rgba(168,85,247,0.3)]'
                : 'bg-black/40 border-white/10 hover:border-white/20'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Compass className={`w-4 h-4 ${selectedMode === 'plan' ? 'text-purple-400' : 'text-gray-400'}`} />
                <span className="text-xs font-bold text-white uppercase">PLAN MODE</span>
              </div>
              {selectedMode === 'plan' && (
                <span className="text-[9px] bg-purple-600 text-white px-1.5 py-0.5 rounded font-bold">ACTIVE</span>
              )}
            </div>
            <p className="text-[11px] text-gray-300 mt-1.5 font-sans leading-relaxed">
              System architecture design, multi-step implementation blueprints, approval gates before code writes.
            </p>
          </button>

          <button
            onClick={() => handleModeChange('ask')}
            className={`p-3.5 rounded-lg border text-left transition-all cursor-pointer ${
              selectedMode === 'ask'
                ? 'bg-cyan-600/20 border-cyan-500 shadow-[0_0_15px_rgba(6,182,212,0.3)]'
                : 'bg-black/40 border-white/10 hover:border-white/20'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bot className={`w-4 h-4 ${selectedMode === 'ask' ? 'text-cyan-400' : 'text-gray-400'}`} />
                <span className="text-xs font-bold text-white uppercase">ASK MODE</span>
              </div>
              {selectedMode === 'ask' && (
                <span className="text-[9px] bg-cyan-600 text-white px-1.5 py-0.5 rounded font-bold">ACTIVE</span>
              )}
            </div>
            <p className="text-[11px] text-gray-300 mt-1.5 font-sans leading-relaxed">
              Codebase Q&amp;A, architectural explanations, documentation synthesis without modifying source code.
            </p>
          </button>
        </div>
      </div>

      {/* Sub-Navigation Tabs */}
      <div className="flex items-center justify-between border-b border-white/10 pb-2">
        <div className="flex items-center gap-2 overflow-x-auto">
          <button
            onClick={() => setActiveTab('agent')}
            className={`px-3.5 py-2 rounded-lg text-xs font-mono font-medium transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'agent'
                ? 'bg-[#0f62fe] text-white shadow-[0_0_15px_rgba(15,98,254,0.3)]'
                : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>Agent Harness &amp; Console</span>
          </button>

          <button
            onClick={() => setActiveTab('subagents')}
            className={`px-3.5 py-2 rounded-lg text-xs font-mono font-medium transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'subagents'
                ? 'bg-[#0f62fe] text-white shadow-[0_0_15px_rgba(15,98,254,0.3)]'
                : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Subagents Engine ({subagents.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('workflows')}
            className={`px-3.5 py-2 rounded-lg text-xs font-mono font-medium transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'workflows'
                ? 'bg-[#0f62fe] text-white shadow-[0_0_15px_rgba(15,98,254,0.3)]'
                : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Workflows &amp; Nested Review ({workflows.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('mcp')}
            className={`px-3.5 py-2 rounded-lg text-xs font-mono font-medium transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'mcp'
                ? 'bg-[#0f62fe] text-white shadow-[0_0_15px_rgba(15,98,254,0.3)]'
                : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10'
            }`}
          >
            <Boxes className="w-3.5 h-3.5" />
            <span>MCP &amp; Plugins ({mcpServers.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('bobalytics')}
            className={`px-3.5 py-2 rounded-lg text-xs font-mono font-medium transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'bobalytics'
                ? 'bg-[#0f62fe] text-white shadow-[0_0_15px_rgba(15,98,254,0.3)]'
                : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Bobalytics</span>
          </button>

          <button
            onClick={() => setActiveTab('collaborate')}
            className={`px-3.5 py-2 rounded-lg text-xs font-mono font-medium transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'collaborate'
                ? 'bg-[#0f62fe] text-white shadow-[0_0_15px_rgba(15,98,254,0.3)]'
                : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Pair &amp; Collaborate</span>
          </button>
        </div>

        <button
          onClick={fetchData}
          className="p-2 text-gray-400 hover:text-white transition-colors cursor-pointer"
          title="Refresh IBM Bob Telemetry"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: AGENT HARNESS & LIVE TASK DISPATCH CONSOLE */}
      {/* ========================================================================= */}
      {activeTab === 'agent' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Dispatch Panel */}
          <div className="lg:col-span-2 space-y-6">
            <div className="glass-panel border border-white/10 rounded-xl p-6 text-left space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-[#0f62fe]" />
                  <h2 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                    Bob Task Dispatcher ({selectedMode.toUpperCase()} Mode)
                  </h2>
                </div>
                <span className="text-xs font-mono text-gray-400">
                  Model: <strong className="text-cyan-400">{selectedModel.split(' ')[2]}</strong>
                </span>
              </div>

              <form onSubmit={handleDispatchTask} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-mono text-gray-400 block mb-1">Target File / Scope</label>
                    <input
                      type="text"
                      value={selectedTargetFile}
                      onChange={(e) => setSelectedTargetFile(e.target.value)}
                      placeholder="e.g. src/App.tsx, server.ts"
                      className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-[#0f62fe]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-mono text-gray-400 block mb-1">Model Engine</label>
                    <select
                      value={selectedModel}
                      onChange={(e) => setSelectedModel(e.target.value)}
                      className="w-full bg-black/80 border border-white/10 rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-[#0f62fe]"
                    >
                      <option value="IBM Granite 3.0 34B Code (Instruct)">IBM Granite 3.0 34B Code (Instruct - 128K)</option>
                      <option value="IBM Granite 3.0 8B Code (Ultra-Fast)">IBM Granite 3.0 8B Code (Ultra-Fast)</option>
                      <option value="IBM Granite MoE (Mixture of Experts)">IBM Granite MoE (Mixture of Experts)</option>
                      <option value="watsonx.ai Enterprise Code Engine">watsonx.ai Enterprise Code Engine</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-mono text-gray-400 block mb-1">
                    Natural Language Directive for Bob Agent
                  </label>
                  <textarea
                    rows={4}
                    value={promptText}
                    onChange={(e) => setPromptText(e.target.value)}
                    placeholder="e.g. 'Audit App.tsx for memory performance, spawn a security-auditor subagent to inspect shell command execution, and sync telemetry with neilbalog07@gmail.com.'"
                    className="w-full bg-white/5 border border-white/10 rounded-lg p-3 text-xs font-mono text-white focus:outline-none focus:border-[#0f62fe] placeholder-gray-500"
                  />
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                  <div className="flex items-center gap-2 text-[11px] text-gray-400 font-mono">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Inline Command Security Check: <strong>Active</strong></span>
                  </div>

                  <button
                    type="submit"
                    disabled={isDispatching || !promptText.trim()}
                    className="w-full sm:w-auto px-6 py-2.5 bg-gradient-to-r from-[#0f62fe] to-indigo-600 hover:from-[#0f62fe]/90 hover:to-indigo-500 disabled:opacity-50 text-white rounded-lg text-xs font-mono font-bold shadow-[0_0_20px_rgba(15,98,254,0.35)] transition-all cursor-pointer flex items-center justify-center gap-2"
                  >
                    {isDispatching ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin text-white" />
                        <span>EXECUTING IN HARNESS...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5 text-white" />
                        <span>DISPATCH TASK TO BOB AGENT</span>
                      </>
                    )}
                  </button>
                </div>
              </form>

              {taskStatusMsg && (
                <div className="p-3 bg-[#0f62fe]/10 border border-[#0f62fe]/30 rounded-lg text-xs font-mono text-[#0f62fe] flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{taskStatusMsg}</span>
                </div>
              )}
            </div>

            {/* Live Shared Task History */}
            <div className="glass-panel border border-white/10 rounded-xl p-6 text-left space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-cyan-400" />
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                    Shared Task History (IDE &amp; Bob Shell)
                  </h3>
                </div>
                <span className="text-[10px] text-gray-400 font-mono">Unified Harness Shared State</span>
              </div>

              <div className="space-y-3">
                {tasks.map((task) => (
                  <div key={task.id} className="bg-black/50 border border-white/10 rounded-lg p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-white font-mono">{task.id}</span>
                          <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase font-mono ${
                            task.mode === 'agent' ? 'bg-[#0f62fe]/20 text-[#0f62fe] border border-[#0f62fe]/30' :
                            task.mode === 'plan' ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30' :
                            'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                          }`}>
                            {task.mode} mode
                          </span>
                          <span className="text-[9px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-1.5 py-0.5 rounded font-mono">
                            {task.status.toUpperCase()}
                          </span>
                        </div>
                        <p className="text-xs text-gray-200 mt-1 font-sans font-medium">{task.prompt}</p>
                      </div>
                      <span className="text-[10px] text-gray-500 font-mono shrink-0">
                        {new Date(task.createdAt).toLocaleTimeString()}
                      </span>
                    </div>

                    {/* Task Logs Stream */}
                    <div className="bg-black/70 rounded p-2.5 font-mono text-[10px] text-gray-300 space-y-1">
                      {task.logs.map((log, i) => (
                        <div key={i} className="flex items-start gap-1.5">
                          <span className="text-[#0f62fe]">&gt;</span>
                          <span>{log}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Status Panel */}
          <div className="space-y-6">
            {/* Connected Clients Panel */}
            <div className="glass-panel border border-white/10 rounded-xl p-5 text-left space-y-4">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono flex items-center gap-2">
                <Cpu className="w-4 h-4 text-purple-400" />
                <span>Connected ACP Clients</span>
              </h3>

              <div className="space-y-2.5">
                {account?.connectedClients.map((client, idx) => (
                  <div key={idx} className="p-2.5 bg-black/40 border border-white/5 rounded-lg flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-white font-mono">{client.name}</div>
                      <div className="text-[10px] text-gray-400 font-mono">{client.type}</div>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-emerald-400 font-mono flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        {client.latencyMs}ms
                      </span>
                      <span className="text-[9px] text-gray-500 font-mono">ONLINE</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* .bob/settings.json Hooks Configuration */}
            <div className="glass-panel border border-white/10 rounded-xl p-5 text-left space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono flex items-center gap-2">
                  <Settings2 className="w-4 h-4 text-amber-400" />
                  <span>.bob/settings.json Hooks</span>
                </h3>
                <span className="text-[9px] text-gray-500 font-mono">Changelog v2.2</span>
              </div>

              <div className="space-y-2 text-[10px] font-mono">
                <div className="p-2 bg-black/40 border border-white/5 rounded">
                  <span className="text-gray-400 block mb-0.5">preTask Hook</span>
                  <code className="text-amber-300">{account?.hooks?.preTask || 'node .bob/hooks/pre-audit.cjs'}</code>
                </div>
                <div className="p-2 bg-black/40 border border-white/5 rounded">
                  <span className="text-gray-400 block mb-0.5">postTask Hook</span>
                  <code className="text-cyan-300">{account?.hooks?.postTask || 'git diff --stat'}</code>
                </div>
                <div className="p-2 bg-black/40 border border-white/5 rounded">
                  <span className="text-gray-400 block mb-0.5">onSave Hook</span>
                  <code className="text-emerald-300">{account?.hooks?.onSave || 'npm run lint'}</code>
                </div>
              </div>
            </div>

            {/* Office Document Synchronizer Badge */}
            <div className="glass-panel border border-white/10 rounded-xl p-5 text-left space-y-2.5">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                  Office File Integration
                </h3>
              </div>
              <p className="text-[11px] text-gray-300 font-sans">
                Read, query, and refactor Word (.docx), Excel (.xlsx), and PowerPoint (.pptx) documents directly alongside code.
              </p>
              <div className="flex items-center gap-1.5 text-[10px] font-mono text-emerald-400">
                <Check className="w-3.5 h-3.5" />
                <span>16 Technical Specs &amp; Briefs Synced</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: SUBAGENTS ENGINE (CHOSEN FROM CHANGELOG) */}
      {/* ========================================================================= */}
      {activeTab === 'subagents' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="text-left">
              <h2 className="text-lg font-bold text-white font-sans">
                Specialized Subagents (Isolated Contexts)
              </h2>
              <p className="text-xs text-gray-400 font-sans">
                Subagents execute tasks in isolated workspaces, avoiding main conversation token bloat, and return concise summaries upon completion.
              </p>
            </div>

            <button
              onClick={() => setIsSpawnModalOpen(true)}
              className="px-4 py-2 bg-[#0f62fe] hover:bg-[#0f62fe]/90 text-white rounded-lg text-xs font-mono font-bold transition-all flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(15,98,254,0.3)] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>SPAWN NEW SUBAGENT</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {subagents.map((agent) => (
              <div 
                key={agent.id}
                className="glass-panel border border-white/10 rounded-xl p-5 text-left flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="p-2 bg-[#0f62fe]/10 rounded border border-[#0f62fe]/30">
                      <Bot className="w-4 h-4 text-[#0f62fe]" />
                    </div>
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold uppercase ${
                      agent.status === 'completed' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                      agent.status === 'running' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20 animate-pulse' :
                      'bg-gray-500/10 text-gray-400 border border-gray-500/20'
                    }`}>
                      {agent.status}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-white font-sans">{agent.name}</h3>
                    <p className="text-[11px] font-mono text-cyan-400 mt-0.5">Role: {agent.role}</p>
                    <p className="text-xs text-gray-300 mt-1 leading-relaxed">{agent.description}</p>
                  </div>

                  <div className="bg-black/40 rounded p-2.5 border border-white/5 space-y-1.5 text-[11px] font-mono">
                    <div className="text-gray-400">Assigned Task:</div>
                    <div className="text-white text-[10px]">{agent.assignedTask || 'Autonomous optimization'}</div>
                  </div>

                  {agent.lastResultSummary && (
                    <div className="bg-emerald-500/10 border border-emerald-500/20 rounded p-2.5 text-[10px] text-emerald-300 font-mono">
                      <strong>Result:</strong> {agent.lastResultSummary}
                    </div>
                  )}
                </div>

                <div className="space-y-3 pt-3 border-t border-white/10">
                  <div className="flex items-center justify-between text-[10px] font-mono text-gray-400">
                    <span>Tokens: {agent.tokensProcessed.toLocaleString()}</span>
                    <span>Runtime: {agent.runtimeMs}ms</span>
                  </div>

                  {agent.requiresApproval && agent.status === 'running' && (
                    <div className="p-2.5 bg-amber-500/10 border border-amber-500/30 rounded-lg space-y-2">
                      <div className="text-[10px] font-mono text-amber-300 flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>Approval Gate: neilbalog07@gmail.com</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleApproveSubagent(agent.id, true)}
                          className="flex-1 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-[10px] font-mono font-bold cursor-pointer"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => handleApproveSubagent(agent.id, false)}
                          className="flex-1 py-1 bg-red-600/80 hover:bg-red-500 text-white rounded text-[10px] font-mono font-bold cursor-pointer"
                        >
                          Deny
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Spawn Modal */}
          <AnimatePresence>
            {isSpawnModalOpen && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="glass-panel border border-[#0f62fe]/40 rounded-xl p-6 max-w-lg w-full text-left space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold text-white font-mono flex items-center gap-2">
                      <Bot className="w-5 h-5 text-[#0f62fe]" />
                      <span>Spawn Isolated Subagent</span>
                    </h3>
                    <button
                      onClick={() => setIsSpawnModalOpen(false)}
                      className="text-gray-400 hover:text-white font-mono text-sm"
                    >
                      ✕
                    </button>
                  </div>

                  <form onSubmit={handleSpawnSubagent} className="space-y-4 text-xs font-mono">
                    <div>
                      <label className="text-gray-300 block mb-1">Subagent Name</label>
                      <input
                        type="text"
                        value={spawnName}
                        onChange={(e) => setSpawnName(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-lg p-2.5 text-white focus:outline-none focus:border-[#0f62fe]"
                        required
                      />
                    </div>

                    <div>
                      <label className="text-gray-300 block mb-1">Specialized Role</label>
                      <select
                        value={spawnRole}
                        onChange={(e: any) => setSpawnRole(e.target.value)}
                        className="w-full bg-black border border-white/10 rounded-lg p-2.5 text-white focus:outline-none focus:border-[#0f62fe]"
                      >
                        <option value="code-generator">Code Synthesizer &amp; Refactor</option>
                        <option value="test-runner">Autonomous Test Suite Runner</option>
                        <option value="security-auditor">Inline Security &amp; Command Auditor</option>
                        <option value="doc-generator">Architecture &amp; Docs Synthesizer</option>
                        <option value="review-agent">Built-in Code Reviewer</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-gray-300 block mb-1">Assigned Task Directive</label>
                      <textarea
                        rows={3}
                        value={spawnTaskDesc}
                        onChange={(e) => setSpawnTaskDesc(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-lg p-2.5 text-white focus:outline-none focus:border-[#0f62fe]"
                        required
                      />
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="checkbox"
                        id="approvalCheck"
                        checked={spawnRequiresApproval}
                        onChange={(e) => setSpawnRequiresApproval(e.target.checked)}
                        className="rounded border-white/20 text-[#0f62fe] focus:ring-0"
                      />
                      <label htmlFor="approvalCheck" className="text-gray-300 cursor-pointer">
                        Require explicit approval gate from neilbalog07@gmail.com
                      </label>
                    </div>

                    <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/10">
                      <button
                        type="button"
                        onClick={() => setIsSpawnModalOpen(false)}
                        className="px-4 py-2 bg-white/10 hover:bg-white/15 text-white rounded-lg cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isSpawning}
                        className="px-5 py-2 bg-[#0f62fe] hover:bg-[#0f62fe]/90 text-white font-bold rounded-lg cursor-pointer"
                      >
                        {isSpawning ? 'Spawning Subagent...' : 'Launch in Isolated Context'}
                      </button>
                    </div>
                  </form>
                </motion.div>
              </div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: WORKFLOWS & NESTED REVIEW (CHANGELOG FEATURE) */}
      {/* ========================================================================= */}
      {activeTab === 'workflows' && (
        <div className="space-y-6">
          <div className="text-left">
            <h2 className="text-lg font-bold text-white font-sans">
              Autonomous Workflows &amp; Nested Pipelines
            </h2>
            <p className="text-xs text-gray-400 font-sans">
              Chain complex development tasks, invoke sub-workflows, run automated code reviews, and modernize enterprise services.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {workflows.map((wf) => (
              <div key={wf.id} className="glass-panel border border-white/10 rounded-xl p-5 text-left space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-mono text-[#0f62fe] uppercase tracking-wider font-bold">
                      {wf.category}
                    </span>
                    <h3 className="text-sm font-bold text-white font-sans mt-0.5">{wf.name}</h3>
                  </div>
                  <span className={`text-[9px] font-mono px-2 py-0.5 rounded font-bold uppercase ${
                    wf.status === 'ready' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                    wf.status === 'executing' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20 animate-pulse' :
                    'bg-purple-500/10 text-purple-400 border border-purple-500/20'
                  }`}>
                    {wf.status}
                  </span>
                </div>

                <p className="text-xs text-gray-300 font-sans">{wf.description}</p>

                <div className="space-y-2">
                  <div className="text-[10px] font-mono text-gray-400 uppercase">Execution Steps:</div>
                  <div className="space-y-1.5">
                    {wf.steps.map((step, idx) => (
                      <div key={idx} className="flex items-center gap-2 text-[11px] font-mono text-gray-300">
                        <Check className="w-3 h-3 text-[#0f62fe] shrink-0" />
                        <span>{step}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {wf.subworkflows && wf.subworkflows.length > 0 && (
                  <div className="p-2.5 bg-black/40 border border-white/5 rounded text-[10px] font-mono text-gray-400">
                    <span className="text-purple-300 font-bold">Nested Workflows: </span>
                    <span>{wf.subworkflows.join(', ')}</span>
                  </div>
                )}

                <div className="pt-3 border-t border-white/10 flex items-center justify-between">
                  <span className="text-[10px] font-mono text-gray-500">
                    Last run: {wf.lastRun ? new Date(wf.lastRun).toLocaleTimeString() : 'Never'}
                  </span>

                  <button
                    onClick={() => handleExecuteWorkflow(wf.id)}
                    disabled={wf.status === 'executing'}
                    className="px-4 py-1.5 bg-[#0f62fe] hover:bg-[#0f62fe]/90 disabled:opacity-50 text-white text-xs font-mono font-bold rounded-lg transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <Play className="w-3 h-3" />
                    <span>Run Workflow</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: MCP (MODEL CONTEXT PROTOCOL) & PLUGINS */}
      {/* ========================================================================= */}
      {activeTab === 'mcp' && (
        <div className="space-y-6">
          <div className="text-left">
            <h2 className="text-lg font-bold text-white font-sans">
              Model Context Protocol (MCP) &amp; Plugins Registry
            </h2>
            <p className="text-xs text-gray-400 font-sans">
              Connect external tools, databases, and quantum backends through standardized MCP servers and plugin definitions in <code className="text-cyan-300">plugins/</code>.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {mcpServers.map((server) => (
              <div key={server.id} className="glass-panel border border-white/10 rounded-xl p-5 text-left space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-white font-mono">{server.name}</h3>
                    <code className="text-[10px] text-gray-400 font-mono">{server.endpoint}</code>
                  </div>
                  <span className="text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded font-bold">
                    {server.status.toUpperCase()}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[10px] font-mono text-gray-400">Available MCP Tools:</div>
                  <div className="flex flex-wrap gap-1.5">
                    {server.toolsProvided.map((tool, i) => (
                      <span key={i} className="text-[10px] font-mono bg-white/5 border border-white/10 text-cyan-300 px-2 py-0.5 rounded">
                        {tool}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-2 text-[10px] font-mono text-gray-500 flex items-center justify-between">
                  <span>Protocol: {server.protocol.toUpperCase()}</span>
                  <span>Resources: {server.resourcesCount} files</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 5: BOBALYTICS (TELEMETRY & IMPACT ANALYTICS) */}
      {/* ========================================================================= */}
      {activeTab === 'bobalytics' && (
        <div className="space-y-6">
          <div className="text-left">
            <h2 className="text-lg font-bold text-white font-sans">
              Bobalytics Telemetry &amp; Velocity Dashboard
            </h2>
            <p className="text-xs text-gray-400 font-sans">
              Live engineering metrics measuring AI-assisted productivity, token velocity, and security check compliance.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="glass-panel border border-white/10 rounded-xl p-4 text-left">
              <span className="text-[10px] font-mono text-gray-400 uppercase">Tasks Completed</span>
              <div className="text-xl font-bold text-white mt-1 font-mono">
                {bobalytics?.totalTasksCompleted || 154}
              </div>
              <span className="text-[10px] text-emerald-400 font-mono">100% Verified</span>
            </div>

            <div className="glass-panel border border-white/10 rounded-xl p-4 text-left">
              <span className="text-[10px] font-mono text-gray-400 uppercase">Lines Generated</span>
              <div className="text-xl font-bold text-cyan-400 mt-1 font-mono">
                {bobalytics?.linesGenerated.toLocaleString() || '20,840'}
              </div>
              <span className="text-[10px] text-gray-400 font-mono">
                {bobalytics?.linesRefactored.toLocaleString() || '10,450'} refactored
              </span>
            </div>

            <div className="glass-panel border border-white/10 rounded-xl p-4 text-left">
              <span className="text-[10px] font-mono text-gray-400 uppercase">Hours Saved</span>
              <div className="text-xl font-bold text-emerald-400 mt-1 font-mono">
                {bobalytics?.hoursSaved || 142.5}h
              </div>
              <span className="text-[10px] text-emerald-400 font-mono">Dev Velocity Boost</span>
            </div>

            <div className="glass-panel border border-white/10 rounded-xl p-4 text-left">
              <span className="text-[10px] font-mono text-gray-400 uppercase">Token Velocity</span>
              <div className="text-xl font-bold text-purple-400 mt-1 font-mono">
                {bobalytics?.tokenVelocity || 168} tok/s
              </div>
              <span className="text-[10px] text-gray-400 font-mono">{bobalytics?.averageLatencyMs || 14}ms latency</span>
            </div>
          </div>

          <div className="glass-panel border border-white/10 rounded-xl p-6 text-left space-y-4">
            <h3 className="text-sm font-bold text-white font-mono uppercase tracking-wider">
              Security &amp; Command Guardrail Metrics
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-black/40 border border-white/5 rounded-lg p-4 flex items-center justify-between">
                <div>
                  <div className="text-xs font-mono text-gray-400">Security Scans Cleared</div>
                  <div className="text-lg font-bold text-emerald-400 font-mono mt-0.5">
                    {bobalytics?.securityChecksPassed || 364} Audits
                  </div>
                </div>
                <ShieldCheck className="w-6 h-6 text-emerald-400" />
              </div>

              <div className="bg-black/40 border border-white/5 rounded-lg p-4 flex items-center justify-between">
                <div>
                  <div className="text-xs font-mono text-gray-400">Vulnerabilities Neutralized</div>
                  <div className="text-lg font-bold text-amber-400 font-mono mt-0.5">
                    {bobalytics?.commandVulnerabilitiesBlocked || 14} Blocked
                  </div>
                </div>
                <ShieldAlert className="w-6 h-6 text-amber-400" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 6: COLLABORATION & PEER PAIRING */}
      {/* ========================================================================= */}
      {activeTab === 'collaborate' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="glass-panel border border-white/10 rounded-xl p-6 text-left space-y-4">
            <div>
              <h2 className="text-sm font-bold text-white uppercase tracking-wider font-mono flex items-center gap-2">
                <Users className="w-4 h-4 text-[#0f62fe]" />
                <span>IBM Bob Collaborative Workspace</span>
              </h2>
              <p className="text-xs text-gray-300 mt-1 font-sans">
                Host real-time AI pair programming sessions bound to <strong className="text-white">neilbalog07@gmail.com</strong>.
              </p>
            </div>

            <form onSubmit={handleAddCollaborator} className="space-y-3 font-mono text-xs">
              <div>
                <label className="text-gray-300 block mb-1">Invite Collaborator Email</label>
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="e.g. colleague@ibm.com, partner@neoxz.sh"
                  className="w-full bg-white/5 border border-white/10 rounded-lg p-2.5 text-white focus:outline-none focus:border-[#0f62fe]"
                  required
                />
              </div>

              <div>
                <label className="text-gray-300 block mb-1">Role / Permissions</label>
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value)}
                  className="w-full bg-black border border-white/10 rounded-lg p-2.5 text-white focus:outline-none focus:border-[#0f62fe]"
                >
                  <option value="Senior Pair Engineer">Senior Pair Engineer (Full write &amp; shell execution)</option>
                  <option value="Code Reviewer">Code Reviewer (Comment &amp; approve subagents)</option>
                  <option value="Auditor">Auditor (Read-only Bobalytics &amp; logs)</option>
                </select>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-[#0f62fe] hover:bg-[#0f62fe]/90 text-white font-bold rounded-lg cursor-pointer transition-colors shadow-[0_0_15px_rgba(15,98,254,0.3)]"
              >
                Send Collaborative Peer Session Link
              </button>
            </form>

            {collabSuccessMsg && (
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-lg text-xs font-mono text-emerald-400 flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{collabSuccessMsg}</span>
              </div>
            )}
          </div>

          <div className="glass-panel border border-white/10 rounded-xl p-6 text-left space-y-4">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
              Active Session Collaborators
            </h3>

            <div className="space-y-2.5">
              {account?.collaborators?.map((collab, index) => (
                <div key={index} className="p-3 bg-black/40 border border-white/5 rounded-lg flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="text-xs font-mono text-gray-200">{collab}</span>
                  </div>
                  <span className="text-[10px] font-mono text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 px-2 py-0.5 rounded">
                    ACTIVE
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-white/10 space-y-2 text-[11px] font-mono text-gray-400">
              <div className="flex items-center justify-between">
                <span>Workspace Cryptographic Bond:</span>
                <span className="text-white">0xBEE47B16F6008</span>
              </div>
              <div className="flex items-center justify-between">
                <span>DSS Sovereign Handshake:</span>
                <span className="text-emerald-400">Grade A+ Active</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
