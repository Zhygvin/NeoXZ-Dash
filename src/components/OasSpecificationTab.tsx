import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  FileJson,
  GitCommit,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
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
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  OasCollabFocus,
  OasCollaborationRecord,
  OasStateResponse,
  OasValidationReport,
} from '../types/oasSpec';

interface FirestoreOasSnapshotDoc {
  snapshotId: string;
  repository: string;
  commitSha: string;
  versionTag: string;
  prNumber: number;
  pgpVerified: boolean;
  sourceMode: 'LIVE_GITHUB_VERIFIED' | 'CANONICAL_COMMIT_SNAPSHOT';
  pathsCount: number;
  operationsCount: number;
  componentsCount: number;
  securitySchemesCount: number;
  validationValid: boolean;
  sovereignChecksum: string;
  enforcedBy: string;
  capturedAt: string;
}

type OasSubView = 'commit' | 'openapi' | 'validator' | 'collaborate';

const COLLAB_FOCUS_OPTIONS: Array<{ id: OasCollabFocus; label: string }> = [
  { id: 'oas_321_migration', label: 'OAS 3.2.1 Migration ($self & Dialect)' },
  { id: 'security_schemes_zero_trust', label: 'Zero-Trust SecuritySchemes' },
  { id: 'sdk_codegen_mcp', label: 'SDK & MCP Tool Codegen' },
  { id: 'spec_validation', label: 'Contract Validation & Governance' },
];

const UPGRADE_TEST_SPEC = {
  openapi: '3.0.3',
  info: {
    title: 'Legacy Service Contract Sample',
    version: '1.0.0',
  },
  servers: [
    {
      url: 'http://legacy.neoxz.internal/api',
      description: 'Legacy internal HTTP origin',
    },
  ],
  paths: {
    '/v1/ping': {
      get: {
        summary: 'Legacy health check',
        responses: { '200': { description: 'OK' } },
      },
    },
  },
};

const INVALID_TEST_SPEC = {
  info: {
    title: 'Incomplete OpenAPI Draft',
  },
};

