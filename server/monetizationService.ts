import type {
  MonetizationAuditEntry,
  MonetizationCurrency,
  MonetizationInvoice,
  MonetizationOffer,
  MonetizationPricingModel,
  MonetizationRailId,
  MonetizationRailStatus,
  MonetizationStateResponse,
} from '../src/types/monetization';
import { AERO_LICENSE_TIERS } from './aerodynamicsService';

const PRINCIPAL_EMAIL = 'neilbalog07@gmail.com';
const HITPAY_SHOP_URL = 'https://hitpay.shop/neoxz-engineering-inc';
const WISE_GROUP_URL = 'https://wise.com/groups/73418856';
const DICT_TRACK_B_CEILING_PHP = 1_000_000;

const initialOffers: MonetizationOffer[] = [
  {
    id: 'OFF-MANIFESTO-001',
    sku: 'NXZ-BOOK-001',
    title: 'NE.B.RU. and AI Meet — Manifesto (Digital Edition)',
    sourceModule: 'Founder Manifesto',
    sourceTab: 'founder-creator',
    pricingModel: 'ONE_TIME',
    listPrice: 0.99,
    currency: 'USD',
    billingLabel: 'per copy (introductory validation)',
    status: 'STOREFRONT_LISTING',
    recommendedRail: 'marketplace',
    checkoutUrl: 'https://neoxz-engineering-inc.pages.dev/',
    targetBuyer: 'Individual readers, researchers & educators',
    pitchSummary:
      'Human-centered manifesto for intelligence, abundance, compassion, and shared advancement. Configured at $0.99 on commercial hubs with decentralized node access.',
    isCustom: false,
  },
  {
    id: 'OFF-PLATFORM-MVP',
    sku: 'NXZ-SAAS-PILOT',
    title: 'NEOXZ Cloud Command Center — Pilot Deployment',
    sourceModule: 'Core AI Studio / Cloud Run Platform',
    sourceTab: 'dashboard',
    pricingModel: 'MONTHLY_SUBSCRIPTION',
    listPrice: 0,
    currency: 'PHP',
    billingLabel: 'custom quote (set your pilot price)',
    status: 'DRAFT',
    recommendedRail: 'hitpay',
    checkoutUrl: HITPAY_SHOP_URL,
    targetBuyer: 'Philippine SMEs, engineering teams & institutions',
    pitchSummary:
      'Managed single-tenant or team deployment of the NEOXZ unified platform with role-scoped auth, real-time notifications, and operational readiness tooling.',
    isCustom: false,
  },
  {
    id: 'OFF-PRJ-001',
    sku: 'NXZ-DSS-API',
    title: 'DSS Discrete Sovereign Settlement API Engine (PRJ-001)',
    sourceModule: 'Workato Catalog',
    sourceTab: 'workato',
    pricingModel: 'PER_TRANSACTION',
    listPrice: 2800,
    currency: 'USD',
    billingLabel: 'list rate / mo (unverified catalog price)',
    status: 'READY_TO_SELL',
    recommendedRail: 'hitpay',
    checkoutUrl: HITPAY_SHOP_URL,
    targetBuyer: 'Fintech operators & enterprise settlement teams',
    pitchSummary:
      'API integration blueprint for continuous handshake validation and settlement workflows routed via HitPay, Maya, or Wise.',
    isCustom: false,
  },
  {
    id: 'OFF-PRJ-002',
    sku: 'NXZ-DSPM-MSP',
    title: 'Netwrix 1Secure Compliance & Quarantine Pipeline (PRJ-002)',
    sourceModule: 'Workato Catalog',
    sourceTab: 'workato',
    pricingModel: 'MONTHLY_SUBSCRIPTION',
    listPrice: 2400,
    currency: 'USD',
    billingLabel: 'list rate / mo (unverified catalog price)',
    status: 'READY_TO_SELL',
    recommendedRail: 'wise',
    checkoutUrl: WISE_GROUP_URL,
    targetBuyer: 'Managed service providers (MSPs) & IT compliance teams',
    pitchSummary:
      'Automated DLP labeling and audit workflow package designed for managed security enclaves.',
    isCustom: false,
  },
  {
    id: 'OFF-PRJ-003',
    sku: 'NXZ-FF-CAD',
    title: 'FenceFlow Autonomous Boundary CAD & Takeoff (PRJ-003)',
    sourceModule: 'Workato Catalog',
    sourceTab: 'fenceflow',
    pricingModel: 'USAGE_BASED',
    listPrice: 1950,
    currency: 'USD',
    billingLabel: 'list rate / mo (unverified catalog price)',
    status: 'READY_TO_SELL',
    recommendedRail: 'hitpay',
    checkoutUrl: HITPAY_SHOP_URL,
    targetBuyer: 'Security contractors & perimeter engineering firms',
    pitchSummary:
      'Automated takeoff estimation and boundary specification workflow billed per engagement or usage tier.',
    isCustom: false,
  },
  {
    id: 'OFF-PRJ-005',
    sku: 'NXZ-SIGNA-01',
    title: 'SignaSovereign Protocol Integration License (PRJ-005)',
    sourceModule: 'Workato Catalog',
    sourceTab: 'workato',
    pricingModel: 'PER_TRANSACTION',
    listPrice: 2200,
    currency: 'USD',
    billingLabel: 'list rate / mo (unverified catalog price)',
    status: 'READY_TO_SELL',
    recommendedRail: 'walletkit_pay',
    checkoutUrl: null,
    targetBuyer: 'Web3 security & document provenance teams',
    pitchSummary:
      'Cryptographic signature verification and permanent-record integrity workflow licensing.',
    isCustom: false,
  },
  ...AERO_LICENSE_TIERS.map((tier) => ({
    id: `OFF-AERO-${tier.sku}`,
    sku: tier.sku,
    title: tier.name,
    sourceModule: 'NEOXZ Aerodynamics Design',
    sourceTab: 'aerodynamics',
    pricingModel: (tier.billingCycle === 'annual_enterprise' ? 'ANNUAL_LICENSE' : 'ONE_TIME') as MonetizationPricingModel,
    listPrice: tier.unitPriceUsd,
    currency: 'USD' as MonetizationCurrency,
    billingLabel:
      tier.billingCycle === 'annual_enterprise'
        ? `annual + ${tier.annualRoyaltyPct}% royalty (list price)`
        : `one-time OEM + ${tier.annualRoyaltyPct}% royalty (list price)`,
    status: 'READY_TO_SELL' as const,
    recommendedRail: 'wise' as const,
    checkoutUrl: WISE_GROUP_URL,
    targetBuyer: tier.targetSegment,
    pitchSummary: tier.includedDeliverables.join(' · '),
    isCustom: false,
  })),
];

