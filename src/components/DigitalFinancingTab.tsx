import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  BookOpen,
  Building2,
  Calculator,
  Check,
  CheckCircle,
  Coins,
  Copy,
  Database,
  ExternalLink,
  FileDown,
  FileText,
  Landmark,
  Layers,
  RefreshCw,
  Rss,
  Save,
  Scale,
  Search,
  ShieldCheck,
  Sparkles,
  Table as TableIcon,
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
  DigitalFinancingArticle,
  DigitalFinancingCollabFocus,
  DigitalFinancingCollaborationRecord,
  DigitalFinancingSimConfig,
  DigitalFinancingStateResponse,
} from '../types/digitalFinancing';

interface DigitalFinancingTabProps {
  onNavigateToTab?: (tab: string) => void;
}

type DftSubView = 'articles' | 'institutions' | 'integrate' | 'collaborate';

interface FirestoreDftSnapshotDoc {
  snapshotId: string;
  feedUrl: string;
  feedDigest: string;
  sourceMode:
    | 'LOCAL_ATTACHMENT_VERIFIED'
    | 'LIVE_RSS_VERIFIED'
    | 'ATTACHMENT_AND_LIVE';
  articlesCount: number;
  institutionsCount: number;
  activeIntegrationsCount: number;
  goldSpotUsdPerOz: number;
  iraAllocationUsd: number;
  iraBreakevenPriceIncreasePct: number;
  melocCurrentLtvPct: number;
  sovereignChecksum: string;
  enforcedBy: string;
  capturedAt: string;
}

const COLLAB_FOCUS_OPTIONS: Array<{ id: DigitalFinancingCollabFocus; label: string }> = [
  {
    id: 'bullion_treasury_integration',
    label: 'Bullion Vault & Treasury Co-Allocation',
  },
  {
    id: 'ira_fiduciary_compliance',
    label: 'IRC 408(m) & Fiduciary Compliance',
  },
  {
    id: 'meloc_liquidity_modeling',
    label: 'Battle Bank MELOC LTV & Margin Liquidity',
  },
  {
    id: 'quant_precious_metals_alpha',
    label: '2026 Gold Macro & HPC Quant Factor Model',
  },
];

const COLLAB_PRESETS: Array<{ label: string; focus: DigitalFinancingCollabFocus; prompt: string }> = [
  {
    label: 'Treasury + MELOC + WalletKit Bridge',
    focus: 'bullion_treasury_integration',
    prompt:
      'Design a sovereign NEOXZ treasury allocation bridging BullionVault/Gold Avenue storage tiers with Battle Bank MELOC credit liquidity (50% max LTV) and Reown WalletKit.Pay settlement.',
  },
  {
    label: 'IRS 408(m) & Custodian Audit',
    focus: 'ira_fiduciary_compliance',
    prompt:
      'Establish automated Governance & Fiduciary Compliance guardrails covering IRC 408(m) metal fineness minimums, 60-day vs trustee-to-trustee rollovers, RMD age 73 checks, and dealer spread caps.',
  },
  {
    label: 'HPC Quant 2026 Gold Factor Pipeline',
    focus: 'quant_precious_metals_alpha',
    prompt:
      'Integrate WGC 289t central bank quarterly demand, $4,506.29 LBMA Q2 average, and $4,746.50 Reuters forecast benchmarks into Google Cloud HPC Quant Research and Looker Connected Sheets.',
  },
];

const KARAT_OPTIONS: Array<DigitalFinancingSimConfig['scrapKarat']> = [
  '10K',
  '14K',
  '18K',
  '22K',
  '24K',
];

function isSafeExternalFeedUrl(url?: string): boolean {
  if (!url) return false;
  return /^https:\/\/digitalfinancingtaskforce\.org\/[a-z0-9\-_/?=&.%]*$/i.test(url.trim());
}

