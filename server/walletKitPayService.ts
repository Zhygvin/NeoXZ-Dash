import crypto from 'crypto';
import type {
  ConfirmPaymentParams,
  ConfirmPaymentResponse,
  FounderFundAllocationRecord,
  FundPoolSourceId,
  MintTokenizedFundParams,
  PaymentOption,
  PaymentOptionsResponse,
  RequiredAction,
  RequiredPaymentActionsParams,
  SamplePaymentLinkPreset,
  TokenizedFundAsset,
  TreasuryFundVault,
  UriDispatchInspectionResult,
  UriEntryPoint,
  WalletPayCollaborationRecord,
  WalletPayStateResponse,
  WalletPayTransactionRecord,
} from '../src/types/walletKitPay';

const SOVEREIGN_PRINCIPAL_EMAIL = 'neilbalog07@gmail.com';
const WALLETKIT_KOTLIN_VERSION = '1.4.2';
const WALLETCONNECT_PROJECT_ID = 'neoxz-dss-reown-v1';

export type PaymentErrorCode =
  | 'InvalidPaymentLink'
  | 'PaymentExpired'
  | 'PaymentNotFound'
  | 'InvalidRequest'
  | 'ComplianceFailed'
  | 'NetworkError'
  | 'InternalError';

export class WalletKitPaymentError extends Error {
  public readonly code: PaymentErrorCode;

  constructor(code: PaymentErrorCode, message: string) {
    super(message);
    this.code = code;
    this.name = `PaymentError.${code}`;
  }
}