const offersState: MonetizationOffer[] = [...initialOffers];
// Starts strictly empty — no fabricated settled invoices or revenue!
const invoicesState: MonetizationInvoice[] = [];

const auditTrail: MonetizationAuditEntry[] = [
  {
    id: 'AUD-MON-INIT',
    action: 'MONETIZATION_HUB_INITIALIZED',
    detail:
      'Loaded catalog list pricing from existing NEOXZ modules (Manifesto, Workato Catalog, Aerodynamics OEM SKUs). Verified collected revenue starts at PHP 0.00 / USD 0.00 until real settled invoices are logged.',
    actor: PRINCIPAL_EMAIL,
    timestamp: new Date().toISOString(),
  },
];

function addAudit(action: string, detail: string): void {
  auditTrail.unshift({
    id: `AUD-MON-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 100)}`,
    action,
    detail,
    actor: PRINCIPAL_EMAIL,
    timestamp: new Date().toISOString(),
  });
  if (auditTrail.length > 50) auditTrail.pop();
}

function getRailsStatus(): MonetizationRailStatus[] {
  const hasMayaKey = Boolean((process.env.MAYA_PUBLIC_KEY || process.env.MAYA_SECRET_KEY || '').trim());
  return [
    {
      id: 'hitpay',
      name: 'HitPay QR & Card Storefront',
      targetUrl: HITPAY_SHOP_URL,
      configured: true,
      requiresSecretEnv: [],
      mode: 'LIVE_STOREFRONT',
      note: 'Share storefront link directly with PHP clients to collect QR Ph, GCash, Maya, or card payments.',
    },
    {
      id: 'maya_checkout',
      name: 'Maya Checkout API',
      targetUrl: 'https://pg.maya.ph/checkout/v1/checkouts',
      configured: hasMayaKey,
      requiresSecretEnv: ['MAYA_PUBLIC_KEY', 'MAYA_SECRET_KEY'],
      mode: hasMayaKey ? 'API_READY' : 'MISSING_SECRET',
      note: hasMayaKey
        ? 'Maya API key detected in server environment — real checkout links can be generated.'
        : 'Add MAYA_PUBLIC_KEY / MAYA_SECRET_KEY in AI Studio Secrets Panel to generate live Maya checkout URLs.',
    },
    {
      id: 'wise',
      name: 'Wise Treasury (USD / International)',
      targetUrl: WISE_GROUP_URL,
      configured: true,
      requiresSecretEnv: [],
      mode: 'MANUAL_TRANSFER',
      note: 'Use for international USD/EUR enterprise licenses & annual contracts; confirm settlement manually before marking PAID.',
    },
    {
      id: 'walletkit_pay',
      name: 'Reown WalletKit.Pay',
      targetUrl: null,
      configured: true,
      requiresSecretEnv: [],
      mode: 'INTERNAL_TAB',
      internalTab: 'walletkit-pay',
      note: 'Open WalletKit.Pay tab for on-chain USDC payment link inspection and URI flows.',
    },
    {
      id: 'marketplace',
      name: 'Digital Storefronts / Web Hub',
      targetUrl: 'https://neoxz-engineering-inc.pages.dev/',
      configured: true,
      requiresSecretEnv: [],
      mode: 'LIVE_STOREFRONT',
      note: 'External distribution endpoint for the $0.99 manifesto (Google Play / Kindle / Cloudflare Pages hub).',
    },
  ];
}

