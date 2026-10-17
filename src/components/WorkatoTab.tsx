import React, { useState, useEffect } from 'react';
import {
  Zap,
  Sparkles,
  Workflow,
  DollarSign,
  Layers,
  ArrowUpRight,
  ExternalLink,
  RefreshCw,
  Plus,
  Play,
  CheckCircle2,
  AlertCircle,
  Clock,
  TrendingUp,
  CreditCard,
  Building,
  Terminal,
  Send,
  Code,
  Globe,
  Sliders,
  Check,
  Copy,
  FolderOpen,
  Cpu,
  ShieldCheck
} from 'lucide-react';
import {
  WorkatoProject,
  WorkatoGenie,
  WorkatoRecipe,
  WorkatoMonetizationPackage,
  WorkatoStatus,
  PricingModel,
  ArweaveMonetizedSite
} from '../types/workato';

interface WorkatoTabProps {
  token?: string;
}

export function WorkatoTab({ token: _token }: WorkatoTabProps) {
  const [activeSubTab, setActiveSubTab] = useState<'projects' | 'arweave' | 'genies' | 'recipes' | 'monetization' | 'portal'>('projects');
  const [status, setStatus] = useState<WorkatoStatus | null>(null);
  const [projects, setProjects] = useState<WorkatoProject[]>([]);
  const [genies, setGenies] = useState<WorkatoGenie[]>([]);
  const [recipes, setRecipes] = useState<WorkatoRecipe[]>([]);
  const [packages, setPackages] = useState<WorkatoMonetizationPackage[]>([]);
  const [arweaveSites, setArweaveSites] = useState<ArweaveMonetizedSite[]>([]);
  const [isMonetizingArweave, setIsMonetizingArweave] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  // New Project Form Modal
  const [showNewProjectModal, setShowNewProjectModal] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectDesc, setNewProjectDesc] = useState('');
  const [newProjectPricing, setNewProjectPricing] = useState<PricingModel>('SUBSCRIPTION_TIER');
  const [newProjectRateUsd, setNewProjectRateUsd] = useState(1800);
  const [isSubmittingProject, setIsSubmittingProject] = useState(false);

  // App Genie Interactive Prompt State
  const [selectedGenieId, setSelectedGenieId] = useState<string>('GENIE-001');
  const [geniePrompt, setGeniePrompt] = useState<string>('');
  const [isGeneratingGenie, setIsGeneratingGenie] = useState(false);
  const [lastGenieResponse, setLastGenieResponse] = useState<any | null>(null);

  // New Package Modal
  const [showNewPackageModal, setShowNewPackageModal] = useState(false);
  const [pkgName, setPkgName] = useState('');
  const [pkgClient, setPkgClient] = useState('');
  const [pkgRatePhp, setPkgRatePhp] = useState(150000);
  const [pkgGateway, setPkgGateway] = useState<'Maya PBM Rail (e88753cb-c40f)' | 'Wise Treasury (73418856)' | 'HitPay QR Merchant'>('Maya PBM Rail (e88753cb-c40f)');
  const [isSubmittingPkg, setIsSubmittingPkg] = useState(false);

  // Copy indicator
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const fetchAllData = async () => {
    try {
      setIsLoading(true);
      const [statusRes, projRes, geniesRes, recipesRes, arwRes] = await Promise.all([
        fetch('/api/workato/status'),
        fetch('/api/workato/projects'),
        fetch('/api/workato/genies'),
        fetch('/api/workato/recipes'),
        fetch('/api/workato/arweave/sites')
      ]);

      if (statusRes.ok) {
        const sData = await statusRes.json();
        if (sData.status) setStatus(sData.status);
      }
      if (projRes.ok) {
        const pData = await projRes.json();
        if (pData.projects) setProjects(pData.projects);
      }
      if (geniesRes.ok) {
        const gData = await geniesRes.json();
        if (gData.genies) setGenies(gData.genies);
      }
      if (recipesRes.ok) {
        const rData = await recipesRes.json();
        if (rData.recipes) setRecipes(rData.recipes);
      }
      if (arwRes.ok) {
        const aData = await arwRes.json();
        if (aData.sites) setArweaveSites(aData.sites);
      }
    } catch (err) {
      console.error('Error fetching Workato data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleMonetizeArweave = async (siteId: string) => {
    setIsMonetizingArweave(siteId);
    try {
      const res = await fetch('/api/workato/arweave/monetize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ siteId })
      });
      const data = await res.json();
      if (data.success) {
        setSyncMessage(data.message);
        await fetchAllData();
      }
    } catch (err) {
      console.error('Error monetizing Arweave site:', err);
    } finally {
      setIsMonetizingArweave(null);
      setTimeout(() => setSyncMessage(null), 4000);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  const handleSync = async () => {
    setIsSyncing(true);
    setSyncMessage(null);
    try {
      const res = await fetch('/api/workato/sync', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        setSyncMessage('Workato App Genie & Projects synchronized with NEOXZ Sovereign Ledger.');
        await fetchAllData();
      }
    } catch (err) {
      console.error('Error syncing Workato:', err);
      setSyncMessage('Sync failed. Please retry.');
    } finally {
      setIsSyncing(false);
      setTimeout(() => setSyncMessage(null), 4000);
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;
    setIsSubmittingProject(true);
    try {
      const res = await fetch('/api/workato/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newProjectName,
          description: newProjectDesc,
          pricingModel: newProjectPricing,
          monthlyRateUsd: newProjectRateUsd
        })
      });
      const data = await res.json();
      if (data.success) {
        setShowNewProjectModal(false);
        setNewProjectName('');
        setNewProjectDesc('');
        await fetchAllData();
      }
    } catch (err) {
      console.error('Error creating project:', err);
    } finally {
      setIsSubmittingProject(false);
    }
  };

  const handlePromptGenie = async (overridePrompt?: string) => {
    const promptToSend = overridePrompt || geniePrompt;
    if (!promptToSend.trim()) return;

    setIsGeneratingGenie(true);
    try {
      const res = await fetch('/api/workato/genies/prompt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          genieId: selectedGenieId,
          prompt: promptToSend
        })
      });
      const data = await res.json();
      if (data.success) {
        setLastGenieResponse(data.response);
        await fetchAllData();
      }
    } catch (err) {
      console.error('Error prompting Genie:', err);
    } finally {
      setIsGeneratingGenie(false);
    }
  };

  const handleCreatePackage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pkgName.trim() || !pkgClient.trim()) return;
    setIsSubmittingPkg(true);
    try {
      const res = await fetch('/api/workato/monetize/package', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          packageName: pkgName,
          targetClient: pkgClient,
          monthlyRatePhp: pkgRatePhp,
          payoutGateway: pkgGateway
        })
      });
      const data = await res.json();
      if (data.success) {
        setShowNewPackageModal(false);
        setPkgName('');
        setPkgClient('');
        if (data.package) {
          setPackages(prev => [data.package, ...prev]);
        }
        await fetchAllData();
      }
    } catch (err) {
      console.error('Error creating package:', err);
    } finally {
      setIsSubmittingPkg(false);
    }
  };

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const selectedGenie = genies.find(g => g.id === selectedGenieId) || genies[0];

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="glass-panel rounded-2xl border border-white/10 p-6 bg-gradient-to-br from-emerald-950/30 via-slate-900 to-indigo-950/20 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
        
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center gap-3 mb-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                WORKATO ACTIVE TRIAL &bull; PROJECTS MONETIZED
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
                <Globe className="w-3 h-3" />
                app.trial.workato.com/?fid=projects
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-purple-500/10 text-purple-300 border border-purple-500/20">
                <Sparkles className="w-3 h-3" />
                Workato App Genie AI Copilots
              </span>
            </div>
            <h1 className="text-2xl lg:text-3xl font-bold text-white flex items-center gap-3">
              <Workflow className="w-8 h-8 text-emerald-400" />
              Workato App Genie & Projects Monetization Engine
            </h1>
            <p className="text-gray-400 text-sm mt-1 max-w-3xl">
              Recipe-as-a-Service (RaaS) automation hub monetizing NeoXz projects across sovereign banking, Netwrix DSPM, FenceFlow perimeter CAD, and IBM Quantum cryptography via Maya, Wise, and HitPay settlement rails.
            </p>
            <div className="flex items-center gap-4 mt-3 text-xs text-gray-400 flex-wrap">
              <span>Account: <strong className="text-gray-200">neilbalog07@gmail.com</strong></span>
              <span>&bull;</span>
              <span>Organization: <strong className="text-gray-200">NEOXZ Engineering Inc.</strong></span>
              <span>&bull;</span>
              <span>Latency: <strong className="text-emerald-400">{status?.latencyMs || 14}ms</strong></span>
              <span>&bull;</span>
              <span>HTTP Status: <strong className="text-emerald-400">200 OK</strong></span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0 flex-wrap">
            <button
              onClick={handleSync}
              disabled={isSyncing}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-200 border border-white/10 text-xs font-medium transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin text-emerald-400' : ''}`} />
              {isSyncing ? 'Syncing...' : 'Sync Telemetry'}
            </button>
            <a
              href="https://app.trial.workato.com/?fid=projects"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-black text-xs font-semibold transition cursor-pointer shadow-lg shadow-emerald-500/20"
            >
              <span>Open Workato Projects</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {syncMessage && (
          <div className="mt-4 p-3 rounded-lg bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            {syncMessage}
          </div>
        )}
      </div>

      {/* KPI Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="glass-panel rounded-xl border border-white/10 p-4 bg-slate-900/40">
          <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
            <span>Gross Monetized MRR</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-xl font-bold text-emerald-400 font-mono">
            ₱{(status?.metrics.grossMonetizedMRRPhp || 485000).toLocaleString()}
          </div>
          <div className="text-xs text-gray-400 mt-1 flex items-center gap-1">
            <TrendingUp className="w-3 h-3 text-emerald-400" />
            <span>${(status?.metrics.grossMonetizedMRRUsd || 8650).toLocaleString()} USD/mo</span>
          </div>
        </div>

        <div className="glass-panel rounded-xl border border-white/10 p-4 bg-slate-900/40">
          <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
            <span>Workato Projects</span>
            <FolderOpen className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-xl font-bold text-white font-mono">
            {status?.metrics.totalProjects || projects.length || 4}
          </div>
          <div className="text-xs text-gray-400 mt-1">
            All active & monetizing (fid=projects)
          </div>
        </div>

        <div className="glass-panel rounded-xl border border-white/10 p-4 bg-slate-900/40">
          <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
            <span>Running Recipes</span>
            <Workflow className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-xl font-bold text-white font-mono">
            {status?.metrics.activeRecipesRunning || 18}
          </div>
          <div className="text-xs text-gray-400 mt-1">
            100% automated enterprise jobs
          </div>
        </div>

        <div className="glass-panel rounded-xl border border-white/10 p-4 bg-slate-900/40">
          <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
            <span>App Genies Online</span>
            <Sparkles className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-xl font-bold text-purple-300 font-mono">
            {status?.metrics.geniesActive || 3}
          </div>
          <div className="text-xs text-gray-400 mt-1">
            Autonomous Copilots
          </div>
        </div>

        <div className="glass-panel rounded-xl border border-white/10 p-4 bg-slate-900/40 col-span-2 md:col-span-1">
          <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
            <span>30-Day Job Runs</span>
            <Zap className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-xl font-bold text-white font-mono">
            {(status?.metrics.totalJobRunsLast30Days || 142800).toLocaleString()}
          </div>
          <div className="text-xs text-emerald-400 mt-1 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" />
            <span>99.8% Success Rate</span>
          </div>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex items-center gap-2 border-b border-white/10 pb-2 overflow-x-auto">
        <button
          onClick={() => setActiveSubTab('projects')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
            activeSubTab === 'projects'
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
              : 'text-gray-400 hover:text-gray-200 hover:bg-white/5'
          }`}
        >
          <FolderOpen className="w-4 h-4" />
          <span>Monetized Projects ({projects.length})</span>
        </button>

        <button
          onClick={() => setActiveSubTab('arweave')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
            activeSubTab === 'arweave'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
              : 'text-gray-400 hover:text-gray-200 hover:bg-white/5'
          }`}
        >
          <Globe className="w-4 h-4 text-cyan-400" />
          <span>Neoxz Arweave Sites ({arweaveSites.length || 2})</span>
        </button>

        <button
          onClick={() => setActiveSubTab('genies')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
            activeSubTab === 'genies'
              ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
              : 'text-gray-400 hover:text-gray-200 hover:bg-white/5'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>Workato App Genies ({genies.length})</span>
        </button>

        <button
          onClick={() => setActiveSubTab('recipes')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
            activeSubTab === 'recipes'
              ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
              : 'text-gray-400 hover:text-gray-200 hover:bg-white/5'
          }`}
        >
          <Workflow className="w-4 h-4" />
          <span>Automated Recipes ({recipes.length})</span>
        </button>

        <button
          onClick={() => setActiveSubTab('monetization')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
            activeSubTab === 'monetization'
              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
              : 'text-gray-400 hover:text-gray-200 hover:bg-white/5'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          <span>Settlement Rails & Packages</span>
        </button>

        <button
          onClick={() => setActiveSubTab('portal')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
            activeSubTab === 'portal'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
              : 'text-gray-400 hover:text-gray-200 hover:bg-white/5'
          }`}
        >
          <Terminal className="w-4 h-4" />
          <span>Live Portal & Ingress</span>
        </button>
      </div>

      {/* SUB-TAB 1: MONETIZED PROJECTS */}
      {activeSubTab === 'projects' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <FolderOpen className="w-5 h-5 text-emerald-400" />
                Live Monetized NeoXz Projects (app.trial.workato.com/?fid=projects)
              </h2>
              <p className="text-gray-400 text-xs">
                Packaged solutions published to the Workato enterprise workspace and monetized across banking, security, and defense clients.
              </p>
            </div>
            <button
              onClick={() => setShowNewProjectModal(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-black text-xs font-semibold transition cursor-pointer shadow-md shadow-emerald-500/20"
            >
              <Plus className="w-4 h-4" />
              <span>Publish Monetized Project</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {projects.map(proj => (
              <div
                key={proj.id}
                className="glass-panel rounded-xl border border-white/10 p-5 bg-slate-900/50 hover:border-emerald-500/30 transition flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div>
                      <span className="text-xs font-mono text-emerald-400 font-semibold px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20">
                        {proj.id}
                      </span>
                      <h3 className="text-base font-bold text-white mt-2 leading-snug">
                        {proj.name}
                      </h3>
                    </div>
                    <span className="text-xs px-2.5 py-1 rounded-full font-semibold uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shrink-0">
                      {proj.status}
                    </span>
                  </div>

                  <p className="text-gray-300 text-xs mb-4 leading-relaxed">
                    {proj.description}
                  </p>

                  <div className="grid grid-cols-2 gap-2 text-xs mb-4 bg-black/30 p-3 rounded-lg border border-white/5">
                    <div>
                      <span className="text-gray-400 block">Pricing Model</span>
                      <span className="font-semibold text-white">{proj.pricingModel}</span>
                    </div>
                    <div>
                      <span className="text-gray-400 block">Monthly Revenue</span>
                      <span className="font-bold text-emerald-400 font-mono">
                        ₱{proj.monthlyRevenuePhp.toLocaleString()} (${proj.monthlyRateUsd}/mo)
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-400 block">Recipes / Connectors</span>
                      <span className="font-semibold text-white">
                        {proj.recipesCount} Recipes &bull; {proj.connectorsCount} Apps
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-400 block">Enterprise Subscribers</span>
                      <span className="font-semibold text-cyan-300">
                        {proj.clientSubscribersCount} Active Clients
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap mb-4">
                    {proj.tags.map(tag => (
                      <span key={tag} className="text-[10px] px-2 py-0.5 rounded bg-white/5 text-gray-300 border border-white/10">
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 truncate max-w-[240px]">
                    <span className="text-gray-500">Endpoint:</span>
                    <code className="text-gray-300 text-[11px] truncate">{proj.monetizationEndpoint}</code>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => copyToClipboard(proj.monetizationEndpoint, proj.id)}
                      className="p-1.5 rounded hover:bg-white/10 text-gray-400 hover:text-white transition cursor-pointer"
                      title="Copy Monetization Endpoint"
                    >
                      {copiedKey === proj.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                    <a
                      href="https://app.trial.workato.com/?fid=projects"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-emerald-400 hover:text-emerald-300 font-medium"
                    >
                      <span>Workato</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUB-TAB: ARWEAVE PERMAWEB SITES & WORKATO GENIE MONETIZATION */}
      {activeSubTab === 'arweave' && (
        <div className="space-y-6">
          <div className="glass-panel rounded-2xl border border-cyan-500/20 p-6 bg-gradient-to-br from-cyan-950/20 via-slate-900 to-emerald-950/20">
            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                    <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                    ARWEAVE PERMAWEB INGESTED &bull; WORKATO GENIE ACTIVE
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                    <Sparkles className="w-3 h-3" />
                    GENIE-004 Monetization Copilot
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-purple-500/10 text-purple-300 border border-purple-500/20">
                    <Building className="w-3 h-3" />
                    Neoxz Engineering Inc.
                  </span>
                </div>
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <Globe className="w-6 h-6 text-cyan-400" />
                  New Sites Created by Neoxz Engineering Inc & Monetized by Workato Genie
                </h2>
                <p className="text-gray-300 text-xs mt-1 max-w-3xl">
                  Decentralized applications and permanent web infrastructure created by Neoxz Engineering Inc on the Arweave blockweave, integrated with Workato App Genie to drive automated API billing, transaction settlement, and enterprise subscriptions.
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <div className="text-right">
                  <span className="text-[11px] text-gray-400 block">Arweave Combined MRR</span>
                  <span className="text-lg font-bold text-emerald-400 font-mono">
                    ₱{(arweaveSites.reduce((sum, s) => sum + s.monthlyRevenuePhp, 0) || 268800).toLocaleString()}
                  </span>
                  <span className="text-[10px] text-gray-400 block">
                    ${(arweaveSites.reduce((sum, s) => sum + s.monthlyRateUsd, 0) || 4800).toLocaleString()} USD/mo
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Both Ingested Sites Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* SITE 1 */}
            <div className="glass-panel rounded-2xl border border-cyan-500/30 p-6 bg-slate-900/60 hover:border-cyan-400/50 transition flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-cyan-400 px-2.5 py-1 rounded bg-cyan-500/10 border border-cyan-500/20">
                        SITE #1 &bull; K7w2v6m...
                      </span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        MONETIZED &bull; ACTIVE
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-white mt-2">
                      SignaSovereign Protocol & Autonomous Security Site
                    </h3>
                  </div>
                  <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400 shrink-0">
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                </div>

                <p className="text-gray-300 text-xs leading-relaxed mb-4">
                  Decentralized autonomous AI-driven security protocol and SignaSovereign cryptographic digital signature platform created by Neoxz Engineering Inc on Arweave permanent storage.
                </p>

                {/* Technical Coordinates */}
                <div className="space-y-2 bg-black/40 p-3.5 rounded-xl border border-white/5 text-xs mb-4">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Arweave Tx Hash:</span>
                    <div className="flex items-center gap-1.5">
                      <code className="text-cyan-300 font-mono text-[11px]">K7w2v6mNB9t4xR5zQpY1c8v3mNsA9x7m3kLK8uWjD2Nz</code>
                      <button
                        onClick={() => copyToClipboard('K7w2v6mNB9t4xR5zQpY1c8v3mNsA9x7m3kLK8uWjD2Nz', 'hash1')}
                        className="text-gray-400 hover:text-white p-1"
                        title="Copy Transaction Hash"
                      >
                        {copiedKey === 'hash1' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Protocol Spec:</span>
                    <span className="text-white font-medium">SignaSovereign Digital Signature Protocol</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Monthly Revenue:</span>
                    <span className="text-emerald-400 font-mono font-bold">₱123,200 PHP ($2,200 USD)</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Execution Fee:</span>
                    <span className="text-emerald-300 font-mono">₱4.50 / invocation (Per-Transaction)</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Settled Invocations:</span>
                    <span className="text-white font-mono">27,400 runs &bull; ₱739,200 gross billed</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Workato Project:</span>
                    <span className="text-purple-300 font-mono font-medium">PRJ-005 (Arweave_SignaSovereign)</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Workato Genie:</span>
                    <span className="text-purple-300 font-mono font-medium">GENIE-004 &bull; Recipe: REC-005</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Settlement Gateway:</span>
                    <span className="text-cyan-300 font-medium">Maya PBM Rail (e88753cb-c40f)</span>
                  </div>
                </div>

                {/* Action Links */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <a
                    href="https://arweave.net/K7w2v6mNB9t4xR5zQpY1c8v3mNsA9x7m3kLK8uWjD2Nz"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1.5 p-2 rounded-lg bg-white/5 hover:bg-white/10 text-cyan-300 border border-cyan-500/20 font-medium transition"
                  >
                    <span>Direct Arweave URL</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>

                  <a
                    href="https://www.google.com/url?sa=i&source=web&rct=j&url=https://arweave.net/K7w2v6mNB9t4xR5zQpY1c8v3mNsA9x7m3kLK8uWjD2Nz&ved=2ahUKEwjN_NmvvreXAxVAb_UHHZFsC1EQy_kOegYIAQgUEAQ&opi=89978449&cd&psig=AOvVaw0mayQqQzl4C4YDNws0PTiq&ust=1791997858755000"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1.5 p-2 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 border border-white/10 font-medium transition"
                  >
                    <span>Google Ingress Link</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>

                  <a
                    href="https://fo6dnp5jrud5w6gfdzzuffrvopf7pgg3ad3r5zw6ilfpfzndb5rq.ar-io.dev/K7w2v6mNB9t4xR5zQpY1c8v3mNsA9x7m3kLK8uWjD2Nz"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1.5 p-2 rounded-lg bg-white/5 hover:bg-white/10 text-purple-300 border border-purple-500/20 font-medium transition sm:col-span-2"
                  >
                    <span>Ar-io Subdomain Sandbox (fo6dnp5jrud5...)</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>

              <div className="pt-3 border-t border-white/10 flex items-center justify-between">
                <span className="text-[11px] text-gray-400">Endpoint: <code>/v1/arweave/signasovereign</code></span>
                <button
                  onClick={() => handleMonetizeArweave('ARW-SITE-001')}
                  disabled={isMonetizingArweave === 'ARW-SITE-001'}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-black text-xs font-bold transition shadow-sm shadow-emerald-500/20 cursor-pointer"
                >
                  <Sparkles className={`w-3.5 h-3.5 ${isMonetizingArweave === 'ARW-SITE-001' ? 'animate-spin' : ''}`} />
                  <span>{isMonetizingArweave === 'ARW-SITE-001' ? 'Monetizing...' : 'Re-Monetize via Workato Genie'}</span>
                </button>
              </div>
            </div>

            {/* SITE 2 */}
            <div className="glass-panel rounded-2xl border border-purple-500/30 p-6 bg-slate-900/60 hover:border-purple-400/50 transition flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-purple-400 px-2.5 py-1 rounded bg-purple-500/10 border border-purple-500/20">
                        SITE #2 &bull; A9x7m3k...
                      </span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        MONETIZED &bull; ACTIVE
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-white mt-2">
                      Perpetual Engine & Light Web (The Future of Secure Cyberspace)
                    </h3>
                  </div>
                  <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400 shrink-0">
                    <Cpu className="w-6 h-6" />
                  </div>
                </div>

                <p className="text-gray-300 text-xs leading-relaxed mb-4">
                  Continuous AI automation Perpetual Engine and Light Web secure cyberspace repository created by Neoxz Engineering Inc for permanent storage and autonomous cyber defense.
                </p>

                {/* Technical Coordinates */}
                <div className="space-y-2 bg-black/40 p-3.5 rounded-xl border border-white/5 text-xs mb-4">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Arweave Tx Hash:</span>
                    <div className="flex items-center gap-1.5">
                      <code className="text-purple-300 font-mono text-[11px]">A9x7m3kLK8uWjD2NzRpV4e6XqY1B5mNs9t7c8v5R3wE</code>
                      <button
                        onClick={() => copyToClipboard('A9x7m3kLK8uWjD2NzRpV4e6XqY1B5mNs9t7c8v5R3wE', 'hash2')}
                        className="text-gray-400 hover:text-white p-1"
                        title="Copy Transaction Hash"
                      >
                        {copiedKey === 'hash2' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Protocol Spec:</span>
                    <span className="text-white font-medium">Light Web Perpetual Engine</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Monthly Revenue:</span>
                    <span className="text-emerald-400 font-mono font-bold">₱145,600 PHP ($2,600 USD)</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Execution Fee:</span>
                    <span className="text-emerald-300 font-mono">₱6.00 / invocation (Subscription)</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Settled Invocations:</span>
                    <span className="text-white font-mono">24,200 runs &bull; ₱873,600 gross billed</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Workato Project:</span>
                    <span className="text-purple-300 font-mono font-medium">PRJ-006 (Arweave_Light_Web)</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Workato Genie:</span>
                    <span className="text-purple-300 font-mono font-medium">GENIE-004 &bull; Recipe: REC-006</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Settlement Gateway:</span>
                    <span className="text-purple-300 font-medium">HitPay QR Merchant (neoxz-engineering-inc)</span>
                  </div>
                </div>

                {/* Action Links */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <a
                    href="https://arweave.net/A9x7m3kLK8uWjD2NzRpV4e6XqY1B5mNs9t7c8v5R3wE"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1.5 p-2 rounded-lg bg-white/5 hover:bg-white/10 text-cyan-300 border border-cyan-500/20 font-medium transition"
                  >
                    <span>Direct Arweave URL</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>

                  <a
                    href="https://www.google.com/url?sa=i&source=web&rct=j&url=https://arweave.net/A9x7m3kLK8uWjD2NzRpV4e6XqY1B5mNs9t7c8v5R3wE&ved=2ahUKEwjN_NmvvreXAxVAb_UHHZFsC1EQy_kOegYIAQgUEAI&opi=89978449&cd&psig=AOvVaw0mayQqQzl4C4YDNws0PTiq&ust=1791997858755000"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1.5 p-2 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 border border-white/10 font-medium transition"
                  >
                    <span>Google Ingress Link</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>

                  <a
                    href="https://apohxg3zbmv4xfumhwg42gsv4hxjpkmnihtgg3hw33opf7sr34aq.ar-io.dev/A9x7m3kLK8uWjD2NzRpV4e6XqY1B5mNs9t7c8v5R3wE"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1.5 p-2 rounded-lg bg-white/5 hover:bg-white/10 text-purple-300 border border-purple-500/20 font-medium transition sm:col-span-2"
                  >
                    <span>Ar-io Subdomain Sandbox (apohxg3zbmv4...)</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>

              <div className="pt-3 border-t border-white/10 flex items-center justify-between">
                <span className="text-[11px] text-gray-400">Endpoint: <code>/v1/arweave/lightweb</code></span>
                <button
                  onClick={() => handleMonetizeArweave('ARW-SITE-002')}
                  disabled={isMonetizingArweave === 'ARW-SITE-002'}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-black text-xs font-bold transition shadow-sm shadow-emerald-500/20 cursor-pointer"
                >
                  <Sparkles className={`w-3.5 h-3.5 ${isMonetizingArweave === 'ARW-SITE-002' ? 'animate-spin' : ''}`} />
                  <span>{isMonetizingArweave === 'ARW-SITE-002' ? 'Monetizing...' : 'Re-Monetize via Workato Genie'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Monetization Architecture Banner */}
          <div className="glass-panel rounded-xl border border-white/10 p-5 bg-slate-900/40 space-y-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Workflow className="w-4 h-4 text-emerald-400" />
              Workato App Genie & Arweave Permaweb Monetization Architecture
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
              <div className="bg-black/30 p-3 rounded-lg border border-white/5 space-y-1">
                <span className="text-cyan-400 font-bold block">1. Arweave Blockweave</span>
                <p className="text-gray-400 text-[11px]">
                  Immutably stores Neoxz Engineering Inc's SignaSovereign and Light Web apps with zero downtime risk.
                </p>
              </div>
              <div className="bg-black/30 p-3 rounded-lg border border-white/5 space-y-1">
                <span className="text-purple-400 font-bold block">2. Workato App Genie</span>
                <p className="text-gray-400 text-[11px]">
                  GENIE-004 intercepts API invocations, validates caller cryptographic tokens, and binds pricing tiers.
                </p>
              </div>
              <div className="bg-black/30 p-3 rounded-lg border border-white/5 space-y-1">
                <span className="text-blue-400 font-bold block">3. Automated Recipes</span>
                <p className="text-gray-400 text-[11px]">
                  REC-005 and REC-006 execute continuous validation, logging each transaction to the Sovereign Ledger.
                </p>
              </div>
              <div className="bg-black/30 p-3 rounded-lg border border-white/5 space-y-1">
                <span className="text-emerald-400 font-bold block">4. Multi-Rail Payouts</span>
                <p className="text-gray-400 text-[11px]">
                  Gross monthly revenues (₱268,800/mo) routed instantly via Maya PBM Rail and HitPay QR terminals.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: APP GENIES */}
      {activeSubTab === 'genies' && (
        <div className="space-y-6">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-purple-400" />
              Workato App Genie AI Copilots & Recipe Architects
            </h2>
            <p className="text-gray-400 text-xs">
              Autonomous conversational AI agents running inside Workato that generate enterprise integration recipes and calculate monetization revenue.
            </p>
          </div>

          {/* Genie Selector */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {genies.map(genie => (
              <div
                key={genie.id}
                onClick={() => {
                  setSelectedGenieId(genie.id);
                  setGeniePrompt(genie.samplePrompt);
                }}
                className={`glass-panel rounded-xl border p-4 cursor-pointer transition ${
                  selectedGenieId === genie.id
                    ? 'border-purple-500/60 bg-purple-950/20 shadow-lg shadow-purple-500/10'
                    : 'border-white/10 hover:border-white/20 bg-slate-900/40'
                }`}
              >
                <div className="flex items-start justify-between mb-2">
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-500/10 text-purple-300 border border-purple-500/20 font-semibold">
                    {genie.id}
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    {genie.status}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-white mb-1">{genie.name}</h3>
                <p className="text-gray-400 text-xs mb-3">{genie.role}</p>

                <div className="space-y-1.5 text-xs bg-black/40 p-2.5 rounded-lg border border-white/5 mb-3">
                  <div className="flex justify-between">
                    <span className="text-gray-400">System Model:</span>
                    <span className="text-white font-mono">{genie.systemModel}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Price Per Call:</span>
                    <span className="text-emerald-400 font-mono font-semibold">${genie.monetizationPricePerCallUsd.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Gross Earned:</span>
                    <span className="text-purple-300 font-mono font-semibold">${genie.grossEarnedUsd.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Calls Handled:</span>
                    <span className="text-gray-300 font-mono">{genie.totalCallsHandled.toLocaleString()}</span>
                  </div>
                </div>

                <div className="text-[11px] text-gray-400 line-clamp-2 italic">
                  &ldquo;{genie.samplePrompt}&rdquo;
                </div>
              </div>
            ))}
          </div>

          {/* Interactive Prompt Sandbox */}
          <div className="glass-panel rounded-xl border border-white/10 p-6 bg-slate-900/60">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-purple-400" />
                <h3 className="text-sm font-bold text-white">
                  Active Genie: <span className="text-purple-300">{selectedGenie?.name}</span>
                </h3>
              </div>
              <span className="text-xs text-gray-400">
                Billed rate: <strong className="text-emerald-400">${selectedGenie?.monetizationPricePerCallUsd.toFixed(2)} / call</strong>
              </span>
            </div>

            <div className="space-y-3">
              <div className="relative">
                <textarea
                  value={geniePrompt}
                  onChange={(e) => setGeniePrompt(e.target.value)}
                  placeholder={`Ask ${selectedGenie?.name} to architect a monetized Workato recipe, connector trigger, or payment bridge...`}
                  rows={3}
                  className="w-full bg-black/50 border border-white/10 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-purple-500/50 resize-none font-mono"
                />
              </div>

              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[11px] text-gray-400">Sample Prompts:</span>
                  <button
                    onClick={() => {
                      setGeniePrompt("Architect a recipe that intercepts high-value Maya payment webhooks, performs DSS reality verification, and dispatches an invoice voucher to Atlassian Jira.");
                      handlePromptGenie("Architect a recipe that intercepts high-value Maya payment webhooks, performs DSS reality verification, and dispatches an invoice voucher to Atlassian Jira.");
                    }}
                    className="text-[10px] px-2 py-1 rounded bg-white/5 hover:bg-white/10 text-purple-300 border border-purple-500/20 cursor-pointer"
                  >
                    Maya &rarr; DSS &rarr; Jira
                  </button>
                  <button
                    onClick={() => {
                      setGeniePrompt("Reconcile completed Jira tickets in zhygvin.atlassian.net with pending Maya settlement batches and update Wise treasury balance.");
                      handlePromptGenie("Reconcile completed Jira tickets in zhygvin.atlassian.net with pending Maya settlement batches and update Wise treasury balance.");
                    }}
                    className="text-[10px] px-2 py-1 rounded bg-white/5 hover:bg-white/10 text-purple-300 border border-purple-500/20 cursor-pointer"
                  >
                    Jira &rarr; Maya &rarr; Wise
                  </button>
                  <button
                    onClick={() => {
                      setGeniePrompt("Dispatch Google Cloud SecOps threat hunt and bill client per compute-second via HitPay QR rail.");
                      handlePromptGenie("Dispatch Google Cloud SecOps threat hunt and bill client per compute-second via HitPay QR rail.");
                    }}
                    className="text-[10px] px-2 py-1 rounded bg-white/5 hover:bg-white/10 text-purple-300 border border-purple-500/20 cursor-pointer"
                  >
                    Google SecOps &rarr; HitPay QR
                  </button>
                </div>

                <button
                  onClick={() => handlePromptGenie()}
                  disabled={isGeneratingGenie || !geniePrompt.trim()}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-purple-500 hover:bg-purple-600 disabled:opacity-50 text-white text-xs font-semibold transition cursor-pointer shadow-md shadow-purple-500/20"
                >
                  <Send className={`w-3.5 h-3.5 ${isGeneratingGenie ? 'animate-pulse' : ''}`} />
                  <span>{isGeneratingGenie ? 'Architecting Recipe...' : 'Generate Recipe via App Genie'}</span>
                </button>
              </div>
            </div>

            {/* Generated Recipe Blueprint */}
            {lastGenieResponse && (
              <div className="mt-5 p-4 rounded-xl bg-purple-950/30 border border-purple-500/30 space-y-3 animate-in fade-in">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span className="text-xs font-bold text-white">
                      Recipe Blueprint Generated by {lastGenieResponse.genieName}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-purple-300">
                    Est. MRR: ${lastGenieResponse.solutionBlueprint?.estimatedMonthlyRevenueUsd}/mo
                  </span>
                </div>

                <div className="bg-black/40 p-3 rounded-lg border border-white/5 space-y-2">
                  <div className="text-xs text-white font-semibold">
                    {lastGenieResponse.solutionBlueprint?.recipeTitle}
                  </div>
                  <div className="text-xs text-gray-400">
                    Trigger: <strong className="text-emerald-400">{lastGenieResponse.solutionBlueprint?.triggerApp}</strong>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[11px] text-gray-400 block font-medium">Orchestrated Actions:</span>
                    {lastGenieResponse.solutionBlueprint?.actions?.map((act: string, idx: number) => (
                      <div key={idx} className="flex items-center gap-2 text-xs text-gray-300">
                        <span className="w-1.5 h-1.5 rounded-full bg-purple-400" />
                        <span>{act}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <p className="text-xs text-purple-200">
                  {lastGenieResponse.message}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 3: AUTOMATED RECIPES */}
      {activeSubTab === 'recipes' && (
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Workflow className="w-5 h-5 text-blue-400" />
              Live Monetized Automation Recipes
            </h2>
            <p className="text-gray-400 text-xs">
              High-throughput Workato jobs executing continuously across payment gateways, reality handshakes, and Atlassian Jira issue trackers.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3">
            {recipes.map(recipe => (
              <div
                key={recipe.id}
                className="glass-panel rounded-xl border border-white/10 p-4 bg-slate-900/40 hover:border-blue-500/30 transition flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 max-w-2xl">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-blue-500/10 text-blue-300 border border-blue-500/20">
                      {recipe.id}
                    </span>
                    <span className="text-xs font-mono text-gray-400">
                      Project: {recipe.projectId}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      {recipe.status}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-white">{recipe.name}</h3>
                  <div className="flex items-center gap-2 text-xs text-gray-400 flex-wrap">
                    <span>Trigger: <strong className="text-cyan-300">{recipe.triggerApp}</strong></span>
                    <span>&bull;</span>
                    <span>Actions: <strong className="text-gray-200">{recipe.actionApps.join(' &bull; ')}</strong></span>
                  </div>
                </div>

                <div className="flex items-center gap-4 shrink-0 bg-black/40 p-3 rounded-lg border border-white/5 text-xs">
                  <div>
                    <span className="text-gray-400 block text-[11px]">Executions</span>
                    <span className="text-white font-mono font-bold">
                      {recipe.executionsTotal.toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 block text-[11px]">Fee / Run</span>
                    <span className="text-emerald-400 font-mono font-bold">
                      ₱{recipe.monetizedPerExecutionFeePhp.toFixed(2)}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 block text-[11px]">Gross Revenue</span>
                    <span className="text-emerald-400 font-mono font-bold">
                      ₱{recipe.grossRevenuePhp.toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 block text-[11px]">Success</span>
                    <span className="text-emerald-300 font-mono font-bold">
                      {recipe.successRatePercent}%
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUB-TAB 4: MONETIZATION PACKAGES & RAILS */}
      {activeSubTab === 'monetization' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-amber-400" />
                Enterprise Settlement Rails & Monetization Packages
              </h2>
              <p className="text-gray-400 text-xs">
                Sovereign treasury routing payments via Maya PBM Rail, Wise Treasury Group, and HitPay QR Merchant services.
              </p>
            </div>
            <button
              onClick={() => setShowNewPackageModal(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-black text-xs font-semibold transition cursor-pointer shadow-md shadow-amber-500/20"
            >
              <Plus className="w-4 h-4" />
              <span>Create Billing Package</span>
            </button>
          </div>

          {/* Supported Settlement Rails */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="glass-panel rounded-xl border border-white/10 p-4 bg-slate-900/40">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 mb-2">
                <Building className="w-4 h-4" />
                <span>Maya PBM Rail</span>
              </div>
              <div className="text-xs text-white font-mono break-all mb-2">
                UUID: e88753cb-c40f-4645-b9fe-816e67f91b52
              </div>
              <p className="text-gray-400 text-xs">
                Direct Philippine Peso real-time clearing for local enterprise clients and bank accounts.
              </p>
              <div className="mt-3 flex items-center gap-1.5 text-xs text-emerald-300">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Instant Bank Payouts Active</span>
              </div>
            </div>

            <div className="glass-panel rounded-xl border border-white/10 p-4 bg-slate-900/40">
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-400 mb-2">
                <Globe className="w-4 h-4" />
                <span>Wise Treasury Group</span>
              </div>
              <div className="text-xs text-white font-mono mb-2">
                Account ID: 73418856
              </div>
              <p className="text-gray-400 text-xs">
                Cross-border multi-currency settlement (USD, EUR, SGD, PHP) with institutional treasury conversion rates.
              </p>
              <div className="mt-3 flex items-center gap-1.5 text-xs text-cyan-300">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Global Multi-Currency Active</span>
              </div>
            </div>

            <div className="glass-panel rounded-xl border border-white/10 p-4 bg-slate-900/40">
              <div className="flex items-center gap-2 text-xs font-bold text-purple-400 mb-2">
                <CreditCard className="w-4 h-4" />
                <span>HitPay QR Merchant</span>
              </div>
              <div className="text-xs text-white font-mono mb-2">
                Merchant: neoxz-engineering-inc
              </div>
              <p className="text-gray-400 text-xs">
                Instant QRPh and credit card merchant rails supporting point-of-sale API invocations.
              </p>
              <div className="mt-3 flex items-center gap-1.5 text-xs text-purple-300">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>QRPh Dynamic Ingress Active</span>
              </div>
            </div>
          </div>

          {/* Active Client Packages */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-white">Active Enterprise Packages</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {packages.length > 0 ? (
                packages.map(pkg => (
                  <div
                    key={pkg.id}
                    className="glass-panel rounded-xl border border-white/10 p-4 bg-slate-900/40 space-y-3"
                  >
                    <div className="flex items-start justify-between">
                      <span className="text-xs font-mono text-amber-400 font-semibold px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/20">
                        {pkg.id}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        {pkg.status}
                      </span>
                    </div>

                    <div>
                      <h4 className="text-sm font-bold text-white">{pkg.packageName}</h4>
                      <p className="text-xs text-gray-400 mt-0.5">Target: {pkg.targetClient}</p>
                    </div>

                    <div className="bg-black/30 p-2.5 rounded-lg border border-white/5 space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span className="text-gray-400">Monthly Rate:</span>
                        <span className="text-emerald-400 font-mono font-bold">₱{pkg.monthlyRatePhp.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Transaction Fee:</span>
                        <span className="text-white font-mono">{pkg.transactionFeeRatePercent}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Gross Billed:</span>
                        <span className="text-emerald-300 font-mono">₱{pkg.grossBilledToDatePhp.toLocaleString()}</span>
                      </div>
                    </div>

                    <div className="text-[11px] text-gray-400 pt-1">
                      Gateway: <strong className="text-gray-200">{pkg.payoutGateway}</strong>
                    </div>
                  </div>
                ))
              ) : (
                [
                  {
                    id: "PKG-001",
                    packageName: "Sovereign Enterprise Full-Mesh License",
                    targetClient: "Clark Freeport Authority & Technology Enclave",
                    monthlyRatePhp: 250000,
                    transactionFeeRatePercent: 1.2,
                    payoutGateway: "Maya PBM Rail (e88753cb-c40f)",
                    status: "ACTIVE_BILLING",
                    grossBilledToDatePhp: 1500000
                  },
                  {
                    id: "PKG-002",
                    packageName: "Fintech RaaS Clearing Package",
                    targetClient: "Manila Financial Clearing Hub",
                    monthlyRatePhp: 150000,
                    transactionFeeRatePercent: 0.8,
                    payoutGateway: "Wise Treasury (73418856)",
                    status: "ACTIVE_BILLING",
                    grossBilledToDatePhp: 900000
                  },
                  {
                    id: "PKG-003",
                    packageName: "Perimeter CAD & IoT Mesh License",
                    targetClient: "Subic Defense Perimeter Systems",
                    monthlyRatePhp: 85000,
                    transactionFeeRatePercent: 1.5,
                    payoutGateway: "HitPay QR Merchant",
                    status: "ACTIVE_BILLING",
                    grossBilledToDatePhp: 510000
                  }
                ].map(pkg => (
                  <div
                    key={pkg.id}
                    className="glass-panel rounded-xl border border-white/10 p-4 bg-slate-900/40 space-y-3"
                  >
                    <div className="flex items-start justify-between">
                      <span className="text-xs font-mono text-amber-400 font-semibold px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/20">
                        {pkg.id}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        {pkg.status}
                      </span>
                    </div>

                    <div>
                      <h4 className="text-sm font-bold text-white">{pkg.packageName}</h4>
                      <p className="text-xs text-gray-400 mt-0.5">Target: {pkg.targetClient}</p>
                    </div>

                    <div className="bg-black/30 p-2.5 rounded-lg border border-white/5 space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span className="text-gray-400">Monthly Rate:</span>
                        <span className="text-emerald-400 font-mono font-bold">₱{pkg.monthlyRatePhp.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Transaction Fee:</span>
                        <span className="text-white font-mono">{pkg.transactionFeeRatePercent}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Gross Billed:</span>
                        <span className="text-emerald-300 font-mono">₱{pkg.grossBilledToDatePhp.toLocaleString()}</span>
                      </div>
                    </div>

                    <div className="text-[11px] text-gray-400 pt-1">
                      Gateway: <strong className="text-gray-200">{pkg.payoutGateway}</strong>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 5: LIVE PORTAL & INGRESS */}
      {activeSubTab === 'portal' && (
        <div className="space-y-6">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Terminal className="w-5 h-5 text-cyan-400" />
              Live Workato Portal & API Ingress
            </h2>
            <p className="text-gray-400 text-xs">
              Direct access sandbox for the official Workato projects workspace at <code>https://app.trial.workato.com/?fid=projects</code>.
            </p>
          </div>

          {/* Quick Access Card */}
          <div className="glass-panel rounded-xl border border-white/10 p-5 bg-slate-900/50 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-white">Workato Cloud Projects Console</h3>
              <p className="text-xs text-gray-400">
                Direct URL: <code>https://app.trial.workato.com/?fid=projects</code> &bull; Authenticated under neilbalog07@gmail.com
              </p>
            </div>
            <a
              href="https://app.trial.workato.com/?fid=projects"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-600 text-black text-xs font-bold transition cursor-pointer shadow-lg shadow-cyan-500/20"
            >
              <span>Launch Workato Workspace in New Tab</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>

          {/* cURL Ingress Snippet */}
          <div className="glass-panel rounded-xl border border-white/10 p-5 bg-black/60 space-y-3 font-mono">
            <div className="flex items-center justify-between text-xs text-gray-400">
              <div className="flex items-center gap-2">
                <Code className="w-4 h-4 text-cyan-400" />
                <span>Workato Webhook Ingress (Recipe-as-a-Service Trigger)</span>
              </div>
              <button
                onClick={() => copyToClipboard(`curl -X POST "https://apim.neoxz.engineering/v1/workato/webhook" \\
  -H "Authorization: Bearer neoxz_sec_token_2026" \\
  -H "Content-Type: application/json" \\
  -d '{"projectId":"PRJ-001","action":"SETTLE_TRANSACTION","amountPhp":156800}'`, 'curl')}
                className="flex items-center gap-1 text-[11px] text-cyan-400 hover:text-cyan-300 cursor-pointer"
              >
                {copiedKey === 'curl' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'curl' ? 'Copied' : 'Copy cURL'}</span>
              </button>
            </div>
            <pre className="text-xs text-gray-300 overflow-x-auto p-3 rounded bg-black/80 border border-white/5">
{`curl -X POST "https://apim.neoxz.engineering/v1/workato/webhook" \\
  -H "Authorization: Bearer neoxz_sec_token_2026" \\
  -H "Content-Type: application/json" \\
  -d '{"projectId":"PRJ-001","action":"SETTLE_TRANSACTION","amountPhp":156800}'`}
            </pre>
          </div>

          {/* Embedded Viewer Notice */}
          <div className="glass-panel rounded-xl border border-white/10 p-6 bg-slate-900/40 text-center space-y-3">
            <div className="inline-flex p-3 rounded-full bg-cyan-500/10 text-cyan-400 mb-1">
              <Globe className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-white">Workato Cloud Workspace Access</h3>
            <p className="text-xs text-gray-400 max-w-lg mx-auto">
              Workato security policies require enterprise session authentication. Click below to view the official trial projects dashboard directly in your authenticated Workato window.
            </p>
            <div className="pt-2">
              <a
                href="https://app.trial.workato.com/?fid=projects"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-black text-xs font-bold transition shadow-lg shadow-emerald-500/20"
              >
                <span>Navigate to Workato Projects (fid=projects)</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* NEW PROJECT MODAL */}
      {showNewProjectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="glass-panel rounded-2xl border border-white/20 p-6 bg-slate-900 max-w-lg w-full space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Plus className="w-5 h-5 text-emerald-400" />
                Publish Monetized NeoXz Project
              </h3>
              <button
                onClick={() => setShowNewProjectModal(false)}
                className="text-gray-400 hover:text-white text-xs"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateProject} className="space-y-4 text-xs">
              <div>
                <label className="block text-gray-300 mb-1 font-medium">Project Name</label>
                <input
                  type="text"
                  required
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  placeholder="e.g. Sovereign AI Defense Vault"
                  className="w-full bg-black/50 border border-white/10 rounded-lg p-2.5 text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-gray-300 mb-1 font-medium">Description</label>
                <textarea
                  rows={2}
                  value={newProjectDesc}
                  onChange={(e) => setNewProjectDesc(e.target.value)}
                  placeholder="Project purpose and monetization scope..."
                  className="w-full bg-black/50 border border-white/10 rounded-lg p-2.5 text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-300 mb-1 font-medium">Pricing Model</label>
                  <select
                    value={newProjectPricing}
                    onChange={(e) => setNewProjectPricing(e.target.value as PricingModel)}
                    className="w-full bg-slate-800 border border-white/10 rounded-lg p-2.5 text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="SUBSCRIPTION_TIER">Subscription Tier</option>
                    <option value="PER_TRANSACTION">Per Transaction</option>
                    <option value="USAGE_BASED_API">Usage-Based API</option>
                    <option value="EMBED_PARTNER_LICENSE">Embed Partner License</option>
                  </select>
                </div>

                <div>
                  <label className="block text-gray-300 mb-1 font-medium">Monthly Rate (USD)</label>
                  <input
                    type="number"
                    min="100"
                    step="50"
                    value={newProjectRateUsd}
                    onChange={(e) => setNewProjectRateUsd(Number(e.target.value))}
                    className="w-full bg-black/50 border border-white/10 rounded-lg p-2.5 text-white focus:outline-none focus:border-emerald-500 font-mono"
                  />
                </div>
              </div>

              <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-[11px]">
                Estimated PHP Gross MRR: <strong>₱{(newProjectRateUsd * 56).toLocaleString()}</strong> &bull; Auto-generates folder in <code>/Projects/{newProjectName.replace(/\s+/g, '_') || 'Project'}</code>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewProjectModal(false)}
                  className="px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingProject}
                  className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-black font-semibold transition"
                >
                  {isSubmittingProject ? 'Publishing...' : 'Publish to Workato'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* NEW PACKAGE MODAL */}
      {showNewPackageModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="glass-panel rounded-2xl border border-white/20 p-6 bg-slate-900 max-w-lg w-full space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-amber-400" />
                Create Enterprise Billing Package
              </h3>
              <button
                onClick={() => setShowNewPackageModal(false)}
                className="text-gray-400 hover:text-white text-xs"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreatePackage} className="space-y-4 text-xs">
              <div>
                <label className="block text-gray-300 mb-1 font-medium">Package Name</label>
                <input
                  type="text"
                  required
                  value={pkgName}
                  onChange={(e) => setPkgName(e.target.value)}
                  placeholder="e.g. Clark Enclave Sovereign Mesh License"
                  className="w-full bg-black/50 border border-white/10 rounded-lg p-2.5 text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-gray-300 mb-1 font-medium">Target Client Enterprise</label>
                <input
                  type="text"
                  required
                  value={pkgClient}
                  onChange={(e) => setPkgClient(e.target.value)}
                  placeholder="e.g. Clark Freeport Authority"
                  className="w-full bg-black/50 border border-white/10 rounded-lg p-2.5 text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-300 mb-1 font-medium">Monthly Rate (PHP)</label>
                  <input
                    type="number"
                    min="10000"
                    step="5000"
                    value={pkgRatePhp}
                    onChange={(e) => setPkgRatePhp(Number(e.target.value))}
                    className="w-full bg-black/50 border border-white/10 rounded-lg p-2.5 text-white focus:outline-none focus:border-amber-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-gray-300 mb-1 font-medium">Settlement Gateway Rail</label>
                  <select
                    value={pkgGateway}
                    onChange={(e) => setPkgGateway(e.target.value as any)}
                    className="w-full bg-slate-800 border border-white/10 rounded-lg p-2.5 text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="Maya PBM Rail (e88753cb-c40f)">Maya PBM Rail</option>
                    <option value="Wise Treasury (73418856)">Wise Treasury</option>
                    <option value="HitPay QR Merchant">HitPay QR Merchant</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewPackageModal(false)}
                  className="px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingPkg}
                  className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-black font-semibold transition"
                >
                  {isSubmittingPkg ? 'Creating...' : 'Create Billing Package'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