export default function DigitalFinancingTab({ onNavigateToTab }: DigitalFinancingTabProps) {
  const [state, setState] = useState<DigitalFinancingStateResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [ingesting, setIngesting] = useState(false);
  const [savingSim, setSavingSim] = useState(false);
  const [togglingBindingId, setTogglingBindingId] = useState<string | null>(null);
  const [syncingAll, setSyncingAll] = useState(false);
  const [savingSnapshot, setSavingSnapshot] = useState(false);
  const [collaborating, setCollaborating] = useState(false);

  const [subView, setSubView] = useState<DftSubView>('articles');
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Article filtering & reader
  const [articleSearch, setArticleSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(null);

  // Institution matrix filtering
  const [instCategoryFilter, setInstCategoryFilter] = useState<string>('ALL');
  const [iraOnlyFilter, setIraOnlyFilter] = useState<boolean>(false);

  // Simulator controls
  const [goldSpotUsdPerOz, setGoldSpotUsdPerOz] = useState<number>(4506.29);
  const [iraAllocationUsd, setIraAllocationUsd] = useState<number>(50000);
  const [dealerSpreadPct, setDealerSpreadPct] = useState<number>(10);
  const [annualCustodianFeeUsd, setAnnualCustodianFeeUsd] = useState<number>(195);
  const [melocVaultedBullionUsd, setMelocVaultedBullionUsd] = useState<number>(250000);
  const [melocRequestedAdvanceUsd, setMelocRequestedAdvanceUsd] = useState<number>(110000);
  const [scrapGrams, setScrapGrams] = useState<number>(50);
  const [scrapKarat, setScrapKarat] = useState<DigitalFinancingSimConfig['scrapKarat']>('18K');

  // Gemini 4 Hydrogen Collaboration
  const [collabFocus, setCollabFocus] =
    useState<DigitalFinancingCollabFocus>('bullion_treasury_integration');
  const [collabPrompt, setCollabPrompt] = useState<string>(COLLAB_PRESETS[0].prompt);
  const [latestCollab, setLatestCollab] = useState<DigitalFinancingCollaborationRecord | null>(
    null
  );

  // Firestore history
  const [firestoreSnapshots, setFirestoreSnapshots] = useState<FirestoreDftSnapshotDoc[]>([]);
  const [firestoreCollabs, setFirestoreCollabs] = useState<
    DigitalFinancingCollaborationRecord[]
  >([]);

  const syncFormFromState = (next: DigitalFinancingStateResponse) => {
    setGoldSpotUsdPerOz(next.simConfig.goldSpotUsdPerOz);
    setIraAllocationUsd(next.simConfig.iraAllocationUsd);
    setDealerSpreadPct(next.simConfig.dealerSpreadPct);
    setAnnualCustodianFeeUsd(next.simConfig.annualCustodianFeeUsd);
    setMelocVaultedBullionUsd(next.simConfig.melocVaultedBullionUsd);
    setMelocRequestedAdvanceUsd(next.simConfig.melocRequestedAdvanceUsd);
    setScrapGrams(next.simConfig.scrapGrams);
    setScrapKarat(next.simConfig.scrapKarat);

    if (!selectedArticleId && next.articles.length > 0) {
      setSelectedArticleId(next.articles[0].articleId);
    }
    if (next.collaborations.length > 0 && !latestCollab) {
      setLatestCollab(next.collaborations[0]);
    }
  };

  const loadState = async () => {
    try {
      setErrorBanner(null);
      const res = await fetch('/api/digital-financing/state');
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Failed to load Digital Financing Taskforce state.');
      }
      setState(data.state);
      syncFormFromState(data.state);
    } catch (err: any) {
      setErrorBanner(err?.message || 'Unable to load Digital Financing Taskforce intelligence.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadState();
  }, []);

  useEffect(() => {
    const email = auth?.currentUser?.email;
    if (!db || !email) return;

    const snapQuery = query(
      collection(db, 'dftFeedSnapshots'),
      where('enforcedBy', '==', 'neilbalog07@gmail.com'),
      orderBy('capturedAt', 'desc'),
      limit(8)
    );
    const unsubSnaps = onSnapshot(
      snapQuery,
      (snap) => {
        const docs: FirestoreDftSnapshotDoc[] = [];
        snap.forEach((d) => docs.push(d.data() as FirestoreDftSnapshotDoc));
        setFirestoreSnapshots(docs);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'dftFeedSnapshots')
    );

    const collabQuery = query(
      collection(db, 'dftCollaborations'),
      where('enforcedBy', '==', 'neilbalog07@gmail.com'),
      orderBy('createdAt', 'desc'),
      limit(8)
    );
    const unsubCollabs = onSnapshot(
      collabQuery,
      (snap) => {
        const docs: DigitalFinancingCollaborationRecord[] = [];
        snap.forEach((d) => docs.push(d.data() as DigitalFinancingCollaborationRecord));
        setFirestoreCollabs(docs);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'dftCollaborations')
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
      setErrorBanner('Clipboard permission unavailable.');
    }
  };

  const handleReingest = async () => {
    setIngesting(true);
    setErrorBanner(null);
    setStatusNotice(null);
    try {
      const res = await fetch('/api/digital-financing/ingest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ attemptLiveFetch: true }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Feed ingestion failed.');
      }
      setState(data.state);
      syncFormFromState(data.state);
      setStatusNotice(data.liveNotice);
    } catch (err: any) {
      setErrorBanner(err?.message || 'Unable to re-ingest Digital Financing Taskforce feed.');
    } finally {
      setIngesting(false);
    }
  };

  const handleSaveSimConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSim(true);
    setErrorBanner(null);
    setStatusNotice(null);
    try {
      const res = await fetch('/api/digital-financing/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          goldSpotUsdPerOz,
          iraAllocationUsd,
          dealerSpreadPct,
          annualCustodianFeeUsd,
          melocVaultedBullionUsd,
          melocRequestedAdvanceUsd,
          scrapGrams,
          scrapKarat,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Failed to update financial simulation.');
      }
      setState(data.state);
      syncFormFromState(data.state);
      setStatusNotice(
        `Model updated: Breakeven +${data.state.simComputed.iraBreakevenPriceIncreasePct}% ($${data.state.simComputed.goldSpotRequiredForBreakevenUsd.toLocaleString()}/oz) · MELOC LTV ${data.state.simComputed.melocCurrentLtvPct}%.`
      );
    } catch (err: any) {
      setErrorBanner(err?.message || 'Simulation update failed.');
    } finally {
      setSavingSim(false);
    }
  };

  const handleToggleIntegration = async (bindingId: string, nextEnabled: boolean) => {
    setTogglingBindingId(bindingId);
    setErrorBanner(null);
    setStatusNotice(null);
    try {
      const res = await fetch('/api/digital-financing/integration/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bindingId, enabled: nextEnabled }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Integration toggle failed.');
      }
      setState(data.state);
      setStatusNotice(
        `${data.binding.targetLabel} set to ${data.binding.syncStatus}.`
      );
    } catch (err: any) {
      setErrorBanner(err?.message || 'Unable to toggle integration binding.');
    } finally {
      setTogglingBindingId(null);
    }
  };

  const handleSyncAllIntegrations = async () => {
    setSyncingAll(true);
    setErrorBanner(null);
    setStatusNotice(null);
    try {
      const res = await fetch('/api/digital-financing/integration/sync-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Full mesh synchronization failed.');
      }
      setState(data.state);
      setStatusNotice(
        `Synchronized all ${data.state.metrics.activeIntegrationsCount}/${data.state.metrics.totalIntegrationsCount} NEOXZ ecosystem integrations.`
      );
    } catch (err: any) {
      setErrorBanner(err?.message || 'Unable to synchronize all integration hubs.');
    } finally {
      setSyncingAll(false);
    }
  };

  const handleExportInstitutionsCsv = () => {
    if (!state) return;
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const headers = [
      'Institution',
      'Category',
      'Rating_or_Charter',
      'Minimum_Label',
      'Annual_Fee_USD',
      'Fee_Structure',
      'Spread_Range',
      'Custodian_or_Vault',
      'Supports_Physical_IRA',
      'Key_Strength',
      'Primary_Caution',
      'Source_Article',
    ];
    const rows = filteredInstitutions.map((i) =>
      [
        i.name,
        i.category,
        i.regulatoryOrRating,
        i.minimumLabel,
        i.annualFeeUsd ?? '',
        i.feeStructure,
        i.spreadRangePct,
        i.custodianOrVault,
        i.supportsPhysicalIra ? 'Yes' : 'No',
        i.keyStrength,
        i.primaryCaution,
        i.sourceArticleLink,
      ]
        .map(esc)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `digital-financing-institutions-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusNotice(`Exported ${filteredInstitutions.length} institutional records to CSV.`);
  };

  const handlePersistSnapshot = async () => {
    if (!state) return;
    if (!db || !auth?.currentUser?.email) {
      setErrorBanner('Sign in as neilbalog07@gmail.com to persist snapshots to Firestore.');
      return;
    }
    setSavingSnapshot(true);
    setErrorBanner(null);
    setStatusNotice(null);

    const snapshotId = `dft-snap-${Date.now().toString(36)}`;
    const payload: FirestoreDftSnapshotDoc = {
      snapshotId,
      feedUrl: state.channel.feedUrl.slice(0, 256),
      feedDigest: state.feedDigest.slice(0, 128),
      sourceMode: state.sourceMode,
      articlesCount: state.metrics.articlesCount,
      institutionsCount: state.metrics.institutionsCount,
      activeIntegrationsCount: state.metrics.activeIntegrationsCount,
      goldSpotUsdPerOz: state.simConfig.goldSpotUsdPerOz,
      iraAllocationUsd: state.simConfig.iraAllocationUsd,
      iraBreakevenPriceIncreasePct: state.simComputed.iraBreakevenPriceIncreasePct,
      melocCurrentLtvPct: state.simComputed.melocCurrentLtvPct,
      sovereignChecksum: state.sovereignChecksum.slice(0, 128),
      enforcedBy: 'neilbalog07@gmail.com',
      capturedAt: new Date().toISOString(),
    };

    try {
      await setDoc(doc(db, 'dftFeedSnapshots', snapshotId), payload);
      setStatusNotice(`Saved snapshot ${snapshotId} to Firestore.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `dftFeedSnapshots/${snapshotId}`);
    } finally {
      setSavingSnapshot(false);
    }
  };

  const handleCollaborate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!collabPrompt.trim()) {
      setErrorBanner('Enter a collaboration objective for Gemini 4 Hydrogen.');
      return;
    }
    setCollaborating(true);
    setErrorBanner(null);
    setStatusNotice(null);
    try {
      const res = await fetch('/api/digital-financing/collaborate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          focusArea: collabFocus,
          prompt: collabPrompt.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Gemini 4 Hydrogen synthesis failed.');
      }
      if (data.state) setState(data.state);
      if (data.collaboration) setLatestCollab(data.collaboration);

      if (db && auth?.currentUser?.email && data.collaboration) {
        try {
          await setDoc(
            doc(db, 'dftCollaborations', data.collaboration.collabId),
            data.collaboration
          );
        } catch (fsErr) {
          handleFirestoreError(
            fsErr,
            OperationType.CREATE,
            `dftCollaborations/${data.collaboration.collabId}`
          );
        }
      }

      setStatusNotice('Gemini 4 Hydrogen Digital Financing synthesis generated.');
    } catch (err: any) {
      setErrorBanner(err?.message || 'Collaboration failed.');
    } finally {
      setCollaborating(false);
    }
  };

  const categories = useMemo(() => {
    if (!state) return ['ALL'];
    const set = new Set<string>(['ALL']);
    state.articles.forEach((a) => {
      if (a.primaryCategory) set.add(a.primaryCategory);
    });
    return Array.from(set);
  }, [state]);

  const filteredArticles = useMemo(() => {
    if (!state) return [];
    const q = articleSearch.trim().toLowerCase();
    return state.articles.filter((a) => {
      const matchesCat = categoryFilter === 'ALL' || a.primaryCategory === categoryFilter;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.excerpt.toLowerCase().includes(q) ||
        a.entitiesMentioned.some((e) => e.toLowerCase().includes(q)) ||
        a.regulatoryTags.some((r) => r.toLowerCase().includes(q))
      );
    });
  }, [state, articleSearch, categoryFilter]);

  const activeArticle: DigitalFinancingArticle | null = useMemo(() => {
    if (!filteredArticles.length) return state?.articles[0] || null;
    return (
      filteredArticles.find((a) => a.articleId === selectedArticleId) ||
      filteredArticles[0] ||
      null
    );
  }, [filteredArticles, selectedArticleId, state]);

  const filteredInstitutions = useMemo(() => {
    if (!state) return [];
    return state.institutions.filter((inst) => {
      if (iraOnlyFilter && !inst.supportsPhysicalIra) return false;
      if (instCategoryFilter !== 'ALL' && inst.category !== instCategoryFilter) return false;
      return true;
    });
  }, [state, instCategoryFilter, iraOnlyFilter]);

  const minimumChartData = useMemo(() => {
    if (!state) return [];
    return state.institutions
      .filter((i) => typeof i.minimumUsd === 'number' && i.minimumUsd > 0)
      .map((i) => ({
        name: i.name.replace(' Precious Metals', '').replace(' Gold Group', ''),
        minimumUsd: i.minimumUsd || 0,
        annualFeeUsd: i.annualFeeUsd || 0,
      }));
  }, [state]);

  const mergedCollaborations = useMemo(() => {
    const map = new Map<string, DigitalFinancingCollaborationRecord>();
    for (const c of state?.collaborations || []) map.set(c.collabId, c);
    for (const c of firestoreCollabs) map.set(c.collabId, c);
    return Array.from(map.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [state?.collaborations, firestoreCollabs]);

  if (loading && !state) {
    return (
      <div className="p-8 bg-[#0d111a] border border-white/10 rounded-xl flex items-center gap-3 text-slate-300">
        <RefreshCw className="w-5 h-5 text-amber-400 animate-spin" />
        <span className="text-sm font-mono">
          Parsing Digital Financing Taskforce RSS intelligence feed...
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Panel */}
      <div className="bg-[#0d111a] border border-white/10 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="p-3 bg-amber-500/10 border border-amber-500/25 rounded-lg shrink-0">
              <Rss className="w-6 h-6 text-amber-400" />
            </div>
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-xl font-bold text-white tracking-tight">
                  {state?.channel.title || 'Digital Financing Taskforce'}
                </h2>
                <span className="px-2 py-0.5 text-[11px] font-mono bg-emerald-500/10 text-emerald-300 border border-emerald-500/25 rounded">
                  {state?.sourceMode || 'LOCAL_ATTACHMENT_VERIFIED'}
                </span>
                <span className="px-2 py-0.5 text-[11px] font-mono bg-white/5 text-slate-300 border border-white/10 rounded">
                  {state?.channel.generator || 'WordPress 7.1.5'}
                </span>
              </div>
              <p className="text-xs text-slate-400 max-w-3xl">
                Ingested RSS 2.0 intelligence feed covering precious metals IRAs, Battle Bank
                N.A. MELOC collateral lending, BullionVault vs Gold Avenue vault economics, 2026
                WGC central bank reserves, and IRC §408(m) compliance.
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono text-slate-400 tabular-nums pt-0.5">
                <span>Build: {state?.channel.lastBuildDate}</span>
                <span>
                  Digest:{' '}
                  <button
                    type="button"
                    onClick={() => handleCopy('digest', state?.feedDigest || '')}
                    className="text-amber-300 hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    {state?.feedDigest?.slice(0, 14)}
                    {copiedKey === 'digest' ? (
                      <Check className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                  </button>
                </span>
                <span>
                  Payload: {((state?.metrics.feedByteSize || 0) / 1024).toFixed(1)} KB
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleReingest}
              disabled={ingesting}
              className="flex items-center gap-2 px-3.5 py-2 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white rounded-lg text-xs font-mono font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${ingesting ? 'animate-spin' : ''}`} />
              <span>{ingesting ? 'INGESTING...' : 'RE-INGEST FEED'}</span>
            </button>
            <button
              type="button"
              onClick={handlePersistSnapshot}
              disabled={savingSnapshot || !state}
              className="flex items-center gap-2 px-3.5 py-2 bg-white/5 hover:bg-white/10 disabled:opacity-50 text-slate-200 border border-white/15 rounded-lg text-xs font-mono font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Save className="w-3.5 h-3.5 text-emerald-400" />
              <span>{savingSnapshot ? 'SAVING...' : 'SAVE SNAPSHOT'}</span>
            </button>
            {isSafeExternalFeedUrl(state?.channel.feedUrl) && (
              <a
                href={state?.channel.feedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-3 py-2 bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 rounded-lg text-xs font-mono transition-colors whitespace-nowrap shrink-0"
              >
                <span>RSS XML</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>

        {(errorBanner || statusNotice) && (
          <div className="mt-4 space-y-2">
            {errorBanner && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-lg flex items-center gap-2.5 text-xs text-rose-300 font-mono">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{errorBanner}</span>
              </div>
            )}
            {statusNotice && (
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-lg flex items-center gap-2.5 text-xs text-emerald-300 font-mono">
                <CheckCircle className="w-4 h-4 shrink-0" />
                <span>{statusNotice}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#0d111a] border border-white/10 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
            <span>INGESTED ARTICLES</span>
            <BookOpen className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-white tabular-nums">
            {state?.metrics.articlesCount ?? 0}
          </div>
          <div className="mt-1 text-[11px] text-slate-400 font-mono tabular-nums">
            {state?.metrics.tablesExtractedCount ?? 0} HTML matrices normalized safely
          </div>
        </div>

        <div className="bg-[#0d111a] border border-white/10 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
            <span>2026 GOLD BENCHMARK</span>
            <Coins className="w-4 h-4 text-yellow-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-white tabular-nums">
            ${state?.macroBenchmarks.reutersMedianForecastUsd.toLocaleString()}/oz
          </div>
          <div className="mt-1 text-[11px] text-slate-400 font-mono tabular-nums">
            Q2 LBMA Avg ${state?.macroBenchmarks.lbmaQ2AvgUsd.toLocaleString()} · Reuters median
          </div>
        </div>

        <div className="bg-[#0d111a] border border-white/10 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
            <span>CENTRAL BANK FLOWS</span>
            <Landmark className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-white tabular-nums">
            {state?.macroBenchmarks.q2CentralBankTonnes}t Q2
          </div>
          <div className="mt-1 text-[11px] text-slate-400 font-mono tabular-nums">
            H1 Demand {state?.macroBenchmarks.h1DemandTonnes.toLocaleString()}t ($
            {state?.macroBenchmarks.h1DemandUsdBillions}B)
          </div>
        </div>

        <div className="bg-[#0d111a] border border-white/10 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
            <span>NEOXZ INTEGRATIONS</span>
            <Layers className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-white tabular-nums">
            {state?.metrics.activeIntegrationsCount ?? 0} /{' '}
            {state?.metrics.totalIntegrationsCount ?? 0}
          </div>
          <div className="mt-1 text-[11px] text-slate-400 font-mono tabular-nums">
            {state?.metrics.institutionsCount ?? 0} custodians indexed ·{' '}
            {mergedCollaborations.length} syntheses
          </div>
        </div>
      </div>

      {/* Sub-Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-white/10 pb-3">
        {[
          {
            id: 'articles' as const,
            label: `Ingest · Research Feed (${state?.metrics.articlesCount ?? 0})`,
            icon: FileText,
          },
          {
            id: 'institutions' as const,
            label: `Custodians & Simulators (${state?.metrics.institutionsCount ?? 0})`,
            icon: Calculator,
          },
          {
            id: 'integrate' as const,
            label: `Integrate · NEOXZ Mesh (${state?.metrics.activeIntegrationsCount ?? 0})`,
            icon: Layers,
          },
          {
            id: 'collaborate' as const,
            label: `Collaborate · Gemini 4 Hydrogen`,
            icon: Sparkles,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = subView === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubView(tab.id)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-mono font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-amber-500/15 text-amber-300 border border-amber-500/40'
                  : 'bg-[#0d111a] text-slate-400 hover:text-white border border-white/10'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* VIEW 1: INGESTED RSS RESEARCH READER */}
      {subView === 'articles' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Article Index & Filters */}
          <div className="lg:col-span-5 bg-[#0d111a] border border-white/10 rounded-xl p-4 space-y-3">
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={articleSearch}
                  onChange={(e) => setArticleSearch(e.target.value)}
                  placeholder="Filter articles, custodians, IRC rules..."
                  className="w-full pl-8 pr-3 py-2 bg-[#070a11] border border-white/10 rounded-lg text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-amber-500/50"
                />
              </div>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-3 py-2 bg-[#070a11] border border-white/10 rounded-lg text-xs text-slate-200 font-mono focus:outline-none focus:border-amber-500/50"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2 max-h-[680px] overflow-y-auto pr-1">
              {filteredArticles.map((art) => {
                const selected = activeArticle?.articleId === art.articleId;
                return (
                  <button
                    key={art.articleId}
                    type="button"
                    onClick={() => setSelectedArticleId(art.articleId)}
                    className={`w-full text-left p-3.5 rounded-lg border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-amber-500/10 border-amber-500/40'
                        : 'bg-[#070a11]/60 border-white/10 hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-slate-400 mb-1">
                      <span className="text-amber-300 uppercase">{art.primaryCategory}</span>
                      <span className="tabular-nums">
                        {new Date(art.pubDateIso).toLocaleDateString()} · {art.wordCount}w
                      </span>
                    </div>
                    <div className="text-sm font-semibold text-white leading-snug">
                      {art.title}
                    </div>
                    <p className="mt-1.5 text-xs text-slate-400 line-clamp-2">{art.excerpt}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {art.regulatoryTags.slice(0, 2).map((tag) => (
                        <span
                          key={tag}
                          className="px-1.5 py-0.5 text-[10px] font-mono bg-cyan-500/10 text-cyan-300 border border-cyan-500/20 rounded"
                        >
                          {tag}
                        </span>
                      ))}
                      {art.structuredTables.length > 0 && (
                        <span className="px-1.5 py-0.5 text-[10px] font-mono bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 rounded tabular-nums">
                          {art.structuredTables.length} table
                          {art.structuredTables.length > 1 ? 's' : ''}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
              {filteredArticles.length === 0 && (
                <div className="p-6 text-center text-xs text-slate-400 font-mono">
                  No articles match your filter.
                </div>
              )}
            </div>
          </div>

          {/* Right: Sanitized Structured Reader */}
          <div className="lg:col-span-7 bg-[#0d111a] border border-white/10 rounded-xl p-5 space-y-5">
            {activeArticle ? (
              <>
                <div className="border-b border-white/10 pb-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-400">
                    <span>
                      {activeArticle.categories.join(' · ')} · By {activeArticle.creator}
                    </span>
                    <span className="tabular-nums">
                      {activeArticle.pubDate} ({activeArticle.readingMinutes} min read)
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-white leading-snug">
                    {activeArticle.title}
                  </h3>
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex flex-wrap gap-1.5">
                      {activeArticle.entitiesMentioned.map((ent) => (
                        <span
                          key={ent}
                          className="px-2 py-0.5 text-[11px] font-mono bg-white/5 text-slate-200 border border-white/10 rounded"
                        >
                          {ent}
                        </span>
                      ))}
                    </div>
                    {isSafeExternalFeedUrl(activeArticle.link) && (
                      <a
                        href={activeArticle.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-mono text-amber-300 hover:underline whitespace-nowrap shrink-0"
                      >
                        <span>Original Source</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>

                {/* Extracted Key Metrics */}
                {activeArticle.keyMetrics.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {activeArticle.keyMetrics.map((km) => (
                      <div
                        key={km.label}
                        className="p-3 bg-[#070a11] border border-white/10 rounded-lg"
                      >
                        <div className="text-[10px] font-mono text-slate-400 uppercase">
                          {km.label}
                        </div>
                        <div className="mt-1 text-sm font-semibold text-amber-300 tabular-nums">
                          {km.value}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Sanitized Body Paragraphs */}
                <div className="space-y-3">
                  <div className="text-xs font-mono text-slate-400 uppercase tracking-wider">
                    Sanitized Intelligence Brief
                  </div>
                  <div className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
                    {activeArticle.bodyParagraphs.map((para, idx) => (
                      <p key={idx} className="bg-[#070a11]/60 border border-white/5 rounded-lg p-3">
                        {para}
                      </p>
                    ))}
                  </div>
                </div>

                {/* Structured Tables Extracted from RSS XML */}
                {activeArticle.structuredTables.length > 0 && (
                  <div className="space-y-4 pt-2">
                    <div className="flex items-center gap-2 text-xs font-mono text-emerald-300 uppercase tracking-wider">
                      <TableIcon className="w-3.5 h-3.5" />
                      <span>
                        Extracted Comparison Matrices ({activeArticle.structuredTables.length})
                      </span>
                    </div>
                    {activeArticle.structuredTables.map((tbl, tIdx) => (
                      <div
                        key={tIdx}
                        className="border border-white/10 rounded-lg overflow-hidden bg-[#070a11]"
                      >
                        <div className="px-3.5 py-2 bg-white/5 border-b border-white/10 text-xs font-mono text-slate-200 font-semibold">
                          {tbl.title}
                        </div>
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-white/[0.03] text-slate-400 font-mono border-b border-white/10">
                              <tr>
                                {tbl.headers.map((h, hIdx) => (
                                  <th key={hIdx} className="px-3 py-2 font-semibold">
                                    {h}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5 text-slate-300 tabular-nums">
                              {tbl.rows.map((row, rIdx) => (
                                <tr key={rIdx} className="hover:bg-white/[0.02]">
                                  {row.map((cell, cIdx) => (
                                    <td key={cIdx} className="px-3 py-2 align-top">
                                      {cell}
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="p-8 text-center text-xs text-slate-400 font-mono">
                Select an article to inspect its sanitized breakdown.
              </div>
            )}
          </div>
        </div>
      )}

      {/* VIEW 2: CUSTODIAN MATRIX & FINANCIAL SIMULATORS */}
      {subView === 'institutions' && state && (
        <div className="space-y-6">
          {/* Interactive Quant & Banking Simulator + Chart */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <form
              onSubmit={handleSaveSimConfig}
              className="xl:col-span-6 bg-[#0d111a] border border-white/10 rounded-xl p-5 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Calculator className="w-4 h-4 text-amber-400" />
                  <h3 className="text-sm font-bold text-white">
                    IRA Spread, Battle Bank MELOC & Karat Melt Simulator
                  </h3>
                </div>
                <button
                  type="submit"
                  disabled={savingSim}
                  className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white rounded-lg text-xs font-mono font-semibold cursor-pointer whitespace-nowrap shrink-0"
                >
                  {savingSim ? 'CALCULATING...' : 'RECOMPUTE & SYNC'}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="text-slate-400 font-mono">Gold Spot ($/oz)</span>
                  <input
                    type="number"
                    step="0.01"
                    min={500}
                    max={25000}
                    value={goldSpotUsdPerOz}
                    onChange={(e) => setGoldSpotUsdPerOz(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[#070a11] border border-white/10 rounded-lg text-white tabular-nums"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400 font-mono">IRA / Vault Allocation ($)</span>
                  <input
                    type="number"
                    step="1000"
                    min={1000}
                    max={25000000}
                    value={iraAllocationUsd}
                    onChange={(e) => setIraAllocationUsd(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[#070a11] border border-white/10 rounded-lg text-white tabular-nums"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400 font-mono">Dealer Spread (2%–35%)</span>
                  <input
                    type="number"
                    step="0.5"
                    min={0.5}
                    max={50}
                    value={dealerSpreadPct}
                    onChange={(e) => setDealerSpreadPct(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[#070a11] border border-white/10 rounded-lg text-white tabular-nums"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400 font-mono">Annual Custodian Fee ($)</span>
                  <input
                    type="number"
                    step="5"
                    min={0}
                    max={5000}
                    value={annualCustodianFeeUsd}
                    onChange={(e) => setAnnualCustodianFeeUsd(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[#070a11] border border-white/10 rounded-lg text-white tabular-nums"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400 font-mono">MELOC Vaulted Bullion ($)</span>
                  <input
                    type="number"
                    step="5000"
                    min={0}
                    max={50000000}
                    value={melocVaultedBullionUsd}
                    onChange={(e) => setMelocVaultedBullionUsd(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[#070a11] border border-white/10 rounded-lg text-white tabular-nums"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400 font-mono">MELOC Credit Advance ($)</span>
                  <input
                    type="number"
                    step="5000"
                    min={0}
                    max={25000000}
                    value={melocRequestedAdvanceUsd}
                    onChange={(e) => setMelocRequestedAdvanceUsd(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[#070a11] border border-white/10 rounded-lg text-white tabular-nums"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400 font-mono">FL Ch. 538 Scrap Weight (g)</span>
                  <input
                    type="number"
                    step="1"
                    min={0}
                    max={100000}
                    value={scrapGrams}
                    onChange={(e) => setScrapGrams(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[#070a11] border border-white/10 rounded-lg text-white tabular-nums"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400 font-mono">Karat Purity</span>
                  <select
                    value={scrapKarat}
                    onChange={(e) =>
                      setScrapKarat(e.target.value as DigitalFinancingSimConfig['scrapKarat'])
                    }
                    className="w-full px-3 py-2 bg-[#070a11] border border-white/10 rounded-lg text-white font-mono"
                  >
                    {KARAT_OPTIONS.map((k) => (
                      <option key={k} value={k}>
                        {k} Gold
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {/* Computed Results Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 border-t border-white/10 tabular-nums">
                <div className="p-3 bg-[#070a11] border border-white/10 rounded-lg">
                  <div className="text-[10px] font-mono text-slate-400">IRA BREAKEVEN RALLY</div>
                  <div className="mt-1 text-base font-bold text-amber-300">
                    +{state.simComputed.iraBreakevenPriceIncreasePct}%
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Needs ${state.simComputed.goldSpotRequiredForBreakevenUsd.toLocaleString()}/oz
                  </div>
                </div>
                <div className="p-3 bg-[#070a11] border border-white/10 rounded-lg">
                  <div className="text-[10px] font-mono text-slate-400">VAULT CROSSOVER</div>
                  <div className="mt-1 text-base font-bold text-cyan-300">
                    {state.simComputed.preferredVaultPlatform}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    BV ${state.simComputed.bullionVaultAnnualStorageUsd}/yr vs GA $
                    {state.simComputed.goldAvenueAnnualStorageUsd}/yr
                  </div>
                </div>
                <div className="p-3 bg-[#070a11] border border-white/10 rounded-lg">
                  <div className="text-[10px] font-mono text-slate-400">MELOC LTV STATUS</div>
                  <div
                    className={`mt-1 text-base font-bold ${
                      state.simComputed.melocCurrentLtvPct > 50
                        ? 'text-rose-400'
                        : 'text-emerald-400'
                    }`}
                  >
                    {state.simComputed.melocCurrentLtvPct}% LTV
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Max ${state.simComputed.melocMaxAdvanceUsd.toLocaleString()} (50%)
                  </div>
                </div>
                <div className="p-3 bg-[#070a11] border border-white/10 rounded-lg">
                  <div className="text-[10px] font-mono text-slate-400">MARGIN CALL BUFFER</div>
                  <div className="mt-1 text-base font-bold text-white">
                    -{state.simComputed.melocMarginCallDropPct}% spot
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Forced sale (-{state.simComputed.melocForcedSaleDropPct}% @ 90% LTV)
                  </div>
                </div>
                <div className="p-3 bg-[#070a11] border border-white/10 rounded-lg">
                  <div className="text-[10px] font-mono text-slate-400">YEAR-1 FEE DRAG</div>
                  <div className="mt-1 text-base font-bold text-white">
                    {state.simComputed.iraFeeDragYear1Pct}%
                  </div>
                  <div className="text-[10px] text-slate-500">
                    ${state.simConfig.annualCustodianFeeUsd}/yr custodian fee
                  </div>
                </div>
                <div className="p-3 bg-[#070a11] border border-white/10 rounded-lg">
                  <div className="text-[10px] font-mono text-slate-400">
                    {state.simConfig.scrapKarat} MELT PAYOUT
                  </div>
                  <div className="mt-1 text-base font-bold text-emerald-300">
                    ${state.simComputed.scrapMeltValueUsd.toLocaleString()}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Factor {state.simComputed.scrapKaratMultiplier}/g × spot
                  </div>
                </div>
              </div>
            </form>

            {/* Chart + IRS §408(m) Compliance Reference */}
            <div className="xl:col-span-6 space-y-5">
              <div className="bg-[#0d111a] border border-white/10 rounded-xl p-5">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-cyan-400" />
                    <h3 className="text-sm font-bold text-white">
                      Minimum Entry Thresholds by Custodian (USD)
                    </h3>
                  </div>
                  <span className="text-[11px] font-mono text-slate-400">
                    RSS Benchmark Matrix
                  </span>
                </div>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={minimumChartData}
                      margin={{ top: 8, right: 12, left: 4, bottom: 20 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                      <XAxis
                        dataKey="name"
                        tick={{ fill: '#94a3b8', fontSize: 10 }}
                        axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fill: '#94a3b8', fontSize: 10 }}
                        axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
                        tickLine={false}
                        tickFormatter={(v) => `$${Math.round(v / 1000)}k`}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#070a11',
                          borderColor: 'rgba(255,255,255,0.15)',
                          borderRadius: '8px',
                          fontSize: '12px',
                        }}
                        formatter={(value: any) => [
                          `$${Number(value).toLocaleString()}`,
                          'Minimum USD',
                        ]}
                      />
                      <Bar dataKey="minimumUsd" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-[#0d111a] border border-white/10 rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Scale className="w-4 h-4 text-emerald-400" />
                    <h3 className="text-sm font-bold text-white">
                      IRS IRC §408(m) Purity & 2026 Contribution Limits
                    </h3>
                  </div>
                  <span className="text-[11px] font-mono text-emerald-300 tabular-nums">
                    ${state.macroBenchmarks.iraContributionUnder50Usd.toLocaleString()} / $
                    {state.macroBenchmarks.iraContribution50PlusUsd.toLocaleString()} (50+) · RMD{' '}
                    {state.macroBenchmarks.rmdAge}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  {state.macroBenchmarks.irsPurityStandards.map((std) => (
                    <div
                      key={std.metal}
                      className="p-2.5 bg-[#070a11] border border-white/10 rounded-lg"
                    >
                      <div className="flex items-center justify-between font-mono">
                        <span className="text-white font-semibold">{std.metal}</span>
                        <span className="text-amber-300 tabular-nums">{std.minFineness}</span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-400">{std.notes}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* 12-Institution Comparison Matrix */}
          <div className="bg-[#0d111a] border border-white/10 rounded-xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-bold text-white">
                  Ingested Precious Metals & Bullion Banking Institutions (
                  {filteredInstitutions.length})
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <label className="flex items-center gap-2 text-xs font-mono text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={iraOnlyFilter}
                    onChange={(e) => setIraOnlyFilter(e.target.checked)}
                    className="rounded border-white/20 bg-[#070a11]"
                  />
                  <span>Physical IRC §408(m) IRA Only</span>
                </label>
                <select
                  value={instCategoryFilter}
                  onChange={(e) => setInstCategoryFilter(e.target.value)}
                  className="px-3 py-1.5 bg-[#070a11] border border-white/10 rounded-lg text-xs text-slate-200 font-mono"
                >
                  <option value="ALL">All Categories</option>
                  <option value="Precious Metals Bank">Precious Metals Bank</option>
                  <option value="Allocated Vault Platform">Allocated Vault Platform</option>
                  <option value="Gold IRA Dealer">Gold IRA Dealer</option>
                  <option value="Traditional Brokerage">Traditional Brokerage</option>
                  <option value="Local Coin & Bullion Dealer">Local Coin & Bullion Dealer</option>
                </select>
                <button
                  type="button"
                  onClick={handleExportInstitutionsCsv}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 hover:bg-white/10 text-slate-200 border border-white/15 rounded-lg text-xs font-mono cursor-pointer whitespace-nowrap shrink-0"
                >
                  <FileDown className="w-3.5 h-3.5 text-emerald-400" />
                  <span>EXPORT CSV</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto border border-white/10 rounded-lg">
              <table className="w-full text-left text-xs">
                <thead className="bg-white/[0.03] text-slate-400 font-mono border-b border-white/10">
                  <tr>
                    <th className="px-3.5 py-2.5">Institution</th>
                    <th className="px-3.5 py-2.5">Minimum</th>
                    <th className="px-3.5 py-2.5">Fees & Spreads</th>
                    <th className="px-3.5 py-2.5">Custodian / Vault</th>
                    <th className="px-3.5 py-2.5">Key Strength & Caution</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-slate-300 tabular-nums">
                  {filteredInstitutions.map((inst) => (
                    <tr key={inst.institutionId} className="hover:bg-white/[0.02]">
                      <td className="px-3.5 py-3 align-top min-w-[200px]">
                        <div className="font-semibold text-white">{inst.name}</div>
                        <div className="text-[11px] font-mono text-amber-300 mt-0.5">
                          {inst.category}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {inst.regulatoryOrRating}
                        </div>
                      </td>
                      <td className="px-3.5 py-3 align-top font-mono text-slate-200 min-w-[150px]">
                        <div>{inst.minimumLabel}</div>
                        <div className="text-[11px] mt-1">
                          {inst.supportsPhysicalIra ? (
                            <span className="text-emerald-400">Physical IRA Supported</span>
                          ) : (
                            <span className="text-slate-500">Non-SDIRA Custody</span>
                          )}
                        </div>
                      </td>
                      <td className="px-3.5 py-3 align-top min-w-[220px]">
                        <div className="text-slate-200">{inst.feeStructure}</div>
                        <div className="text-[11px] font-mono text-cyan-300 mt-1">
                          Spread: {inst.spreadRangePct}
                        </div>
                      </td>
                      <td className="px-3.5 py-3 align-top min-w-[190px]">
                        <div>{inst.custodianOrVault}</div>
                      </td>
                      <td className="px-3.5 py-3 align-top min-w-[260px]">
                        <div className="text-emerald-300/90">+ {inst.keyStrength}</div>
                        <div className="text-amber-300/80 mt-1">! {inst.primaryCaution}</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 3: CROSS-PLATFORM NEOXZ INTEGRATIONS */}
      {subView === 'integrate' && state && (
        <div className="space-y-5">
          <div className="bg-[#0d111a] border border-white/10 rounded-xl p-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
              <div>
                <h3 className="text-sm font-bold text-white">
                  NEOXZ Ecosystem Integration Bindings
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Synchronize ingested precious metals research, IRC §408(m) guardrails, and MELOC
                  collateral ratios directly into NEOXZ compute, payment, BI, and compliance hubs.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <span className="px-2.5 py-1 bg-emerald-500/10 border border-emerald-500/25 rounded text-xs font-mono text-emerald-300 tabular-nums shrink-0">
                  {state.metrics.activeIntegrationsCount} / {state.metrics.totalIntegrationsCount}{' '}
                  SYNCHRONIZED
                </span>
                <button
                  type="button"
                  onClick={handleSyncAllIntegrations}
                  disabled={syncingAll}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-lg text-xs font-mono font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncingAll ? 'animate-spin' : ''}`} />
                  <span>{syncingAll ? 'SYNCING ALL...' : 'SYNC ALL HUBS'}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {state.integrations.map((binding) => (
                <div
                  key={binding.bindingId}
                  className="p-4 bg-[#070a11] border border-white/10 rounded-xl flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-sm font-bold text-white">{binding.targetLabel}</div>
                        <div className="text-[11px] font-mono text-amber-300">
                          {binding.protocol}
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-mono rounded border ${
                          binding.enabled
                            ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                            : 'bg-white/5 text-slate-400 border-white/10'
                        }`}
                      >
                        {binding.syncStatus}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {binding.dataFlowSummary}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-white/5">
                    <button
                      type="button"
                      disabled={togglingBindingId === binding.bindingId}
                      onClick={() =>
                        handleToggleIntegration(binding.bindingId, !binding.enabled)
                      }
                      className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        binding.enabled
                          ? 'bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10'
                          : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                      }`}
                    >
                      {togglingBindingId === binding.bindingId
                        ? 'UPDATING...'
                        : binding.enabled
                        ? 'SET STANDBY'
                        : 'ACTIVATE SYNC'}
                    </button>

                    {onNavigateToTab && (
                      <button
                        type="button"
                        onClick={() => onNavigateToTab(binding.targetTab)}
                        className="inline-flex items-center gap-1.5 text-xs font-mono text-cyan-300 hover:text-cyan-200 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <span>Open Hub</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 4: GEMINI 4 HYDROGEN COLLABORATE WORKBENCH */}
      {subView === 'collaborate' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <div className="xl:col-span-5 bg-[#0d111a] border border-white/10 rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <h3 className="text-sm font-bold text-white">
                Gemini 4 Hydrogen — Bullion & Treasury Collaboration
              </h3>
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-mono text-slate-400">QUICK PRESETS</div>
              <div className="flex flex-wrap gap-2">
                {COLLAB_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setCollabFocus(preset.focus);
                      setCollabPrompt(preset.prompt);
                    }}
                    className="px-2.5 py-1.5 bg-[#070a11] hover:bg-white/5 border border-white/10 rounded-lg text-[11px] font-mono text-slate-300 cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleCollaborate} className="space-y-3">
              <label className="block space-y-1">
                <span className="text-xs font-mono text-slate-400">Focus Area</span>
                <select
                  value={collabFocus}
                  onChange={(e) =>
                    setCollabFocus(e.target.value as DigitalFinancingCollabFocus)
                  }
                  className="w-full px-3 py-2 bg-[#070a11] border border-white/10 rounded-lg text-xs text-white font-mono"
                >
                  {COLLAB_FOCUS_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-mono text-slate-400">
                  Engineering & Treasury Objective
                </span>
                <textarea
                  rows={5}
                  value={collabPrompt}
                  onChange={(e) => setCollabPrompt(e.target.value)}
                  className="w-full px-3 py-2.5 bg-[#070a11] border border-white/10 rounded-lg text-xs text-slate-200 leading-relaxed focus:outline-none focus:border-amber-500/50"
                />
              </label>

              <button
                type="submit"
                disabled={collaborating}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white rounded-lg text-xs font-mono font-bold transition-colors cursor-pointer"
              >
                <Sparkles className={`w-4 h-4 ${collaborating ? 'animate-spin' : ''}`} />
                <span>
                  {collaborating
                    ? 'SYNTHESIZING VIA GEMINI 4 HYDROGEN...'
                    : 'COLLABORATE WITH GEMINI 4 HYDROGEN'}
                </span>
              </button>
            </form>

            {/* Saved Snapshots Ledger */}
            <div className="pt-3 border-t border-white/10 space-y-2">
              <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                <span className="flex items-center gap-1.5">
                  <Database className="w-3.5 h-3.5 text-emerald-400" />
                  <span>FIRESTORE SNAPSHOTS ({firestoreSnapshots.length})</span>
                </span>
              </div>
              <div className="space-y-1.5 max-h-44 overflow-y-auto">
                {firestoreSnapshots.map((snap) => (
                  <div
                    key={snap.snapshotId}
                    className="p-2.5 bg-[#070a11] border border-white/10 rounded-lg text-[11px] font-mono flex items-center justify-between gap-2 tabular-nums"
                  >
                    <div>
                      <div className="text-slate-200">{snap.snapshotId}</div>
                      <div className="text-slate-500">
                        Spot ${snap.goldSpotUsdPerOz.toLocaleString()} · Breakeven +
                        {snap.iraBreakevenPriceIncreasePct}% · LTV {snap.melocCurrentLtvPct}%
                      </div>
                    </div>
                    <span className="text-emerald-400">{snap.articlesCount} art</span>
                  </div>
                ))}
                {firestoreSnapshots.length === 0 && (
                  <div className="text-[11px] font-mono text-slate-500">
                    Click SAVE SNAPSHOT above to archive immutable point-in-time state.
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="xl:col-span-7 space-y-4">
            {latestCollab ? (
              <div className="bg-[#0d111a] border border-white/10 rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                  <div>
                    <div className="text-xs font-mono text-amber-300 uppercase">
                      {latestCollab.focusArea} · {latestCollab.model}
                    </div>
                    <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                      {latestCollab.collabId} · {new Date(latestCollab.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <span className="px-2 py-0.5 text-[10px] font-mono bg-emerald-500/10 text-emerald-300 border border-emerald-500/25 rounded">
                    CHECKSUM {latestCollab.sovereignChecksum.slice(0, 12)}
                  </span>
                </div>

                <p className="text-sm text-slate-200 leading-relaxed">{latestCollab.summary}</p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 bg-[#070a11] border border-white/10 rounded-lg space-y-2">
                    <div className="font-mono text-cyan-300 font-semibold">INTEGRATION ACTIONS</div>
                    <ul className="space-y-1.5 text-slate-300 list-disc pl-4">
                      {latestCollab.integrationActions.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-3 bg-[#070a11] border border-white/10 rounded-lg space-y-2">
                    <div className="font-mono text-emerald-300 font-semibold">
                      RISK & COMPLIANCE
                    </div>
                    <ul className="space-y-1.5 text-slate-300 list-disc pl-4">
                      {latestCollab.riskAndComplianceControls.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-3 bg-[#070a11] border border-white/10 rounded-lg space-y-2">
                    <div className="font-mono text-amber-300 font-semibold">
                      TREASURY INSIGHTS
                    </div>
                    <ul className="space-y-1.5 text-slate-300 list-disc pl-4">
                      {latestCollab.treasuryAllocationInsights.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg text-xs text-amber-200 flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-mono font-bold">RECOMMENDED NEXT ACTION: </span>
                    {latestCollab.recommendedNextAction}
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-[#0d111a] border border-white/10 rounded-xl p-8 text-center space-y-2">
                <Activity className="w-6 h-6 text-amber-400 mx-auto" />
                <div className="text-sm font-semibold text-white">
                  Ready for Gemini 4 Hydrogen Collaboration
                </div>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  Select a strategic focus and run synthesis to integrate Digital Financing
                  Taskforce bullion banking, IRA fiduciary compliance, and macro demand benchmarks
                  with NEOXZ hubs.
                </p>
              </div>
            )}

            {mergedCollaborations.length > 0 && (
              <div className="bg-[#0d111a] border border-white/10 rounded-xl p-4 space-y-2.5">
                <div className="text-xs font-mono text-slate-400">
                  SYNTHESIS HISTORY ({mergedCollaborations.length})
                </div>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {mergedCollaborations.map((c) => (
                    <button
                      key={c.collabId}
                      type="button"
                      onClick={() => setLatestCollab(c)}
                      className="w-full text-left p-3 bg-[#070a11] hover:border-amber-500/40 border border-white/10 rounded-lg transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between text-[11px] font-mono">
                        <span className="text-amber-300">{c.focusArea}</span>
                        <span className="text-slate-500">
                          {new Date(c.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <div className="text-xs text-slate-200 mt-1 line-clamp-2">{c.summary}</div>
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
}