export function validateDateInput(input: string): boolean {
  if (typeof input !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(input)) {
    return false;
  }
  const [y, m, d] = input.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function buildCaip10Accounts(address: string): string[] {
  return [
    `eip155:8453:${address}`,
    `eip155:137:${address}`,
    `eip155:42161:${address}`,
    `eip155:10:${address}`,
    `eip155:1:${address}`,
  ];
}

// Validated 40-hex CAIP-10 sovereign treasury accounts
export const VALIDATED_SOVEREIGN_ACCOUNTS: string[] = buildCaip10Accounts(
  '0x81663091965aB42C1F094E18d3790B1C7f420001'
);

const nowIsoInit = new Date().toISOString();

const TREASURY_VAULTS: TreasuryFundVault[] = [
  {
    vaultId: 'neoxz-founder-coalloc',
    label: 'NEOXZ × Founder Joint Co-Allocation Pool',
    ownerEntity: 'NEOXZ Engineering Inc. + Neil Rubio Balog (NE.B.RU.)',
    linkedRail: 'Joint WalletKit.Pay Co-Allocation (Base / Arbitrum / Polygon)',
    walletAddress: '0x81663091965aB42C1F094E18d3790B1C7f420001',
    caip10Accounts: buildCaip10Accounts('0x81663091965aB42C1F094E18d3790B1C7f420001'),
    availableUsdc: 60000,
    settledUsdc: 120,
    defaultNeoxzSplitPct: 50,
    defaultFounderSplitPct: 50,
    lastUpdatedAt: nowIsoInit,
  },
  {
    vaultId: 'neoxz-corp-treasury',
    label: 'NEOXZ Corporate Operating Treasury',
    ownerEntity: 'NEOXZ Engineering Inc.',
    linkedRail: 'Maya PBM (e88753cb...) & HitPay QR (neoxz-engineering-inc)',
    walletAddress: '0x9E0x2C0991965aB42C1F094E18d3790B1C7f42C029'.replace('x2', 'a2'),
    caip10Accounts: buildCaip10Accounts('0x9E0a2C0991965aB42C1F094E18d3790B1C7f42C029'),
    availableUsdc: 125000,
    settledUsdc: 0,
    defaultNeoxzSplitPct: 100,
    defaultFounderSplitPct: 0,
    lastUpdatedAt: nowIsoInit,
  },
  {
    vaultId: 'founder-reserve-nebru',
    label: 'Founder Sovereign Reserve (NE.B.RU.)',
    ownerEntity: 'Neil Rubio Balog — Founder & Sovereign Principal',
    linkedRail: 'Wise Corporate Treasury Group (73418856) Crypto Bridge',
    walletAddress: '0x81663091965aB42C1F094E18d3790B1C7f420001',
    caip10Accounts: buildCaip10Accounts('0x81663091965aB42C1F094E18d3790B1C7f420001'),
    availableUsdc: 85000,
    settledUsdc: 0,
    defaultNeoxzSplitPct: 0,
    defaultFounderSplitPct: 100,
    lastUpdatedAt: nowIsoInit,
  },
  {
    vaultId: 'neoxz-rnd-compute',
    label: 'NEOXZ AI & Compute Liquidity Vault',
    ownerEntity: 'NEOXZ R&D · Autonomous Cloud & Quantum Mesh',
    linkedRail: 'Cloud Run / Gemini 4 Hydrogen / MCP Toolbox Settlement Rail',
    walletAddress: '0x710C991965aB42C1F094E18d3790B1C7f42D108A',
    caip10Accounts: buildCaip10Accounts('0x710C991965aB42C1F094E18d3790B1C7f42D108A'),
    availableUsdc: 40000,
    settledUsdc: 0,
    defaultNeoxzSplitPct: 75,
    defaultFounderSplitPct: 25,
    lastUpdatedAt: nowIsoInit,
  },
];

export const SAMPLE_PAYMENT_LINKS: SamplePaymentLinkPreset[] = [
  {
    id: 'pay-neoxz-cloud',
    label: 'NEOXZ Cloud Settlement (250.00 USDC)',
    kind: 'payment_link',
    uri: 'https://pay.walletconnect.com/neoxz-cloud-0x81663091965?merchant=NEOXZ%20Engineering%20Inc.&amount=250.00&currency=USDC',
    description: 'Standard Reown WalletConnect Pay universal payment link for infrastructure settlement.',
  },
  {
    id: 'pay-founder-coalloc',
    label: 'NEOXZ × Founder Co-Allocation (500.00 USDC)',
    kind: 'payment_link',
    uri: 'https://pay.walletconnect.com/neoxz-founder-coalloc-500?merchant=NEOXZ%20x%20Founder%20Treasury&amount=500.00&currency=USDC',
    description: 'Joint NEOXZ Corporate + Founder Reserve stablecoin crypto settlement routed via WalletKit.Pay.',
  },
  {
    id: 'pay-hitpay-qr',
    label: 'HitPay Sovereign Merchant (185.50 USDC)',
    kind: 'payment_link',
    uri: 'https://pay.walletconnect.com/hitpay-ph-neoxz-9941?merchant=HitPay%20Sovereign%20PH&amount=185.50&currency=USDC',
    description: 'Cross-chain stablecoin checkout link bridged for Philippine merchant treasury settlement.',
  },
  {
    id: 'wc-pairing-only',
    label: 'Standard WalletConnect Pairing URI (Not a Pay Link)',
    kind: 'pairing_uri',
    uri: 'wc:7f6e50413d8c9a12b4f789a0c3d21e4f8812bc@2?relay-protocol=irn&symKey=9a1b2c3d4e5f60718293a4b5c6d7e8f90123456789abcdef',
    description: 'Classic WC v2 session pairing URI — WalletKit.Pay.isPaymentLink() must return false and route to CoreClient.Pairing.pair().',
  },
];

interface PaymentSessionInternal {
  paymentId: string;
  paymentLink: string;
  amountUsdNum: number;
  defaultVaultId: FundPoolSourceId;
  defaultNeoxzSplitPct: number;
  response: PaymentOptionsResponse;
  actionsByOptionId: Record<string, RequiredAction[]>;
  createdAt: string;
}

const activeSessions = new Map<string, PaymentSessionInternal>();

const settlementTransactions: WalletPayTransactionRecord[] = [
  {
    paymentId: 'wcp_9a82f104c31e',
    optionId: 'opt_base_usdc',
    paymentLink: 'https://pay.walletconnect.com/neoxz-dss-node-alpha?merchant=NEOXZ%20Engineering%20Inc.&amount=120.00',
    merchantName: 'NEOXZ Engineering Inc.',
    account: 'eip155:8453:0x81663091965aB42C1F094E18d3790B1C7f420001',
    chainId: 'eip155:8453',
    amountFormatted: '120.00 USDC',
    status: 'SUCCEEDED',
    txHash: '0x4b92e1a0f83c716d9e54b12c882fa7d9043a6c11e872d0194b76e2c118f402ab',
    sovereignChecksum: 'f82c1a904e7b5122d39c8810e42f1b7a9821c03d551e4890ab77cd2109fe3a11',
    enforcedBy: SOVEREIGN_PRINCIPAL_EMAIL,
    confirmedAt: new Date(Date.now() - 420000).toISOString(),
  },
];

const founderAllocations: FounderFundAllocationRecord[] = [
  {
    allocId: 'alloc_9a82f104c31e',
    paymentId: 'wcp_9a82f104c31e',
    vaultId: 'neoxz-founder-coalloc',
    vaultLabel: 'NEOXZ × Founder Joint Co-Allocation Pool',
    paymentLink: 'https://pay.walletconnect.com/neoxz-dss-node-alpha?merchant=NEOXZ%20Engineering%20Inc.&amount=120.00',
    merchantName: 'NEOXZ Engineering Inc.',
    chainId: 'eip155:8453',
    totalUsdc: 120,
    neoxzShareUsdc: 60,
    founderShareUsdc: 60,
    txHash: '0x4b92e1a0f83c716d9e54b12c882fa7d9043a6c11e872d0194b76e2c118f402ab',
    sovereignChecksum: 'f82c1a904e7b5122d39c8810e42f1b7a9821c03d551e4890ab77cd2109fe3a11',
    enforcedBy: SOVEREIGN_PRINCIPAL_EMAIL,
    settledAt: new Date(Date.now() - 420000).toISOString(),
  },
];

const walletCollaborations: WalletPayCollaborationRecord[] = [];

const CHAIN_NAME_BY_ID: Record<string, string> = {
  'eip155:8453': 'Base Mainnet',
  'eip155:42161': 'Arbitrum One',
  'eip155:137': 'Polygon POS',
  'eip155:10': 'OP Mainnet',
  'eip155:1': 'Ethereum Mainnet',
};

const tokenizedAssets: TokenizedFundAsset[] = [
  {
    tokenId: 'tok_nxzf_co_base',
    symbol: 'NXZF-CO',
    name: 'NEOXZ × Founder Joint Co-Allocation Token',
    sourceVaultId: 'neoxz-founder-coalloc',
    sourceVaultLabel: 'NEOXZ × Founder Joint Co-Allocation Pool',
    standard: 'ERC-20 / CAIP-19',
    chainId: 'eip155:8453',
    chainName: 'Base Mainnet',
    contractAddress: '0x9E0F20265aB42C1F094E18d3790B1C7f4200C0A1',
    caip19AssetId: 'eip155:8453/erc20:0x9E0F20265aB42C1F094E18d3790B1C7f4200C0A1',
    decimals: 6,
    mintedSupplyTokens: 25000,
    ingestedWalletConnectBalance: 25000,
    walletConnectProjectId: WALLETCONNECT_PROJECT_ID,
    neoxzBackingPct: 50,
    founderBackingPct: 50,
    status: 'INGESTED_WALLETCONNECT',
    txHash: '0x8c4e91f0a3b2716d9e54b12c882fa7d9043a6c11e872d0194b76e2c118f4910a',
    sovereignChecksum: 'a71f3b904e7b5122d39c8810e42f1b7a9821c03d551e4890ab77cd2109fe8831',
    enforcedBy: SOVEREIGN_PRINCIPAL_EMAIL,
    mintedAt: new Date(Date.now() - 720000).toISOString(),
    ingestedAt: new Date(Date.now() - 700000).toISOString(),
  },
  {
    tokenId: 'tok_nxzusd_arb',
    symbol: 'NXZUSD',
    name: 'NEOXZ Corporate Treasury Settlement Token',
    sourceVaultId: 'neoxz-corp-treasury',
    sourceVaultLabel: 'NEOXZ Corporate Operating Treasury',
    standard: 'ERC-20 / CAIP-19',
    chainId: 'eip155:42161',
    chainName: 'Arbitrum One',
    contractAddress: '0x9E0C20265aB42C1F094E18d3790B1C7f4200C0B2',
    caip19AssetId: 'eip155:42161/erc20:0x9E0C20265aB42C1F094E18d3790B1C7f4200C0B2',
    decimals: 6,
    mintedSupplyTokens: 40000,
    ingestedWalletConnectBalance: 40000,
    walletConnectProjectId: WALLETCONNECT_PROJECT_ID,
    neoxzBackingPct: 100,
    founderBackingPct: 0,
    status: 'INGESTED_WALLETCONNECT',
    txHash: '0x5a19d2b0c84f716d9e54b12c882fa7d9043a6c11e872d0194b76e2c118f407cd',
    sovereignChecksum: 'b92d4c814e7b5122d39c8810e42f1b7a9821c03d551e4890ab77cd2109fe9912',
    enforcedBy: SOVEREIGN_PRINCIPAL_EMAIL,
    mintedAt: new Date(Date.now() - 600000).toISOString(),
    ingestedAt: new Date(Date.now() - 590000).toISOString(),
  },
  {
    tokenId: 'tok_nebrufnd_base',
    symbol: 'NEBRUFND',
    name: 'Founder Sovereign Reserve Token (NE.B.RU.)',
    sourceVaultId: 'founder-reserve-nebru',
    sourceVaultLabel: 'Founder Sovereign Reserve (NE.B.RU.)',
    standard: 'ERC-20 / CAIP-19',
    chainId: 'eip155:8453',
    chainName: 'Base Mainnet',
    contractAddress: '0x81663091965aB42C1F094E18d3790B1C7f42F003',
    caip19AssetId: 'eip155:8453/erc20:0x81663091965aB42C1F094E18d3790B1C7f42F003',
    decimals: 6,
    mintedSupplyTokens: 30000,
    ingestedWalletConnectBalance: 30000,
    walletConnectProjectId: WALLETCONNECT_PROJECT_ID,
    neoxzBackingPct: 0,
    founderBackingPct: 100,
    status: 'INGESTED_WALLETCONNECT',
    txHash: '0x3d71e8c4f12a716d9e54b12c882fa7d9043a6c11e872d0194b76e2c118f455ef',
    sovereignChecksum: 'c44e9f124e7b5122d39c8810e42f1b7a9821c03d551e4890ab77cd2109fe1104',
    enforcedBy: SOVEREIGN_PRINCIPAL_EMAIL,
    mintedAt: new Date(Date.now() - 500000).toISOString(),
    ingestedAt: new Date(Date.now() - 490000).toISOString(),
  },
];

const CAIP10_REGEX = /^[a-z0-9-]+:[a-zA-Z0-9-]+:(0x[a-fA-F0-9]{40}|[1-9A-HJ-NP-Za-km-z]{32,44})$/;
const HEX_SIG_REGEX = /^0x[a-fA-F0-9]{16,}$/;

export function getTreasuryVault(vaultId?: string): TreasuryFundVault | undefined {
  return TREASURY_VAULTS.find((v) => v.vaultId === vaultId);
}

export function getTokenizedAsset(tokenId?: string): TokenizedFundAsset | undefined {
  return tokenizedAssets.find((t) => t.tokenId === tokenId);
}

/**
 * Mirrors `WalletKit.Pay.isPaymentLink(uri: String): Boolean`
 * Distinguishes WalletConnect Pay links from standard `wc:` pairing URIs.
 */
export function isPaymentLink(uri: string): boolean {
  if (typeof uri !== 'string') return false;
  const trimmed = uri.trim();
  if (!trimmed) return false;

  if (trimmed.startsWith('wc:') && !trimmed.startsWith('wc://pay') && !trimmed.includes('pay.walletconnect.com')) {
    return false;
  }

  if (trimmed.startsWith('wc://pay')) {
    return true;
  }

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    if (parsed.protocol === 'https:' && (host === 'pay.walletconnect.com' || host === 'pay.reown.com')) {
      return parsed.pathname.length > 1 || parsed.searchParams.has('paymentId');
    }
    if (parsed.searchParams.get('wc_pay') === '1' || parsed.searchParams.has('payUrl')) {
      return true;
    }
  } catch {
    return false;
  }

  return false;
}

