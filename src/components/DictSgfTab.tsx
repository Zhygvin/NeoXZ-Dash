import React, { useEffect, useState } from 'react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  ExternalLink,
  FileCheck2,
  FileSignature,
  History,
  Landmark,
  Link2,
  Mail,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
  Wallet,
} from 'lucide-react';
import { useNotifications } from '../context/NotificationContext';
import { extractErrorMessage, safeJsonFetch } from '../lib/errorHandler';
import type {
  DictSgfDocumentStatus,
  DictSgfStateResponse,
} from '../types/dictSgf';

interface DictSgfTabProps {
  onNavigateToTab?: (tab: string) => void;
}

type SubView = 'readiness' | 'drafts' | 'wfp' | 'correspondence';

const DOC_STATUS_OPTIONS: Array<{ value: DictSgfDocumentStatus; label: string }> = [
  { value: 'PENDING_TEMPLATE_FILL', label: 'Pending Template Fill' },
  { value: 'DRAFT_READY', label: 'Draft Ready' },
  { value: 'NEEDS_BUDGET_FIGURES', label: 'Needs Budget Figures' },
  { value: 'PENDING_FOUNDER_VERIFICATION', label: 'Pending Founder Verification' },
  { value: 'REQUIRES_SIGNATURE_NOTARIZATION', label: 'Requires Signature & Notarization' },
  { value: 'COMPLETE', label: 'Complete' },
];

function statusBadgeClasses(status: DictSgfDocumentStatus): string {
  switch (status) {
    case 'COMPLETE':
      return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
    case 'DRAFT_READY':
      return 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30';
    case 'REQUIRES_SIGNATURE_NOTARIZATION':
      return 'bg-rose-500/15 text-rose-300 border-rose-500/30';
    case 'NEEDS_BUDGET_FIGURES':
    case 'PENDING_FOUNDER_VERIFICATION':
    case 'PENDING_TEMPLATE_FILL':
    default:
      return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
  }
}

