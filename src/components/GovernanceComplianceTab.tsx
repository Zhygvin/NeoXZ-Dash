import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle,
  Cloud,
  Copy,
  Download,
  ExternalLink,
  FileCode,
  FileJson,
  FileSpreadsheet,
  Globe,
  Layers,
  Lock,
  RefreshCw,
  Save,
  Search,
  Server,
  Shield,
  ShieldCheck,
  Sparkles,
  Terminal,
} from 'lucide-react';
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
  ActiveAssistLifecycleState,
  ActiveAssistPillar,
  ActiveAssistRecommendation,
  BsiC5ComplianceStatus,
  GovernanceCollabFocus,
  GovernanceCollaborationRecord,
  GovernanceComplianceStateResponse,
  HecvatControlStatus,
} from '../types/governanceCompliance';

type SubViewId = 'hosting' | 'hecvat' | 'active_assist' | 'bsi_c5' | 'collaborate';

interface FirestoreGovernanceSnapshot {
  snapshotId: string;
  projectId: string;
  hecvatVerifiedCount: number;
  hecvatTotalCount: number;
  activeAssistOpenCount: number;
  activeAssistSavingsUsd: number;
  bsiC5ImplementedCount: number;
  bsiC5TotalCriteria: number;
  hostingSkillsCount: number;
  hostingBuildReady: boolean;
  sovereignChecksum: string;
  enforcedBy: string;
  capturedAt: string;
}

interface FirestoreActiveAssistAction {
  actionId: string;
  recId: string;
  pillar: ActiveAssistPillar;
  priority: 'P1' | 'P2' | 'P3' | 'P4';
  title: string;
  resourceTarget: string;
  lifecycleState: ActiveAssistLifecycleState;
  estimatedMonthlySavingsUsd: number;
  enforcedBy: string;
  updatedAt: string;
}

const SUB_VIEWS: Array<{ id: SubViewId; label: string }> = [
  { id: 'hosting', label: 'Firebase Hosting & Skills' },
  { id: 'hecvat', label: 'HECVAT 4 (HECVQT)' },
  { id: 'active_assist', label: 'Active Assist' },
  { id: 'bsi_c5', label: 'BSI C5:2020' },
  { id: 'collaborate', label: 'Gemini 4 Collaborate' },
];

const ACTIVE_ASSIST_PILLARS: Array<'ALL' | ActiveAssistPillar> = [
  'ALL',
  'IAM',
  'SECURITY',
  'COST',
  'PERFORMANCE',
  'RELIABILITY',
  'SUSTAINABILITY',
];

const COLLAB_FOCUS_OPTIONS: Array<{ id: GovernanceCollabFocus; label: string }> = [
  { id: 'all', label: 'Unified Multi-Framework Posture' },
  { id: 'firebase_hosting', label: 'Firebase Hosting & Agent Skills' },
  { id: 'hecvat', label: 'EDUCAUSE HECVAT 4 / HECVQT' },
  { id: 'active_assist', label: 'Google Cloud Active Assist' },
  { id: 'bsi_c5', label: 'BSI C5:2020 (Type 1 / Type 2)' },
];