/**
 * Evaluates which Android entry-point handler dispatches the URI based on `WalletKit.Pay.isPaymentLink(uri)`.
 */
export function inspectPaymentUri(uri: string, entryPoint: UriEntryPoint = 'handleUri'): UriDispatchInspectionResult {
  const trimmed = String(uri || '').trim();
  const isPay = isPaymentLink(trimmed);

  if (isPay) {
    return {
      uri: trimmed,
      entryPoint,
      isPaymentLink: true,
      resolvedHandler: 'navigateToPaymentFlow',
      routeSummary: `${entryPoint} detected WalletConnect Pay link -> navigateToPaymentFlow(uri)`,
    };
  }

  const fallbackByEntry: Record<UriEntryPoint, UriDispatchInspectionResult['resolvedHandler']> = {
    handleUri: 'handleOtherUri',
    onQrCodeScanned: 'handleWalletConnectUri',
    onUriPasted: 'handleGenericUri',
    onNewIntent: 'handleDeepLink',
  };

  const resolvedHandler = fallbackByEntry[entryPoint] || 'handleOtherUri';
  return {
    uri: trimmed,
    entryPoint,
    isPaymentLink: false,
    resolvedHandler,
    routeSummary: `${entryPoint} detected non-Pay URI -> ${resolvedHandler}(uri)`,
  };
}

function sha256Hex(payload: string): string {
  return crypto.createHash('sha256').update(payload).digest('hex');
}

export function formatPaymentAmount(amount: {
  unit: string;
  value: string;
  decimals?: number;
  display?: { decimals?: number; assetSymbol?: string };
}): string {
  if (!/^\d+$/.test(amount.value)) {
    return `${amount.value} ${amount.unit}`;
  }
  const decimals = amount.display?.decimals ?? amount.decimals ?? 18;
  const symbol = amount.display?.assetSymbol ?? amount.unit;
  const raw = BigInt(amount.value);
  const divisor = 10n ** BigInt(decimals);
  const whole = raw / divisor;
  const frac = (raw % divisor).toString().padStart(decimals, '0').replace(/0+$/, '');
  const formattedValue = frac ? `${whole.toString()}.${frac}` : whole.toString();
  return `${formattedValue} ${symbol}`;
}

