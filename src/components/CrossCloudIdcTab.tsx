import React, { useEffect, useState } from 'react';
import {
  Network,
  FileText,
  ExternalLink,
  ShieldCheck,
  Send,
  RefreshCw,
  Globe,
  Layers,
  CheckCircle2,
  Atom
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend
} from 'recharts';
import {
  IDC_CROSS_CLOUD_WHITEPAPER,
  IDC_FIG_1A_USE_CASES,
  IDC_FIG_3_GENAI_CHALLENGES,
  IDC_FIG_5_CDN_PRIORITIES,
  CROSS_CLOUD_FABRIC_NODES,
  CrossCloudFabricNode,
  CrossCloudCollaborationEntry
} from '../data/idcCrossCloudData';

interface CrossCloudIdcTabProps {
  token?: string;
  onNavigateToTab?: (tab: string) => void;
}

const CLOUD_PROVIDER_OPTIONS = [
  'Google Cloud (asia-southeast1)',
  'AWS',
  'Microsoft Azure',
  'Oracle Cloud (OCI)',
  'Alibaba Cloud',
  'On-Premises Vault'
];

export const CrossCloudIdcTab: React.FC<CrossCloudIdcTabProps> = () => {
  const [subTab, setSubTab] = useState<'overview' | 'fabric' | 'collaborate' | 'document'>('overview');
  const [fabricNodes, setFabricNodes] = useState<CrossCloudFabricNode[]>(CROSS_CLOUD_FABRIC_NODES);
  const [collaborations, setCollaborations] = useState<CrossCloudCollaborationEntry[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  // Collaboration Form
  const [useCase, setUseCase] = useState<CrossCloudCollaborationEntry['useCase']>('Distributed AI/ML Workloads');
  const [selectedClouds, setSelectedClouds] = useState<string[]>([
    'Google Cloud (asia-southeast1)',
    'AWS'
  ]);
  const [notes, setNotes] = useState<string>('');
  const [runAiSynthesis, setRunAiSynthesis] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadCrossCloudStatus = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/cross-cloud/status');
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.fabricNodes)) setFabricNodes(data.fabricNodes);
      if (Array.isArray(data.collaborations)) setCollaborations(data.collaborations);
    } catch {
      // Retain default dataset on transient network errors
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCrossCloudStatus();
  }, []);

  const toggleCloud = (cloud: string) => {
    setSelectedClouds((prev) =>
      prev.includes(cloud) ? prev.filter((c) => c !== cloud) : [...prev, cloud]
    );
  };

  const handleCollaborateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notes.trim()) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/cross-cloud/collaborate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          useCase,
          targetClouds: selectedClouds.length > 0 ? selectedClouds : ['Google Cloud (asia-southeast1)'],
          notes,
          runAiSynthesis
        })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.error || 'Failed to record collaboration entry');
        return;
      }
      if (Array.isArray(data.collaborations)) {
        setCollaborations(data.collaborations);
      }
      setNotes('');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Collaboration submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Summary Card */}
      <div className="glass-panel rounded-xl border border-white/10 p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-gray-300">
              <span className="text-sky-300 font-semibold">{IDC_CROSS_CLOUD_WHITEPAPER.idcNumber}</span>
              <span aria-hidden="true">·</span>
              <span>{IDC_CROSS_CLOUD_WHITEPAPER.subtitle}</span>
              <span aria-hidden="true">·</span>
              <span>{IDC_CROSS_CLOUD_WHITEPAPER.publishedDate} ({IDC_CROSS_CLOUD_WHITEPAPER.pageCount} pages)</span>
            </div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2.5">
              <Network className="w-5 h-5 text-sky-400 shrink-0" />
              <span>{IDC_CROSS_CLOUD_WHITEPAPER.title}</span>
            </h2>
            <p className="text-sm text-gray-300 max-w-3xl leading-relaxed">
              Ingested research by {IDC_CROSS_CLOUD_WHITEPAPER.author.name} ({IDC_CROSS_CLOUD_WHITEPAPER.author.title}), integrated with Google Cloud Cross-Cloud Interconnect, Private Service Connect, Cloud NGFW, and native SASE/SSE architecture.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={() => setSubTab('document')}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-sky-600 hover:bg-sky-500 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>View Embedded PDF</span>
            </button>
            <a
              href={IDC_CROSS_CLOUD_WHITEPAPER.pdfPath}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/15 text-white border border-white/10 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5"
            >
              <span>Open PDF</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Verified Sponsor Outcome Benchmarks */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-white/10">
          {IDC_CROSS_CLOUD_WHITEPAPER.sponsorOutcomes.map((item) => (
            <div key={item.label} className="space-y-1">
              <div className="text-2xl font-bold font-mono tabular-nums text-white">{item.metric}</div>
              <div className="text-xs font-semibold text-sky-300">{item.label}</div>
              <p className="text-xs text-gray-400 leading-relaxed">{item.detail}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex items-center gap-1 p-1 bg-white/5 border border-white/10 rounded-lg w-fit overflow-x-auto">
        <button
          onClick={() => setSubTab('overview')}
          className={`px-4 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            subTab === 'overview' ? 'bg-sky-500/20 text-sky-300' : 'text-gray-300 hover:text-white'
          }`}
        >
          IDC Survey Benchmarks
        </button>
        <button
          onClick={() => setSubTab('fabric')}
          className={`px-4 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            subTab === 'fabric' ? 'bg-sky-500/20 text-sky-300' : 'text-gray-300 hover:text-white'
          }`}
        >
          Cross-Cloud Fabric ({fabricNodes.length})
        </button>
        <button
          onClick={() => setSubTab('collaborate')}
          className={`px-4 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            subTab === 'collaborate' ? 'bg-sky-500/20 text-sky-300' : 'text-gray-300 hover:text-white'
          }`}
        >
          Collaborate ({collaborations.length})
        </button>
        <button
          onClick={() => setSubTab('document')}
          className={`px-4 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            subTab === 'document' ? 'bg-sky-500/20 text-sky-300' : 'text-gray-300 hover:text-white'
          }`}
        >
          Source White Paper (28 pp)
        </button>
      </div>

      {/* Tab 1: Survey Benchmarks */}
      {subTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Fig 1A Bar Chart */}
            <div className="glass-panel rounded-xl border border-white/10 p-6 space-y-4">
              <div>
                <div className="text-xs font-mono text-gray-400">Figure 1A · FERS Wave 11 (n = 881)</div>
                <h3 className="text-sm font-semibold text-white mt-0.5">Top Enterprise Multicloud Networking Use Cases (%)</h3>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={IDC_FIG_1A_USE_CASES} layout="vertical" margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                    <XAxis type="number" stroke="#9ca3af" fontSize={11} unit="%" />
                    <YAxis dataKey="label" type="category" width={160} stroke="#d1d5db" fontSize={11} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: 'rgba(255,255,255,0.15)', fontSize: '12px' }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar dataKey="topUseCase" name="Top Use Case %" fill="#0284c7" radius={[0, 4, 4, 0]} />
                    <Bar dataKey="secondUseCase" name="Second Use Case %" fill="#38bdf8" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Fig 3 C-Suite GenAI Challenges */}
            <div className="glass-panel rounded-xl border border-white/10 p-6 space-y-4">
              <div>
                <div className="text-xs font-mono text-gray-400">Figure 3 · IDC Worldwide C-Suite Tech Survey (n = 895)</div>
                <h3 className="text-sm font-semibold text-white mt-0.5">Top Enterprise GenAI Implementation Challenges (%)</h3>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={IDC_FIG_3_GENAI_CHALLENGES} layout="vertical" margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                    <XAxis type="number" stroke="#9ca3af" fontSize={11} unit="%" />
                    <YAxis dataKey="label" type="category" width={160} stroke="#d1d5db" fontSize={11} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: 'rgba(255,255,255,0.15)', fontSize: '12px' }}
                    />
                    <Bar dataKey="percentage" name="Respondents %" fill="#10b981" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* CDN Priorities Table & Survey Takeaways */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="glass-panel rounded-xl border border-white/10 p-6 space-y-4">
              <div>
                <div className="text-xs font-mono text-gray-400">Figure 5 · Enterprise Communications Survey (n = 600)</div>
                <h3 className="text-sm font-semibold text-white mt-0.5">Top CDN Provider Selection Criteria</h3>
              </div>
              <div className="space-y-3">
                {IDC_FIG_5_CDN_PRIORITIES.map((row) => (
                  <div key={row.label} className="space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-gray-200">{row.label}</span>
                      <span className="font-mono tabular-nums text-white font-semibold">{row.percentage}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                      <div className="h-full bg-sky-400 rounded-full" style={{ width: `${row.percentage}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="glass-panel rounded-xl border border-white/10 p-6 space-y-4">
              <h3 className="text-sm font-semibold text-white">Key Takeaways Integrated into NEOXZ Mesh</h3>
              <ul className="space-y-3">
                {IDC_CROSS_CLOUD_WHITEPAPER.keySurveyHeadlines.map((h) => (
                  <li key={h.stat} className="flex items-start gap-3 pb-3 border-b border-white/10 last:border-b-0 last:pb-0">
                    <span className="text-lg font-mono font-bold tabular-nums text-emerald-400 shrink-0 w-14">
                      {h.stat}
                    </span>
                    <p className="text-xs text-gray-300 leading-relaxed">{h.summary}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Cross-Cloud Fabric Integration */}
      {subTab === 'fabric' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {fabricNodes.map((node) => (
            <div key={node.id} className="glass-panel rounded-xl border border-white/10 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-sky-300">{node.layer}</span>
                <span className="text-xs font-mono text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {node.status}
                </span>
              </div>
              <h4 className="text-base font-semibold text-white">{node.name}</h4>
              <p className="text-xs text-gray-300 leading-relaxed">{node.summary}</p>
              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-white/10 text-xs font-mono">
                <div>
                  <span className="text-gray-400 block">Capacity</span>
                  <span className="text-white tabular-nums">{node.capacity}</span>
                </div>
                <div>
                  <span className="text-gray-400 block">Reliability</span>
                  <span className="text-white tabular-nums">{node.sla}</span>
                </div>
                <div>
                  <span className="text-gray-400 block">Performance</span>
                  <span className="text-emerald-300 tabular-nums">{node.latencyDelta}</span>
                </div>
              </div>
              <div className="text-[11px] font-mono text-gray-400 pt-1">
                Connected: {node.providers.join(' · ')}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 3: Collaborative Architecture Workbench */}
      {subTab === 'collaborate' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={handleCollaborateSubmit} className="glass-panel rounded-xl border border-white/10 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Globe className="w-4 h-4 text-sky-400" />
                <span>Log Cross-Cloud Architecture Decision</span>
              </h3>
              <button
                type="button"
                onClick={loadCrossCloudStatus}
                className="text-xs text-gray-300 hover:text-white flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>Sync</span>
              </button>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-lg border border-amber-500/40 bg-amber-950/20 text-xs text-amber-200">
                {errorMsg}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-gray-300 block">Primary IDC Use Case</label>
              <select
                value={useCase}
                onChange={(e) => setUseCase(e.target.value as CrossCloudCollaborationEntry['useCase'])}
                className="w-full px-3 py-2 rounded-lg bg-black/60 border border-white/10 text-xs text-white focus:outline-none focus:border-sky-400"
              >
                <option value="Distributed AI/ML Workloads">Distributed AI/ML Workloads</option>
                <option value="Internet-Facing Applications & CDN">Internet-Facing Applications &amp; CDN</option>
                <option value="Secure Hybrid Workforce (SSE)">Secure Hybrid Workforce (SSE)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-gray-300 block">Target Clouds &amp; Interconnects</label>
              <div className="flex flex-wrap gap-2">
                {CLOUD_PROVIDER_OPTIONS.map((cloud) => {
                  const active = selectedClouds.includes(cloud);
                  return (
                    <button
                      key={cloud}
                      type="button"
                      onClick={() => toggleCloud(cloud)}
                      className={`px-3 py-1.5 rounded-md text-xs font-mono border transition-colors cursor-pointer ${
                        active
                          ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                          : 'bg-black/40 border-white/10 text-gray-400 hover:text-white'
                      }`}
                    >
                      {cloud}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-gray-300 block">Engineering Collaboration Notes</label>
              <textarea
                rows={4}
                required
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Document interconnect routing, Private Service Connect producers, or SASE/SSE policies..."
                className="w-full p-3 rounded-lg bg-black/60 border border-white/10 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-sky-400"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
              <label className="flex items-center gap-2 text-xs text-gray-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={runAiSynthesis}
                  onChange={(e) => setRunAiSynthesis(e.target.checked)}
                  className="rounded border-white/20 bg-black text-sky-500"
                />
                <span className="flex items-center gap-1.5">
                  <Atom className="w-3.5 h-3.5 text-sky-400" />
                  Synthesize recommendation via Gemini 4 Hydrogen
                </span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                {submitting ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                <span>{submitting ? 'Submitting...' : 'Publish Decision'}</span>
              </button>
            </div>
          </form>

          {/* Collaboration Feed */}
          <div className="glass-panel rounded-xl border border-white/10 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-emerald-400" />
                <span>Sovereign Collaboration Log</span>
              </h3>
              <span className="text-xs font-mono text-gray-400 tabular-nums">{collaborations.length} entries</span>
            </div>

            <div className="space-y-4 max-h-[460px] overflow-y-auto pr-1">
              {collaborations.map((entry) => (
                <div key={entry.id} className="pb-4 border-b border-white/10 last:border-b-0 last:pb-0 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                    <span className="text-sky-300 font-semibold">{entry.useCase}</span>
                    <span className="text-gray-400 tabular-nums">{new Date(entry.timestamp).toLocaleString()}</span>
                  </div>
                  <p className="text-xs text-gray-200 leading-relaxed">{entry.notes}</p>
                  {entry.aiSynthesis && (
                    <div className="p-3 rounded-lg bg-black/50 border border-sky-500/25 text-xs text-sky-100 whitespace-pre-wrap leading-relaxed">
                      <span className="text-[11px] font-mono text-sky-300 block mb-1">Gemini 4 Hydrogen Synthesis:</span>
                      {entry.aiSynthesis}
                    </div>
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-gray-400">
                    <span>{entry.targetClouds.join(' · ')}</span>
                    <span className="flex items-center gap-1 text-emerald-400">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      {entry.dssChecksum.slice(0, 14)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Embedded PDF Reader */}
      {subTab === 'document' && (
        <div className="glass-panel rounded-xl border border-white/10 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 px-2">
            <div className="text-xs font-mono text-gray-300">
              {IDC_CROSS_CLOUD_WHITEPAPER.idcNumber} · {IDC_CROSS_CLOUD_WHITEPAPER.title}
            </div>
            <a
              href={IDC_CROSS_CLOUD_WHITEPAPER.pdfPath}
              download="Accelerating_the_Enterprise_AI_Journey_with_Cross-Cloud_Network.pdf"
              className="text-xs font-semibold text-sky-300 hover:text-sky-200 flex items-center gap-1.5"
            >
              <span>Download PDF (3.4 MB)</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
          <iframe
            src={IDC_CROSS_CLOUD_WHITEPAPER.pdfPath}
            title="IDC #US51811624: Accelerating the Enterprise AI Journey with Cross-Cloud Network"
            className="w-full h-[680px] rounded-lg border border-white/10 bg-black"
          />
        </div>
      )}
    </div>
  );
};
