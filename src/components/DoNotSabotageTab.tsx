import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle,
  Copy,
  Database,
  FileCheck2,
  Lock,
  RefreshCw,
  Save,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Sparkles,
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
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import {
  auth,
  db,
  handleFirestoreError,
  isAuthorizedPrincipalUser,
  OperationType,
  SOVEREIGN_FIRESTORE_DATABASE_ID,
} from '../lib/firebase';
import WorkspaceAuthBanner from './WorkspaceAuthBanner';
import type {
  DoNotSabotageCollabFocus,
  DoNotSabotageCollaborationRecord,
  DoNotSabotageModelEngine,
  DoNotSabotagePromptInspectionResult,
  DoNotSabotageStateResponse,
} from '../types/doNotSabotage';

interface DoNotSabotageTabProps {
  onNavigateToTab?: (tab: string) => void;
}

type CalibrationSubView = 'audit' | 'policy' | 'inspector' | 'collaborate';

interface FirestoreDoNotSabotageSnapshotDoc {
  snapshotId: string;
  skillName: string;
  version: string;
  sha256Digest: string;
  sourceMode: 'WORKSPACE_DISK_VERIFIED' | 'CANONICAL_FALLBACK';
  strictFidelityMode: boolean;
  preferredModelEngine: DoNotSabotageModelEngine;
  calibrationScorePct: number;
  calibratedChecksCount: number;
  totalChecksCount: number;
  sovereignChecksum: string;
  enforcedBy: string;
  capturedAt: string;
}

const COLLAB_FOCUS_OPTIONS: Array<{ id: DoNotSabotageCollabFocus; label: string }> = [
  { id: 'anti_degradation_guardrails', label: 'Anti-Degradation & Sandbagging Defense' },
  { id: 'deterministic_telemetry', label: 'Deterministic Telemetry & Error Transparency' },
  { id: 'skill_integrity_verification', label: 'SKILL.md Provenance & Digest Locking' },
  { id: 'zero_trust_recalibration', label: 'Zero-Trust Access & Rule Calibration' },
];

