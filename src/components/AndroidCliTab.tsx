import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle,
  Copy,
  Database,
  Download,
  ExternalLink,
  Layers,
  Lock,
  Play,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  Sliders,
  Smartphone,
  Sparkles,
  Terminal,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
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
  AndroidCliAgentTarget,
  AndroidCliCollabFocus,
  AndroidCliCollaborationRecord,
  AndroidCliCommandGroup,
  AndroidCliPlatform,
  AndroidCliRunResult,
  AndroidCliStateResponse,
} from '../types/androidCli';

interface AndroidCliTabProps {
  onNavigateToTab?: (tab: string) => void;
}

type CliSubView = 'overview' | 'commands' | 'skills' | 'collaborate';

interface FirestoreAndroidCliSnapshotDoc {
  snapshotId: string;
  sourceUrl: string;
  resolvedDocsUrl: string;
  sourceMode: 'LIVE_LINK_REACHABLE' | 'CANONICAL_CACHE';
  targetPlatform: AndroidCliPlatform;
  targetAgent: AndroidCliAgentTarget;
  minSdk: number;
  verifyInstallerChecksum: boolean;
  allowMutatingSdkWrites: boolean;
  enabledSkillsCount: number;
  commandsCount: number;
  docDigest: string;
  sovereignChecksum: string;
  enforcedBy: string;
  capturedAt: string;
}

const COMMAND_GROUPS: Array<{ id: 'all' | AndroidCliCommandGroup; label: string }> = [
  { id: 'all', label: 'All Commands' },
  { id: 'install', label: 'Install' },
  { id: 'skills', label: 'Agent Skills' },
  { id: 'sdk', label: 'SDK' },
  { id: 'emulator', label: 'Emulator' },
  { id: 'project', label: 'Build' },
  { id: 'device', label: 'Device & Layout' },
  { id: 'docs', label: 'Docs' },
];

const COLLAB_FOCUS_OPTIONS: Array<{ id: AndroidCliCollabFocus; label: string }> = [
  { id: 'agent_skills_wiring', label: 'Agent Skills Wiring & Workspace Context' },
  { id: 'emulator_avd_automation', label: 'Headless Emulator & Layout Inspection' },
  { id: 'sdk_ci_pipeline', label: 'Non-Interactive SDK & Gradle CI Pipeline' },
  { id: 'zero_trust_supply_chain', label: 'Zero-Trust Installer & Play Integrity' },
];

const INSTALLER_RECIPES: Array<{
  platform: AndroidCliPlatform;
  label: string;
  command: string;
  note: string;
}> = [
  {
    platform: 'linux-x86_64',
    label: 'Linux / Unix (curl)',
    command: 'curl -fsSL https://goo.gle/download_cli | bash',
    note: 'Verifies official Google download redirect to developer.android.com/tools/agents/android-cli.',
  },
  {
    platform: 'macos-arm64',
    label: 'macOS (Homebrew)',
    command: 'brew tap android/tap && brew install android-cli',
    note: 'Installs universal Apple Silicon / Intel binary with managed updates.',
  },
  {
    platform: 'windows-x64',
    label: 'Windows (WinGet)',
    command: 'winget install -e --id Google.AndroidCLI',
    note: 'Installs Google.AndroidCLI silently with signed WinGet manifest verification.',
  },
];