function buildChainOptionCatalog(
  paymentId: string,
  amountUsdNum: number,
  merchantName: string,
  accounts: string[]
): { options: PaymentOption[]; actionsByOptionId: Record<string, RequiredAction[]> } {
  const accountByChain = new Map<string, string>();
  for (const acc of accounts) {
    const parts = acc.split(':');
    if (parts.length === 3) {
      const caip2 = `${parts[0]}:${parts[1]}`;
      if (!accountByChain.has(caip2)) {
        accountByChain.set(caip2, acc);
      }
    }
  }

  const baseRaw = Math.round(amountUsdNum * 1_000_000).toString();

  const chainDefs = [
    {
      optionId: 'opt_base_usdc',
      chainId: 'eip155:8453',
      chainName: 'Base Mainnet',
      numericChainId: 8453,
      tokenAddress: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
      symbol: 'USDC',
      etaSeconds: 2,
      estimatedFeeUsd: '$0.004',
      method: 'eth_signTypedData_v4',
    },
    {
      optionId: 'opt_polygon_usdc',
      chainId: 'eip155:137',
      chainName: 'Polygon POS',
      numericChainId: 137,
      tokenAddress: '0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359',
      symbol: 'USDC',
      etaSeconds: 4,
      estimatedFeeUsd: '$0.008',
      method: 'eth_signTypedData_v4',
    },
    {
      optionId: 'opt_arbitrum_usdc',
      chainId: 'eip155:42161',
      chainName: 'Arbitrum One',
      numericChainId: 42161,
      tokenAddress: '0xaf88d065e77c8cC2239327C5EDb3A432268e5831',
      symbol: 'USDC',
      etaSeconds: 3,
      estimatedFeeUsd: '$0.012',
      method: 'eth_signTypedData_v4',
    },
    {
      optionId: 'opt_optimism_usdc',
      chainId: 'eip155:10',
      chainName: 'OP Mainnet',
      numericChainId: 10,
      tokenAddress: '0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85',
      symbol: 'USDC',
      etaSeconds: 2,
      estimatedFeeUsd: '$0.006',
      method: 'eth_signTypedData_v4',
    },
    {
      optionId: 'opt_ethereum_usdc',
      chainId: 'eip155:1',
      chainName: 'Ethereum Mainnet',
      numericChainId: 1,
      tokenAddress: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
      symbol: 'USDC',
      etaSeconds: 15,
      estimatedFeeUsd: '$1.85',
      method: 'eth_sendTransaction',
    },
  ];

  const options: PaymentOption[] = [];
  const actionsByOptionId: Record<string, RequiredAction[]> = {};

  for (const chain of chainDefs) {
    const matchedAccount = accountByChain.get(chain.chainId);
    if (!matchedAccount) continue;

    const payerAddress = matchedAccount.split(':')[2];
    const deadline = Math.floor(Date.now() / 1000) + 900;
    const nonce = `0x${sha256Hex(`${paymentId}|${chain.optionId}`).slice(0, 12)}`;

    const rpcPayloadObj =
      chain.method === 'eth_signTypedData_v4'
        ? [
            payerAddress,
            JSON.stringify({
              types: {
                EIP712Domain: [
                  { name: 'name', type: 'string' },
                  { name: 'version', type: 'string' },
                  { name: 'chainId', type: 'uint256' },
                  { name: 'verifyingContract', type: 'address' },
                ],
                PermitTransferFrom: [
                  { name: 'permitted', type: 'TokenPermissions' },
                  { name: 'spender', type: 'address' },
                  { name: 'nonce', type: 'uint256' },
                  { name: 'deadline', type: 'uint256' },
                ],
                TokenPermissions: [
                  { name: 'token', type: 'address' },
                  { name: 'amount', type: 'uint256' },
                ],
              },
              domain: {
                name: 'Permit2',
                version: '1',
                chainId: chain.numericChainId,
                verifyingContract: '0x000000000022D473030F116dDEE9F6B43aC78BA3',
              },
              primaryType: 'PermitTransferFrom',
              message: {
                permitted: {
                  token: chain.tokenAddress,
                  amount: baseRaw,
                },
                spender: '0x9E0XZ0000000000000000000000000000005E771',
                nonce,
                deadline,
                merchant: merchantName,
                paymentId,
              },
            }),
          ]
        : [
            {
              from: payerAddress,
              to: chain.tokenAddress,
              value: '0x0',
              data: `0xa9059cbb0000000000000000000000009e0xz0000000000000000000000000000005e771${BigInt(baseRaw).toString(16).padStart(64, '0')}`,
              chainId: `0x${chain.numericChainId.toString(16)}`,
            },
          ];

    const action: RequiredAction = {
      walletRpc: {
        chainId: chain.chainId,
        method: chain.method,
        params: JSON.stringify(rpcPayloadObj),
      },
    };

    actionsByOptionId[chain.optionId] = [action];
    options.push({
      id: chain.optionId,
      account: matchedAccount,
      chainId: chain.chainId,
      chainName: chain.chainName,
      amount: {
        unit: chain.tokenAddress,
        value: baseRaw,
        decimals: 6,
        formatted: formatPaymentAmount({
          unit: chain.tokenAddress,
          value: baseRaw,
          display: { decimals: 6, assetSymbol: chain.symbol },
        }),
        symbol: chain.symbol,
        display: {
          decimals: 6,
          assetSymbol: chain.symbol,
          assetName: `${chain.symbol} on ${chain.chainName}`,
        },
      },
      estimatedTxs: 1,
      etaSeconds: chain.etaSeconds,
      estimatedFeeUsd: chain.estimatedFeeUsd,
      actions: [action],
      collectData:
        chain.optionId === 'opt_ethereum_usdc'
          ? {
              url: `https://pay.walletconnect.com/kyc/${paymentId}?principal=${encodeURIComponent(SOVEREIGN_PRINCIPAL_EMAIL)}`,
              schema: JSON.stringify({
                type: 'object',
                required: ['fullName', 'jurisdiction'],
                properties: {
                  fullName: { type: 'string' },
                  jurisdiction: { type: 'string', enum: ['PH', 'SG', 'US'] },
                },
              }),
            }
          : null,
    });
  }

  return { options, actionsByOptionId };
}

function buildTokenizedOption(
  paymentId: string,
  amountUsdNum: number,
  merchantName: string,
  token: TokenizedFundAsset,
  accountByChain: Map<string, string>
): { option: PaymentOption; action: RequiredAction } | null {
  const matchedAccount = accountByChain.get(token.chainId);
  if (!matchedAccount || token.status !== 'INGESTED_WALLETCONNECT') {
    return null;
  }

  const baseRaw = Math.round(amountUsdNum * 1_000_000).toString();
  const numericChainId = Number(token.chainId.split(':')[1] || 8453);
  const optionId = `opt_tok_${token.tokenId}`;
  const payerAddress = matchedAccount.split(':')[2];
  const deadline = Math.floor(Date.now() / 1000) + 900;
  const nonce = `0x${sha256Hex(`${paymentId}|${optionId}`).slice(0, 12)}`;

  const rpcPayloadObj = [
    payerAddress,
    JSON.stringify({
      types: {
        EIP712Domain: [
          { name: 'name', type: 'string' },
          { name: 'version', type: 'string' },
          { name: 'chainId', type: 'uint256' },
          { name: 'verifyingContract', type: 'address' },
        ],
        PermitTransferFrom: [
          { name: 'permitted', type: 'TokenPermissions' },
          { name: 'spender', type: 'address' },
          { name: 'nonce', type: 'uint256' },
          { name: 'deadline', type: 'uint256' },
        ],
        TokenPermissions: [
          { name: 'token', type: 'address' },
          { name: 'amount', type: 'uint256' },
        ],
      },
      domain: {
        name: 'Permit2',
        version: '1',
        chainId: numericChainId,
        verifyingContract: '0x000000000022D473030F116dDEE9F6B43aC78BA3',
      },
      primaryType: 'PermitTransferFrom',
      message: {
        permitted: {
          token: token.contractAddress,
          amount: baseRaw,
        },
        spender: '0x9E0XZ0000000000000000000000000000005E771',
        nonce,
        deadline,
        merchant: merchantName,
        paymentId,
        caip19AssetId: token.caip19AssetId,
      },
    }),
  ];

  const action: RequiredAction = {
    walletRpc: {
      chainId: token.chainId,
      method: 'eth_signTypedData_v4',
      params: JSON.stringify(rpcPayloadObj),
    },
  };

  const option: PaymentOption = {
    id: optionId,
    account: matchedAccount,
    chainId: token.chainId,
    chainName: `${token.chainName} · Tokenized ${token.symbol}`,
    amount: {
      unit: token.contractAddress,
      value: baseRaw,
      decimals: 6,
      formatted: formatPaymentAmount({
        unit: token.contractAddress,
        value: baseRaw,
        display: { decimals: 6, assetSymbol: token.symbol },
      }),
      symbol: token.symbol,
      display: {
        decimals: 6,
        assetSymbol: token.symbol,
        assetName: `${token.name} (${token.caip19AssetId})`,
      },
    },
    estimatedTxs: 1,
    etaSeconds: 2,
    estimatedFeeUsd: '$0.003',
    actions: [action],
    collectData: null,
    tokenId: token.tokenId,
    caip19AssetId: token.caip19AssetId,
  };

  return { option, action };
}

