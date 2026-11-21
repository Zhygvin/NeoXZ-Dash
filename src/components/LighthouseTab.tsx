import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Download,
  ExternalLink,
  Gauge,
  Globe,
  Monitor,
  Play,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { doc, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  LighthouseAuditFirestoreDoc,
  LighthouseAuditReport,
  LighthouseCategoryKey,
  LighthouseCheckStatus,
  LighthouseCollaborationRecord,
  LighthouseStateResponse,
  LighthouseStrategy,
} from '../types/lighthouse';

const CATEGORY_ORDER: { key: LighthouseCategoryKey; label: string }[] = [
  { key: 'performance', label: 'Performance' },
  { key: 'accessibility', label: 'Accessibility' },
  { key: 'best-practices', label: 'Best Practices' },
  { key: 'seo', label: 'SEO' },
];

function scoreTone(score: number): string {
  if (score >= 90) return 'text-emerald-400';
  if (score >= 50) return 'text-amber-400';
  return 'text-rose-400';
}

function scoreBarTone(score: number): string {
  if (score >= 90) return 'bg-emerald-500';
  if (score >= 50) return 'bg-amber-500';
  return 'bg-rose-500';
}

function statusIcon(status: LighthouseCheckStatus) {
  if (status === 'pass') return <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />;
  if (status === 'warn') return <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />;
  return <XCircle className="w-4 h-4 text-rose-400 shrink-0" />;
}