export function getMonetizationState(): MonetizationStateResponse {
  const rails = getRailsStatus();
  const paidInvoices = invoicesState.filter((i) => i.status === 'PAID_VERIFIED');
  const verifiedCollectedPhp =
    Math.round(
      paidInvoices.filter((i) => i.currency === 'PHP').reduce((s, i) => s + i.amount, 0) * 100
    ) / 100;
  const verifiedCollectedUsd =
    Math.round(
      paidInvoices.filter((i) => i.currency === 'USD').reduce((s, i) => s + i.amount, 0) * 100
    ) / 100;

  return {
    sellerProfile: {
      businessName: 'NEOXZ Research and Experimental Development in Engineering and Technology',
      ownerName: 'Neil Rubio Balog',
      email: PRINCIPAL_EMAIL,
      dtiBnn: '7641964',
      dtiReferenceCode: 'CLHE480219304194',
      dtiValidityPeriod: 'December 19, 2025 - December 19, 2030',
      registeredAddress:
        '71 San Juan Street, Poblacion No. 6, City of Dumaguete, Negros Oriental 6200, Philippines',
      dtiScopeNote:
        'DTI scope is currently BARANGAY (Dumaguete City). Confirm scope/mayor permit requirements before scaling nationwide commercial invoicing.',
    },
    rails,
    offers: offersState.map((o) => ({ ...o })),
    invoices: invoicesState.map((i) => ({ ...i })),
    summary: {
      totalOffers: offersState.length,
      readyToSellOffers: offersState.filter((o) => o.status === 'READY_TO_SELL' || o.status === 'STOREFRONT_LISTING').length,
      openInvoicesCount: invoicesState.filter((i) => i.status === 'DRAFT' || i.status === 'AWAITING_PAYMENT').length,
      verifiedPaidInvoicesCount: paidInvoices.length,
      verifiedCollectedPhp,
      verifiedCollectedUsd,
      nonDilutiveGrantPipelinePhp: DICT_TRACK_B_CEILING_PHP,
      configuredRailsCount: rails.filter((r) => r.configured).length,
    },
    honestyNotice:
      'Catalog list prices and the DICT SGF Track B ceiling (PHP 1,000,000) are NOT collected revenue. Verified Collected Revenue only updates when you record an actual external payment reference ID from HitPay, Maya, Wise, or your bank.',
    auditTrail: auditTrail.map((a) => ({ ...a })),
  };
}

