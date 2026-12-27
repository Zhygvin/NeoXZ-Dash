import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Check,
  CheckCircle,
  Copy,
  ExternalLink,
  Globe,
  Layers,
  Network,
  Plus,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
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
import { auth, db, handleFirestoreError, isAuthorizedPrincipalUser, OperationType } from '../lib/firebase';
import type {
  BuilderPassportRecord,
  CollabFocusArea,
  CreatorCollaborationRecord,
  DeveloperProfileStateResponse,
  FounderDeveloperProfile,
  PlatformCategory,
} from '../types/developerProfile';
import { BuilderPassportCard } from './BuilderPassportCard';

interface FounderDeveloperProfileTabProps {
  onNavigateToTab?: (tabId: string) => void;
  onProfileSynced?: (profile: FounderDeveloperProfile) => void;
}

type ProfileSubView = 'identity' | 'platforms' | 'collaborate';

interface FirestoreProfileDoc {
  profileId: string;
  handle: string;
  displayName: string;
  programRole: string;
  enforcedBy: string;
  vanityUrl: string;
  redirectHopUrl: string;
  canonicalUrl: string;
  pageTitle: string;
  sourceMode: 'LIVE_REDIRECT_VERIFIED' | 'CANONICAL_FALLBACK';
  httpStatus: number;
  bio: string;
  organization: string;
  projectId: string;
  specialties: string[];
  badges: string[];
  syncedPlatformsCount: number;
  sovereignChecksum: string;
  ingestedAt: string;
  lastSyncedAt: string;
}

const CATEGORIES: Array<'All' | PlatformCategory> = [
  'All',
  'Google & Cloud',
  'AI & Agents',
  'FinTech & Web3',
  'Engineering & Ops',
];

const COLLAB_FOCUS_OPTIONS: Array<{ id: CollabFocusArea; label: string }> = [
  { id: 'cross_platform_identity', label: 'Cross-Platform Identity' },
  { id: 'developer_ecosystem', label: 'Developer Ecosystem' },
  { id: 'cloud_distribution', label: 'Cloud & AI Distribution' },
  { id: 'monetization_gtm', label: 'Commercialization & GTM' },
];