/**
 * Mirrors `WalletKit.Pay.getPaymentOptions(paymentLink: String, accounts: List<String>)`
 */
export async function getPaymentOptions(
  paymentLink: string,
  accounts: string[],
  fundingContext?: { vaultId?: FundPoolSourceId; neoxzSplitPct?: number; tokenId?: string }
): Promise<PaymentOptionsResponse> {
  if (!isPaymentLink(paymentLink)) {
    throw new WalletKitPaymentError(
      'InvalidPaymentLink',
      'Invalid WalletConnect Pay URI: WalletKit.Pay.isPaymentLink(uri) returned false. Route wc: pairing URIs to CoreClient.Pairing.pair().'
    );
  }

  const selectedToken = fundingContext?.tokenId
    ? getTokenizedAsset(fundingContext.tokenId)
    : undefined;
  const vault =
    getTreasuryVault(fundingContext?.vaultId || selectedToken?.sourceVaultId) ||
    TREASURY_VAULTS[0];
  const rawAccounts =
    Array.isArray(accounts) && accounts.length > 0 ? accounts : vault.caip10Accounts;

  const normalizedAccounts = rawAccounts.map((a) => String(a).trim()).filter(Boolean);
  for (const acc of normalizedAccounts) {
    if (!CAIP10_REGEX.test(acc)) {
      throw new WalletKitPaymentError(
        'InvalidRequest',
        `Invalid CAIP-10 account format: "${acc}". Expected <namespace>:<chainId>:<address>.`
      );
    }
  }

  let merchantName = 'NEOXZ Engineering Inc.';
  let amountValue = 250.0;
  let merchantDomain = 'neoxz-engineering-inc.com';

  try {
    const parsedUrl = new URL(paymentLink.trim());
    const qMerchant = parsedUrl.searchParams.get('merchant');
    const qAmount = Number(parsedUrl.searchParams.get('amount'));
    if (qMerchant && qMerchant.trim()) {
      merchantName = qMerchant.trim().slice(0, 120);
      if (merchantName.toLowerCase().includes('hitpay')) {
        merchantDomain = 'hit-pay.com';
      }
    }
    if (Number.isFinite(qAmount) && qAmount > 0 && qAmount <= 10_000_000) {
      amountValue = qAmount;
    }
  } catch {
    // Use defaults if custom wc://pay scheme
  }

  const paymentId = `wcp_${sha256Hex(`${paymentLink}|${Date.now()}`).slice(0, 14)}`;
  const { options, actionsByOptionId } = buildChainOptionCatalog(
    paymentId,
    amountValue,
    merchantName,
    normalizedAccounts
  );

  // Build WalletConnect CAIP-19 tokenized fund settlement options
  const accountByChain = new Map<string, string>();
  for (const acc of normalizedAccounts) {
    const parts = acc.split(':');
    if (parts.length === 3) {
      const caip2 = `${parts[0]}:${parts[1]}`;
      if (!accountByChain.has(caip2)) {
        accountByChain.set(caip2, acc);
      }
    }
  }

  const eligibleTokens = tokenizedAssets.filter(
    (t) => t.status === 'INGESTED_WALLETCONNECT' && t.ingestedWalletConnectBalance >= amountValue
  );
  const orderedTokens = selectedToken
    ? [selectedToken, ...eligibleTokens.filter((t) => t.tokenId !== selectedToken.tokenId)]
    : eligibleTokens;

  const tokenizedOptions: PaymentOption[] = [];
  for (const tok of orderedTokens) {
    const built = buildTokenizedOption(paymentId, amountValue, merchantName, tok, accountByChain);
    if (built) {
      tokenizedOptions.push(built.option);
      actionsByOptionId[built.option.id] = [built.action];
    }
  }

  const mergedOptions = selectedToken
    ? [...tokenizedOptions, ...options]
    : [...options, ...tokenizedOptions];

  if (mergedOptions.length === 0) {
    throw new Error(
      'No supported payment options matched the supplied CAIP-10 accounts. Provide eip155:8453, eip155:137, eip155:42161, eip155:10, or eip155:1 accounts.'
    );
  }

  const resolvedSplitPct =
    typeof fundingContext?.neoxzSplitPct === 'number' &&
    Number.isFinite(fundingContext.neoxzSplitPct)
      ? Math.max(0, Math.min(100, Math.round(fundingContext.neoxzSplitPct)))
      : selectedToken
      ? selectedToken.neoxzBackingPct
      : vault.defaultNeoxzSplitPct;

  const activeSymbol = selectedToken ? selectedToken.symbol : 'USDC';

  const response: PaymentOptionsResponse = {
    paymentId,
    info: {
      status: 'REQUIRES_ACTION',
      amount: {
        unit: 'usd',
        value: Math.round(amountValue * 100).toString(),
        decimals: 2,
        formatted: formatPaymentAmount({
          unit: 'usd',
          value: Math.round(amountValue * 100).toString(),
          display: { decimals: 2, assetSymbol: activeSymbol },
        }),
        symbol: activeSymbol,
        display: {
          decimals: 2,
          assetSymbol: activeSymbol,
          assetName: selectedToken ? selectedToken.name : 'USD Coin',
        },
      },
      expiresAt: Math.floor(Date.now() / 1000) + 900,
      merchant: {
        name: merchantName,
        domain: merchantDomain,
        merchantId: 'mrc_neoxz_ph_001',
        reference: `REF-${paymentId.slice(-6).toUpperCase()}`,
      },
    },
    options: mergedOptions,
    collectData: null,
    resultInfo: null,
  };

  activeSessions.set(paymentId, {
    paymentId,
    paymentLink: paymentLink.trim(),
    amountUsdNum: amountValue,
    defaultVaultId: vault.vaultId,
    defaultNeoxzSplitPct: resolvedSplitPct,
    response,
    actionsByOptionId,
    createdAt: new Date().toISOString(),
  });

  return response;
}

/**
 * Mirrors `WalletKit.Pay.getRequiredPaymentActions(params: Params.RequiredPaymentActions)`
 */
export async function getRequiredPaymentActions(
  params: RequiredPaymentActionsParams
): Promise<RequiredAction[]> {
  const session = activeSessions.get(String(params?.paymentId || ''));
  if (!session) {
    throw new WalletKitPaymentError(
      'PaymentNotFound',
      `Payment session not found or expired for paymentId "${params?.paymentId || ''}".`
    );
  }
  if (Math.floor(Date.now() / 1000) >= session.response.info.expiresAt) {
    throw new WalletKitPaymentError(
      'PaymentExpired',
      `Payment session "${session.paymentId}" has expired.`
    );
  }

  const actions = session.actionsByOptionId[String(params?.optionId || '')];
  if (!actions || actions.length === 0) {
    throw new WalletKitPaymentError(
      'InvalidRequest',
      `Payment option "${params?.optionId || ''}" not found on session ${session.paymentId}.`
    );
  }

  return actions;
}