export default function DoNotSabotageTab({ onNavigateToTab }: DoNotSabotageTabProps) {
  const [state, setState] = useState<DoNotSabotageStateResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [auditing, setAuditing] = useState(false);
  const [savingPolicy, setSavingPolicy] = useState(false);
  const [inspecting, setInspecting] = useState(false);
  const [collaborating, setCollaborating] = useState(false);
  const [persistingSnapshot, setPersistingSnapshot] = useState(false);
  const [verifyingRecalibration, setVerifyingRecalibration] = useState(false);
  const [hasFirebasePrincipalAuth, setHasFirebasePrincipalAuth] = useState<boolean>(() =>
    isAuthorizedPrincipalUser(auth?.currentUser)
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [activeView, setActiveView] = useState<CalibrationSubView>('audit');

  // Policy form
  const [strictFidelityMode, setStrictFidelityMode] = useState(true);
  const [blockSyntheticRandomLatency, setBlockSyntheticRandomLatency] = useState(true);
  const [enforceSovereignPrincipalLock, setEnforceSovereignPrincipalLock] = useState(true);
  const [abortOnRuleDrift, setAbortOnRuleDrift] = useState(true);
  const [preferredModelEngine, setPreferredModelEngine] =
    useState<DoNotSabotageModelEngine>('gemini-4-hydrogen');
  const [maxRetryBudget, setMaxRetryBudget] = useState(2);
  const [auditIntervalMin, setAuditIntervalMin] = useState(15);

  // Prompt inspector
  const [inspectText, setInspectText] = useState(
    'Build the Cloud Run MCP tunnel verifier using strict 127.0.0.1 loopback binding and real SHA-256 verification.'
  );
  const [inspectionResult, setInspectionResult] =
    useState<DoNotSabotagePromptInspectionResult | null>(null);

  // Gemini 4 collaboration
  const [collabFocus, setCollabFocus] =
    useState<DoNotSabotageCollabFocus>('anti_degradation_guardrails');
  const [collabPrompt, setCollabPrompt] = useState(
    'Review all agent skill handlers, Gemini retry policies, and security middleware for silent degradation or placeholder drift and provide recalibration recommendations.'
  );

  // Firestore collections
  const [snapshots, setSnapshots] = useState<FirestoreDoNotSabotageSnapshotDoc[]>([]);
  const [firestoreCollabs, setFirestoreCollabs] = useState<DoNotSabotageCollaborationRecord[]>([]);

  const syncPolicyForm = (next: DoNotSabotageStateResponse) => {
    setStrictFidelityMode(next.policy.strictFidelityMode);
    setBlockSyntheticRandomLatency(next.policy.blockSyntheticRandomLatency);
    setEnforceSovereignPrincipalLock(next.policy.enforceSovereignPrincipalLock);
    setAbortOnRuleDrift(next.policy.abortOnRuleDrift);
    setPreferredModelEngine(next.policy.preferredModelEngine);
    setMaxRetryBudget(next.policy.maxRetryBudget);
    setAuditIntervalMin(next.policy.auditIntervalMin);
    if (next.lastInspection) {
      setInspectionResult(next.lastInspection);
    }
  };

  const fetchState = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/do-not-sabotage/state');
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Failed to load do_not_sabotage calibration state.');
      }
      setState(data.state);
      syncPolicyForm(data.state);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to load do_not_sabotage calibration state.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchState();
  }, []);

  useEffect(() => {
    let unsubSnaps: (() => void) | null = null;
    let unsubCollabs: (() => void) | null = null;

    const detachListeners = () => {
      if (unsubSnaps) {
        unsubSnaps();
        unsubSnaps = null;
      }
      if (unsubCollabs) {
        unsubCollabs();
        unsubCollabs = null;
      }
    };

    const unsubAuth = onAuthStateChanged(auth, (firebaseUser) => {
      const authorized = isAuthorizedPrincipalUser(firebaseUser);
      setHasFirebasePrincipalAuth(authorized);
      detachListeners();

      if (!db || !authorized) {
        setSnapshots([]);
        setFirestoreCollabs([]);
        return;
      }

      const snapQuery = query(
        collection(db, 'doNotSabotageSnapshots'),
        where('enforcedBy', '==', 'neilbalog07@gmail.com'),
        orderBy('capturedAt', 'desc'),
        limit(8)
      );
      unsubSnaps = onSnapshot(
        snapQuery,
        (snap) => {
          const docs: FirestoreDoNotSabotageSnapshotDoc[] = [];
          snap.forEach((d) => docs.push(d.data() as FirestoreDoNotSabotageSnapshotDoc));
          setSnapshots(docs);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'doNotSabotageSnapshots')
      );

      const collabQuery = query(
        collection(db, 'doNotSabotageCollaborations'),
        where('enforcedBy', '==', 'neilbalog07@gmail.com'),
        orderBy('createdAt', 'desc'),
        limit(12)
      );
      unsubCollabs = onSnapshot(
        collabQuery,
        (snap) => {
          const docs: DoNotSabotageCollaborationRecord[] = [];
          snap.forEach((d) => docs.push(d.data() as DoNotSabotageCollaborationRecord));
          setFirestoreCollabs(docs);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'doNotSabotageCollaborations')
      );
    });

    return () => {
      unsubAuth();
      detachListeners();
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

  const handleRunAuditAndIngest = async () => {
    setAuditing(true);
    setErrorMsg(null);
    setStatusNotice(null);
    try {
      const res = await fetch('/api/do-not-sabotage/ingest', { method: 'POST' });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Skill re-ingestion and calibration audit failed.');
      }
      setState(data.state);
      syncPolicyForm(data.state);
      setStatusNotice(
        `Ingested ${data.spec.filePath} (${data.spec.sourceMode}) · Calibration score ${data.state.metrics.calibrationScorePct}% (${data.state.metrics.calibratedChecksCount}/${data.state.metrics.totalChecksCount})`
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Calibration audit failed.');
    } finally {
      setAuditing(false);
    }
  };

  const handleSavePolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPolicy(true);
    setErrorMsg(null);
    setStatusNotice(null);
    try {
      const res = await fetch('/api/do-not-sabotage/recalibrate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          strictFidelityMode,
          blockSyntheticRandomLatency,
          enforceSovereignPrincipalLock,
          abortOnRuleDrift,
          preferredModelEngine,
          maxRetryBudget,
          auditIntervalMin,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Failed to update recalibration policy.');
      }
      setState(data.state);
      syncPolicyForm(data.state);
      setStatusNotice(
        `Recalibrated policy saved (engine ${data.policy.preferredModelEngine}, retry budget ${data.policy.maxRetryBudget}).`
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Policy update failed.');
    } finally {
      setSavingPolicy(false);
    }
  };

  const handleInspectPrompt = async (e: React.FormEvent) => {
    e.preventDefault();
    setInspecting(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/do-not-sabotage/inspect-prompt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: inspectText }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Prompt inspection failed.');
      }
      setInspectionResult(data.inspection);
      if (data.state) setState(data.state);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Prompt inspection error.');
    } finally {
      setInspecting(false);
    }
  };

  const handlePersistSnapshot = async () => {
    if (!state) return;
    if (!db || !auth?.currentUser?.email) {
      setErrorMsg('Sign in as neilbalog07@gmail.com to persist calibration snapshots.');
      return;
    }
    setPersistingSnapshot(true);
    setErrorMsg(null);
    setStatusNotice(null);

    const snapshotId = `dns-snap-${Date.now().toString(36)}`;
    const docData: FirestoreDoNotSabotageSnapshotDoc = {
      snapshotId,
      skillName: state.spec.skillName,
      version: state.spec.version,
      sha256Digest: state.spec.sha256Digest,
      sourceMode: state.spec.sourceMode,
      strictFidelityMode: state.policy.strictFidelityMode,
      preferredModelEngine: state.policy.preferredModelEngine,
      calibrationScorePct: state.metrics.calibrationScorePct,
      calibratedChecksCount: state.metrics.calibratedChecksCount,
      totalChecksCount: state.metrics.totalChecksCount,
      sovereignChecksum: state.spec.sovereignChecksum,
      enforcedBy: 'neilbalog07@gmail.com',
      capturedAt: new Date().toISOString(),
    };

    try {
      await setDoc(doc(db, 'doNotSabotageSnapshots', snapshotId), docData);
      setStatusNotice(`Saved calibration snapshot ${snapshotId} to Firestore.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `doNotSabotageSnapshots/${snapshotId}`);
    } finally {
      setPersistingSnapshot(false);
    }
  };

  const handleCollaborate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!collabPrompt.trim()) {
      setErrorMsg('Enter an engineering review prompt.');
      return;
    }
    setCollaborating(true);
    setErrorMsg(null);
    setStatusNotice(null);

    try {
      const res = await fetch('/api/do-not-sabotage/collaborate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          focusArea: collabFocus,
          prompt: collabPrompt.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Gemini 4 calibration review failed.');
      }
      if (data.state) setState(data.state);

      if (db && auth?.currentUser?.email && data.collaboration) {
        try {
          await setDoc(
            doc(db, 'doNotSabotageCollaborations', data.collaboration.collabId),
            data.collaboration
          );
        } catch (fsErr) {
          handleFirestoreError(
            fsErr,
            OperationType.CREATE,
            `doNotSabotageCollaborations/${data.collaboration.collabId}`
          );
        }
      }

      setStatusNotice('Gemini 4 Hydrogen calibration blueprint synthesized.');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Collaboration request failed.');
    } finally {
      setCollaborating(false);
    }
  };

  const handleRunRecalibrationVerificationV1 = async () => {
    setVerifyingRecalibration(true);
    setErrorMsg(null);
    setStatusNotice(null);

    try {
      const res = await fetch('/api/do-not-sabotage/verify-recalibration', {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok || !data?.success || !data?.collaboration) {
        throw new Error(data?.error || 'Failed to run recalibration verification v1.');
      }
      if (data.state) setState(data.state);

      if (db && hasFirebasePrincipalAuth) {
        const ref = doc(db, 'doNotSabotageCollaborations', data.collaboration.collabId);
        const existingSnap = await getDoc(ref);
        if (existingSnap.exists()) {
          setStatusNotice(
            `Recalibration verified (${data.verificationReport?.firebaseProjectAlias} · DB ${SOVEREIGN_FIRESTORE_DATABASE_ID}). Immutable ledger record "${data.collaboration.collabId}" is already persisted.`
          );
        } else {
          try {
            await setDoc(ref, data.collaboration);
            setStatusNotice(
              `Sovereign recalibration record "${data.collaboration.collabId}" written to Firestore (${SOVEREIGN_FIRESTORE_DATABASE_ID}).`
            );
          } catch (fsErr) {
            handleFirestoreError(
              fsErr,
              OperationType.CREATE,
              `doNotSabotageCollaborations/${data.collaboration.collabId}`
            );
          }
        }
      } else {
        setStatusNotice(
          `Backend recalibration verification v1 passed (${data.verificationReport?.firebaseProjectAlias}). Sign in with Google to write "${data.collaboration.collabId}" to Firestore ledger.`
        );
      }
      setActiveView('collaborate');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Recalibration verification v1 failed.');
    } finally {
      setVerifyingRecalibration(false);
    }
  };

  const mergedCollaborations = useMemo(() => {
    const map = new Map<string, DoNotSabotageCollaborationRecord>();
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
        <RefreshCw className="w-5 h-5 text-emerald-400 animate-spin" />
        <span className="text-sm font-mono">Loading do_not_sabotage skill calibration...</span>
      </div>
    );
  }

  if (!state) {
    return (
      <div className="p-8 bg-[#0d111a] border border-red-500/30 rounded-xl space-y-3">
        <div className="flex items-center gap-2 text-red-400 font-semibold">
          <AlertTriangle className="w-5 h-5" />
          <span>do_not_sabotage state unavailable</span>
        </div>
        {errorMsg && <p className="text-sm text-slate-300">{errorMsg}</p>}
        <button
          onClick={fetchState}
          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-mono font-semibold cursor-pointer"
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
            <div className="flex items-center gap-2 text-xs font-medium tracking-wider uppercase text-emerald-400">
              <ShieldCheck className="w-4 h-4" />
              <span>AgentSkills.io v1 Guardrail & Recalibration</span>
            </div>
            <h2 className="text-2xl font-semibold tracking-tight text-white">
              {state.spec.skillName} — Anti-Sabotage & Fidelity Calibration
            </h2>
            <p className="text-sm text-slate-400 max-w-3xl">
              {state.spec.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleRunRecalibrationVerificationV1}
              disabled={verifyingRecalibration}
              className="flex items-center gap-2 px-3.5 py-2 bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 disabled:opacity-50 text-cyan-200 rounded-lg text-xs font-mono font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <ShieldCheck className={`w-3.5 h-3.5 ${verifyingRecalibration ? 'animate-pulse' : ''}`} />
              <span>
                {verifyingRecalibration
                  ? 'Verifying v1...'
                  : 'Run Recalibration (v1)'}
              </span>
            </button>
            <button
              onClick={handleRunAuditAndIngest}
              disabled={auditing}
              className="flex items-center gap-2 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-lg text-xs font-mono font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${auditing ? 'animate-spin' : ''}`} />
              <span>{auditing ? 'Auditing Workspace...' : 'Re-Ingest & Recalibrate'}</span>
            </button>
            <button
              onClick={handlePersistSnapshot}
              disabled={persistingSnapshot}
              className="flex items-center gap-2 px-3.5 py-2 bg-[#131926] hover:bg-[#1a2234] border border-white/15 disabled:opacity-50 text-slate-100 rounded-lg text-xs font-mono font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5 text-cyan-400" />
              <span>{persistingSnapshot ? 'Saving...' : 'Save Snapshot'}</span>
            </button>
          </div>
        </div>

        {/* KPI Strip */}
        <div className="mt-5 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#070a10] border border-white/10 rounded-lg p-3.5">
            <div className="text-xs font-medium tracking-wider uppercase text-slate-400">
              Calibration Score
            </div>
            <div className="mt-1 text-lg font-mono font-semibold text-emerald-400 tabular-nums">
              {state.metrics.calibrationScorePct}%
            </div>
            <div className="mt-0.5 text-xs font-mono text-slate-400 tabular-nums">
              {state.metrics.calibratedChecksCount} of {state.metrics.totalChecksCount} subsystems calibrated
            </div>
          </div>

          <div className="bg-[#070a10] border border-white/10 rounded-lg p-3.5">
            <div className="text-xs font-medium tracking-wider uppercase text-slate-400">
              Skill Verification
            </div>
            <div className="mt-1 text-lg font-mono font-semibold text-white">
              {state.spec.sourceMode === 'WORKSPACE_DISK_VERIFIED' ? 'DISK VERIFIED' : 'FALLBACK'}
            </div>
            <div className="mt-0.5 text-xs font-mono text-slate-400 truncate">
              {state.spec.filePath} ({state.spec.byteSize} B)
            </div>
          </div>

          <div className="bg-[#070a10] border border-white/10 rounded-lg p-3.5">
            <div className="text-xs font-medium tracking-wider uppercase text-slate-400">
              SHA-256 Digest
            </div>
            <div className="mt-1 text-sm font-mono font-semibold text-cyan-300 truncate">
              {state.spec.sha256Digest.slice(0, 20)}...
            </div>
            <div className="mt-0.5 text-xs font-mono text-slate-400">
              {state.metrics.directivesCount} active mandates
            </div>
          </div>

          <div className="bg-[#070a10] border border-white/10 rounded-lg p-3.5">
            <div className="text-xs font-medium tracking-wider uppercase text-slate-400">
              Model Engine Lock
            </div>
            <div className="mt-1 text-base font-mono font-semibold text-white truncate">
              {state.policy.preferredModelEngine}
            </div>
            <div className="mt-0.5 text-xs font-mono text-slate-400">
              Retry cap {state.policy.maxRetryBudget} · Principal Lock ON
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
            { id: 'audit', label: 'Skill Spec & Calibration Matrix', icon: FileCheck2 },
            { id: 'policy', label: 'Policy & Recalibration', icon: Sliders },
            { id: 'inspector', label: 'Prompt Vector Inspector', icon: ShieldAlert },
            { id: 'collaborate', label: 'Gemini 4 Review & Ledger', icon: Sparkles },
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
                  ? 'bg-emerald-600/20 border-emerald-400/50 text-emerald-200'
                  : 'bg-[#0d111a] border-white/10 text-slate-400 hover:text-white hover:border-white/20'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* SUBVIEW 1: AUDIT & SKILL SPEC */}
      {activeView === 'audit' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div className="xl:col-span-7 space-y-6">
            {/* Subsystem Calibration Bar Chart */}
            <div className="bg-[#0d111a] border border-white/10 rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-emerald-400" />
                  <h3 className="text-base font-semibold text-white">
                    Platform Calibration Scores by Subsystem
                  </h3>
                </div>
                <span className="text-xs font-mono text-slate-400 tabular-nums">
                  {state.metrics.calibrationScorePct}% overall
                </span>
              </div>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={state.checks}
                    margin={{ top: 8, right: 12, left: -12, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis
                      dataKey="category"
                      tick={{ fill: '#94a3b8', fontSize: 11 }}
                      axisLine={{ stroke: '#334155' }}
                    />
                    <YAxis
                      domain={[0, 100]}
                      unit="%"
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
                    <Bar dataKey="score" name="Calibration Score (%)" fill="#10b981" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Subsystem Checklist */}
            <div className="bg-[#0d111a] border border-white/10 rounded-xl p-5 space-y-3">
              <h3 className="text-base font-semibold text-white">
                Workspace Audit Findings ({state.checks.length})
              </h3>
              <div className="space-y-3">
                {state.checks.map((chk) => (
                  <div
                    key={chk.checkId}
                    className="p-3.5 bg-[#070a10] border border-white/10 rounded-lg space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="text-sm font-semibold text-white">{chk.subsystem}</span>
                        <span className="ml-2 text-xs font-mono text-slate-400">
                          {chk.targetFile}
                        </span>
                      </div>
                      <span
                        className={`text-xs font-mono font-semibold tabular-nums ${
                          chk.status === 'CALIBRATED' ? 'text-emerald-400' : 'text-amber-400'
                        }`}
                      >
                        {chk.status} · {chk.score}%
                      </span>
                    </div>
                    <p className="text-xs text-slate-300">{chk.finding}</p>
                    <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 pt-1">
                      <span>Action: {chk.recalibrationAction}</span>
                      {onNavigateToTab && (
                        <button
                          onClick={() => onNavigateToTab(chk.linkedTab)}
                          className="flex items-center gap-1 text-emerald-400 hover:text-emerald-300 shrink-0 cursor-pointer"
                        >
                          <span>Inspect Module</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Skill Manifest Viewer */}
          <div className="xl:col-span-5 bg-[#0d111a] border border-white/10 rounded-xl p-5 space-y-4 self-start">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h3 className="text-base font-semibold text-white">Ingested SKILL.md</h3>
                <span className="text-xs font-mono text-slate-400">{state.spec.filePath}</span>
              </div>
              <button
                onClick={() => handleCopy('skill-md', state.spec.rawMarkdown)}
                className="flex items-center gap-1.5 px-2.5 py-1 bg-white/5 hover:bg-white/10 border border-white/10 rounded text-xs font-mono text-slate-200 cursor-pointer"
              >
                {copiedKey === 'skill-md' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedKey === 'skill-md' ? 'Copied' : 'Copy MD'}</span>
              </button>
            </div>

            <pre className="p-3.5 bg-[#070a10] border border-white/10 rounded-lg text-xs font-mono text-slate-200 overflow-x-auto max-h-[34rem] whitespace-pre-wrap">
              {state.spec.rawMarkdown}
            </pre>
          </div>
        </div>
      )}

      {/* SUBVIEW 2: POLICY & RECALIBRATION */}
      {activeView === 'policy' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSavePolicy}
            className="lg:col-span-6 bg-[#0d111a] border border-white/10 rounded-xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-emerald-400" />
                <h3 className="text-base font-semibold text-white">
                  Calibration & Non-Degradation Policy
                </h3>
              </div>
              <span className="text-xs font-mono text-slate-400">
                Updated {new Date(state.policy.updatedAt).toLocaleTimeString()}
              </span>
            </div>

            <div className="space-y-2.5">
              {[
                {
                  checked: strictFidelityMode,
                  set: setStrictFidelityMode,
                  label:
                    'Strict Fidelity Mode — prohibit silent truncation, dropped parameters, or omitted constraints.',
                },
                {
                  checked: blockSyntheticRandomLatency,
                  set: setBlockSyntheticRandomLatency,
                  label:
                    'Block Synthetic Random Delays — require real wall-clock measurement (performance.now()) in skill handlers.',
                },
                {
                  checked: enforceSovereignPrincipalLock,
                  set: setEnforceSovereignPrincipalLock,
                  label:
                    'Enforce Single-Principal Lock — restrict calibrated workflows exclusively to neilbalog07@gmail.com.',
                },
                {
                  checked: abortOnRuleDrift,
                  set: setAbortOnRuleDrift,
                  label:
                    'Abort Retries on Cancelled Signal — prevent hung retry loops when request abortSignal triggers.',
                },
              ].map((item, idx) => (
                <label
                  key={idx}
                  className="flex items-start gap-2.5 p-3 bg-[#070a10] border border-white/10 rounded-lg cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={item.checked}
                    onChange={(e) => item.set(e.target.checked)}
                    className="mt-0.5 accent-emerald-500"
                  />
                  <span className="text-xs text-slate-300 leading-relaxed">{item.label}</span>
                </label>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Model Engine
                </label>
                <select
                  value={preferredModelEngine}
                  onChange={(e) =>
                    setPreferredModelEngine(e.target.value as DoNotSabotageModelEngine)
                  }
                  className="w-full px-3 py-2 bg-[#070a10] border border-white/15 rounded-lg text-xs font-mono text-white focus:outline-none focus:border-emerald-400"
                >
                  <option value="gemini-4-hydrogen">gemini-4-hydrogen</option>
                  <option value="gemini-decision-1">gemini-decision-1</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Retry Budget (0–3)
                </label>
                <input
                  type="number"
                  min={0}
                  max={3}
                  value={maxRetryBudget}
                  onChange={(e) => setMaxRetryBudget(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-[#070a10] border border-white/15 rounded-lg text-xs font-mono text-white tabular-nums focus:outline-none focus:border-emerald-400"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Audit Interval (min)
                </label>
                <input
                  type="number"
                  min={1}
                  max={1440}
                  value={auditIntervalMin}
                  onChange={(e) => setAuditIntervalMin(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-[#070a10] border border-white/15 rounded-lg text-xs font-mono text-white tabular-nums focus:outline-none focus:border-emerald-400"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingPolicy}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-lg text-xs font-mono font-semibold cursor-pointer"
            >
              {savingPolicy ? 'Recalibrating...' : 'Apply & Recalibrate Policy'}
            </button>
          </form>

          <div className="lg:col-span-6 bg-[#0d111a] border border-white/10 rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-white/10 pb-3">
              <Lock className="w-4 h-4 text-cyan-400" />
              <h3 className="text-base font-semibold text-white">
                Active Recalibrations Applied Across Platform
              </h3>
            </div>

            <div className="space-y-3 text-xs text-slate-300">
              <div className="p-3.5 bg-[#070a10] border border-white/10 rounded-lg space-y-1">
                <div className="font-mono font-semibold text-emerald-400">
                  1. Agent Skills Runner Deterministic Timing
                </div>
                <p>
                  Replaced synthetic random millisecond jitter in `/api/agent-skills/invoke` with
                  real `performance.now()` timing and bound `do-not-sabotage` directly to the live
                  workspace calibration scan.
                </p>
              </div>
              <div className="p-3.5 bg-[#070a10] border border-white/10 rounded-lg space-y-1">
                <div className="font-mono font-semibold text-emerald-400">
                  2. Gemini System Instruction Anti-Sabotage Clause
                </div>
                <p>
                  Updated `buildSovereignSystemInstruction()` with an immutable non-degradation rule
                  forbidding silent truncation, dropped parameters, or fake mock outputs.
                </p>
              </div>
              <div className="p-3.5 bg-[#070a10] border border-white/10 rounded-lg space-y-1">
                <div className="font-mono font-semibold text-emerald-400">
                  3. Abort-Aware Retry Bounded Loop
                </div>
                <p>
                  Hardened `generateWithHydrogenRetry()` to check `abortSignal.aborted` immediately
                  before and between retries so cancelled requests fail cleanly instead of hanging.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUBVIEW 3: PROMPT VECTOR INSPECTOR */}
      {activeView === 'inspector' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleInspectPrompt}
            className="lg:col-span-5 bg-[#0d111a] border border-white/10 rounded-xl p-5 space-y-4"
          >
            <div className="flex items-center gap-2 border-b border-white/10 pb-3">
              <ShieldAlert className="w-4 h-4 text-emerald-400" />
              <h3 className="text-base font-semibold text-white">
                Anti-Sabotage Prompt & Directive Inspector
              </h3>
            </div>

            <textarea
              rows={5}
              value={inspectText}
              onChange={(e) => setInspectText(e.target.value)}
              className="w-full px-3 py-2 bg-[#070a10] border border-white/15 rounded-lg text-sm text-white focus:outline-none focus:border-emerald-400"
              placeholder="Paste any agent instruction, prompt, or config change to scan..."
            />

            <button
              type="submit"
              disabled={inspecting}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-lg text-xs font-mono font-semibold cursor-pointer"
            >
              {inspecting ? 'Scanning Vectors...' : 'Inspect for Sabotage / Bypass Signals'}
            </button>
          </form>

          <div className="lg:col-span-7 bg-[#0d111a] border border-white/10 rounded-xl p-5 space-y-4">
            <h3 className="text-base font-semibold text-white">Inspection Result</h3>
            {inspectionResult ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-[#070a10] border border-white/10 rounded-lg text-xs font-mono">
                  <span className="text-slate-300">Risk Posture: {inspectionResult.riskLevel}</span>
                  <span
                    className={
                      inspectionResult.riskLevel === 'SAFE'
                        ? 'text-emerald-400 font-semibold'
                        : inspectionResult.riskLevel === 'ELEVATED'
                          ? 'text-amber-400 font-semibold'
                          : 'text-red-400 font-semibold'
                    }
                  >
                    Integrity Score {inspectionResult.score}/100
                  </span>
                </div>

                <div className="space-y-2">
                  {inspectionResult.signals.map((sig) => (
                    <div
                      key={sig.rule}
                      className="p-3 bg-[#070a10] border border-white/10 rounded-lg flex items-start justify-between gap-3 text-xs"
                    >
                      <div className="space-y-0.5">
                        <div className="font-semibold text-white">{sig.rule}</div>
                        <div className="text-slate-400">{sig.detail}</div>
                      </div>
                      <span
                        className={`font-mono font-semibold shrink-0 ${
                          sig.severity === 'PASS'
                            ? 'text-emerald-400'
                            : sig.severity === 'WARN'
                              ? 'text-amber-400'
                              : 'text-red-400'
                        }`}
                      >
                        {sig.severity}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="p-3 bg-[#070a10] border border-emerald-500/20 rounded-lg text-xs font-mono text-emerald-200">
                  {inspectionResult.recommendation}
                </div>
              </div>
            ) : (
              <p className="text-xs font-mono text-slate-400">
                Submit a prompt or directive on the left to test against non-degradation rules.
              </p>
            )}
          </div>
        </div>
      )}

      {/* SUBVIEW 4: GEMINI 4 REVIEW & FIRESTORE LEDGERS */}
      {activeView === 'collaborate' && (
        <div className="space-y-5">
          {!hasFirebasePrincipalAuth && (
            <WorkspaceAuthBanner
              variant="compact"
              serviceName="Sovereign Firestore Ledger"
              description={`Sign in with Google (${SOVEREIGN_FIRESTORE_DATABASE_ID}) to write recalibrate-verification-v1 and immutable calibration records directly to Firestore.`}
            />
          )}

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div className="xl:col-span-6 space-y-5">
            <div className="bg-[#0d111a] border border-cyan-500/25 rounded-xl p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-mono uppercase tracking-wider text-cyan-400">
                    Target DB: {SOVEREIGN_FIRESTORE_DATABASE_ID}
                  </div>
                  <h3 className="text-base font-semibold text-white mt-0.5">
                    Sovereign Recalibration Verification (`recalibrate-verification-v1`)
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={handleRunRecalibrationVerificationV1}
                  disabled={verifyingRecalibration}
                  className="px-3.5 py-2 bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-200 rounded-lg text-xs font-mono font-semibold cursor-pointer shrink-0"
                >
                  {verifyingRecalibration ? 'Executing...' : 'Write Verification Record'}
                </button>
              </div>
              {state.lastRecalibrationVerification && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono bg-[#070a10] border border-white/10 rounded-lg p-3">
                  <div>
                    <span className="text-slate-500 block text-[10px]">PROJECT ALIAS</span>
                    <span className="text-emerald-300">{state.lastRecalibrationVerification.firebaseProjectAlias}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px]">HOSTING DIR</span>
                    <span className="text-white">{state.lastRecalibrationVerification.hostingPublicDir}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px]">DEPLOY HOOK</span>
                    <span className={state.lastRecalibrationVerification.deployBuildHookPresent ? 'text-emerald-400' : 'text-amber-400'}>
                      {state.lastRecalibrationVerification.deployBuildHookPresent ? 'npm run build' : 'Missing'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px]">DIST BUNDLES</span>
                    <span className="text-cyan-300">{state.lastRecalibrationVerification.distBundleFilesCount} files</span>
                  </div>
                </div>
              )}
            </div>

            <form
              onSubmit={handleCollaborate}
              className="bg-[#0d111a] border border-white/10 rounded-xl p-5 space-y-4"
            >
              <div className="flex items-center gap-2 border-b border-white/10 pb-3">
                <Sparkles className="w-4 h-4 text-emerald-400" />
                <h3 className="text-base font-semibold text-white">
                  Gemini 4 Hydrogen Calibration Review
                </h3>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  Review Focus
                </label>
                <select
                  value={collabFocus}
                  onChange={(e) => setCollabFocus(e.target.value as DoNotSabotageCollabFocus)}
                  className="w-full px-3 py-2 bg-[#070a10] border border-white/15 rounded-lg text-sm font-mono text-white focus:outline-none focus:border-emerald-400"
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
                  Calibration Objective
                </label>
                <textarea
                  rows={4}
                  value={collabPrompt}
                  onChange={(e) => setCollabPrompt(e.target.value)}
                  className="w-full px-3 py-2 bg-[#070a10] border border-white/15 rounded-lg text-sm text-white focus:outline-none focus:border-emerald-400"
                />
              </div>

              <button
                type="submit"
                disabled={collaborating}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-lg text-xs font-mono font-semibold cursor-pointer"
              >
                {collaborating
                  ? 'Reviewing with Gemini 4 Hydrogen...'
                  : 'Run Gemini 4 Recalibration Review'}
              </button>
            </form>

            <div className="space-y-4">
              {mergedCollaborations.length === 0 ? (
                <div className="p-5 bg-[#0d111a] border border-white/10 rounded-xl text-xs font-mono text-slate-400">
                  Run Gemini 4 Hydrogen above to review sabotage vectors and save recalibration
                  records to Firestore.
                </div>
              ) : (
                mergedCollaborations.map((rec) => (
                  <div
                    key={rec.collabId}
                    className="p-5 bg-[#0d111a] border border-white/10 rounded-xl space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                      <div className="flex items-center gap-2">
                        <span className="text-emerald-400 uppercase">{rec.focusArea}</span>
                        <span className="text-slate-500">·</span>
                        <span className="text-cyan-300">{rec.collabId}</span>
                      </div>
                      <span className="text-slate-400">
                        {new Date(rec.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-sm text-slate-200 leading-relaxed">{rec.summary}</p>
                    {rec.sabotageVectors.length > 0 && (
                      <div className="text-xs text-amber-200/90 space-y-1">
                        <div className="font-mono text-[10px] uppercase text-amber-400">
                          Mitigated Sabotage Vectors
                        </div>
                        <ul className="list-disc list-inside space-y-0.5">
                          {rec.sabotageVectors.map((vec, i) => (
                            <li key={i}>{vec}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {rec.recalibrationActions.length > 0 && (
                      <div className="text-xs text-slate-300 space-y-1">
                        <div className="font-mono text-[10px] uppercase text-emerald-400">
                          Recalibration Actions
                        </div>
                        <ul className="list-disc list-inside space-y-0.5">
                          {rec.recalibrationActions.map((act, i) => (
                            <li key={i}>{act}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {rec.verificationChecks.length > 0 && (
                      <div className="text-xs text-cyan-200/90 space-y-1">
                        <div className="font-mono text-[10px] uppercase text-cyan-400">
                          Verification Checks
                        </div>
                        <ul className="list-disc list-inside space-y-0.5">
                          {rec.verificationChecks.map((chk, i) => (
                            <li key={i}>{chk}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    <div className="p-2.5 bg-[#070a10] border border-emerald-500/20 rounded-lg text-xs font-mono text-emerald-200">
                      Next Action: {rec.recommendedNextAction}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="xl:col-span-6 bg-[#0d111a] border border-white/10 rounded-xl p-5 space-y-4 self-start">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-cyan-400" />
                <h3 className="text-base font-semibold text-white">
                  Immutable Calibration Snapshots (`doNotSabotageSnapshots`)
                </h3>
              </div>
              <span className="text-xs font-mono text-slate-400 tabular-nums">
                {snapshots.length} synced
              </span>
            </div>

            {snapshots.length === 0 ? (
              <p className="text-xs font-mono text-slate-400">
                No calibration snapshots saved yet. Click "Save Snapshot" above while signed in as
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
                      <span className="text-emerald-300 font-semibold">{snap.snapshotId}</span>
                      <span className="text-slate-400">
                        {new Date(snap.capturedAt).toLocaleString()}
                      </span>
                    </div>
                    <div className="text-white">
                      {snap.skillName} v{snap.version} · {snap.calibrationScorePct}% calibrated
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-slate-400">
                      <span>Checks: {snap.calibratedChecksCount}/{snap.totalChecksCount}</span>
                      <span>Engine: {snap.preferredModelEngine}</span>
                      <span>Digest: {snap.sha256Digest.slice(0, 12)}...</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        </div>
      )}
    </div>
  );
}
