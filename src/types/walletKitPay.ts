export type PaymentStatus =
  | 'REQUIRES_ACTION'
  | 'PROCESSING'
  | 'SUCCEEDED'
  | 'FAILED'
  | 'EXPIRED';

export type FundPoolSourceId =
  | 'neoxz-corp-treasury'
  | 'founder-reserve-nebru'
  | 'neoxz-founder-coalloc'
  | 'neoxz-rnd-compute';

export type TokenizedFundStatus = 'INGESTED_WALLETCONNECT' | 'MINTED_PENDING_INGEST';

export interface TokenizedFundAsset {
  tokenId: string;
  symbol: string;
  name: string;
  sourceVaultId: FundPoolSourceId;
  sourceVaultLabel: string;
  standard: string;
  chainId: string;
  chainName: string;
  contractAddress: string;
  caip19AssetId: string;
  decimals: number;
  mintedSupplyTokens: number;
  ingestedWalletConnectBalance: number;
  walletConnectProjectId: string;
  neoxzBackingPct: number;
  founderBackingPct: number;
  status: TokenizedFundStatus;
  txHash: string;
  sovereignChecksum: string;
  enforcedBy: string;
  mintedAt: string;
  ingestedAt: string;
}

export interface MintTokenizedFundParams {
  vaultId: FundPoolSourceId;
  amountUsd: number;
  symbol?: string;
  name?: string;
  chainId?: string;
  autoIngest?: boolean;
}

export interface TreasuryFundVault {
  vaultId: FundPoolSourceId;
  label: string;
  ownerEntity: string;
  linkedRail: string;
  walletAddress: string;
  caip10Accounts: string[];
  availableUsdc: number;
  settledUsdc: number;
  defaultNeoxzSplitPct: number;
  defaultFounderSplitPct: number;
  lastUpdatedAt: string;
}

export interface FounderFundAllocationRecord {
  allocId: string;
  paymentId: string;
  vaultId: FundPoolSourceId;
  vaultLabel: string;
  paymentLink: string;
  merchantName: string;
  chainId: string;
  totalUsdc: number;
  neoxzShareUsdc: number;
  founderShareUsdc: number;
  txHash: string;
  sovereignChecksum: string;
  enforcedBy: string;
  settledAt: string;
}

export interface WalletPayCollaborationRecord {
  id: string;
  paymentId: string;
  vaultId: FundPoolSourceId;
  targetChainId: string;
  prompt: string;
  summary: string;
  recommendedVaultId: FundPoolSourceId;
  recommendedChainId: string;
  neoxzSharePct: number;
  founderSharePct: number;
  complianceChecklist: string[];
  signingStrategy: string;
  model: string;
  sovereignChecksum: string;
  createdAt: string;
}

export interface PaymentAmountDisplay {
  decimals: number;
  assetSymbol: string;
  assetName?: string;
}

export interface PaymentAmount {
  unit: string;
  value: string;
  decimals: number;
  formatted: string;
  symbol: string;
  display?: PaymentAmountDisplay;
}

export interface MerchantInfo {
  name: string;
  domain: string;
  merchantId: string;
  reference: string;
}

export interface PaymentInfo {
  status: PaymentStatus;
  amount: PaymentAmount;
  expiresAt: number;
  merchant: MerchantInfo;
}

export interface CollectDataAction {
  url: string;
  schema: string | null;
}

export interface PaymentResultInfo {
  txId: string;
  optionAmount: PaymentAmount;
}

export interface WalletRpcAction {
  chainId: string;
  method: 'eth_signTypedData_v4' | 'personal_sign' | 'eth_sendTransaction' | string;
  params: string;
}

export interface RequiredAction {
  walletRpc: WalletRpcAction;
}

export interface PaymentOption {
  id: string;
  amount: PaymentAmount;
  account: string;
  estimatedTxs: number | null;
  collectData: CollectDataAction | null;
  chainId: string;
  chainName: string;
  etaSeconds: number;
  estimatedFeeUsd: string;
  actions: RequiredAction[];
  tokenId?: string;
  caip19AssetId?: string;
}

export interface PaymentOptionsResponse {
  paymentId: string;
  info: PaymentInfo;
  options: PaymentOption[];
  collectData?: CollectDataAction | null;
  resultInfo?: PaymentResultInfo | null;
}

export interface RequiredPaymentActionsParams {
  paymentId: string;
  optionId: string;
}

export interface CollectDataFieldResult {
  id: string;
  value: string;
}

export interface ConfirmPaymentParams {
  paymentId: string;
  optionId: string;
  /** @deprecated Use `data` instead */
  signatures?: string[];
  collectedData?: CollectDataFieldResult[] | null;
  data?: string[] | null;
  vaultId?: FundPoolSourceId;
  neoxzSplitPct?: number;
  tokenId?: string;
}

export interface ConfirmPaymentResponse {
  status: PaymentStatus;
  isFinal: boolean;
  pollInMs?: number;
  paymentId: string;
  optionId: string;
  txHash: string;
  sovereignChecksum: string;
  settledAt: string;
  resultInfo: PaymentResultInfo;
  allocation?: FounderFundAllocationRecord;
  tokenizedAssetUsed?: TokenizedFundAsset;
}

export interface WalletPayTransactionRecord {
  paymentId: string;
  optionId: string;
  paymentLink: string;
  merchantName: string;
  account: string;
  chainId: string;
  amountFormatted: string;
  status: PaymentStatus;
  txHash: string;
  sovereignChecksum: string;
  enforcedBy: string;
  confirmedAt: string;
}

export interface SamplePaymentLinkPreset {
  id: string;
  label: string;
  kind: 'payment_link' | 'pairing_uri';
  uri: string;
  description: string;
}

export type UriEntryPoint = 'handleUri' | 'onQrCodeScanned' | 'onUriPasted' | 'onNewIntent';

export interface UriDispatchInspectionResult {
  uri: string;
  entryPoint: UriEntryPoint;
  isPaymentLink: boolean;
  resolvedHandler:
    | 'navigateToPaymentFlow'
    | 'handleWalletConnectUri'
    | 'handleGenericUri'
    | 'handleDeepLink'
    | 'handleOtherUri';
  routeSummary: string;
}

export interface WalletPayStateResponse {
  sdkVersion: string;
  kotlinArtifact: string;
  packageNamespace: string;
  enforcedPrincipal: string;
  walletConnectProjectId: string;
  defaultAccounts: string[];
  sampleLinks: SamplePaymentLinkPreset[];
  transactions: WalletPayTransactionRecord[];
  vaults: TreasuryFundVault[];
  tokenizedAssets: TokenizedFundAsset[];
  allocations: FounderFundAllocationRecord[];
  collaborations: WalletPayCollaborationRecord[];
  kotlinSource: string;
}