function formatPhp(amount: number): string {
  return `PHP ${amount.toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function DictSgfTab({ onNavigateToTab }: DictSgfTabProps) {
  const { notifyError, notifySuccess } = useNotifications();
  const [state, setState] = useState<DictSgfStateResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<SubView>('readiness');
  const [probingLinks, setProbingLinks] = useState(false);
  const [savingApplicant, setSavingApplicant] = useState(false);
  const [updatingDocId, setUpdatingDocId] = useState<string | null>(null);
  const [addingWfp, setAddingWfp] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Applicant verification & external filing form
  const [dtiNumber, setDtiNumber] = useState('');
  const [dtiStatus, setDtiStatus] = useState<'PENDING_VERIFICATION' | 'ACTIVE_VERIFIED' | 'RENEWAL_NEEDED'>('PENDING_VERIFICATION');
  const [startupPhUrl, setStartupPhUrl] = useState('');
  const [startupPhStatus, setStartupPhStatus] = useState<'PENDING_VERIFICATION' | 'VERIFIED_ACTIVE' | 'NOT_YET_REGISTERED'>('PENDING_VERIFICATION');
  const [submissionStatus, setSubmissionStatus] = useState<'NOT_SUBMITTED' | 'READY_FOR_MANUAL_SUBMISSION' | 'SUBMITTED_EXTERNALLY'>('NOT_SUBMITTED');
  const [submissionRefId, setSubmissionRefId] = useState('');

  // WFP form
  const [wfpTranche, setWfpTranche] = useState<1 | 2 | 3 | 4>(1);
  const [wfpCategory, setWfpCategory] = useState('');
  const [wfpDescription, setWfpDescription] = useState('');
  const [wfpAmount, setWfpAmount] = useState('');

  const syncApplicantForm = (s: DictSgfStateResponse) => {
    setDtiNumber(s.applicant.dtiRegistrationNumber);
    setDtiStatus(s.applicant.dtiStatus);
    setStartupPhUrl(s.applicant.startupPhProfileUrl);
    setStartupPhStatus(s.applicant.startupPhStatus);
    setSubmissionStatus(s.applicant.submissionStatus);
    setSubmissionRefId(s.applicant.submissionReferenceId);
  };

  const fetchState = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await safeJsonFetch<{ success: boolean; state: DictSgfStateResponse; error?: string }>(
        '/api/dict-sgf/state'
      );
      if (!data.success || !data.state) {
        throw new Error(data.error || 'Failed to load DICT SGF workspace.');
      }
      setState(data.state);
      syncApplicantForm(data.state);
    } catch (err) {
      const msg = extractErrorMessage(err);
      setLoadError(msg);
      notifyError('DICT SGF Load Failed', msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchState();
  }, []);

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      notifySuccess('Copied to Clipboard', 'Draft text ready to paste into the official DICT template.');
      window.setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      notifyError('Clipboard Error', 'Browser denied clipboard access. Select and copy manually.');
    }
  };

  const handleProbeLinks = async () => {
    setProbingLinks(true);
    try {
      const data = await safeJsonFetch<{ success: boolean; state: DictSgfStateResponse; error?: string }>(
        '/api/dict-sgf/probe-links',
        { method: 'POST' }
      );
      if (!data.success || !data.state) throw new Error(data.error || 'Link probe failed.');
      setState(data.state);
      notifySuccess('Official Links Probed', 'Re-checked DICT submission, Drive template folder, and guidelines URLs.');
    } catch (err) {
      notifyError('Probe Failed', extractErrorMessage(err));
    } finally {
      setProbingLinks(false);
    }
  };

  const handleSaveApplicant = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingApplicant(true);
    try {
      const data = await safeJsonFetch<{ success: boolean; state: DictSgfStateResponse; error?: string }>(
        '/api/dict-sgf/applicant',
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            dtiRegistrationNumber: dtiNumber,
            dtiStatus,
            startupPhProfileUrl: startupPhUrl,
            startupPhStatus,
            submissionStatus,
            submissionReferenceId: submissionRefId,
          }),
        }
      );
      if (!data.success || !data.state) throw new Error(data.error || 'Applicant update failed.');
      setState(data.state);
      syncApplicantForm(data.state);
      notifySuccess('Applicant Record Updated', 'Verification and submission tracking details saved.');
    } catch (err) {
      notifyError('Update Rejected', extractErrorMessage(err));
    } finally {
      setSavingApplicant(false);
    }
  };

  const handleDocStatusChange = async (docId: string, status: DictSgfDocumentStatus) => {
    setUpdatingDocId(docId);
    try {
      const data = await safeJsonFetch<{ success: boolean; state: DictSgfStateResponse; error?: string }>(
        `/api/dict-sgf/documents/${encodeURIComponent(docId)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status }),
        }
      );
      if (!data.success || !data.state) throw new Error(data.error || 'Failed to update status.');
      setState(data.state);
      notifySuccess('Checklist Updated', `Document status set to ${status.replace(/_/g, ' ')}.`);
    } catch (err) {
      notifyError('Status Update Failed', extractErrorMessage(err));
    } finally {
      setUpdatingDocId(null);
    }
  };

  const handleAddWfpItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddingWfp(true);
    try {
      const data = await safeJsonFetch<{ success: boolean; state: DictSgfStateResponse; error?: string }>(
        '/api/dict-sgf/wfp',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tranche: wfpTranche,
            category: wfpCategory,
            description: wfpDescription,
            amountPhp: Number(wfpAmount),
          }),
        }
      );
      if (!data.success || !data.state) throw new Error(data.error || 'Failed to add WFP line item.');
      setState(data.state);
      setWfpCategory('');
      setWfpDescription('');
      setWfpAmount('');
      notifySuccess('WFP Line Item Added', 'Budget total and tranche breakdown updated.');
    } catch (err) {
      notifyError('WFP Validation Error', extractErrorMessage(err));
    } finally {
      setAddingWfp(false);
    }
  };

  const handleDeleteWfpItem = async (itemId: string) => {
    try {
      const data = await safeJsonFetch<{ success: boolean; state: DictSgfStateResponse; error?: string }>(
        `/api/dict-sgf/wfp/${encodeURIComponent(itemId)}`,
        { method: 'DELETE' }
      );
      if (!data.success || !data.state) throw new Error(data.error || 'Failed to remove item.');
      setState(data.state);
      notifySuccess('WFP Line Item Removed', 'Budget total recalculated.');
    } catch (err) {
      notifyError('Remove Failed', extractErrorMessage(err));
    }
  };

  const handleExportPdfDossier = () => {
    if (!state) return;
    const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
    const margin = 40;
    const pageWidth = pdf.internal.pageSize.getWidth();

    // Header
    pdf.setFillColor(15, 23, 42);
    pdf.rect(0, 0, pageWidth, 88, 'F');
    pdf.setTextColor(34, 211, 238);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(14);
    pdf.text('DICT STARTUP GRANT FUND (SGF) 2026 — TRACK B DOSSIER DRAFT', margin, 34);
    pdf.setTextColor(226, 232, 240);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    pdf.text(state.applicant.businessName, margin, 52);
    pdf.text(`Founder: ${state.applicant.founderName}  |  Generated: ${new Date().toISOString()}`, margin, 67);

    // Warning strip
    let y = 108;
    pdf.setFillColor(254, 243, 199);
    pdf.setDrawColor(217, 119, 6);
    pdf.rect(margin, y, pageWidth - margin * 2, 38, 'FD');
    pdf.setTextColor(120, 53, 15);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8.5);
    pdf.text('DRAFT ONLY — NOT SUBMITTED & NOT NOTARIZED', margin + 10, y + 14);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    pdf.text(
      'Final filing must be completed by the Founder at https://forms.gle/936Eg8mrdTHAgXd59 with verified DTI/StartupPH docs & notarized affidavit.',
      margin + 10,
      y + 27
    );
    y += 54;

    // Applicant summary table
    autoTable(pdf, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Field', 'Current Recorded Value']],
      body: [
        ['Business Name', state.applicant.businessName],
        ['Entity Type / Track', `${state.applicant.entityType} — ${state.applicant.track}`],
        ['Program Circular', state.applicant.programCircular],
        ['Founder / Email', `${state.applicant.founderName} (${state.applicant.primaryEmail})`],
        ['DTI BNN / Cert No.', `${state.applicant.dtiRegistrationNumber || '[PENDING]'} | Ref: ${state.applicant.dtiReferenceCode || 'N/A'} (${state.applicant.dtiStatus})`],
        ['DTI Validity & Scope', `${state.applicant.dtiValidityPeriod || 'N/A'} | ${state.applicant.dtiTerritorialScope || 'N/A'}`],
        ['Registered Address', state.applicant.dtiRegisteredAddress || 'N/A'],
        ['Startup PH URL / Status', `${state.applicant.startupPhProfileUrl || '[PENDING VERIFICATION]'} (${state.applicant.startupPhStatus})`],
        ['Live Prototype URL', state.applicant.prototypeSharedUrl],
        ['Alternate Web / Dev Profile', `${state.applicant.alternateWebUrl} | ${state.applicant.developerProfileUrl}`],
        ['Submission Status', `${state.applicant.submissionStatus}${state.applicant.submissionReferenceId ? ` (Ref: ${state.applicant.submissionReferenceId})` : ''}`],
      ],
      headStyles: { fillColor: [15, 23, 42], textColor: [34, 211, 238] },
      styles: { fontSize: 8, cellPadding: 4 },
    });

    y = (pdf as any).lastAutoTable.finalY + 18;

    // Documentary checklist table
    autoTable(pdf, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Document Requirement', 'Status', 'External Founder Action']],
      body: state.documents.map((d) => [d.title, d.status, d.externalActionNote]),
      headStyles: { fillColor: [15, 23, 42], textColor: [52, 211, 153] },
      styles: { fontSize: 7.5, cellPadding: 4 },
    });

    // WFP page
    pdf.addPage();
    pdf.setTextColor(15, 23, 42);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(12);
    pdf.text('Work and Financial Plan (WFP — Official 40% / 20% / 20% / 20% Tranches)', margin, 44);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    pdf.text(
      `Total Entered: ${formatPhp(state.wfpTotalPhp)}  |  Track B Ceiling: ${formatPhp(state.applicant.grantCeilingPhp)}`,
      margin,
      60
    );

    const wfpRows =
      state.wfpLineItems.length > 0
        ? state.wfpLineItems.map((i) => [`Tranche ${i.tranche}`, i.category, i.description, formatPhp(i.amountPhp)])
        : [['—', 'NO ITEMS ENTERED', 'Enter verified line-item costs in the WFP tab (zero fabricated estimates).', formatPhp(0)]];

    autoTable(pdf, {
      startY: 74,
      margin: { left: margin, right: margin },
      head: [['Tranche', 'Category', 'Description', 'Amount (PHP)']],
      body: wfpRows,
      headStyles: { fillColor: [15, 23, 42], textColor: [251, 191, 36] },
      styles: { fontSize: 8, cellPadding: 4 },
    });

    // Track B Proposal Draft page
    pdf.addPage();
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(12);
    pdf.setTextColor(15, 23, 42);
    pdf.text('Track B Grant Proposal Draft', margin, 44);
    pdf.setFont('courier', 'normal');
    pdf.setFontSize(8);
    const wrappedProposal = pdf.splitTextToSize(state.drafts.trackBProposalDraft, pageWidth - margin * 2);
    pdf.text(wrappedProposal, margin, 64);

    // Unsigned Affidavit Review Draft page
    pdf.addPage();
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(12);
    pdf.setTextColor(153, 27, 27);
    pdf.text('UNSIGNED DRAFT — SWORN AFFIDAVIT (REQUIRES NOTARIZATION)', margin, 44);
    pdf.setFont('courier', 'normal');
    pdf.setFontSize(8);
    pdf.setTextColor(15, 23, 42);
    const wrappedAffidavit = pdf.splitTextToSize(state.drafts.swornAffidavitTemplate, pageWidth - margin * 2);
    pdf.text(wrappedAffidavit, margin, 64);

    pdf.save(`NEOXZ_DICT_SGF_2026_TrackB_Draft_${new Date().toISOString().slice(0, 10)}.pdf`);
    notifySuccess('PDF Dossier Exported', 'Downloaded printable Track B dossier draft (clearly marked DRAFT / UNSIGNED).');
  };

  if (loading && !state) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-300 font-mono text-sm gap-3">
        <RefreshCw className="w-4 h-4 animate-spin text-amber-400" />
        Loading DICT SGF 2026 Track B workspace...
      </div>
    );
  }

  if (loadError && !state) {
    return (
      <div className="p-6 bg-rose-950/30 border border-rose-500/40 rounded-xl text-rose-200 space-y-3">
        <div className="flex items-center gap-2 font-semibold">
          <AlertTriangle className="w-5 h-5 text-rose-400" />
          Failed to load DICT SGF 2026 Track B Hub
        </div>
        <p className="text-xs font-mono text-rose-300/90">{loadError}</p>
        <button
          onClick={fetchState}
          className="px-3 py-1.5 rounded-lg bg-rose-700 hover:bg-rose-600 text-white text-xs font-mono cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!state) return null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-gradient-to-r from-slate-900 via-slate-900/95 to-amber-950/30 border border-amber-500/30 rounded-2xl p-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30">
              <Landmark className="w-3.5 h-3.5" />
              DICT SGF 2026 · TRACK B
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-slate-800 text-slate-300 border border-white/10">
              {state.applicant.entityType}
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold border ${
                state.readinessSummary.canClaimSubmitted
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                  : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
              }`}
            >
              {state.applicant.submissionStatus.replace(/_/g, ' ')}
            </span>
          </div>
          <h2 className="text-xl font-bold text-white tracking-tight">
            {state.applicant.businessName}
          </h2>
          <p className="text-xs text-slate-400 font-mono">
            {state.applicant.programCircular} · Founder: {state.applicant.founderName} · Ceiling: {formatPhp(state.applicant.grantCeilingPhp)}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleExportPdfDossier}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-mono font-bold transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export Track B Dossier PDF
          </button>
          <a
            href="https://forms.gle/936Eg8mrdTHAgXd59"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-mono font-bold transition-colors"
          >
            <ExternalLink className="w-4 h-4" />
            Open Mandatory Form
          </a>
        </div>
      </div>

      {/* External Submission Boundary Banner */}
      <div className="p-4 rounded-xl bg-amber-950/35 border border-amber-500/40 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
        <div className="space-y-1 text-xs">
          <p className="font-semibold text-amber-200">
            External Submission & Legal Signature Boundary (do_not_sabotage)
          </p>
          <p className="text-amber-100/85 leading-relaxed">{state.automationBoundaryNotice}</p>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="p-4 rounded-xl bg-slate-900/90 border border-white/10">
          <div className="text-[11px] font-mono text-slate-400">Docs Complete</div>
          <div className="text-xl font-bold text-white mt-1">
            {state.readinessSummary.completedDocs} / {state.readinessSummary.totalDocs}
          </div>
        </div>
        <div className="p-4 rounded-xl bg-slate-900/90 border border-white/10">
          <div className="text-[11px] font-mono text-slate-400">Drafts Ready</div>
          <div className="text-xl font-bold text-cyan-300 mt-1">{state.readinessSummary.draftsReady}</div>
        </div>
        <div className="p-4 rounded-xl bg-slate-900/90 border border-white/10">
          <div className="text-[11px] font-mono text-slate-400">Founder Actions Left</div>
          <div className="text-xl font-bold text-amber-300 mt-1">{state.readinessSummary.founderActionsRemaining}</div>
        </div>
        <div className="p-4 rounded-xl bg-slate-900/90 border border-white/10">
          <div className="text-[11px] font-mono text-slate-400">WFP Total (₱1M Max)</div>
          <div className={`text-lg font-bold mt-1 ${state.exceedsGrantCeiling ? 'text-rose-400' : 'text-emerald-300'}`}>
            {formatPhp(state.wfpTotalPhp)}
          </div>
        </div>
        <div className="p-4 rounded-xl bg-slate-900/90 border border-white/10 col-span-2 lg:col-span-1">
          <div className="text-[11px] font-mono text-slate-400">Submission Status</div>
          <div className="text-xs font-mono font-bold text-slate-200 mt-2">
            {state.readinessSummary.canClaimSubmitted ? 'SUBMITTED (REF RECORDED)' : 'NOT SUBMITTED'}
          </div>
        </div>
      </div>

      {/* Sub-view switcher */}
      <div className="flex items-center gap-2 border-b border-white/10 pb-3 overflow-x-auto">
        {(
          [
            { id: 'readiness', label: 'Readiness & Links', icon: ClipboardCheck },
            { id: 'drafts', label: 'Drafts & PDF Export', icon: FileSignature },
            { id: 'wfp', label: 'WFP (40/20/20/20)', icon: Wallet },
            { id: 'correspondence', label: 'Correspondence & Audit', icon: Mail },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeView === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveView(tab.id)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-mono font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                active
                  ? 'bg-amber-500/20 text-amber-200 border border-amber-500/40'
                  : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* READINESS & LINKS */}
      {activeView === 'readiness' && (
        <div className="space-y-6">
          {/* Verified DTI BNRS Certification card */}
          {state.applicant.dtiStatus === 'ACTIVE_VERIFIED' && state.applicant.dtiCertificateAssetPath && (
            <div className="rounded-xl bg-emerald-950/25 border border-emerald-500/35 p-5 space-y-3">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      <CheckCircle2 className="w-3 h-3" />
                      DTI BNRS VERIFIED
                    </span>
                    <span className="text-[11px] font-mono text-slate-300">
                      BNN/Cert No. {state.applicant.dtiRegistrationNumber}
                    </span>
                    <span className="text-[11px] font-mono text-slate-400">
                      Ref: {state.applicant.dtiReferenceCode}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-white">{state.applicant.businessName}</h3>
                </div>
                <a
                  href={state.applicant.dtiCertificateAssetPath}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-bold transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Open DTI PDF
                </a>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-[11px] font-mono">
                <div className="p-2.5 rounded-lg bg-slate-950/60 border border-white/10">
                  <div className="text-slate-500">Validity Period</div>
                  <div className="text-emerald-200 mt-0.5">{state.applicant.dtiValidityPeriod}</div>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-950/60 border border-white/10">
                  <div className="text-slate-500">Issued · DST Paid</div>
                  <div className="text-slate-200 mt-0.5">
                    {state.applicant.dtiIssuedAt} · PHP {state.applicant.dtiDstPaidPhp.toFixed(2)}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-950/60 border border-white/10">
                  <div className="text-slate-500">Signatory</div>
                  <div className="text-slate-200 mt-0.5">{state.applicant.dtiSignatory}</div>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-950/60 border border-white/10 md:col-span-2">
                  <div className="text-slate-500">Registered Address</div>
                  <div className="text-slate-200 mt-0.5">{state.applicant.dtiRegisteredAddress}</div>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-950/60 border border-white/10">
                  <div className="text-slate-500">Territorial Scope</div>
                  <div className="text-amber-200 mt-0.5">{state.applicant.dtiTerritorialScope}</div>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-1 text-[10px] font-mono">
                <span className="text-amber-200/90">
                  Note: Scope is BARANGAY (Dumaguete City). Confirm with DICT SGF whether Barangay scope is accepted for Track B or if upgrading scope is advisable.
                </span>
                <span className="text-slate-500 shrink-0">
                  SHA-256: {state.applicant.dtiCertificateSha256.slice(0, 12)}… · {state.applicant.dtiCertificateBytes.toLocaleString()} bytes
                </span>
              </div>
            </div>
          )}

          {/* Pre-filled official Track B DOCX downloads */}
          {state.filledDownloads && state.filledDownloads.length > 0 && (
            <div className="rounded-xl bg-gradient-to-br from-emerald-950/35 to-slate-900/95 border border-emerald-500/40 p-5 space-y-3">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <FileCheck2 className="w-4 h-4 text-emerald-400" />
                    Pre-Filled Official Track B Templates (.docx) — Ready for Founder Review
                  </h3>
                  <p className="text-[11px] text-slate-300 mt-0.5">
                    Generated directly from DICT&apos;s official Word templates with all verified Neil Rubio Balog &amp; NEOXZ data (zero fabricated numbers, signatures, or budgets).
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {state.filledDownloads.map((file) => (
                  <div
                    key={file.id}
                    className={`p-3.5 rounded-lg border flex flex-col justify-between gap-2.5 ${
                      file.statusLabel === 'UNSIGNED_LEGAL_DRAFT'
                        ? 'bg-rose-950/20 border-rose-500/35'
                        : 'bg-slate-950/75 border-emerald-500/25'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="text-xs font-semibold text-white">{file.fileName}</span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold shrink-0 ${
                            file.statusLabel === 'UNSIGNED_LEGAL_DRAFT'
                              ? 'bg-rose-500/20 text-rose-300'
                              : 'bg-emerald-500/20 text-emerald-300'
                          }`}
                        >
                          {file.statusLabel === 'UNSIGNED_LEGAL_DRAFT' ? 'UNSIGNED DRAFT' : 'PRE-FILLED'}
                        </span>
                      </div>
                      <div className="text-[10px] font-mono text-slate-500">{file.fileSizeLabel}</div>
                      <p className="text-[11px] text-emerald-100/85 leading-relaxed">{file.filledSummary}</p>
                      <p className="text-[11px] text-amber-200/85 leading-relaxed">
                        <span className="font-semibold">Still needed:</span> {file.remainingFounderFields}
                      </p>
                    </div>
                    <a
                      href={file.downloadUrl}
                      download={file.fileName}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-mono font-bold transition-colors w-fit"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download Filled .docx
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Official links */}
          <div className="rounded-xl bg-slate-900/90 border border-white/10 p-5 space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Link2 className="w-4 h-4 text-cyan-400" />
                Resolved Official DICT Links
              </h3>
              <button
                onClick={handleProbeLinks}
                disabled={probingLinks}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-500/30 text-xs font-mono disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${probingLinks ? 'animate-spin' : ''}`} />
                {probingLinks ? 'Probing...' : 'Re-probe Links'}
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {state.links.map((link) => (
                <div key={link.id} className="p-3.5 rounded-lg bg-slate-950/70 border border-white/10 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white">{link.label}</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-mono ${
                        link.httpStatus && link.httpStatus >= 200 && link.httpStatus < 400
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : link.httpStatus === 403
                          ? 'bg-amber-500/15 text-amber-300'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {link.httpStatus ? `HTTP ${link.httpStatus}` : 'Browser Only'}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono text-slate-400 break-all">{link.originalUrl}</div>
                  {link.resolvedUrl && link.resolvedUrl !== link.originalUrl && (
                    <div className="text-[11px] font-mono text-cyan-300 break-all">
                      → {link.resolvedUrl}
                    </div>
                  )}
                  <p className="text-[11px] text-slate-400">{link.note}</p>
                  <a
                    href={link.resolvedUrl || link.originalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-mono text-amber-300 hover:text-amber-200 pt-1"
                  >
                    Open in Browser <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              ))}
            </div>
          </div>

          {/* Direct template downloads */}
          <div className="rounded-xl bg-slate-900/90 border border-cyan-500/30 p-5 space-y-3">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Download className="w-4 h-4 text-cyan-400" />
                Official Template Direct Downloads (Verified Google Drive Files)
              </h3>
              <a
                href="https://drive.google.com/drive/folders/1u5UZnfAainbME5dasQNr5pKryPGK2Mir?usp=sharing"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[11px] font-mono text-cyan-300 hover:text-cyan-200"
              >
                Open Full Folder <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {state.officialDownloads.map((file) => (
                <div
                  key={file.id}
                  className={`p-3.5 rounded-lg border flex flex-col justify-between gap-2.5 ${
                    file.requiredForTrackB
                      ? 'bg-slate-950/75 border-white/10'
                      : 'bg-slate-950/40 border-white/5 opacity-75'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-white">{file.fileName}</span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-mono shrink-0 ${
                          file.requiredForTrackB
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {file.requiredForTrackB ? 'Track B' : 'Track A Only'}
                      </span>
                    </div>
                    <div className="text-[10px] font-mono text-slate-500">
                      {file.fileSize} · Updated {file.modifiedLabel}
                    </div>
                    <p className="text-[11px] text-slate-400">{file.note}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <a
                      href={file.downloadUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-[11px] font-mono font-bold transition-colors"
                    >
                      <Download className="w-3 h-3" />
                      Download
                    </a>
                    <a
                      href={file.viewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-mono transition-colors"
                    >
                      Preview <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Applicant verification & submission record form */}
          <form onSubmit={handleSaveApplicant} className="rounded-xl bg-slate-900/90 border border-white/10 p-5 space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <FileCheck2 className="w-4 h-4 text-emerald-400" />
              Applicant Verification & External Filing Reference
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="space-y-1">
                <span className="text-[11px] font-mono text-slate-400">DTI Business Name Certificate No.</span>
                <input
                  type="text"
                  value={dtiNumber}
                  onChange={(e) => setDtiNumber(e.target.value)}
                  placeholder="Enter verified DTI BN certificate number"
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/15 text-xs text-white font-mono focus:outline-none focus:border-cyan-500"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-mono text-slate-400">DTI Registration Status</span>
                <select
                  value={dtiStatus}
                  onChange={(e) => setDtiStatus(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/15 text-xs text-white font-mono focus:outline-none focus:border-cyan-500"
                >
                  <option value="PENDING_VERIFICATION">PENDING_VERIFICATION</option>
                  <option value="ACTIVE_VERIFIED">ACTIVE_VERIFIED</option>
                  <option value="RENEWAL_NEEDED">RENEWAL_NEEDED</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-mono text-slate-400">Startup Philippines Profile URL</span>
                <input
                  type="url"
                  value={startupPhUrl}
                  onChange={(e) => setStartupPhUrl(e.target.value)}
                  placeholder="https://startup.gov.ph/..."
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/15 text-xs text-white font-mono focus:outline-none focus:border-cyan-500"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-mono text-slate-400">Startup Philippines Status</span>
                <select
                  value={startupPhStatus}
                  onChange={(e) => setStartupPhStatus(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/15 text-xs text-white font-mono focus:outline-none focus:border-cyan-500"
                >
                  <option value="PENDING_VERIFICATION">PENDING_VERIFICATION</option>
                  <option value="VERIFIED_ACTIVE">VERIFIED_ACTIVE</option>
                  <option value="NOT_YET_REGISTERED">NOT_YET_REGISTERED</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-mono text-slate-400">Submission Status</span>
                <select
                  value={submissionStatus}
                  onChange={(e) => setSubmissionStatus(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/15 text-xs text-white font-mono focus:outline-none focus:border-cyan-500"
                >
                  <option value="NOT_SUBMITTED">NOT_SUBMITTED</option>
                  <option value="READY_FOR_MANUAL_SUBMISSION">READY_FOR_MANUAL_SUBMISSION</option>
                  <option value="SUBMITTED_EXTERNALLY">SUBMITTED_EXTERNALLY (requires real reference ID)</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-mono text-slate-400">Google Form Confirmation / Reference ID</span>
                <input
                  type="text"
                  value={submissionRefId}
                  onChange={(e) => setSubmissionRefId(e.target.value)}
                  placeholder="Required only after submitting on forms.gle"
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/15 text-xs text-white font-mono focus:outline-none focus:border-cyan-500"
                />
              </label>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingApplicant}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-bold disabled:opacity-50 cursor-pointer"
              >
                {savingApplicant ? 'Saving...' : 'Save Verification Details'}
              </button>
            </div>
          </form>

          {/* 8-item documentary checklist */}
          <div className="rounded-xl bg-slate-900/90 border border-white/10 p-5 space-y-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-amber-400" />
              Track B Documentary Checklist ({state.documents.length} Items)
            </h3>
            <div className="space-y-2.5">
              {state.documents.map((doc) => (
                <div
                  key={doc.id}
                  className="p-3.5 rounded-lg bg-slate-950/70 border border-white/10 flex flex-col md:flex-row md:items-center md:justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-semibold text-white">{doc.title}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono border ${statusBadgeClasses(doc.status)}`}>
                        {doc.status.replace(/_/g, ' ')}
                      </span>
                      <span className="text-[10px] font-mono text-slate-500">{doc.requiredFor}</span>
                    </div>
                    <p className="text-[11px] text-slate-400">{doc.sourceTemplateNote}</p>
                    <p className="text-[11px] text-amber-200/80">{doc.externalActionNote}</p>
                  </div>
                  <select
                    aria-label={`Status for ${doc.title}`}
                    value={doc.status}
                    disabled={updatingDocId === doc.id}
                    onChange={(e) => handleDocStatusChange(doc.id, e.target.value as DictSgfDocumentStatus)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-white/15 text-[11px] font-mono text-slate-200 shrink-0 focus:outline-none focus:border-amber-500 disabled:opacity-50"
                  >
                    {DOC_STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* DRAFTS & PDF EXPORT */}
      {activeView === 'drafts' && (
        <div className="space-y-4">
          {(
            [
              {
                key: 'proposal',
                title: 'Track B Grant Proposal Draft',
                subtitle: 'Paste into official Track B Grant Proposal template from Google Drive.',
                content: state.drafts.trackBProposalDraft,
                warning: false,
              },
              {
                key: 'portfolio',
                title: 'Startup Portfolio & Prototype Evidence Draft',
                subtitle: 'Includes verified AI Studio, Cloud Run, Cloudflare Pages, and g.dev/NEOXZ links.',
                content: state.drafts.startupPortfolioDraft,
                warning: false,
              },
              {
                key: 'market',
                title: 'Market Study / Validation Outline',
                subtitle: 'Fill bracketed discovery metrics with verified pilot/user findings.',
                content: state.drafts.marketStudyOutline,
                warning: false,
              },
              {
                key: 'affidavit',
                title: 'Sworn Affidavit (UNSIGNED — REQUIRES NOTARIZATION)',
                subtitle: 'Review draft only. Replace clauses with official Drive template, sign personally, and notarize.',
                content: state.drafts.swornAffidavitTemplate,
                warning: true,
              },
            ] as const
          ).map((draft) => (
            <div
              key={draft.key}
              className={`rounded-xl border p-5 space-y-3 ${
                draft.warning
                  ? 'bg-rose-950/20 border-rose-500/40'
                  : 'bg-slate-900/90 border-white/10'
              }`}
            >
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div>
                  <h3 className={`text-sm font-bold ${draft.warning ? 'text-rose-200' : 'text-white'}`}>
                    {draft.title}
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">{draft.subtitle}</p>
                </div>
                <button
                  onClick={() => handleCopy(draft.key, draft.content)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-white/10 text-xs font-mono cursor-pointer"
                >
                  {copiedKey === draft.key ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedKey === draft.key ? 'Copied' : 'Copy Draft'}
                </button>
              </div>
              <pre className="p-4 rounded-lg bg-slate-950 border border-white/10 text-[11px] font-mono text-slate-200 whitespace-pre-wrap leading-relaxed overflow-x-auto max-h-80">
                {draft.content}
              </pre>
            </div>
          ))}
        </div>
      )}

      {/* WFP (10/20/30/40) */}
      {activeView === 'wfp' && (
        <div className="space-y-5">
          {state.exceedsGrantCeiling && (
            <div className="p-3.5 rounded-xl bg-rose-950/40 border border-rose-500/40 flex items-center gap-2.5 text-xs text-rose-200 font-semibold">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              Total entered budget ({formatPhp(state.wfpTotalPhp)}) exceeds the Track B grant ceiling of {formatPhp(state.applicant.grantCeilingPhp)}.
            </div>
          )}

          {/* Add line item */}
          <form onSubmit={handleAddWfpItem} className="rounded-xl bg-slate-900/90 border border-white/10 p-5 space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-amber-400" />
              Add Real WFP Line Item (Zero Fabricated Estimates)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <label className="space-y-1">
                <span className="text-[11px] font-mono text-slate-400">Tranche</span>
                <select
                  value={wfpTranche}
                  onChange={(e) => setWfpTranche(Number(e.target.value) as 1 | 2 | 3 | 4)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/15 text-xs text-white font-mono focus:outline-none focus:border-amber-500"
                >
                  <option value={1}>Milestone 1 (40%)</option>
                  <option value={2}>Milestone 2 (20%)</option>
                  <option value={3}>Milestone 3 (20%)</option>
                  <option value={4}>Milestone 4 (20%)</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-mono text-slate-400">Category</span>
                <input
                  type="text"
                  required
                  value={wfpCategory}
                  onChange={(e) => setWfpCategory(e.target.value)}
                  placeholder="e.g., Cloud Hosting / Dev QA"
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/15 text-xs text-white font-mono focus:outline-none focus:border-amber-500"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-mono text-slate-400">Amount (PHP)</span>
                <input
                  type="number"
                  required
                  min={1}
                  max={1000000}
                  step="0.01"
                  value={wfpAmount}
                  onChange={(e) => setWfpAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/15 text-xs text-white font-mono focus:outline-none focus:border-amber-500"
                />
              </label>
              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={addingWfp}
                  className="w-full px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-mono font-bold disabled:opacity-50 cursor-pointer"
                >
                  {addingWfp ? 'Adding...' : 'Add Line Item'}
                </button>
              </div>
            </div>
            <label className="block space-y-1">
              <span className="text-[11px] font-mono text-slate-400">Deliverable / Cost Justification</span>
              <input
                type="text"
                required
                value={wfpDescription}
                onChange={(e) => setWfpDescription(e.target.value)}
                placeholder="Describe exact scope tied to this tranche milestone"
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/15 text-xs text-white font-mono focus:outline-none focus:border-amber-500"
              />
            </label>
          </form>

          {/* Tranche cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {state.tranches.map((t) => {
              const items = state.wfpLineItems.filter((i) => i.tranche === t.tranche);
              return (
                <div key={t.tranche} className="rounded-xl bg-slate-900/90 border border-white/10 p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-white">{t.label}</div>
                      <p className="text-[11px] text-slate-400 mt-0.5">{t.milestoneDescription}</p>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 font-mono text-[11px] shrink-0">
                      {formatPhp(t.amountPhp)}
                    </span>
                  </div>
                  {items.length === 0 ? (
                    <div className="p-3 rounded-lg bg-slate-950/60 border border-dashed border-white/10 text-[11px] font-mono text-slate-500">
                      No items entered yet for Tranche {t.tranche} ({t.pct}%).
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {items.map((item) => (
                        <div
                          key={item.id}
                          className="p-2.5 rounded-lg bg-slate-950/80 border border-white/10 flex items-start justify-between gap-2"
                        >
                          <div className="space-y-0.5">
                            <div className="text-xs font-semibold text-white">{item.category}</div>
                            <div className="text-[11px] text-slate-400">{item.description}</div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-xs font-mono text-emerald-300">{formatPhp(item.amountPhp)}</span>
                            <button
                              onClick={() => handleDeleteWfpItem(item.id)}
                              title="Remove line item"
                              className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* CORRESPONDENCE & AUDIT */}
      {activeView === 'correspondence' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rounded-xl bg-slate-900/90 border border-white/10 p-5 space-y-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Mail className="w-4 h-4 text-cyan-400" />
              Official Email Thread (startupgrant@dict.gov.ph)
            </h3>
            <div className="space-y-3">
              {state.correspondence.map((c) => (
                <div key={c.id} className="p-3.5 rounded-lg bg-slate-950/70 border border-white/10 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                        c.direction === 'INBOUND'
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-sky-500/15 text-sky-300'
                      }`}
                    >
                      {c.direction}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">{c.timestampLabel}</span>
                  </div>
                  <div className="text-xs font-semibold text-white">{c.subject}</div>
                  <div className="text-[10px] font-mono text-slate-500">
                    From: {c.from} → To: {c.to}
                  </div>
                  <p className="text-[11px] text-slate-300 leading-relaxed">{c.summary}</p>
                </div>
              ))}
            </div>
            {onNavigateToTab && (
              <button
                onClick={() => onNavigateToTab('gmail')}
                className="text-[11px] font-mono text-cyan-300 hover:text-cyan-200 underline cursor-pointer"
              >
                Open Gmail Workspace Tab →
              </button>
            )}
          </div>

          <div className="rounded-xl bg-slate-900/90 border border-white/10 p-5 space-y-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <History className="w-4 h-4 text-amber-400" />
              Preparation Audit Trail
            </h3>
            <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
              {state.auditTrail.map((a) => (
                <div key={a.id} className="p-3 rounded-lg bg-slate-950/70 border border-white/10 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono font-bold text-amber-300">{a.action}</span>
                    <span className="text-[10px] font-mono text-slate-500">{new Date(a.timestamp).toLocaleString()}</span>
                  </div>
                  <p className="text-[11px] text-slate-300">{a.detail}</p>
                  <div className="text-[10px] font-mono text-slate-500">Actor: {a.actor}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
