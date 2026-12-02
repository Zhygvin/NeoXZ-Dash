import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle,
  Copy,
  ExternalLink,
  FileJson,
  Globe,
  Layers,
  Lock,
  Mail,
  RefreshCw,
  Save,
  ShieldCheck,
  Sparkles,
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
import { onAuthStateChanged } from 'firebase/auth';
import { auth, db, handleFirestoreError, isAuthorizedPrincipalUser, OperationType } from '../lib/firebase';
import type {
  EuLoginCollabFocus,
  EuLoginCollaborationRecord,
  EuLoginStateResponse,
} from '../types/euLogin';

interface FirestoreEuLoginProfileDoc {
  profileId: string;
  accountPortalUrl: string;
  submittedEmail: string;
  canonicalEmail: string;
  emailDiscrepancyDetected: boolean;
  accountHolder: string;
  organization: string;
  ecasVersion: string;
  sourceMode: 'LIVE_CAS_PROBE_VERIFIED' | 'CANONICAL_CATALOG_READY';
  httpStatus: number;
  casAliveStatus: number;
  latestLoginRequestId: string;
  synchronizedCount: number;
  sovereignChecksum: string;
  enforcedBy: string;
  lastProbedAt: string;
}

const COLLAB_FOCUS_OPTIONS: Array<{ id: EuLoginCollabFocus; label: string }> = [
  { id: 'eu_identity_reconciliation', label: 'Identity & Email Reconciliation' },
  { id: 'eidas_ai_act_compliance', label: 'eIDAS 2.0 & EU AI Act Alignment' },
  { id: 'eu_funding_tenders', label: 'EU Funding & Tenders (Horizon)' },
  { id: 'cross_platform_federation', label: 'ECAS Cross-Platform Federation' },
];

type EuSubView = 'account' | 'systems' | 'collaborate';

