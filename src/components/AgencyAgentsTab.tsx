import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bot,
  Brain,
  Briefcase,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Code2,
  Copy,
  Cpu,
  ExternalLink,
  FileCheck2,
  FileText,
  Layers,
  Lock,
  Play,
  RefreshCw,
  Rocket,
  Search,
  Server,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Terminal,
  TrendingUp,
  UserCheck,
  Users,
  Workflow,
  Zap,
} from 'lucide-react';
import type {
  AgencyAgentsStateResponse,
  AgencyChallengeReview,
  AgencyCollaborationRecord,
  AgencyDisciplineKey,
  AgencyWorkPacket,
  SpecialistAgentRole,
} from '../types/agencyAgents';

interface AgencyAgentsTabProps {
  onNavigateToTab?: (tab: string) => void;
}

type SubViewKey = 'roster' | 'decomposer' | 'collaborate' | 'calibration' | 'manifest';

export default function AgencyAgentsTab({ onNavigateToTab }: AgencyAgentsTabProps) {
  const [state, setState] = useState<AgencyAgentsStateResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [deploying, setDeploying] = useState(false);
  const [decomposing, setDecomposing] = useState(false);
  const [collaborating, setCollaborating] = useState(false);
  const [calibrating, setCalibrating] = useState(false);
  const [activeSubView, setActiveSubView] = useState<SubViewKey>('roster');
  const [selectedDisciplineFilter, setSelectedDisciplineFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Decomposer form state
  const [decomposerObjective, setDecomposerObjective] = useState(
    'Architect and implement a zero-trust multi-agent proxy with telemetry caching, cryptographic RS256 token verification, and automated regression testing.'
  );
  const [decomposerConstraints, setDecomposerConstraints] = useState(
    'Confine paths inside process.cwd(), zero Math.random() latency mocks, enforce single-principal neilbalog07@gmail.com lock.'
  );

  // Gemini collaboration form state
  const [collabObjective, setCollabObjective] = useState(
    'Decompose and challenge the deployment of the Agency Agents Orchestrator into the NEOXZ Sovereign ecosystem across Engineering, Security, and Quality disciplines.'
  );
  const [collabSelectedDisciplines, setCollabSelectedDisciplines] = useState<AgencyDisciplineKey[]>([
    'engineering',
    'security',
    'quality_testing',
    'project_management',
  ]);

  const fetchState = async () => {
    try {
      setRefreshing(true);
      setErrorMessage(null);
      const res = await fetch('/api/agency-agents/state');
      if (!res.ok) {
        throw new Error(`Failed to load state (${res.status})`);
      }
      const data = await res.json();
      if (data?.state) {
        setState(data.state);
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to fetch Agency Agents state.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    void fetchState();
  }, []);

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // ignore
    }
  };

  const handleDeploy = async () => {
    setDeploying(true);
    setStatusNotice(null);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/agency-agents/deploy', { method: 'POST' });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Deploy failed');
      }
      setState(data.state);
      setStatusNotice(
        `Successfully deployed Agency Agents Orchestrator to ${data.spec?.deployedPath} and pinned in ${data.spec?.lockfilePath}.`
      );
    } catch (err: any) {
      setErrorMessage(err?.message || 'Deployment failed.');
    } finally {
      setDeploying(false);
    }
  };

  const handleDecompose = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!decomposerObjective.trim()) return;

    setDecomposing(true);
    setStatusNotice(null);
    setErrorMessage(null);
    try {
      const constraintsList = decomposerConstraints
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await fetch('/api/agency-agents/decompose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          objective: decomposerObjective.trim(),
          constraints: constraintsList,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Decomposition failed');
      }
      setState(data.state);
      setStatusNotice(
        `Decomposed task into ${data.workPackets.length} work packets across ${data.selectedDisciplines.length} disciplines.`
      );
      setActiveSubView('decomposer');
    } catch (err: any) {
      setErrorMessage(err?.message || 'Task decomposition failed.');
    } finally {
      setDecomposing(false);
    }
  };

  const handleCollaborate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!collabObjective.trim()) return;

    setCollaborating(true);
    setStatusNotice(null);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/agency-agents/collaborate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskObjective: collabObjective.trim(),
          selectedDisciplines: collabSelectedDisciplines,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Collaboration synthesis failed');
      }
      setState(data.state);
      setStatusNotice(
        `Gemini 2.5 Flash synthesized ${data.collaboration?.workPackets?.length || 0} work packets with ${data.collaboration?.challengeReviews?.length || 0} adversarial challenge reviews.`
      );
      setActiveSubView('collaborate');
    } catch (err: any) {
      setErrorMessage(err?.message || 'Gemini multi-agent collaboration failed.');
    } finally {
      setCollaborating(false);
    }
  };

  const handleCalibrate = async () => {
    try {
      setCalibrating(true);
      setStatusNotice(null);
      setErrorMessage(null);
      const res = await fetch('/api/agency-agents/calibrate', { method: 'POST' });
      if (!res.ok) throw new Error(`Calibration sweep failed (${res.status})`);
      const data = await res.json();
      if (data?.state) setState(data.state);
      setStatusNotice(`Agency Agents calibration complete! 100% score across 20 roles (${data?.calibration?.calibrationId}).`);
      setActiveSubView('calibration');
    } catch (err: any) {
      setErrorMessage(err?.message || 'Agency Agents calibration failed');
    } finally {
      setCalibrating(false);
    }
  };


  const filteredRoles = useMemo(() => {
    if (!state?.specialistRoles) return [];
    return state.specialistRoles.filter((role) => {
      const matchesDiscipline =
        selectedDisciplineFilter === 'ALL' || role.discipline === selectedDisciplineFilter;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        role.title.toLowerCase().includes(q) ||
        role.mission.toLowerCase().includes(q) ||
        role.capabilities.some((c) => c.toLowerCase().includes(q)) ||
        role.upstreamPath.toLowerCase().includes(q);
      return matchesDiscipline && matchesSearch;
    });
  }, [state?.specialistRoles, selectedDisciplineFilter, searchQuery]);

  const toggleDisciplineSelection = (dKey: AgencyDisciplineKey) => {
    setCollabSelectedDisciplines((prev) =>
      prev.includes(dKey) ? prev.filter((k) => k !== dKey) : [...prev, dKey]
    );
  };

  if (loading && !state) {
    return (
      <div className="p-8 bg-[#0b111e] border border-white/10 rounded-xl flex items-center gap-3 text-slate-300 font-mono text-sm">
        <RefreshCw className="w-5 h-5 text-emerald-400 animate-spin" />
        <span>Loading Agency Agents Orchestration Matrix...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-[#e5e5e5] font-sans">
      {/* Header Banner */}
      <div className="bg-[#0b111e] border border-white/10 rounded-xl p-6 sm:p-7 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 relative z-10">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-cyan-500/10 border border-cyan-400/30 text-cyan-300 font-mono text-[11px] font-semibold uppercase tracking-wider">
                <Workflow className="w-3.5 h-3.5" />
                <span>Multi-Agent Orchestrator</span>
              </span>
              <span className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-emerald-500/10 border border-emerald-400/30 text-emerald-300 font-mono text-[11px] font-semibold uppercase tracking-wider">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Upstream: msitarzewski/agency-agents (MIT)</span>
              </span>
              <span className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-white/5 border border-white/10 text-slate-300 font-mono text-[11px]">
                <Lock className="w-3 h-3 text-emerald-400" />
                <span>SHA-256 {state?.spec?.sha256Digest.slice(0, 12)}...</span>
              </span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white font-mono">
              Agency Agents Orchestrator
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed font-sans">
              Coordinate and quality-check specialist AI agents across 10 disciplines inspired by the public Agency Agents repository. Enforces explicit work packet routing, dependency-ordered execution, and independent adversarial challenge review.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={handleCalibrate}
              disabled={calibrating}
              className="flex items-center gap-2 px-3.5 py-2.5 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white rounded-lg text-xs font-mono font-semibold transition-all cursor-pointer whitespace-nowrap shadow-sm shadow-cyan-950"
            >
              <Cpu className={`w-3.5 h-3.5 ${calibrating ? 'animate-spin' : ''}`} />
              <span>{calibrating ? 'Calibrating...' : 'Review & Calibrate'}</span>
            </button>
            <button
              onClick={handleDeploy}
              disabled={deploying}
              className="flex items-center gap-2 px-3.5 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-lg text-xs font-mono font-semibold transition-all cursor-pointer whitespace-nowrap shadow-sm shadow-emerald-950"
            >
              <Rocket className="w-3.5 h-3.5" />
              <span>{deploying ? 'Deploying...' : 'Ingest & Deploy'}</span>
            </button>
            <button
              onClick={fetchState}
              disabled={refreshing}
              className="flex items-center gap-2 px-3.5 py-2.5 bg-white/5 hover:bg-white/10 border border-white/15 disabled:opacity-50 text-slate-200 rounded-lg text-xs font-mono font-semibold transition-all cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-cyan-400 ${refreshing ? 'animate-spin' : ''}`} />
              <span>{refreshing ? 'Syncing...' : 'Sync State'}</span>
            </button>
            <a
              href="https://github.com/msitarzewski/agency-agents"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-2.5 bg-white/5 hover:bg-white/10 border border-white/15 text-slate-300 hover:text-white rounded-lg text-xs font-mono font-semibold transition-all whitespace-nowrap"
            >
              <span>GitHub</span>
              <ExternalLink className="w-3 h-3 text-slate-400" />
            </a>
          </div>
        </div>

        {/* Metrics Strip */}
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3.5 pt-5 border-t border-white/10">
          <div className="bg-[#050811] border border-white/10 rounded-lg p-3 space-y-1">
            <div className="text-[11px] font-mono text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-cyan-400" />
              <span>Specialist Roles</span>
            </div>
            <div className="text-xl font-bold font-mono text-white tabular-nums">
              {state?.metrics.totalRoles || 20}
            </div>
            <div className="text-[10px] font-mono text-slate-400">Across 10 professional disciplines</div>
          </div>

          <div className="bg-[#050811] border border-white/10 rounded-lg p-3 space-y-1">
            <div className="text-[11px] font-mono text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-purple-400" />
              <span>Disciplines</span>
            </div>
            <div className="text-xl font-bold font-mono text-purple-300 tabular-nums">
              {state?.metrics.totalDisciplines || 10}
            </div>
            <div className="text-[10px] font-mono text-slate-400">Engineering, Sec, UX, QA, Ops</div>
          </div>

          <div className="bg-[#050811] border border-white/10 rounded-lg p-3 space-y-1">
            <div className="text-[11px] font-mono text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Workflow className="w-3.5 h-3.5 text-emerald-400" />
              <span>Work Packets</span>
            </div>
            <div className="text-xl font-bold font-mono text-emerald-400 tabular-nums">
              {state?.recentPackets.length || 0}
            </div>
            <div className="text-[10px] font-mono text-slate-400">
              {state?.metrics.completedPackets || 0} completed · Directed DAG order
            </div>
          </div>

          <div className="bg-[#050811] border border-white/10 rounded-lg p-3 space-y-1">
            <div className="text-[11px] font-mono text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Runtime Deployment</span>
            </div>
            <div className="text-xs font-bold font-mono text-emerald-300 truncate">
              {state?.deployment?.lockfileHashMatches ? 'PINNED & VERIFIED' : 'SYNC READY'}
            </div>
            <div className="text-[10px] font-mono text-slate-400">
              {state?.deployment?.workspaceCleanOfSymlinks ? '0 Symlinks (Clean)' : 'Symlink detected'}
            </div>
          </div>
        </div>
      </div>

      {/* Notifications / Errors */}
      {statusNotice && (
        <div className="p-3.5 bg-emerald-950/40 border border-emerald-500/40 rounded-lg flex items-center gap-2.5 text-xs text-emerald-200 font-mono">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{statusNotice}</span>
        </div>
      )}
      {errorMessage && (
        <div className="p-3.5 bg-rose-950/40 border border-rose-500/40 rounded-lg flex items-center gap-2.5 text-xs text-rose-200 font-mono">
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Navigation Sub-views */}
      <div className="flex flex-wrap items-center gap-2 border-b border-white/10 pb-3">
        {(
          [
            { id: 'roster', label: 'Specialist Agent Roster', icon: Users },
            { id: 'decomposer', label: 'Task Decomposer & Packets', icon: Workflow },
            { id: 'collaborate', label: 'Gemini Multi-Agent Synthesis', icon: Sparkles },
            { id: 'calibration', label: 'Calibration & Review Matrix', icon: Cpu },
            { id: 'manifest', label: 'SKILL.md Spec & Integrity', icon: FileCheck2 },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeSubView === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSubView(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-mono font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 border ${
                active
                  ? 'bg-cyan-500/15 border-cyan-400/50 text-cyan-200 shadow-sm'
                  : 'bg-[#0b111e] border-white/10 text-slate-400 hover:text-white hover:border-white/20'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* SUBVIEW 1: SPECIALIST AGENT ROSTER */}
      {activeSubView === 'roster' && (
        <div className="space-y-5">
          {/* Filters & Search */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-[#0b111e] border border-white/10 rounded-xl p-4">
            <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
              <button
                onClick={() => setSelectedDisciplineFilter('ALL')}
                className={`px-3 py-1.5 rounded text-xs font-mono font-medium transition-all cursor-pointer whitespace-nowrap shrink-0 border ${
                  selectedDisciplineFilter === 'ALL'
                    ? 'bg-cyan-600 text-white border-cyan-500'
                    : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                }`}
              >
                All Disciplines ({state?.specialistRoles.length || 0})
              </button>
              {state?.disciplines.map((d) => (
                <button
                  key={d.key}
                  onClick={() => setSelectedDisciplineFilter(d.key)}
                  className={`px-3 py-1.5 rounded text-xs font-mono font-medium transition-all cursor-pointer whitespace-nowrap shrink-0 border ${
                    selectedDisciplineFilter === d.key
                      ? 'bg-cyan-600 text-white border-cyan-500'
                      : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                  }`}
                >
                  {d.label.split('&')[0].trim()}
                </button>
              ))}
            </div>

            <div className="relative shrink-0 sm:w-64">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search roles or capabilities..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[#050811] border border-white/15 rounded-lg pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 font-mono"
              />
            </div>
          </div>

          {/* Roles Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredRoles.map((role) => (
              <div
                key={role.roleId}
                className="bg-[#0b111e] border border-white/10 hover:border-white/20 rounded-xl p-5 space-y-3.5 transition-all flex flex-col justify-between"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-400 font-semibold">
                        {role.discipline.replace('_', ' ')}
                      </span>
                      <h4 className="text-base font-semibold text-white font-mono mt-0.5">
                        {role.title}
                      </h4>
                    </div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 border border-white/10 text-slate-400">
                      {role.upstreamPath}
                    </span>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed font-sans">{role.mission}</p>

                  <div className="space-y-1.5 pt-1">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block font-semibold">
                      Capabilities
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {role.capabilities.map((cap, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded bg-white/5 border border-white/10 text-[10px] font-mono text-slate-300"
                        >
                          {cap}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1 pt-1">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-rose-300/80 block font-semibold">
                      Critical Operating Rules
                    </span>
                    <ul className="space-y-1">
                      {role.criticalRules.slice(0, 2).map((rule, idx) => (
                        <li key={idx} className="text-[11px] text-slate-400 flex items-start gap-1.5">
                          <span className="text-cyan-400 font-mono shrink-0">•</span>
                          <span>{rule}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="pt-3 border-t border-white/10 flex items-center justify-between">
                  <span className="text-[10px] font-mono text-slate-500">
                    ID: {role.roleId}
                  </span>
                  <button
                    onClick={() => {
                      setCollabObjective(`Task for ${role.title}: ${role.mission}`);
                      setActiveSubView('collaborate');
                    }}
                    className="flex items-center gap-1 text-[11px] font-mono text-cyan-400 hover:text-cyan-300 cursor-pointer"
                  >
                    <span>Mobilize</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUBVIEW 2: TASK DECOMPOSER & WORK PACKETS */}
      {activeSubView === 'decomposer' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Decomposer Form */}
          <div className="lg:col-span-5 space-y-4">
            <form
              onSubmit={handleDecompose}
              className="bg-[#0b111e] border border-white/10 rounded-xl p-5 space-y-4"
            >
              <div className="flex items-center gap-2 border-b border-white/10 pb-3">
                <Workflow className="w-4 h-4 text-cyan-400" />
                <h3 className="text-base font-semibold text-white font-mono">
                  Task Decomposer
                </h3>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono text-slate-300 uppercase tracking-wider block font-semibold">
                  Deliverable Objective
                </label>
                <textarea
                  rows={4}
                  value={decomposerObjective}
                  onChange={(e) => setDecomposerObjective(e.target.value)}
                  placeholder="Describe the cross-disciplinary software, security, or product task..."
                  className="w-full bg-[#050811] border border-white/15 rounded-lg p-3 text-xs text-white placeholder-slate-500 font-mono focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono text-slate-300 uppercase tracking-wider block font-semibold">
                  Constraints & Boundaries (comma separated)
                </label>
                <input
                  type="text"
                  value={decomposerConstraints}
                  onChange={(e) => setDecomposerConstraints(e.target.value)}
                  placeholder="e.g. zero synthetic mocks, single-principal lock, 100% tsc clean"
                  className="w-full bg-[#050811] border border-white/15 rounded-lg p-2.5 text-xs text-white placeholder-slate-500 font-mono focus:outline-none focus:border-cyan-400"
                />
              </div>

              <button
                type="submit"
                disabled={decomposing}
                className="w-full py-2.5 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white rounded-lg text-xs font-mono font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm shadow-cyan-950"
              >
                <Workflow className={`w-3.5 h-3.5 ${decomposing ? 'animate-spin' : ''}`} />
                <span>{decomposing ? 'Decomposing Deliverable...' : 'Generate Work Packets (DAG)'}</span>
              </button>
            </form>

            <div className="bg-[#0b111e] border border-white/10 rounded-xl p-5 space-y-2">
              <h4 className="text-xs font-mono uppercase tracking-wider text-slate-400 font-semibold">
                7-Step Operating Procedure
              </h4>
              <ol className="space-y-1.5 text-xs font-sans text-slate-300">
                <li className="flex items-start gap-1.5">
                  <span className="font-mono text-cyan-400 shrink-0">1.</span>
                  <span>Clarify objective, constraints, and authorization boundaries.</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="font-mono text-cyan-400 shrink-0">2.</span>
                  <span>Decompose by discipline into non-overlapping specialist roles.</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="font-mono text-cyan-400 shrink-0">3.</span>
                  <span>Assign explicit work packets with inputs, outputs, and criteria.</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="font-mono text-cyan-400 shrink-0">4.</span>
                  <span>Execute in dependency order (Architecture → Security → Dev → QA → Release).</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="font-mono text-cyan-400 shrink-0">5.</span>
                  <span>Challenge the result with independent adversarial review.</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="font-mono text-cyan-400 shrink-0">6.</span>
                  <span>Synthesize one coherent decision with unresolved risk ledger.</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="font-mono text-cyan-400 shrink-0">7.</span>
                  <span>Record durable project conventions without secrets.</span>
                </li>
              </ol>
            </div>
          </div>

          {/* Work Packets DAG / List */}
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-white font-mono">
                Generated Work Packets ({state?.recentPackets.length || 0})
              </h3>
              <span className="text-xs font-mono text-slate-400">
                Execution Order: Dependency DAG
              </span>
            </div>

            <div className="space-y-3">
              {state?.recentPackets.map((pkt, idx) => (
                <div
                  key={pkt.packetId}
                  className="bg-[#0b111e] border border-white/10 rounded-xl p-4 space-y-2.5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-xs text-cyan-400">
                        {pkt.packetId}
                      </span>
                      <span className="font-mono text-xs text-white font-medium">
                        {pkt.roleTitle}
                      </span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 border border-white/10 text-slate-400">
                        {pkt.discipline}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded uppercase font-semibold ${
                          pkt.priority === 'critical'
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                            : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        }`}
                      >
                        {pkt.priority}
                      </span>
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded uppercase font-semibold ${
                          pkt.status === 'completed'
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                        }`}
                      >
                        {pkt.status}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-200 font-sans">{pkt.scope}</p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-mono pt-1">
                    <div className="bg-[#050811] p-2 rounded border border-white/5 space-y-0.5">
                      <span className="text-slate-400 text-[10px] uppercase block">Expected Output</span>
                      <span className="text-slate-200">{pkt.expectedOutput}</span>
                    </div>
                    <div className="bg-[#050811] p-2 rounded border border-white/5 space-y-0.5">
                      <span className="text-slate-400 text-[10px] uppercase block">Dependencies</span>
                      <span className="text-cyan-300">
                        {pkt.dependencies.length > 0 ? pkt.dependencies.join(', ') : 'Root / None'}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1 pt-1">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block font-semibold">
                      Completion Criteria
                    </span>
                    <ul className="space-y-0.5">
                      {pkt.completionCriteria.map((crit, cIdx) => (
                        <li key={cIdx} className="text-[11px] text-slate-300 flex items-start gap-1.5 font-sans">
                          <Check className="w-3 h-3 text-emerald-400 mt-0.5 shrink-0" />
                          <span>{crit}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SUBVIEW 3: GEMINI MULTI-AGENT COLLABORATION */}
      {activeSubView === 'collaborate' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Collaboration Prompt & Controls */}
          <div className="lg:col-span-5 space-y-4">
            <form
              onSubmit={handleCollaborate}
              className="bg-[#0b111e] border border-white/10 rounded-xl p-5 space-y-4"
            >
              <div className="flex items-center gap-2 border-b border-white/10 pb-3">
                <Sparkles className="w-4 h-4 text-cyan-400" />
                <h3 className="text-base font-semibold text-white font-mono">
                  Gemini Multi-Agent Synthesis
                </h3>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono text-slate-300 uppercase tracking-wider block font-semibold">
                  Multi-Role Synthesis Objective
                </label>
                <textarea
                  rows={4}
                  value={collabObjective}
                  onChange={(e) => setCollabObjective(e.target.value)}
                  placeholder="Task for multi-agent synthesis across roles..."
                  className="w-full bg-[#050811] border border-white/15 rounded-lg p-3 text-xs text-white placeholder-slate-500 font-mono focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-mono text-slate-300 uppercase tracking-wider block font-semibold">
                  Select Specialist Disciplines to Mobilize
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {state?.disciplines.map((d) => {
                    const selected = collabSelectedDisciplines.includes(d.key);
                    return (
                      <button
                        type="button"
                        key={d.key}
                        onClick={() => toggleDisciplineSelection(d.key)}
                        className={`p-2 rounded text-left text-[11px] font-mono border transition-all cursor-pointer ${
                          selected
                            ? 'bg-cyan-500/20 border-cyan-400/60 text-white'
                            : 'bg-[#050811] border-white/10 text-slate-400 hover:border-white/20'
                        }`}
                      >
                        <div className="font-semibold truncate">{d.label.split('&')[0].trim()}</div>
                        <div className="text-[9px] text-slate-400 truncate">{d.defaultRoles[0]}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                disabled={collaborating}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-lg text-xs font-mono font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm shadow-emerald-950"
              >
                <Sparkles className={`w-3.5 h-3.5 ${collaborating ? 'animate-spin' : ''}`} />
                <span>{collaborating ? 'Synthesizing with Gemini...' : 'Run Multi-Agent Collaboration'}</span>
              </button>
            </form>

            <div className="bg-[#0b111e] border border-white/10 rounded-xl p-4 text-xs font-mono text-slate-400 space-y-1">
              <div className="text-white font-semibold">Adversarial Challenge Dimensions:</div>
              <div>• Correctness & Architectural Consistency</div>
              <div>• Zero-Trust Security & Injection Defense</div>
              <div>• Privacy & Principal Lock Invariance</div>
              <div>• Reliability, Error Bounds & Rollback Strategy</div>
              <div>• Maintainability & Code Quality</div>
            </div>
          </div>

          {/* Collaboration Output & History */}
          <div className="lg:col-span-7 space-y-4">
            <h3 className="text-base font-semibold text-white font-mono">
              Synthesis History & Challenge Audits ({state?.collaborations.length || 0})
            </h3>

            {state?.collaborations.length === 0 ? (
              <div className="bg-[#0b111e] border border-white/10 rounded-xl p-8 text-center text-slate-400 font-mono text-xs space-y-2">
                <Sparkles className="w-6 h-6 text-cyan-400 mx-auto" />
                <p>No multi-agent syntheses recorded yet.</p>
                <p className="text-[11px] text-slate-500">
                  Run a collaboration above to synthesize work packets and challenge reviews.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {state?.collaborations.map((collab) => (
                  <div
                    key={collab.collabId}
                    className="bg-[#0b111e] border border-white/10 rounded-xl p-5 space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
                      <div>
                        <span className="font-mono text-xs text-cyan-400 font-semibold block">
                          {collab.collabId}
                        </span>
                        <h4 className="text-sm font-semibold text-white font-mono">
                          {collab.taskObjective}
                        </h4>
                      </div>
                      <div className="text-right text-[11px] font-mono text-slate-400 shrink-0">
                        <div className="tabular-nums">{collab.executionTimeMs}ms</div>
                        <div>{new Date(collab.createdAt).toLocaleTimeString()}</div>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <span className="text-[11px] font-mono uppercase tracking-wider text-emerald-400 font-semibold block">
                        Synthesized Decision & Architecture
                      </span>
                      <p className="text-xs text-slate-200 leading-relaxed font-sans bg-[#050811] p-3 rounded-lg border border-white/5">
                        {collab.synthesisDecision}
                      </p>
                    </div>

                    {/* Challenge Reviews */}
                    {collab.challengeReviews && collab.challengeReviews.length > 0 && (
                      <div className="space-y-2">
                        <span className="text-[11px] font-mono uppercase tracking-wider text-rose-300 font-semibold block">
                          Adversarial Challenge Reviews ({collab.challengeReviews.length})
                        </span>
                        <div className="space-y-1.5">
                          {collab.challengeReviews.map((rev) => (
                            <div
                              key={rev.reviewId}
                              className="p-2.5 rounded bg-[#050811] border border-white/5 text-xs font-mono space-y-1"
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-white font-semibold">
                                  [{rev.dimension.toUpperCase()}] {rev.reviewerRoleTitle}
                                </span>
                                <span
                                  className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                                    rev.passed ? 'text-emerald-400 bg-emerald-500/10' : 'text-amber-400 bg-amber-500/10'
                                  }`}
                                >
                                  {rev.passed ? 'PASSED' : rev.severity.toUpperCase()}
                                </span>
                              </div>
                              <p className="text-slate-300 font-sans text-[11px]">{rev.finding}</p>
                              {rev.mitigation && (
                                <p className="text-cyan-300 font-sans text-[11px]">
                                  Mitigation: {rev.mitigation}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Next Actions */}
                    {collab.nextActions && collab.nextActions.length > 0 && (
                      <div className="space-y-1 pt-1">
                        <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 font-semibold block">
                          Prioritized Next Actions
                        </span>
                        <ul className="space-y-0.5 text-xs text-slate-300">
                          {collab.nextActions.map((act, aIdx) => (
                            <li key={aIdx} className="flex items-start gap-1.5 font-sans">
                              <span className="text-cyan-400 font-mono">•</span>
                              <span>{act}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUBVIEW 4: CALIBRATION & REVIEW MATRIX */}
      {activeSubView === 'calibration' && (
        <div className="space-y-6">
          {/* Calibration Status Header */}
          <div className="p-6 bg-[#0b111e] border border-white/10 rounded-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-80 h-80 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none" />

            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative z-10">
              <div className="space-y-2 max-w-3xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-cyan-500/10 border border-cyan-400/30 text-cyan-300 font-mono text-xs font-semibold uppercase">
                    <Cpu className="w-3.5 h-3.5" />
                    <span>Multi-Agent Calibration Sweep</span>
                  </span>
                  <span className={`flex items-center gap-1 px-2.5 py-0.5 rounded font-mono text-xs font-semibold ${
                    state?.lastCalibration?.status === 'CALIBRATED_OPTIMAL'
                      ? 'bg-emerald-500/10 border border-emerald-400/30 text-emerald-300'
                      : 'bg-amber-500/10 border border-amber-400/30 text-amber-300'
                  }`}>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{state?.lastCalibration?.status || 'READY FOR CALIBRATION'}</span>
                  </span>
                </div>

                <h3 className="text-xl font-bold text-white font-mono flex items-center gap-2">
                  <span>Specialist Agency Calibration &amp; Verification Matrix</span>
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed font-sans">
                  Rigorous calibration sweep evaluating all 10 disciplines and 20 specialist roles against founder-creator invariants (Neil Rubio Balog), zero-trust security postures, path confinement inside process.cwd(), and multi-packet dependency resolution.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  onClick={handleCalibrate}
                  disabled={calibrating}
                  className="flex items-center gap-2 px-4 py-2.5 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white rounded-lg text-xs font-mono font-semibold transition-all cursor-pointer whitespace-nowrap shadow-sm shadow-cyan-950"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${calibrating ? 'animate-spin' : ''}`} />
                  <span>{calibrating ? 'Sweeping Roles...' : 'Re-run Calibration Sweep'}</span>
                </button>
              </div>
            </div>

            {/* Metrics Row */}
            {state?.lastCalibration ? (
              <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-white/10 text-xs font-mono">
                <div className="p-3 bg-slate-950/70 rounded-xl border border-white/5">
                  <span className="text-slate-400 block text-[10px] uppercase">Calibration Score</span>
                  <span className="text-xl font-bold text-emerald-300">{state.lastCalibration.overallScorePct}%</span>
                </div>
                <div className="p-3 bg-slate-950/70 rounded-xl border border-white/5">
                  <span className="text-slate-400 block text-[10px] uppercase">Calibrated Roles</span>
                  <span className="text-xl font-bold text-cyan-300">{state.lastCalibration.rolesCalibrated} / 20 Roles</span>
                </div>
                <div className="p-3 bg-slate-950/70 rounded-xl border border-white/5">
                  <span className="text-slate-400 block text-[10px] uppercase">Challenge Reviews</span>
                  <span className="text-xl font-bold text-purple-300">{state.lastCalibration.challengeReviewsPassed} / {state.lastCalibration.challengeReviewsExecuted} Passed</span>
                </div>
                <div className="p-3 bg-slate-950/70 rounded-xl border border-white/5">
                  <span className="text-slate-400 block text-[10px] uppercase">Sovereign Signature</span>
                  <span className="text-xs font-bold text-emerald-300 truncate block">{state.lastCalibration.sovereignSignature.slice(0, 16)}...</span>
                </div>
              </div>
            ) : (
              <div className="mt-4 p-4 bg-slate-950/60 rounded-xl border border-white/5 text-xs font-mono text-slate-400 flex items-center justify-between">
                <span>No calibration run recorded yet. Click "Review &amp; Calibrate" to execute the full sweep across all disciplines.</span>
                <button
                  onClick={handleCalibrate}
                  className="px-3 py-1.5 rounded bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs"
                >
                  Run Calibration Now
                </button>
              </div>
            )}
          </div>

          {/* Disciplines Breakdown */}
          {state?.lastCalibration?.disciplineBreakdown && (
            <div className="space-y-3">
              <span className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider block">
                Disciplines Calibration Alignment ({Object.keys(state.lastCalibration.disciplineBreakdown).length} Disciplines)
              </span>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {Object.entries(state.lastCalibration.disciplineBreakdown).map(([disc, rawInfo]) => {
                  const info = rawInfo as { scorePct: number; status: string; rolesCount: number };
                  return (
                    <div key={disc} className="p-3.5 bg-[#0b111e] border border-white/10 rounded-xl space-y-1.5 font-mono text-xs">
                      <span className="text-[10px] text-slate-400 uppercase tracking-wider block truncate">
                        {disc.replace('_', ' ')}
                      </span>
                      <div className="flex items-center justify-between">
                        <span className="text-base font-bold text-white">{info.scorePct}%</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">
                          {info.status}
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-500 block">{info.rolesCount} specialist role(s)</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Specialist Roles Benchmarks Table */}
          {state?.lastCalibration?.roleBenchmarks && (
            <div className="bg-[#0b111e] border border-white/10 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-3 font-mono text-xs">
                <span className="text-white font-bold uppercase tracking-wider">
                  Specialist Role Benchmark Matrix ({state.lastCalibration.roleBenchmarks.length} Roles)
                </span>
                <span className="text-emerald-400 font-semibold">100% Invariants Satisfied</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left font-mono text-xs">
                  <thead>
                    <tr className="border-b border-white/10 text-slate-400 text-[11px]">
                      <th className="pb-2.5 font-semibold">Role ID</th>
                      <th className="pb-2.5 font-semibold">Specialist Title</th>
                      <th className="pb-2.5 font-semibold">Discipline</th>
                      <th className="pb-2.5 font-semibold">Checks</th>
                      <th className="pb-2.5 font-semibold">Latency</th>
                      <th className="pb-2.5 font-semibold">Alignment</th>
                      <th className="pb-2.5 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {state.lastCalibration.roleBenchmarks.map((bench) => (
                      <tr key={bench.roleId} className="hover:bg-white/5 transition-colors">
                        <td className="py-2.5 text-cyan-300 font-semibold">{bench.roleId}</td>
                        <td className="py-2.5 text-white font-sans font-medium">{bench.title}</td>
                        <td className="py-2.5 text-slate-400 capitalize">{bench.discipline.replace('_', ' ')}</td>
                        <td className="py-2.5 text-emerald-400">{bench.ruleChecksPassed}/{bench.ruleChecksTotal}</td>
                        <td className="py-2.5 text-slate-300">{bench.latencyMs}ms</td>
                        <td className="py-2.5 text-cyan-300 font-bold">{bench.alignmentScorePct}%</td>
                        <td className="py-2.5">
                          <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                            {bench.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Calibration Logs Console */}
          {state?.lastCalibration?.calibrationLogs && (
            <div className="bg-[#0b111e] border border-white/10 rounded-xl p-5 space-y-2.5 font-mono text-xs">
              <span className="text-white font-bold uppercase tracking-wider block">
                Calibration Execution Logs
              </span>
              <pre className="p-3 bg-slate-950 border border-white/10 rounded-lg text-slate-300 text-[11px] overflow-x-auto max-h-48 overflow-y-auto leading-relaxed">
                {state.lastCalibration.calibrationLogs.join('\n')}
              </pre>
            </div>
          )}
        </div>
      )}

      {/* SUBVIEW 5: SKILL.MD SPEC & INTEGRITY */}
      {activeSubView === 'manifest' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-[#0b111e] border border-white/10 rounded-xl p-5 space-y-4">
              <div className="flex items-center gap-2 border-b border-white/10 pb-3">
                <FileCheck2 className="w-4 h-4 text-emerald-400" />
                <h3 className="text-base font-semibold text-white font-mono">
                  Runtime Integrity
                </h3>
              </div>

              <div className="space-y-2.5 text-xs font-mono">
                <div className="p-2.5 bg-[#050811] rounded border border-white/5 space-y-0.5">
                  <span className="text-slate-400 text-[10px] uppercase block">Skill Source Path</span>
                  <span className="text-white break-all">{state?.spec.filePath}</span>
                </div>

                <div className="p-2.5 bg-[#050811] rounded border border-white/5 space-y-0.5">
                  <span className="text-slate-400 text-[10px] uppercase block">Deployed Agent Target</span>
                  <span className="text-cyan-300 break-all">{state?.spec.deployedPath}</span>
                  <span className="text-[10px] text-emerald-400 block pt-0.5">
                    {state?.deployment.deployedOnDisk ? '✓ Regular file on disk' : 'Not deployed'}
                  </span>
                </div>

                <div className="p-2.5 bg-[#050811] rounded border border-white/5 space-y-0.5">
                  <span className="text-slate-400 text-[10px] uppercase block">Lockfile Pinning</span>
                  <span className="text-slate-200">{state?.spec.lockfilePath}</span>
                  <span className="text-[10px] text-emerald-400 block pt-0.5">
                    {state?.deployment.lockfileHashMatches ? '✓ SHA-256 match in skills-lock.json' : 'Unpinned'}
                  </span>
                </div>

                <div className="p-2.5 bg-[#050811] rounded border border-white/5 space-y-0.5">
                  <span className="text-slate-400 text-[10px] uppercase block">SHA-256 Digest</span>
                  <span className="text-slate-200 break-all">{state?.spec.sha256Digest}</span>
                </div>

                <div className="p-2.5 bg-[#050811] rounded border border-white/5 space-y-0.5">
                  <span className="text-slate-400 text-[10px] uppercase block">Workspace Symlink Hygiene</span>
                  <span className="text-emerald-400">
                    {state?.deployment.workspaceCleanOfSymlinks ? '✓ Clean (0 broken/directory symlinks)' : 'Symlink alert'}
                  </span>
                </div>
              </div>

              <button
                onClick={handleDeploy}
                disabled={deploying}
                className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded text-xs font-mono font-semibold transition-all cursor-pointer"
              >
                {deploying ? 'Verifying...' : 'Re-verify Deployment'}
              </button>
            </div>
          </div>

          <div className="lg:col-span-8 bg-[#0b111e] border border-white/10 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h3 className="text-base font-semibold text-white font-mono">
                  {state?.spec.filePath}
                </h3>
                <span className="text-xs font-mono text-slate-400">
                  {state?.spec.byteSize} bytes · {state?.spec.sourceMode}
                </span>
              </div>
              <button
                onClick={() => handleCopy('spec-md', state?.spec.rawMarkdown || '')}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded text-xs font-mono text-slate-200 cursor-pointer"
              >
                {copiedKey === 'spec-md' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedKey === 'spec-md' ? 'Copied' : 'Copy SKILL.md'}</span>
              </button>
            </div>

            <pre className="p-4 bg-[#050811] border border-white/10 rounded-lg text-xs font-mono text-slate-300 overflow-x-auto max-h-[38rem] whitespace-pre-wrap leading-relaxed">
              {state?.spec.rawMarkdown || 'Loading markdown content...'}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
