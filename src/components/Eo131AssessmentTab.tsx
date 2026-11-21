import React, { useEffect, useState } from 'react';
import {
  Scale,
  Building2,
  FileText,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Send,
  ShieldCheck,
  TrendingUp,
  Layers
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Cell
} from 'recharts';
import {
  EO_131_METADATA,
  EO_131_FRAMEWORK_ELEMENTS,
  NAIC_COUNCIL_COMPOSITION,
  EO_131_WORKING_GROUPS,
  NEOXZ_ASSESSMENT_METADATA,
  NEOXZ_ASSESSMENT_DIMENSIONS,
  NEOXZ_ASSESSMENT_STRENGTHS,
  NEOXZ_ASSESSMENT_WEAKNESSES,
  COMPETITIVE_LANDSCAPE,
  AssessmentFinding,
  Eo131CollaborationEntry
} from '../data/eo131AssessmentData';

interface Eo131AssessmentTabProps {
  token?: string;
  onNavigateToTab?: (tab: string) => void;
}

export const Eo131AssessmentTab: React.FC<Eo131AssessmentTabProps> = () => {
  const [subTab, setSubTab] = useState<'overview' | 'eo131' | 'assessment' | 'collaborate'>('overview');
  const [weaknesses, setWeaknesses] = useState<AssessmentFinding[]>(NEOXZ_ASSESSMENT_WEAKNESSES);
  const [collaborations, setCollaborations] = useState<Eo131CollaborationEntry[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  // Collaboration Form State
  const [workingGroup, setWorkingGroup] = useState<string>(EO_131_WORKING_GROUPS[3].name);
  const [targetDimension, setTargetDimension] = useState<string>('Team (4.3 -> 7.0+)');
  const [proposal, setProposal] = useState<string>('');
  const [runAiSynthesis, setRunAiSynthesis] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadStatus = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/eo131-assessment/status');
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.weaknesses)) setWeaknesses(data.weaknesses);
      if (Array.isArray(data.collaborations)) setCollaborations(data.collaborations);
    } catch {
      // Keep static fallback dataset on transient fetch error
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStatus();
  }, []);

  const handleToggleRemediation = async (id: string) => {
    setTogglingId(id);
    try {
      const res = await fetch('/api/eo131-assessment/remediation-toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.weaknesses)) {
        setWeaknesses(data.weaknesses);
      }
    } catch {
      // Ignore transient network errors
    } finally {
      setTogglingId(null);
    }
  };

  const handleCollaborateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!proposal.trim()) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/eo131-assessment/collaborate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workingGroup,
          targetDimension,
          proposal,
          runAiSynthesis
        })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.error || 'Failed to record EO 131 collaboration.');
        return;
      }
      if (Array.isArray(data.collaborations)) {
        setCollaborations(data.collaborations);
      }
      setProposal('');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Collaboration submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const remediatedCount = weaknesses.filter((w) => w.remediated).length;

  return (
    <div className="space-y-6">
      {/* Header Surface */}
      <div className="bg-neutral-900/90 border border-neutral-800 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-400">
              <span>Malacañan Palace · {EO_131_METADATA.orderNumber}</span>
              <span aria-hidden="true">/</span>
              <span>SeedScope AI Assessment · {NEOXZ_ASSESSMENT_METADATA.reportDate}</span>
              <span aria-hidden="true">/</span>
              <span>{NEOXZ_ASSESSMENT_METADATA.contactEmail}</span>
            </div>
            <h2 className="text-xl font-semibold text-white tracking-tight text-balance">
              Philippine AI Governance (EO No. 131) &amp; NEOXZ Infrastructure Assessment
            </h2>
            <p className="text-sm text-neutral-300 max-w-3xl">
              Operational alignment between the National Artificial Intelligence Council (NAIC) framework,
              Philippines AI+ Infrastructure Masterplan 2026–2033, and NEOXZ Engineering Inc.&apos;s verified
              SeedScope readiness profile.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <a
              href={EO_131_METADATA.pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-xs font-medium text-neutral-100 transition-colors whitespace-nowrap shrink-0"
            >
              <FileText className="w-3.5 h-3.5 text-amber-400" />
              <span>EO 131 PDF</span>
              <ExternalLink className="w-3 h-3 text-neutral-400" />
            </a>
            <a
              href={NEOXZ_ASSESSMENT_METADATA.pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-xs font-medium text-neutral-100 transition-colors whitespace-nowrap shrink-0"
            >
              <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
              <span>Assessment PDF</span>
              <ExternalLink className="w-3 h-3 text-neutral-400" />
            </a>
            <button
              type="button"
              onClick={loadStatus}
              disabled={loading}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Sync State</span>
            </button>
          </div>
        </div>

        {/* Sub-Navigation */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-neutral-950/80 border border-neutral-800 rounded-lg mt-5 w-fit">
          {[
            { id: 'overview', label: 'Overview & Readiness' },
            { id: 'eo131', label: 'EO 131 & NAIC Council' },
            { id: 'assessment', label: 'NEOXZ Assessment & Risks' },
            { id: 'collaborate', label: `Collaborate (${collaborations.length})` }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id as typeof subTab)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === tab.id
                  ? 'bg-neutral-800 text-white border border-neutral-700'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Primary KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-neutral-900/80 border border-neutral-800 rounded-xl p-5">
          <p className="text-xs text-neutral-400">SeedScope Overall Score</p>
          <p className="text-2xl font-semibold text-white font-mono tabular-nums mt-1">
            79 <span className="text-sm font-normal text-neutral-400">/ 100</span>
          </p>
          <p className="text-xs text-emerald-400 mt-1.5">Strong Investment Quality (70–80 band)</p>
        </div>

        <div className="bg-neutral-900/80 border border-neutral-800 rounded-xl p-5">
          <p className="text-xs text-neutral-400">Risk Coefficient</p>
          <p className="text-2xl font-semibold text-white font-mono tabular-nums mt-1">
            0.22 <span className="text-sm font-normal text-neutral-400">/ 1.0</span>
          </p>
          <p className="text-xs text-neutral-300 mt-1.5">TRL 9.0 · DRL 9.0 · BRL 8.0</p>
        </div>

        <div className="bg-neutral-900/80 border border-neutral-800 rounded-xl p-5">
          <p className="text-xs text-neutral-400">EO No. 131 Council &amp; TWGs</p>
          <p className="text-2xl font-semibold text-white font-mono tabular-nums mt-1">
            12 <span className="text-sm font-normal text-neutral-400">Seats · 5 TWGs</span>
          </p>
          <p className="text-xs text-amber-400 mt-1.5">DICT Quarterly · DEPDev Secretariat</p>
        </div>

        <div className="bg-neutral-900/80 border border-neutral-800 rounded-xl p-5">
          <p className="text-xs text-neutral-400">Remediation Progress</p>
          <p className="text-2xl font-semibold text-white font-mono tabular-nums mt-1">
            {remediatedCount} <span className="text-sm font-normal text-neutral-400">/ {weaknesses.length} Actions</span>
          </p>
          <p className="text-xs text-neutral-300 mt-1.5">Margin &gt;50% · LTV:CAC &gt;2.5x</p>
        </div>
      </div>

      {/* SubTab: Overview & Readiness */}
      {subTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-neutral-900/80 border border-neutral-800 rounded-xl p-6">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <h3 className="text-base font-semibold text-white">Six-Dimension Assessment Profile (0–9 Scale)</h3>
                <p className="text-xs text-neutral-400 mt-0.5">
                  SeedScope AI quantitative breakdown · {NEOXZ_ASSESSMENT_METADATA.sectorRegion}
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-emerald-400">Composite 79/100</span>
            </div>

            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={NEOXZ_ASSESSMENT_DIMENSIONS}
                  layout="vertical"
                  margin={{ top: 4, right: 24, left: 20, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#262626" horizontal={false} />
                  <XAxis
                    type="number"
                    domain={[0, 9]}
                    ticks={[0, 3, 6, 9]}
                    stroke="#a3a3a3"
                    fontSize={12}
                  />
                  <YAxis
                    type="category"
                    dataKey="shortLabel"
                    stroke="#d4d4d4"
                    fontSize={12}
                    width={90}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#171717',
                      borderColor: '#404040',
                      borderRadius: '8px',
                      color: '#f5f5f5',
                      fontSize: '12px'
                    }}
                    formatter={(value: any) => [`${value} / 9.0`, 'Score']}
                  />
                  <Bar dataKey="score" radius={[0, 4, 4, 0]} barSize={22}>
                    {NEOXZ_ASSESSMENT_DIMENSIONS.map((entry) => (
                      <Cell
                        key={entry.id}
                        fill={entry.score >= 8 ? '#10b981' : entry.score >= 6 ? '#0ea5e9' : '#d97706'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-5 bg-neutral-900/80 border border-neutral-800 rounded-xl p-6 flex flex-col justify-between space-y-4">
            <div>
              <h3 className="text-base font-semibold text-white">EO No. 131 Four-Pillar Alignment</h3>
              <p className="text-xs text-neutral-400 mt-0.5">
                Mapping NEOXZ DSS architecture to Section 1 statutory elements
              </p>
            </div>

            <div className="divide-y divide-neutral-800">
              {EO_131_FRAMEWORK_ELEMENTS.map((el) => (
                <div key={el.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-white">
                      {el.sectionRef}: {el.title}
                    </span>
                    <span
                      className={`text-xs font-mono ${
                        el.complianceStatus === 'ALIGNED' ? 'text-emerald-400' : 'text-sky-400'
                      }`}
                    >
                      {el.complianceStatus === 'ALIGNED' ? 'Aligned' : 'Active Sync'}
                    </span>
                  </div>
                  <p className="text-xs text-neutral-300 mt-1 leading-relaxed">{el.neoxzMapping}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SubTab: EO 131 & NAIC Council */}
      {subTab === 'eo131' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-neutral-900/80 border border-neutral-800 rounded-xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-white flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-amber-400" />
                  <span>National Artificial Intelligence Council (Sec. 2)</span>
                </h3>
                <p className="text-xs text-neutral-400 mt-1">
                  Signed {EO_131_METADATA.signedDate} · Barcode {EO_131_METADATA.malacanangBarcode} · DEPDev Secretariat
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-neutral-800 text-neutral-400">
                    <th className="py-2 pr-3 font-medium">Role</th>
                    <th className="py-2 pr-3 font-medium">Office / Agency</th>
                    <th className="py-2 font-medium">Mandate Focus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800/70">
                  {NAIC_COUNCIL_COMPOSITION.map((seat, idx) => (
                    <tr key={`${seat.office}-${idx}`} className="hover:bg-neutral-800/40">
                      <td className="py-2.5 pr-3 font-mono text-neutral-300 whitespace-nowrap">
                        {seat.role}
                      </td>
                      <td className="py-2.5 pr-3 text-white font-medium">
                        {seat.acronym ? `${seat.acronym} — ` : ''}{seat.office}
                      </td>
                      <td className="py-2.5 text-neutral-300">{seat.mandateFocus}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="lg:col-span-6 bg-neutral-900/80 border border-neutral-800 rounded-xl p-6 space-y-4">
            <div>
              <h3 className="text-base font-semibold text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-emerald-400" />
                <span>Technical Working Groups on Enabling Resources (Sec. 4)</span>
              </h3>
              <p className="text-xs text-neutral-400 mt-1">
                {EO_131_METADATA.monitoringCadence}
              </p>
            </div>

            <div className="divide-y divide-neutral-800">
              {EO_131_WORKING_GROUPS.map((twg) => (
                <div key={twg.id} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-white">
                      {twg.sectionRef} · {twg.name}
                    </span>
                    {twg.masterplanLink && (
                      <span className="text-xs font-mono text-sky-400">{twg.masterplanLink}</span>
                    )}
                  </div>
                  <p className="text-xs text-neutral-300">{twg.charterSummary}</p>
                  <p className="text-xs text-emerald-400/90">
                    NEOXZ Integration: {twg.neoxzCapabilityLink}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SubTab: NEOXZ Assessment & Risks */}
      {subTab === 'assessment' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Strengths */}
            <div className="bg-neutral-900/80 border border-neutral-800 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-white flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>Verified Assessment Strengths (5)</span>
                </h3>
                <span className="text-xs font-mono text-emerald-400">TRL 9 · DRL 9 · BRL 8</span>
              </div>
              <div className="divide-y divide-neutral-800">
                {NEOXZ_ASSESSMENT_STRENGTHS.map((item) => (
                  <div key={item.id} className="py-3 first:pt-0 last:pb-0">
                    <p className="text-sm font-medium text-white">{item.title}</p>
                    <p className="text-xs text-neutral-300 mt-1">{item.detail}</p>
                    <p className="text-xs text-neutral-400 mt-1 font-mono">{item.eo131Touchpoint}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Interactive Remediation Checklist for Weaknesses */}
            <div className="bg-neutral-900/80 border border-neutral-800 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-white flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400" />
                  <span>Identified Weaknesses &amp; Remediation ({remediatedCount}/{weaknesses.length})</span>
                </h3>
                <span className="text-xs font-mono text-amber-400">Risk 0.22</span>
              </div>
              <div className="divide-y divide-neutral-800">
                {weaknesses.map((item) => (
                  <div key={item.id} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <p className={`text-sm font-medium ${item.remediated ? 'text-emerald-300 line-through' : 'text-white'}`}>
                        {item.title}
                      </p>
                      <p className="text-xs text-neutral-300">{item.detail}</p>
                      {item.remediationAction && (
                        <p className="text-xs text-neutral-400">Plan: {item.remediationAction}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleRemediation(item.id)}
                      disabled={togglingId === item.id}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors border ${
                        item.remediated
                          ? 'bg-emerald-950/60 border-emerald-700 text-emerald-300 hover:bg-emerald-900/60'
                          : 'bg-neutral-800 border-neutral-700 text-neutral-200 hover:bg-neutral-700'
                      }`}
                    >
                      {item.remediated ? 'Remediated' : 'Mark Actioned'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Competitive Landscape */}
          <div className="bg-neutral-900/80 border border-neutral-800 rounded-xl p-6">
            <h3 className="text-base font-semibold text-white mb-4">
              Asia-Manila SaaS Competitive Landscape (Score 7.0 / 9)
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-neutral-800 text-neutral-400">
                    <th className="py-2 pr-4 font-medium">Competitor</th>
                    <th className="py-2 pr-4 font-medium">Market Overlap</th>
                    <th className="py-2 pr-4 font-medium">Commercial Model</th>
                    <th className="py-2 font-medium">NEOXZ DSS Differentiation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800/70">
                  {COMPETITIVE_LANDSCAPE.map((comp) => (
                    <tr key={comp.name} className="hover:bg-neutral-800/40">
                      <td className="py-3 pr-4 font-semibold text-white whitespace-nowrap">{comp.name}</td>
                      <td className="py-3 pr-4 text-neutral-300">{comp.focus}</td>
                      <td className="py-3 pr-4 text-neutral-400 whitespace-nowrap">{comp.deliveryModel}</td>
                      <td className="py-3 text-emerald-300">{comp.neoxzDifferentiation}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SubTab: Collaborate & Align */}
      {subTab === 'collaborate' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleCollaborateSubmit}
            className="lg:col-span-5 bg-neutral-900/80 border border-neutral-800 rounded-xl p-6 space-y-4 h-fit"
          >
            <div>
              <h3 className="text-base font-semibold text-white flex items-center gap-2">
                <Scale className="w-4 h-4 text-amber-400" />
                <span>Log EO 131 &amp; NEOXZ Collaboration Action</span>
              </h3>
              <p className="text-xs text-neutral-400 mt-1">
                Align a NAIC Technical Working Group deliverable with NEOXZ assessment priorities and synthesize via Gemini 4 Hydrogen.
              </p>
            </div>

            <div>
              <label htmlFor="eo131-twg-select" className="block text-xs font-medium text-neutral-300 mb-1.5">
                EO No. 131 Technical Working Group
              </label>
              <select
                id="eo131-twg-select"
                value={workingGroup}
                onChange={(e) => setWorkingGroup(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
              >
                {EO_131_WORKING_GROUPS.map((twg) => (
                  <option key={twg.id} value={twg.name}>
                    {twg.sectionRef} · {twg.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="eo131-dim-select" className="block text-xs font-medium text-neutral-300 mb-1.5">
                Target SeedScope Dimension
              </label>
              <select
                id="eo131-dim-select"
                value={targetDimension}
                onChange={(e) => setTargetDimension(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="Team (4.3 -> 7.0+)">Team &amp; Leadership Governance (4.3 / 9)</option>
                <option value="Sales & Scalability (5.5 -> 8.0+)">Sales &amp; Scalability / Public-Private Demand (5.5 / 9)</option>
                <option value="Competitive Advantage (7.0 -> 8.5+)">Competitive Advantage &amp; Patent IP (7.0 / 9)</option>
                <option value="Business Readiness (8.0 -> 9.0)">Business Readiness &amp; DICT Reporting (8.0 / 9)</option>
                <option value="Technology Readiness (TRL 9.0)">Technology Readiness &amp; AI+ Infrastructure (9.0 / 9)</option>
                <option value="Demand Readiness (DRL 9.0)">Demand Readiness &amp; MSME Adoption (9.0 / 9)</option>
              </select>
            </div>

            <div>
              <label htmlFor="eo131-proposal-input" className="block text-xs font-medium text-neutral-300 mb-1.5">
                Collaboration Proposal / Operational Deliverable
              </label>
              <textarea
                id="eo131-proposal-input"
                rows={4}
                value={proposal}
                onChange={(e) => setProposal(e.target.value)}
                placeholder="Describe the deliverable linking EO No. 131 TWG compliance with NEOXZ DSS infrastructure..."
                className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-emerald-500"
                required
              />
            </div>

            <label htmlFor="eo131-ai-toggle" className="flex items-center gap-2.5 text-xs text-neutral-300 cursor-pointer">
              <input
                id="eo131-ai-toggle"
                type="checkbox"
                checked={runAiSynthesis}
                onChange={(e) => setRunAiSynthesis(e.target.checked)}
                className="rounded border-neutral-700 bg-neutral-950 text-emerald-500"
              />
              <span>Generate server-side Gemini 4 Hydrogen policy &amp; infrastructure synthesis</span>
            </label>

            {errorMsg && (
              <p className="text-xs text-red-400" role="alert">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || !proposal.trim()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-xs font-medium text-white transition-colors cursor-pointer"
            >
              {submitting ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              <span>{submitting ? 'Recording Collaboration...' : 'Submit Collaboration Record'}</span>
            </button>
          </form>

          <div className="lg:col-span-7 space-y-4">
            {collaborations.length === 0 ? (
              <div className="bg-neutral-900/80 border border-neutral-800 rounded-xl p-8 text-center">
                <p className="text-sm text-neutral-300">No collaboration records logged yet.</p>
                <p className="text-xs text-neutral-500 mt-1">Submit the first EO No. 131 alignment action on the left.</p>
              </div>
            ) : (
              collaborations.map((entry) => (
                <div key={entry.id} className="bg-neutral-900/80 border border-neutral-800 rounded-xl p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-400">
                      <span className="font-medium text-white">{entry.workingGroup}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-emerald-400">{entry.targetDimension}</span>
                    </div>
                    <span className="text-xs font-mono text-neutral-500 tabular-nums">
                      {new Date(entry.timestamp).toLocaleString()}
                    </span>
                  </div>

                  <p className="text-sm text-neutral-200 leading-relaxed">{entry.proposal}</p>

                  {entry.aiSynthesis && (
                    <div className="bg-neutral-950/90 border border-neutral-800 rounded-lg p-3.5 space-y-1">
                      <p className="text-xs font-medium text-sky-400 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Gemini 4 Hydrogen Governance Synthesis</span>
                      </p>
                      <p className="text-xs text-neutral-300 whitespace-pre-line leading-relaxed">
                        {entry.aiSynthesis}
                      </p>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500 pt-1 border-t border-neutral-800/80">
                    <span>{entry.author} · {entry.role}</span>
                    <span className="font-mono">DSS: {entry.dssChecksum.slice(0, 16)}…</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