export function createCustomOffer(payload: any): MonetizationStateResponse {
  const title = String(payload?.title || '').trim().slice(0, 120);
  const sku = String(payload?.sku || `NXZ-CUS-${Date.now().toString().slice(-4)}`).trim().slice(0, 40);
  const listPrice = Number(payload?.listPrice);
  const currency: MonetizationCurrency = payload?.currency === 'USD' ? 'USD' : 'PHP';
  const validModels: MonetizationPricingModel[] = [
    'ONE_TIME',
    'MONTHLY_SUBSCRIPTION',
    'ANNUAL_LICENSE',
    'PER_TRANSACTION',
    'USAGE_BASED',
    'ROYALTY_HYBRID',
  ];
  const pricingModel: MonetizationPricingModel = validModels.includes(payload?.pricingModel)
    ? payload.pricingModel
    : 'ONE_TIME';
  const validRails: MonetizationRailId[] = ['hitpay', 'maya_checkout', 'wise', 'walletkit_pay', 'marketplace'];
  const recommendedRail: MonetizationRailId = validRails.includes(payload?.recommendedRail)
    ? payload.recommendedRail
    : currency === 'PHP'
      ? 'hitpay'
      : 'wise';
  const targetBuyer = String(payload?.targetBuyer || 'General Clients').trim().slice(0, 160);
  const pitchSummary = String(payload?.pitchSummary || '').trim().slice(0, 400);

  if (!title) throw new Error('Offer title is required.');
  if (!Number.isFinite(listPrice) || listPrice < 0 || listPrice > 100_000_000) {
    throw new Error('List price must be a non-negative finite number.');
  }

  const checkoutUrl =
    recommendedRail === 'hitpay'
      ? HITPAY_SHOP_URL
      : recommendedRail === 'wise'
        ? WISE_GROUP_URL
        : recommendedRail === 'marketplace'
          ? 'https://neoxz-engineering-inc.pages.dev/'
          : null;

  const offer: MonetizationOffer = {
    id: `OFF-CUS-${Date.now().toString().slice(-6)}`,
    sku,
    title,
    sourceModule: 'Founder Custom Offer',
    sourceTab: 'monetize-projects',
    pricingModel,
    listPrice: Math.round(listPrice * 100) / 100,
    currency,
    billingLabel: `${pricingModel.replace(/_/g, ' ').toLowerCase()} (custom offer)`,
    status: listPrice > 0 ? 'READY_TO_SELL' : 'DRAFT',
    recommendedRail,
    checkoutUrl,
    targetBuyer,
    pitchSummary: pitchSummary || `Custom commercial offer from ${title}.`,
    isCustom: true,
  };

  offersState.unshift(offer);
  addAudit('OFFER_CREATED', `Created custom offer "${offer.title}" (${offer.currency} ${offer.listPrice.toLocaleString()}).`);
  return getMonetizationState();
}

export function deleteCustomOffer(offerId: string): MonetizationStateResponse {
  const idx = offersState.findIndex((o) => o.id === offerId);
  if (idx === -1) throw new Error(`Offer not found: ${offerId}`);
  if (!offersState[idx].isCustom) {
    throw new Error('Built-in module offers cannot be deleted (create a custom offer instead).');
  }
  const [removed] = offersState.splice(idx, 1);
  addAudit('OFFER_DELETED', `Deleted custom offer "${removed.title}".`);
  return getMonetizationState();
}