export const OasSpecificationTab: React.FC = () => {
  const [subView, setSubView] = useState<OasSubView>('commit');
  const [state, setState] = useState<OasStateResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [probing, setProbing] = useState(false);
  const [validating, setValidating] = useState(false);
  const [savingSnapshot, setSavingSnapshot] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // Filters & search
  const [editorFilter, setEditorFilter] = useState<'all' | 'Active' | 'Emeritus'>('all');
  const [specSearch, setSpecSearch] = useState('');

  // Validator editor
  const [validatorInput, setValidatorInput] = useState('');
  const [validationReport, setValidationReport] = useState<OasValidationReport | null>(null);

  // Gemini 4 Hydrogen Collaboration
  const [collabFocus, setCollabFocus] = useState<OasCollabFocus>('oas_321_migration');
  const [collabPrompt, setCollabPrompt] = useState(
    'Analyze integrating OpenAPI Specification v3.2.1 (OAI/OpenAPI-Specification PR #5549, commit 989902919903b590e789f84501d8b937fa621fdf) across the NEOXZ Sovereign Platform API, hardening firebaseBearerAuth SecuritySchemes, adopting $self and jsonSchemaDialect, and exposing machine-readable contracts for MCP and SDK code generation.'
  );
  const [collaborating, setCollaborating] = useState(false);
  const [collabError, setCollabError] = useState<string | null>(null);
  const [latestCollab, setLatestCollab] = useState<OasCollaborationRecord | null>(null);

  // Firestore real-time state
  const [firestoreSnapshots, setFirestoreSnapshots] = useState<FirestoreOasSnapshotDoc[]>([]);
  const [firestoreCollaborations, setFirestoreCollaborations] = useState<OasCollaborationRecord[]>([]);

  const loadState = async () => {
    try {
      setErrorBanner(null);
      const res = await fetch('/api/oas/state');
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to load OpenAPI Specification 3.2.1 state.');
      }
      const nextState: OasStateResponse = data.state;
      setState(nextState);
      setValidationReport(nextState.lastValidation);
      if (!validatorInput) {
        setValidatorInput(JSON.stringify(nextState.neoxzOpenApiDocument, null, 2));
      }
      if (nextState.collaborations.length > 0 && !latestCollab) {
        setLatestCollab(nextState.collaborations[0]);
      }
    } catch (err: any) {
      setErrorBanner(err?.message || 'Unable to reach OpenAPI Specification service.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadState();
  }, []);

  useEffect(() => {
    if (!auth.currentUser) return;

    const snapQ = query(
      collection(db, 'oasSnapshots'),
      where('enforcedBy', '==', 'neilbalog07@gmail.com'),
      orderBy('capturedAt', 'desc'),
      limit(8)
    );
    const unsubSnapshots = onSnapshot(
      snapQ,
      (snap) => {
        const rows: FirestoreOasSnapshotDoc[] = [];
        snap.forEach((d) => rows.push(d.data() as FirestoreOasSnapshotDoc));
        setFirestoreSnapshots(rows);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'oasSnapshots');
      }
    );

    const collabQ = query(
      collection(db, 'oasCollaborations'),
      where('enforcedBy', '==', 'neilbalog07@gmail.com'),
      orderBy('createdAt', 'desc'),
      limit(10)
    );
    const unsubCollabs = onSnapshot(
      collabQ,
      (snap) => {
        const rows: OasCollaborationRecord[] = [];
        snap.forEach((d) => rows.push(d.data() as OasCollaborationRecord));
        setFirestoreCollaborations(rows);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'oasCollaborations');
      }
    );

    return () => {
      unsubSnapshots();
      unsubCollabs();
    };
  }, []);

  const persistSnapshotToFirestore = async (
    targetState: OasStateResponse,
    targetReport?: OasValidationReport
  ) => {
    if (!auth.currentUser) {
      setStatusNotice('Sign in with Firebase Auth to store immutable snapshots in Firestore.');
      return;
    }
    const report = targetReport || targetState.lastValidation;
    const snapshotId = `oas-321-${Date.now().toString(36)}`;
    const payload: FirestoreOasSnapshotDoc = {
      snapshotId,
      repository: targetState.commit.repository.slice(0, 128),
      commitSha: targetState.commit.commitSha.slice(0, 64),
      versionTag: targetState.commit.versionTag.slice(0, 32),
      prNumber: Math.trunc(targetState.commit.prNumber),
      pgpVerified: Boolean(targetState.commit.pgpVerified),
      sourceMode: targetState.commit.sourceMode,
      pathsCount: Math.trunc(report.pathsCount),
      operationsCount: Math.trunc(report.operationsCount),
      componentsCount: Math.trunc(report.componentsCount),
      securitySchemesCount: Math.trunc(report.securitySchemesCount),
      validationValid: Boolean(report.valid),
      sovereignChecksum: targetState.commit.sovereignChecksum.slice(0, 128),
      enforcedBy: 'neilbalog07@gmail.com',
      capturedAt: new Date().toISOString(),
    };
    try {
      await setDoc(doc(db, 'oasSnapshots', snapshotId), payload);
      setStatusNotice(`Saved OAS v${payload.versionTag} snapshot (${snapshotId}) to Firestore.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `oasSnapshots/${snapshotId}`);
    }
  };

  const persistCollabToFirestore = async (record: OasCollaborationRecord) => {
    if (!auth.currentUser) return;
    try {
      await setDoc(doc(db, 'oasCollaborations', record.collabId), {
        collabId: record.collabId.slice(0, 128),
        focusArea: record.focusArea,
        prompt: record.prompt.slice(0, 2048),
        summary: record.summary.slice(0, 4096),
        specRecommendations: record.specRecommendations.map((s) => String(s).slice(0, 480)).slice(0, 12),
        securityHardeningChecks: record.securityHardeningChecks
          .map((s) => String(s).slice(0, 480))
          .slice(0, 12),
        recommendedNextAction: record.recommendedNextAction.slice(0, 1024),
        model: record.model.slice(0, 64),
        sovereignChecksum: record.sovereignChecksum.slice(0, 128),
        enforcedBy: record.enforcedBy.slice(0, 128),
        createdAt: record.createdAt.slice(0, 64),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `oasCollaborations/${record.collabId}`);
    }
  };

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
    } catch {
      setStatusNotice('Clipboard access unavailable in this browser context.');
    }
  };

  const handleProbeGitHub = async () => {
    setProbing(true);
    setErrorBanner(null);
    setStatusNotice(null);
    try {
      const res = await fetch('/api/oas/probe-commit', { method: 'POST' });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Unable to verify GitHub commit.');
      }
      setState(data.state);
      setStatusNotice(
        `Verified ${data.state.commit.repository} commit ${data.state.commit.commitSha.slice(0, 7)} (PR #${data.state.commit.prNumber}, PGP: ${data.state.commit.pgpReason}).`
      );
    } catch (err: any) {
      setErrorBanner(err?.message || 'GitHub commit verification failed.');
    } finally {
      setProbing(false);
    }
  };

  const handleSaveSnapshotClick = async () => {
    if (!state) return;
    setSavingSnapshot(true);
    setErrorBanner(null);
    try {
      await persistSnapshotToFirestore(state, validationReport || state.lastValidation);
    } finally {
      setSavingSnapshot(false);
    }
  };

  const handleValidateSpec = async () => {
    setValidating(true);
    setErrorBanner(null);
    setStatusNotice(null);
    try {
      const res = await fetch('/api/oas/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ spec: validatorInput }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'OpenAPI validation failed.');
      }
      setValidationReport(data.report);
      setState(data.state);
      setStatusNotice(
        `Validated OpenAPI v${data.report.detectedVersion}: ${data.report.valid ? 'Compliant' : 'Requires fixes'} (${data.report.pathsCount} paths, ${data.report.operationsCount} operations).`
      );
    } catch (err: any) {
      setErrorBanner(err?.message || 'Validation request failed.');
    } finally {
      setValidating(false);
    }
  };

  const handleDownloadOpenApi = () => {
    if (!state) return;
    const jsonText = JSON.stringify(state.neoxzOpenApiDocument, null, 2);
    const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'neoxz-openapi-3.2.1.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setStatusNotice('Downloaded neoxz-openapi-3.2.1.json (OpenAPI 3.2.1 contract).');
  };

  const handleCollaborate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!collabPrompt.trim()) return;
    setCollaborating(true);
    setCollabError(null);
    try {
      const res = await fetch('/api/oas/collaborate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          focusArea: collabFocus,
          prompt: collabPrompt.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Gemini 4 Hydrogen collaboration request failed.');
      }
      setLatestCollab(data.collaboration);
      setState(data.state);
      await persistCollabToFirestore(data.collaboration);
      setStatusNotice(`Synthesized OAS 3.2.1 guidance (${data.collaboration.collabId}).`);
    } catch (err: any) {
      setCollabError(err?.message || 'Failed to collaborate with Gemini 4 Hydrogen.');
    } finally {
      setCollaborating(false);
    }
  };

  const filteredEditors = useMemo(() => {
    if (!state) return [];
    const term = specSearch.trim().toLowerCase();
    return state.commit.editors.filter((ed) => {
      if (editorFilter !== 'all' && ed.role !== editorFilter) return false;
      if (!term) return true;
      return (
        ed.name.toLowerCase().includes(term) ||
        ed.githubHandle.toLowerCase().includes(term) ||
        ed.role.toLowerCase().includes(term)
      );
    });
  }, [state, editorFilter, specSearch]);

  const filteredSections = useMemo(() => {
    if (!state) return [];
    const term = specSearch.trim().toLowerCase();
    if (!term) return state.commit.objectSections;
    return state.commit.objectSections.filter((s) => s.toLowerCase().includes(term));
  }, [state, specSearch]);

  const openApiPathsList = useMemo(() => {
    if (!state?.neoxzOpenApiDocument?.paths) return [];
    const paths = state.neoxzOpenApiDocument.paths as Record<string, Record<string, any>>;
    const rows: Array<{ path: string; method: string; operationId: string; summary: string; tag: string }> = [];
    for (const [pathKey, pathObj] of Object.entries(paths)) {
      for (const [methodKey, op] of Object.entries(pathObj || {})) {
        if (['get', 'post', 'put', 'patch', 'delete', 'query', 'head', 'options'].includes(methodKey)) {
          rows.push({
            path: pathKey,
            method: methodKey.toUpperCase(),
            operationId: String(op?.operationId || '—'),
            summary: String(op?.summary || ''),
            tag: Array.isArray(op?.tags) && op.tags[0] ? String(op.tags[0]) : 'General',
          });
        }
      }
    }
    return rows;
  }, [state]);

  const activeCollab = latestCollab || firestoreCollaborations[0] || state?.collaborations[0] || null;
  const openApiPretty = useMemo(
    () => (state ? JSON.stringify(state.neoxzOpenApiDocument, null, 2) : ''),
    [state]
  );

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-24 bg-slate-900/60 border border-slate-800 rounded-xl" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((idx) => (
            <div key={idx} className="h-20 bg-slate-900/60 border border-slate-800 rounded-xl" />
          ))}
        </div>
        <div className="h-72 bg-slate-900/60 border border-slate-800 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Top Workspace Header */}
      <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span>{state?.commit.repository || 'OAI/OpenAPI-Specification'}</span>
              <span aria-hidden="true">·</span>
              <span>Release {state?.commit.versionTag || '3.2.1'}</span>
              <span aria-hidden="true">·</span>
              <span>PR #{state?.commit.prNumber || 5549}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-emerald-400">
                {state?.commit.pgpVerified ? 'PGP Verified' : 'Unverified'}
              </span>
            </div>
            <h2 className="text-2xl font-semibold text-slate-100 tracking-tight">
              OpenAPI Specification v3.2.1 Integration
            </h2>
            <p className="text-sm text-slate-400 max-w-3xl">
              Ingested release commit{' '}
              <span className="font-mono tabular-nums text-slate-200">
                {state?.commit.commitSha.slice(0, 12)}
              </span>{' '}
              and live NEOXZ Sovereign Platform machine-readable API contract under Zero-Trust governance.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleProbeGitHub}
              disabled={probing}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-100 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${probing ? 'animate-spin' : ''}`} />
              <span>{probing ? 'Verifying...' : 'Verify Commit'}</span>
            </button>
            <button
              type="button"
              onClick={handleSaveSnapshotClick}
              disabled={savingSnapshot}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{savingSnapshot ? 'Saving...' : 'Save Snapshot'}</span>
            </button>
          </div>
        </div>

        {/* Summary Metrics Row */}
        <div className="mt-6 pt-5 border-t border-slate-800 grid grid-cols-2 md:grid-cols-4 gap-6">
          <div>
            <p className="text-xs text-slate-400">Specification Version</p>
            <p className="mt-1 text-lg font-semibold font-mono tabular-nums text-slate-100">
              OAS v{state?.commit.versionTag || '3.2.1'}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Commit Additions</p>
            <p className="mt-1 text-lg font-semibold font-mono tabular-nums text-emerald-400">
              +{state?.commit.stats.additions.toLocaleString() || '5,656'} lines
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Indexed NEOXZ Paths</p>
            <p className="mt-1 text-lg font-semibold font-mono tabular-nums text-slate-100">
              {openApiPathsList.length} endpoints
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Contract Validation</p>
            <p
              className={`mt-1 text-lg font-semibold font-mono tabular-nums ${
                validationReport?.valid ? 'text-emerald-400' : 'text-amber-400'
              }`}
            >
              {validationReport?.valid ? 'Compliant' : 'Needs Review'}
            </p>
          </div>
        </div>
      </div>

      {/* Feedback Banners */}
      {errorBanner && (
        <div className="bg-rose-950/50 border border-rose-800/70 rounded-xl px-4 py-3 flex items-center justify-between gap-4 text-sm text-rose-200">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{errorBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorBanner(null)}
            className="text-xs text-rose-300 hover:text-white underline whitespace-nowrap cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {statusNotice && (
        <div className="bg-emerald-950/40 border border-emerald-800/60 rounded-xl px-4 py-3 flex items-center justify-between gap-4 text-sm text-emerald-200">
          <div className="flex items-center gap-2.5">
            <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{statusNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusNotice(null)}
            className="text-xs text-emerald-300 hover:text-white underline whitespace-nowrap cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Segmented Workspace Sub-Navigation */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-lg w-fit">
        <button
          type="button"
          onClick={() => setSubView('commit')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            subView === 'commit'
              ? 'bg-slate-800 text-white'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <GitCommit className="w-3.5 h-3.5" />
          <span>Commit &amp; Editors</span>
        </button>
        <button
          type="button"
          onClick={() => setSubView('openapi')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            subView === 'openapi'
              ? 'bg-slate-800 text-white'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <FileJson className="w-3.5 h-3.5" />
          <span>NEOXZ OpenAPI 3.2.1</span>
        </button>
        <button
          type="button"
          onClick={() => setSubView('validator')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            subView === 'validator'
              ? 'bg-slate-800 text-white'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Spec Validator</span>
        </button>
        <button
          type="button"
          onClick={() => setSubView('collaborate')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            subView === 'collaborate'
              ? 'bg-slate-800 text-white'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Gemini 4 Collaboration</span>
        </button>
      </div>

      {/* VIEW 1: Commit & Editors Explorer */}
      {subView === 'commit' && state && (
        <div className="space-y-6">
          {/* Commit Provenance & Changed Files */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-slate-100">
                  01. Commit Provenance &amp; Release Diff
                </h3>
                <p className="text-xs text-slate-400">
                  {state.commit.message} · Authored by {state.commit.authorName} (@{state.commit.authorHandle}) ·{' '}
                  <span className="font-mono tabular-nums">{state.commit.committedAt}</span>
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleCopy('sha', state.commit.commitSha)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-md whitespace-nowrap cursor-pointer"
                >
                  {copiedKey === 'sha' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedKey === 'sha' ? 'Copied SHA' : 'Copy SHA'}</span>
                </button>
                <a
                  href={state.commit.commitUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-md whitespace-nowrap"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>View on GitHub</span>
                </a>
              </div>
            </div>

            <div className="overflow-x-auto border-t border-slate-800 pt-4">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-2 pr-4 font-medium">File Path</th>
                    <th className="py-2 px-4 font-medium">Change Status</th>
                    <th className="py-2 px-4 font-medium text-right">Additions</th>
                    <th className="py-2 pl-4 font-medium text-right">Source Blob</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {state.commit.files.map((file) => (
                    <tr key={file.filename} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-2.5 pr-4 font-mono text-slate-200">{file.filename}</td>
                      <td className="py-2.5 px-4 text-emerald-400 capitalize">{file.status}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-emerald-400">
                        +{file.additions.toLocaleString()}
                      </td>
                      <td className="py-2.5 pl-4 text-right">
                        <a
                          href={file.blobUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sky-400 hover:text-sky-300 underline"
                        >
                          Open Spec
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Search & Editors Table */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h3 className="text-base font-semibold text-slate-100">
                  02. Specification Editors &amp; Object Architecture
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Verified contributors from <span className="font-mono">versions/3.2.1-editors.md</span> and standardized objects from <span className="font-mono">versions/3.2.1.md</span>.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={specSearch}
                    onChange={(e) => setSpecSearch(e.target.value)}
                    placeholder="Filter editors or objects..."
                    aria-label="Filter editors or OpenAPI objects"
                    className="pl-8 pr-3 py-1.5 text-xs bg-slate-950 border border-slate-800 rounded-lg text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div className="flex items-center gap-1 p-1 bg-slate-950 border border-slate-800 rounded-lg">
                  {(['all', 'Active', 'Emeritus'] as const).map((role) => (
                    <button
                      key={role}
                      type="button"
                      onClick={() => setEditorFilter(role)}
                      className={`px-2.5 py-1 text-xs rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        editorFilter === role
                          ? 'bg-slate-800 text-white font-medium'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {role === 'all' ? 'All Roles' : role}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 border-t border-slate-800 pt-5">
              {/* Editors Table */}
              <div>
                <div className="flex items-center gap-2 mb-3 text-xs font-medium text-slate-300">
                  <Users className="w-3.5 h-3.5 text-slate-400" />
                  <span>OpenAPI 3.2.1 Editorial Board ({filteredEditors.length})</span>
                </div>
                {filteredEditors.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4">
                    No specification editors match the current filter.
                  </p>
                ) : (
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400">
                        <th className="py-2 pr-3 font-medium">Editor</th>
                        <th className="py-2 px-3 font-medium">GitHub Handle</th>
                        <th className="py-2 pl-3 font-medium text-right">Standing</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {filteredEditors.map((editor) => (
                        <tr key={editor.githubHandle}>
                          <td className="py-2 pr-3 text-slate-200">{editor.name}</td>
                          <td className="py-2 px-3 font-mono text-slate-400">@{editor.githubHandle}</td>
                          <td
                            className={`py-2 pl-3 text-right font-medium ${
                              editor.role === 'Active' ? 'text-emerald-400' : 'text-slate-400'
                            }`}
                          >
                            {editor.role}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              {/* Specification Objects Index */}
              <div>
                <div className="flex items-center gap-2 mb-3 text-xs font-medium text-slate-300">
                  <FileCode2 className="w-3.5 h-3.5 text-slate-400" />
                  <span>OAS 3.2.1 Core Objects ({filteredSections.length})</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                  {filteredSections.map((section, idx) => (
                    <div
                      key={section}
                      className="flex items-center justify-between py-1.5 border-b border-slate-800/60 text-slate-300"
                    >
                      <span className="truncate">{section}</span>
                      <span className="font-mono tabular-nums text-[11px] text-slate-500 ml-2 shrink-0">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Firestore Saved Snapshots Table */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-semibold text-slate-100">
                  03. Firestore Verification Snapshots
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Immutable OpenAPI 3.2.1 commit and contract audits persisted under{' '}
                  <span className="font-mono">neilbalog07@gmail.com</span>.
                </p>
              </div>
              <button
                type="button"
                onClick={handleSaveSnapshotClick}
                disabled={savingSnapshot}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-100 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg whitespace-nowrap cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Log Snapshot</span>
              </button>
            </div>

            {firestoreSnapshots.length === 0 ? (
              <div className="border-t border-slate-800 pt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-slate-400">
                <span>No OAS 3.2.1 snapshots stored in Firestore yet. Capture the current state to create an immutable audit entry.</span>
                <button
                  type="button"
                  onClick={handleSaveSnapshotClick}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-md whitespace-nowrap cursor-pointer w-fit"
                >
                  Save First Snapshot
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto border-t border-slate-800 pt-3">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400">
                      <th className="py-2 pr-4 font-medium">Snapshot ID</th>
                      <th className="py-2 px-4 font-medium">OAS Version</th>
                      <th className="py-2 px-4 font-medium">Commit</th>
                      <th className="py-2 px-4 font-medium text-right">Paths / Ops</th>
                      <th className="py-2 px-4 font-medium">Validation</th>
                      <th className="py-2 pl-4 font-medium text-right">Captured</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {firestoreSnapshots.map((row) => (
                      <tr key={row.snapshotId}>
                        <td className="py-2 pr-4 font-mono text-slate-200">{row.snapshotId}</td>
                        <td className="py-2 px-4 font-mono tabular-nums text-slate-300">v{row.versionTag}</td>
                        <td className="py-2 px-4 font-mono tabular-nums text-slate-400">
                          {row.commitSha.slice(0, 10)}
                        </td>
                        <td className="py-2 px-4 text-right font-mono tabular-nums text-slate-300">
                          {row.pathsCount} / {row.operationsCount}
                        </td>
                        <td
                          className={`py-2 px-4 font-medium ${
                            row.validationValid ? 'text-emerald-400' : 'text-amber-400'
                          }`}
                        >
                          {row.validationValid ? 'Compliant' : 'Needs Review'}
                        </td>
                        <td className="py-2 pl-4 text-right font-mono tabular-nums text-slate-400">
                          {new Date(row.capturedAt).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* VIEW 2: Live NEOXZ OpenAPI 3.2.1 Specification */}
      {subView === 'openapi' && state && (
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-6 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-slate-100">
                NEOXZ Sovereign Platform OpenAPI 3.2.1 Document
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Live machine-readable contract served at{' '}
                <span className="font-mono text-slate-300">/api/oas/openapi.json</span> · Dialect:{' '}
                <span className="font-mono text-slate-300">
                  {state.neoxzOpenApiDocument.jsonSchemaDialect}
                </span>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => handleCopy('openapi-json', openApiPretty)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg whitespace-nowrap cursor-pointer"
              >
                {copiedKey === 'openapi-json' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedKey === 'openapi-json' ? 'Copied JSON' : 'Copy JSON'}</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadOpenApi}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Spec</span>
              </button>
            </div>
          </div>

          {/* Endpoint Index Table */}
          <div className="overflow-x-auto border-t border-slate-800 pt-4">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2 pr-4 font-medium">Method</th>
                  <th className="py-2 px-4 font-medium">Path</th>
                  <th className="py-2 px-4 font-medium">Operation ID</th>
                  <th className="py-2 px-4 font-medium">Domain</th>
                  <th className="py-2 pl-4 font-medium">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {openApiPathsList.map((op) => (
                  <tr key={`${op.method}-${op.path}`}>
                    <td className="py-2 pr-4 font-mono font-semibold text-emerald-400">{op.method}</td>
                    <td className="py-2 px-4 font-mono text-slate-200">{op.path}</td>
                    <td className="py-2 px-4 font-mono text-slate-400">{op.operationId}</td>
                    <td className="py-2 px-4 text-slate-300">{op.tag}</td>
                    <td className="py-2 pl-4 text-slate-400">{op.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Raw OpenAPI 3.2.1 JSON Contract */}
          <div className="border-t border-slate-800 pt-4 space-y-2">
            <p className="text-xs font-medium text-slate-300">OpenAPI 3.2.1 JSON Payload</p>
            <pre className="p-4 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-300 overflow-x-auto max-h-96 leading-relaxed">
              {openApiPretty}
            </pre>
          </div>
        </div>
      )}

      {/* VIEW 3: Interactive Spec Validator */}
      {subView === 'validator' && state && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Left: JSON Document Editor */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-slate-100">
                OpenAPI Contract Input
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setValidatorInput(JSON.stringify(state.neoxzOpenApiDocument, null, 2))}
                  className="px-2.5 py-1 text-xs text-slate-300 bg-slate-800 hover:bg-slate-700 rounded-md cursor-pointer whitespace-nowrap"
                >
                  Load NEOXZ 3.2.1
                </button>
                <button
                  type="button"
                  onClick={() => setValidatorInput(JSON.stringify(UPGRADE_TEST_SPEC, null, 2))}
                  className="px-2.5 py-1 text-xs text-slate-300 bg-slate-800 hover:bg-slate-700 rounded-md cursor-pointer whitespace-nowrap"
                >
                  Test 3.0 Upgrade
                </button>
                <button
                  type="button"
                  onClick={() => setValidatorInput(JSON.stringify(INVALID_TEST_SPEC, null, 2))}
                  className="px-2.5 py-1 text-xs text-slate-300 bg-slate-800 hover:bg-slate-700 rounded-md cursor-pointer whitespace-nowrap"
                >
                  Test Invalid Draft
                </button>
              </div>
            </div>

            <textarea
              value={validatorInput}
              onChange={(e) => setValidatorInput(e.target.value)}
              rows={18}
              spellCheck={false}
              aria-label="OpenAPI JSON contract input"
              className="w-full p-3.5 bg-slate-950 border border-slate-800 rounded-lg font-mono text-xs text-slate-200 focus:outline-none focus:border-emerald-500 leading-relaxed"
            />

            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-slate-500 font-mono tabular-nums">
                {validatorInput.length.toLocaleString()} chars
              </span>
              <button
                type="button"
                onClick={handleValidateSpec}
                disabled={validating || !validatorInput.trim()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{validating ? 'Validating...' : 'Validate Specification'}</span>
              </button>
            </div>
          </div>

          {/* Right: Validation Findings */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-semibold text-slate-100">
                  OAS 3.2.1 Conformance Report
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Evaluated against OpenAPI Specification v3.2.1 structural and transport rules.
                </p>
              </div>
              {validationReport && (
                <span
                  className={`text-xs font-mono font-semibold ${
                    validationReport.valid ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {validationReport.valid ? 'PASS' : 'FAIL'}
                </span>
              )}
            </div>

            {validationReport ? (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-t border-b border-slate-800 py-3 text-xs">
                  <div>
                    <span className="text-slate-400 block">Detected</span>
                    <span className="font-mono tabular-nums text-slate-100 font-semibold">
                      {validationReport.detectedVersion}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Paths</span>
                    <span className="font-mono tabular-nums text-slate-100 font-semibold">
                      {validationReport.pathsCount}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Operations</span>
                    <span className="font-mono tabular-nums text-slate-100 font-semibold">
                      {validationReport.operationsCount}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">SecuritySchemes</span>
                    <span className="font-mono tabular-nums text-slate-100 font-semibold">
                      {validationReport.securitySchemesCount}
                    </span>
                  </div>
                </div>

                <div className="space-y-3">
                  {validationReport.findings.map((finding, idx) => (
                    <div
                      key={`${finding.ruleId}-${idx}`}
                      className="pb-3 border-b border-slate-800/70 last:border-b-0 last:pb-0 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-3 text-xs">
                        <span className="font-mono text-slate-200 font-medium">{finding.ruleId}</span>
                        <span
                          className={`font-mono font-semibold ${
                            finding.severity === 'PASS'
                              ? 'text-emerald-400'
                              : finding.severity === 'WARN'
                              ? 'text-amber-400'
                              : 'text-rose-400'
                          }`}
                        >
                          {finding.severity}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300">{finding.message}</p>
                      <p className="text-[11px] font-mono text-slate-500">Path: {finding.jsonPath}</p>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-xs text-slate-500 py-6">
                Run validation to inspect OpenAPI Specification 3.2.1 rule checks.
              </p>
            )}
          </div>
        </div>
      )}

      {/* VIEW 4: Gemini 4 Hydrogen Collaboration & Ledger */}
      {subView === 'collaborate' && (
        <div className="space-y-6">
          <form
            onSubmit={handleCollaborate}
            className="bg-slate-900/60 border border-slate-800 rounded-xl p-6 space-y-4"
          >
            <div>
              <h3 className="text-base font-semibold text-slate-100">
                Gemini 4 Hydrogen — OAS 3.2.1 Architecture Collaboration
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Synthesize specification upgrades, Zero-Trust SecurityScheme hardening, and MCP tool generation.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {COLLAB_FOCUS_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setCollabFocus(opt.id)}
                  className={`px-3 py-1.5 text-xs rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                    collabFocus === opt.id
                      ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300 font-medium'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <textarea
              value={collabPrompt}
              onChange={(e) => setCollabPrompt(e.target.value)}
              rows={3}
              maxLength={2048}
              aria-label="OpenAPI collaboration objective"
              placeholder="Describe how you want to evolve or integrate OpenAPI 3.2.1 across NEOXZ systems..."
              className="w-full p-3 bg-slate-950 border border-slate-800 rounded-lg text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
            />

            {collabError && (
              <p className="text-xs text-rose-400 flex items-center gap-2">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>{collabError}</span>
              </p>
            )}

            <div className="flex items-center justify-between gap-4">
              <span className="text-xs text-slate-500 font-mono">
                Model: gemini-4-hydrogen · Server-side API
              </span>
              <button
                type="submit"
                disabled={collaborating || !collabPrompt.trim()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{collaborating ? 'Synthesizing...' : 'Run Collaboration'}</span>
              </button>
            </div>
          </form>

          {/* Latest Collaboration Output */}
          {activeCollab && (
            <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                  <span className="text-slate-200 font-medium">{activeCollab.collabId}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeCollab.focusArea}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{activeCollab.model}</span>
                </div>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  Checksum {activeCollab.sovereignChecksum.slice(0, 12)}
                </span>
              </div>

              <p className="text-sm text-slate-200 leading-relaxed">{activeCollab.summary}</p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold text-slate-300">Specification Recommendations</h4>
                  <ul className="space-y-1.5 text-xs text-slate-400 list-disc pl-4">
                    {activeCollab.specRecommendations.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold text-slate-300">Zero-Trust Hardening Checks</h4>
                  <ul className="space-y-1.5 text-xs text-slate-400 list-disc pl-4">
                    {activeCollab.securityHardeningChecks.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800 text-xs text-emerald-300">
                <span className="font-medium text-slate-300">Next Action: </span>
                {activeCollab.recommendedNextAction}
              </div>
            </div>
          )}

          {/* Firestore Collaboration History */}
          {firestoreCollaborations.length > 0 && (
            <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-6 space-y-3">
              <h4 className="text-sm font-semibold text-slate-100">
                Firestore OAS Collaboration Ledger ({firestoreCollaborations.length})
              </h4>
              <div className="divide-y divide-slate-800/70">
                {firestoreCollaborations.map((entry) => (
                  <div
                    key={entry.collabId}
                    className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2 text-slate-400">
                        <span className="font-mono text-slate-200">{entry.collabId}</span>
                        <span aria-hidden="true">·</span>
                        <span>{entry.focusArea}</span>
                      </div>
                      <p className="text-slate-300 line-clamp-2">{entry.summary}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setLatestCollab(entry)}
                      className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-md whitespace-nowrap cursor-pointer w-fit shrink-0"
                    >
                      Inspect
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default OasSpecificationTab;
