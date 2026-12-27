export type MonetizationRailId = 'hitpay' | 'maya_checkout' | 'wise' | 'walletkit_pay' | 'marketplace';

export type MonetizationPricingModel =
  | 'ONE_TIME'
  | 'MONTHLY_SUBSCRIPTION'
  | 'ANNUAL_LICENSE'
  | 'PER_TRANSACTION'
  | 'USAGE_BASED'
  | 'ROYALTY_HYBRID';

export type MonetizationOfferStatus = 'READY_TO_SELL' | 'NEEDS_CHECKOUT_KEY' | 'STOREFRONT_LISTING' | 'DRAFT';

export type MonetizationCurrency = 'PHP' | 'USD';

export type MonetizationInvoiceStatus = 'DRAFT' | 'AWAITING_PAYMENT' | 'PAID_VERIFIED' | 'CANCELLED';

export interface MonetizationRailStatus {
  id: MonetizationRailId;
  name: string;
  targetUrl: string | null;
  configured: boolean;
  requiresSecretEnv: string[];
  mode: 'LIVE_STOREFRONT' | 'API_READY' | 'MISSING_SECRET' | 'MANUAL_TRANSFER' | 'INTERNAL_TAB';
  note: string;
  internalTab?: string;
}

export interface MonetizationOffer {
  id: string;
  sku: string;
  title: string;
  sourceModule: string;
  sourceTab: string;
  pricingModel: MonetizationPricingModel;
  listPrice: number;
  currency: MonetizationCurrency;
  billingLabel: string;
  status: MonetizationOfferStatus;
  recommendedRail: MonetizationRailId;
  checkoutUrl: string | null;
  targetBuyer: string;
  pitchSummary: string;
  isCustom: boolean;
}

export interface MonetizationInvoice {
  id: string;
  offerId: string;
  offerTitle: string;
  clientName: string;
  clientEmail: string;
  amount: number;
  currency: MonetizationCurrency;
  rail: MonetizationRailId;
  checkoutUrl: string | null;
  status: MonetizationInvoiceStatus;
  externalPaymentRef: string;
  notes: string;
  createdAt: string;
  paidAt: string | null;
}

export interface MonetizationAuditEntry {
  id: string;
  action: string;
  detail: string;
  actor: string;
  timestamp: string;
}

export interface MonetizationStateResponse {
  sellerProfile: {
    businessName: string;
    ownerName: string;
    email: string;
    dtiBnn: string;
    dtiReferenceCode: string;
    dtiValidityPeriod: string;
    registeredAddress: string;
    dtiScopeNote: string;
  };
  rails: MonetizationRailStatus[];
  offers: MonetizationOffer[];
  invoices: MonetizationInvoice[];
  summary: {
    totalOffers: number;
    readyToSellOffers: number;
    openInvoicesCount: number;
    verifiedPaidInvoicesCount: number;
    verifiedCollectedPhp: number;
    verifiedCollectedUsd: number;
    nonDilutiveGrantPipelinePhp: number;
    configuredRailsCount: number;
  };
  honestyNotice: string;
  auditTrail: MonetizationAuditEntry[];
}
