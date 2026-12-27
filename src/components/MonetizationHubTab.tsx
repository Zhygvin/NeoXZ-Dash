import React, { useEffect, useState } from 'react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  AlertTriangle,
  Banknote,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  History,
  Plus,
  Receipt,
  RefreshCw,
  ShieldAlert,
  Store,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useNotifications } from '../context/NotificationContext';
import { extractErrorMessage, safeJsonFetch } from '../lib/errorHandler';
import type {
  MonetizationCurrency,
  MonetizationInvoice,
  MonetizationOffer,
  MonetizationPricingModel,
  MonetizationRailId,
  MonetizationStateResponse,
} from '../types/monetization';

interface MonetizationHubTabProps {
  onNavigateToTab?: (tab: string) => void;
}

type SubView = 'catalog' | 'invoices' | 'rails' | 'audit';

function fmtMoney(amount: number, currency: MonetizationCurrency): string {
  const locale = currency === 'PHP' ? 'en-PH' : 'en-US';
  return `${currency} ${amount.toLocaleString(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function MonetizationHubTab({ onNavigateToTab }: MonetizationHubTabProps) {
  const { notifyError, notifySuccess, notifyWarning } = useNotifications();
  const [state, setState] = useState<MonetizationStateResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<SubView>('catalog');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Custom offer modal/inline form
  const [showOfferForm, setShowOfferForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSku, setNewSku] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newCurrency, setNewCurrency] = useState<MonetizationCurrency>('PHP');
  const [newModel, setNewModel] = useState<MonetizationPricingModel>('ONE_TIME');
  const [newRail, setNewRail] = useState<MonetizationRailId>('hitpay');
  const [newBuyer, setNewBuyer] = useState('');
  const [newPitch, setNewPitch] = useState('');
  const [savingOffer, setSavingOffer] = useState(false);

  // Invoice form
  const [invOfferId, setInvOfferId] = useState('');
  const [invClientName, setInvClientName] = useState('');
  const [invClientEmail, setInvClientEmail] = useState('');
  const [invAmount, setInvAmount] = useState('');
  const [invCurrency, setInvCurrency] = useState<MonetizationCurrency>('PHP');
  const [invRail, setInvRail] = useState<MonetizationRailId>('hitpay');
  const [invNotes, setInvNotes] = useState('');
  const [creatingInv, setCreatingInv] = useState(false);

  // Mark-paid reference map
  const [payRefs, setPayRefs] = useState<Record<string, string>>({});

  const fetchState = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await safeJsonFetch<{ success: boolean; state: MonetizationStateResponse; error?: string }>(
        '/api/monetization/state'
      );
      if (!data.success || !data.state) {
        throw new Error(data.error || 'Failed to load monetization state.');
      }
      setState(data.state);
      if (!invOfferId && data.state.offers.length > 0) {
        setInvOfferId(data.state.offers[0].id);
      }
    } catch (err) {
      const msg = extractErrorMessage(err);
      setLoadError(msg);
      notifyError('Monetization Load Failed', msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchState();
  }, []);

  const handleCopy = async (key: string, text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      notifySuccess('Copied', label);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      notifyError('Clipboard Error', 'Copy manually from the screen.');
    }
  };

  const prefillInvoice = (offer: MonetizationOffer) => {
    setInvOfferId(offer.id);
    setInvAmount(offer.listPrice > 0 ? String(offer.listPrice) : '');
    setInvCurrency(offer.currency);
    setInvRail(offer.recommendedRail);
    setActiveView('invoices');
  };

  const handleCreateOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingOffer(true);
    try {
      const data = await safeJsonFetch<{ success: boolean; state: MonetizationStateResponse; error?: string }>(
        '/api/monetization/offers',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: newTitle,
            sku: newSku || undefined,
            listPrice: Number(newPrice || 0),
            currency: newCurrency,
            pricingModel: newModel,
            recommendedRail: newRail,
            targetBuyer: newBuyer,
            pitchSummary: newPitch,
          }),
        }
      );
      if (!data.success || !data.state) throw new Error(data.error || 'Could not create offer.');
      setState(data.state);
      setNewTitle('');
      setNewSku('');
      setNewPrice('');
      setNewBuyer('');
      setNewPitch('');
      setShowOfferForm(false);
      notifySuccess('Offer Added', 'Custom monetizable SKU added to your catalog.');
    } catch (err) {
      notifyError('Create Offer Failed', extractErrorMessage(err));
    } finally {
      setSavingOffer(false);
    }
  };

  const handleDeleteOffer = async (offerId: string) => {
    try {
      const data = await safeJsonFetch<{ success: boolean; state: MonetizationStateResponse; error?: string }>(
        `/api/monetization/offers/${encodeURIComponent(offerId)}`,
        { method: 'DELETE' }
      );
      if (!data.success || !data.state) throw new Error(data.error || 'Delete failed.');
      setState(data.state);
      notifySuccess('Offer Removed', 'Custom offer deleted from catalog.');
    } catch (err) {
      notifyError('Delete Failed', extractErrorMessage(err));
    }
  };

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingInv(true);
    try {
      const data = await safeJsonFetch<{
        success: boolean;
        invoice: MonetizationInvoice;
        state: MonetizationStateResponse;
        warning?: string;
        error?: string;
      }>('/api/monetization/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          offerId: invOfferId,
          clientName: invClientName,
          clientEmail: invClientEmail,
          amount: Number(invAmount),
          currency: invCurrency,
          rail: invRail,
          notes: invNotes,
        }),
      });
      if (!data.success || !data.state) throw new Error(data.error || 'Could not create invoice.');
      setState(data.state);
      setInvClientName('');
      setInvClientEmail('');
      setInvAmount('');
      setInvNotes('');
      if (data.warning) {
        notifyWarning('Invoice Saved as Draft', data.warning);
      } else {
        notifySuccess('Invoice Created', `${data.invoice.id} ready for client payment.`);
      }
    } catch (err) {
      notifyError('Invoice Error', extractErrorMessage(err));
    } finally {
      setCreatingInv(false);
    }
  };

  const handleMarkPaid = async (invoiceId: string) => {
    const ref = (payRefs[invoiceId] || '').trim();
    try {
      const data = await safeJsonFetch<{ success: boolean; state: MonetizationStateResponse; error?: string }>(
        `/api/monetization/invoices/${encodeURIComponent(invoiceId)}/mark-paid`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ externalPaymentRef: ref }),
        }
      );
      if (!data.success || !data.state) throw new Error(data.error || 'Verification failed.');
      setState(data.state);
      setPayRefs((prev) => ({ ...prev, [invoiceId]: '' }));
      notifySuccess('Payment Verified', `${invoiceId} recorded under Verified Collected Revenue.`);
    } catch (err) {
      notifyError('Reference Required', extractErrorMessage(err));
    }
  };

  const handleCancelInvoice = async (invoiceId: string) => {
    try {
      const data = await safeJsonFetch<{ success: boolean; state: MonetizationStateResponse; error?: string }>(
        `/api/monetization/invoices/${encodeURIComponent(invoiceId)}/cancel`,
        { method: 'POST' }
      );
      if (!data.success || !data.state) throw new Error(data.error || 'Cancel failed.');
      setState(data.state);
      notifySuccess('Invoice Cancelled', `${invoiceId} marked cancelled.`);
    } catch (err) {
      notifyError('Cancel Failed', extractErrorMessage(err));
    }
  };

  const handleExportInvoicePdf = (invoice: MonetizationInvoice) => {
    if (!state) return;
    const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
    const margin = 42;
    const w = pdf.internal.pageSize.getWidth();

    pdf.setFillColor(15, 23, 42);
    pdf.rect(0, 0, w, 92, 'F');
    pdf.setTextColor(52, 211, 153);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(16);
    pdf.text('INVOICE / COMMERCIAL QUOTE', margin, 36);
    pdf.setTextColor(226, 232, 240);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    pdf.text(state.sellerProfile.businessName, margin, 54);
    pdf.text(`DTI BNN/Cert No. ${state.sellerProfile.dtiBnn}  |  Ref: ${state.sellerProfile.dtiReferenceCode}`, margin, 69);
    pdf.text(state.sellerProfile.registeredAddress, margin, 82);

    autoTable(pdf, {
      startY: 112,
      margin: { left: margin, right: margin },
      head: [['Invoice Metadata', 'Value']],
      body: [
        ['Invoice ID', invoice.id],
        ['Status', invoice.status],
        ['Date Issued', new Date(invoice.createdAt).toISOString().slice(0, 10)],
        ['Bill To', `${invoice.clientName}${invoice.clientEmail ? ` (${invoice.clientEmail})` : ''}`],
        ['Payment Rail', invoice.rail.toUpperCase()],
        ['Payment Link', invoice.checkoutUrl || 'See seller instructions'],
        ['External Payment Ref', invoice.externalPaymentRef || 'Pending settlement'],
      ],
      headStyles: { fillColor: [15, 23, 42], textColor: [52, 211, 153] },
      styles: { fontSize: 8.5, cellPadding: 5 },
    });

    const afterMeta = (pdf as any).lastAutoTable.finalY + 18;
    autoTable(pdf, {
      startY: afterMeta,
      margin: { left: margin, right: margin },
      head: [['Description', 'Amount Due']],
      body: [[`${invoice.offerTitle}${invoice.notes ? `\n${invoice.notes}` : ''}`, fmtMoney(invoice.amount, invoice.currency)]],
      headStyles: { fillColor: [15, 23, 42], textColor: [251, 191, 36] },
      styles: { fontSize: 9, cellPadding: 8 },
    });

    pdf.setFontSize(8);
    pdf.setTextColor(100, 116, 139);
    pdf.text(
      `Seller Contact: ${state.sellerProfile.ownerName} · ${state.sellerProfile.email} · Note: Verify official receipt/BIR tax compliance requirements prior to final issuance.`,
      margin,
      pdf.internal.pageSize.getHeight() - 36
    );
    pdf.save(`${invoice.id}_${invoice.clientName.replace(/[^A-Za-z0-9_-]/g, '_')}.pdf`);
    notifySuccess('Invoice PDF Downloaded', `${invoice.id} exported.`);
  };

  if (loading && !state) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-300 font-mono text-sm gap-3">
        <RefreshCw className="w-4 h-4 animate-spin text-emerald-400" />
        Loading NEOXZ Monetize Projects Hub...
      </div>
    );
  }

  if (loadError && !state) {
    return (
      <div className="p-6 bg-rose-950/30 border border-rose-500/40 rounded-xl text-rose-200 space-y-3">
        <div className="flex items-center gap-2 font-semibold">
          <AlertTriangle className="w-5 h-5 text-rose-400" />
          Failed to load Monetize Projects Hub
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
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-gradient-to-r from-slate-900 via-slate-900/95 to-emerald-950/35 border border-emerald-500/30 rounded-2xl p-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              <Banknote className="w-3.5 h-3.5" />
              MONETIZE PROJECTS HUB
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-slate-800 text-slate-300 border border-white/10">
              DTI BNN {state.sellerProfile.dtiBnn}
            </span>
          </div>
          <h2 className="text-xl font-bold text-white tracking-tight">
            {state.sellerProfile.businessName}
          </h2>
          <p className="text-xs text-slate-400 font-mono">
            Direct commercialization via HitPay, Maya Checkout, Wise, WalletKit.Pay &amp; DICT SGF Track B
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => {
              setShowOfferForm((v) => !v);
              setActiveView('catalog');
            }}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-bold transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Custom Offer
          </button>
          <a
            href="https://hitpay.shop/neoxz-engineering-inc"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-mono font-bold transition-colors"
          >
            <Store className="w-4 h-4" />
            Open HitPay Shop
          </a>
        </div>
      </div>

      {/* Zero-fabrication honesty notice */}
      <div className="p-4 rounded-xl bg-amber-950/30 border border-amber-500/35 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
        <div className="space-y-1 text-xs">
          <p className="font-semibold text-amber-200">Strict Verified-Revenue Accounting (do_not_sabotage)</p>
          <p className="text-amber-100/85 leading-relaxed">{state.honestyNotice}</p>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="p-4 rounded-xl bg-slate-900/90 border border-white/10">
          <div className="text-[11px] font-mono text-slate-400">Verified Collected (PHP)</div>
          <div className="text-lg font-bold text-emerald-300 mt-1">
            {fmtMoney(state.summary.verifiedCollectedPhp, 'PHP')}
          </div>
        </div>
        <div className="p-4 rounded-xl bg-slate-900/90 border border-white/10">
          <div className="text-[11px] font-mono text-slate-400">Verified Collected (USD)</div>
          <div className="text-lg font-bold text-cyan-300 mt-1">
            {fmtMoney(state.summary.verifiedCollectedUsd, 'USD')}
          </div>
        </div>
        <div className="p-4 rounded-xl bg-slate-900/90 border border-white/10">
          <div className="text-[11px] font-mono text-slate-400">Grant Pipeline (Not Rev)</div>
          <div className="text-lg font-bold text-amber-300 mt-1">
            {fmtMoney(state.summary.nonDilutiveGrantPipelinePhp, 'PHP')}
          </div>
        </div>
        <div className="p-4 rounded-xl bg-slate-900/90 border border-white/10">
          <div className="text-[11px] font-mono text-slate-400">Active Offers</div>
          <div className="text-xl font-bold text-white mt-1">
            {state.summary.readyToSellOffers} / {state.summary.totalOffers}
          </div>
        </div>
        <div className="p-4 rounded-xl bg-slate-900/90 border border-white/10 col-span-2 lg:col-span-1">
          <div className="text-[11px] font-mono text-slate-400">Open / Paid Invoices</div>
          <div className="text-xl font-bold text-white mt-1">
            {state.summary.openInvoicesCount} / {state.summary.verifiedPaidInvoicesCount}
          </div>
        </div>
      </div>

      {/* Sub-view nav */}
      <div className="flex items-center gap-2 border-b border-white/10 pb-3 overflow-x-auto">
        {(
          [
            { id: 'catalog', label: 'Monetizable Offers', icon: Store },
            { id: 'invoices', label: 'Invoices & Checkout', icon: Receipt },
            { id: 'rails', label: 'Payment Rails', icon: CreditCard },
            { id: 'audit', label: 'Audit Trail', icon: History },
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
                  ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-500/40'
                  : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* CATALOG */}
      {activeView === 'catalog' && (
        <div className="space-y-5">
          {showOfferForm && (
            <form onSubmit={handleCreateOffer} className="rounded-xl bg-slate-900/95 border border-emerald-500/35 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">Create Custom Commercial Offer</h3>
                <button
                  type="button"
                  onClick={() => setShowOfferForm(false)}
                  className="text-xs font-mono text-slate-400 hover:text-white cursor-pointer"
                >
                  Close
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <label className="space-y-1 md:col-span-2">
                  <span className="text-[11px] font-mono text-slate-400">Offer / Product Title</span>
                  <input
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="e.g., Custom AI Automation Audit Package"
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/15 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-mono text-slate-400">SKU (optional)</span>
                  <input
                    value={newSku}
                    onChange={(e) => setNewSku(e.target.value)}
                    placeholder="NXZ-SVC-01"
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/15 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-mono text-slate-400">List Price</span>
                  <input
                    required
                    type="number"
                    min={0}
                    step="0.01"
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/15 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-mono text-slate-400">Currency</span>
                  <select
                    value={newCurrency}
                    onChange={(e) => setNewCurrency(e.target.value as MonetizationCurrency)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/15 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                  >
                    <option value="PHP">PHP</option>
                    <option value="USD">USD</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-mono text-slate-400">Recommended Rail</span>
                  <select
                    value={newRail}
                    onChange={(e) => setNewRail(e.target.value as MonetizationRailId)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/15 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                  >
                    <option value="hitpay">HitPay Shop (PHP)</option>
                    <option value="maya_checkout">Maya Checkout API (PHP)</option>
                    <option value="wise">Wise Treasury (USD)</option>
                    <option value="walletkit_pay">WalletKit.Pay (USDC)</option>
                    <option value="marketplace">Web Hub / Marketplace</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-mono text-slate-400">Pricing Model</span>
                  <select
                    value={newModel}
                    onChange={(e) => setNewModel(e.target.value as MonetizationPricingModel)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/15 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                  >
                    <option value="ONE_TIME">One-Time</option>
                    <option value="MONTHLY_SUBSCRIPTION">Monthly Subscription</option>
                    <option value="ANNUAL_LICENSE">Annual License</option>
                    <option value="PER_TRANSACTION">Per Transaction</option>
                    <option value="USAGE_BASED">Usage-Based</option>
                    <option value="ROYALTY_HYBRID">Royalty Hybrid</option>
                  </select>
                </label>
                <label className="space-y-1 md:col-span-2">
                  <span className="text-[11px] font-mono text-slate-400">Target Buyer</span>
                  <input
                    value={newBuyer}
                    onChange={(e) => setNewBuyer(e.target.value)}
                    placeholder="e.g., Philippine SMEs, engineering teams"
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/15 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                </label>
              </div>
              <label className="block space-y-1">
                <span className="text-[11px] font-mono text-slate-400">Deliverables / Pitch Summary</span>
                <input
                  value={newPitch}
                  onChange={(e) => setNewPitch(e.target.value)}
                  placeholder="Clear scope included in this offer"
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/15 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                />
              </label>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingOffer}
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-bold disabled:opacity-50 cursor-pointer"
                >
                  {savingOffer ? 'Saving...' : 'Save Offer'}
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {state.offers.map((offer) => {
              const pitchText = [
                offer.title,
                `SKU: ${offer.sku} | Price: ${offer.listPrice > 0 ? fmtMoney(offer.listPrice, offer.currency) : 'Custom quote'} (${offer.billingLabel})`,
                `Scope: ${offer.pitchSummary}`,
                offer.checkoutUrl ? `Order / Info: ${offer.checkoutUrl}` : `Contact: ${state.sellerProfile.email}`,
              ].join('\n');

              return (
                <div
                  key={offer.id}
                  className="rounded-xl bg-slate-900/90 border border-white/10 p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-white/10">
                            {offer.sku}
                          </span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300">
                            {offer.sourceModule}
                          </span>
                          <span
                            className={`text-[10px] font-mono px-2 py-0.5 rounded ${
                              offer.status === 'READY_TO_SELL' || offer.status === 'STOREFRONT_LISTING'
                                ? 'bg-emerald-500/15 text-emerald-300'
                                : 'bg-amber-500/15 text-amber-300'
                            }`}
                          >
                            {offer.status.replace(/_/g, ' ')}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-white">{offer.title}</h3>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-sm font-bold text-emerald-300 font-mono">
                          {offer.listPrice > 0 ? fmtMoney(offer.listPrice, offer.currency) : 'Custom'}
                        </div>
                        <div className="text-[10px] font-mono text-slate-500">{offer.billingLabel}</div>
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-300 leading-relaxed">{offer.pitchSummary}</p>
                    <div className="text-[10px] font-mono text-slate-400">Buyer: {offer.targetBuyer}</div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-white/10">
                    <button
                      onClick={() => prefillInvoice(offer)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-mono font-bold cursor-pointer"
                    >
                      <Receipt className="w-3.5 h-3.5" />
                      Create Invoice
                    </button>
                    <button
                      onClick={() => handleCopy(offer.id, pitchText, `Copied pitch for ${offer.sku}`)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-white/10 text-[11px] font-mono cursor-pointer"
                    >
                      {copiedId === offer.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      Copy Pitch
                    </button>
                    {offer.checkoutUrl && (
                      <a
                        href={offer.checkoutUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 text-[11px] font-mono"
                      >
                        Rail <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {onNavigateToTab && offer.sourceTab !== 'monetize-projects' && (
                      <button
                        onClick={() => onNavigateToTab(offer.sourceTab)}
                        className="text-[11px] font-mono text-slate-400 hover:text-white underline ml-auto cursor-pointer"
                      >
                        Open Module →
                      </button>
                    )}
                    {offer.isCustom && (
                      <button
                        onClick={() => handleDeleteOffer(offer.id)}
                        title="Delete custom offer"
                        className="p-1.5 text-slate-500 hover:text-rose-400 cursor-pointer ml-auto"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* INVOICES & CHECKOUT */}
      {activeView === 'invoices' && (
        <div className="space-y-5">
          <form onSubmit={handleCreateInvoice} className="rounded-xl bg-slate-900/90 border border-white/10 p-5 space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Receipt className="w-4 h-4 text-emerald-400" />
              Issue Client Invoice / Payment Link
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <label className="space-y-1 md:col-span-2">
                <span className="text-[11px] font-mono text-slate-400">Select Offer</span>
                <select
                  value={invOfferId}
                  onChange={(e) => {
                    const selected = state.offers.find((o) => o.id === e.target.value);
                    setInvOfferId(e.target.value);
                    if (selected) {
                      setInvCurrency(selected.currency);
                      setInvRail(selected.recommendedRail);
                      if (selected.listPrice > 0) setInvAmount(String(selected.listPrice));
                    }
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/15 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                >
                  {state.offers.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.sku} — {o.title}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-mono text-slate-400">Payment Rail</span>
                <select
                  value={invRail}
                  onChange={(e) => setInvRail(e.target.value as MonetizationRailId)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/15 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                >
                  <option value="hitpay">HitPay Shop (PHP)</option>
                  <option value="maya_checkout">Maya Checkout API (Live Key Required)</option>
                  <option value="wise">Wise Treasury (USD / Intl)</option>
                  <option value="walletkit_pay">WalletKit.Pay (USDC)</option>
                  <option value="marketplace">Web Hub / Storefront</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-mono text-slate-400">Client Name</span>
                <input
                  required
                  value={invClientName}
                  onChange={(e) => setInvClientName(e.target.value)}
                  placeholder="Client / Company Name"
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/15 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-mono text-slate-400">Client Email (optional)</span>
                <input
                  type="email"
                  value={invClientEmail}
                  onChange={(e) => setInvClientEmail(e.target.value)}
                  placeholder="billing@client.com"
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/15 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                />
              </label>
              <div className="grid grid-cols-3 gap-2">
                <label className="space-y-1 col-span-2">
                  <span className="text-[11px] font-mono text-slate-400">Amount</span>
                  <input
                    required
                    type="number"
                    min={0.01}
                    step="0.01"
                    value={invAmount}
                    onChange={(e) => setInvAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/15 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-mono text-slate-400">Curr</span>
                  <select
                    value={invCurrency}
                    onChange={(e) => setInvCurrency(e.target.value as MonetizationCurrency)}
                    className="w-full px-2 py-2 rounded-lg bg-slate-950 border border-white/15 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                  >
                    <option value="PHP">PHP</option>
                    <option value="USD">USD</option>
                  </select>
                </label>
              </div>
            </div>
            <label className="block space-y-1">
              <span className="text-[11px] font-mono text-slate-400">Notes / Payment Terms</span>
              <input
                value={invNotes}
                onChange={(e) => setInvNotes(e.target.value)}
                placeholder="e.g., 50% kickoff / Net 7 terms"
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/15 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
              />
            </label>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={creatingInv}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-bold disabled:opacity-50 cursor-pointer"
              >
                {creatingInv ? 'Creating...' : 'Create Invoice & Attach Rail'}
              </button>
            </div>
          </form>

          {/* Invoice list */}
          <div className="space-y-3">
            {state.invoices.length === 0 ? (
              <div className="p-8 rounded-xl bg-slate-900/60 border border-dashed border-white/10 text-center text-xs font-mono text-slate-400">
                No invoices created yet. Verified collected revenue is PHP 0.00 / USD 0.00.
              </div>
            ) : (
              state.invoices.map((inv) => (
                <div
                  key={inv.id}
                  className="p-4 rounded-xl bg-slate-900/90 border border-white/10 space-y-3"
                >
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-mono font-bold text-white">{inv.id}</span>
                        <span
                          className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold ${
                            inv.status === 'PAID_VERIFIED'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : inv.status === 'CANCELLED'
                              ? 'bg-slate-800 text-slate-400'
                              : 'bg-amber-500/20 text-amber-300'
                          }`}
                        >
                          {inv.status}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400 uppercase">{inv.rail}</span>
                      </div>
                      <div className="text-xs font-semibold text-white">
                        {inv.clientName} — {inv.offerTitle}
                      </div>
                      {inv.externalPaymentRef && (
                        <div className="text-[11px] font-mono text-emerald-300">
                          Verified Ref: {inv.externalPaymentRef}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-mono font-bold text-white mr-2">
                        {fmtMoney(inv.amount, inv.currency)}
                      </span>
                      <button
                        onClick={() => handleExportInvoicePdf(inv)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cyan-700 hover:bg-cyan-600 text-white text-[11px] font-mono cursor-pointer"
                      >
                        <Download className="w-3 h-3" /> PDF
                      </button>
                      {inv.checkoutUrl && (
                        <a
                          href={inv.checkoutUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 text-[11px] font-mono"
                        >
                          Pay Link <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>

                  {(inv.status === 'DRAFT' || inv.status === 'AWAITING_PAYMENT') && (
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-2 border-t border-white/10">
                      <input
                        value={payRefs[inv.id] || ''}
                        onChange={(e) => setPayRefs((prev) => ({ ...prev, [inv.id]: e.target.value }))}
                        placeholder="Paste real HitPay / Maya / Wise / bank confirmation ref ID"
                        className="flex-1 px-3 py-1.5 rounded-lg bg-slate-950 border border-white/15 text-[11px] font-mono text-white focus:outline-none focus:border-emerald-500"
                      />
                      <button
                        onClick={() => handleMarkPaid(inv.id)}
                        className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-mono font-bold cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Verify Paid
                      </button>
                      <button
                        onClick={() => handleCancelInvoice(inv.id)}
                        className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-rose-900/50 text-slate-300 hover:text-rose-200 text-[11px] font-mono cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Cancel
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* PAYMENT RAILS */}
      {activeView === 'rails' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {state.rails.map((rail) => (
              <div key={rail.id} className="rounded-xl bg-slate-900/90 border border-white/10 p-5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-white">{rail.name}</h3>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                      rail.configured
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'bg-rose-500/15 text-rose-300'
                    }`}
                  >
                    {rail.mode}
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{rail.note}</p>
                {rail.requiresSecretEnv.length > 0 && !rail.configured && (
                  <div className="text-[11px] font-mono text-amber-300">
                    Missing AI Studio Secrets: {rail.requiresSecretEnv.join(', ')}
                  </div>
                )}
                <div className="flex items-center gap-2 pt-1">
                  {rail.targetUrl && (
                    <a
                      href={rail.targetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-mono text-cyan-300 hover:text-cyan-200"
                    >
                      Open Endpoint <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {rail.internalTab && onNavigateToTab && (
                    <button
                      onClick={() => onNavigateToTab(rail.internalTab!)}
                      className="text-[11px] font-mono text-emerald-300 hover:text-emerald-200 underline cursor-pointer"
                    >
                      Open Module →
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="p-4 rounded-xl bg-slate-900/70 border border-white/10 text-[11px] font-mono text-slate-400">
            Seller DTI Scope Advisory: {state.sellerProfile.dtiScopeNote}
          </div>
        </div>
      )}

      {/* AUDIT TRAIL */}
      {activeView === 'audit' && (
        <div className="rounded-xl bg-slate-900/90 border border-white/10 p-5 space-y-3">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <History className="w-4 h-4 text-emerald-400" />
            Monetization &amp; Settlement Audit Trail
          </h3>
          <div className="space-y-2.5">
            {state.auditTrail.map((entry) => (
              <div key={entry.id} className="p-3 rounded-lg bg-slate-950/70 border border-white/10 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono font-bold text-emerald-300">{entry.action}</span>
                  <span className="text-[10px] font-mono text-slate-500">
                    {new Date(entry.timestamp).toLocaleString()}
                  </span>
                </div>
                <p className="text-[11px] text-slate-300">{entry.detail}</p>
                <div className="text-[10px] font-mono text-slate-500">Actor: {entry.actor}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