function downloadBlob(filename: string, mimeType: string, content: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function escapeCsvCell(value: string | number): string {
  const raw = String(value ?? '');
  if (/[",\n]/.test(raw)) {
    return `"${raw.replace(/"/g, '""')}"`;
  }
  return raw;
}

export const GovernanceComplianceTab: React.FC = () => {
  const [subView, setSubView] = useState<SubViewId>('hosting');
  const [state, setState] = useState<GovernanceComplianceStateResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [probing, setProbing] = useState(false);
  const [savingSnapshot, setSavingSnapshot] = useState(false);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // Filters
  const [hecvatSearch, setHecvatSearch] = useState('');
  const [pillarFilter, setPillarFilter] = useState<'ALL' | ActiveAssistPillar>('ALL');
  const [bsiSearch, setBsiSearch] = useState('');
  const [bsiStatusFilter, setBsiStatusFilter] = useState<'ALL' | BsiC5ComplianceStatus>('ALL');

  // Firestore synced records
  const [snapshots, setSnapshots] = useState<FirestoreGovernanceSnapshot[]>([]);
  const [persistedAssistActions, setPersistedAssistActions] = useState<Record<string, FirestoreActiveAssistAction>>({});

  // Gemini 4 Hydrogen Collaborate state
  const [collabFocus, setCollabFocus] = useState<GovernanceCollabFocus>('all');
  const [collabPrompt, setCollabPrompt] = useState(
    'Synthesize a unified execution roadmap across Firebase Hosting deployment for neoxz-core-alpha-v16-pro, HECVAT 4 (HECVQT) Accessibility/AI attestation, Active Assist Cost & Index recommendations, and BSI C5:2020 Type 2 operational readiness.'
  );
  const [collaborating, setCollaborating] = useState(false);
  const [collabError, setCollabError] = useState<string | null>(null);
  const [latestCollab, setLatestCollab] = useState<GovernanceCollaborationRecord | null>(null);

  const loadState = async () => {
    try {
      setErrorBanner(null);
      const res = await fetch('/api/governance/state');
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to load compliance & hosting posture.');
      }
      setState(data.state);
      if (data.state?.collaborations?.length > 0 && !latestCollab) {
        setLatestCollab(data.state.collaborations[0]);
      }
    } catch (err: any) {
      setErrorBanner(err?.message || 'Unable to reach Governance & Compliance service.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadState();
  }, []);

  // Real-time Firestore subscriptions (Principal-locked)
  useEffect(() => {
    if (!auth.currentUser) return;

    const snapQ = query(
      collection(db, 'governanceComplianceSnapshots'),
      where('enforcedBy', '==', 'neilbalog07@gmail.com'),
      orderBy('capturedAt', 'desc'),
      limit(10)
    );
    const unsubSnaps = onSnapshot(
      snapQ,
      (snap) => {
        const list: FirestoreGovernanceSnapshot[] = [];
        snap.forEach((d) => list.push(d.data() as FirestoreGovernanceSnapshot));
        setSnapshots(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'governanceComplianceSnapshots');
      }
    );

    const actionsQ = query(
      collection(db, 'activeAssistActions'),
      where('enforcedBy', '==', 'neilbalog07@gmail.com'),
      limit(50)
    );
    const unsubActions = onSnapshot(
      actionsQ,
      (snap) => {
        const map: Record<string, FirestoreActiveAssistAction> = {};
        snap.forEach((d) => {
          const item = d.data() as FirestoreActiveAssistAction;
          map[item.recId] = item;
        });
        setPersistedAssistActions(map);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'activeAssistActions');
      }
    );

    return () => {
      unsubSnaps();
      unsubActions();
    };
  }, []);

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
    } catch {
      setStatusNotice('Clipboard access unavailable in this browser context.');
    }
  };

  const handleProbeSources = async () => {
    setProbing(true);
    setErrorBanner(null);
    setStatusNotice(null);
    try {
      const res = await fetch('/api/governance/probe-sources', { method: 'POST' });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to probe live compliance sources.');
      }
      setState(data.state);
      setStatusNotice(
        `Source probe completed: BSI C5:2020 (${data.state.bsiC5.probeStatus.sourceMode}), ${data.state.hosting.installedSkillsCount} Agent Skills verified.`
      );
    } catch (err: any) {
      setErrorBanner(err?.message || 'Probe failed.');
    } finally {
      setProbing(false);
    }
  };

  const handleSaveSnapshotToFirestore = async () => {
    if (!state || !auth.currentUser) {
      setErrorBanner('Sign in with Sovereign Principal credentials before persisting snapshots.');
      return;
    }
    setSavingSnapshot(true);
    setErrorBanner(null);
    setStatusNotice(null);
    const snapshotId = `gov-snap-${Date.now().toString(36)}`;
    const payload: FirestoreGovernanceSnapshot = {
      snapshotId,
      projectId: state.projectId,
      hecvatVerifiedCount: state.hecvat.verifiedCount,
      hecvatTotalCount: state.hecvat.totalCount,
      activeAssistOpenCount: state.activeAssist.activeCount,
      activeAssistSavingsUsd: state.activeAssist.potentialMonthlySavingsUsd,
      bsiC5ImplementedCount: state.bsiC5.implementedDomainsCount,
      bsiC5TotalCriteria: state.bsiC5.totalBasicCriteria,
      hostingSkillsCount: state.hosting.installedSkillsCount,
      hostingBuildReady: state.hosting.hasDistBuild && state.hosting.hasFirebaseJson,
      sovereignChecksum: state.sovereignChecksum,
      enforcedBy: state.enforcedBy,
      capturedAt: new Date().toISOString(),
    };
    try {
      await setDoc(doc(db, 'governanceComplianceSnapshots', snapshotId), payload);
      setStatusNotice(`Saved compliance & hosting snapshot ${snapshotId} to Firestore.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `governanceComplianceSnapshots/${snapshotId}`);
    } finally {
      setSavingSnapshot(false);
    }
  };

  const handleUpdateHecvatStatus = async (controlId: string, status: HecvatControlStatus) => {
    setBusyItemId(controlId);
    setErrorBanner(null);
    try {
      const res = await fetch(`/api/governance/hecvat/${encodeURIComponent(controlId)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to update HECVAT control.');
      }
      setState(data.state);
      setStatusNotice(`HECVAT 4 / HECVQT control ${controlId} updated to ${status}.`);
    } catch (err: any) {
      setErrorBanner(err?.message || 'Control update failed.');
    } finally {
      setBusyItemId(null);
    }
  };

  const handleTransitionActiveAssist = async (
    rec: ActiveAssistRecommendation,
    lifecycleState: ActiveAssistLifecycleState
  ) => {
    setBusyItemId(rec.recId);
    setErrorBanner(null);
    try {
      const res = await fetch(`/api/governance/active-assist/${encodeURIComponent(rec.recId)}/state`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lifecycleState }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to update recommendation lifecycle.');
      }
      setState(data.state);

      if (auth.currentUser) {
        const actionId = rec.recId.toLowerCase();
        const docPayload: FirestoreActiveAssistAction = {
          actionId,
          recId: rec.recId,
          pillar: rec.pillar,
          priority: rec.priority,
          title: rec.title.slice(0, 256),
          resourceTarget: rec.resourceTarget.slice(0, 512),
          lifecycleState,
          estimatedMonthlySavingsUsd: rec.estimatedMonthlySavingsUsd,
          enforcedBy: state?.enforcedBy || 'neilbalog07@gmail.com',
          updatedAt: data.updatedRecommendation.updatedAt,
        };
        try {
          await setDoc(doc(db, 'activeAssistActions', actionId), docPayload);
        } catch (fsErr) {
          handleFirestoreError(fsErr, OperationType.WRITE, `activeAssistActions/${actionId}`);
        }
      }

      setStatusNotice(`Active Assist ${rec.recId} transitioned to ${lifecycleState}.`);
    } catch (err: any) {
      setErrorBanner(err?.message || 'Active Assist transition failed.');
    } finally {
      setBusyItemId(null);
    }
  };

  const handleUpdateBsiDomain = async (
    domainCode: string,
    status: BsiC5ComplianceStatus,
    auditTypeReadiness?: 'TYPE_1_DESIGN' | 'TYPE_2_OPERATIONAL'
  ) => {
    setBusyItemId(domainCode);
    setErrorBanner(null);
    try {
      const res = await fetch(`/api/governance/bsi-c5/${encodeURIComponent(domainCode)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, auditTypeReadiness }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to update BSI C5:2020 domain.');
      }
      setState(data.state);
      setStatusNotice(`BSI C5:2020 domain ${domainCode} updated to ${status}.`);
    } catch (err: any) {
      setErrorBanner(err?.message || 'BSI C5 update failed.');
    } finally {
      setBusyItemId(null);
    }
  };

  const handleRunCollaboration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!collabPrompt.trim()) return;
    setCollaborating(true);
    setCollabError(null);
    try {
      const res = await fetch('/api/governance/collaborate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          focusArea: collabFocus,
          prompt: collabPrompt.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Gemini 4 Hydrogen collaboration failed.');
      }
      setState(data.state);
      setLatestCollab(data.collaboration);
    } catch (err: any) {
      setCollabError(err?.message || 'Collaboration failed.');
    } finally {
      setCollaborating(false);
    }
  };

  const filteredHecvat = useMemo(() => {
    if (!state) return [];
    const q = hecvatSearch.trim().toLowerCase();
    if (!q) return state.hecvat.controls;
    return state.hecvat.controls.filter(
      (c) =>
        c.controlId.toLowerCase().includes(q) ||
        c.domainName.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.neoxzEvidence.toLowerCase().includes(q)
    );
  }, [state, hecvatSearch]);

  const effectiveRecommendations = useMemo(() => {
    if (!state) return [];
    const merged = state.activeAssist.recommendations.map((rec) => {
      const persisted = persistedAssistActions[rec.recId];
      return persisted
        ? {
            ...rec,
            lifecycleState: persisted.lifecycleState,
            updatedAt: persisted.updatedAt,
          }
        : rec;
    });
    if (pillarFilter === 'ALL') return merged;
    return merged.filter((r) => r.pillar === pillarFilter);
  }, [state, persistedAssistActions, pillarFilter]);

  const filteredBsiDomains = useMemo(() => {
    if (!state) return [];
    const q = bsiSearch.trim().toLowerCase();
    return state.bsiC5.domains.filter((d) => {
      if (bsiStatusFilter !== 'ALL' && d.status !== bsiStatusFilter) return false;
      if (!q) return true;
      return (
        d.domainCode.toLowerCase().includes(q) ||
        d.domainName.toLowerCase().includes(q) ||
        d.iso27001Mapping.toLowerCase().includes(q) ||
        d.neoxzControlImplementation.toLowerCase().includes(q)
      );
    });
  }, [state, bsiSearch, bsiStatusFilter]);

  const handleExportFullJson = () => {
    if (!state) return;
    downloadBlob(
      `neoxz-governance-compliance-${state.projectId}.json`,
      'application/json;charset=utf-8',
      JSON.stringify(state, null, 2)
    );
  };

  const handleExportBsiCsv = () => {
    if (!state) return;
    const headers = [
      'Domain Code',
      'Domain Name',
      'Basic Criteria',
      'ISO 27001 Mapping',
      'HECVAT 4 Mapping',
      'Audit Readiness',
      'Status',
      'NEOXZ Control Implementation',
    ];
    const rows = state.bsiC5.domains.map((d) =>
      [
        d.domainCode,
        d.domainName,
        d.basicCriteriaCount,
        d.iso27001Mapping,
        d.hecvatMapping,
        d.auditTypeReadiness,
        d.status,
        d.neoxzControlImplementation,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
    downloadBlob(
      `neoxz-bsi-c5-2020-matrix.csv`,
      'text/csv;charset=utf-8',
      [headers.join(','), ...rows].join('\n')
    );
  };

  const handleExportHecvatCsv = () => {
    if (!state) return;
    const headers = [
      'Control ID',
      'Domain',
      'Criteria Ref',
      'Title',
      'Status',
      'Requirement Summary',
      'NEOXZ Evidence',
    ];
    const rows = state.hecvat.controls.map((c) =>
      [
        c.controlId,
        c.domainName,
        c.criteriaRef,
        c.title,
        c.status,
        c.requirementSummary,
        c.neoxzEvidence,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
    downloadBlob(
      `neoxz-hecvat4-hecvqt-assessment.csv`,
      'text/csv;charset=utf-8',
      [headers.join(','), ...rows].join('\n')
    );
  };

  if (loading) {
    return (
      <div className="bg-[#0b111e] border border-white/10 rounded-xl p-8 flex items-center justify-center gap-3 text-sm font-mono text-gray-300">
        <RefreshCw className="w-4 h-4 text-emerald-400 animate-spin" />
        <span>Loading Firebase Hosting, HECVAT 4, Active Assist &amp; BSI C5:2020 posture...</span>
      </div>
    );
  }

  if (!state) {
    return (
      <div className="bg-[#0b111e] border border-rose-500/30 rounded-xl p-6 space-y-3">
        <p className="text-sm font-medium text-rose-300">{errorBanner || 'State unavailable.'}</p>
        <button
          type="button"
          onClick={loadState}
          className="px-4 py-2 bg-white/10 hover:bg-white/15 text-white text-xs font-mono rounded-lg cursor-pointer"
        >
          Retry Sync
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Executive Header */}
      <div className="bg-[#0b111e] border border-white/10 rounded-xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-mono text-emerald-400 uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4" />
              <span>Unified Cloud Hosting &amp; Regulatory Governance</span>
            </div>
            <h1 className="text-2xl font-semibold text-white tracking-tight">
              Firebase Hosting, HECVAT 4 (HECVQT), Active Assist &amp; BSI C5:2020
            </h1>
            <p className="text-sm text-gray-400 max-w-3xl">
              Single-principal control matrix for <span className="font-mono text-gray-200">{state.projectId}</span>{' '}
              locked to <span className="font-mono text-emerald-300">{state.enforcedBy}</span>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleProbeSources}
              disabled={probing}
              className="flex items-center gap-2 px-3.5 py-2 bg-white/5 hover:bg-white/10 border border-white/15 text-gray-100 text-xs font-mono rounded-lg transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-cyan-400 ${probing ? 'animate-spin' : ''}`} />
              <span>{probing ? 'Probing...' : 'Probe Sources'}</span>
            </button>
            <button
              type="button"
              onClick={handleSaveSnapshotToFirestore}
              disabled={savingSnapshot}
              className="flex items-center gap-2 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{savingSnapshot ? 'Saving...' : 'Save Snapshot'}</span>
            </button>
            <button
              type="button"
              onClick={handleExportFullJson}
              className="flex items-center gap-2 px-3.5 py-2 bg-white/5 hover:bg-white/10 border border-white/15 text-gray-100 text-xs font-mono rounded-lg transition-colors cursor-pointer"
            >
              <FileJson className="w-3.5 h-3.5 text-amber-400" />
              <span>Export JSON</span>
            </button>
          </div>
        </div>

        {/* 4 Summary Metric Cards (Clean SaaS Hierarchy) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-white/10">
          <div className="bg-black/30 border border-white/10 rounded-lg p-4">
            <div className="flex items-center justify-between text-xs text-gray-400 mb-1.5">
              <span>Firebase Hosting &amp; Skills</span>
              <Cloud className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-xl font-semibold text-white font-mono tabular-nums">
              {state.hosting.installedSkillsCount} Skills
            </div>
            <div className="text-xs text-gray-400 mt-1 font-mono">
              {state.hosting.hasDistBuild ? 'dist/ bundle ready' : 'Run npm run build for dist/'}
            </div>
          </div>

          <div className="bg-black/30 border border-white/10 rounded-lg p-4">
            <div className="flex items-center justify-between text-xs text-gray-400 mb-1.5">
              <span>HECVAT 4 (HECVQT)</span>
              <Shield className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="text-xl font-semibold text-white font-mono tabular-nums">
              {state.hecvat.verifiedCount} / {state.hecvat.totalCount} Verified
            </div>
            <div className="text-xs text-gray-400 mt-1 font-mono">
              6 Domains incl. AI &amp; WCAG AA
            </div>
          </div>

          <div className="bg-black/30 border border-white/10 rounded-lg p-4">
            <div className="flex items-center justify-between text-xs text-gray-400 mb-1.5">
              <span>Active Assist</span>
              <Sparkles className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-xl font-semibold text-white font-mono tabular-nums">
              {state.activeAssist.activeCount} Open · ${state.activeAssist.potentialMonthlySavingsUsd.toFixed(2)}/mo
            </div>
            <div className="text-xs text-gray-400 mt-1 font-mono">
              {state.activeAssist.claimedOrSucceededCount} Claimed/Succeeded
            </div>
          </div>

          <div className="bg-black/30 border border-white/10 rounded-lg p-4">
            <div className="flex items-center justify-between text-xs text-gray-400 mb-1.5">
              <span>BSI C5:2020 Catalogue</span>
              <Lock className="w-4 h-4 text-indigo-400" />
            </div>
            <div className="text-xl font-semibold text-white font-mono tabular-nums">
              {state.bsiC5.implementedDomainsCount} / {state.bsiC5.domains.length} Domains
            </div>
            <div className="text-xs text-gray-400 mt-1 font-mono">
              {state.bsiC5.totalBasicCriteria} Basic Criteria (ISAE 3000)
            </div>
          </div>
        </div>

        {/* Sub-view Switcher */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10">
          {SUB_VIEWS.map((view) => (
            <button
              key={view.id}
              type="button"
              onClick={() => setSubView(view.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-mono font-medium transition-colors cursor-pointer border ${
                subView === view.id
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                  : 'bg-white/5 text-gray-400 hover:text-white border-white/10 hover:bg-white/10'
              }`}
            >
              {view.label}
            </button>
          ))}
        </div>
      </div>

      {/* Feedback banners */}
      {errorBanner && (
        <div className="p-3.5 bg-rose-950/50 border border-rose-500/40 rounded-lg text-xs font-mono text-rose-200">
          {errorBanner}
        </div>
      )}
      {statusNotice && (
        <div className="p-3.5 bg-emerald-950/50 border border-emerald-500/40 rounded-lg text-xs font-mono text-emerald-200 flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{statusNotice}</span>
        </div>
      )}

      {/* VIEW 1: FIREBASE HOSTING & AGENT SKILLS */}
      {subView === 'hosting' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-[#0b111e] border border-white/10 rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Server className="w-4 h-4 text-amber-400" />
                <h2 className="text-base font-semibold text-white">
                  Firebase Hosting Configuration &amp; Deployment Pipeline
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={state.hosting.hostingTargets.primaryWebAppUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-mono text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
                >
                  <span>{state.hosting.hostingTargets.primaryWebAppUrl}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <a
                  href={state.hosting.hostingTargets.cloudflareAlternateUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-mono text-orange-300 hover:text-orange-200 flex items-center gap-1 px-2 py-0.5 rounded bg-orange-500/10 border border-orange-500/30"
                  title="Cloudflare Pages Alternate for neoxz.com (Going Live)"
                >
                  <span>Alt: neoxz-engineering-inc.pages.dev</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs font-mono">
              {[
                { label: 'firebase.json', ok: state.hosting.hasFirebaseJson, detail: `public: "${state.hosting.publicDirectory}"` },
                { label: '.firebaserc', ok: state.hosting.hasFirebaserc, detail: state.hosting.projectId },
                { label: 'firestore.rules', ok: state.hosting.hasFirestoreRules, detail: 'Deployed via Sovereign Rules' },
                { label: 'firestore.indexes.json', ok: state.hosting.hasFirestoreIndexes, detail: 'Composite queries indexed' },
                { label: 'dist/index.html Build', ok: state.hosting.hasDistBuild, detail: state.hosting.hasDistBuild ? 'Compiled Vite SPA' : 'Pending Vite Build' },
                { label: 'firebase/agent-skills', ok: state.hosting.installedSkillsCount >= 14, detail: `${state.hosting.installedSkillsCount} skills synced` },
              ].map((item) => (
                <div key={item.label} className="p-3 bg-black/30 border border-white/10 rounded-lg space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-200 font-semibold">{item.label}</span>
                    <span className={item.ok ? 'text-emerald-400' : 'text-amber-400'}>
                      {item.ok ? 'READY' : 'PENDING'}
                    </span>
                  </div>
                  <div className="text-[11px] text-gray-400 truncate">{item.detail}</div>
                </div>
              ))}
            </div>

            <div className="space-y-3 pt-2 border-t border-white/10">
              <div className="flex items-center gap-2 text-xs font-mono text-gray-300 uppercase">
                <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                <span>CLI Authentication &amp; Live Hosting Release Commands</span>
              </div>
              <p className="text-xs text-gray-400 leading-relaxed">
                This sandbox does not store interactive Firebase CLI user credentials for{' '}
                <span className="font-mono text-gray-200">{state.enforcedBy}</span>. After building{' '}
                <span className="font-mono text-gray-200">dist/</span>, run the commands below in an authenticated
                terminal to publish static assets to Firebase Hosting while Cloud Run continues serving{' '}
                <span className="font-mono text-gray-200">/api/*</span>.
              </p>

              {[
                { key: 'login', title: '1. Authenticate Firebase CLI', cmd: state.hosting.deployCommands.login },
                { key: 'deployHosting', title: '2. Build & Deploy Firebase Hosting', cmd: state.hosting.deployCommands.deployHosting },
                { key: 'previewChannel', title: '3. Or Deploy Staged Preview Channel', cmd: state.hosting.deployCommands.previewChannel },
              ].map((step) => (
                <div key={step.key} className="bg-black/50 border border-white/10 rounded-lg p-3 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono text-gray-400">{step.title}</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(step.key, step.cmd)}
                      className="text-[11px] font-mono text-cyan-400 hover:text-cyan-300 flex items-center gap-1 cursor-pointer"
                    >
                      {copiedKey === step.key ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedKey === step.key ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <code className="block text-xs font-mono text-emerald-300 break-all">{step.cmd}</code>
                </div>
              ))}
            </div>
          </div>

          {/* Installed Agent Skills Matrix */}
          <div className="bg-[#0b111e] border border-white/10 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileCode className="w-4 h-4 text-cyan-400" />
                <h2 className="text-base font-semibold text-white">Installed Firebase Skills</h2>
              </div>
              <span className="text-xs font-mono text-gray-400 tabular-nums">
                {state.hosting.installedSkillsCount} Active
              </span>
            </div>
            <p className="text-xs text-gray-400">
              Synchronized via <code className="text-gray-200 font-mono">npx skills add firebase/agent-skills</code> and
              updated via <code className="text-gray-200 font-mono">skills-lock.json</code>.
            </p>
            <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
              {state.hosting.installedSkills.map((skill) => (
                <div
                  key={skill.name}
                  className="p-2.5 bg-black/30 border border-white/10 rounded-lg flex items-center justify-between text-xs"
                >
                  <span className="font-mono text-gray-200 truncate">{skill.name}</span>
                  <span className="font-mono text-[11px] text-emerald-400 shrink-0 ml-2">
                    {skill.source}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: EDUCAUSE HECVAT 4 (HECVQT) */}
      {subView === 'hecvat' && (
        <div className="bg-[#0b111e] border border-white/10 rounded-xl p-6 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-white">
                {state.hecvat.frameworkName}
              </h2>
              <p className="text-xs text-gray-400 mt-0.5">
                {state.hecvat.edition} ({state.hecvat.issuer}) · Aliases indexed: {state.hecvat.aliases.join(', ')}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={hecvatSearch}
                  onChange={(e) => setHecvatSearch(e.target.value)}
                  placeholder="Filter controls or evidence..."
                  className="bg-black/40 border border-white/15 rounded-lg pl-8 pr-3 py-1.5 text-xs font-mono text-white placeholder-gray-500 focus:outline-none focus:border-cyan-500/60"
                />
              </div>
              <button
                type="button"
                onClick={handleExportHecvatCsv}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/15 text-gray-200 text-xs font-mono rounded-lg cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {filteredHecvat.map((ctrl) => (
              <div
                key={ctrl.controlId}
                className="p-4 bg-black/30 border border-white/10 rounded-lg space-y-2.5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-xs font-semibold text-cyan-400">{ctrl.controlId}</span>
                    <span className="text-xs text-gray-500">·</span>
                    <span className="text-xs font-mono text-gray-300">{ctrl.criteriaRef}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {(['VERIFIED', 'IN_PROGRESS', 'PLANNED'] as HecvatControlStatus[]).map((st) => (
                      <button
                        key={st}
                        type="button"
                        disabled={busyItemId === ctrl.controlId}
                        onClick={() => handleUpdateHecvatStatus(ctrl.controlId, st)}
                        className={`px-2.5 py-1 rounded text-[11px] font-mono transition-colors cursor-pointer border ${
                          ctrl.status === st
                            ? st === 'VERIFIED'
                              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                              : st === 'IN_PROGRESS'
                              ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                              : 'bg-gray-500/20 text-gray-200 border-gray-500/40'
                            : 'bg-white/5 text-gray-400 border-white/10 hover:text-white'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
                <h3 className="text-sm font-medium text-white">{ctrl.title}</h3>
                <p className="text-xs text-gray-400">{ctrl.requirementSummary}</p>
                <div className="p-2.5 bg-white/[0.03] border border-white/5 rounded text-xs font-mono text-emerald-300/90">
                  Evidence: {ctrl.neoxzEvidence}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* VIEW 3: GOOGLE CLOUD ACTIVE ASSIST */}
      {subView === 'active_assist' && (
        <div className="bg-[#0b111e] border border-white/10 rounded-xl p-6 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-white">
                Google Cloud Active Assist Recommendations
              </h2>
              <p className="text-xs text-gray-400 mt-0.5">
                Recommender feed synchronized for project{' '}
                <span className="font-mono text-gray-200">{state.activeAssist.projectId}</span> with live Firestore
                action persistence.
              </p>
            </div>
            <a
              href={state.activeAssist.consoleUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 px-3.5 py-2 bg-cyan-600/20 hover:bg-cyan-600/30 border border-cyan-500/40 text-cyan-300 text-xs font-mono rounded-lg shrink-0"
            >
              <span>Open Cloud Console Active Assist</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          {/* Pillar filter bar */}
          <div className="flex flex-wrap items-center gap-2">
            {ACTIVE_ASSIST_PILLARS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPillarFilter(p)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono border cursor-pointer transition-colors ${
                  pillarFilter === p
                    ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                    : 'bg-white/5 text-gray-400 border-white/10 hover:text-white'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {effectiveRecommendations.map((rec) => (
              <div
                key={rec.recId}
                className="p-4 bg-black/30 border border-white/10 rounded-lg space-y-2.5"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                    <span className="text-white font-semibold">{rec.recId}</span>
                    <span className="text-cyan-400">{rec.pillar}</span>
                    <span className="text-amber-300">{rec.priority}</span>
                    <span className="text-gray-500">· {rec.region}</span>
                    {rec.estimatedMonthlySavingsUsd > 0 && (
                      <span className="text-emerald-400 tabular-nums">
                        Est. ${rec.estimatedMonthlySavingsUsd.toFixed(2)}/mo savings
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(['ACTIVE', 'CLAIMED', 'SUCCEEDED', 'DISMISSED'] as ActiveAssistLifecycleState[]).map(
                      (life) => (
                        <button
                          key={life}
                          type="button"
                          disabled={busyItemId === rec.recId}
                          onClick={() => handleTransitionActiveAssist(rec, life)}
                          className={`px-2.5 py-1 rounded text-[11px] font-mono border cursor-pointer transition-colors ${
                            rec.lifecycleState === life
                              ? life === 'SUCCEEDED'
                                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                : life === 'CLAIMED'
                                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                                : life === 'ACTIVE'
                                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                                : 'bg-gray-500/20 text-gray-300 border-gray-500/40'
                              : 'bg-white/5 text-gray-400 border-white/10 hover:text-white'
                          }`}
                        >
                          {life}
                        </button>
                      )
                    )}
                  </div>
                </div>
                <h3 className="text-sm font-medium text-white">{rec.title}</h3>
                <p className="text-xs text-gray-400">{rec.description}</p>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 text-[11px] font-mono text-gray-400">
                  <span className="truncate">Target: {rec.resourceTarget}</span>
                  <span className="text-emerald-300 shrink-0">{rec.impactSummary}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* VIEW 4: BSI C5:2020 */}
      {subView === 'bsi_c5' && (
        <div className="bg-[#0b111e] border border-white/10 rounded-xl p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-white">{state.bsiC5.catalogName}</h2>
              <p className="text-xs text-gray-400 mt-0.5">
                {state.bsiC5.edition} · {state.bsiC5.issuer} · Probe:{' '}
                <span className="font-mono text-cyan-300">{state.bsiC5.probeStatus.sourceMode}</span>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={state.bsiC5.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/15 text-cyan-300 text-xs font-mono rounded-lg"
              >
                <span>BSI Portal</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <button
                type="button"
                onClick={handleExportBsiCsv}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/15 text-gray-200 text-xs font-mono rounded-lg cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-emerald-400" />
                <span>Export Matrix CSV</span>
              </button>
            </div>
          </div>

          {/* Search & Status Filters */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-3.5 h-3.5 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={bsiSearch}
                onChange={(e) => setBsiSearch(e.target.value)}
                placeholder="Search 17 domains, ISO 27001 mappings, or NEOXZ controls..."
                className="w-full bg-black/40 border border-white/15 rounded-lg pl-8 pr-3 py-1.5 text-xs font-mono text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500/60"
              />
            </div>
            <div className="flex items-center gap-1.5">
              {(['ALL', 'IMPLEMENTED', 'PARTIAL', 'IN_REVIEW'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setBsiStatusFilter(st)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-mono border cursor-pointer ${
                    bsiStatusFilter === st
                      ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40'
                      : 'bg-white/5 text-gray-400 border-white/10 hover:text-white'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-[11px] font-mono uppercase text-gray-400">
                  <th className="py-3 pr-4">Domain</th>
                  <th className="py-3 pr-4">Criteria</th>
                  <th className="py-3 pr-4">Mappings</th>
                  <th className="py-3 pr-4">NEOXZ Implementation</th>
                  <th className="py-3 pr-4">Audit</th>
                  <th className="py-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-xs">
                {filteredBsiDomains.map((dom) => (
                  <tr key={dom.domainCode} className="hover:bg-white/[0.02]">
                    <td className="py-3 pr-4 align-top">
                      <div className="font-mono font-semibold text-indigo-300">{dom.domainCode}</div>
                      <div className="text-gray-200 mt-0.5">{dom.domainName}</div>
                    </td>
                    <td className="py-3 pr-4 align-top font-mono text-gray-300 tabular-nums">
                      {dom.basicCriteriaCount}
                    </td>
                    <td className="py-3 pr-4 align-top font-mono text-[11px] text-gray-400 space-y-0.5">
                      <div>ISO: {dom.iso27001Mapping}</div>
                      <div>{dom.hecvatMapping}</div>
                    </td>
                    <td className="py-3 pr-4 align-top text-gray-300 max-w-md">
                      {dom.neoxzControlImplementation}
                    </td>
                    <td className="py-3 pr-4 align-top">
                      <button
                        type="button"
                        disabled={busyItemId === dom.domainCode}
                        onClick={() =>
                          handleUpdateBsiDomain(
                            dom.domainCode,
                            dom.status,
                            dom.auditTypeReadiness === 'TYPE_2_OPERATIONAL'
                              ? 'TYPE_1_DESIGN'
                              : 'TYPE_2_OPERATIONAL'
                          )
                        }
                        className="px-2 py-1 rounded text-[11px] font-mono bg-white/5 hover:bg-white/10 border border-white/15 text-gray-200 cursor-pointer whitespace-nowrap"
                      >
                        {dom.auditTypeReadiness === 'TYPE_2_OPERATIONAL' ? 'Type 2' : 'Type 1'}
                      </button>
                    </td>
                    <td className="py-3 align-top text-right">
                      <div className="inline-flex items-center gap-1">
                        {(['IMPLEMENTED', 'PARTIAL', 'IN_REVIEW'] as BsiC5ComplianceStatus[]).map((st) => (
                          <button
                            key={st}
                            type="button"
                            disabled={busyItemId === dom.domainCode}
                            onClick={() => handleUpdateBsiDomain(dom.domainCode, st)}
                            className={`px-2 py-1 rounded text-[10px] font-mono border cursor-pointer ${
                              dom.status === st
                                ? st === 'IMPLEMENTED'
                                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                  : st === 'PARTIAL'
                                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                                  : 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                                : 'bg-white/5 text-gray-500 border-white/10 hover:text-gray-200'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 5: GEMINI 4 HYDROGEN COLLABORATE & FIRESTORE LEDGER */}
      {subView === 'collaborate' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-[#0b111e] border border-white/10 rounded-xl p-6 space-y-5">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-sky-400" />
              <h2 className="text-base font-semibold text-white">
                Gemini 4 Hydrogen Governance &amp; Hosting Collaborator
              </h2>
            </div>

            <form onSubmit={handleRunCollaboration} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-mono text-gray-400 mb-1.5">Focus Domain</label>
                  <select
                    value={collabFocus}
                    onChange={(e) => setCollabFocus(e.target.value as GovernanceCollabFocus)}
                    className="w-full bg-black/50 border border-white/15 rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-sky-500/60"
                  >
                    {COLLAB_FOCUS_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={collaborating || !collabPrompt.trim()}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white text-xs font-mono font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Sparkles className={`w-3.5 h-3.5 ${collaborating ? 'animate-spin' : ''}`} />
                    <span>{collaborating ? 'Synthesizing with Gemini 4 Hydrogen...' : 'Run Compliance Synthesis'}</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono text-gray-400 mb-1.5">
                  Collaboration Objective
                </label>
                <textarea
                  rows={3}
                  value={collabPrompt}
                  onChange={(e) => setCollabPrompt(e.target.value)}
                  className="w-full bg-black/50 border border-white/15 rounded-lg p-3 text-xs font-mono text-white focus:outline-none focus:border-sky-500/60"
                />
              </div>
            </form>

            {collabError && (
              <div className="p-3 bg-rose-950/50 border border-rose-500/40 rounded-lg text-xs font-mono text-rose-200">
                {collabError}
              </div>
            )}

            {latestCollab && (
              <div className="p-4 bg-black/40 border border-sky-500/30 rounded-lg space-y-4">
                <div className="flex items-center justify-between text-xs font-mono text-sky-300 border-b border-white/10 pb-2">
                  <span>{latestCollab.model} · {latestCollab.focusArea}</span>
                  <span className="text-gray-400">{new Date(latestCollab.createdAt).toLocaleString()}</span>
                </div>
                <p className="text-sm text-gray-200 leading-relaxed">{latestCollab.summary}</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="space-y-1.5">
                    <div className="font-mono text-emerald-400 uppercase">Remediation Steps</div>
                    <ul className="space-y-1 text-gray-300 list-disc pl-4">
                      {latestCollab.remediationSteps.map((s, idx) => (
                        <li key={idx}>{s}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="space-y-1.5">
                    <div className="font-mono text-cyan-400 uppercase">Cross-Framework Synergies</div>
                    <ul className="space-y-1 text-gray-300 list-disc pl-4">
                      {latestCollab.crossFrameworkSynergies.map((s, idx) => (
                        <li key={idx}>{s}</li>
                      ))}
                    </ul>
                  </div>
                </div>
                <div className="p-3 bg-emerald-950/30 border border-emerald-500/30 rounded text-xs font-mono text-emerald-300">
                  Priority Next Action: {latestCollab.recommendedPriorityAction}
                </div>
              </div>
            )}
          </div>

          {/* Firestore Audit Snapshot Stream */}
          <div className="bg-[#0b111e] border border-white/10 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-emerald-400" />
                <h2 className="text-base font-semibold text-white">Firestore Ledger Snapshots</h2>
              </div>
              <Globe className="w-4 h-4 text-gray-500" />
            </div>
            <p className="text-xs text-gray-400">
              Immutable posture checkpoints stored in{' '}
              <code className="font-mono text-gray-200">governanceComplianceSnapshots</code>.
            </p>
            <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
              {snapshots.length > 0 ? (
                snapshots.map((snap) => (
                  <div
                    key={snap.snapshotId}
                    className="p-3 bg-black/30 border border-white/10 rounded-lg space-y-1 text-xs font-mono"
                  >
                    <div className="flex items-center justify-between text-emerald-300">
                      <span>{snap.snapshotId}</span>
                      <span>{snap.hostingSkillsCount} skills</span>
                    </div>
                    <div className="text-gray-300 tabular-nums">
                      HECVAT {snap.hecvatVerifiedCount}/{snap.hecvatTotalCount} · BSI C5 {snap.bsiC5ImplementedCount}/17 · AA Open {snap.activeAssistOpenCount}
                    </div>
                    <div className="text-[11px] text-gray-500">
                      {new Date(snap.capturedAt).toLocaleString()}
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-4 bg-black/20 border border-white/5 rounded-lg text-xs text-gray-400 font-mono">
                  No snapshots captured yet. Click Save Snapshot above to record the current compliance posture.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GovernanceComplianceTab;