export async function createMonetizationInvoice(payload: any): Promise<{
  invoice: MonetizationInvoice;
  state: MonetizationStateResponse;
  warning?: string;
}> {
  const offerId = String(payload?.offerId || '').trim();
  const offer = offersState.find((o) => o.id === offerId);
  if (!offer) throw new Error('Select a valid offer to invoice.');

  const clientName = String(payload?.clientName || '').trim().slice(0, 120);
  const clientEmail = String(payload?.clientEmail || '').trim().slice(0, 160);
  const notes = String(payload?.notes || '').trim().slice(0, 400);
  const amount = Number(payload?.amount);
  const currency: MonetizationCurrency = payload?.currency === 'USD' ? 'USD' : 'PHP';
  const validRails: MonetizationRailId[] = ['hitpay', 'maya_checkout', 'wise', 'walletkit_pay', 'marketplace'];
  const rail: MonetizationRailId = validRails.includes(payload?.rail) ? payload.rail : offer.recommendedRail;

  if (!clientName) throw new Error('Client name is required.');
  if (!Number.isFinite(amount) || amount <= 0 || amount > 100_000_000) {
    throw new Error('Invoice amount must be a positive finite number.');
  }

  let checkoutUrl: string | null = null;
  let status: MonetizationInvoice['status'] = 'DRAFT';
  let warning: string | undefined;

  const invId = `INV-NXZ-${Date.now().toString().slice(-6)}`;

  if (rail === 'hitpay') {
    checkoutUrl = HITPAY_SHOP_URL;
    status = 'AWAITING_PAYMENT';
  } else if (rail === 'wise') {
    checkoutUrl = WISE_GROUP_URL;
    status = 'AWAITING_PAYMENT';
  } else if (rail === 'marketplace') {
    checkoutUrl = 'https://neoxz-engineering-inc.pages.dev/';
    status = 'AWAITING_PAYMENT';
  } else if (rail === 'maya_checkout') {
    const apiKey = (process.env.MAYA_PUBLIC_KEY || process.env.MAYA_SECRET_KEY || '').trim();
    if (!apiKey) {
      warning =
        'MAYA_PUBLIC_KEY / MAYA_SECRET_KEY are not configured in AI Studio Secrets. Invoice saved as DRAFT without a live Maya URL — add keys or share your HitPay link instead.';
    } else if (currency !== 'PHP') {
      warning = 'Maya Checkout API supports PHP only. Invoice saved as DRAFT — switch currency to PHP or use Wise for USD.';
    } else {
      const encodedKey = Buffer.from(`${apiKey}:`).toString('base64');
      const resp = await fetch('https://pg.maya.ph/checkout/v1/checkouts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Basic ${encodedKey}`,
        },
        signal: AbortSignal.timeout(10000),
        body: JSON.stringify({
          totalAmount: { value: amount, currency: 'PHP' },
          requestReferenceNumber: invId,
          items: [{ name: offer.title.slice(0, 80), totalAmount: { value: amount, currency: 'PHP' } }],
          redirectUrl: {
            success: 'https://paymaya.me/neoxz',
            failure: 'https://paymaya.me/neoxz',
            cancel: 'https://paymaya.me/neoxz',
          },
        }),
      });
      const data: any = await resp.json().catch(() => ({}));
      if (!resp.ok || !data?.redirectUrl) {
        warning = `Maya API returned HTTP ${resp.status}. Invoice saved as DRAFT without a live URL.`;
      } else {
        checkoutUrl = String(data.redirectUrl);
        status = 'AWAITING_PAYMENT';
      }
    }
  } else {
    status = 'DRAFT';
  }

  const invoice: MonetizationInvoice = {
    id: invId,
    offerId: offer.id,
    offerTitle: offer.title,
    clientName,
    clientEmail,
    amount: Math.round(amount * 100) / 100,
    currency,
    rail,
    checkoutUrl,
    status,
    externalPaymentRef: '',
    notes,
    createdAt: new Date().toISOString(),
    paidAt: null,
  };

  invoicesState.unshift(invoice);
  addAudit(
    'INVOICE_CREATED',
    `Created invoice ${invoice.id} for "${clientName}" (${currency} ${invoice.amount.toLocaleString()}) via ${rail} [${status}].`
  );
  return { invoice, state: getMonetizationState(), warning };
}

export function markInvoicePaid(invoiceId: string, externalPaymentRef: string): MonetizationStateResponse {
  const ref = String(externalPaymentRef || '').trim().slice(0, 120);
  if (!ref) {
    throw new Error('Provide the real external payment reference ID (from HitPay, Maya, Wise, or bank) before marking PAID.');
  }
  const invoice = invoicesState.find((i) => i.id === invoiceId);
  if (!invoice) throw new Error(`Invoice not found: ${invoiceId}`);
  invoice.status = 'PAID_VERIFIED';
  invoice.externalPaymentRef = ref;
  invoice.paidAt = new Date().toISOString();
  addAudit(
    'INVOICE_PAID_VERIFIED',
    `Verified settlement for ${invoice.id} (${invoice.currency} ${invoice.amount.toLocaleString()}, Ref: ${ref}).`
  );
  return getMonetizationState();
}

export function cancelInvoice(invoiceId: string): MonetizationStateResponse {
  const invoice = invoicesState.find((i) => i.id === invoiceId);
  if (!invoice) throw new Error(`Invoice not found: ${invoiceId}`);
  if (invoice.status === 'PAID_VERIFIED') {
    throw new Error('Verified paid invoices cannot be cancelled.');
  }
  invoice.status = 'CANCELLED';
  addAudit('INVOICE_CANCELLED', `Cancelled invoice ${invoice.id}.`);
  return getMonetizationState();
}
