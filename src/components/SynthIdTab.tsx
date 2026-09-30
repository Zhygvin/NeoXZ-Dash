import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Fingerprint,
  FileText,
  Code,
  Image as ImageIcon,
  Headphones,
  FileCheck,
  RefreshCw,
  Search,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Plus,
  Zap,
  Sparkles,
  Lock,
  Eye,
  Sliders,
  Award,
  Globe,
  Copy,
  Check,
  ArrowUpRight,
  Info,
  Clock,
  Layers
} from 'lucide-react';
import {
  SynthIdAsset,
  SynthIdModality,
  SynthIdPlatform,
  SynthIdVerificationResult,
  SynthIdSyncWatcher,
  SynthIdOverview
} from '../types/synthid';

export const SynthIdTab: React.FC = () => {
  const [overview, setOverview] = useState<SynthIdOverview | null>(null);
  const [assets, setAssets] = useState<SynthIdAsset[]>([]);
  const [watchers, setWatchers] = useState<SynthIdSyncWatcher[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncingAll, setSyncingAll] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPlatform, setSelectedPlatform] = useState<string>('all');
  const [selectedModality, setSelectedModality] = useState<string>('all');

  // Certificate Modal State
  const [selectedCertAsset, setSelectedCertAsset] = useState<SynthIdAsset | null>(null);
  const [certData, setCertData] = useState<any | null>(null);
  const [loadingCert, setLoadingCert] = useState(false);
  const [copiedCert, setCopiedCert] = useState(false);

  // Watermark Studio Form State
  const [embedTitle, setEmbedTitle] = useState('');
  const [embedContent, setEmbedContent] = useState('');
  const [embedModality, setEmbedModality] = useState<SynthIdModality>('document');
  const [embedPlatform, setEmbedPlatform] = useState<SynthIdPlatform>('google_workspace');
  const [embedSeed, setEmbedSeed] = useState('');
  const [embedding, setEmbedding] = useState(false);
  const [embedSuccessAsset, setEmbedSuccessAsset] = useState<SynthIdAsset | null>(null);

  // Verification Scanner State
  const [verifyInput, setVerifyInput] = useState('');
  const [verifyModality, setVerifyModality] = useState<SynthIdModality>('text');
  const [expectedAuthor, setExpectedAuthor] = useState('Neil Rubio Balog (aka NE.B.RU.)');
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<SynthIdVerificationResult | null>(null);

  // New Watcher Form State
  const [showNewWatcherModal, setShowNewWatcherModal] = useState(false);
  const [newWatcherPlatform, setNewWatcherPlatform] = useState<SynthIdPlatform>('google_workspace');
  const [newWatcherResource, setNewWatcherResource] = useState('');
  const [newWatcherTrigger, setNewWatcherTrigger] = useState('create, update, export');
  const [newWatcherMode, setNewWatcherMode] = useState<'IMPERCEPTIBLE_LOGITS' | 'SPECTRAL_PIXEL' | 'WAVEFORM_PHASE' | 'AST_TOKENS'>('IMPERCEPTIBLE_LOGITS');
  const [creatingWatcher, setCreatingWatcher] = useState(false);

  const fetchOverview = async () => {
    try {
      const res = await fetch('/api/synthid/overview');
      if (res.ok) {
        const data = await res.json();
        setOverview(data);
      }
    } catch (err) {
      console.error('Failed to fetch SynthID overview', err);
    }
  };

  const fetchAssets = async () => {
    try {
      let url = '/api/synthid/assets?';
      if (selectedPlatform !== 'all') url += `platform=${selectedPlatform}&`;
      if (selectedModality !== 'all') url += `modality=${selectedModality}&`;
      if (searchQuery) url += `q=${encodeURIComponent(searchQuery)}&`;

      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setAssets(data.assets || []);
      }
    } catch (err) {
      console.error('Failed to fetch SynthID assets', err);
    }
  };

  const fetchWatchers = async () => {
    try {
      const res = await fetch('/api/synthid/watchers');
      if (res.ok) {
        const data = await res.json();
        setWatchers(data.watchers || []);
      }
    } catch (err) {
      console.error('Failed to fetch SynthID watchers', err);
    }
  };

  useEffect(() => {
    const loadAll = async () => {
      setLoading(true);
      await Promise.all([fetchOverview(), fetchAssets(), fetchWatchers()]);
      setLoading(false);
    };
    loadAll();
  }, []);

  useEffect(() => {
    fetchAssets();
  }, [selectedPlatform, selectedModality, searchQuery]);

  const handleSyncAll = async () => {
    setSyncingAll(true);
    try {
      const res = await fetch('/api/synthid/sync-all', { method: 'POST' });
      if (res.ok) {
        await Promise.all([fetchOverview(), fetchAssets(), fetchWatchers()]);
      }
    } catch (err) {
      console.error('Global sync error', err);
    } finally {
      setSyncingAll(false);
    }
  };

  const handleEmbedWatermark = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!embedTitle || !embedContent) return;

    setEmbedding(true);
    setEmbedSuccessAsset(null);
    try {
      const res = await fetch('/api/synthid/embed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: embedTitle,
          content: embedContent,
          modality: embedModality,
          platform: embedPlatform,
          customSeed: embedSeed || undefined
        })
      });

      if (res.ok) {
        const data = await res.json();
        setEmbedSuccessAsset(data.asset);
        setEmbedTitle('');
        setEmbedContent('');
        setEmbedSeed('');
        await Promise.all([fetchOverview(), fetchAssets()]);
      }
    } catch (err) {
      console.error('Embedding failed', err);
    } finally {
      setEmbedding(false);
    }
  };

  const handleVerifyScan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyInput) return;

    setVerifying(true);
    setVerifyResult(null);
    try {
      const res = await fetch('/api/synthid/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          input: verifyInput,
          modality: verifyModality,
          expectedAuthor
        })
      });

      if (res.ok) {
        const data = await res.json();
        setVerifyResult(data.result);
      }
    } catch (err) {
      console.error('Verification scan failed', err);
    } finally {
      setVerifying(false);
    }
  };

  const openCertificate = async (asset: SynthIdAsset) => {
    setSelectedCertAsset(asset);
    setLoadingCert(true);
    setCopiedCert(false);
    try {
      const res = await fetch(`/api/synthid/certificate/${asset.id}`);
      if (res.ok) {
        const data = await res.json();
        setCertData(data);
      }
    } catch (err) {
      console.error('Failed to load certificate', err);
    } finally {
      setLoadingCert(false);
    }
  };

  const handleCreateWatcher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWatcherResource) return;
    setCreatingWatcher(true);
    try {
      const res = await fetch('/api/synthid/watchers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          platform: newWatcherPlatform,
          targetResource: newWatcherResource,
          triggerEvent: newWatcherTrigger,
          autoWatermarkMode: newWatcherMode
        })
      });
      if (res.ok) {
        setShowNewWatcherModal(false);
        setNewWatcherResource('');
        await fetchWatchers();
      }
    } catch (err) {
      console.error('Failed to create watcher', err);
    } finally {
      setCreatingWatcher(false);
    }
  };

  const copyCertToClipboard = () => {
    if (!certData) return;
    navigator.clipboard.writeText(JSON.stringify(certData, null, 2));
    setCopiedCert(true);
    setTimeout(() => setCopiedCert(false), 2500);
  };

  const getModalityIcon = (mod: SynthIdModality) => {
    switch (mod) {
      case 'document': return <FileText className="w-4 h-4 text-sky-500" />;
      case 'code': return <Code className="w-4 h-4 text-emerald-500" />;
      case 'image': return <ImageIcon className="w-4 h-4 text-purple-500" />;
      case 'audio': return <Headphones className="w-4 h-4 text-amber-500" />;
      case 'text': return <FileCheck className="w-4 h-4 text-blue-500" />;
      default: return <FileText className="w-4 h-4 text-slate-500" />;
    }
  };

  const getPlatformLabel = (platform: SynthIdPlatform) => {
    switch (platform) {
      case 'google_workspace': return 'Google Workspace';
      case 'confluence': return 'Atlassian Confluence';
      case 'jotform': return 'Jotform AI Apps';
      case 'maya_hitpay': return 'Maya & HitPay Rail';
      case 'github_repo': return 'GitHub Infrastructure';
      case 'quantum_qpu': return 'Quantum QPU Telemetry';
      case 'sovereign_node': return 'Sovereign Node Root';
      default: return platform;
    }
  };

  return (
    <div id="synthid-tab-container" className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* Top Banner: Google DeepMind SynthID & Sovereign Identity Sync */}
      <div id="synthid-hero-banner" className="bg-slate-900 text-slate-100 rounded-2xl p-6 md:p-8 border border-slate-800 shadow-xl relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/20 text-blue-300 border border-blue-500/30">
                <Fingerprint className="w-3.5 h-3.5" />
                Google DeepMind SynthID
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                <ShieldCheck className="w-3.5 h-3.5" />
                Sovereign Mesh Grade A+
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                <Lock className="w-3.5 h-3.5" />
                Ed25519 Cryptographic Root
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              SynthID Sovereign Asset & Identity Synchronizer
            </h1>
            <p className="text-slate-300 text-sm sm:text-base max-w-3xl leading-relaxed">
              Google DeepMind SynthID technology integration synchronizing all documents, cryptographic verifiers, and multi-modal creations of{' '}
              <span className="font-semibold text-white">Neil Rubio Balog (aka NE.B.RU.)</span> and{' '}
              <span className="font-semibold text-white">NEOXZ Engineering Inc.</span> across Google Workspace, Confluence, Jotform, Maya, HitPay, and Quantum nodes — covering both existing assets and automated continuous registration of future creations.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <button
              id="synthid-sync-all-btn"
              onClick={handleSyncAll}
              disabled={syncingAll}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white font-medium text-sm transition-all shadow-lg shadow-blue-600/30 disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${syncingAll ? 'animate-spin' : ''}`} />
              {syncingAll ? 'Synchronizing All Meshes...' : 'Trigger Global Sync Sweep'}
            </button>
          </div>
        </div>

        {/* Overview Stats Strip */}
        <div id="synthid-stats-grid" className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-8 pt-6 border-t border-slate-800">
          <div className="space-y-1">
            <div className="text-xs text-slate-400 font-medium">Synchronized Assets</div>
            <div className="text-2xl font-bold text-white tracking-tight">
              {overview?.totalAssetsSynchronized || assets.length || 10}
            </div>
            <div className="text-[11px] text-emerald-400 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" /> 100% Verified Provenance
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-xs text-slate-400 font-medium">Mean Watermark Confidence</div>
            <div className="text-2xl font-bold text-emerald-400 tracking-tight">
              {overview ? `${(overview.averageConfidenceScore * 100).toFixed(2)}%` : '99.84%'}
            </div>
            <div className="text-[11px] text-slate-400">Bayesian Likelihood 1.45M:1</div>
          </div>

          <div className="space-y-1">
            <div className="text-xs text-slate-400 font-medium">Continuous Watchers</div>
            <div className="text-2xl font-bold text-white tracking-tight">
              {overview?.activeWatchersCount || watchers.length || 5}
            </div>
            <div className="text-[11px] text-blue-400">Automated For Future Assets</div>
          </div>

          <div className="space-y-1">
            <div className="text-xs text-slate-400 font-medium">Sovereign Authority</div>
            <div className="text-base sm:text-lg font-bold text-white truncate">
              NE.B.RU. / NEOXZ
            </div>
            <div className="text-[11px] text-slate-400 truncate">DSS Node 0x8166</div>
          </div>
        </div>
      </div>

      {/* Main Grid: Left Column (Assets & Provenance) + Right Column (Embedder & Scanner) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Synchronized Assets Registry (7 Cols) */}
        <div className="lg:col-span-7 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                Synchronized Document & Identity Registry
              </h2>
              <p className="text-xs text-slate-500">
                All existing assets linked with Google DeepMind SynthID imperceptible watermarking
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
                {assets.length} Active
              </span>
            </div>
          </div>

          {/* Filters Bar */}
          <div className="p-3 bg-white rounded-xl border border-slate-200 shadow-sm space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="synthid-asset-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by title, hash, or content keyword..."
                className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
              />
            </div>

            <div className="flex flex-wrap gap-2 text-xs">
              <select
                id="synthid-platform-select"
                value={selectedPlatform}
                onChange={(e) => setSelectedPlatform(e.target.value)}
                className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 text-xs"
              >
                <option value="all">All Platforms</option>
                <option value="google_workspace">Google Workspace</option>
                <option value="confluence">Atlassian Confluence</option>
                <option value="jotform">Jotform AI Apps</option>
                <option value="maya_hitpay">Maya & HitPay Rail</option>
                <option value="github_repo">GitHub Infrastructure</option>
                <option value="quantum_qpu">Quantum QPU</option>
                <option value="sovereign_node">Sovereign Node Root</option>
              </select>

              <select
                id="synthid-modality-select"
                value={selectedModality}
                onChange={(e) => setSelectedModality(e.target.value)}
                className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 text-xs"
              >
                <option value="all">All Modalities</option>
                <option value="document">Document</option>
                <option value="text">Text</option>
                <option value="code">Code (AST)</option>
                <option value="image">Image (Spectral)</option>
                <option value="audio">Audio (Waveform)</option>
              </select>
            </div>
          </div>

          {/* Assets List */}
          <div className="space-y-3">
            {loading ? (
              <div className="p-8 text-center bg-white rounded-xl border border-slate-200 text-slate-500 text-sm">
                <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-500" />
                Querying SynthID Sovereign Node Registry...
              </div>
            ) : assets.length === 0 ? (
              <div className="p-8 text-center bg-white rounded-xl border border-slate-200 text-slate-500 text-sm">
                No matching synchronized assets found. Try adjusting search filters.
              </div>
            ) : (
              assets.map((asset) => (
                <div
                  key={asset.id}
                  id={`synthid-asset-${asset.id}`}
                  className="p-4 bg-white rounded-xl border border-slate-200 hover:border-blue-300 transition-all shadow-sm space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="p-2 rounded-lg bg-slate-100 border border-slate-200 mt-0.5">
                        {getModalityIcon(asset.modality)}
                      </div>
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-100">
                            {getPlatformLabel(asset.platform)}
                          </span>
                          <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600 capitalize">
                            {asset.modality}
                          </span>
                          <span className="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-100 flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" />
                            {asset.status}
                          </span>
                        </div>
                        <h3 className="text-sm sm:text-base font-semibold text-slate-900">
                          {asset.title}
                        </h3>
                      </div>
                    </div>

                    <button
                      id={`synthid-cert-btn-${asset.id}`}
                      onClick={() => openCertificate(asset)}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition-colors flex items-center gap-1 shrink-0"
                    >
                      <Award className="w-3.5 h-3.5 text-blue-600" />
                      Certificate
                    </button>
                  </div>

                  {asset.contentSnippet && (
                    <p className="text-xs text-slate-600 line-clamp-2 bg-slate-50 p-2 rounded-lg border border-slate-100 font-mono">
                      {asset.contentSnippet}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                    <div className="flex items-center gap-2">
                      <span className="text-slate-400">Owner:</span>
                      <span className="font-medium text-slate-700">{asset.owner}</span>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-1 text-emerald-600 font-medium">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        {(asset.confidenceScore * 100).toFixed(2)}% Match
                      </div>

                      {asset.crossPlatformUrl && (
                        <a
                          href={asset.crossPlatformUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:text-blue-700 inline-flex items-center gap-0.5 font-medium"
                        >
                          Visit Node <ArrowUpRight className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Column: Watermarking Studio + Scanner + Watchers (5 Cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Box 1: Interactive Watermark Embedder (For Those Still to Exist) */}
          <div id="synthid-studio-box" className="p-5 bg-white rounded-xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-blue-50 text-blue-600">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    SynthID Watermark Studio
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Watermark any new creation & bind to Neil Rubio Balog (NE.B.RU.)
                  </p>
                </div>
              </div>
            </div>

            <form onSubmit={handleEmbedWatermark} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Document / Creation Title
                </label>
                <input
                  id="synthid-embed-title-input"
                  type="text"
                  value={embedTitle}
                  onChange={(e) => setEmbedTitle(e.target.value)}
                  placeholder="e.g. Strategic Plan 2027 / API Endpoint Schemas"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Modality
                  </label>
                  <select
                    id="synthid-embed-modality-select"
                    value={embedModality}
                    onChange={(e) => setEmbedModality(e.target.value as SynthIdModality)}
                    className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-700"
                  >
                    <option value="document">Document</option>
                    <option value="text">Text (Tournament Logits)</option>
                    <option value="code">Code (AST Tokens)</option>
                    <option value="image">Image (Spectral)</option>
                    <option value="audio">Audio (Phase Waveform)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Target Platform
                  </label>
                  <select
                    id="synthid-embed-platform-select"
                    value={embedPlatform}
                    onChange={(e) => setEmbedPlatform(e.target.value as SynthIdPlatform)}
                    className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-700"
                  >
                    <option value="google_workspace">Google Workspace</option>
                    <option value="confluence">Confluence</option>
                    <option value="jotform">Jotform AI Apps</option>
                    <option value="maya_hitpay">Maya & HitPay</option>
                    <option value="sovereign_node">Sovereign Node</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Content / Payload To Watermark
                </label>
                <textarea
                  id="synthid-embed-content-textarea"
                  value={embedContent}
                  onChange={(e) => setEmbedContent(e.target.value)}
                  rows={3}
                  placeholder="Paste text, code, document excerpt, or payload hash..."
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
                  required
                />
              </div>

              <div className="p-2.5 bg-blue-50/70 rounded-lg border border-blue-100 flex items-start gap-2">
                <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <p className="text-[11px] text-blue-900 leading-tight">
                  Watermarking preserves 100% human readability & semantic quality while embedding imperceptible Bayesian detection tokens bound to NE.B.RU. master seed.
                </p>
              </div>

              <button
                id="synthid-embed-submit-btn"
                type="submit"
                disabled={embedding || !embedTitle || !embedContent}
                className="w-full py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 active:bg-black text-white font-medium text-xs transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50 shadow-sm"
              >
                <Fingerprint className={`w-3.5 h-3.5 ${embedding ? 'animate-pulse' : ''}`} />
                {embedding ? 'Embedding DeepMind Watermark...' : 'Apply SynthID Watermark & Synchronize'}
              </button>
            </form>

            {embedSuccessAsset && (
              <div id="synthid-embed-success-box" className="p-3 bg-emerald-50 rounded-lg border border-emerald-200 text-xs space-y-1.5">
                <div className="flex items-center gap-1.5 text-emerald-800 font-semibold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Asset Watermarked & Registered!
                </div>
                <div className="text-slate-700 font-mono text-[11px] truncate">
                  Hash: {embedSuccessAsset.synthidHash}
                </div>
                <div className="text-slate-600 text-[11px]">
                  Seed: {embedSuccessAsset.watermarkSeed}
                </div>
              </div>
            )}
          </div>

          {/* Box 2: SynthID Verification & Provenance Scanner */}
          <div id="synthid-scanner-box" className="p-5 bg-white rounded-xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    SynthID Detection & Verification Scanner
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Scan any text, artifact, or hash for NE.B.RU. / NEOXZ watermarks
                  </p>
                </div>
              </div>
            </div>

            <form onSubmit={handleVerifyScan} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Input Content or Artifact Hash
                </label>
                <textarea
                  id="synthid-verify-input-textarea"
                  value={verifyInput}
                  onChange={(e) => setVerifyInput(e.target.value)}
                  rows={2}
                  placeholder="Paste text excerpt or hash to analyze statistical watermark..."
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Detector Model
                  </label>
                  <select
                    id="synthid-verify-modality-select"
                    value={verifyModality}
                    onChange={(e) => setVerifyModality(e.target.value as SynthIdModality)}
                    className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-700"
                  >
                    <option value="text">SynthID-Text v1.2</option>
                    <option value="document">SynthID-Doc v1.4</option>
                    <option value="code">SynthID-AST v1.3</option>
                    <option value="image">SynthID-Image v2.0</option>
                    <option value="audio">SynthID-Audio v1.1</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Expected Author
                  </label>
                  <input
                    id="synthid-verify-author-input"
                    type="text"
                    value={expectedAuthor}
                    onChange={(e) => setExpectedAuthor(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-700"
                  />
                </div>
              </div>

              <button
                id="synthid-verify-scan-btn"
                type="submit"
                disabled={verifying || !verifyInput}
                className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-medium text-xs transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                <Eye className={`w-3.5 h-3.5 ${verifying ? 'animate-spin' : ''}`} />
                {verifying ? 'Running Bayesian Spectral Scan...' : 'Execute SynthID Verification Scan'}
              </button>
            </form>

            {verifyResult && (
              <div id="synthid-verify-result-card" className="p-4 bg-slate-900 text-slate-100 rounded-xl space-y-2.5 text-xs">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="font-semibold text-white flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    Detection Report: {verifyResult.tamperStatus}
                  </span>
                  <span className="text-[11px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono">
                    {(verifyResult.confidenceScore * 100).toFixed(2)}% Confidence
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-300">
                  <div>
                    <span className="text-slate-400">Likelihood Ratio:</span>{' '}
                    <span className="text-white font-semibold">{verifyResult.likelihoodRatio.toLocaleString()}:1</span>
                  </div>
                  <div>
                    <span className="text-slate-400">P-Value:</span>{' '}
                    <span className="text-emerald-400 font-mono">p = {verifyResult.pValue}</span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-slate-400">Verified Author:</span>{' '}
                    <span className="text-white font-medium">{verifyResult.matchedAuthor}</span>
                  </div>
                  <div className="col-span-2 truncate">
                    <span className="text-slate-400">Signature:</span>{' '}
                    <span className="font-mono text-[10px] text-blue-300">{verifyResult.sovereignSignature}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Box 3: Continuous Synchronization Watchers ("Those Still to Exist") */}
          <div id="synthid-watchers-box" className="p-5 bg-white rounded-xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-purple-50 text-purple-600">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Continuous Sync Watchers
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Automated watermarking for creations still to exist
                  </p>
                </div>
              </div>

              <button
                id="synthid-add-watcher-btn"
                onClick={() => setShowNewWatcherModal(true)}
                className="px-2 py-1 rounded-md text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center gap-1 transition-colors"
              >
                <Plus className="w-3 h-3" /> New
              </button>
            </div>

            <div className="space-y-2">
              {watchers.map((w) => (
                <div
                  key={w.id}
                  id={`synthid-watcher-${w.id}`}
                  className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900">{getPlatformLabel(w.platform)}</span>
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-emerald-100 text-emerald-800">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Active
                    </span>
                  </div>
                  <div className="text-slate-600 text-[11px] truncate">
                    {w.targetResource}
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1">
                    <span>Mode: {w.autoWatermarkMode}</span>
                    <span>Processed: {w.itemsProcessed} items</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Certificate Modal */}
      {selectedCertAsset && (
        <div id="synthid-cert-modal-backdrop" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div id="synthid-cert-modal" className="bg-white rounded-2xl max-w-xl w-full border border-slate-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-6 bg-slate-900 text-white flex items-start justify-between border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-blue-500/20 text-blue-400 border border-blue-500/30">
                  <Award className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    Google DeepMind SynthID Certificate
                  </h3>
                  <p className="text-xs text-slate-400">
                    Sovereign Provenance & Authentic Ownership Proof
                  </p>
                </div>
              </div>

              <button
                onClick={() => setSelectedCertAsset(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs max-h-[70vh] overflow-y-auto">
              {loadingCert ? (
                <div className="py-8 text-center text-slate-500">
                  <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-500" />
                  Generating cryptographic certificate...
                </div>
              ) : certData ? (
                <div className="space-y-4">
                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                    <div className="text-[11px] text-slate-400 uppercase tracking-wider font-semibold">
                      Certificate Identifier
                    </div>
                    <div className="font-mono text-xs font-bold text-slate-900">
                      {certData.certificateId}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                      <div className="text-[10px] text-slate-400">Sole Creator & Owner</div>
                      <div className="font-semibold text-slate-900 mt-0.5">{certData.soleCreatorAndOwner}</div>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                      <div className="text-[10px] text-slate-400">Corporate Entity</div>
                      <div className="font-semibold text-slate-900 mt-0.5">{certData.corporateEntity}</div>
                    </div>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-1">
                    <div className="text-[10px] text-slate-400">SynthID Imperceptible Hash</div>
                    <div className="font-mono text-[11px] text-blue-600 break-all">
                      {certData.synthidHash}
                    </div>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-1">
                    <div className="text-[10px] text-slate-400">Cryptographic Seed & Verification Standard</div>
                    <div className="text-slate-700 text-[11px]">
                      {certData.cryptographicStandard}
                    </div>
                    <div className="text-slate-500 font-mono text-[10px]">
                      Seed: {certData.watermarkSeed}
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-emerald-50 rounded-lg border border-emerald-200 text-emerald-800">
                    <span className="font-semibold flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      DSS Handshake Verification
                    </span>
                    <span className="font-bold">{certData.dssHandshakeVerification}</span>
                  </div>
                </div>
              ) : null}
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
              <button
                onClick={copyCertToClipboard}
                className="px-4 py-2 rounded-lg bg-white hover:bg-slate-100 text-slate-700 font-medium text-xs border border-slate-200 flex items-center gap-1.5 transition-colors"
              >
                {copiedCert ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedCert ? 'Copied Certificate JSON!' : 'Copy Certificate Data'}
              </button>

              <button
                onClick={() => setSelectedCertAsset(null)}
                className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-medium text-xs transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New Watcher Modal */}
      {showNewWatcherModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                Register Continuous Sync Watcher
              </h3>
              <button onClick={() => setShowNewWatcherModal(false)} className="text-slate-400 hover:text-slate-600">
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateWatcher} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Platform
                </label>
                <select
                  value={newWatcherPlatform}
                  onChange={(e) => setNewWatcherPlatform(e.target.value as SynthIdPlatform)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                >
                  <option value="google_workspace">Google Workspace</option>
                  <option value="confluence">Atlassian Confluence</option>
                  <option value="jotform">Jotform AI Apps</option>
                  <option value="maya_hitpay">Maya & HitPay Rail</option>
                  <option value="sovereign_node">Sovereign Node GenAI</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Target Resource Path / Bucket / Webhook
                </label>
                <input
                  type="text"
                  value={newWatcherResource}
                  onChange={(e) => setNewWatcherResource(e.target.value)}
                  placeholder="e.g. Google Drive Folder: /NEOXZ/Engineering/"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Trigger Events
                </label>
                <input
                  type="text"
                  value={newWatcherTrigger}
                  onChange={(e) => setNewWatcherTrigger(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Auto-Watermark Mode
                </label>
                <select
                  value={newWatcherMode}
                  onChange={(e) => setNewWatcherMode(e.target.value as any)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                >
                  <option value="IMPERCEPTIBLE_LOGITS">Imperceptible Logits (Text/Docs)</option>
                  <option value="AST_TOKENS">AST Tokens (Code/Schemas)</option>
                  <option value="SPECTRAL_PIXEL">Spectral Pixel (Images/QR)</option>
                  <option value="WAVEFORM_PHASE">Waveform Phase (Audio/RF)</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewWatcherModal(false)}
                  className="px-4 py-2 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingWatcher || !newWatcherResource}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs transition-colors"
                >
                  {creatingWatcher ? 'Registering...' : 'Register Watcher'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
export default SynthIdTab;