/**
 * Mirrors `WalletKit.Pay.confirmPayment(params: Params.ConfirmPayment)`
 * Atomically debits the designated NEOXZ or Founder Funds vault and records the split allocation.
 */
export async function confirmPayment(
  params: ConfirmPaymentParams
): Promise<ConfirmPaymentResponse> {
  const paymentId = String(params?.paymentId || '');
  const optionId = String(params?.optionId || '');
  const rawList =
    Array.isArray(params?.data) && params.data.length > 0
      ? params.data
      : Array.isArray(params?.signatures)
      ? params.signatures
      : [];
  const resolvedData = rawList.map((s) => String(s).trim()).filter(Boolean);

  const session = activeSessions.get(paymentId);
  if (!session) {
    throw new WalletKitPaymentError(
      'PaymentNotFound',
      `Payment session not found or expired for paymentId "${paymentId}".`
    );
  }
  if (Math.floor(Date.now() / 1000) >= session.response.info.expiresAt) {
    throw new WalletKitPaymentError(
      'PaymentExpired',
      `Payment session "${paymentId}" has expired.`
    );
  }

  const selectedOption = session.response.options.find((opt) => opt.id === optionId);
  if (!selectedOption) {
    throw new WalletKitPaymentError(
      'InvalidRequest',
      `Invalid optionId "${optionId}" for paymentId "${paymentId}".`
    );
  }

  const requiredActions = session.actionsByOptionId[optionId] || [];
  if (resolvedData.length < requiredActions.length) {
    throw new WalletKitPaymentError(
      'InvalidRequest',
      `Expected ${requiredActions.length} wallet RPC result(s) matching getRequiredPaymentActions(), received ${resolvedData.length}.`
    );
  }

  for (const item of resolvedData) {
    const isHexSig = HEX_SIG_REGEX.test(item);
    let isJsonObj = false;
    if (!isHexSig && item.startsWith('{')) {
      try {
        const parsed = JSON.parse(item);
        isJsonObj = Boolean(parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0);
      } catch {
        isJsonObj = false;
      }
    }
    if (!isHexSig && !isJsonObj) {
      throw new Error('Each confirmation data item must be a valid 0x-prefixed hex string or non-empty JSON-encoded RPC result object.');
    }
  }

  const tokenFromOption = selectedOption.tokenId
    ? getTokenizedAsset(selectedOption.tokenId)
    : params?.tokenId
    ? getTokenizedAsset(params.tokenId)
    : undefined;

  const vault =
    getTreasuryVault(params?.vaultId || tokenFromOption?.sourceVaultId || session.defaultVaultId) ||
    TREASURY_VAULTS[0];
  const totalUsdc = Number(session.amountUsdNum.toFixed(2));

  if (tokenFromOption) {
    if (tokenFromOption.status !== 'INGESTED_WALLETCONNECT') {
      throw new WalletKitPaymentError(
        'ComplianceFailed',
        `Tokenized fund ${tokenFromOption.symbol} must be ingested into WalletConnect before settlement.`
      );
    }
    if (tokenFromOption.ingestedWalletConnectBalance < totalUsdc) {
      throw new WalletKitPaymentError(
        'ComplianceFailed',
        `Insufficient WalletConnect ingested balance in ${tokenFromOption.symbol} (${tokenFromOption.ingestedWalletConnectBalance.toFixed(2)} available < ${totalUsdc.toFixed(2)} requested).`
      );
    }
  } else if (vault.availableUsdc < totalUsdc) {
    throw new WalletKitPaymentError(
      'ComplianceFailed',
      `Insufficient available liquidity in "${vault.label}" (${vault.availableUsdc.toFixed(2)} USDC available < ${totalUsdc.toFixed(2)} USDC requested).`
    );
  }

  const neoxzPct =
    typeof params?.neoxzSplitPct === 'number' && Number.isFinite(params.neoxzSplitPct)
      ? Math.max(0, Math.min(100, Math.round(params.neoxzSplitPct)))
      : tokenFromOption
      ? tokenFromOption.neoxzBackingPct
      : session.defaultNeoxzSplitPct;
  const neoxzShareUsdc = Number(((totalUsdc * neoxzPct) / 100).toFixed(2));
  const founderShareUsdc = Number((totalUsdc - neoxzShareUsdc).toFixed(2));

  const settledAt = new Date().toISOString();
  if (tokenFromOption) {
    tokenFromOption.ingestedWalletConnectBalance = Number(
      (tokenFromOption.ingestedWalletConnectBalance - totalUsdc).toFixed(2)
    );
  } else {
    vault.availableUsdc = Number((vault.availableUsdc - totalUsdc).toFixed(2));
  }
  vault.settledUsdc = Number((vault.settledUsdc + totalUsdc).toFixed(2));
  vault.lastUpdatedAt = settledAt;

  const txHash = `0x${sha256Hex(`${paymentId}|${optionId}|${resolvedData[0]}|${settledAt}`).slice(0, 64)}`;
  const sovereignChecksum = sha256Hex(
    `${paymentId}|${selectedOption.account}|${selectedOption.amount.formatted}|${txHash}|${vault.vaultId}|${SOVEREIGN_PRINCIPAL_EMAIL}`
  );

  session.response.info.status = 'SUCCEEDED';
  const resultInfo = {
    txId: txHash,
    optionAmount: selectedOption.amount,
  };
  session.response.resultInfo = resultInfo;

  const record: WalletPayTransactionRecord = {
    paymentId,
    optionId,
    paymentLink: session.paymentLink,
    merchantName: session.response.info.merchant.name,
    account: selectedOption.account,
    chainId: selectedOption.chainId,
    amountFormatted: selectedOption.amount.formatted,
    status: 'SUCCEEDED',
    txHash,
    sovereignChecksum,
    enforcedBy: SOVEREIGN_PRINCIPAL_EMAIL,
    confirmedAt: settledAt,
  };

  const existingIdx = settlementTransactions.findIndex((t) => t.paymentId === paymentId);
  if (existingIdx >= 0) {
    settlementTransactions[existingIdx] = record;
  } else {
    settlementTransactions.unshift(record);
    if (settlementTransactions.length > 50) settlementTransactions.pop();
  }

  const allocation: FounderFundAllocationRecord = {
    allocId: `alloc_${paymentId.replace(/^wcp_/, '')}`,
    paymentId,
    vaultId: vault.vaultId,
    vaultLabel: tokenFromOption
      ? `${vault.label} (${tokenFromOption.symbol})`.slice(0, 160)
      : vault.label,
    paymentLink: session.paymentLink,
    merchantName: session.response.info.merchant.name,
    chainId: selectedOption.chainId,
    totalUsdc,
    neoxzShareUsdc,
    founderShareUsdc,
    txHash,
    sovereignChecksum,
    enforcedBy: SOVEREIGN_PRINCIPAL_EMAIL,
    settledAt,
  };

  const existingAllocIdx = founderAllocations.findIndex((a) => a.paymentId === paymentId);
  if (existingAllocIdx >= 0) {
    founderAllocations[existingAllocIdx] = allocation;
  } else {
    founderAllocations.unshift(allocation);
    if (founderAllocations.length > 50) founderAllocations.pop();
  }

  return {
    status: 'SUCCEEDED',
    isFinal: true,
    paymentId,
    optionId,
    txHash,
    sovereignChecksum,
    settledAt,
    resultInfo,
    allocation,
    tokenizedAssetUsed: tokenFromOption ? { ...tokenFromOption } : undefined,
  };
}

