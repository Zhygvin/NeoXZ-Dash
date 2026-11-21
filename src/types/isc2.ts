export interface Isc2BadgeRecord {
  badgeName: string;
  issuer: string;
  recipient: string;
  badgeId: string;
  credlyGoUrl: string;
  verificationUrl: string;
  badgeImageUrl: string;
  status: 'VERIFIED_ACTIVE' | 'SYNCHRONIZED';
  codeOfEthicsAffirmed: boolean;
  issuedAt: string;
  description: string;
  domains: string[];
  governanceCompliance: {
    ethicsCodeVersion: string;
    continuingEducationSync: string;
    securityClearanceLevel: string;
    autonomousAuditAuthorized: boolean;
  };
}
