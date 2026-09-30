export interface BillingReceipt {
  id: string;
  fileName: string;
  invoiceNumber: string;
  amount: number;
  currency: string;
  paidAt: string;
  ingestedAt: string;
  status: 'VERIFIED_PAID' | 'PENDING_AUDIT' | 'FLAGGED';
  payer: string;
  payerEmail: string;
  merchant: string;
  gateway: string;
  dssHandshakeNode: string;
  dssHash: string;
  complianceStatus: 'COMPLIANT' | 'EXEMPT' | 'PENDING';
  category: string;
  description: string;
  imageData?: string;
  complianceRequirements: {
    taxWithholding: boolean;
    secRegistration: boolean;
    dssHandshakeVerified: boolean;
    sovereignLedgerBonded: boolean;
    zeroHumanIntervention: boolean;
  };
}

export interface DSSHandshakeVerification {
  verified: boolean;
  protocol: string;
  node: string;
  hash: string;
  complianceScore: string;
  rating: string;
  securityResilience: string;
  settlementSpeed: string;
  energyEfficiency: string;
  timestamp: string;
  certifyingAuthority: string;
  corporatePayer: string;
  payerEmail: string;
}

export interface ComplianceRequirementItem {
  id: string;
  title: string;
  agencyOrStandard: string;
  description: string;
  status: 'COMPLIANT' | 'ACTIVE' | 'AUDITED';
  verifiedAt: string;
  referenceDoc?: string;
}