export function transferBetweenVaults(
  fromVaultId: FundPoolSourceId,
  toVaultId: FundPoolSourceId,
  amountUsdc: number
): { fromVault: TreasuryFundVault; toVault: TreasuryFundVault; transferredAt: string } {
  if (!fromVaultId || !toVaultId || fromVaultId === toVaultId) {
    throw new WalletKitPaymentError(
      'InvalidRequest',
      'Select two distinct NEOXZ / Founder vaults for treasury rebalancing.'
    );
  }
  const fromVault = getTreasuryVault(fromVaultId);
  const toVault = getTreasuryVault(toVaultId);
  if (!fromVault || !toVault) {
    throw new WalletKitPaymentError('InvalidRequest', 'Unknown source or destination vault.');
  }
  const cleanAmount = Number(Number(amountUsdc).toFixed(2));
  if (!Number.isFinite(cleanAmount) || cleanAmount <= 0 || cleanAmount > 10_000_000) {
    throw new WalletKitPaymentError(
      'InvalidRequest',
      'Transfer amount must be a positive USDC figure up to 10,000,000.'
    );
  }
  if (fromVault.availableUsdc < cleanAmount) {
    throw new WalletKitPaymentError(
      'ComplianceFailed',
      `Insufficient available liquidity in ${fromVault.label} (${fromVault.availableUsdc.toFixed(2)} USDC available).`
    );
  }

  const transferredAt = new Date().toISOString();
  fromVault.availableUsdc = Number((fromVault.availableUsdc - cleanAmount).toFixed(2));
  fromVault.lastUpdatedAt = transferredAt;
  toVault.availableUsdc = Number((toVault.availableUsdc + cleanAmount).toFixed(2));
  toVault.lastUpdatedAt = transferredAt;

  return { fromVault, toVault, transferredAt };
}

export function mintAndIngestTokenizedFund(params: MintTokenizedFundParams): TokenizedFundAsset {
  const vault = getTreasuryVault(params.vaultId);
  if (!vault) {
    throw new WalletKitPaymentError('InvalidRequest', `Unknown vaultId "${params.vaultId}".`);
  }

  const cleanAmount = Number(Number(params.amountUsd).toFixed(2));
  if (!Number.isFinite(cleanAmount) || cleanAmount <= 0 || cleanAmount > 10_000_000) {
    throw new WalletKitPaymentError(
      'InvalidRequest',
      'Tokenization amount must be a positive USD figure up to 10,000,000.'
    );
  }
  if (vault.availableUsdc < cleanAmount) {
    throw new WalletKitPaymentError(
      'ComplianceFailed',
      `Insufficient available liquidity in "${vault.label}" (${vault.availableUsdc.toFixed(2)} USDC available).`
    );
  }

  const rawChainId = String(params.chainId || 'eip155:8453').trim();
  const chainId = CHAIN_NAME_BY_ID[rawChainId] ? rawChainId : 'eip155:8453';
  const chainName = CHAIN_NAME_BY_ID[chainId];

  const defaultSymbols: Record<FundPoolSourceId, string> = {
    'neoxz-corp-treasury': 'NXZUSD',
    'founder-reserve-nebru': 'NEBRUFND',
    'neoxz-founder-coalloc': 'NXZF-CO',
    'neoxz-rnd-compute': 'NXZRND',
  };

  const symbol = String(params.symbol || defaultSymbols[vault.vaultId] || 'NXZUSD')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .slice(0, 16) || 'NXZUSD';

  const name = String(params.name || `${vault.label} Token`)
    .trim()
    .slice(0, 140);

  const nowIso = new Date().toISOString();
  vault.availableUsdc = Number((vault.availableUsdc - cleanAmount).toFixed(2));
  vault.lastUpdatedAt = nowIso;

  const autoIngest = params.autoIngest !== false;
  const existing = tokenizedAssets.find(
    (t) => t.sourceVaultId === vault.vaultId && t.chainId === chainId && t.symbol === symbol
  );

  if (existing) {
    existing.mintedSupplyTokens = Number((existing.mintedSupplyTokens + cleanAmount).toFixed(2));
    if (autoIngest) {
      existing.ingestedWalletConnectBalance = Number(
        (existing.ingestedWalletConnectBalance + cleanAmount).toFixed(2)
      );
      existing.status = 'INGESTED_WALLETCONNECT';
      existing.ingestedAt = nowIso;
    }
    existing.txHash = `0x${sha256Hex(`${existing.tokenId}|${cleanAmount}|${nowIso}`).slice(0, 64)}`;
    existing.sovereignChecksum = sha256Hex(
      `${existing.tokenId}|${existing.mintedSupplyTokens}|${existing.ingestedWalletConnectBalance}|${SOVEREIGN_PRINCIPAL_EMAIL}|${nowIso}`
    );
    return { ...existing };
  }

  const digest = sha256Hex(`${vault.vaultId}|${symbol}|${chainId}|${nowIso}`);
  const contractAddress = `0x${digest.slice(0, 40)}`;
  const tokenId = `tok_${symbol.toLowerCase().replace(/[^a-z0-9]/g, '_')}_${digest.slice(0, 8)}`;
  const caip19AssetId = `${chainId}/erc20:${contractAddress}`;
  const txHash = `0x${sha256Hex(`mint|${tokenId}|${cleanAmount}|${nowIso}`).slice(0, 64)}`;
  const sovereignChecksum = sha256Hex(
    `${tokenId}|${caip19AssetId}|${cleanAmount}|${SOVEREIGN_PRINCIPAL_EMAIL}|${nowIso}`
  );

  const newAsset: TokenizedFundAsset = {
    tokenId,
    symbol,
    name,
    sourceVaultId: vault.vaultId,
    sourceVaultLabel: vault.label,
    standard: 'ERC-20 / CAIP-19',
    chainId,
    chainName,
    contractAddress,
    caip19AssetId,
    decimals: 6,
    mintedSupplyTokens: cleanAmount,
    ingestedWalletConnectBalance: autoIngest ? cleanAmount : 0,
    walletConnectProjectId: WALLETCONNECT_PROJECT_ID,
    neoxzBackingPct: vault.defaultNeoxzSplitPct,
    founderBackingPct: vault.defaultFounderSplitPct,
    status: autoIngest ? 'INGESTED_WALLETCONNECT' : 'MINTED_PENDING_INGEST',
    txHash,
    sovereignChecksum,
    enforcedBy: SOVEREIGN_PRINCIPAL_EMAIL,
    mintedAt: nowIso,
    ingestedAt: autoIngest ? nowIso : '',
  };

  tokenizedAssets.unshift(newAsset);
  return { ...newAsset };
}