export const EuLoginTab: React.FC = () => {
  const [subView, setSubView] = useState<EuSubView>('account');
  const [state, setState] = useState<EuLoginStateResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [probing, setProbing] = useState(false);
  const [savingAccount, setSavingAccount] = useState(false);
  const [syncingAll, setSyncingAll] = useState(false);
  const [syncingSystemId, setSyncingSystemId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // Editable draft fields
  const [submittedEmailDraft, setSubmittedEmailDraft] = useState('');
  const [accountHolderDraft, setAccountHolderDraft] = useState('');
  const [organizationDraft, setOrganizationDraft] = useState('');

  // Firestore synced records
  const [firestoreProfile, setFirestoreProfile] = useState<FirestoreEuLoginProfileDoc | null>(null);
  const [firestoreCollaborations, setFirestoreCollaborations] = useState<
    EuLoginCollaborationRecord[]
  >([]);

  // Gemini 4 Hydrogen Collaboration state
  const [collabFocus, setCollabFocus] = useState<EuLoginCollabFocus>('eu_identity_reconciliation');
  const [collabPrompt, setCollabPrompt] = useState(
    'Analyze integrating my European Commission EU Login (ECAS) account (webgate.ec.europa.eu/cas/userdata/myAccount.cgi) registered under neilbalog07@gmmail.com with NEOXZ Engineering systems, reconciling the email alias against neilbalog07@gmail.com and aligning with eIDAS 2.0, BSI C5:2020 GDPR, and the EU AI Act.'
  );
  const [collaborating, setCollaborating] = useState(false);
  const [collabError, setCollabError] = useState<string | null>(null);
  const [latestCollab, setLatestCollab] = useState<EuLoginCollaborationRecord | null>(null);

  const persistProfileToFirestore = async (nextState: EuLoginStateResponse) => {
    if (!isAuthorizedPrincipalUser(auth.currentUser)) return;
    const p = nextState.profile;
    const docPayload: FirestoreEuLoginProfileDoc = {
      profileId: p.profileId,
      accountPortalUrl: p.accountPortalUrl,
      submittedEmail: p.submittedEmail,
      canonicalEmail: p.canonicalEmail,
      emailDiscrepancyDetected: p.emailDiscrepancyDetected,
      accountHolder: p.accountHolder,
      organization: p.organization,
      ecasVersion: p.ecasVersion,
      sourceMode: p.sourceMode,
      httpStatus: p.httpStatus,
      casAliveStatus: p.casAliveStatus,
      latestLoginRequestId: p.latestLoginRequestId,
      synchronizedCount: nextState.synchronizedCount,
      sovereignChecksum: p.sovereignChecksum,
      enforcedBy: p.enforcedBy,
      lastProbedAt: p.lastProbedAt,
    };
    try {
      await setDoc(doc(db, 'euLoginProfiles', p.profileId), docPayload);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `euLoginProfiles/${p.profileId}`);
    }
  };

  const persistCollabToFirestore = async (record: EuLoginCollaborationRecord) => {
    if (!isAuthorizedPrincipalUser(auth.currentUser)) return;
    try {
      await setDoc(doc(db, 'euLoginCollaborations', record.collabId), {
        collabId: record.collabId,
        focusArea: record.focusArea,
        prompt: record.prompt.slice(0, 2048),
        summary: record.summary.slice(0, 4096),
        remediationSteps: record.remediationSteps.slice(0, 12),
        regulatoryAlignments: record.regulatoryAlignments.slice(0, 12),
        recommendedNextAction: record.recommendedNextAction.slice(0, 1024),
        model: record.model,
        sovereignChecksum: record.sovereignChecksum,
        enforcedBy: record.enforcedBy,
        createdAt: record.createdAt,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `euLoginCollaborations/${record.collabId}`);
    }
  };

  const loadState = async () => {
    try {
      setErrorBanner(null);
      const res = await fetch('/api/eu-login/state');
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to load EU Login state.');
      }
      const next: EuLoginStateResponse = data.state;
      setState(next);
      setSubmittedEmailDraft(next.profile.submittedEmail);
      setAccountHolderDraft(next.profile.accountHolder);
      setOrganizationDraft(next.profile.organization);
      if (next.collaborations.length > 0 && !latestCollab) {
        setLatestCollab(next.collaborations[0]);
      }
    } catch (err: any) {
      setErrorBanner(err?.message || 'Unable to connect to EU Login integration service.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadState();
  }, []);

  useEffect(() => {
    let unsubProfile: (() => void) | null = null;
    let unsubCollabs: (() => void) | null = null;

    const detachListeners = () => {
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }
      if (unsubCollabs) {
        unsubCollabs();
        unsubCollabs = null;
      }
    };

    const unsubAuth = onAuthStateChanged(auth, (firebaseUser) => {
      detachListeners();
      if (!isAuthorizedPrincipalUser(firebaseUser)) {
        setFirestoreProfile(null);
        setFirestoreCollaborations([]);
        return;
      }

      unsubProfile = onSnapshot(
        doc(db, 'euLoginProfiles', 'eu-login-ecas-neoxz'),
        (snap) => {
          setFirestoreProfile(snap.exists() ? (snap.data() as FirestoreEuLoginProfileDoc) : null);
        },
        (err) => {
          handleFirestoreError(err, OperationType.GET, 'euLoginProfiles/eu-login-ecas-neoxz');
        }
      );

      const collabQ = query(
        collection(db, 'euLoginCollaborations'),
        where('enforcedBy', '==', 'neilbalog07@gmail.com'),
        orderBy('createdAt', 'desc'),
        limit(10)
      );
      unsubCollabs = onSnapshot(
        collabQ,
        (snap) => {
          const list: EuLoginCollaborationRecord[] = [];
          snap.forEach((d) => list.push(d.data() as EuLoginCollaborationRecord));
          setFirestoreCollaborations(list);
        },
        (err) => {
          handleFirestoreError(err, OperationType.LIST, 'euLoginCollaborations');
        }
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
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
    } catch {
      setStatusNotice('Clipboard access unavailable in this browser context.');
    }
  };

  const handleProbePortal = async () => {
    setProbing(true);
    setErrorBanner(null);
    setStatusNotice(null);
    try {
      const res = await fetch('/api/eu-login/probe', { method: 'POST' });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to probe webgate.ec.europa.eu ECAS endpoint.');
      }
      setState(data.state);
      await persistProfileToFirestore(data.state);
      setStatusNotice(
        `Verified ECAS portal v${data.state.profile.ecasVersion} (HTTP ${data.state.profile.httpStatus} -> ${data.state.profile.casAliveStatus}) and synced to Firestore.`
      );
    } catch (err: any) {
      setErrorBanner(err?.message || 'EU Login CAS probe failed.');
    } finally {
      setProbing(false);
    }
  };

  const handleSaveEmailProfile = async (overrideEmail?: string) => {
    const emailToSave = (overrideEmail ?? submittedEmailDraft).trim();
    if (!emailToSave) return;
    setSavingAccount(true);
    setErrorBanner(null);
    setStatusNotice(null);
    try {
      const res = await fetch('/api/eu-login/account', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          submittedEmail: emailToSave,
          accountHolder: accountHolderDraft,
          organization: organizationDraft,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to update EU Login identity binding.');
      }
      setState(data.state);
      setSubmittedEmailDraft(data.state.profile.submittedEmail);
      await persistProfileToFirestore(data.state);
      setStatusNotice(`Saved EU Login identity (${data.state.profile.submittedEmail}) to server & Firestore.`);
    } catch (err: any) {
      setErrorBanner(err?.message || 'Account update failed.');
    } finally {
      setSavingAccount(false);
    }
  };

  const handleSyncSingleSystem = async (systemId: string) => {
    setSyncingSystemId(systemId);
    setErrorBanner(null);
    try {
      const res = await fetch(`/api/eu-login/systems/${encodeURIComponent(systemId)}/sync`, {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'System synchronization failed.');
      }
      setState(data.state);
      await persistProfileToFirestore(data.state);
      setStatusNotice(`Synchronized EU Login binding with ${data.updatedSystem.name}.`);
    } catch (err: any) {
      setErrorBanner(err?.message || 'Sync error.');
    } finally {
      setSyncingSystemId(null);
    }
  };

  const handleSyncAllSystems = async () => {
    setSyncingAll(true);
    setErrorBanner(null);
    try {
      const res = await fetch('/api/eu-login/sync-all', { method: 'POST' });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Bulk sync failed.');
      }
      setState(data.state);
      await persistProfileToFirestore(data.state);
      setStatusNotice(
        `Synchronized all ${data.state.integratedSystems.length} European Commission & NEOXZ systems.`
      );
    } catch (err: any) {
      setErrorBanner(err?.message || 'Bulk sync failed.');
    } finally {
      setSyncingAll(false);
    }
  };

  const handleRunCollaboration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!collabPrompt.trim()) return;
    setCollaborating(true);
    setCollabError(null);
    try {
      const res = await fetch('/api/eu-login/collaborate', {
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
      await persistCollabToFirestore(data.collaboration);
    } catch (err: any) {
      setCollabError(err?.message || 'Collaboration request failed.');
    } finally {
      setCollaborating(false);
    }
  };

  const handleExportJson = () => {
    if (!state) return;
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'neoxz-eu-login-ecas-profile.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="bg-[#0b111e] border border-white/10 rounded-xl p-8 flex items-center justify-center gap-3 text-sm font-mono text-gray-300">
        <RefreshCw className="w-4 h-4 text-sky-400 animate-spin" />
        <span>Loading European Commission EU Login (ECAS) integration state...</span>
      </div>
    );
  }

  if (!state) {
    return (
      <div className="bg-[#0b111e] border border-rose-500/30 rounded-xl p-6 space-y-3">
        <p className="text-sm font-medium text-rose-300">{errorBanner || 'EU Login state unavailable.'}</p>
        <button
          type="button"
          onClick={loadState}
          className="px-4 py-2 bg-white/10 hover:bg-white/15 text-white text-xs font-mono rounded-lg cursor-pointer"
        >
          Retry Load
        </button>
      </div>
    );
  }

  const p = state.profile;

  return (
    <div className="space-y-6">
      {/* Header Panel */}
      <div className="bg-[#0b111e] border border-white/10 rounded-xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-mono text-sky-400 uppercase tracking-wider">
              <Globe className="w-4 h-4" />
              <span>European Commission Authentication Service (ECAS)</span>
            </div>
            <h1 className="text-2xl font-semibold text-white tracking-tight">
              EU Login Account Integration &amp; Collaboration Hub
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-xs text-gray-400 font-mono">
              <span>Portal: webgate.ec.europa.eu/cas/userdata/myAccount.cgi</span>
              <span aria-hidden="true">·</span>
              <span>ECAS v{p.ecasVersion}</span>
              <span aria-hidden="true">·</span>
              <span>Locked Principal: {p.enforcedBy}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <a
              href={p.accountPortalUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 px-3.5 py-2 bg-sky-600/20 hover:bg-sky-600/30 border border-sky-500/40 text-sky-300 text-xs font-mono rounded-lg transition-colors"
            >
              <span>Open EU Login myAccount</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <button
              type="button"
              onClick={handleProbePortal}
              disabled={probing}
              className="flex items-center gap-2 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${probing ? 'animate-spin' : ''}`} />
              <span>{probing ? 'Probing ECAS...' : 'Live Probe & Sync'}</span>
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="flex items-center gap-2 px-3.5 py-2 bg-white/5 hover:bg-white/10 border border-white/15 text-gray-200 text-xs font-mono rounded-lg transition-colors cursor-pointer"
            >
              <FileJson className="w-3.5 h-3.5 text-amber-400" />
              <span>Export JSON</span>
            </button>
          </div>
        </div>

        {/* Summary KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-white/10">
          <div className="bg-black/30 border border-white/10 rounded-lg p-4">
            <div className="flex items-center justify-between text-xs text-gray-400 mb-1.5">
              <span>Submitted EU Login Email</span>
              <Mail className="w-4 h-4 text-sky-400" />
            </div>
            <div className="text-sm font-semibold text-white font-mono truncate">{p.submittedEmail}</div>
            <div className="text-xs text-gray-400 mt-1 font-mono">
              {p.emailDiscrepancyDetected ? 'Alias differs from @gmail.com' : 'Matches canonical principal'}
            </div>
          </div>

          <div className="bg-black/30 border border-white/10 rounded-lg p-4">
            <div className="flex items-center justify-between text-xs text-gray-400 mb-1.5">
              <span>ECAS Handshake Probe</span>
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-xl font-semibold text-white font-mono tabular-nums">
              HTTP {p.httpStatus} · {p.casAliveStatus}
            </div>
            <div className="text-xs text-gray-400 mt-1 font-mono">{p.sourceMode}</div>
          </div>

          <div className="bg-black/30 border border-white/10 rounded-lg p-4">
            <div className="flex items-center justify-between text-xs text-gray-400 mb-1.5">
              <span>Integrated EU &amp; NEOXZ Systems</span>
              <Layers className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="text-xl font-semibold text-white font-mono tabular-nums">
              {state.synchronizedCount} / {state.integratedSystems.length} Synced
            </div>
            <div className="text-xs text-gray-400 mt-1 font-mono">eIDAS · SEDIA · BSI C5 · GCP</div>
          </div>

          <div className="bg-black/30 border border-white/10 rounded-lg p-4">
            <div className="flex items-center justify-between text-xs text-gray-400 mb-1.5">
              <span>Firestore Ledger Record</span>
              <Lock className="w-4 h-4 text-indigo-400" />
            </div>
            <div className="text-sm font-semibold text-white font-mono truncate">
              {firestoreProfile ? 'Synced to Firestore' : 'Pending first Firestore save'}
            </div>
            <div className="text-xs text-gray-400 mt-1 font-mono truncate">
              Checksum: {p.sovereignChecksum.slice(0, 12)}...
            </div>
          </div>
        </div>

        {/* Sub-view Tabs */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10">
          {[
            { id: 'account', label: 'Account & CAS Diagnostics' },
            { id: 'systems', label: 'EU & Cross-Platform Sync' },
            { id: 'collaborate', label: 'Gemini 4 Hydrogen Collaborate' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubView(tab.id as EuSubView)}
              className={`px-3.5 py-2 rounded-lg text-xs font-mono font-medium transition-colors cursor-pointer border ${
                subView === tab.id
                  ? 'bg-sky-500/15 text-sky-300 border-sky-500/40'
                  : 'bg-white/5 text-gray-400 hover:text-white border-white/10 hover:bg-white/10'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Notifications */}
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

      {/* Email Typo / Reconciliation Notice */}
      {p.emailDiscrepancyDetected && (
        <div className="p-4 bg-amber-950/35 border border-amber-500/40 rounded-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs">
              <div className="font-semibold text-amber-200">
                Email Alias Discrepancy Flagged (@gmmail.com vs @gmail.com)
              </div>
              <p className="text-amber-100/80 leading-relaxed">{p.emailDiscrepancyNote}</p>
            </div>
          </div>
          <button
            type="button"
            disabled={savingAccount}
            onClick={() => handleSaveEmailProfile(p.canonicalEmail)}
            className="px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-black font-mono text-xs font-bold rounded-lg transition-colors cursor-pointer shrink-0 disabled:opacity-50"
          >
            Reconcile to {p.canonicalEmail}
          </button>
        </div>
      )}

      {/* SUBVIEW 1: ACCOUNT & LIVE CAS DIAGNOSTICS */}
      {subView === 'account' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Identity Reconciliation Form */}
          <div className="bg-[#0b111e] border border-white/10 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-semibold text-white">EU Login Identity &amp; Principal Binding</h2>
            <p className="text-xs text-gray-400 leading-relaxed">
              Manage the ingested EU Login (<code className="font-mono text-gray-200">myAccount.cgi</code>) email alias
              bound to Sovereign Principal <code className="font-mono text-emerald-300">{p.canonicalEmail}</code>.
            </p>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-mono text-gray-400 mb-1">
                  EU Login Email / Alias
                </label>
                <input
                  type="email"
                  value={submittedEmailDraft}
                  onChange={(e) => setSubmittedEmailDraft(e.target.value)}
                  className="w-full bg-black/50 border border-white/15 rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-sky-500/60"
                />
              </div>
              <div>
                <label className="block text-xs font-mono text-gray-400 mb-1">Account Holder</label>
                <input
                  type="text"
                  value={accountHolderDraft}
                  onChange={(e) => setAccountHolderDraft(e.target.value)}
                  className="w-full bg-black/50 border border-white/15 rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-sky-500/60"
                />
              </div>
              <div>
                <label className="block text-xs font-mono text-gray-400 mb-1">Organization</label>
                <input
                  type="text"
                  value={organizationDraft}
                  onChange={(e) => setOrganizationDraft(e.target.value)}
                  className="w-full bg-black/50 border border-white/15 rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-sky-500/60"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <button
                type="button"
                disabled={savingAccount}
                onClick={() => handleSaveEmailProfile()}
                className="flex items-center gap-2 px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white text-xs font-mono font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingAccount ? 'Saving...' : 'Save & Persist to Firestore'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleCopy('portal', p.accountPortalUrl)}
                className="flex items-center gap-1.5 px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/15 text-gray-200 text-xs font-mono rounded-lg cursor-pointer"
              >
                {copiedKey === 'portal' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'portal' ? 'URL Copied' : 'Copy Portal URL'}</span>
              </button>
            </div>
          </div>

          {/* Live ECAS Security & CAS Telemetry */}
          <div className="bg-[#0b111e] border border-white/10 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-semibold text-white">ECAS Central Authentication Diagnostics</h2>
            <p className="text-xs text-gray-400 leading-relaxed">
              European Commission ECAS enforces <code className="font-mono text-gray-200">X-Frame-Options: DENY</code>{' '}
              and <code className="font-mono text-gray-200">frame-ancestors &apos;none&apos;</code>, preventing iframe
              embedding and ensuring personal account edits happen strictly inside your official ECAS browser session.
            </p>

            <div className="space-y-2.5 text-xs font-mono">
              {[
                { label: 'Target Endpoint', value: p.accountPortalUrl },
                { label: 'Redirect CAS Endpoint', value: p.casLoginEndpoint },
                { label: 'Latest loginRequestId', value: p.latestLoginRequestId },
                { label: 'ECAS Build Release', value: `v${p.ecasVersion} (${p.casAliveStatus} Alive)` },
                { label: 'X-Frame-Options / COOP', value: `${p.securityHeaders.xFrameOptions} · ${p.securityHeaders.coop}` },
                { label: 'Last Verified Probe', value: new Date(p.lastProbedAt).toLocaleString() },
              ].map((row) => (
                <div
                  key={row.label}
                  className="p-2.5 bg-black/30 border border-white/10 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-1"
                >
                  <span className="text-gray-400">{row.label}</span>
                  <span className="text-gray-100 truncate max-w-md">{row.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SUBVIEW 2: EU & CROSS-PLATFORM INTEROPERABILITY */}
      {subView === 'systems' && (
        <div className="bg-[#0b111e] border border-white/10 rounded-xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-white">
                European Commission &amp; NEOXZ Cross-Platform Synchronizations
              </h2>
              <p className="text-xs text-gray-400 mt-0.5">
                Bind EU Login (<span className="font-mono text-gray-200">{p.submittedEmail}</span>) readiness across
                European Commission gateways and NEOXZ infrastructure.
              </p>
            </div>
            <button
              type="button"
              disabled={syncingAll}
              onClick={handleSyncAllSystems}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-50 shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncingAll ? 'animate-spin' : ''}`} />
              <span>{syncingAll ? 'Synchronizing All...' : 'Synchronize All Systems'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {state.integratedSystems.map((sys) => (
              <div
                key={sys.systemId}
                className="p-4 bg-black/30 border border-white/10 rounded-lg space-y-2.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-mono text-gray-400">{sys.category} · {sys.domain}</div>
                    <h3 className="text-sm font-semibold text-white mt-0.5">{sys.name}</h3>
                  </div>
                  <span
                    className={`text-[11px] font-mono font-semibold ${
                      sys.syncStatus === 'SYNCHRONIZED' ? 'text-emerald-400' : 'text-amber-300'
                    }`}
                  >
                    {sys.syncStatus}
                  </span>
                </div>
                <p className="text-xs text-gray-400">{sys.bindingTarget}</p>
                <div className="flex items-center justify-between pt-2 border-t border-white/5 text-[11px] font-mono">
                  <span className="text-gray-500">
                    Synced: {new Date(sys.lastSyncedAt).toLocaleTimeString()}
                  </span>
                  <button
                    type="button"
                    disabled={syncingSystemId === sys.systemId}
                    onClick={() => handleSyncSingleSystem(sys.systemId)}
                    className="px-2.5 py-1 bg-white/5 hover:bg-white/10 border border-white/15 text-sky-300 rounded cursor-pointer disabled:opacity-50"
                  >
                    {syncingSystemId === sys.systemId ? 'Syncing...' : 'Sync Binding'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUBVIEW 3: GEMINI 4 HYDROGEN COLLABORATE */}
      {subView === 'collaborate' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-[#0b111e] border border-white/10 rounded-xl p-6 space-y-5">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-sky-400" />
              <h2 className="text-base font-semibold text-white">
                Gemini 4 Hydrogen — EU Digital Strategy Collaborator
              </h2>
            </div>

            <form onSubmit={handleRunCollaboration} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-mono text-gray-400 mb-1.5">Focus Track</label>
                  <select
                    value={collabFocus}
                    onChange={(e) => setCollabFocus(e.target.value as EuLoginCollabFocus)}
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
                    <span>{collaborating ? 'Collaborating...' : 'Synthesize EU Plan'}</span>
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
                    <div className="font-mono text-emerald-400 uppercase">Actionable Steps</div>
                    <ul className="space-y-1 text-gray-300 list-disc pl-4">
                      {latestCollab.remediationSteps.map((s, idx) => (
                        <li key={idx}>{s}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="space-y-1.5">
                    <div className="font-mono text-cyan-400 uppercase">Regulatory Alignments</div>
                    <ul className="space-y-1 text-gray-300 list-disc pl-4">
                      {latestCollab.regulatoryAlignments.map((s, idx) => (
                        <li key={idx}>{s}</li>
                      ))}
                    </ul>
                  </div>
                </div>
                <div className="p-3 bg-emerald-950/30 border border-emerald-500/30 rounded text-xs font-mono text-emerald-300">
                  Recommended Next Action: {latestCollab.recommendedNextAction}
                </div>
              </div>
            )}
          </div>

          {/* Firestore History */}
          <div className="bg-[#0b111e] border border-white/10 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-semibold text-white">Firestore EU Collaboration Log</h2>
            <p className="text-xs text-gray-400">
              Immutable collaboration records stored in{' '}
              <code className="font-mono text-gray-200">euLoginCollaborations</code>.
            </p>
            <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
              {firestoreCollaborations.length > 0 ? (
                firestoreCollaborations.map((c) => (
                  <button
                    key={c.collabId}
                    type="button"
                    onClick={() => setLatestCollab(c)}
                    className="w-full text-left p-3 bg-black/30 hover:bg-black/45 border border-white/10 rounded-lg space-y-1 text-xs cursor-pointer transition-colors"
                  >
                    <div className="font-mono text-sky-300">{c.focusArea}</div>
                    <p className="text-gray-300 line-clamp-2">{c.summary}</p>
                    <div className="font-mono text-[11px] text-gray-500">
                      {new Date(c.createdAt).toLocaleString()}
                    </div>
                  </button>
                ))
              ) : (
                <div className="p-4 bg-black/20 border border-white/5 rounded-lg text-xs text-gray-400 font-mono">
                  Run a Gemini 4 Hydrogen collaboration synthesis to archive a snapshot here.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EuLoginTab;