export const FounderDeveloperProfileTab: React.FC<FounderDeveloperProfileTabProps> = ({
  onNavigateToTab,
  onProfileSynced,
}) => {
  const [subView, setSubView] = useState<ProfileSubView>('identity');
  const [state, setState] = useState<DeveloperProfileStateResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // Live probe & profile edit state
  const [isProbing, setIsProbing] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [displayNameDraft, setDisplayNameDraft] = useState('');
  const [bioDraft, setBioDraft] = useState('');
  const [specialtiesDraft, setSpecialtiesDraft] = useState<string[]>([]);
  const [newSpecialtyInput, setNewSpecialtyInput] = useState('');

  // Cross-platform synchronization matrix state
  const [selectedCategory, setSelectedCategory] = useState<'All' | PlatformCategory>('All');
  const [platformSearch, setPlatformSearch] = useState('');
  const [isSyncingAll, setIsSyncingAll] = useState(false);
  const [syncingPlatformId, setSyncingPlatformId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Firestore synced state
  const [firestoreProfile, setFirestoreProfile] = useState<FirestoreProfileDoc | null>(null);
  const [firestoreCollaborations, setFirestoreCollaborations] = useState<CreatorCollaborationRecord[]>([]);

  // Gemini 4 Hydrogen Collaborate state
  const [collabFocus, setCollabFocus] = useState<CollabFocusArea>('cross_platform_identity');
  const [collabPrompt, setCollabPrompt] = useState(
    'Design an end-to-end technical integration plan unifying https://g.dev/NEOXZ across Google Cloud IAM, Firebase, Gemini 4 Hydrogen, Agent Skills, Google Maps Platform, WalletKit.Pay, and NEOXZ Aerodynamics Design.'
  );
  const [isCollaborating, setIsCollaborating] = useState(false);
  const [collabError, setCollabError] = useState<string | null>(null);
  const [latestCollab, setLatestCollab] = useState<CreatorCollaborationRecord | null>(null);

  const persistProfileToFirestore = async (profile: FounderDeveloperProfile) => {
    if (!isAuthorizedPrincipalUser(auth.currentUser)) return;
    const docRef = doc(db, 'founderDeveloperProfiles', profile.profileId);
    try {
      const existingSnap = await getDoc(docRef);
      const preservedIngestedAt = existingSnap.exists()
        ? String(existingSnap.data()?.ingestedAt || profile.ingestedAt)
        : profile.ingestedAt;

      const payload: FirestoreProfileDoc = {
        profileId: profile.profileId,
        handle: profile.handle,
        displayName: profile.displayName,
        programRole: profile.programRole,
        enforcedBy: profile.enforcedBy,
        vanityUrl: profile.vanityUrl,
        redirectHopUrl: profile.redirectHopUrl,
        canonicalUrl: profile.canonicalUrl,
        pageTitle: profile.pageTitle,
        sourceMode: profile.sourceMode,
        httpStatus: profile.httpStatus,
        bio: profile.bio,
        organization: profile.organization,
        projectId: profile.projectId,
        specialties: profile.specialties.slice(0, 16),
        badges: profile.badges.slice(0, 16),
        syncedPlatformsCount: profile.syncedPlatformsCount,
        sovereignChecksum: profile.sovereignChecksum,
        ingestedAt: preservedIngestedAt,
        lastSyncedAt: profile.lastSyncedAt,
      };
      await setDoc(docRef, payload);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `founderDeveloperProfiles/${profile.profileId}`);
    }
  };

  const persistCollaborationToFirestore = async (collab: CreatorCollaborationRecord) => {
    if (!isAuthorizedPrincipalUser(auth.currentUser)) return;
    const docRef = doc(db, 'founderCreatorCollaborations', collab.collabId);
    try {
      await setDoc(docRef, {
        collabId: collab.collabId,
        focusArea: collab.focusArea,
        prompt: collab.prompt.slice(0, 2048),
        summary: collab.summary.slice(0, 4096),
        platformRolloutSteps: collab.platformRolloutSteps.slice(0, 12),
        recommendedSpecialties: collab.recommendedSpecialties.slice(0, 12),
        integrationSynergies: collab.integrationSynergies.slice(0, 12),
        nextMilestone: collab.nextMilestone.slice(0, 1024),
        model: collab.model,
        sovereignChecksum: collab.sovereignChecksum,
        enforcedBy: collab.enforcedBy,
        createdAt: collab.createdAt,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `founderCreatorCollaborations/${collab.collabId}`);
    }
  };

  const loadState = async () => {
    try {
      setErrorBanner(null);
      const res = await fetch('/api/developer-profile/state');
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to load Founder Creators profile state');
      }
      const nextState: DeveloperProfileStateResponse = data.state;
      setState(nextState);
      setDisplayNameDraft(nextState.profile.displayName);
      setBioDraft(nextState.profile.bio);
      setSpecialtiesDraft(nextState.profile.specialties);
      if (nextState.collaborations.length > 0 && !latestCollab) {
        setLatestCollab(nextState.collaborations[0]);
      }
      onProfileSynced?.(nextState.profile);
    } catch (err: any) {
      setErrorBanner(err?.message || 'Unable to reach Founder Creators service');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadState();
  }, []);

  // Live Firestore subscriptions when Sovereign Principal session is authenticated
  useEffect(() => {
    let unsubProfile: (() => void) | null = null;
    let unsubCollab: (() => void) | null = null;

    const detachListeners = () => {
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }
      if (unsubCollab) {
        unsubCollab();
        unsubCollab = null;
      }
    };

    const unsubAuth = onAuthStateChanged(auth, (firebaseUser) => {
      detachListeners();
      if (!isAuthorizedPrincipalUser(firebaseUser)) {
        setFirestoreProfile(null);
        setFirestoreCollaborations([]);
        return;
      }

      const profileRef = doc(db, 'founderDeveloperProfiles', 'gdev-neoxz-founder');
      unsubProfile = onSnapshot(
        profileRef,
        (snap) => {
          setFirestoreProfile(snap.exists() ? (snap.data() as FirestoreProfileDoc) : null);
        },
        (err) => {
          handleFirestoreError(err, OperationType.GET, 'founderDeveloperProfiles/gdev-neoxz-founder');
        }
      );

      const collabQ = query(
        collection(db, 'founderCreatorCollaborations'),
        where('enforcedBy', '==', 'neilbalog07@gmail.com'),
        orderBy('createdAt', 'desc'),
        limit(10)
      );
      unsubCollab = onSnapshot(
        collabQ,
        (snap) => {
          const rows: CreatorCollaborationRecord[] = [];
          snap.forEach((d) => rows.push(d.data() as CreatorCollaborationRecord));
          setFirestoreCollaborations(rows);
        },
        (err) => {
          handleFirestoreError(err, OperationType.LIST, 'founderCreatorCollaborations');
        }
      );
    });

    return () => {
      unsubAuth();
      detachListeners();
    };
  }, []);

  const handleProbeAndIngest = async (saveDraftFields = false) => {
    if (saveDraftFields) {
      setIsSavingProfile(true);
    } else {
      setIsProbing(true);
    }
    setErrorBanner(null);
    setStatusNotice(null);

    try {
      const payload = saveDraftFields
        ? {
            vanityUrl: 'https://g.dev/NEOXZ',
            displayName: displayNameDraft,
            bio: bioDraft,
            specialties: specialtiesDraft,
          }
        : { vanityUrl: 'https://g.dev/NEOXZ' };

      const res = await fetch('/api/developer-profile/ingest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to verify and ingest g.dev/NEOXZ');
      }
      const nextState: DeveloperProfileStateResponse = data.state;
      setState(nextState);
      setDisplayNameDraft(nextState.profile.displayName);
      setBioDraft(nextState.profile.bio);
      setSpecialtiesDraft(nextState.profile.specialties);
      onProfileSynced?.(nextState.profile);
      await persistProfileToFirestore(nextState.profile);
      setStatusNotice(
        saveDraftFields
          ? 'Founder Creators profile updated, checksummed, and synced across Firestore & all platforms.'
          : `Verified live route ${nextState.profile.vanityUrl} -> ${nextState.profile.canonicalUrl} (${nextState.profile.sourceMode}).`
      );
    } catch (err: any) {
      setErrorBanner(err?.message || 'Profile ingestion failed');
    } finally {
      setIsProbing(false);
      setIsSavingProfile(false);
    }
  };

  const handleSyncAllPlatforms = async () => {
    setIsSyncingAll(true);
    setErrorBanner(null);
    setStatusNotice(null);
    try {
      const res = await fetch('/api/developer-profile/sync-all', { method: 'POST' });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Cross-platform sync failed');
      }
      const nextState: DeveloperProfileStateResponse = data.state;
      setState(nextState);
      onProfileSynced?.(nextState.profile);
      await persistProfileToFirestore(nextState.profile);
      setStatusNotice(
        `Synchronized ${nextState.profile.vanityUrl} across all ${nextState.summary.totalPlatforms} connected platforms.`
      );
    } catch (err: any) {
      setErrorBanner(err?.message || 'Cross-platform sync failed');
    } finally {
      setIsSyncingAll(false);
    }
  };

  const handleSyncSinglePlatform = async (platformId: string) => {
    setSyncingPlatformId(platformId);
    setErrorBanner(null);
    try {
      const res = await fetch(`/api/developer-profile/sync/${encodeURIComponent(platformId)}`, {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Platform sync failed');
      }
      setState(data.state);
      onProfileSynced?.(data.state.profile);
      setStatusNotice(`Re-verified binding for ${data.updatedNode.name}.`);
    } catch (err: any) {
      setErrorBanner(err?.message || 'Platform sync failed');
    } finally {
      setSyncingPlatformId(null);
    }
  };

  const handleAddSpecialty = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newSpecialtyInput.trim();
    if (!trimmed) return;
    if (specialtiesDraft.includes(trimmed)) {
      setNewSpecialtyInput('');
      return;
    }
    if (specialtiesDraft.length >= 12) {
      setErrorBanner('Maximum of 12 specialties supported.');
      return;
    }
    setSpecialtiesDraft((prev) => [...prev, trimmed]);
    setNewSpecialtyInput('');
  };

  const handleRemoveSpecialty = (item: string) => {
    setSpecialtiesDraft((prev) => prev.filter((s) => s !== item));
  };

  const handleCopy = (value: string, key: string) => {
    void navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleCollaborate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!collabPrompt.trim()) return;
    setIsCollaborating(true);
    setCollabError(null);
    try {
      const res = await fetch('/api/developer-profile/collaborate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          focusArea: collabFocus,
          prompt: collabPrompt,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Gemini 4 Hydrogen collaboration failed');
      }
      const record: CreatorCollaborationRecord = data.collaboration;
      setLatestCollab(record);
      setState(data.state);
      await persistCollaborationToFirestore(record);
    } catch (err: any) {
      setCollabError(err?.message || 'Unable to execute Gemini 4 Hydrogen collaboration');
    } finally {
      setIsCollaborating(false);
    }
  };

  const handleAdoptSuggestedSpecialties = (suggested: string[]) => {
    const merged = Array.from(new Set([...specialtiesDraft, ...suggested])).slice(0, 12);
    setSpecialtiesDraft(merged);
    setSubView('identity');
    setStatusNotice('Adopted suggested specialties into draft. Click Save & Sync Profile to persist.');
  };

  const filteredPlatforms = useMemo(() => {
    if (!state) return [];
    const q = platformSearch.trim().toLowerCase();
    return state.platforms.filter((node) => {
      const matchesCat = selectedCategory === 'All' || node.category === selectedCategory;
      const matchesQuery =
        !q ||
        node.name.toLowerCase().includes(q) ||
        node.bindingTarget.toLowerCase().includes(q) ||
        node.capabilities.some((c) => c.toLowerCase().includes(q));
      return matchesCat && matchesQuery;
    });
  }, [state, selectedCategory, platformSearch]);

  const combinedCollaborations = useMemo(() => {
    const map = new Map<string, CreatorCollaborationRecord>();
    for (const c of firestoreCollaborations) map.set(c.collabId, c);
    for (const c of state?.collaborations || []) {
      if (!map.has(c.collabId)) map.set(c.collabId, c);
    }
    return Array.from(map.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [firestoreCollaborations, state?.collaborations]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto py-16 flex flex-col items-center justify-center gap-3 text-slate-400">
        <RefreshCw className="w-6 h-6 animate-spin text-emerald-400" />
        <p className="text-sm font-mono">Loading Founder Creators Profile (g.dev/NEOXZ)...</p>
      </div>
    );
  }

  const profile = state?.profile;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16 text-slate-100">
      {/* Header Panel */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-2 text-left">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-emerald-400">
              <Award className="w-4 h-4" />
              <span>GOOGLE DEVELOPER PROGRAM</span>
              <span className="text-slate-600">·</span>
              <span className="text-slate-300">FOUNDER &amp; CREATORS TRACK</span>
              <span className="text-slate-600">·</span>
              <span className="text-cyan-400">{profile?.sourceMode || 'LIVE_REDIRECT_VERIFIED'}</span>
            </div>

            <h1 className="text-2xl font-semibold tracking-tight text-white">
              {profile?.displayName || 'Neil Rubio Balog (aka NE.B.RU.)'}
            </h1>

            <p className="text-sm text-slate-300 max-w-3xl leading-relaxed">
              Canonical developer identity{' '}
              <span className="font-mono text-cyan-300">{profile?.vanityUrl || 'https://g.dev/NEOXZ'}</span>{' '}
              resolved via{' '}
              <span className="font-mono text-slate-200">
                {profile?.canonicalUrl || 'https://me.developers.google.com/u/NEOXZ'}
              </span>{' '}
              and synchronized across {state?.summary.totalPlatforms || 16} engineering, cloud, AI, and settlement platforms.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => void handleProbeAndIngest(false)}
              disabled={isProbing}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 text-xs font-medium transition-colors disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-cyan-400 ${isProbing ? 'animate-spin' : ''}`} />
              <span>{isProbing ? 'Probing g.dev...' : 'Verify Live Redirect'}</span>
            </button>

            <button
              type="button"
              onClick={handleSyncAllPlatforms}
              disabled={isSyncingAll}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Network className={`w-3.5 h-3.5 ${isSyncingAll ? 'animate-spin' : ''}`} />
              <span>{isSyncingAll ? 'Syncing Mesh...' : 'Sync All Platforms'}</span>
            </button>

            <a
              href="https://g.dev/NEOXZ"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-200 border border-slate-700 text-xs font-medium transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5 text-emerald-400" />
              <span>Open g.dev/NEOXZ</span>
            </a>
          </div>
        </div>

        {/* Summary Metric Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-6 pt-5 border-t border-slate-800">
          <div className="bg-slate-950 border border-slate-800 rounded-lg p-3.5">
            <div className="text-[11px] font-mono uppercase text-slate-400">Synchronized Systems</div>
            <div className="text-xl font-semibold font-mono tabular-nums text-white mt-1">
              {state?.summary.synchronizedPlatforms ?? 0} / {state?.summary.totalPlatforms ?? 0}
            </div>
            <div className="text-[11px] text-emerald-400 mt-0.5">All platform bindings verified</div>
          </div>

          <div className="bg-slate-950 border border-slate-800 rounded-lg p-3.5">
            <div className="text-[11px] font-mono uppercase text-slate-400">Vanity Handle HTTP</div>
            <div className="text-xl font-semibold font-mono tabular-nums text-cyan-300 mt-1">
              HTTP {profile?.httpStatus ?? 200}
            </div>
            <div className="text-[11px] text-slate-400 truncate mt-0.5">{profile?.pageTitle || 'Google Developer Program'}</div>
          </div>

          <div className="bg-slate-950 border border-slate-800 rounded-lg p-3.5">
            <div className="text-[11px] font-mono uppercase text-slate-400">Principal Governance</div>
            <div className="text-sm font-mono text-white mt-1.5 truncate">{profile?.enforcedBy}</div>
            <div className="text-[11px] text-slate-400 mt-1 truncate">{profile?.projectId}</div>
          </div>

          <div className="bg-slate-950 border border-slate-800 rounded-lg p-3.5">
            <div className="text-[11px] font-mono uppercase text-slate-400">Firestore Persistence</div>
            <div className="text-sm font-mono text-emerald-300 mt-1.5">
              {firestoreProfile ? 'Anchored to Ledger' : 'Ready to Sync'}
            </div>
            <div className="text-[11px] font-mono text-slate-500 mt-1 truncate">
              SHA: {profile?.sovereignChecksum?.slice(0, 16)}...
            </div>
          </div>
        </div>
      </div>

      {/* Notices & Errors */}
      {statusNotice && (
        <div className="bg-emerald-950/40 border border-emerald-500/30 rounded-lg px-4 py-3 flex items-center justify-between text-xs text-emerald-200">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{statusNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusNotice(null)}
            className="text-emerald-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorBanner && (
        <div className="bg-rose-950/40 border border-rose-500/30 rounded-lg px-4 py-3 flex items-center justify-between text-xs text-rose-200">
          <span>{errorBanner}</span>
          <button
            type="button"
            onClick={() => setErrorBanner(null)}
            className="text-rose-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Sub-Navigation */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-3">
        <button
          type="button"
          onClick={() => setSubView('identity')}
          className={`px-4 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
            subView === 'identity'
              ? 'bg-emerald-600 text-white'
              : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'
          }`}
        >
          Identity &amp; Live Redirect Trace
        </button>
        <button
          type="button"
          onClick={() => setSubView('platforms')}
          className={`px-4 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
            subView === 'platforms'
              ? 'bg-emerald-600 text-white'
              : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'
          }`}
        >
          Cross-Platform Matrix ({state?.summary.totalPlatforms ?? 0})
        </button>
        <button
          type="button"
          onClick={() => setSubView('collaborate')}
          className={`px-4 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
            subView === 'collaborate'
              ? 'bg-emerald-600 text-white'
              : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Gemini 4 Hydrogen Collaborate</span>
        </button>
      </div>

      {/* Sub-view 1: Identity & Live Redirect Trace */}
      {subView === 'identity' && profile && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Redirect Resolution & Attestation */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Globe className="w-4 h-4 text-cyan-400" />
                  <span>Live HTTP Resolution Trace</span>
                </h2>
                <span className="text-[11px] font-mono text-slate-400">
                  {new Date(profile.ingestedAt).toLocaleTimeString([], { hour12: false })}
                </span>
              </div>

              <div className="space-y-2.5">
                {profile.redirectChain.map((hop) => (
                  <div
                    key={hop.step}
                    className="bg-slate-950 border border-slate-800 rounded-lg p-3 space-y-1"
                  >
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-slate-400">HOP {hop.step}</span>
                      <span
                        className={
                          hop.statusCode >= 200 && hop.statusCode < 300
                            ? 'text-emerald-400 font-semibold tabular-nums'
                            : 'text-amber-300 font-semibold tabular-nums'
                        }
                      >
                        HTTP {hop.statusCode}
                      </span>
                    </div>
                    <div className="text-xs font-mono text-slate-200 break-all">{hop.url}</div>
                    {hop.location && (
                      <div className="text-[11px] font-mono text-cyan-400 break-all flex items-center gap-1">
                        <ArrowRight className="w-3 h-3 shrink-0" />
                        <span>{hop.location}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-slate-800 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Canonical URI</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(profile.canonicalUrl, 'canonical')}
                    className="font-mono text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>Copy URL</span>
                    {copiedKey === 'canonical' ? (
                      <Check className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                  </button>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Profile Checksum</span>
                  <span className="font-mono text-slate-200 tabular-nums">{profile.sovereignChecksum}</span>
                </div>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
              <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Verified Credentials &amp; Program Badges</span>
              </h2>
              <ul className="space-y-2 text-xs text-slate-300">
                {profile.badges.map((badge) => (
                  <li
                    key={badge}
                    className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 flex items-center gap-2"
                  >
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>{badge}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Right: Editable Creator Profile & Specialties */}
          <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-white">
                  Founder Creators Profile Configuration
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Updates propagate across connected platforms and persist to Firestore under {profile.enforcedBy}.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleProbeAndIngest(true)}
                disabled={isSavingProfile}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium transition-colors disabled:opacity-50 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isSavingProfile ? 'Saving...' : 'Save & Sync Profile'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Creator Display Name
                </label>
                <input
                  type="text"
                  value={displayNameDraft}
                  onChange={(e) => setDisplayNameDraft(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Google Developer Handle URL
                </label>
                <input
                  type="text"
                  value={profile.vanityUrl}
                  readOnly
                  className="w-full bg-slate-950/60 border border-slate-800 rounded-lg px-3 py-2 text-sm font-mono text-cyan-300 cursor-not-allowed"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Engineering &amp; Architecture Bio
              </label>
              <textarea
                rows={4}
                value={bioDraft}
                onChange={(e) => setBioDraft(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-100 leading-relaxed focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-slate-300">
                  Technical Specialties ({specialtiesDraft.length}/12)
                </label>
              </div>

              <div className="flex flex-wrap gap-2">
                {specialtiesDraft.map((spec) => (
                  <div
                    key={spec}
                    className="inline-flex items-center gap-1.5 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200"
                  >
                    <span>{spec}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSpecialty(spec)}
                      className="text-slate-400 hover:text-rose-400 cursor-pointer"
                      aria-label={`Remove ${spec}`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>

              <form onSubmit={handleAddSpecialty} className="flex gap-2">
                <input
                  type="text"
                  value={newSpecialtyInput}
                  onChange={(e) => setNewSpecialtyInput(e.target.value)}
                  placeholder="Add specialty (e.g. Cloud Run Serverless)"
                  className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </form>
            </div>
          </div>

          <div className="lg:col-span-12">
            <BuilderPassportCard
              initialPassport={state?.builderPassport}
              onPassportUpdated={(nextPass: BuilderPassportRecord) => {
                setState((prev) =>
                  prev
                    ? {
                        ...prev,
                        builderPassport: nextPass,
                      }
                    : prev
                );
                void loadState();
              }}
            />
          </div>
        </div>
      )}

      {/* Sub-view 2: Cross-Platform Synchronization Matrix */}
      {subView === 'platforms' && (
        <div className="space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-950 text-slate-300 hover:bg-slate-800 border border-slate-800'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-72">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={platformSearch}
                onChange={(e) => setPlatformSearch(e.target.value)}
                placeholder="Filter platform or capability..."
                className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {filteredPlatforms.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-10 text-center space-y-3">
              <p className="text-sm text-slate-400">
                No platforms match &ldquo;{platformSearch}&rdquo; in {selectedCategory}.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('All');
                  setPlatformSearch('');
                }}
                className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredPlatforms.map((node) => (
                <div
                  key={node.platformId}
                  className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-[11px] font-mono text-cyan-400">
                          {node.category} · {node.boundHandle}
                        </div>
                        <h3 className="text-base font-semibold text-white mt-0.5">{node.name}</h3>
                      </div>
                      <span className="text-[11px] font-mono text-emerald-400 shrink-0">
                        {node.syncStatus}
                      </span>
                    </div>

                    <p className="text-xs font-mono text-slate-400 break-all">{node.bindingTarget}</p>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {node.capabilities.map((cap) => (
                        <span
                          key={cap}
                          className="text-[11px] bg-slate-950 border border-slate-800 rounded px-2 py-1 text-slate-300"
                        >
                          {cap}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-3">
                    <span className="text-[11px] font-mono text-slate-500 truncate">
                      Attestation: {node.attestationHash.slice(0, 14)}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleSyncSinglePlatform(node.platformId)}
                        disabled={syncingPlatformId === node.platformId}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium cursor-pointer disabled:opacity-50"
                      >
                        <RefreshCw
                          className={`w-3 h-3 ${syncingPlatformId === node.platformId ? 'animate-spin' : ''}`}
                        />
                        <span>Sync</span>
                      </button>
                      {onNavigateToTab && (
                        <button
                          type="button"
                          onClick={() => onNavigateToTab(node.tabId)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 text-xs font-medium cursor-pointer"
                        >
                          <span>Open Module</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Sub-view 3: Gemini 4 Hydrogen Collaborate */}
      {subView === 'collaborate' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-400" />
                <span>Collaborate via Gemini 4 Hydrogen</span>
              </h2>
              <p className="text-xs text-slate-400">
                Synthesize rollout plans uniting https://g.dev/NEOXZ across active infrastructure modules.
              </p>
            </div>

            <form onSubmit={handleCollaborate} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Focus Track</label>
                <div className="grid grid-cols-2 gap-2">
                  {COLLAB_FOCUS_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setCollabFocus(opt.id)}
                      className={`px-3 py-2 rounded-lg text-xs text-left font-medium transition-colors cursor-pointer ${
                        collabFocus === opt.id
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-950 text-slate-300 border border-slate-800 hover:bg-slate-800'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Collaboration Objective
                </label>
                <textarea
                  rows={5}
                  value={collabPrompt}
                  onChange={(e) => setCollabPrompt(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white leading-relaxed focus:outline-none focus:border-emerald-500"
                />
              </div>

              {collabError && (
                <div className="bg-rose-950/50 border border-rose-500/30 rounded-lg p-3 text-xs text-rose-200">
                  {collabError}
                </div>
              )}

              <button
                type="submit"
                disabled={isCollaborating || !collabPrompt.trim()}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium transition-colors disabled:opacity-50 cursor-pointer"
              >
                <Sparkles className={`w-3.5 h-3.5 ${isCollaborating ? 'animate-spin' : ''}`} />
                <span>
                  {isCollaborating ? 'Synthesizing with Gemini 4 Hydrogen...' : 'Execute Collaboration'}
                </span>
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-4">
            {latestCollab ? (
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                  <div className="text-xs font-mono text-emerald-400">
                    {latestCollab.model} · {latestCollab.focusArea}
                  </div>
                  <div className="text-[11px] font-mono text-slate-400 tabular-nums">
                    SHA: {latestCollab.sovereignChecksum}
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-mono uppercase text-slate-400 mb-1.5">Executive Synthesis</h3>
                  <p className="text-sm text-slate-100 leading-relaxed">{latestCollab.summary}</p>
                </div>

                <div className="space-y-2">
                  <h3 className="text-xs font-mono uppercase text-slate-400">Cross-Platform Rollout Steps</h3>
                  <ul className="space-y-1.5">
                    {latestCollab.platformRolloutSteps.map((step, i) => (
                      <li
                        key={i}
                        className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 flex items-start gap-2"
                      >
                        <span className="font-mono text-emerald-400 shrink-0">{i + 1}.</span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-mono uppercase text-slate-400">
                      Recommended Developer Specialties
                    </h3>
                    {latestCollab.recommendedSpecialties.length > 0 && (
                      <button
                        type="button"
                        onClick={() => handleAdoptSuggestedSpecialties(latestCollab.recommendedSpecialties)}
                        className="text-xs text-cyan-400 hover:text-cyan-300 font-medium cursor-pointer"
                      >
                        Apply to Profile
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {latestCollab.recommendedSpecialties.map((spec) => (
                      <span
                        key={spec}
                        className="text-xs bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1 text-cyan-300"
                      >
                        {spec}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="bg-slate-950 border border-slate-800 rounded-lg p-3.5 text-xs">
                  <span className="font-mono uppercase text-slate-400 block mb-1">Immediate Milestone</span>
                  <span className="text-emerald-300 font-medium">{latestCollab.nextMilestone}</span>
                </div>
              </div>
            ) : (
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-10 text-center space-y-2">
                <Layers className="w-6 h-6 text-slate-500 mx-auto" />
                <p className="text-sm text-slate-300 font-medium">
                  No Gemini 4 Hydrogen collaboration synthesized yet
                </p>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Select a focus track and submit a collaboration prompt to generate a cross-platform integration plan anchored to g.dev/NEOXZ.
                </p>
              </div>
            )}

            {combinedCollaborations.length > 0 && (
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
                <h3 className="text-xs font-mono uppercase text-slate-400">
                  Saved Collaboration Snapshots ({combinedCollaborations.length})
                </h3>
                <div className="space-y-2">
                  {combinedCollaborations.slice(0, 5).map((item) => (
                    <button
                      key={item.collabId}
                      type="button"
                      onClick={() => setLatestCollab(item)}
                      className="w-full text-left bg-slate-950 hover:bg-slate-800/70 border border-slate-800 rounded-lg p-3 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                        <span className="text-emerald-400">{item.focusArea}</span>
                        <span className="tabular-nums">
                          {new Date(item.createdAt).toLocaleString([], {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <p className="text-xs text-slate-200 mt-1 line-clamp-2">{item.summary}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default FounderDeveloperProfileTab;