export default function AndroidCliTab({ onNavigateToTab }: AndroidCliTabProps) {
  const [state, setState] = useState<AndroidCliStateResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [ingesting, setIngesting] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);
  const [runningCmdId, setRunningCmdId] = useState<string | null>(null);
  const [togglingSkillId, setTogglingSkillId] = useState<string | null>(null);
  const [collaborating, setCollaborating] = useState(false);
  const [persistingSnapshot, setPersistingSnapshot] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [activeView, setActiveView] = useState<CliSubView>('overview');

  // Config state
  const [targetPlatform, setTargetPlatform] = useState<AndroidCliPlatform>('linux-x86_64');
  const [targetAgent, setTargetAgent] = useState<AndroidCliAgentTarget>('gemini-cli');
  const [minSdk, setMinSdk] = useState(26);
  const [verifyChecksum, setVerifyChecksum] = useState(true);
  const [allowMutatingWrites, setAllowMutatingWrites] = useState(false);

  // Command filter & run output
  const [cmdGroupFilter, setCmdGroupFilter] = useState<'all' | AndroidCliCommandGroup>('all');
  const [cmdSearch, setCmdSearch] = useState('');
  const [lastRun, setLastRun] = useState<AndroidCliRunResult | null>(null);

  // Gemini 4 collaboration state
  const [collabFocus, setCollabFocus] = useState<AndroidCliCollabFocus>('agent_skills_wiring');
  const [collabPrompt, setCollabPrompt] = useState(
    'Design how NEOXZ integrates Google Android CLI (http://goo.gle/download_cli) and modular Android Agent Skills with the Android Build workspace and Gemini CLI workflows.'
  );

  // Firestore synced records
  const [snapshots, setSnapshots] = useState<FirestoreAndroidCliSnapshotDoc[]>([]);
  const [firestoreCollabs, setFirestoreCollabs] = useState<AndroidCliCollaborationRecord[]>([]);

  const applyConfigFromState = (next: AndroidCliStateResponse) => {
    setTargetPlatform(next.config.targetPlatform);
    setTargetAgent(next.config.targetAgent);
    setMinSdk(next.config.minSdk);
    setVerifyChecksum(next.config.verifyInstallerChecksum);
    setAllowMutatingWrites(next.config.allowMutatingSdkWrites);
    if (next.lastRun) setLastRun(next.lastRun);
  };

  const fetchState = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/android-cli/state');
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Failed to load Android CLI state.');
      }
      setState(data.state);
      applyConfigFromState(data.state);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to load Android CLI state.');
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
      collection(db, 'androidCliSnapshots'),
      where('enforcedBy', '==', 'neilbalog07@gmail.com'),
      orderBy('capturedAt', 'desc'),
      limit(8)
    );
    const unsubSnaps = onSnapshot(
      snapQuery,
      (snap) => {
        const docs: FirestoreAndroidCliSnapshotDoc[] = [];
        snap.forEach((d) => docs.push(d.data() as FirestoreAndroidCliSnapshotDoc));
        setSnapshots(docs);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'androidCliSnapshots')
    );

    const collabQuery = query(
      collection(db, 'androidCliCollaborations'),
      where('enforcedBy', '==', 'neilbalog07@gmail.com'),
      orderBy('createdAt', 'desc'),
      limit(8)
    );
    const unsubCollabs = onSnapshot(
      collabQuery,
      (snap) => {
        const docs: AndroidCliCollaborationRecord[] = [];
        snap.forEach((d) => docs.push(d.data() as AndroidCliCollaborationRecord));
        setFirestoreCollabs(docs);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'androidCliCollaborations')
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

  const handleVerifyLink = async () => {
    setIngesting(true);
    setErrorMsg(null);
    setStatusNotice(null);
    try {
      const res = await fetch('/api/android-cli/ingest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceUrl: 'http://goo.gle/download_cli',
          liveProbe: true,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Failed to verify Android CLI download source.');
      }
      setState(data.state);
      applyConfigFromState(data.state);
      setStatusNotice(
        `Verified ${data.sourceUrl} (${data.sourceMode}) · Digest ${data.docDigest.slice(0, 12)}`
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Link verification error.');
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
      const res = await fetch('/api/android-cli/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetPlatform,
          targetAgent,
          minSdk,
          verifyInstallerChecksum: verifyChecksum,
          allowMutatingSdkWrites: allowMutatingWrites,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Failed to save Android CLI policy.');
      }
      setState(data.state);
      applyConfigFromState(data.state);
      setStatusNotice(
        `Saved policy (${data.config.targetPlatform} · ${data.config.targetAgent} · API ${data.config.minSdk}+)`
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Policy save error.');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleRunCommand = async (commandId: string) => {
    setRunningCmdId(commandId);
    setErrorMsg(null);
    setStatusNotice(null);
    try {
      const res = await fetch('/api/android-cli/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ commandId }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Command simulation failed.');
      }
      setLastRun(data.result);
      if (data.state) setState(data.state);
      setStatusNotice(
        data.result.blockedByGuardrail
          ? `Blocked mutating command (${data.result.commandText}) by policy.`
          : `Executed ${data.result.commandText} (${data.result.latencyMs} ms)`
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Command execution error.');
    } finally {
      setRunningCmdId(null);
    }
  };

  const handleToggleSkill = async (skillId: string, enabled: boolean) => {
    setTogglingSkillId(skillId);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/android-cli/skills/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ skillId, enabled }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Failed to update skill status.');
      }
      if (data.state) setState(data.state);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Skill toggle failed.');
    } finally {
      setTogglingSkillId(null);
    }
  };

  const handlePersistSnapshot = async () => {
    if (!state) return;
    if (!db || !auth?.currentUser?.email) {
      setErrorMsg('Sign in as neilbalog07@gmail.com to save Android CLI snapshots.');
      return;
    }
    setPersistingSnapshot(true);
    setErrorMsg(null);
    setStatusNotice(null);

    const snapshotId = `acli-snap-${Date.now().toString(36)}`;
    const docData: FirestoreAndroidCliSnapshotDoc = {
      snapshotId,
      sourceUrl: state.sourceUrl,
      resolvedDocsUrl: state.resolvedDocsUrl,
      sourceMode: state.sourceMode,
      targetPlatform: state.config.targetPlatform,
      targetAgent: state.config.targetAgent,
      minSdk: state.config.minSdk,
      verifyInstallerChecksum: state.config.verifyInstallerChecksum,
      allowMutatingSdkWrites: state.config.allowMutatingSdkWrites,
      enabledSkillsCount: state.metrics.enabledSkillsCount,
      commandsCount: state.metrics.commandsCount,
      docDigest: state.docDigest,
      sovereignChecksum: state.docDigest,
      enforcedBy: 'neilbalog07@gmail.com',
      capturedAt: new Date().toISOString(),
    };

    try {
      await setDoc(doc(db, 'androidCliSnapshots', snapshotId), docData);
      setStatusNotice(`Saved snapshot ${snapshotId} to Firestore.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `androidCliSnapshots/${snapshotId}`);
    } finally {
      setPersistingSnapshot(false);
    }
  };

  const handleCollaborate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!collabPrompt.trim()) {
      setErrorMsg('Enter an Android CLI objective prompt for Gemini 4 Hydrogen.');
      return;
    }
    setCollaborating(true);
    setErrorMsg(null);
    setStatusNotice(null);

    try {
      const res = await fetch('/api/android-cli/collaborate', {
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
            doc(db, 'androidCliCollaborations', data.collaboration.collabId),
            data.collaboration
          );
        } catch (fsErr) {
          handleFirestoreError(
            fsErr,
            OperationType.CREATE,
            `androidCliCollaborations/${data.collaboration.collabId}`
          );
        }
      }
      setStatusNotice(`Synthesized Android CLI workflow (${data.collaboration?.focusArea}).`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Collaboration synthesis failed.');
    } finally {
      setCollaborating(false);
    }
  };

  const filteredCommands = useMemo(() => {
    const items = state?.commands || [];
    const q = cmdSearch.trim().toLowerCase();
    return items.filter((c) => {
      const groupOk = cmdGroupFilter === 'all' || c.group === cmdGroupFilter;
      if (!groupOk) return false;
      if (!q) return true;
      return `${c.command} ${c.description} ${c.group}`.toLowerCase().includes(q);
    });
  }, [state?.commands, cmdGroupFilter, cmdSearch]);

  const mergedCollaborations = useMemo(() => {
    const map = new Map<string, AndroidCliCollaborationRecord>();
    for (const item of firestoreCollabs) map.set(item.collabId, item);
    for (const item of state?.collaborations || []) {
      if (!map.has(item.collabId)) map.set(item.collabId, item);
    }
    return Array.from(map.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [firestoreCollabs, state?.collaborations]);

  if (loading && !state) {
    return (
      <div className="bg-slate-950 border border-white/10 rounded-xl p-8 text-slate-300 space-y-4">
        <div className="h-6 w-64 bg-slate-800 rounded animate-pulse" />
        <div className="h-4 w-96 bg-slate-900 rounded animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 bg-slate-900 border border-white/5 rounded-lg animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-slate-100">
      {/* Header Surface */}
      <div className="bg-slate-950 border border-white/10 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <Smartphone className="w-6 h-6 text-lime-400 shrink-0" />
              <h2 className="text-2xl font-semibold tracking-tight text-white">
                Android CLI & Agent Skills Console
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 font-mono tabular-nums">
              <span>Source: http://goo.gle/download_cli</span>
              <span aria-hidden="true">·</span>
              <span>Docs: developer.android.com/tools/agents/android-cli</span>
              <span aria-hidden="true">·</span>
              <span>Mode: {state?.sourceMode || 'CANONICAL_CACHE'}</span>
              <span aria-hidden="true">·</span>
              <span>Digest: {state?.docDigest?.slice(0, 12) || 'pending'}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              onClick={handleVerifyLink}
              disabled={ingesting}
              className="flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 border border-white/15 text-slate-100 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${ingesting ? 'animate-spin' : ''}`} />
              <span>{ingesting ? 'Verifying...' : 'Verify Link & Binaries'}</span>
            </button>
            <button
              onClick={handlePersistSnapshot}
              disabled={persistingSnapshot || !state}
              className="flex items-center gap-2 px-4 py-2 bg-lime-600 hover:bg-lime-500 text-slate-950 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{persistingSnapshot ? 'Saving...' : 'Save Snapshot'}</span>
            </button>
            {onNavigateToTab && (
              <button
                onClick={() => onNavigateToTab('android-build')}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-200 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Open Android Build</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Metrics Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6 pt-6 border-t border-white/10">
          <div className="bg-slate-900/70 border border-white/10 rounded-lg p-4">
            <div className="text-xs text-slate-400">Allowlisted Commands</div>
            <div className="text-2xl font-semibold text-white font-mono tabular-nums mt-1">
              {state?.metrics.commandsCount ?? 0}
            </div>
            <div className="text-xs text-slate-400 mt-1">SDK · AVD · Build · Layout</div>
          </div>

          <div className="bg-slate-900/70 border border-white/10 rounded-lg p-4">
            <div className="text-xs text-slate-400">Active Agent Skills</div>
            <div className="text-2xl font-semibold text-lime-400 font-mono tabular-nums mt-1">
              {state?.metrics.enabledSkillsCount ?? 0} / {state?.metrics.totalSkillsCount ?? 0}
            </div>
            <div className="text-xs text-slate-400 mt-1">android skills add --all</div>
          </div>

          <div className="bg-slate-900/70 border border-white/10 rounded-lg p-4">
            <div className="text-xs text-slate-400">Target Min SDK</div>
            <div className="text-2xl font-semibold text-white font-mono tabular-nums mt-1">
              API {state?.metrics.minSdk ?? 26}
            </div>
            <div className="text-xs text-slate-400 mt-1">Target Agent: {targetAgent}</div>
          </div>

          <div className="bg-slate-900/70 border border-white/10 rounded-lg p-4">
            <div className="text-xs text-slate-400">Installer Guardrail</div>
            <div className="text-2xl font-semibold text-emerald-400 font-mono tabular-nums mt-1">
              {allowMutatingWrites ? 'Read + Write' : 'Read-Only Safe'}
            </div>
            <div className="text-xs text-slate-400 mt-1">
              SHA-256 Checksum: {verifyChecksum ? 'Enforced' : 'Advisory'}
            </div>
          </div>
        </div>
      </div>

      {/* Notices */}
      {errorMsg && (
        <div className="bg-rose-950/60 border border-rose-500/40 text-rose-200 px-4 py-3 rounded-lg text-sm flex items-center justify-between gap-3">
          <span>{errorMsg}</span>
          <button
            onClick={() => setErrorMsg(null)}
            className="text-xs text-rose-300 hover:text-white underline shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}
      {statusNotice && (
        <div className="bg-emerald-950/50 border border-emerald-500/30 text-emerald-200 px-4 py-3 rounded-lg text-sm flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{statusNotice}</span>
        </div>
      )}

      {/* Segmented Sub-View Navigation */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-950 border border-white/10 rounded-xl w-fit">
        {(
          [
            { id: 'overview', label: 'Installer & Policy' },
            { id: 'commands', label: 'CLI Command Workbench' },
            { id: 'skills', label: 'Agent Skills Registry' },
            { id: 'collaborate', label: 'Gemini 4 Collaboration & Ledger' },
          ] as Array<{ id: CliSubView; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveView(tab.id)}
            className={`px-4 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === tab.id
                ? 'bg-lime-600 text-slate-950 font-semibold'
                : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* VIEW 1: Installer & Policy */}
      {activeView === 'overview' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div className="xl:col-span-7 space-y-6">
            <div className="bg-slate-950 border border-white/10 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-white">Official Download & Platform Installers</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Canonical download entrypoint: <span className="font-mono text-slate-200">http://goo.gle/download_cli</span>
                  </p>
                </div>
                <a
                  href="https://developer.android.com/tools/agents/android-cli"
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1.5 text-xs text-lime-400 hover:text-lime-300 whitespace-nowrap shrink-0"
                >
                  <span>Android Docs</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              <div className="space-y-3">
                {INSTALLER_RECIPES.map((item) => (
                  <div
                    key={item.platform}
                    className={`p-4 rounded-lg border transition-colors ${
                      targetPlatform === item.platform
                        ? 'bg-slate-900 border-lime-500/40'
                        : 'bg-slate-900/50 border-white/10'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm font-medium text-white">{item.label}</span>
                      <button
                        onClick={() => handleCopy(item.platform, item.command)}
                        className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-800 hover:bg-slate-700 rounded text-xs text-slate-200 cursor-pointer shrink-0"
                      >
                        {copiedKey === item.platform ? (
                          <Check className="w-3.5 h-3.5 text-lime-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedKey === item.platform ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                    <pre className="mt-2 p-2.5 bg-black/50 border border-white/10 rounded text-xs font-mono text-lime-300 overflow-x-auto">
                      {item.command}
                    </pre>
                    <p className="text-xs text-slate-400 mt-2">{item.note}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Workflow Speed Comparison Chart */}
            <div className="bg-slate-950 border border-white/10 rounded-xl p-6">
              <h3 className="text-base font-semibold text-white">
                Agent-First Android CLI vs Manual Studio GUI Timing (Seconds)
              </h3>
              <p className="text-xs text-slate-400 mt-1 mb-4">
                Lower completion duration across core SDK, AVD, UI inspection, and skill registration tasks.
              </p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={state?.efficiencySeries || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="workflow" stroke="#94a3b8" fontSize={12} />
                    <YAxis stroke="#94a3b8" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#020617',
                        borderColor: 'rgba(255,255,255,0.12)',
                        color: '#f8fafc',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="cliSeconds" name="Android CLI (sec)" fill="#84cc16" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="manualGuiSeconds" name="Manual GUI (sec)" fill="#475569" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Configuration Form */}
          <div className="xl:col-span-5">
            <form
              onSubmit={handleSaveConfig}
              className="bg-slate-950 border border-white/10 rounded-xl p-6 space-y-5"
            >
              <div className="flex items-center gap-2.5">
                <Sliders className="w-4 h-4 text-lime-400" />
                <h3 className="text-lg font-semibold text-white">CLI Governance & Target Policy</h3>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-300">Host Platform</label>
                <select
                  value={targetPlatform}
                  onChange={(e) => setTargetPlatform(e.target.value as AndroidCliPlatform)}
                  className="w-full px-3 py-2 bg-slate-900 border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-lime-500"
                >
                  <option value="linux-x86_64">Linux x86_64 (Cloud / Container)</option>
                  <option value="macos-arm64">macOS Apple Silicon (Homebrew)</option>
                  <option value="windows-x64">Windows x64 (WinGet)</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-300">Primary Coding Agent Binding</label>
                <select
                  value={targetAgent}
                  onChange={(e) => setTargetAgent(e.target.value as AndroidCliAgentTarget)}
                  className="w-full px-3 py-2 bg-slate-900 border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-lime-500"
                >
                  <option value="gemini-cli">Gemini CLI</option>
                  <option value="antigravity">Antigravity</option>
                  <option value="neoxz-agent">NEOXZ Sovereign Agent</option>
                  <option value="claude-code">Claude Code</option>
                  <option value="cursor">Cursor</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-300">
                  Target Min SDK (API 21 – 36)
                </label>
                <input
                  type="number"
                  min={21}
                  max={36}
                  value={minSdk}
                  onChange={(e) => setMinSdk(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-900 border border-white/10 rounded-lg text-sm font-mono tabular-nums text-white focus:outline-none focus:border-lime-500"
                />
              </div>

              <label className="flex items-start gap-3 p-3 bg-slate-900/60 border border-white/10 rounded-lg cursor-pointer">
                <input
                  type="checkbox"
                  checked={verifyChecksum}
                  onChange={(e) => setVerifyChecksum(e.target.checked)}
                  className="mt-1 accent-lime-500"
                />
                <div>
                  <div className="text-sm font-medium text-white">Enforce Installer SHA-256 Verification</div>
                  <div className="text-xs text-slate-400">
                    Requires cryptographic hash check before trusting downloaded Android CLI archives.
                  </div>
                </div>
              </label>

              <label className="flex items-start gap-3 p-3 bg-slate-900/60 border border-white/10 rounded-lg cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowMutatingWrites}
                  onChange={(e) => setAllowMutatingWrites(e.target.checked)}
                  className="mt-1 accent-lime-500"
                />
                <div>
                  <div className="text-sm font-medium text-white">Allow Mutating SDK & AVD Writes</div>
                  <div className="text-xs text-slate-400">
                    When disabled, install/sdk-write commands return a protective guardrail block in the workbench.
                  </div>
                </div>
              </label>

              <div className="p-3 bg-slate-900/70 border border-white/10 rounded-lg text-xs text-slate-300 space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-400">Sandbox `android` Binary:</span>
                  <span className="font-mono">{state?.cliBinaryDetected ? 'Detected' : 'Preview Mode'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Sandbox `adb` Bridge:</span>
                  <span className="font-mono">{state?.adbDetected ? 'Detected' : 'Unavailable'}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={savingConfig}
                className="w-full py-2.5 px-4 bg-lime-600 hover:bg-lime-500 text-slate-950 font-semibold text-sm rounded-lg transition-colors cursor-pointer disabled:opacity-60"
              >
                {savingConfig ? 'Saving Policy...' : 'Save Android CLI Policy'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* VIEW 2: CLI Command Workbench */}
      {activeView === 'commands' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div className="xl:col-span-7 bg-slate-950 border border-white/10 rounded-xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className="text-lg font-semibold text-white">Allowlisted Android CLI Commands</h3>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={cmdSearch}
                  onChange={(e) => setCmdSearch(e.target.value)}
                  placeholder="Filter commands..."
                  className="pl-9 pr-3 py-1.5 bg-slate-900 border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-lime-500"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {COMMAND_GROUPS.map((g) => (
                <button
                  key={g.id}
                  onClick={() => setCmdGroupFilter(g.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    cmdGroupFilter === g.id
                      ? 'bg-slate-800 text-lime-400 border border-lime-500/40'
                      : 'bg-slate-900 text-slate-400 hover:text-white border border-white/5'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              {filteredCommands.length === 0 ? (
                <div className="p-6 text-center text-sm text-slate-400 border border-white/10 rounded-lg">
                  No commands match your filter. Reset the group or search query.
                </div>
              ) : (
                filteredCommands.map((cmd) => (
                  <div
                    key={cmd.commandId}
                    className="p-4 bg-slate-900/60 border border-white/10 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                        <span className="font-mono text-lime-300">{cmd.group}</span>
                        <span aria-hidden="true">·</span>
                        <span>{cmd.safeReadOnly ? 'Read-Only' : 'Mutating Write'}</span>
                        <span aria-hidden="true">·</span>
                        <span>Requires: {cmd.requiredTools.join(', ')}</span>
                      </div>
                      <div className="font-mono text-sm text-white break-all">{cmd.command}</div>
                      <p className="text-xs text-slate-400">{cmd.description}</p>
                    </div>
                    <button
                      onClick={() => handleRunCommand(cmd.commandId)}
                      disabled={runningCmdId === cmd.commandId}
                      className="flex items-center gap-1.5 px-3.5 py-2 bg-lime-600 hover:bg-lime-500 text-slate-950 font-semibold rounded-lg text-xs whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>{runningCmdId === cmd.commandId ? 'Running...' : 'Test Run'}</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="xl:col-span-5 bg-slate-950 border border-white/10 rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Terminal className="w-4 h-4 text-lime-400" />
              <h3 className="text-lg font-semibold text-white">Execution Output Envelope</h3>
            </div>
            {!lastRun ? (
              <div className="p-6 bg-slate-900/50 border border-white/10 rounded-lg text-sm text-slate-400 space-y-3">
                <p>Select any command from the allowlisted workbench to preview its verified output or test write guardrails.</p>
                <button
                  onClick={() => handleRunCommand('cmd-skills-list')}
                  className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-medium cursor-pointer"
                >
                  Run Sample: android skills list
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-300 tabular-nums">
                  <span className={lastRun.blockedByGuardrail ? 'text-amber-400' : 'text-emerald-400'}>
                    Exit {lastRun.exitCode}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{lastRun.executionMode}</span>
                  <span aria-hidden="true">·</span>
                  <span>{lastRun.latencyMs} ms</span>
                </div>
                <div className="p-3 bg-slate-900 border border-white/10 rounded-lg font-mono text-xs text-lime-300 break-all">
                  $ {lastRun.commandText}
                </div>
                <pre className="p-4 bg-black/60 border border-white/10 rounded-lg text-xs font-mono text-slate-200 whitespace-pre-wrap overflow-x-auto">
                  {lastRun.stdout}
                </pre>
                <div className="text-xs text-slate-400 font-mono">
                  Checksum: {lastRun.sovereignChecksum} · Ran at {new Date(lastRun.ranAt).toLocaleTimeString()}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* VIEW 3: Agent Skills Registry */}
      {activeView === 'skills' && (
        <div className="bg-slate-950 border border-white/10 rounded-xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold text-white">Android Agent Skills Catalog</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Modular Android skills injected via <span className="font-mono text-slate-200">android skills add --all</span> for AI coding agents.
              </p>
            </div>
            {onNavigateToTab && (
              <button
                onClick={() => onNavigateToTab('agent-skills')}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 border border-white/10 text-xs text-slate-200 rounded-lg cursor-pointer shrink-0"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>View Global Agent Skills Hub</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {(state?.skills || []).map((skill) => (
              <div
                key={skill.skillId}
                className="p-4 bg-slate-900/60 border border-white/10 rounded-lg flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-white font-mono">{skill.name}</span>
                    <span className="text-xs text-slate-400 capitalize">{skill.category}</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{skill.summary}</p>
                  <div className="p-2 bg-black/50 border border-white/10 rounded font-mono text-xs text-lime-300 overflow-x-auto">
                    {skill.commandSnippet}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-white/10">
                  <span className={`text-xs font-medium ${skill.enabled ? 'text-emerald-400' : 'text-slate-400'}`}>
                    {skill.enabled ? 'Enabled for Workspace' : 'Disabled'}
                  </span>
                  <button
                    onClick={() => handleToggleSkill(skill.skillId, !skill.enabled)}
                    disabled={togglingSkillId === skill.skillId}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                      skill.enabled
                        ? 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                        : 'bg-lime-600 hover:bg-lime-500 text-slate-950 font-semibold'
                    }`}
                  >
                    {skill.enabled ? 'Disable' : 'Enable'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* VIEW 4: Gemini 4 Collaboration & Ledger */}
      {activeView === 'collaborate' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <form
            onSubmit={handleCollaborate}
            className="xl:col-span-5 bg-slate-950 border border-white/10 rounded-xl p-6 space-y-4"
          >
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-lime-400" />
              <h3 className="text-lg font-semibold text-white">Gemini 4 Hydrogen Synthesis</h3>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-medium text-slate-300">Focus Area</label>
              <select
                value={collabFocus}
                onChange={(e) => setCollabFocus(e.target.value as AndroidCliCollabFocus)}
                className="w-full px-3 py-2 bg-slate-900 border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-lime-500"
              >
                {COLLAB_FOCUS_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-medium text-slate-300">Engineering Prompt</label>
              <textarea
                rows={4}
                value={collabPrompt}
                onChange={(e) => setCollabPrompt(e.target.value)}
                className="w-full px-3 py-2 bg-slate-900 border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-lime-500"
                placeholder="Describe your Android CLI, emulator, or agent workflow objective..."
              />
            </div>

            <button
              type="submit"
              disabled={collaborating}
              className="w-full py-2.5 px-4 bg-lime-600 hover:bg-lime-500 text-slate-950 font-semibold text-sm rounded-lg transition-colors cursor-pointer disabled:opacity-60"
            >
              {collaborating ? 'Synthesizing Strategy...' : 'Generate Architecture Plan'}
            </button>

            {/* Saved Snapshots Table */}
            <div className="pt-4 border-t border-white/10 space-y-3">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-slate-400" />
                <h4 className="text-sm font-semibold text-white">Firestore Snapshots ({snapshots.length})</h4>
              </div>
              {snapshots.length === 0 ? (
                <p className="text-xs text-slate-400">
                  No snapshots saved yet. Click Save Snapshot above to anchor a configuration checkpoint.
                </p>
              ) : (
                <div className="space-y-2">
                  {snapshots.map((snap) => (
                    <div
                      key={snap.snapshotId}
                      className="p-3 bg-slate-900/60 border border-white/10 rounded-lg text-xs space-y-1"
                    >
                      <div className="flex justify-between font-mono text-white">
                        <span>{snap.snapshotId}</span>
                        <span>API {snap.minSdk}</span>
                      </div>
                      <div className="text-slate-400">
                        {snap.targetPlatform} · {snap.targetAgent} · {snap.enabledSkillsCount} skills
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </form>

          <div className="xl:col-span-7 bg-slate-950 border border-white/10 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <h3 className="text-lg font-semibold text-white">Collaboration Ledger</h3>
              </div>
              <span className="text-xs text-slate-400 font-mono tabular-nums">
                {mergedCollaborations.length} record(s)
              </span>
            </div>

            {mergedCollaborations.length === 0 ? (
              <div className="p-8 bg-slate-900/50 border border-white/10 rounded-lg text-center text-sm text-slate-400">
                Submit a prompt on the left to generate and persist an Android CLI integration plan with Gemini 4 Hydrogen.
              </div>
            ) : (
              <div className="space-y-4">
                {mergedCollaborations.map((rec) => (
                  <div
                    key={rec.collabId}
                    className="p-5 bg-slate-900/60 border border-white/10 rounded-lg space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 font-mono">
                      <span className="text-lime-400">{rec.focusArea}</span>
                      <span>
                        {rec.model} · {new Date(rec.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-sm text-slate-200 leading-relaxed">{rec.summary}</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-white/10 text-xs">
                      <div>
                        <div className="font-semibold text-white mb-1.5">CLI Workflow Steps</div>
                        <ul className="space-y-1 text-slate-300 list-disc pl-4">
                          {rec.cliWorkflowSteps.map((s, idx) => (
                            <li key={idx}>{s}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <div className="font-semibold text-white mb-1.5">Supply-Chain Safeguards</div>
                        <ul className="space-y-1 text-slate-300 list-disc pl-4">
                          {rec.supplyChainSafeguards.map((s, idx) => (
                            <li key={idx}>{s}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                    <div className="pt-2 border-t border-white/10 text-xs text-emerald-300 flex items-center gap-2">
                      <Lock className="w-3.5 h-3.5 shrink-0" />
                      <span>Next Action: {rec.recommendedNextAction}</span>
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
