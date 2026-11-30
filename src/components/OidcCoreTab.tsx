import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle,
  Copy,
  Database,
  ExternalLink,
  FileCode2,
  KeyRound,
  Lock,
  RefreshCw,
  Save,
  Search,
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
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  OidcClaimVerificationResult,
  OidcCollabFocus,
  OidcCollaborationRecord,
  OidcCoreStateResponse,
  OidcFlowId,
  OidcSigningAlgorithm,
  OidcSubjectType,
} from '../types/oidcCore';

interface OidcCoreTabProps {
  onNavigateToTab?: (tab: string) => void;
}

type OidcSubView = 'flows' | 'claims' | 'security' | 'collaborate';

interface FirestoreOidcSnapshotDoc {
  snapshotId: string;
  sourceUrl: string;
  title: string;
  sha256Digest: string;
  sourceMode: 'LIVE_SPEC_VERIFIED' | 'CANONICAL_CACHE';
  clientId: string;
  issuerUrl: string;
  preferredFlow: OidcFlowId;
  signingAlgorithm: OidcSigningAlgorithm;
  conformancePct: number;
  enabledFlowsCount: number;
  sovereignChecksum: string;
  enforcedBy: string;
  capturedAt: string;
}

const COLLAB_FOCUS_OPTIONS: Array<{ id: OidcCollabFocus; label: string }> = [
  { id: 'id_token_validation', label: 'ID Token Signature & Claims (§3.1.3.7)' },
  { id: 'authorization_code_pkce', label: 'Auth Code + PKCE & Nonce (§3.1 / §15.5)' },
  { id: 'claims_userinfo_privacy', label: 'Claims, UserInfo & Pairwise Sub (§5 / §8)' },
  { id: 'security_considerations', label: 'Threat Mitigations & TLS (§16 / §17)' },
];

const ALL_SCOPES = ['openid', 'profile', 'email', 'address', 'phone', 'offline_access'] as const;