export const LighthouseTab: React.FC = () => {
  const [state, setState] = useState<LighthouseStateResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [targetUrl, setTargetUrl] = useState<string>(
    typeof window !== 'undefined' && window.location?.origin
      ? `${window.location.origin}/`
      : 'http://127.0.0.1:3000/'
  );
  const [strategy, setStrategy] = useState<LighthouseStrategy>('mobile');
  const [isIngesting, setIsIngesting] = useState<boolean>(false);
  const [isAuditing, setIsAuditing] = useState<boolean>(false);
  const [selectedAuditId, setSelectedAuditId] = useState<string>('');

  const [categoryFilter, setCategoryFilter] = useState<LighthouseCategoryKey | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<LighthouseCheckStatus | 'all'>('all');

  // Gemini 4 Hydrogen Collaboration State
  const [focusCategory, setFocusCategory] = useState<LighthouseCategoryKey | 'all'>('all');
  const [collabPrompt, setCollabPrompt] = useState<string>(
    'Prioritize fixes for render-blocking scripts, security headers, and technical SEO based on the latest live audit metrics.'
  );
  const [isCollaborating, setIsCollaborating] = useState<boolean>(false);
  const [collabError, setCollabError] = useState<string | null>(null);
  const [latestCollaboration, setLatestCollaboration] =
    useState<LighthouseCollaborationRecord | null>(null);

  // Firestore & Copy feedback
  const [isSavingFirestore, setIsSavingFirestore] = useState<boolean>(false);
  const [firestoreNotice, setFirestoreNotice] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const loadState = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/lighthouse/state');
      const json = (await res.json()) as {
        success?: boolean;
        state?: LighthouseStateResponse;
        error?: string;
      };
      if (!res.ok || !json.state) {
        throw new Error(json.error || `HTTP ${res.status}`);
      }
      setState(json.state);
      if (!selectedAuditId && json.state.audits.length > 0) {
        setSelectedAuditId(json.state.audits[0].auditId);
      }
      if (!latestCollaboration && json.state.collaborations.length > 0) {
        setLatestCollaboration(json.state.collaborations[0]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load Lighthouse state.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadState();
  }, []);

  const activeAudit: LighthouseAuditReport | null = useMemo(() => {
    if (!state || state.audits.length === 0) return null;
    return state.audits.find((a) => a.auditId === selectedAuditId) || state.audits[0];
  }, [state, selectedAuditId]);

  const filteredChecks = useMemo(() => {
    if (!activeAudit) return [];
    return activeAudit.checks.filter((check) => {
      if (categoryFilter !== 'all' && check.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && check.status !== statusFilter) return false;
      return true;
    });
  }, [activeAudit, categoryFilter, statusFilter]);

  const copyText = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleIngestExtension = async () => {
    setIsIngesting(true);
    setError(null);
    try {
      const res = await fetch('/api/lighthouse/ingest', { method: 'POST' });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || `HTTP ${res.status}`);
      }
      setState(json.state as LighthouseStateResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Extension ingestion failed.');
    } finally {
      setIsIngesting(false);
    }
  };

  const handleRunAudit = async (urlOverride?: string) => {
    const auditTarget = (urlOverride || targetUrl).trim();
    if (!auditTarget) return;
    setTargetUrl(auditTarget);
    setIsAuditing(true);
    setError(null);
    setFirestoreNotice(null);
    try {
      const res = await fetch('/api/lighthouse/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetUrl: auditTarget, strategy }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || `HTTP ${res.status}`);
      }
      const nextState = json.state as LighthouseStateResponse;
      const report = json.report as LighthouseAuditReport;
      setState(nextState);
      setSelectedAuditId(report.auditId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Audit execution failed.');
    } finally {
      setIsAuditing(false);
    }
  };

  const handleCollaborate = async () => {
    if (!collabPrompt.trim()) return;
    setIsCollaborating(true);
    setCollabError(null);
    try {
      const res = await fetch('/api/lighthouse/collaborate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          auditId: activeAudit?.auditId || '',
          focusCategory,
          prompt: collabPrompt.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || `HTTP ${res.status}`);
      }
      setLatestCollaboration(json.collaboration as LighthouseCollaborationRecord);
      setState(json.state as LighthouseStateResponse);
    } catch (err) {
      setCollabError(err instanceof Error ? err.message : 'Gemini collaboration failed.');
    } finally {
      setIsCollaborating(false);
    }
  };

  const handleSyncToFirestore = async () => {
    if (!activeAudit || !state) return;
    setIsSavingFirestore(true);
    setFirestoreNotice(null);
    const firestoreDoc: LighthouseAuditFirestoreDoc = {
      auditId: activeAudit.auditId,
      targetUrl: activeAudit.targetUrl,
      strategy: activeAudit.strategy,
      extensionId: state.extension.extensionId,
      overallScore: activeAudit.overallScore,
      performanceScore: activeAudit.categories.performance.score,
      accessibilityScore: activeAudit.categories.accessibility.score,
      bestPracticesScore: activeAudit.categories['best-practices'].score,
      seoScore: activeAudit.categories.seo.score,
      statusCode: activeAudit.telemetry.statusCode,
      ttfbMs: activeAudit.telemetry.ttfbMs,
      payloadBytes: activeAudit.telemetry.payloadBytes,
      psiStatus: activeAudit.telemetry.psiStatus,
      sovereignChecksum: activeAudit.sovereignChecksum,
      enforcedBy: activeAudit.enforcedBy,
      auditedAt: activeAudit.auditedAt,
    };

    try {
      await setDoc(doc(db, 'lighthouseAudits', activeAudit.auditId), firestoreDoc);
      setFirestoreNotice(`Synced snapshot ${activeAudit.auditId} to Firestore.`);
    } catch (err) {
      try {
        handleFirestoreError(
          err,
          OperationType.CREATE,
          `lighthouseAudits/${activeAudit.auditId}`
        );
      } catch (wrappedErr) {
        setError(
          wrappedErr instanceof Error
            ? wrappedErr.message
            : 'Firestore sync blocked by Sovereign rules.'
        );
      }
    } finally {
      setIsSavingFirestore(false);
    }
  };

  const handleExportCsv = () => {
    if (!activeAudit) return;
    const rows = [
      ['Category', 'Check ID', 'Title', 'Status', 'Impact', 'Measured Value'].join(','),
      ...activeAudit.checks.map((c) =>
        [
          c.category,
          c.id,
          `"${c.title.replace(/"/g, '""')}"`,
          c.status,
          c.impact,
          `"${c.displayValue.replace(/"/g, '""')}"`,
        ].join(',')
      ),
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `lighthouse-${activeAudit.auditId}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const extension = state?.extension;

  return (
    <div className="space-y-6">
      {/* Header & Extension Ingestion Bar */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <Gauge className="w-6 h-6 text-amber-400" />
              <h2 className="text-xl font-semibold text-white tracking-tight">
                Google Lighthouse Engine
              </h2>
            </div>
            <p className="text-sm text-slate-300 max-w-3xl">
              {extension?.description ||
                'Automated Performance, Accessibility, Best Practices, and SEO diagnostics engine paired with Gemini 4 Hydrogen remediation.'}
            </p>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 font-mono pt-1">
              <span>Extension {extension?.extensionId || 'blipmdconlkpinefehnmjammfjpmpbjk'}</span>
              <span>·</span>
              <span>
                Source {extension?.sourceMode === 'LIVE_WEB_STORE' ? 'Live Chrome Web Store' : 'Cached Registry'}
              </span>
              <span>·</span>
              <span>Version {extension?.version || '100.0.0.2'}</span>
              <span>·</span>
              <span>Principal neilbalog07@gmail.com</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href={
                extension?.chromeWebStoreUrl ||
                'https://chromewebstore.google.com/detail/blipmdconlkpinefehnmjammfjpmpbjk?utm_source=item-share-cb'
              }
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 bg-slate-800/70 hover:bg-slate-800 text-xs font-medium text-slate-200 transition-colors"
            >
              <span>Chrome Web Store</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <button
              type="button"
              onClick={handleIngestExtension}
              disabled={isIngesting}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-white disabled:opacity-50 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isIngesting ? 'animate-spin' : ''}`} />
              <span>{isIngesting ? 'Ingesting...' : 'Re-Ingest Extension'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Audit Runner Controls */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="flex-1 relative">
            <Globe className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="url"
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              placeholder="https://ais-dev-hhszw7y564yezqh3b4n3i7-81663091965.asia-southeast1.run.app/"
              className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white font-mono focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="inline-flex rounded-lg border border-slate-800 bg-slate-950 p-1">
            <button
              type="button"
              onClick={() => setStrategy('mobile')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                strategy === 'mobile'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Mobile</span>
            </button>
            <button
              type="button"
              onClick={() => setStrategy('desktop')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                strategy === 'desktop'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>Desktop</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => handleRunAudit()}
            disabled={isAuditing || !targetUrl.trim()}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-semibold disabled:opacity-50 transition-colors"
          >
            <Play className="w-4 h-4" />
            <span>{isAuditing ? 'Auditing Target...' : 'Run Lighthouse Audit'}</span>
          </button>
        </div>

        {/* Preset Target Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-400 mr-1">Targets:</span>
          {(state?.presetTargets || []).map((preset) => (
            <button
              key={preset.url}
              type="button"
              onClick={() => handleRunAudit(preset.url)}
              disabled={isAuditing}
              className="px-2.5 py-1 rounded-md border border-slate-800 bg-slate-950 hover:bg-slate-800 text-xs text-slate-300 transition-colors"
            >
              {preset.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-950/30 px-4 py-2.5 text-sm text-rose-200 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {firestoreNotice && (
          <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/30 px-4 py-2.5 text-sm text-emerald-200 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{firestoreNotice}</span>
          </div>
        )}
      </div>

      {loading && !activeAudit && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-10 text-center text-sm text-slate-400">
          Loading Google Lighthouse integration state...
        </div>
      )}

      {/* Active Audit Scorecards & Telemetry */}
      {activeAudit && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-400 font-mono">
              <span>Report {activeAudit.auditId}</span>
              <span className="mx-1.5">·</span>
              <span>HTTP {activeAudit.telemetry.statusCode}</span>
              <span className="mx-1.5">·</span>
              <span>
                Engine {activeAudit.telemetry.psiStatus === 'live_psi' ? 'Google PSI v5 + DOM' : 'HTTP/DOM Engine'}
              </span>
              <span className="mx-1.5">·</span>
              <span>{new Date(activeAudit.auditedAt).toLocaleString()}</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800/70 hover:bg-slate-800 text-xs font-medium text-slate-200 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
              <button
                type="button"
                onClick={handleSyncToFirestore}
                disabled={isSavingFirestore}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-600/50 bg-emerald-950/40 hover:bg-emerald-900/50 text-xs font-medium text-emerald-200 disabled:opacity-50 transition-colors"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{isSavingFirestore ? 'Syncing...' : 'Sync Snapshot to Firestore'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {/* Composite Overall */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 flex flex-col justify-between">
              <div className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                Composite Score
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className={`text-3xl font-bold font-mono tabular-nums ${scoreTone(activeAudit.overallScore)}`}>
                  {activeAudit.overallScore}
                </span>
                <span className="text-xs text-slate-500 font-mono">/ 100</span>
              </div>
              <div className="mt-3 text-xs text-slate-400 font-mono tabular-nums">
                TTFB {activeAudit.telemetry.ttfbMs} ms · {(activeAudit.telemetry.payloadBytes / 1024).toFixed(1)} KB
              </div>
            </div>

            {CATEGORY_ORDER.map(({ key, label }) => {
              const cat = activeAudit.categories[key];
              return (
                <div
                  key={key}
                  className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 flex flex-col justify-between"
                >
                  <div className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                    {label}
                  </div>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className={`text-3xl font-bold font-mono tabular-nums ${scoreTone(cat.score)}`}>
                      {cat.score}
                    </span>
                    <span className="text-xs text-slate-500 font-mono">/ 100</span>
                  </div>
                  <div className="mt-3 space-y-1.5">
                    <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full ${scoreBarTone(cat.score)} transition-all`}
                        style={{ width: `${cat.score}%` }}
                      />
                    </div>
                    <div className="text-xs text-slate-400 font-mono tabular-nums">
                      {cat.passedChecks}/{cat.totalChecks} checks passed
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Diagnostics Check Table */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-white">Audit Diagnostics</h3>
                <p className="text-xs text-slate-400 font-mono mt-0.5 truncate max-w-xl">
                  {activeAudit.targetUrl}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value as LighthouseCategoryKey | 'all')}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-200 focus:outline-none"
                >
                  <option value="all">All Categories</option>
                  <option value="performance">Performance</option>
                  <option value="accessibility">Accessibility</option>
                  <option value="best-practices">Best Practices</option>
                  <option value="seo">SEO</option>
                </select>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as LighthouseCheckStatus | 'all')}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-200 focus:outline-none"
                >
                  <option value="all">All Statuses</option>
                  <option value="fail">Failed Only</option>
                  <option value="warn">Warnings Only</option>
                  <option value="pass">Passed Only</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400 bg-slate-950/60">
                    <th className="py-2.5 px-4 font-medium">Audit Check</th>
                    <th className="py-2.5 px-4 font-medium">Category</th>
                    <th className="py-2.5 px-4 font-medium">Measured</th>
                    <th className="py-2.5 px-4 font-medium">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80 text-sm">
                  {filteredChecks.map((check) => (
                    <tr key={check.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          {statusIcon(check.status)}
                          <span className="font-medium text-slate-100">{check.title}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs font-mono text-slate-400 uppercase">
                        {check.category}
                      </td>
                      <td className="py-3 px-4 text-xs font-mono tabular-nums text-slate-200">
                        {check.displayValue}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-400 max-w-md">
                        {check.description}
                      </td>
                    </tr>
                  ))}
                  {filteredChecks.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-xs text-slate-500">
                        No audit checks match the selected filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Gemini 4 Hydrogen Collaboration Workbench */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-sky-400" />
            <h3 className="text-base font-semibold text-white">
              Collaborate with Gemini 4 Hydrogen
            </h3>
          </div>
          <span className="text-xs font-mono text-slate-400">
            Model gemini-4-hydrogen · Thinking LOW
          </span>
        </div>

        <div className="flex flex-col md:flex-row gap-3">
          <select
            value={focusCategory}
            onChange={(e) => setFocusCategory(e.target.value as LighthouseCategoryKey | 'all')}
            className="px-3 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-200 focus:outline-none md:w-48"
          >
            <option value="all">All Categories</option>
            <option value="performance">Performance</option>
            <option value="accessibility">Accessibility</option>
            <option value="best-practices">Best Practices</option>
            <option value="seo">SEO</option>
          </select>
          <input
            type="text"
            value={collabPrompt}
            onChange={(e) => setCollabPrompt(e.target.value)}
            placeholder="Describe what you want to optimize in this Lighthouse report..."
            className="flex-1 px-3.5 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-sky-500"
          />
          <button
            type="button"
            onClick={handleCollaborate}
            disabled={isCollaborating || !collabPrompt.trim()}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-sm font-semibold disabled:opacity-50 transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            <span>{isCollaborating ? 'Analyzing...' : 'Generate Remediation Plan'}</span>
          </button>
        </div>

        {collabError && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-950/30 px-4 py-2.5 text-sm text-rose-200 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{collabError}</span>
          </div>
        )}

        {latestCollaboration && (
          <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 font-mono">
              <span>Collaboration {latestCollaboration.id}</span>
              <span>
                Focus {latestCollaboration.focusCategory} · {new Date(latestCollaboration.createdAt).toLocaleString()}
              </span>
            </div>
            <p className="text-sm text-slate-200 leading-relaxed">{latestCollaboration.summary}</p>

            {latestCollaboration.actions.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {latestCollaboration.actions.map((action, idx) => (
                  <div
                    key={`${action.title}-${idx}`}
                    className="rounded-lg border border-slate-800 bg-slate-900/70 p-3.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-mono">
                      <span className="text-amber-400 font-semibold">
                        {action.priority} · {action.category}
                      </span>
                      <span className="text-emerald-400 tabular-nums">
                        +{action.expectedScoreLift} pts est.
                      </span>
                    </div>
                    <div className="text-sm font-medium text-white">{action.title}</div>
                    <p className="text-xs text-slate-400 leading-relaxed">{action.remediation}</p>
                  </div>
                ))}
              </div>
            )}

            {latestCollaboration.codePatchSnippet && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
                    <Code2 className="w-4 h-4 text-sky-400" />
                    <span>Recommended Implementation Patch</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyText(latestCollaboration.codePatchSnippet, 'collab-patch')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-700 bg-slate-800 text-xs text-slate-200 hover:bg-slate-700 transition-colors"
                  >
                    {copiedKey === 'collab-patch' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Patch</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="p-3.5 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-slate-200 overflow-x-auto leading-relaxed">
                  {latestCollaboration.codePatchSnippet}
                </pre>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Audit History Strip */}
      {state && state.audits.length > 1 && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 space-y-3">
          <h3 className="text-sm font-semibold text-white">Recent Session Audits</h3>
          <div className="divide-y divide-slate-800">
            {state.audits.slice(0, 8).map((audit) => (
              <button
                key={audit.auditId}
                type="button"
                onClick={() => setSelectedAuditId(audit.auditId)}
                className={`w-full py-2.5 px-3 flex flex-wrap items-center justify-between gap-3 text-left rounded-lg transition-colors ${
                  audit.auditId === activeAudit?.auditId
                    ? 'bg-slate-800/70'
                    : 'hover:bg-slate-800/30'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-mono text-white truncate">{audit.targetUrl}</div>
                  <div className="text-[11px] font-mono text-slate-400">
                    {audit.auditId} · {audit.strategy} · {new Date(audit.auditedAt).toLocaleTimeString()}
                  </div>
                </div>
                <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
                  <span className={scoreTone(audit.overallScore)}>Overall {audit.overallScore}</span>
                  <span className="text-slate-400">P {audit.categories.performance.score}</span>
                  <span className="text-slate-400">A {audit.categories.accessibility.score}</span>
                  <span className="text-slate-400">BP {audit.categories['best-practices'].score}</span>
                  <span className="text-slate-400">SEO {audit.categories.seo.score}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default LighthouseTab;