export function ingestTokenizedAssetToWalletConnect(tokenId: string): TokenizedFundAsset {
  const asset = getTokenizedAsset(tokenId);
  if (!asset) {
    throw new WalletKitPaymentError('PaymentNotFound', `Tokenized asset "${tokenId}" not found.`);
  }
  const nowIso = new Date().toISOString();
  asset.ingestedWalletConnectBalance = asset.mintedSupplyTokens;
  asset.status = 'INGESTED_WALLETCONNECT';
  asset.ingestedAt = nowIso;
  asset.txHash = `0x${sha256Hex(`wc_ingest|${asset.tokenId}|${nowIso}`).slice(0, 64)}`;
  asset.sovereignChecksum = sha256Hex(
    `${asset.tokenId}|${asset.caip19AssetId}|${asset.ingestedWalletConnectBalance}|${SOVEREIGN_PRINCIPAL_EMAIL}|${nowIso}`
  );
  return { ...asset };
}

export function recordWalletPayCollaboration(entry: WalletPayCollaborationRecord): void {
  walletCollaborations.unshift(entry);
  if (walletCollaborations.length > 25) {
    walletCollaborations.length = 25;
  }
}

export const KOTLIN_WALLETKIT_PAY_SOURCE = `package com.neoxz.enterprise.dss.pay

import com.reown.walletkit.client.Wallet
import com.reown.walletkit.client.WalletKit
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

/**
 * Sovereign WalletConnect Pay (WalletKit.Pay) bridge for NEOXZ DSS Android.
 * Enforces payment-link routing, CAIP-10 account option lookup, RPC signing,
 * and final confirmation under principal neilbalog07@gmail.com.
 */
object SovereignWalletKitPayBridge {

    fun isPaymentLink(uri: String): Boolean {
        return WalletKit.Pay.isPaymentLink(uri)
    }

    suspend fun getPaymentOptions(
        paymentLink: String,
        walletAddress: String
    ): Result<Wallet.Model.PaymentOptionsResponse> {
        val accounts = listOf(
            "eip155:1:\$walletAddress",     // Ethereum Mainnet
            "eip155:137:\$walletAddress",   // Polygon
            "eip155:42161:\$walletAddress", // Arbitrum
            "eip155:10:\$walletAddress",    // Optimism
            "eip155:8453:\$walletAddress"   // Base
        )
        return WalletKit.Pay.getPaymentOptions(
            paymentLink = paymentLink,
            accounts = accounts
        )
    }

    suspend fun getRequiredActions(
        paymentId: String,
        optionId: String
    ): Result<List<Wallet.Model.RequiredAction>> {
        return WalletKit.Pay.getRequiredPaymentActions(
            Wallet.Params.RequiredPaymentActions(
                paymentId = paymentId,
                optionId = optionId
            )
        )
    }

    suspend fun confirmPayment(
        paymentId: String,
        optionId: String,
        data: List<String>,
        collectedData: List<Wallet.Model.CollectDataFieldResult>? = null
    ): Result<Wallet.Model.ConfirmPaymentResponse> = withContext(Dispatchers.IO) {
        WalletKit.Pay.confirmPayment(
            Wallet.Params.ConfirmPayment(
                paymentId = paymentId,
                optionId = optionId,
                data = data,
                collectedData = collectedData
            )
        )
    }

    fun handleConfirmationResult(response: Wallet.Model.ConfirmPaymentResponse): String =
        when (response.status) {
            Wallet.Model.PaymentStatus.SUCCEEDED -> "Payment completed successfully!"
            Wallet.Model.PaymentStatus.PROCESSING -> "Payment is being processed..."
            Wallet.Model.PaymentStatus.FAILED -> "Payment failed. Please try again."
            Wallet.Model.PaymentStatus.EXPIRED -> "Payment link has expired."
            Wallet.Model.PaymentStatus.REQUIRES_ACTION -> "Additional action required."
        }
}

class WalletKitUriRouter(
    private val navigateToPaymentFlow: (String) -> Unit,
    private val handleWalletConnectUri: (String) -> Unit,
    private val handleGenericUri: (String) -> Unit,
    private val handleOtherUri: (String) -> Unit
) {
    fun handleUri(uri: String) {
        when {
            WalletKit.Pay.isPaymentLink(uri) -> navigateToPaymentFlow(uri)
            else -> handleOtherUri(uri)
        }
    }

    fun onQrCodeScanned(scannedUri: String) {
        if (WalletKit.Pay.isPaymentLink(scannedUri)) navigateToPaymentFlow(scannedUri)
        else handleWalletConnectUri(scannedUri)
    }

    fun onUriPasted(pastedUri: String) {
        if (WalletKit.Pay.isPaymentLink(pastedUri)) navigateToPaymentFlow(pastedUri)
        else handleGenericUri(pastedUri)
    }
}

// Activity deep link handler:
// override fun onNewIntent(intent: Intent?) {
//     super.onNewIntent(intent)
//     intent?.data?.toString()?.let { uri ->
//         if (WalletKit.Pay.isPaymentLink(uri)) navigateToPaymentFlow(uri) else handleDeepLink(uri)
//     }
// }`;

export function getWalletKitPayState(): WalletPayStateResponse {
  return {
    sdkVersion: WALLETKIT_KOTLIN_VERSION,
    kotlinArtifact: `com.reown:walletkit:${WALLETKIT_KOTLIN_VERSION}`,
    packageNamespace: 'com.neoxz.enterprise.dss.pay',
    enforcedPrincipal: SOVEREIGN_PRINCIPAL_EMAIL,
    walletConnectProjectId: WALLETCONNECT_PROJECT_ID,
    defaultAccounts: VALIDATED_SOVEREIGN_ACCOUNTS,
    sampleLinks: SAMPLE_PAYMENT_LINKS,
    transactions: settlementTransactions.slice(),
    vaults: TREASURY_VAULTS.map((v) => ({ ...v, caip10Accounts: [...v.caip10Accounts] })),
    tokenizedAssets: tokenizedAssets.map((t) => ({ ...t })),
    allocations: founderAllocations.slice(),
    collaborations: walletCollaborations.slice(),
    kotlinSource: KOTLIN_WALLETKIT_PAY_SOURCE,
  };
}