export default function OidcCoreTab({ onNavigateToTab }: OidcCoreTabProps) {
  const [state, setState] = useState<OidcCoreStateResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [ingesting, setIngesting] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);
  const [verifyingClaims, setVerifyingClaims] = useState(false);
  const [collaborating, setCollaborating] = useState(false);
  const [persistingSnapshot, setPersistingSnapshot] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [activeView, setActiveView] = useState<OidcSubView>('flows');

  // RP Conformance editor state
  const [clientId, setClientId] = useState('neoxz-sovereign-rp-client');
  const [issuerUrl, setIssuerUrl] = useState('https://accounts.google.com');
  const [preferredFlow, setPreferredFlow] = useState<OidcFlowId>('code');
  const [signingAlgorithm, setSigningAlgorithm] = useState<OidcSigningAlgorithm>('RS256');
  const [subjectType, setSubjectType] = useState<OidcSubjectType>('pairwise');
  const [clockSkewToleranceSec, setClockSkewToleranceSec] = useState(60);
  const [pkceRequired, setPkceRequired] = useState(true);
  const [nonceRequired, setNonceRequired] = useState(true);
  const [stateRequired, setStateRequired] = useState(true);

  // Sample ID Token verifier state
  const [sampleSub, setSampleSub] = useState('110169484474386276334');
  const [sampleEmail, setSampleEmail] = useState('neilbalog07@gmail.com');
  const [sampleNonce, setSampleNonce] = useState('n-0S6_WzA2Mj_neoxz_nonce');
  const [sampleEmailVerified, setSampleEmailVerified] = useState(true);
  const [claimResult, setClaimResult] = useState<OidcClaimVerificationResult | null>(null);

  // Claims filter state
  const [scopeFilter, setScopeFilter] = useState<string>('ALL');
  const [claimSearch, setClaimSearch] = useState('');

  // Gemini collaboration state
  const [collabFocus, setCollabFocus] = useState<OidcCollabFocus>('id_token_validation');
  const [collabPrompt, setCollabPrompt] = useState(
    'Review our OpenID Connect Core 1.0 Authorization Code flow, strict iss/aud/nonce validation rules (§3.1.3.7), and alignment with EU Login (ECAS) and Firebase single-principal security rules.'
  );

  // Firestore synced history
  const [firestoreSnapshots, setFirestoreSnapshots] = useState<FirestoreOidcSnapshotDoc[]>([]);
  const [firestoreCollabs, setFirestoreCollabs] = useState<OidcCollaborationRecord[]>([]);

  const hydrateConfigFields = (nextState: OidcCoreStateResponse) => {
    setClientId(nextState.rpConfig.clientId);
    setIssuerUrl(nextState.rpConfig.issuerUrl);
    setPreferredFlow(nextState.rpConfig.preferredFlow);
    setSigningAlgorithm(nextState.rpConfig.signingAlgorithm);
    setSubjectType(nextState.rpConfig.subjectType);
    setClockSkewToleranceSec(nextState.rpConfig.clockSkewToleranceSec);
    setPkceRequired(nextState.rpConfig.pkceRequired);
    setNonceRequired(nextState.rpConfig.nonceRequired);
    setStateRequired(nextState.rpConfig.stateRequired);
  };

  const fetchState = async () => {
    try {
      setErrorMsg(null);
      const res = await fetch('/api/oidc-core/state');
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to load OpenID Connect Core 1.0 state.');
      }
      setState(data.state);
      hydrateConfigFields(data.state);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to load OpenID Connect Core 1.0 state.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchState();
  }, []);

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;

    const snapQuery = query(
      collection(db, 'oidcCoreSnapshots'),
      where('enforcedBy', '==', 'neilbalog07@gmail.com'),
      orderBy('capturedAt', 'desc'),
      limit(6)
    );
    const unsubSnap = onSnapshot(
      snapQuery,
      (snap) => {
        const rows = snap.docs.map((d) => d.data() as FirestoreOidcSnapshotDoc);
        setFirestoreSnapshots(rows);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'oidcCoreSnapshots');
      }
    );

    const collabQuery = query(
      collection(db, 'oidcCoreCollaborations'),
      where('enforcedBy', '==', 'neilbalog07@gmail.com'),
      orderBy('createdAt', 'desc'),
      limit(8)
    );
    const unsubCollab = onSnapshot(
      collabQuery,
      (snap) => {
        const rows = snap.docs.map((d) => d.data() as OidcCollaborationRecord);
        setFirestoreCollabs(rows);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'oidcCoreCollaborations');
      }
    );

    return () => {
      unsubSnap();
      unsubCollab();
    };
  }, []);

  const handleCopyText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      setErrorMsg('Clipboard access unavailable in this browser frame.');
    }
  };

  const handleLiveIngest = async () => {
    setIngesting(true);
    setErrorMsg(null);
    setStatusNotice(null);
    try {
      const res = await fetch('/api/oidc-core/ingest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceUrl: state?.spec.sourceUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'OpenID Connect Core 1.0 live ingestion failed.');
      }
      setState(data.state);
      hydrateConfigFields(data.state);
      setStatusNotice(
        `Verified ${data.spec.title} (${Math.round(data.spec.contentLengthBytes / 1024)} KB, ${data.spec.sectionCount} sections) via ${data.spec.sourceMode}.`
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'OpenID Connect Core 1.0 live ingestion failed.');
    } finally {
      setIngesting(false);
    }
  };

  const handleSaveRpConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    setErrorMsg(null);
    setStatusNotice(null);
    try {
      const res = await fetch('/api/oidc-core/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId,
          issuerUrl,
          preferredFlow,
          signingAlgorithm,
          subjectType,
          clockSkewToleranceSec,
          pkceRequired,
          nonceRequired,
          stateRequired,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to update Relying Party policy.');
      }
      setState(data.state);
      hydrateConfigFields(data.state);
      setStatusNotice(
        `Updated Relying Party policy (${data.rpConfig.preferredFlow}, ${data.rpConfig.signingAlgorithm}, ${data.rpConfig.subjectType} subject).`
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to update Relying Party policy.');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleToggleFlow = async (flowId: OidcFlowId) => {
    setErrorMsg(null);
    try {
      const res = await fetch('/api/oidc-core/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ toggleFlowId: flowId }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to toggle flow profile.');
      }
      setState(data.state);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to toggle flow profile.');
    }
  };

  const handleToggleScope = async (scope: string) => {
    setErrorMsg(null);
    try {
      const res = await fetch('/api/oidc-core/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ toggleScope: scope }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to update OIDC scopes.');
      }
      setState(data.state);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to update OIDC scopes.');
    }
  };

  const handleVerifyClaims = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerifyingClaims(true);
    setErrorMsg(null);
    try {
      const nowSec = Math.floor(Date.now() / 1000);
      const res = await fetch('/api/oidc-core/verify-claims', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          iss: issuerUrl,
          sub: sampleSub,
          aud: clientId,
          exp: nowSec + 3600,
          iat: nowSec - 5,
          nonce: sampleNonce,
          email: sampleEmail,
          email_verified: sampleEmailVerified,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to verify ID Token claims.');
      }
      setClaimResult(data.result);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to verify ID Token claims.');
    } finally {
      setVerifyingClaims(false);
    }
  };

  const handlePersistFirestoreSnapshot = async () => {
    if (!state) return;
    if (!auth.currentUser) {
      setErrorMsg('Sign in with Firebase Auth first to persist snapshots to Firestore.');
      return;
    }

    setPersistingSnapshot(true);
    setErrorMsg(null);
    setStatusNotice(null);
    const snapshotId = `oidc-snap-${Date.now().toString(36)}`;
    const payload: FirestoreOidcSnapshotDoc = {
      snapshotId,
      sourceUrl: state.spec.sourceUrl.slice(0, 512),
      title: state.spec.title.slice(0, 256),
      sha256Digest: state.spec.sha256Digest.slice(0, 128),
      sourceMode: state.spec.sourceMode,
      clientId: state.rpConfig.clientId.slice(0, 128),
      issuerUrl: state.rpConfig.issuerUrl.slice(0, 256),
      preferredFlow: state.rpConfig.preferredFlow,
      signingAlgorithm: state.rpConfig.signingAlgorithm,
      conformancePct: state.metrics.conformancePct,
      enabledFlowsCount: state.metrics.enabledFlowsCount,
      sovereignChecksum: state.spec.sovereignChecksum.slice(0, 128),
      enforcedBy: 'neilbalog07@gmail.com',
      capturedAt: new Date().toISOString(),
    };

    try {
      await setDoc(doc(db, 'oidcCoreSnapshots', snapshotId), payload);
      setStatusNotice(`Persisted immutable OpenID Connect Core snapshot ${snapshotId} to Firestore.`);
    } catch (err: any) {
      handleFirestoreError(err, OperationType.CREATE, `oidcCoreSnapshots/${snapshotId}`);
      setErrorMsg(err?.message || 'Failed to save snapshot to Firestore.');
    } finally {
      setPersistingSnapshot(false);
    }
  };

  const handleCollaborate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!collabPrompt.trim()) {
      setErrorMsg('Enter an architecture or security prompt before running collaboration.');
      return;
    }

    setCollaborating(true);
    setErrorMsg(null);
    setStatusNotice(null);

    try {
      const res = await fetch('/api/oidc-core/collaborate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          focusArea: collabFocus,
          prompt: collabPrompt.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Gemini 4 collaboration failed.');
      }
      setState(data.state);

      if (auth.currentUser && data.collaboration) {
        const c = data.collaboration as OidcCollaborationRecord;
        const firestoreDoc: OidcCollaborationRecord = {
          collabId: c.collabId.slice(0, 128),
          focusArea: c.focusArea,
          prompt: c.prompt.slice(0, 2048),
          summary: c.summary.slice(0, 4096),
          protocolSteps: c.protocolSteps.slice(0, 10).map((s) => s.slice(0, 480)),
          tokenValidationControls: c.tokenValidationControls
            .slice(0, 10)
            .map((s) => s.slice(0, 480)),
          privacySafeguards: c.privacySafeguards.slice(0, 10).map((s) => s.slice(0, 480)),
          recommendedNextAction: c.recommendedNextAction.slice(0, 1024),
          model: c.model.slice(0, 64),
          sovereignChecksum: c.sovereignChecksum.slice(0, 128),
          enforcedBy: 'neilbalog07@gmail.com',
          createdAt: c.createdAt,
        };
        await setDoc(doc(db, 'oidcCoreCollaborations', firestoreDoc.collabId), firestoreDoc).catch(
          (err) => {
            handleFirestoreError(
              err,
              OperationType.CREATE,
              `oidcCoreCollaborations/${firestoreDoc.collabId}`
            );
          }
        );
      }

      setStatusNotice(`Synthesized OpenID Connect Core 1.0 architecture plan via Gemini 4 Hydrogen.`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gemini 4 collaboration request failed.');
    } finally {
      setCollaborating(false);
    }
  };

  const filteredClaims = useMemo(() => {
    if (!state) return [];
    return state.claims.filter((c) => {
      const matchesScope = scopeFilter === 'ALL' || c.scope === scopeFilter;
      const q = claimSearch.trim().toLowerCase();
      const matchesSearch =
        !q ||
        c.claim.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.sectionRef.toLowerCase().includes(q);
      return matchesScope && matchesSearch;
    });
  }, [state, scopeFilter, claimSearch]);

  const mergedCollaborations = useMemo(() => {
    const serverList = state?.collaborations || [];
    const byId = new Map<string, OidcCollaborationRecord>();
    for (const item of serverList) byId.set(item.collabId, item);
    for (const item of firestoreCollabs) {
      if (!byId.has(item.collabId)) byId.set(item.collabId, item);
    }
    return Array.from(byId.values()).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
  }, [state?.collaborations, firestoreCollabs]);

  const isSafeExternalUrl = (url: string) => /^https:\/\/openid\.net\//i.test(url);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse p-6 bg-[#0d111a] border border-white/10 rounded-xl">
        <div className="h-7 w-80 bg-white/10 rounded" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((idx) => (
            <div key={idx} className="h-24 bg-white/5 border border-white/10 rounded-lg" />
          ))}
        </div>
        <div className="h-64 bg-white/5 border border-white/10 rounded-lg" />
      </div>
    );
  }

  if (!state) {
    return (
      <div className="p-8 bg-[#0d111a] border border-white/10 rounded-xl space-y-4">
        <div className="flex items-center gap-3 text-rose-400">
          <AlertTriangle className="w-5 h-5" />
          <h2 className="text-lg font-semibold text-white">
            OpenID Connect Core 1.0 Service Unavailable
          </h2>
        </div>
        <p className="text-sm text-slate-400">{errorMsg || 'Unable to load specification state.'}</p>
        <button
          onClick={() => void fetchState()}
          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium rounded-lg transition-colors cursor-pointer"
        >
          Retry Sync
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8 text-slate-200">
      {/* Header & Top Action Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-white/10">
        <div className="space-y-1.5 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span>OpenID Foundation</span>
            <span aria-hidden="true">·</span>
            <span>{state.spec.specVersion}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {state.spec.sourceMode === 'LIVE_SPEC_VERIFIED' ? 'Live Verified' : 'Canonical Cache'}
            </span>
          </div>
          <h1 className="text-2xl font-semibold text-white tracking-tight">
            {state.spec.title}
          </h1>
          <p className="text-sm text-slate-400 leading-relaxed">
            Identity layer built on OAuth 2.0 enabling Relying Parties to verify End-User identity via ID Tokens, Authorization Code / Hybrid flows, UserInfo claims, and strict security controls.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            onClick={() => void handleLiveIngest()}
            disabled={ingesting}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${ingesting ? 'animate-spin' : ''}`} />
            <span>{ingesting ? 'Verifying Spec...' : 'Verify Live Spec'}</span>
          </button>

          <button
            onClick={() => void handlePersistFirestoreSnapshot()}
            disabled={persistingSnapshot}
            className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 disabled:opacity-50 text-slate-200 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5 text-sky-400" />
            <span>{persistingSnapshot ? 'Saving...' : 'Save Snapshot'}</span>
          </button>

          {isSafeExternalUrl(state.spec.sourceUrl) && (
            <a
              href={state.spec.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <span>Open Spec</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>

      {/* Feedback Notices */}
      {errorMsg && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-lg flex items-center justify-between gap-3 text-sm text-rose-300">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button
            onClick={() => setErrorMsg(null)}
            className="text-xs text-rose-200 hover:text-white underline cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {statusNotice && (
        <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-lg flex items-center justify-between gap-3 text-sm text-emerald-300">
          <div className="flex items-center gap-2.5">
            <CheckCircle className="w-4 h-4 shrink-0" />
            <span>{statusNotice}</span>
          </div>
          <button
            onClick={() => setStatusNotice(null)}
            className="text-xs text-emerald-200 hover:text-white underline cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Primary KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="p-5 bg-[#0d111a] border border-white/10 rounded-xl space-y-1">
          <span className="text-xs text-slate-400">Zero-Trust OIDC Conformance</span>
          <div className="text-2xl font-semibold text-white font-mono tabular-nums">
            {state.metrics.conformancePct}%
          </div>
          <div className="text-xs text-emerald-400 font-mono tabular-nums">
            {state.metrics.requiredChecksPassed}/{state.metrics.totalRequiredChecks} mandatory gates
          </div>
        </div>

        <div className="p-5 bg-[#0d111a] border border-white/10 rounded-xl space-y-1">
          <span className="text-xs text-slate-400">Signing Algorithm & Subject</span>
          <div className="text-2xl font-semibold text-white font-mono tabular-nums">
            {state.rpConfig.signingAlgorithm} · {state.rpConfig.subjectType}
          </div>
          <div className="text-xs text-slate-400 font-mono tabular-nums">
            Skew tolerance {state.rpConfig.clockSkewToleranceSec}s (§3.1.3.7)
          </div>
        </div>

        <div className="p-5 bg-[#0d111a] border border-white/10 rounded-xl space-y-1">
          <span className="text-xs text-slate-400">Enforced Core Claims</span>
          <div className="text-2xl font-semibold text-white font-mono tabular-nums">
            {state.metrics.verifiedClaimsCount} / {state.claims.length}
          </div>
          <div className="text-xs text-sky-400 font-mono tabular-nums">
            {state.rpConfig.enabledScopes.length} active scopes
          </div>
        </div>

        <div className="p-5 bg-[#0d111a] border border-white/10 rounded-xl space-y-1">
          <span className="text-xs text-slate-400">Spec Size & Sections</span>
          <div className="text-2xl font-semibold text-white font-mono tabular-nums">
            {Math.round(state.spec.contentLengthBytes / 1024)} KB
          </div>
          <div className="text-xs text-slate-400 font-mono tabular-nums">
            {state.spec.sectionCount} normative sections · {state.metrics.activeEndpointsCount} endpoints
          </div>
        </div>
      </div>

      {/* Segmented Navigation Controls */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#0d111a] border border-white/10 rounded-xl w-fit">
        {[
          { id: 'flows' as OidcSubView, label: 'Flows & Token Verifier' },
          { id: 'claims' as OidcSubView, label: 'Claims & Endpoints' },
          { id: 'security' as OidcSubView, label: 'Security & Spec Provenance' },
          { id: 'collaborate' as OidcSubView, label: 'Gemini 4 Collaboration' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveView(tab.id)}
            className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === tab.id
                ? 'bg-emerald-600 text-white'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* VIEW 1: FLOWS, RP CONFIG & LIVE ID TOKEN CLAIMS VERIFIER */}
      {activeView === 'flows' && (
        <div className="space-y-8">
          {/* Flow Profiles Table */}
          <div className="p-6 bg-[#0d111a] border border-white/10 rounded-xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-white">
                  Section 3 · Authentication Flow Profiles
                </h2>
                <p className="text-xs text-slate-400">
                  Toggle supported response types aligned with NEOXZ Zero-Trust Relying Party policy.
                </p>
              </div>
              <span className="text-xs text-slate-400 font-mono tabular-nums">
                {state.metrics.enabledFlowsCount} of {state.metrics.totalFlowsCount} enabled
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/10 text-xs text-slate-400">
                    <th className="py-3 pr-4 font-medium">Flow Name</th>
                    <th className="py-3 px-4 font-medium">Section</th>
                    <th className="py-3 px-4 font-medium">response_type</th>
                    <th className="py-3 px-4 font-medium">Token Endpoint</th>
                    <th className="py-3 px-4 font-medium">Security Posture</th>
                    <th className="py-3 pl-4 text-right font-medium">State</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-sm">
                  {state.flows.map((flow) => (
                    <tr key={flow.flowId} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-3.5 pr-4">
                        <div className="font-medium text-white">{flow.name}</div>
                        <div className="text-xs text-slate-400 max-w-md">{flow.securityNotes}</div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-300 whitespace-nowrap">
                        {flow.sectionRef}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-sky-300">
                        {flow.responseTypes.join(', ')}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-300">
                        {flow.tokenEndpointUsed ? 'Back-channel TLS' : 'Front-channel / SIOP'}
                      </td>
                      <td className="py-3.5 px-4 text-xs">
                        {flow.recommendedForSovereign ? (
                          <span className="text-emerald-400 font-medium">Recommended</span>
                        ) : (
                          <span className="text-amber-400 font-medium">Restricted</span>
                        )}
                      </td>
                      <td className="py-3.5 pl-4 text-right">
                        <button
                          onClick={() => void handleToggleFlow(flow.flowId)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            flow.enabled
                              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25'
                              : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                          }`}
                        >
                          {flow.enabled ? 'Enabled' : 'Disabled'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 2-Column Split: RP Policy Editor + Live ID Token Claims Verifier + Chart */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-stretch">
            {/* Relying Party Policy Form */}
            <form
              onSubmit={handleSaveRpConfig}
              className="p-6 bg-[#0d111a] border border-white/10 rounded-xl space-y-5 flex flex-col justify-between"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-emerald-400" />
                    <h3 className="text-base font-semibold text-white">
                      Relying Party Policy Controls
                    </h3>
                  </div>
                  <span className="text-xs text-slate-400 font-mono">OAuth 2.0 / OIDC RP</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs text-slate-400">Client Identifier (client_id)</label>
                    <input
                      type="text"
                      value={clientId}
                      onChange={(e) => setClientId(e.target.value)}
                      className="w-full px-3 py-2 bg-[#070a10] border border-white/10 rounded-lg text-sm font-mono text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs text-slate-400">HTTPS Issuer URL (iss)</label>
                    <input
                      type="url"
                      value={issuerUrl}
                      onChange={(e) => setIssuerUrl(e.target.value)}
                      className="w-full px-3 py-2 bg-[#070a10] border border-white/10 rounded-lg text-sm font-mono text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs text-slate-400">Preferred Flow</label>
                    <select
                      value={preferredFlow}
                      onChange={(e) => setPreferredFlow(e.target.value as OidcFlowId)}
                      className="w-full px-3 py-2 bg-[#070a10] border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-emerald-500"
                    >
                      <option value="code">Authorization Code</option>
                      <option value="hybrid">Hybrid</option>
                      <option value="self_issued">Self-Issued OP</option>
                      <option value="implicit">Implicit</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs text-slate-400">JWS Signing Alg (§10.1)</label>
                    <select
                      value={signingAlgorithm}
                      onChange={(e) => setSigningAlgorithm(e.target.value as OidcSigningAlgorithm)}
                      className="w-full px-3 py-2 bg-[#070a10] border border-white/10 rounded-lg text-sm font-mono text-white focus:outline-none focus:border-emerald-500"
                    >
                      <option value="RS256">RS256</option>
                      <option value="ES256">ES256</option>
                      <option value="PS256">PS256</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs text-slate-400">Subject Type (§8)</label>
                    <select
                      value={subjectType}
                      onChange={(e) => setSubjectType(e.target.value as OidcSubjectType)}
                      className="w-full px-3 py-2 bg-[#070a10] border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-emerald-500"
                    >
                      <option value="pairwise">Pairwise</option>
                      <option value="public">Public</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                  <div className="space-y-1.5">
                    <label className="block text-xs text-slate-400">
                      Clock Skew Tolerance (0–300 sec)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={300}
                      value={clockSkewToleranceSec}
                      onChange={(e) => setClockSkewToleranceSec(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-[#070a10] border border-white/10 rounded-lg text-sm font-mono tabular-nums text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div className="space-y-2 pt-2">
                    <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={pkceRequired}
                        onChange={(e) => setPkceRequired(e.target.checked)}
                        className="rounded border-white/20 bg-[#070a10]"
                      />
                      <span>Require PKCE (S256) on Code Flow</span>
                    </label>
                    <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={nonceRequired}
                        onChange={(e) => setNonceRequired(e.target.checked)}
                        className="rounded border-white/20 bg-[#070a10]"
                      />
                      <span>Require Cryptographic Nonce (§15.5.2)</span>
                    </label>
                    <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={stateRequired}
                        onChange={(e) => setStateRequired(e.target.checked)}
                        className="rounded border-white/20 bg-[#070a10]"
                      />
                      <span>Require Anti-CSRF State Parameter</span>
                    </label>
                  </div>
                </div>

                {/* Scopes Toggle Row */}
                <div className="space-y-2 pt-2 border-t border-white/10">
                  <span className="block text-xs text-slate-400">Requested Scopes (§5.4)</span>
                  <div className="flex flex-wrap gap-2">
                    {ALL_SCOPES.map((scope) => {
                      const active = state.rpConfig.enabledScopes.includes(scope);
                      return (
                        <button
                          key={scope}
                          type="button"
                          onClick={() => void handleToggleScope(scope)}
                          className={`px-3 py-1.5 text-xs font-mono rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'bg-sky-500/15 border-sky-500/40 text-sky-300'
                              : 'bg-[#070a10] border-white/10 text-slate-400 hover:text-white'
                          }`}
                        >
                          {scope}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-white/10 flex items-center justify-between">
                <span className="text-xs text-slate-400 font-mono">
                  Updated {new Date(state.rpConfig.updatedAt).toLocaleTimeString()}
                </span>
                <button
                  type="submit"
                  disabled={savingConfig}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {savingConfig ? 'Saving Policy...' : 'Apply RP Policy'}
                </button>
              </div>
            </form>

            {/* Spec Coverage Chart + Live ID Token Claim Verifier */}
            <div className="space-y-6 flex flex-col justify-between">
              <div className="p-6 bg-[#0d111a] border border-white/10 rounded-xl space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-white">
                    Flow Hardening vs. Spec Coverage
                  </h3>
                  <span className="text-xs text-slate-400 font-mono">OIDC Core 1.0</span>
                </div>
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={state.flowCoverageSeries}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                      <XAxis dataKey="flow" stroke="#94a3b8" fontSize={11} />
                      <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={11} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0b111e',
                          borderColor: 'rgba(255,255,255,0.12)',
                          borderRadius: '8px',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="secHardening" name="NEOXZ Hardening %" fill="#10b981" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="specCoverage" name="Spec Coverage %" fill="#38bdf8" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Interactive Section 3.1.3.7 ID Token Claims Verifier */}
              <form
                onSubmit={handleVerifyClaims}
                className="p-6 bg-[#0d111a] border border-white/10 rounded-xl space-y-4"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <KeyRound className="w-4 h-4 text-sky-400" />
                    <h3 className="text-base font-semibold text-white">
                      ID Token Claims Verifier (§3.1.3.7)
                    </h3>
                  </div>
                  <button
                    type="submit"
                    disabled={verifyingClaims}
                    className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {verifyingClaims ? 'Verifying...' : 'Run Spec Check'}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={sampleSub}
                    onChange={(e) => setSampleSub(e.target.value)}
                    placeholder="sub claim"
                    className="px-3 py-1.5 bg-[#070a10] border border-white/10 rounded-lg text-xs font-mono text-white"
                  />
                  <input
                    type="email"
                    value={sampleEmail}
                    onChange={(e) => setSampleEmail(e.target.value)}
                    placeholder="email claim"
                    className="px-3 py-1.5 bg-[#070a10] border border-white/10 rounded-lg text-xs font-mono text-white"
                  />
                  <input
                    type="text"
                    value={sampleNonce}
                    onChange={(e) => setSampleNonce(e.target.value)}
                    placeholder="nonce claim"
                    className="px-3 py-1.5 bg-[#070a10] border border-white/10 rounded-lg text-xs font-mono text-white"
                  />
                </div>

                <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sampleEmailVerified}
                    onChange={(e) => setSampleEmailVerified(e.target.checked)}
                    className="rounded border-white/20 bg-[#070a10]"
                  />
                  <span>email_verified = true</span>
                </label>

                {claimResult && (
                  <div className="space-y-2 pt-2 border-t border-white/10">
                    <div className="flex items-center justify-between text-xs">
                      <span
                        className={`font-semibold ${
                          claimResult.valid ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {claimResult.valid
                          ? 'ID Token Passed All 7 Validation Rules'
                          : 'ID Token Rejected — Rule Failure Detected'}
                      </span>
                      <span className="font-mono text-slate-400">
                        {new Date(claimResult.checkedAt).toLocaleTimeString()}
                      </span>
                    </div>
                    <div className="divide-y divide-white/5 text-xs">
                      {claimResult.checks.map((chk) => (
                        <div key={chk.step} className="py-1.5 flex items-start justify-between gap-3">
                          <div>
                            <div className="text-slate-200 font-medium">{chk.step}</div>
                            <div className="text-slate-400">{chk.detail}</div>
                          </div>
                          <span
                            className={`font-mono shrink-0 ${
                              chk.passed ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {chk.passed ? 'PASS' : 'FAIL'} · {chk.sectionRef}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </form>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: CLAIMS & ENDPOINTS */}
      {activeView === 'claims' && (
        <div className="space-y-8">
          {/* Standard Claims Catalog */}
          <div className="p-6 bg-[#0d111a] border border-white/10 rounded-xl space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-white">
                  Section 5.1 · Standard Claims & Scope Mapping
                </h2>
                <p className="text-xs text-slate-400">
                  Filter standard identity claims by requested scope and PII sensitivity.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={claimSearch}
                    onChange={(e) => setClaimSearch(e.target.value)}
                    placeholder="Filter claims..."
                    className="pl-8 pr-3 py-1.5 bg-[#070a10] border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div className="flex items-center gap-1 p-1 bg-[#070a10] border border-white/10 rounded-lg">
                  {['ALL', 'openid', 'profile', 'email', 'address', 'phone'].map((sc) => (
                    <button
                      key={sc}
                      onClick={() => setScopeFilter(sc)}
                      className={`px-2.5 py-1 text-xs font-mono rounded transition-colors cursor-pointer whitespace-nowrap ${
                        scopeFilter === sc
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {sc}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/10 text-xs text-slate-400">
                    <th className="py-3 pr-4 font-medium">Claim Key</th>
                    <th className="py-3 px-4 font-medium">Scope</th>
                    <th className="py-3 px-4 font-medium">Type</th>
                    <th className="py-3 px-4 font-medium">Section</th>
                    <th className="py-3 px-4 font-medium">PII Risk</th>
                    <th className="py-3 pl-4 font-medium">Rule Enforcement</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-sm">
                  {filteredClaims.map((claim) => (
                    <tr key={claim.claim} className="hover:bg-white/[0.02]">
                      <td className="py-3 pr-4">
                        <div className="font-mono text-white font-medium">{claim.claim}</div>
                        <div className="text-xs text-slate-400 max-w-md">{claim.description}</div>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-sky-300">{claim.scope}</td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-300">{claim.valueType}</td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-400">{claim.sectionRef}</td>
                      <td className="py-3 px-4 text-xs">
                        <span
                          className={
                            claim.piiSensitivity === 'High'
                              ? 'text-amber-400 font-medium'
                              : claim.piiSensitivity === 'Medium'
                              ? 'text-sky-300'
                              : 'text-slate-400'
                          }
                        >
                          {claim.piiSensitivity}
                        </span>
                      </td>
                      <td className="py-3 pl-4 text-xs">
                        {claim.enforcedInRules ? (
                          <span className="text-emerald-400 font-medium">Enforced</span>
                        ) : (
                          <span className="text-slate-500">Optional</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Endpoints Cross-Integration Table */}
          <div className="p-6 bg-[#0d111a] border border-white/10 rounded-xl space-y-4">
            <div>
              <h2 className="text-base font-semibold text-white">
                Protocol Endpoints & NEOXZ Workspace Bindings
              </h2>
              <p className="text-xs text-slate-400">
                Direct integration links connecting OpenID Connect Core 1.0 endpoints with active NEOXZ modules.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/10 text-xs text-slate-400">
                    <th className="py-3 pr-4 font-medium">Endpoint</th>
                    <th className="py-3 px-4 font-medium">Section</th>
                    <th className="py-3 px-4 font-medium">Methods</th>
                    <th className="py-3 px-4 font-medium">Authentication Requirement</th>
                    <th className="py-3 pl-4 text-right font-medium">Integrated Workspace</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-sm">
                  {state.endpoints.map((ep) => (
                    <tr key={ep.endpointId} className="hover:bg-white/[0.02]">
                      <td className="py-3.5 pr-4 font-medium text-white">{ep.name}</td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-300">{ep.sectionRef}</td>
                      <td className="py-3.5 px-4 font-mono text-xs text-sky-300">{ep.httpMethods}</td>
                      <td className="py-3.5 px-4 text-xs text-slate-400 max-w-sm">
                        {ep.authRequirement}
                      </td>
                      <td className="py-3.5 pl-4 text-right">
                        {onNavigateToTab ? (
                          <button
                            onClick={() => onNavigateToTab(ep.targetIntegrationTab)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-emerald-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <span>{ep.targetIntegrationLabel}</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">{ep.targetIntegrationLabel}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 3: SECURITY CONSIDERATIONS & LIVE SPEC PROVENANCE */}
      {activeView === 'security' && (
        <div className="space-y-8">
          <div className="p-6 bg-[#0d111a] border border-white/10 rounded-xl space-y-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
              <h2 className="text-base font-semibold text-white">
                Sections 16 & 17 · Security and Privacy Considerations
              </h2>
            </div>

            <div className="divide-y divide-white/10">
              {state.securityConsiderations.map((ctrl) => (
                <div key={ctrl.controlId} className="py-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
                  <div className="lg:col-span-4 space-y-1">
                    <div className="text-xs font-mono text-sky-300">{ctrl.sectionRef}</div>
                    <div className="text-sm font-medium text-white">{ctrl.title}</div>
                  </div>
                  <div className="lg:col-span-4 text-xs text-slate-400 leading-relaxed">
                    {ctrl.mitigationSummary}
                  </div>
                  <div className="lg:col-span-4 flex items-start justify-between gap-3">
                    <span className="text-xs text-emerald-300 leading-relaxed">
                      {ctrl.neoxzEnforcement}
                    </span>
                    <Lock className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Cryptographic Spec Provenance */}
          <div className="p-6 bg-[#0d111a] border border-white/10 rounded-xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileCode2 className="w-4 h-4 text-sky-400" />
                <h3 className="text-base font-semibold text-white">
                  Specification Digest & Provenance Ledger
                </h3>
              </div>
              <span className="text-xs font-mono text-slate-400">{state.spec.sourceMode}</span>
            </div>

            <div className="divide-y divide-white/5 text-sm">
              {[
                { label: 'Canonical Source URL', key: 'url', value: state.spec.sourceUrl, copyable: true },
                { label: 'Specification Title', key: 'title', value: state.spec.title, copyable: false },
                { label: 'Editors', key: 'editors', value: state.spec.editors, copyable: false },
                { label: 'SHA-256 Content Digest', key: 'sha', value: state.spec.sha256Digest, copyable: true },
                { label: 'Sovereign Checksum', key: 'chk', value: state.spec.sovereignChecksum, copyable: true },
                { label: 'Last-Modified Header', key: 'mod', value: state.spec.lastModified, copyable: false },
                { label: 'HTTP ETag Header', key: 'etag', value: state.spec.etag, copyable: false },
                { label: 'Verified Timestamp', key: 'ts', value: state.spec.ingestedAt, copyable: false },
              ].map((row) => (
                <div key={row.key} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <span className="text-xs text-slate-400">{row.label}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-slate-200 break-all">{row.value}</span>
                    {row.copyable && (
                      <button
                        onClick={() => void handleCopyText(row.key, row.value)}
                        className="p-1.5 text-slate-400 hover:text-white rounded bg-white/5 cursor-pointer shrink-0"
                        title={`Copy ${row.label}`}
                      >
                        {copiedKey === row.key ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 4: GEMINI 4 HYDROGEN COLLABORATION & FIRESTORE HISTORY */}
      {activeView === 'collaborate' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Prompt Workbench */}
          <form
            onSubmit={handleCollaborate}
            className="xl:col-span-5 p-6 bg-[#0d111a] border border-white/10 rounded-xl space-y-5"
          >
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-400" />
              <h2 className="text-base font-semibold text-white">
                Gemini 4 Hydrogen Architecture Collaboration
              </h2>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs text-slate-400">Collaboration Focus Area</label>
              <select
                value={collabFocus}
                onChange={(e) => setCollabFocus(e.target.value as OidcCollabFocus)}
                className="w-full px-3 py-2 bg-[#070a10] border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-emerald-500"
              >
                {COLLAB_FOCUS_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs text-slate-400">Architecture & Integration Prompt</label>
              <textarea
                rows={5}
                value={collabPrompt}
                onChange={(e) => setCollabPrompt(e.target.value)}
                className="w-full px-3 py-2 bg-[#070a10] border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-emerald-500 leading-relaxed"
                placeholder="Describe your OpenID Connect Core 1.0 architecture objective..."
              />
            </div>

            <button
              type="submit"
              disabled={collaborating}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-medium rounded-lg transition-colors cursor-pointer"
            >
              <Activity className="w-4 h-4" />
              <span>
                {collaborating
                  ? 'Synthesizing OIDC Core Blueprint...'
                  : 'Synthesize OIDC Architecture Plan'}
              </span>
            </button>

            {/* Saved Firestore Snapshots List */}
            <div className="pt-4 border-t border-white/10 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400 font-medium flex items-center gap-1.5">
                  <Database className="w-3.5 h-3.5 text-sky-400" />
                  Firestore Snapshots
                </span>
                <span className="font-mono text-slate-500 tabular-nums">
                  {firestoreSnapshots.length} saved
                </span>
              </div>

              {firestoreSnapshots.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No snapshots saved yet. Click Save Snapshot above to record the active RP configuration.
                </p>
              ) : (
                <div className="divide-y divide-white/5 text-xs">
                  {firestoreSnapshots.map((snap) => (
                    <div key={snap.snapshotId} className="py-2 flex items-center justify-between gap-2">
                      <div>
                        <div className="font-mono text-slate-200">{snap.snapshotId}</div>
                        <div className="text-slate-400">
                          {snap.preferredFlow} · {snap.signingAlgorithm} · {snap.conformancePct}%
                        </div>
                      </div>
                      <span className="font-mono text-slate-500 shrink-0">
                        {new Date(snap.capturedAt).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </form>

          {/* Collaboration Feed */}
          <div className="xl:col-span-7 space-y-4">
            {mergedCollaborations.length === 0 ? (
              <div className="p-8 bg-[#0d111a] border border-white/10 rounded-xl text-center space-y-2">
                <p className="text-sm text-white font-medium">No Collaboration Syntheses Yet</p>
                <p className="text-xs text-slate-400">
                  Submit an architecture prompt to generate protocol implementation steps, token validation checks, and privacy controls.
                </p>
              </div>
            ) : (
              mergedCollaborations.map((rec) => (
                <div
                  key={rec.collabId}
                  className="p-6 bg-[#0d111a] border border-white/10 rounded-xl space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
                    <div className="text-xs text-slate-400 flex items-center gap-2 font-mono">
                      <span className="text-emerald-400">{rec.focusArea}</span>
                      <span aria-hidden="true">·</span>
                      <span>{rec.model}</span>
                    </div>
                    <span className="text-xs font-mono text-slate-400">
                      {new Date(rec.createdAt).toLocaleString()}
                    </span>
                  </div>

                  <p className="text-sm text-white leading-relaxed">{rec.summary}</p>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                    <div className="space-y-1.5">
                      <h4 className="text-xs font-medium text-sky-300">Protocol Steps</h4>
                      <ul className="space-y-1 text-xs text-slate-300 list-disc pl-4">
                        {rec.protocolSteps.map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-1.5">
                      <h4 className="text-xs font-medium text-emerald-300">Token Validation</h4>
                      <ul className="space-y-1 text-xs text-slate-300 list-disc pl-4">
                        {rec.tokenValidationControls.map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-1.5">
                      <h4 className="text-xs font-medium text-amber-300">Privacy Safeguards</h4>
                      <ul className="space-y-1 text-xs text-slate-300 list-disc pl-4">
                        {rec.privacySafeguards.map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-white/10 flex items-center gap-2 text-xs text-emerald-300">
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                    <span>Next: {rec.recommendedNextAction}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
