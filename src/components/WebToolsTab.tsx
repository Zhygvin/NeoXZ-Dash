import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Code2,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Filter,
  Globe,
  Layers,
  Lock,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Sparkles,
  Zap,
} from 'lucide-react';
import type {
  AlternativeAppRecord,
  CodeCardConfig,
  PwnedCheckResponse,
  WaybackCheckResponse,
  WebToolCategory,
  WebToolSite,
} from '../types/webTools';

interface WebToolsTabProps {
  onNavigateToTab?: (tab: string) => void;
}

type SubTabKey =
  | 'catalog'
  | 'pwned_checker'
  | 'code_card_studio'
  | 'research_resolver'
  | 'alternatives'
  | 'image_compressor';

export default function WebToolsTab({ onNavigateToTab }: WebToolsTabProps) {
  const [activeSubTab, setActiveSubTab] = useState<SubTabKey>('catalog');
  const [tools, setTools] = useState<WebToolSite[]>([]);
  const [alternatives, setAlternatives] = useState<AlternativeAppRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  // Utility 1: HIBP Pwned Checker State
  const [pwnedInput, setPwnedInput] = useState('neilbalog07@gmail.com');
  const [pwnedResult, setPwnedResult] = useState<PwnedCheckResponse | null>(null);
  const [checkingPwned, setCheckingPwned] = useState(false);

  // Utility 2: Code Card Studio State
  const [codeSnippet, setCodeSnippet] = useState<string>(
    `// DSS 18 Patent Claims - Autonomous Handshake
export function evaluateTriVariableMesh(device: string, spatial: string, contact: string) {
  const sovereignSeed = \`\${device}|\${spatial}|\${contact}\`;
  return crypto.createHmac('sha256', SOVEREIGN_KEY).update(sovereignSeed).digest('hex');
}`
  );
  const [cardTitle, setCardTitle] = useState('sovereign_handshake.ts');
  const [cardTheme, setCardTheme] = useState<'cyberpunk' | 'obsidian' | 'sunset' | 'matrix' | 'minimal'>('cyberpunk');
  const [showLineNumbers, setShowLineNumbers] = useState(true);
  const [cardPadding, setCardPadding] = useState<'sm' | 'md' | 'lg' | 'xl'>('md');
  const [generatedSvgData, setGeneratedSvgData] = useState<string | null>(null);
  const [generatedDataUrl, setGeneratedDataUrl] = useState<string | null>(null);
  const [generatingCard, setGeneratingCard] = useState(false);
  const [copiedSvg, setCopiedSvg] = useState(false);

  // Utility 3: Research & Wayback Checker State
  const [researchQuery, setResearchQuery] = useState('10.1038/s41586-023-06647-8');
  const [waybackUrl, setWaybackUrl] = useState('https://neoxz-engineering-inc.pages.dev/');
  const [waybackResult, setWaybackResult] = useState<WaybackCheckResponse | null>(null);
  const [checkingWayback, setCheckingWayback] = useState(false);

  // Utility 4: Paywall 12ft State
  const [paywallUrl, setPaywallUrl] = useState('https://www.nytimes.com/article/artificial-intelligence-advances.html');

  // Utility 6: Image Compressor State
  const [imageQuality, setImageQuality] = useState(80);
  const [originalImageSize, setOriginalImageSize] = useState<number | null>(null);
  const [compressedImageSize, setCompressedImageSize] = useState<number | null>(null);
  const [compressedDataUrl, setCompressedDataUrl] = useState<string | null>(null);

  const fetchCatalog = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/web-tools/catalog');
      if (res.ok) {
        const d = await res.json();
        setTools(d.tools || []);
        setAlternatives(d.alternatives || []);
      }
    } catch (err) {
      console.error('Failed to load web tools catalog:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCatalog();
  }, []);

  // Run HIBP Check
  const handleCheckPwned = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!pwnedInput.trim()) return;

    try {
      setCheckingPwned(true);
      const res = await fetch('/api/web-tools/pwned-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: pwnedInput.trim() }),
      });
      if (res.ok) {
        const d = await res.json();
        setPwnedResult(d.result);
      }
    } catch (err) {
      console.error('Failed to check pwned status:', err);
    } finally {
      setCheckingPwned(false);
    }
  };

  // Run Code Card Generator
  const handleGenerateCodeCard = async () => {
    try {
      setGeneratingCard(true);
      const config: CodeCardConfig = {
        code: codeSnippet,
        language: 'typescript',
        title: cardTitle,
        theme: cardTheme,
        showLineNumbers,
        padding: cardPadding,
        windowControls: true,
      };

      const res = await fetch('/api/web-tools/code-card', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
      });

      if (res.ok) {
        const d = await res.json();
        setGeneratedSvgData(d.result.svg);
        setGeneratedDataUrl(d.result.dataUrl);
      }
    } catch (err) {
      console.error('Failed to generate code card:', err);
    } finally {
      setGeneratingCard(false);
    }
  };

  useEffect(() => {
    handleGenerateCodeCard();
  }, [cardTheme, showLineNumbers, cardPadding]);

  // Run Wayback Check
  const handleCheckWayback = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!waybackUrl.trim()) return;

    try {
      setCheckingWayback(true);
      const res = await fetch('/api/web-tools/wayback-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: waybackUrl.trim() }),
      });
      if (res.ok) {
        const d = await res.json();
        setWaybackResult(d.result);
      }
    } catch (err) {
      console.error('Failed to check wayback status:', err);
    } finally {
      setCheckingWayback(false);
    }
  };

  // Handle client-side image compression
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setOriginalImageSize(file.size);
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          const dataUrl = canvas.toDataURL('image/jpeg', imageQuality / 100);
          setCompressedDataUrl(dataUrl);
          // calculate approximate size
          const head = 'data:image/jpeg;base64,';
          const size = Math.round(((dataUrl.length - head.length) * 3) / 4);
          setCompressedImageSize(size);
        }
      };
      if (typeof event.target?.result === 'string') {
        img.src = event.target.result;
      }
    };
    reader.readAsDataURL(file);
  };

  const filteredTools = tools.filter((tool) => {
    const matchesCat = selectedCategory === 'ALL' || tool.category === selectedCategory;
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      tool.name.toLowerCase().includes(q) ||
      tool.domain.toLowerCase().includes(q) ||
      tool.tagline.toLowerCase().includes(q) ||
      tool.primaryBenefit.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  return (
    <div className="space-y-6 text-[#e5e5e5] font-sans text-left">
      {/* Top Banner */}
      <div className="p-6 bg-[#0b111e] border border-white/10 rounded-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative z-10">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-cyan-500/10 border border-cyan-400/30 text-cyan-300 font-mono text-xs font-semibold uppercase">
                <Globe className="w-3.5 h-3.5" />
                <span>Web Intelligence &amp; Sieve</span>
              </span>
              <span className="flex items-center gap-1 px-2.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-400/30 text-emerald-300 font-mono text-xs">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>20 Sovereign Utility Nodes Ingested</span>
              </span>
              <span className="px-2.5 py-0.5 rounded bg-white/5 border border-white/10 text-slate-300 font-mono text-xs">
                Source: Sovereign Sieve Ingestion
              </span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white font-mono">
              Web Intelligence &amp; Utilities Hub
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-sans">
              20 high-leverage developer, research, and security utility platforms ingested from the sovereign intelligence sieve. Includes live integrations for credential breach audits (<span className="text-cyan-300 font-mono">haveibeenpwned.com</span>), presentation code artwork (<span className="text-cyan-300 font-mono">carbon</span> &amp; <span className="text-cyan-300 font-mono">ray.so</span>), literature resolvers (<span className="text-cyan-300 font-mono">sci-hub</span> &amp; <span className="text-cyan-300 font-mono">archive.org</span>), paywall bypasses (<span className="text-cyan-300 font-mono">12ft.io</span>), open-source alternatives (<span className="text-cyan-300 font-mono">alternativeto.net</span>), and media optimizers (<span className="text-cyan-300 font-mono">squoosh.app</span>).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={fetchCatalog}
              disabled={loading}
              className="flex items-center gap-2 px-3.5 py-2.5 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white rounded-lg text-xs font-mono font-semibold transition-all cursor-pointer shadow-sm"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh Sieve</span>
            </button>
          </div>
        </div>

        {/* Quick Highlights Metrics */}
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 pt-5 border-t border-white/10 text-xs font-mono">
          <div className="p-3 bg-slate-950/60 rounded-xl border border-white/5">
            <span className="text-slate-400 block text-[10px] uppercase">Ingested Sites</span>
            <span className="text-lg font-bold text-white font-mono">{tools.length || 20}</span>
          </div>
          <div className="p-3 bg-slate-950/60 rounded-xl border border-white/5">
            <span className="text-slate-400 block text-[10px] uppercase">Applied Utilities</span>
            <span className="text-lg font-bold text-cyan-300 font-mono">6 Built-in</span>
          </div>
          <div className="p-3 bg-slate-950/60 rounded-xl border border-white/5">
            <span className="text-slate-400 block text-[10px] uppercase">Breach Sieve</span>
            <span className="text-lg font-bold text-emerald-300 font-mono">k-Anonymity HIBP</span>
          </div>
          <div className="p-3 bg-slate-950/60 rounded-xl border border-white/5">
            <span className="text-slate-400 block text-[10px] uppercase">Sovereign Domain</span>
            <span className="text-xs font-bold text-purple-300 font-mono truncate">neoxz-engineering-inc</span>
          </div>
        </div>
      </div>

      {/* Sub-Navigation Tabs */}
      <div className="flex items-center gap-2 p-1.5 bg-slate-900/80 border border-white/10 rounded-xl overflow-x-auto">
        <button
          onClick={() => setActiveSubTab('catalog')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold font-mono transition-all shrink-0 cursor-pointer ${
            activeSubTab === 'catalog'
              ? 'bg-cyan-600 text-white shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Globe className="w-3.5 h-3.5" />
          <span>20 Sites Directory ({tools.length || 20})</span>
        </button>

        <button
          onClick={() => {
            setActiveSubTab('pwned_checker');
            if (!pwnedResult) handleCheckPwned();
          }}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold font-mono transition-all shrink-0 cursor-pointer ${
            activeSubTab === 'pwned_checker'
              ? 'bg-rose-600 text-white shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <ShieldAlert className="w-3.5 h-3.5 text-rose-300" />
          <span>HIBP Breach Audit</span>
        </button>

        <button
          onClick={() => setActiveSubTab('code_card_studio')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold font-mono transition-all shrink-0 cursor-pointer ${
            activeSubTab === 'code_card_studio'
              ? 'bg-purple-600 text-white shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Code2 className="w-3.5 h-3.5 text-purple-300" />
          <span>Code Card Studio (Ray/Carbon)</span>
        </button>

        <button
          onClick={() => setActiveSubTab('research_resolver')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold font-mono transition-all shrink-0 cursor-pointer ${
            activeSubTab === 'research_resolver'
              ? 'bg-blue-600 text-white shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5 text-blue-300" />
          <span>Research &amp; Wayback Resolver</span>
        </button>

        <button
          onClick={() => setActiveSubTab('alternatives')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold font-mono transition-all shrink-0 cursor-pointer ${
            activeSubTab === 'alternatives'
              ? 'bg-emerald-600 text-white shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Layers className="w-3.5 h-3.5 text-emerald-300" />
          <span>Open-Source Alternatives</span>
        </button>

        <button
          onClick={() => setActiveSubTab('image_compressor')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold font-mono transition-all shrink-0 cursor-pointer ${
            activeSubTab === 'image_compressor'
              ? 'bg-amber-600 text-white shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Zap className="w-3.5 h-3.5 text-amber-300" />
          <span>Image Compressor (Squoosh)</span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* SUB-TAB 1: 20 INGESTED TOOLS CATALOG */}
      {/* ========================================================================= */}
      {activeSubTab === 'catalog' && (
        <div className="space-y-6">
          {/* Filter Bar */}
          <div className="p-4 bg-slate-900 border border-white/10 rounded-xl space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-mono text-slate-400 font-bold mr-1">Category:</span>
                {[
                  { id: 'ALL', label: 'All 20 Sites' },
                  { id: 'security', label: 'Security & Posture' },
                  { id: 'research_knowledge', label: 'Research & Books' },
                  { id: 'dev_showcase', label: 'Developer Art' },
                  { id: 'media_creative', label: 'Media & Imaging' },
                  { id: 'utilities', label: 'Compute & Utilities' },
                ].map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold transition-all cursor-pointer ${
                      selectedCategory === cat.id
                        ? 'bg-cyan-600 text-white shadow'
                        : 'bg-slate-950 border border-white/5 text-slate-400 hover:text-white'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-500" />
                <input
                  type="text"
                  placeholder="Search by site, domain, or feature..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-950 border border-white/10 rounded-lg pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 font-mono focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>
          </div>

          {/* Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredTools.map((tool, idx) => (
              <div
                key={tool.id}
                className="p-5 bg-slate-900/90 border border-white/10 rounded-xl space-y-3 hover:border-cyan-500/40 transition-all flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-cyan-300 font-mono text-[11px] font-bold">
                        #{idx + 1}
                      </span>
                      <h3 className="text-base font-bold text-white truncate font-sans">
                        {tool.name}
                      </h3>
                    </div>

                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/10 border border-cyan-400/20 text-cyan-300 uppercase shrink-0">
                      {tool.category.replace('_', ' ')}
                    </span>
                  </div>

                  <div className="text-xs font-mono text-slate-400 truncate flex items-center gap-1.5">
                    <Globe className="w-3 h-3 text-cyan-400" />
                    <span>{tool.domain}</span>
                  </div>

                  <p className="text-xs text-slate-300 font-sans leading-relaxed">
                    {tool.primaryBenefit}
                  </p>

                  <div className="p-2.5 bg-slate-950/80 rounded border border-white/5 text-[11px] font-mono text-slate-400 space-y-1">
                    <span className="text-slate-500 block text-[10px] uppercase font-bold">Operational Note:</span>
                    <span className="text-slate-300">{tool.operationalNotes}</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                  {tool.appliedFeatureKey ? (
                    <button
                      onClick={() => {
                        if (tool.appliedFeatureKey === 'pwned_audit') setActiveSubTab('pwned_checker');
                        else if (tool.appliedFeatureKey === 'code_card_studio') setActiveSubTab('code_card_studio');
                        else if (tool.appliedFeatureKey === 'academic_resolver' || tool.appliedFeatureKey === 'wayback_checker') setActiveSubTab('research_resolver');
                        else if (tool.appliedFeatureKey === 'alternatives_finder') setActiveSubTab('alternatives');
                        else if (tool.appliedFeatureKey === 'image_compressor' || tool.appliedFeatureKey === 'media_studio') setActiveSubTab('image_compressor');
                      }}
                      className="px-2.5 py-1.5 rounded bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 text-xs font-mono font-semibold transition-all cursor-pointer flex items-center gap-1.5 border border-cyan-400/30"
                    >
                      <Zap className="w-3 h-3 text-cyan-300" />
                      <span>Launch In-App</span>
                    </button>
                  ) : (
                    <span className="text-[11px] font-mono text-slate-500">External Utility</span>
                  )}

                  <a
                    href={tool.url}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-white text-xs font-mono font-semibold transition-all flex items-center gap-1.5 shrink-0"
                  >
                    <span>Visit Site</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 2: HIBP BREACH CHECKER */}
      {/* ========================================================================= */}
      {activeSubTab === 'pwned_checker' && (
        <div className="space-y-6">
          <div className="p-6 bg-slate-900 border border-slate-800 rounded-2xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-white font-mono flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-rose-400" />
                  <span>Credential Exposure Audit (HaveIBeenPwned Sieve)</span>
                </h3>
                <p className="text-xs text-slate-400">
                  Audit founder, developer, and institutional accounts against public credential dumps using the k-Anonymity privacy model.
                </p>
              </div>

              <span className="px-3 py-1 rounded bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-mono font-semibold self-start sm:self-auto">
                13.4B+ Records Indexed
              </span>
            </div>

            <form onSubmit={handleCheckPwned} className="flex flex-col sm:flex-row items-stretch gap-2 font-mono">
              <input
                type="text"
                value={pwnedInput}
                onChange={(e) => setPwnedInput(e.target.value)}
                placeholder="Enter email address (e.g. neilbalog07@gmail.com)..."
                className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-rose-500"
              />
              <button
                type="submit"
                disabled={checkingPwned}
                className="px-5 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                {checkingPwned ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                <span>{checkingPwned ? 'Auditing...' : 'Check Compromise'}</span>
              </button>
            </form>
          </div>

          {/* Audit Results */}
          {pwnedResult && (
            <div className={`p-6 rounded-2xl border ${
              pwnedResult.isCompromised
                ? 'bg-rose-950/30 border-rose-500/50'
                : 'bg-emerald-950/30 border-emerald-500/50'
            } space-y-5`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    {pwnedResult.isCompromised ? (
                      <ShieldAlert className="w-6 h-6 text-rose-400" />
                    ) : (
                      <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                    )}
                    <h4 className="text-xl font-bold text-white font-mono">
                      {pwnedResult.isCompromised
                        ? `Pwned in ${pwnedResult.totalBreachesFound} Data Breach(es)!`
                        : 'Clean! No Breaches Found.'}
                    </h4>
                  </div>
                  <p className="text-xs text-slate-300 font-mono">
                    Account: <span className="text-white font-bold">{pwnedResult.identifier}</span> · Risk: <span className={`font-bold ${pwnedResult.riskScore === 'CRITICAL' ? 'text-rose-400' : 'text-emerald-400'}`}>{pwnedResult.riskScore}</span>
                  </p>
                </div>

                <div className="text-[11px] font-mono text-slate-400">
                  Audited at {new Date(pwnedResult.checkedAt).toLocaleTimeString()}
                </div>
              </div>

              {/* Recommendations */}
              <div className="p-4 bg-slate-950/70 rounded-xl border border-white/5 space-y-2">
                <span className="text-xs font-bold font-mono text-white block">Security Invariant Recommendations:</span>
                <ul className="space-y-1 text-xs text-slate-300 font-sans">
                  {pwnedResult.recommendations.map((rec, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-cyan-400 font-mono font-bold">•</span>
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Breaches List */}
              {pwnedResult.breaches.length > 0 && (
                <div className="space-y-3 pt-3 border-t border-white/10">
                  <span className="text-xs font-bold font-mono text-rose-300 block">Compromise Incident Details:</span>
                  <div className="space-y-3">
                    {pwnedResult.breaches.map((b) => (
                      <div key={b.name} className="p-4 bg-slate-900 border border-slate-800 rounded-xl space-y-2">
                        <div className="flex items-center justify-between text-xs font-mono">
                          <span className="text-white font-bold text-sm">{b.title}</span>
                          <span className="text-slate-400">Breach Date: {b.breachDate}</span>
                        </div>
                        <p className="text-xs text-slate-300 font-sans">{b.description}</p>
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          <span className="text-[10px] text-slate-400 font-mono self-center mr-1">Compromised Data:</span>
                          {b.dataClasses.map((dc) => (
                            <span key={dc} className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[10px] font-mono border border-rose-500/30">
                              {dc}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 3: CODE CARD STUDIO */}
      {/* ========================================================================= */}
      {activeSubTab === 'code_card_studio' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Controls & Code Editor */}
          <div className="lg:col-span-5 space-y-4">
            <div className="p-5 bg-slate-900 border border-slate-800 rounded-xl space-y-4 font-mono text-xs">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <span className="text-white font-bold uppercase tracking-wider font-mono flex items-center gap-2">
                  <Code2 className="w-4 h-4 text-purple-400" />
                  <span>Card Controls (Ray.so / Carbon)</span>
                </span>
                <span className="text-[10px] text-purple-300">SVG Generator</span>
              </div>

              <div>
                <label className="block text-slate-300 mb-1">Snippet Title / Filename:</label>
                <input
                  type="text"
                  value={cardTitle}
                  onChange={(e) => setCardTitle(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-white font-mono focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 mb-1">Theme Palette:</label>
                  <select
                    value={cardTheme}
                    onChange={(e) => setCardTheme(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-white font-mono"
                  >
                    <option value="cyberpunk">Cyberpunk Cyan</option>
                    <option value="obsidian">Obsidian Dark</option>
                    <option value="sunset">Sunset Neon</option>
                    <option value="matrix">Matrix Emerald</option>
                    <option value="minimal">Minimal Slate</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 mb-1">Padding:</label>
                  <select
                    value={cardPadding}
                    onChange={(e) => setCardPadding(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-white font-mono"
                  >
                    <option value="sm">Compact (16px)</option>
                    <option value="md">Balanced (24px)</option>
                    <option value="lg">Spacious (32px)</option>
                    <option value="xl">Poster (40px)</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-slate-300">Show Line Numbers:</span>
                <input
                  type="checkbox"
                  checked={showLineNumbers}
                  onChange={(e) => setShowLineNumbers(e.target.checked)}
                  className="w-4 h-4 accent-purple-600 rounded cursor-pointer"
                />
              </div>

              <div>
                <label className="block text-slate-300 mb-1">Source Code:</label>
                <textarea
                  rows={8}
                  value={codeSnippet}
                  onChange={(e) => setCodeSnippet(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded p-3 text-white font-mono text-xs focus:outline-none focus:border-purple-500 leading-relaxed"
                />
              </div>

              <button
                onClick={handleGenerateCodeCard}
                disabled={generatingCard}
                className="w-full py-2.5 rounded bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{generatingCard ? 'Rendering Card...' : 'Update Showcase Card'}</span>
              </button>
            </div>
          </div>

          {/* Card Preview */}
          <div className="lg:col-span-7 space-y-4">
            <div className="p-5 bg-slate-900 border border-slate-800 rounded-xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3 text-xs font-mono">
                <span className="font-bold text-white uppercase tracking-wider">Live Presentation Preview</span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      if (generatedSvgData) {
                        navigator.clipboard.writeText(generatedSvgData);
                        setCopiedSvg(true);
                        setTimeout(() => setCopiedSvg(false), 2000);
                      }
                    }}
                    className="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedSvg ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedSvg ? 'Copied SVG' : 'Copy SVG'}</span>
                  </button>

                  <button
                    onClick={() => {
                      if (generatedSvgData) {
                        const blob = new Blob([generatedSvgData], { type: 'image/svg+xml' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `${cardTitle || 'snippet'}.svg`;
                        a.click();
                      }
                    }}
                    className="px-2.5 py-1.5 rounded bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download SVG</span>
                  </button>
                </div>
              </div>

              {/* Rendered SVG Preview */}
              <div className="p-4 bg-slate-950 rounded-xl border border-slate-800/80 overflow-x-auto flex items-center justify-center min-h-[300px]">
                {generatedDataUrl ? (
                  <img
                    src={generatedDataUrl}
                    alt={cardTitle || 'Code Card'}
                    className="max-w-full h-auto rounded shadow-lg"
                  />
                ) : (
                  <span className="text-slate-500 font-mono text-xs">Generating SVG card...</span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 4: RESEARCH & WAYBACK RESOLVER */}
      {/* ========================================================================= */}
      {activeSubTab === 'research_resolver' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Academic Paper & Textbook Resolver */}
            <div className="p-5 bg-slate-900 border border-slate-800 rounded-xl space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-3 font-mono">
                <BookOpen className="w-4 h-4 text-cyan-400" />
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                  Academic Paper &amp; Textbook Sieve (Sci-Hub / LibGen)
                </h3>
              </div>

              <p className="text-xs text-slate-300 font-sans">
                Search or resolve any peer-reviewed paper by DOI, PubMed PMID, or textbook title to directly retrieve open-access publications without paywalls.
              </p>

              <div className="space-y-2 font-mono text-xs">
                <label className="text-slate-300 block">DOI, Paper URL, or Title:</label>
                <input
                  type="text"
                  value={researchQuery}
                  onChange={(e) => setResearchQuery(e.target.value)}
                  placeholder="e.g. 10.1038/s41586-023-06647-8 or title"
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-white font-mono focus:outline-none focus:border-cyan-500"
                />

                <div className="flex flex-wrap gap-2 pt-2">
                  <a
                    href={`https://sci-hub.se/${encodeURIComponent(researchQuery)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 py-2 px-3 rounded bg-cyan-600 hover:bg-cyan-500 text-white text-center font-bold flex items-center justify-center gap-1.5 cursor-pointer text-xs"
                  >
                    <span>Sci-Hub PDF</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>

                  <a
                    href={`https://libgen.is/search.php?req=${encodeURIComponent(researchQuery)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 py-2 px-3 rounded bg-blue-600 hover:bg-blue-500 text-white text-center font-bold flex items-center justify-center gap-1.5 cursor-pointer text-xs"
                  >
                    <span>Library Genesis</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>

                  <a
                    href={`https://gutenberg.org/ebooks/search/?query=${encodeURIComponent(researchQuery)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="py-2 px-3 rounded bg-slate-800 hover:bg-slate-700 text-white text-center font-semibold flex items-center justify-center gap-1.5 cursor-pointer text-xs"
                  >
                    <span>Gutenberg</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </div>

            {/* Wayback Machine Availability Checker */}
            <div className="p-5 bg-slate-900 border border-slate-800 rounded-xl space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-3 font-mono">
                <Clock className="w-4 h-4 text-purple-400" />
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                  Wayback Machine Snapshot Inspector (Archive.org)
                </h3>
              </div>

              <p className="text-xs text-slate-300 font-sans">
                Check historical webpage snapshots, recover deleted docs, and inspect prior versions stored on the Internet Archive.
              </p>

              <form onSubmit={handleCheckWayback} className="space-y-2 font-mono text-xs">
                <label className="text-slate-300 block">Target Webpage URL:</label>
                <input
                  type="text"
                  value={waybackUrl}
                  onChange={(e) => setWaybackUrl(e.target.value)}
                  placeholder="https://example.com/article"
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-white font-mono focus:outline-none focus:border-purple-500"
                />

                <button
                  type="submit"
                  disabled={checkingWayback}
                  className="w-full py-2 px-3 rounded bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold flex items-center justify-center gap-2 cursor-pointer text-xs"
                >
                  {checkingWayback ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                  <span>{checkingWayback ? 'Querying Archive API...' : 'Check Historical Snapshots'}</span>
                </button>
              </form>

              {waybackResult && (
                <div className="p-3 bg-slate-950 rounded border border-slate-800 space-y-2 font-mono text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 text-[10px]">Status:</span>
                    <span className={`font-bold ${waybackResult.isArchived ? 'text-emerald-400' : 'text-amber-400'}`}>
                      {waybackResult.isArchived ? 'SNAPSHOT FOUND' : 'NO EXACT SNAPSHOT (ARCHIVE INDEX AVAILABLE)'}
                    </span>
                  </div>

                  <a
                    href={waybackResult.closestSnapshotUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-cyan-400 hover:underline flex items-center gap-1.5 text-xs truncate"
                  >
                    <span>Open Archive.org Snapshot</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* 12ft Paywall Bypass Helper */}
          <div className="p-5 bg-slate-900 border border-slate-800 rounded-xl space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3 font-mono">
              <Zap className="w-4 h-4 text-emerald-400" />
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                12ft Ladder Article Paywall Bypass (12ft.io)
              </h3>
            </div>

            <p className="text-xs text-slate-300 font-sans">
              Bypass news article and journal paywalls without disabling JavaScript manually. 12ft loads cached crawler snapshots without client-side blockers.
            </p>

            <div className="flex flex-col sm:flex-row gap-2 font-mono text-xs">
              <input
                type="text"
                value={paywallUrl}
                onChange={(e) => setPaywallUrl(e.target.value)}
                placeholder="https://www.nytimes.com/..."
                className="flex-1 bg-slate-950 border border-slate-800 rounded px-3 py-2 text-white font-mono focus:outline-none focus:border-emerald-500"
              />
              <a
                href={`https://12ft.io/${paywallUrl}`}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center justify-center gap-1.5 shrink-0"
              >
                <span>Bypass via 12ft.io</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 5: OPEN SOURCE ALTERNATIVES */}
      {/* ========================================================================= */}
      {activeSubTab === 'alternatives' && (
        <div className="space-y-6">
          <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl flex items-center justify-between text-xs font-mono">
            <span className="text-white font-bold">Crowdsourced Open-Source Alternatives (AlternativeTo Sieve)</span>
            <span className="text-slate-400">{alternatives.length} Commercial Platforms Mapped</span>
          </div>

          <div className="space-y-4">
            {alternatives.map((item) => (
              <div key={item.id} className="p-5 bg-slate-900/90 border border-white/10 rounded-xl space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
                  <div>
                    <h4 className="text-base font-bold text-white font-sans">{item.proprietaryApp}</h4>
                    <span className="text-xs text-slate-400 font-mono">{item.category}</span>
                  </div>
                  <span className="px-2.5 py-1 rounded bg-slate-800 text-slate-300 font-mono text-xs self-start sm:self-auto">
                    {item.license}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {item.alternatives.map((alt) => (
                    <div key={alt.name} className="p-4 bg-slate-950 rounded-xl border border-white/5 space-y-2 flex flex-col justify-between">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-white text-xs font-mono">{alt.name}</span>
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                            {alt.license}
                          </span>
                        </div>
                        <p className="text-xs text-slate-300 font-sans leading-relaxed">{alt.description}</p>
                        <ul className="text-[11px] text-slate-400 font-sans space-y-0.5 pt-1">
                          {alt.pros.map((p, idx) => (
                            <li key={idx} className="flex items-center gap-1">
                              <Check className="w-3 h-3 text-cyan-400 shrink-0" />
                              <span>{p}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <a
                        href={alt.url}
                        target="_blank"
                        rel="noreferrer"
                        className="pt-2 text-cyan-400 hover:text-cyan-300 text-xs font-mono font-semibold flex items-center gap-1"
                      >
                        <span>Visit Project</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 6: IMAGE COMPRESSOR & MEDIA TOOLS */}
      {/* ========================================================================= */}
      {activeSubTab === 'image_compressor' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Squoosh-Style Local Canvas Compressor */}
            <div className="p-5 bg-slate-900 border border-slate-800 rounded-xl space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-3 font-mono">
                <Zap className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                  Client-Side Image Compressor (Squoosh Engine)
                </h3>
              </div>

              <p className="text-xs text-slate-300 font-sans">
                Compress JPEG/PNG images 100% on-device using HTML5 canvas. No server upload, zero telemetry leakage.
              </p>

              <div className="space-y-3 font-mono text-xs">
                <div>
                  <label className="text-slate-300 block mb-1">Select Image File:</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-white font-mono text-xs file:mr-3 file:py-1 file:px-2 file:rounded file:border-0 file:bg-amber-600 file:text-white file:font-semibold file:cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-slate-300">Quality Level:</span>
                    <span className="text-amber-400 font-bold">{imageQuality}%</span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="95"
                    value={imageQuality}
                    onChange={(e) => setImageQuality(Number(e.target.value))}
                    className="w-full accent-amber-500 cursor-pointer"
                  />
                </div>

                {originalImageSize !== null && compressedImageSize !== null && (
                  <div className="p-3 bg-slate-950 rounded border border-slate-800 space-y-2">
                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div>
                        <span className="text-slate-500 block">Original:</span>
                        <span className="text-white font-bold">{Math.round(originalImageSize / 1024)} KB</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Compressed:</span>
                        <span className="text-emerald-400 font-bold">{Math.round(compressedImageSize / 1024)} KB</span>
                      </div>
                    </div>

                    <div className="text-[11px] text-cyan-300 font-bold">
                      Saved {Math.max(0, Math.round(((originalImageSize - compressedImageSize) / originalImageSize) * 100))}% file size!
                    </div>

                    {compressedDataUrl && (
                      <a
                        href={compressedDataUrl}
                        download="compressed_image.jpg"
                        className="w-full py-2 px-3 rounded bg-amber-600 hover:bg-amber-500 text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer text-xs"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download Compressed Image</span>
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Quick External Media Tool Launchers */}
            <div className="p-5 bg-slate-900 border border-slate-800 rounded-xl space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-3 font-mono">
                <Layers className="w-4 h-4 text-purple-400" />
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                  Specialized Creative Tools Suite
                </h3>
              </div>

              <div className="space-y-3">
                {[
                  {
                    name: 'Photopea (photopea.com)',
                    desc: 'Full-featured Photoshop in browser with PSD/AI layer support.',
                    url: 'https://www.photopea.com',
                  },
                  {
                    name: 'Remove.bg (remove.bg)',
                    desc: '1-click AI portrait and product background eraser.',
                    url: 'https://www.remove.bg/upload',
                  },
                  {
                    name: 'Cleanup.pictures (cleanup.pictures)',
                    desc: 'AI inpainting object and watermark eraser brush.',
                    url: 'https://cleanup.pictures',
                  },
                  {
                    name: 'Shots.so (shots.so)',
                    desc: 'Create mockups with 3D tilt, Apple frames, and gradients.',
                    url: 'https://shots.so',
                  },
                ].map((item) => (
                  <div key={item.name} className="p-3 bg-slate-950 rounded border border-white/5 flex items-center justify-between gap-3">
                    <div className="space-y-0.5 min-w-0">
                      <span className="text-xs font-bold text-white block truncate font-mono">{item.name}</span>
                      <p className="text-[11px] text-slate-400 font-sans truncate">{item.desc}</p>
                    </div>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-white text-xs font-mono font-semibold flex items-center gap-1 shrink-0"
                    >
                      <span>Open</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
