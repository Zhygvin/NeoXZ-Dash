import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  Camera,
  Check,
  CheckCircle,
  ClipboardPaste,
  Code2,
  Coins,
  Copy,
  CreditCard,
  KeyRound,
  Landmark,
  Link2,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Sliders,
  Smartphone,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { doc, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  QrCameraScannerModal,
  type ParsedQrScanResult,
  type QrScanTargetMode,
} from './QrCameraScannerModal';
import type {
  ConfirmPaymentResponse,
  FounderFundAllocationRecord,
  FundPoolSourceId,
  PaymentOption,
  PaymentOptionsResponse,
  RequiredAction,
  TokenizedFundAsset,
  TreasuryFundVault,
  UriDispatchInspectionResult,
  UriEntryPoint,
  WalletPayCollaborationRecord,
  WalletPayStateResponse,
  WalletPayTransactionRecord,
} from '../types/walletKitPay';

const ENTRY_POINT_OPTIONS: { id: UriEntryPoint; label: string; kotlinSignature: string }[] = [
  { id: 'handleUri', label: 'handleUri(uri)', kotlinSignature: 'when { WalletKit.Pay.isPaymentLink(uri) -> navigateToPaymentFlow(uri); else -> handleOtherUri(uri) }' },
  { id: 'onQrCodeScanned', label: 'onQrCodeScanned(scannedUri)', kotlinSignature: 'if (WalletKit.Pay.isPaymentLink(scannedUri)) navigateToPaymentFlow(scannedUri) else handleWalletConnectUri(scannedUri)' },
  { id: 'onUriPasted', label: 'onUriPasted(pastedUri)', kotlinSignature: 'if (WalletKit.Pay.isPaymentLink(pastedUri)) navigateToPaymentFlow(pastedUri) else handleGenericUri(pastedUri)' },
  { id: 'onNewIntent', label: 'onNewIntent(intent)', kotlinSignature: 'intent?.data?.toString()?.let { uri -> if (WalletKit.Pay.isPaymentLink(uri)) navigateToPaymentFlow(uri) else handleDeepLink(uri) }' },
];

const DEFAULT_SYMBOL_BY_VAULT: Record<FundPoolSourceId, string> = {
  'neoxz-founder-coalloc': 'NXZF-CO',
  'neoxz-corp-treasury': 'NXZUSD',
  'founder-reserve-nebru': 'NEBRUFND',
  'neoxz-rnd-compute': 'NXZRND',
};

const CHAIN_SELECT_OPTIONS = [
  { chainId: 'eip155:8453', label: 'Base Mainnet (eip155:8453)' },
  { chainId: 'eip155:42161', label: 'Arbitrum One (eip155:42161)' },
  { chainId: 'eip155:137', label: 'Polygon POS (eip155:137)' },
  { chainId: 'eip155:10', label: 'OP Mainnet (eip155:10)' },
  { chainId: 'eip155:1', label: 'Ethereum Mainnet (eip155:1)' },
];

async function generateDeterministicEip712TestSignature(payload: string): Promise<string> {
  const bytes = new TextEncoder().encode(`SOVEREIGN_WKP_SIGN:${payload}`);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  const hex = Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `0x${hex}${hex}1b`;
}

function formatExpiryTime(expiresAtSecOrMs: number, nowMs: number): string {
  const expiresAtMillis = expiresAtSecOrMs < 1e12 ? expiresAtSecOrMs * 1000 : expiresAtSecOrMs;
  const remainingMillis = expiresAtMillis - nowMs;
  if (remainingMillis <= 0) return 'Expired';

  const totalSeconds = Math.floor(remainingMillis / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  if (minutes > 60) {
    return `${Math.floor(minutes / 60)}h ${minutes % 60}m remaining`;
  }
  if (minutes > 0) {
    return `${minutes}m ${seconds}s remaining`;
  }
  return `${seconds}s remaining`;
}

function parseUriAmountUsd(uri: string): number {
  try {
    const parsed = new URL(uri.trim());
    const q = Number(parsed.searchParams.get('amount'));
    if (Number.isFinite(q) && q > 0) {
      return q;
    }
  } catch {
    // Ignore non-URL schemes
  }
  return 250;
}

function formatUsdc(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function handlePaymentError(errorCode?: string, fallbackMessage?: string): string {
  switch (errorCode) {
    case 'InvalidPaymentLink':
      return 'Invalid payment link format';
    case 'PaymentExpired':
      return 'This payment link has expired';
    case 'PaymentNotFound':
      return 'Payment not found';
    case 'ComplianceFailed':
      return fallbackMessage || 'Unable to process payment due to compliance requirements';
    case 'NetworkError':
      return 'Network error. Please check your connection';
    default:
      return fallbackMessage || 'An unexpected error occurred';
  }
}

interface WalletKitPayTabProps {
  initialPaymentUri?: string;
}

export const WalletKitPayTab: React.FC<WalletKitPayTabProps> = ({ initialPaymentUri }) => {
  const [state, setState] = useState<WalletPayStateResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<'orchestrator' | 'treasury' | 'ledger' | 'kotlin'>('orchestrator');

  // Vault, Split & Tokenized Asset Funding State
  const [selectedVaultId, setSelectedVaultId] = useState<FundPoolSourceId>('neoxz-founder-coalloc');
  const [selectedTokenId, setSelectedTokenId] = useState<string>('');
  const [neoxzSplitPct, setNeoxzSplitPct] = useState<number>(50);

  // Quick Crypto Pay Link Builder
  const [recipientInput, setRecipientInput] = useState<string>('NEOXZ × Founder Vendor Settlement');
  const [amountUsdcInput, setAmountUsdcInput] = useState<string>('500.00');

  // Inter-Vault Rebalancing State
  const [fromVaultId, setFromVaultId] = useState<FundPoolSourceId>('neoxz-corp-treasury');
  const [toVaultId, setToVaultId] = useState<FundPoolSourceId>('neoxz-founder-coalloc');
  const [rebalanceAmount, setRebalanceAmount] = useState<string>('2500');
  const [isRebalancing, setIsRebalancing] = useState<boolean>(false);
  const [treasuryNotice, setTreasuryNotice] = useState<string | null>(null);

  // Fund Tokenization & WalletConnect Ingestion State
  const [mintVaultId, setMintVaultId] = useState<FundPoolSourceId>('founder-reserve-nebru');
  const [mintAmountUsd, setMintAmountUsd] = useState<string>('5000');
  const [mintSymbol, setMintSymbol] = useState<string>('NEBRUFND');
  const [mintChainId, setMintChainId] = useState<string>('eip155:8453');
  const [mintAutoIngest, setMintAutoIngest] = useState<boolean>(true);
  const [isMinting, setIsMinting] = useState<boolean>(false);
  const [ingestingTokenId, setIngestingTokenId] = useState<string | null>(null);

  // Gemini 4 Hydrogen Treasury Collaboration State
  const [collabPrompt, setCollabPrompt] = useState<string>(
    'Recommend the optimal NEOXZ vs Founder tokenized fund split and WalletConnect L2 chain for a 500 USDC cloud & vendor settlement.'
  );
  const [collabChainId, setCollabChainId] = useState<string>('eip155:8453');
  const [isCollaborating, setIsCollaborating] = useState<boolean>(false);
  const [collabError, setCollabError] = useState<string | null>(null);
  const [latestCollab, setLatestCollab] = useState<WalletPayCollaborationRecord | null>(null);

  // Step 1: URI Routing & Account Selection
  const [uriInput, setUriInput] = useState<string>(
    'https://pay.walletconnect.com/neoxz-founder-coalloc-500?merchant=NEOXZ%20x%20Founder%20Treasury&amount=500.00&currency=USDC'
  );
  const [entryPoint, setEntryPoint] = useState<UriEntryPoint>('handleUri');
  const [accountsText, setAccountsText] = useState<string>('');
  const [inspection, setInspection] = useState<UriDispatchInspectionResult | null>(null);

  // Step 2: Payment Options
  const [optionsResponse, setOptionsResponse] = useState<PaymentOptionsResponse | null>(null);
  const [selectedOptionId, setSelectedOptionId] = useState<string>('');
  const [completedIcOptions, setCompletedIcOptions] = useState<Record<string, boolean>>({});
  const [isLoadingOptions, setIsLoadingOptions] = useState<boolean>(false);

  // Step 3: Required Actions & Signatures
  const [requiredActions, setRequiredActions] = useState<RequiredAction[]>([]);
  const [signatures, setSignatures] = useState<string[]>([]);
  const [isLoadingActions, setIsLoadingActions] = useState<boolean>(false);
  const [isSigning, setIsSigning] = useState<boolean>(false);

  // Step 4: Confirm Payment & Firestore Sync
  const [confirmResult, setConfirmResult] = useState<ConfirmPaymentResponse | null>(null);
  const [isConfirming, setIsConfirming] = useState<boolean>(false);
  const [firestoreNotice, setFirestoreNotice] = useState<string | null>(null);

  // QR Camera Scanner state
  const [isQrScannerOpen, setIsQrScannerOpen] = useState<boolean>(false);
  const [qrScanMode, setQrScanMode] = useState<QrScanTargetMode>('auto');
  const [qrScanFeedback, setQrScanFeedback] = useState<string | null>(null);

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (initialPaymentUri && initialPaymentUri.trim()) {
      setUriInput(initialPaymentUri.trim());
      setActiveView('orchestrator');
    }
  }, [initialPaymentUri]);

  const copyText = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const loadState = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/walletkit-pay/state');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as { state: WalletPayStateResponse };
      setState(json.state);
      if (!accountsText && json.state.defaultAccounts.length > 0) {
        setAccountsText(json.state.defaultAccounts.join('\n'));
      }
      if (json.state.collaborations.length > 0 && !latestCollab) {
        setLatestCollab(json.state.collaborations[0]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load WalletKit.Pay state.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadState();
  }, []);

  const handleSelectVault = (vault: TreasuryFundVault, switchToFlow = false) => {
    setSelectedVaultId(vault.vaultId);
    setSelectedTokenId('');
    setNeoxzSplitPct(vault.defaultNeoxzSplitPct);
    if (vault.caip10Accounts.length > 0) {
      setAccountsText(vault.caip10Accounts.join('\n'));
    }
    if (switchToFlow) {
      setActiveView('orchestrator');
    }
  };

  const handleSelectTokenizedAsset = (token: TokenizedFundAsset, switchToFlow = false) => {
    setSelectedTokenId(token.tokenId);
    setSelectedVaultId(token.sourceVaultId);
    setNeoxzSplitPct(token.neoxzBackingPct);
    const backingVault = state?.vaults.find((v) => v.vaultId === token.sourceVaultId);
    if (backingVault && backingVault.caip10Accounts.length > 0) {
      setAccountsText(backingVault.caip10Accounts.join('\n'));
    }
    if (switchToFlow) {
      setActiveView('orchestrator');
    }
  };

  const handleBuildQuickPayLink = async () => {
    const parsedAmt = Number(amountUsdcInput);
    const safeAmt = Number.isFinite(parsedAmt) && parsedAmt > 0 ? parsedAmt : 100;
    const cleanMerchant = recipientInput.trim() || 'NEOXZ × Founder Settlement';
    const slug = `${selectedVaultId}-${Date.now().toString(36).slice(-5)}`;
    const builtUri = `https://pay.walletconnect.com/${slug}?merchant=${encodeURIComponent(
      cleanMerchant
    )}&amount=${safeAmt.toFixed(2)}&currency=${activeToken ? activeToken.symbol : 'USDC'}`;
    setUriInput(builtUri);
    await handleInspectUri(builtUri, entryPoint);
  };

  const handleInspectUri = async (targetUri = uriInput, targetEntry = entryPoint) => {
    setError(null);
    setConfirmResult(null);
    try {
      const res = await fetch('/api/walletkit-pay/inspect-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uri: targetUri, entryPoint: targetEntry }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || `HTTP ${res.status}`);
      }
      setInspection(json.inspection as UriDispatchInspectionResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'URI inspection failed.');
    }
  };

  const toggleQrScanner = (mode: QrScanTargetMode) => {
    setError(null);
    if (isQrScannerOpen && qrScanMode === mode) {
      setIsQrScannerOpen(false);
      return;
    }
    setQrScanMode(mode);
    setIsQrScannerOpen(true);
  };

  const handleQrDecoded = async (result: ParsedQrScanResult) => {
    setIsQrScannerOpen(false);
    setError(null);
    setConfirmResult(null);

    if (result.detectedType === 'wallet_address' && result.extractedAddress) {
      const addr = result.extractedAddress;
      const prefix = result.caip10ChainPrefix || 'eip155:1';
      if (prefix.startsWith('eip155:')) {
        const targetChains = ['eip155:1', 'eip155:137', 'eip155:42161', 'eip155:10', 'eip155:8453'];
        if (!targetChains.includes(prefix)) {
          targetChains.unshift(prefix);
        }
        setAccountsText(targetChains.map((c) => `${c}:${addr}`).join('\n'));
      } else {
        const nextEntry = `${prefix}:${addr}`;
        const existing = accountsText
          .split('\n')
          .map((l) => l.trim())
          .filter((l) => l && l !== nextEntry);
        setAccountsText([nextEntry, ...existing].join('\n'));
      }
      setQrScanFeedback(`Captured wallet address ${addr} (${prefix}) via device QR scanner.`);
      return;
    }

    const scannedUri = result.normalizedUri || result.rawValue;
    setUriInput(scannedUri);
    setEntryPoint('onQrCodeScanned');
    setQrScanFeedback(`Dispatched scanned QR payload via onQrCodeScanned(scannedUri).`);
    await handleInspectUri(scannedUri, 'onQrCodeScanned');
  };

  const handleGetPaymentOptions = async () => {
    setIsLoadingOptions(true);
    setError(null);
    setRequiredActions([]);
    setSignatures([]);
    setConfirmResult(null);
    try {
      await handleInspectUri(uriInput, entryPoint);
      const accounts = accountsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await fetch('/api/walletkit-pay/payment-options', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentLink: uriInput,
          accounts,
          vaultId: selectedVaultId,
          neoxzSplitPct,
          tokenId: selectedTokenId || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(handlePaymentError(json.errorCode, json.error || `HTTP ${res.status}`));
      }
      const data = json.response as PaymentOptionsResponse;
      setOptionsResponse(data);
      if (data.options.length > 0) {
        setSelectedOptionId(data.options[0].id);
      }
    } catch (err) {
      setOptionsResponse(null);
      setError(err instanceof Error ? err.message : 'Network error. Please check your connection');
    } finally {
      setIsLoadingOptions(false);
    }
  };

  const handleGetRequiredActions = async (optionIdOverride?: string) => {
    const optId = optionIdOverride || selectedOptionId;
    if (!optionsResponse?.paymentId || !optId) return;

    setSelectedOptionId(optId);
    setIsLoadingActions(true);
    setError(null);
    setSignatures([]);
    setConfirmResult(null);
    try {
      const res = await fetch('/api/walletkit-pay/required-actions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentId: optionsResponse.paymentId,
          optionId: optId,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(handlePaymentError(json.errorCode, json.error || `HTTP ${res.status}`));
      }
      setRequiredActions(json.actions as RequiredAction[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error. Please check your connection');
    } finally {
      setIsLoadingActions(false);
    }
  };

  const handleSignRequiredActions = async (mode: 'wallet' | 'sovereign') => {
    if (requiredActions.length === 0) return;
    setIsSigning(true);
    setError(null);
    try {
      const producedSigs: string[] = [];
      const eth = (
        window as unknown as {
          ethereum?: { request: (args: { method: string; params?: unknown[] }) => Promise<string> };
        }
      ).ethereum;

      for (const action of requiredActions) {
        if (mode === 'wallet' && eth) {
          const parsedParams = JSON.parse(action.walletRpc.params) as unknown[];
          const sig = await eth.request({
            method: action.walletRpc.method,
            params: parsedParams,
          });
          producedSigs.push(String(sig));
        } else {
          const sig = await generateDeterministicEip712TestSignature(
            `${optionsResponse?.paymentId}|${selectedOptionId}|${action.walletRpc.params}`
          );
          producedSigs.push(sig);
        }
      }
      setSignatures(producedSigs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Signature step failed or was rejected by wallet.');
    } finally {
      setIsSigning(false);
    }
  };

  const syncTransactionToFirestore = async (
    record: WalletPayTransactionRecord,
    allocation?: FounderFundAllocationRecord,
    tokenizedAssetUsed?: TokenizedFundAsset
  ) => {
    const txnPath = `walletPayTransactions/${record.paymentId}`;
    try {
      await setDoc(doc(db, 'walletPayTransactions', record.paymentId), record);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, txnPath);
      return;
    }

    if (allocation) {
      const allocPath = `founderFundAllocations/${allocation.allocId}`;
      try {
        await setDoc(doc(db, 'founderFundAllocations', allocation.allocId), allocation);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, allocPath);
        return;
      }
    }

    if (tokenizedAssetUsed) {
      const tokenPath = `tokenizedFundAssets/${tokenizedAssetUsed.tokenId}`;
      try {
        await setDoc(doc(db, 'tokenizedFundAssets', tokenizedAssetUsed.tokenId), tokenizedAssetUsed);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, tokenPath);
        return;
      }
    }

    setFirestoreNotice(
      allocation
        ? `Synced settlement ${record.paymentId} and co-allocation ${allocation.allocId} (NEOXZ $${formatUsdc(
            allocation.neoxzShareUsdc
          )} · Founder $${formatUsdc(allocation.founderShareUsdc)}) to Firestore ledger.`
        : `Synced settlement ${record.paymentId} to Firestore ledger.`
    );
  };

  const syncTokenizedAssetToFirestore = async (asset: TokenizedFundAsset) => {
    const path = `tokenizedFundAssets/${asset.tokenId}`;
    try {
      await setDoc(doc(db, 'tokenizedFundAssets', asset.tokenId), asset);
      setTreasuryNotice(
        `Tokenized ${asset.symbol} ($${formatUsdc(asset.mintedSupplyTokens)}) ${
          asset.status === 'INGESTED_WALLETCONNECT'
            ? `ingested into WalletConnect (${asset.caip19AssetId})`
            : 'minted (pending WalletConnect ingest)'
        } & synced to Firestore.`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const handleConfirmPayment = async () => {
    if (!optionsResponse?.paymentId || !selectedOptionId || signatures.length === 0) return;
    setIsConfirming(true);
    setError(null);
    setFirestoreNotice(null);
    try {
      const currentOpt = optionsResponse.options.find((o) => o.id === selectedOptionId);
      const res = await fetch('/api/walletkit-pay/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentId: optionsResponse.paymentId,
          optionId: selectedOptionId,
          data: signatures,
          collectedData: [{ id: 'principal_email', value: 'neilbalog07@gmail.com' }],
          vaultId: selectedVaultId,
          neoxzSplitPct,
          tokenId: currentOpt?.tokenId || selectedTokenId || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(handlePaymentError(json.errorCode, json.error || `HTTP ${res.status}`));
      }
      const confirmation = json.confirmation as ConfirmPaymentResponse;
      setConfirmResult(confirmation);
      const nextState = json.state as WalletPayStateResponse;
      setState(nextState);

      const confirmedRecord = nextState.transactions.find((t) => t.paymentId === confirmation.paymentId);
      if (confirmedRecord) {
        await syncTransactionToFirestore(
          confirmedRecord,
          confirmation.allocation,
          confirmation.tokenizedAssetUsed
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment confirmation failed.');
    } finally {
      setIsConfirming(false);
    }
  };

  const handleTransferVaults = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsRebalancing(true);
    setError(null);
    setTreasuryNotice(null);
    try {
      const amount = Number(rebalanceAmount);
      const res = await fetch('/api/walletkit-pay/vaults/transfer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fromVaultId,
          toVaultId,
          amountUsdc: amount,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(handlePaymentError(json.errorCode, json.error || `HTTP ${res.status}`));
      }
      setState(json.state as WalletPayStateResponse);
      setTreasuryNotice(
        `Rebalanced $${formatUsdc(amount)} USDC from ${json.transfer.fromVault.label} -> ${json.transfer.toVault.label}.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Inter-vault transfer failed.');
    } finally {
      setIsRebalancing(false);
    }
  };

  const handleMintAndIngestToken = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsMinting(true);
    setError(null);
    setTreasuryNotice(null);
    try {
      const amountUsd = Number(mintAmountUsd);
      const res = await fetch('/api/walletkit-pay/tokens/mint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          vaultId: mintVaultId,
          amountUsd,
          symbol: mintSymbol.trim() || DEFAULT_SYMBOL_BY_VAULT[mintVaultId],
          chainId: mintChainId,
          autoIngest: mintAutoIngest,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(handlePaymentError(json.errorCode, json.error || `HTTP ${res.status}`));
      }
      const mintedToken = json.token as TokenizedFundAsset;
      setState(json.state as WalletPayStateResponse);
      await syncTokenizedAssetToFirestore(mintedToken);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Fund tokenization failed.');
    } finally {
      setIsMinting(false);
    }
  };

  const handleIngestExistingToken = async (tokenId: string) => {
    setIngestingTokenId(tokenId);
    setError(null);
    setTreasuryNotice(null);
    try {
      const res = await fetch('/api/walletkit-pay/tokens/ingest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tokenId }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(handlePaymentError(json.errorCode, json.error || `HTTP ${res.status}`));
      }
      const ingested = json.token as TokenizedFundAsset;
      setState(json.state as WalletPayStateResponse);
      await syncTokenizedAssetToFirestore(ingested);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'WalletConnect token ingestion failed.');
    } finally {
      setIngestingTokenId(null);
    }
  };

  const handleCollaborate = async () => {
    if (!collabPrompt.trim()) return;
    setIsCollaborating(true);
    setCollabError(null);
    try {
      const res = await fetch('/api/walletkit-pay/collaborate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: collabPrompt.trim(),
          vaultId: selectedVaultId,
          targetChainId: collabChainId,
          paymentId: optionsResponse?.paymentId || 'unattached',
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || `HTTP ${res.status}`);
      }
      setLatestCollab(json.collaboration as WalletPayCollaborationRecord);
      setState(json.state as WalletPayStateResponse);
    } catch (err) {
      setCollabError(
        err instanceof Error ? err.message : 'Gemini 4 Hydrogen treasury collaboration failed.'
      );
    } finally {
      setIsCollaborating(false);
    }
  };

  const handleApplyRecommendation = (collab: WalletPayCollaborationRecord) => {
    const recVault = state?.vaults.find((v) => v.vaultId === collab.recommendedVaultId);
    setSelectedVaultId(collab.recommendedVaultId);
    setSelectedTokenId('');
    setNeoxzSplitPct(collab.neoxzSharePct);
    if (recVault && recVault.caip10Accounts.length > 0) {
      setAccountsText(recVault.caip10Accounts.join('\n'));
    }
    setTreasuryNotice(
      `Applied Gemini 4 Hydrogen recommendation: ${collab.recommendedVaultId} (${collab.neoxzSharePct}% NEOXZ / ${collab.founderSharePct}% Founder on ${collab.recommendedChainId}).`
    );
    setActiveView('orchestrator');
  };

  const selectedOption: PaymentOption | undefined = optionsResponse?.options.find(
    (o) => o.id === selectedOptionId
  );

  const activeEntryMeta =
    ENTRY_POINT_OPTIONS.find((e) => e.id === entryPoint) || ENTRY_POINT_OPTIONS[0];
  const activeVault =
    state?.vaults.find((v) => v.vaultId === selectedVaultId) || state?.vaults[0];
  const ingestedTokens = (state?.tokenizedAssets || []).filter(
    (t) => t.status === 'INGESTED_WALLETCONNECT'
  );
  const activeToken = ingestedTokens.find((t) => t.tokenId === selectedTokenId);

  const totalAvailableVaultUsdc = (state?.vaults || []).reduce((acc, v) => acc + v.availableUsdc, 0);
  const totalIngestedTokenUsd = ingestedTokens.reduce(
    (acc, t) => acc + t.ingestedWalletConnectBalance,
    0
  );
  const totalSettledUsdc = (state?.vaults || []).reduce((acc, v) => acc + v.settledUsdc, 0);

  const previewAmountUsd = parseUriAmountUsd(uriInput);
  const previewNeoxzUsd = Number(((previewAmountUsd * neoxzSplitPct) / 100).toFixed(2));
  const previewFounderUsd = Number((previewAmountUsd - previewNeoxzUsd).toFixed(2));

  if (loading && !state) {
    return (
      <div className="space-y-4">
        <div className="h-24 bg-slate-900 border border-slate-800 rounded-xl animate-pulse" />
        <div className="h-72 bg-slate-900 border border-slate-800 rounded-xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Surface */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-white tracking-tight">
            Reown WalletKit.Pay × NEOXZ &amp; Founder Treasury Console
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Tokenize NEOXZ Corporate &amp; Founder Reserve funds into CAIP-19 WalletConnect assets, orchestrate WalletKit.Pay settlements, and verify Firestore audit logs.
          </p>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mt-2 font-mono tabular-nums">
            <span>{state?.kotlinArtifact || 'com.reown:walletkit:1.4.2'}</span>
            <span aria-hidden="true">·</span>
            <span>WC Project: {state?.walletConnectProjectId || 'neoxz-dss-reown-v1'}</span>
            <span aria-hidden="true">·</span>
            <span>Principal: {state?.enforcedPrincipal || 'neilbalog07@gmail.com'}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 bg-slate-950 p-1 rounded-lg border border-slate-800 shrink-0">
          <button
            type="button"
            onClick={() => setActiveView('orchestrator')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeView === 'orchestrator'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Payment Flow
          </button>
          <button
            type="button"
            onClick={() => setActiveView('treasury')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeView === 'treasury'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            NEOXZ × Founder Treasury ({state?.tokenizedAssets.length ?? 0})
          </button>
          <button
            type="button"
            onClick={() => setActiveView('ledger')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeView === 'ledger'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Settlements ({state?.transactions.length ?? 0})
          </button>
          <button
            type="button"
            onClick={() => setActiveView('kotlin')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeView === 'kotlin'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Kotlin Bridge
          </button>
        </div>
      </div>

      {/* Summary KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-400">Vault + Tokenized WC Liquidity</p>
          <p className="text-2xl font-semibold text-white font-mono tabular-nums mt-1">
            ${formatUsdc(totalAvailableVaultUsdc + totalIngestedTokenUsd)}
          </p>
          <p className="text-[11px] font-mono text-slate-400 mt-1 truncate">
            Vaults ${formatUsdc(totalAvailableVaultUsdc)} · WC ${formatUsdc(totalIngestedTokenUsd)}
          </p>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-400">Active Funding &amp; Split</p>
          <p className="text-lg font-semibold text-emerald-400 font-mono tabular-nums mt-1">
            {neoxzSplitPct}% NEOXZ / {100 - neoxzSplitPct}% Founder
          </p>
          <p className="text-[11px] font-mono text-slate-400 mt-1 truncate">
            {activeToken
              ? `Token: ${activeToken.symbol} (${activeToken.chainName})`
              : activeVault?.label || selectedVaultId}
          </p>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-400">WalletConnect Ingested Assets</p>
          <p className="text-2xl font-semibold text-sky-400 font-mono tabular-nums mt-1">
            {ingestedTokens.length} CAIP-19
          </p>
          <p className="text-[11px] font-mono text-slate-400 mt-1 truncate">
            {state?.transactions.length ?? 0} settled · ${formatUsdc(totalSettledUsdc)} USDC
          </p>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-400">URI Entry &amp; Session Status</p>
          <p className="text-sm font-medium text-white font-mono mt-2 truncate">
            {confirmResult
              ? `Confirmed (${confirmResult.status})`
              : optionsResponse
              ? `Options Ready (${optionsResponse.options.length})`
              : activeEntryMeta.label}
          </p>
          <p className="text-[11px] font-mono text-slate-400 mt-1 truncate">
            {activeEntryMeta.label}
          </p>
        </div>
      </div>

      {error && (
        <div className="bg-rose-950/50 border border-rose-500/40 rounded-xl p-4 flex items-start gap-3 text-sm text-rose-200">
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <p>{error}</p>
        </div>
      )}

      {treasuryNotice && (
        <div className="bg-sky-950/40 border border-sky-500/40 rounded-xl p-4 flex items-center gap-3 text-sm text-sky-200">
          <CheckCircle className="w-4 h-4 text-sky-400 shrink-0" />
          <p>{treasuryNotice}</p>
        </div>
      )}

      {firestoreNotice && (
        <div className="bg-emerald-950/40 border border-emerald-500/40 rounded-xl p-4 flex items-center gap-3 text-sm text-emerald-200">
          <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
          <p>{firestoreNotice}</p>
        </div>
      )}

      {activeView === 'orchestrator' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Left Column: Step 1 & Step 2 */}
          <div className="xl:col-span-6 space-y-6">
            {/* Step 1: Treasury Funding + URI Routing */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold text-white">
                  1. NEOXZ × Founder Funding &amp; URI Dispatch
                </h3>
                <button
                  type="button"
                  onClick={() => handleInspectUri()}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Test Dispatch
                </button>
              </div>

              {/* Vault Selector */}
              <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-lg space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                    <Landmark className="w-3.5 h-3.5 text-emerald-400" />
                    Funding Vault &amp; Tokenized WalletConnect Instrument
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveView('treasury')}
                    className="text-[11px] font-mono text-sky-400 hover:text-sky-300 whitespace-nowrap"
                  >
                    Manage Treasury &amp; Mint →
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(state?.vaults || []).map((vault) => {
                    const isSelected = vault.vaultId === selectedVaultId && !selectedTokenId;
                    return (
                      <button
                        key={vault.vaultId}
                        type="button"
                        onClick={() => handleSelectVault(vault)}
                        className={`text-left p-2.5 rounded-lg border transition-colors ${
                          isSelected
                            ? 'bg-emerald-950/40 border-emerald-500/70 text-white'
                            : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium truncate">{vault.label}</span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] font-mono tabular-nums mt-1 text-slate-400">
                          <span className="text-emerald-400">${formatUsdc(vault.availableUsdc)} USDC</span>
                          <span>
                            {vault.defaultNeoxzSplitPct}/{vault.defaultFounderSplitPct}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Ingested WalletConnect Tokenized Assets Selector */}
                {ingestedTokens.length > 0 && (
                  <div className="pt-2 border-t border-slate-800 space-y-1.5">
                    <p className="text-[11px] text-slate-400 font-mono">
                      Ingested WalletConnect CAIP-19 Tokenized Funds (Pay Directly via ERC-20)
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {ingestedTokens.map((tok) => {
                        const active = selectedTokenId === tok.tokenId;
                        return (
                          <button
                            key={tok.tokenId}
                            type="button"
                            onClick={() => handleSelectTokenizedAsset(tok)}
                            className={`px-2.5 py-1.5 rounded-lg border text-xs font-mono tabular-nums transition-colors flex items-center gap-1.5 ${
                              active
                                ? 'bg-sky-600/25 border-sky-400 text-sky-200'
                                : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                            }`}
                          >
                            <Coins className="w-3 h-3 text-sky-400" />
                            <span>{tok.symbol}</span>
                            <span className="text-slate-400">· ${formatUsdc(tok.ingestedWalletConnectBalance)}</span>
                          </button>
                        );
                      })}
                      {selectedTokenId && (
                        <button
                          type="button"
                          onClick={() => setSelectedTokenId('')}
                          className="px-2 py-1.5 rounded-lg border border-slate-800 text-[11px] font-mono text-slate-400 hover:text-white"
                        >
                          Use USDC Instead
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* NEOXZ vs Founder Split Slider */}
                <div className="pt-2 border-t border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400 flex items-center gap-1.5">
                      <Sliders className="w-3.5 h-3.5 text-sky-400" />
                      NEOXZ Corporate vs. Founder Split
                    </span>
                    <span className="font-mono tabular-nums text-white">
                      NEOXZ {neoxzSplitPct}% (${formatUsdc(previewNeoxzUsd)}) · Founder {100 - neoxzSplitPct}% ($
                      {formatUsdc(previewFounderUsd)})
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={neoxzSplitPct}
                    onChange={(e) => setNeoxzSplitPct(Number(e.target.value))}
                    className="w-full accent-emerald-500 cursor-pointer"
                  />
                </div>
              </div>

              {/* Quick Crypto Pay Link Builder */}
              <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg space-y-2">
                <p className="text-xs font-medium text-slate-300">Quick Crypto Pay Link Builder</p>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <input
                    type="text"
                    value={recipientInput}
                    onChange={(e) => setRecipientInput(e.target.value)}
                    placeholder="Merchant / Vendor Name"
                    className="sm:col-span-6 px-2.5 py-1.5 bg-slate-900 border border-slate-800 rounded text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    value={amountUsdcInput}
                    onChange={(e) => setAmountUsdcInput(e.target.value)}
                    placeholder="USDC Amount"
                    className="sm:col-span-3 px-2.5 py-1.5 bg-slate-900 border border-slate-800 rounded text-xs font-mono tabular-nums text-white focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={handleBuildQuickPayLink}
                    className="sm:col-span-3 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-xs font-medium text-emerald-300 rounded transition-colors whitespace-nowrap"
                  >
                    Build Pay Link
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {ENTRY_POINT_OPTIONS.map((ep) => {
                  const Icon =
                    ep.id === 'onQrCodeScanned'
                      ? QrCode
                      : ep.id === 'onUriPasted'
                      ? ClipboardPaste
                      : ep.id === 'onNewIntent'
                      ? Smartphone
                      : Link2;
                  return (
                    <button
                      key={ep.id}
                      type="button"
                      onClick={() => {
                        setEntryPoint(ep.id);
                        handleInspectUri(uriInput, ep.id);
                      }}
                      className={`px-2.5 py-2 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap overflow-hidden ${
                        entryPoint === ep.id
                          ? 'bg-emerald-600/20 border-emerald-500/60 text-emerald-300'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{ep.id}</span>
                    </button>
                  );
                })}
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1.5">
                  Incoming Payment Link or WalletConnect URI
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={uriInput}
                    onChange={(e) => setUriInput(e.target.value)}
                    className="flex-1 px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-white focus:outline-none focus:border-emerald-500"
                    placeholder="https://pay.walletconnect.com/..."
                  />
                  <button
                    type="button"
                    onClick={() => toggleQrScanner('payment_uri')}
                    aria-pressed={isQrScannerOpen && qrScanMode === 'payment_uri'}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 border ${
                      isQrScannerOpen && qrScanMode === 'payment_uri'
                        ? 'bg-emerald-600 text-white border-emerald-500'
                        : 'bg-emerald-600/20 hover:bg-emerald-600/30 border-emerald-500/50 text-emerald-300'
                    }`}
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>{isQrScannerOpen && qrScanMode === 'payment_uri' ? 'Close Scanner' : 'Scan QR'}</span>
                  </button>
                </div>
                {qrScanFeedback && (
                  <p className="mt-1.5 text-xs font-mono text-emerald-300">{qrScanFeedback}</p>
                )}
                <div className="flex flex-wrap gap-2 mt-2">
                  {state?.sampleLinks.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setUriInput(preset.uri);
                        handleInspectUri(preset.uri, entryPoint);
                      }}
                      className="px-2.5 py-1 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded text-xs text-slate-300 transition-colors whitespace-nowrap"
                    >
                      {preset.kind === 'payment_link' ? 'Pay Link: ' : 'WC Pairing: '}
                      {preset.label.split(' (')[0]}
                    </button>
                  ))}
                </div>
              </div>

              {inspection && (
                <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400 font-mono">WalletKit.Pay.isPaymentLink(uri)</span>
                    <span
                      className={`font-mono font-semibold ${
                        inspection.isPaymentLink ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {String(inspection.isPaymentLink)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 font-mono">{inspection.routeSummary}</p>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1.5 gap-2">
                  <label className="block text-xs text-slate-400">
                    Wallet CAIP-10 Accounts (eip155:1 / 137 / 42161 / 10 / 8453)
                  </label>
                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleQrScanner('wallet_address')}
                      aria-pressed={isQrScannerOpen && qrScanMode === 'wallet_address'}
                      className="inline-flex items-center gap-1 text-[11px] font-mono text-sky-400 hover:text-sky-300 whitespace-nowrap"
                    >
                      <QrCode className="w-3 h-3" />
                      <span>Scan Address QR</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const firstLine = accountsText.split('\n')[0]?.trim() || '';
                        const addr =
                          firstLine.split(':')[2] || '0x81663091965aB42C1F094E18d3790B1C7f420001';
                        setAccountsText(
                          [
                            `eip155:1:${addr}`,
                            `eip155:137:${addr}`,
                            `eip155:42161:${addr}`,
                            `eip155:10:${addr}`,
                            `eip155:8453:${addr}`,
                          ].join('\n')
                        );
                      }}
                      className="text-[11px] font-mono text-emerald-400 hover:text-emerald-300 whitespace-nowrap"
                    >
                      Derive 5 Chains
                    </button>
                  </div>
                </div>
                <textarea
                  rows={4}
                  value={accountsText}
                  onChange={(e) => setAccountsText(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <button
                type="button"
                onClick={handleGetPaymentOptions}
                disabled={isLoadingOptions}
                className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-sm font-medium rounded-lg flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                {isLoadingOptions ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Wallet className="w-4 h-4" />
                )}
                <span>2. Resolve getPaymentOptions(paymentLink, accounts)</span>
              </button>
            </div>

            {/* Step 2: Payment Options */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">
                  2. PaymentOptionsResponse &amp; Chain / Token Selection
                </h3>
                {optionsResponse && (
                  <span className="text-xs font-mono text-slate-400 tabular-nums">
                    {optionsResponse.paymentId}
                  </span>
                )}
              </div>

              {!optionsResponse ? (
                <div className="p-6 bg-slate-950 border border-slate-800 rounded-lg text-center text-xs text-slate-400">
                  Run <span className="font-mono text-slate-300">getPaymentOptions()</span> above to inspect merchant metadata, EVM L2 USDC rails, and ingested WalletConnect CAIP-19 tokenized fund options.
                </div>
              ) : (
                <>
                  <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-white">
                        {optionsResponse.info.merchant.name}
                      </p>
                      <p className="text-xs text-slate-400 font-mono mt-0.5">
                        {optionsResponse.info.merchant.domain} · {optionsResponse.info.merchant.reference}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-base font-semibold text-emerald-400 font-mono tabular-nums">
                        {optionsResponse.info.amount.formatted}
                      </p>
                      <p className="text-xs text-slate-400 font-mono tabular-nums">
                        {formatExpiryTime(optionsResponse.info.expiresAt, nowMs)}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                    {optionsResponse.options.map((opt) => {
                      const active = opt.id === selectedOptionId;
                      const isTokenized = Boolean(opt.tokenId);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setSelectedOptionId(opt.id)}
                          className={`w-full text-left p-3 rounded-lg border transition-colors flex items-center justify-between gap-3 ${
                            active
                              ? isTokenized
                                ? 'bg-sky-950/40 border-sky-400/70'
                                : 'bg-emerald-950/30 border-emerald-500/60'
                              : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-white">
                              {opt.chainName} ({opt.amount.symbol}) ·{' '}
                              {isTokenized
                                ? 'WalletConnect CAIP-19 Token'
                                : opt.collectData
                                ? 'IC Required'
                                : 'Direct Pay'}
                            </p>
                            <p className="text-xs text-slate-400 font-mono truncate mt-0.5">
                              {opt.caip19AssetId ? `${opt.caip19AssetId} · ` : ''}
                              {opt.account} · ETA {opt.etaSeconds}s · Fee {opt.estimatedFeeUsd}
                            </p>
                            {opt.collectData && (
                              <p className="text-[11px] font-mono text-amber-300 mt-1 truncate">
                                IC WebView: {opt.collectData.url}
                              </p>
                            )}
                          </div>
                          <span
                            className={`text-xs font-mono font-semibold tabular-nums shrink-0 ${
                              isTokenized ? 'text-sky-400' : 'text-emerald-400'
                            }`}
                          >
                            {opt.amount.formatted}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {selectedOption?.collectData && (
                    <div className="p-3 bg-amber-950/20 border border-amber-500/30 rounded-lg space-y-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-medium text-amber-300">
                          WebViewDataCollection (collectData.url)
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            setCompletedIcOptions((prev) => ({
                              ...prev,
                              [selectedOption.id]: true,
                            }))
                          }
                          className={`px-2.5 py-1 rounded text-[11px] font-medium whitespace-nowrap ${
                            completedIcOptions[selectedOption.id]
                              ? 'bg-emerald-600/30 text-emerald-300 border border-emerald-500/40'
                              : 'bg-amber-600 hover:bg-amber-500 text-white'
                          }`}
                        >
                          {completedIcOptions[selectedOption.id]
                            ? 'WebView Completed'
                            : 'Complete WebView (onWebViewComplete)'}
                        </button>
                      </div>
                      <p className="font-mono text-slate-300 break-all">
                        {selectedOption.collectData.url}
                      </p>
                      {selectedOption.collectData.schema && (
                        <pre className="font-mono text-[11px] text-slate-400 overflow-x-auto">
                          {selectedOption.collectData.schema}
                        </pre>
                      )}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => handleGetRequiredActions()}
                    disabled={
                      isLoadingActions ||
                      !selectedOptionId ||
                      Boolean(selectedOption?.collectData && !completedIcOptions[selectedOption.id])
                    }
                    className="w-full py-2.5 px-4 bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-sm font-medium rounded-lg flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                  >
                    {isLoadingActions ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <ArrowRight className="w-4 h-4" />
                    )}
                    <span>3. Fetch getRequiredPaymentActions()</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Right Column: Step 3 & Step 4 */}
          <div className="xl:col-span-6 space-y-6">
            {/* Step 3: Required Payment Actions & Signing */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">
                  3. RequiredAction JSON-RPC Signing
                </h3>
                {selectedOption && (
                  <span className="text-xs font-mono text-slate-400">
                    {selectedOption.chainId}
                    {selectedOption.tokenId ? ` · ${selectedOption.amount.symbol}` : ''}
                  </span>
                )}
              </div>

              {requiredActions.length === 0 ? (
                <div className="p-6 bg-slate-950 border border-slate-800 rounded-lg text-center text-xs text-slate-400">
                  Select a payment option and call{' '}
                  <span className="font-mono text-slate-300">getRequiredPaymentActions()</span> to
                  inspect the EIP-712 Permit2 / RPC payload.
                </div>
              ) : (
                <>
                  <div className="space-y-3">
                    {requiredActions.map((act, idx) => (
                      <div
                        key={idx}
                        className="p-3 bg-slate-950 border border-slate-800 rounded-lg space-y-2"
                      >
                        <div className="flex items-center justify-between text-xs font-mono">
                          <span className="text-sky-400">
                            Action #{idx + 1}: {act.walletRpc.method}
                          </span>
                          <span className="text-slate-400">{act.walletRpc.chainId}</span>
                        </div>
                        <pre className="text-[11px] font-mono text-slate-300 overflow-x-auto max-h-40 whitespace-pre-wrap break-all">
                          {act.walletRpc.params}
                        </pre>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => handleSignRequiredActions('sovereign')}
                      disabled={isSigning}
                      className="py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-white text-xs font-medium rounded-lg flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                    >
                      <KeyRound className="w-4 h-4 text-emerald-400" />
                      <span>Sign with Sovereign DSS Key</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSignRequiredActions('wallet')}
                      disabled={isSigning}
                      className="py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-white text-xs font-medium rounded-lg flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                    >
                      <Wallet className="w-4 h-4 text-sky-400" />
                      <span>Sign with Browser Wallet</span>
                    </button>
                  </div>

                  {signatures.length > 0 && (
                    <div className="p-3 bg-emerald-950/30 border border-emerald-500/40 rounded-lg space-y-1">
                      <p className="text-xs font-medium text-emerald-300">
                        Signed Payloads Ready ({signatures.length}/{requiredActions.length})
                      </p>
                      <p className="text-[11px] font-mono text-slate-300 break-all">
                        {signatures[0]}
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Step 4: Confirm Payment */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">
                  4. confirmPayment() &amp; Final Settlement
                </h3>
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
              </div>

              <button
                type="button"
                onClick={handleConfirmPayment}
                disabled={isConfirming || signatures.length === 0 || !optionsResponse}
                className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-sm font-medium rounded-lg flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                {isConfirming ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <CreditCard className="w-4 h-4" />
                )}
                <span>Execute WalletKit.Pay.confirmPayment()</span>
              </button>

              {confirmResult && (
                <div className="p-4 bg-slate-950 border border-emerald-500/40 rounded-lg space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">PaymentStatus</span>
                    <span className="font-mono font-semibold text-emerald-400">
                      {confirmResult.status} (isFinal: {String(confirmResult.isFinal)})
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400">PaymentResultInfo.txId</span>
                    <span className="font-mono text-slate-200 truncate max-w-[280px]">
                      {confirmResult.resultInfo?.txId || confirmResult.txHash}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400">Option Amount</span>
                    <span className="font-mono text-emerald-300">
                      {confirmResult.resultInfo?.optionAmount?.formatted ||
                        selectedOption?.amount.formatted}
                    </span>
                  </div>
                  {confirmResult.tokenizedAssetUsed && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-400">WalletConnect Token Used</span>
                      <span className="font-mono text-sky-300 truncate max-w-[280px]">
                        {confirmResult.tokenizedAssetUsed.caip19AssetId}
                      </span>
                    </div>
                  )}
                  {confirmResult.allocation && (
                    <>
                      <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
                        <span className="text-slate-400">Source Vault</span>
                        <span className="font-mono text-slate-200 truncate max-w-[280px]">
                          {confirmResult.allocation.vaultLabel}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-400">NEOXZ / Founder Co-Allocation</span>
                        <span className="font-mono tabular-nums text-emerald-300">
                          NEOXZ ${formatUsdc(confirmResult.allocation.neoxzShareUsdc)} · Founder $
                          {formatUsdc(confirmResult.allocation.founderShareUsdc)}
                        </span>
                      </div>
                    </>
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400">DSS Checksum</span>
                    <span className="font-mono text-slate-300 truncate max-w-[280px]">
                      {confirmResult.sovereignChecksum}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Settled At</span>
                    <span className="font-mono tabular-nums text-slate-300">
                      {confirmResult.settledAt}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeView === 'treasury' && (
        <div className="space-y-6">
          {/* Section A: Fund Tokenization & WalletConnect CAIP-19 Ingestion */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            <form
              onSubmit={handleMintAndIngestToken}
              className="xl:col-span-5 bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Coins className="w-4 h-4 text-sky-400" />
                  Tokenize Vault Funds &amp; Ingest to WalletConnect
                </h3>
                <span className="text-[11px] font-mono text-slate-400">ERC-20 / CAIP-19</span>
              </div>
              <p className="text-xs text-slate-400">
                Convert NEOXZ Corporate or Founder Reserve liquidity into redeemable ERC-20 / CAIP-19 tokens and ingest directly into Reown WalletConnect ({state?.walletConnectProjectId || 'neoxz-dss-reown-v1'}).
              </p>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Source Treasury Vault</label>
                <select
                  value={mintVaultId}
                  onChange={(e) => {
                    const nextVault = e.target.value as FundPoolSourceId;
                    setMintVaultId(nextVault);
                    setMintSymbol(DEFAULT_SYMBOL_BY_VAULT[nextVault]);
                  }}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-sky-500"
                >
                  {(state?.vaults || []).map((v) => (
                    <option key={v.vaultId} value={v.vaultId}>
                      {v.label} (${formatUsdc(v.availableUsdc)} available)
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Amount to Tokenize (USD)</label>
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    value={mintAmountUsd}
                    onChange={(e) => setMintAmountUsd(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono tabular-nums text-white focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Token Ticker</label>
                  <input
                    type="text"
                    maxLength={16}
                    value={mintSymbol}
                    onChange={(e) => setMintSymbol(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-white focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Target EVM L2 Chain</label>
                <select
                  value={mintChainId}
                  onChange={(e) => setMintChainId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-white focus:outline-none focus:border-sky-500"
                >
                  {CHAIN_SELECT_OPTIONS.map((ch) => (
                    <option key={ch.chainId} value={ch.chainId}>
                      {ch.label}
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={mintAutoIngest}
                  onChange={(e) => setMintAutoIngest(e.target.checked)}
                  className="rounded border-slate-700 bg-slate-950 text-emerald-500 focus:ring-0"
                />
                <span>Auto-ingest CAIP-19 token into WalletKit.Pay platform immediately</span>
              </label>

              <button
                type="submit"
                disabled={isMinting}
                className="w-full py-2.5 px-4 bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-xs font-medium rounded-lg flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                {isMinting ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Coins className="w-3.5 h-3.5" />
                )}
                <span>Mint &amp; Ingest Tokenized Fund</span>
              </button>
            </form>

            {/* Ingested WalletConnect Tokenized Assets Registry */}
            <div className="xl:col-span-7 bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-white">
                  Ingested WalletConnect Tokenized Fund Assets
                </h3>
                <span className="text-xs font-mono text-slate-400 tabular-nums">
                  {state?.tokenizedAssets.length ?? 0} assets · Project {state?.walletConnectProjectId || 'neoxz-dss-reown-v1'}
                </span>
              </div>

              <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                {(state?.tokenizedAssets || []).map((asset) => {
                  const isIngested = asset.status === 'INGESTED_WALLETCONNECT';
                  return (
                    <div
                      key={asset.tokenId}
                      className="p-3.5 bg-slate-950 border border-slate-800 rounded-lg space-y-2"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-white font-mono">
                              {asset.symbol}
                            </span>
                            <span className="text-xs text-slate-400">· {asset.name}</span>
                          </div>
                          <p className="text-[11px] font-mono text-slate-400 mt-0.5 break-all">
                            CAIP-19: {asset.caip19AssetId}
                          </p>
                        </div>
                        <div className="text-left sm:text-right shrink-0">
                          <p className="text-sm font-semibold text-sky-400 font-mono tabular-nums">
                            ${formatUsdc(asset.ingestedWalletConnectBalance)} WC Active
                          </p>
                          <p className="text-[11px] font-mono text-slate-400 tabular-nums">
                            Minted: ${formatUsdc(asset.mintedSupplyTokens)} ·{' '}
                            <span className={isIngested ? 'text-emerald-400' : 'text-amber-400'}>
                              {isIngested ? 'INGESTED' : 'PENDING INGEST'}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80 text-[11px] font-mono text-slate-400">
                        <span>
                          {asset.sourceVaultLabel} · NEOXZ {asset.neoxzBackingPct}% / Founder {asset.founderBackingPct}%
                        </span>
                        <div className="flex items-center gap-2">
                          {!isIngested && (
                            <button
                              type="button"
                              disabled={ingestingTokenId === asset.tokenId}
                              onClick={() => handleIngestExistingToken(asset.tokenId)}
                              className="px-2.5 py-1 bg-amber-600 hover:bg-amber-500 text-white rounded text-[11px] font-sans font-medium"
                            >
                              {ingestingTokenId === asset.tokenId ? 'Ingesting...' : 'Ingest to WalletConnect'}
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={!isIngested}
                            onClick={() => handleSelectTokenizedAsset(asset, true)}
                            className="px-2.5 py-1 bg-emerald-600/20 hover:bg-emerald-600/30 disabled:opacity-40 border border-emerald-500/40 text-emerald-300 rounded text-[11px] font-sans font-medium"
                          >
                            Use in WalletKit.Pay →
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Section B: Treasury Vault Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {(state?.vaults || []).map((vault) => (
              <div
                key={vault.vaultId}
                className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono text-sky-400 truncate">{vault.vaultId}</span>
                    <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                      {vault.defaultNeoxzSplitPct}/{vault.defaultFounderSplitPct}
                    </span>
                  </div>
                  <h4 className="text-sm font-semibold text-white leading-snug">{vault.label}</h4>
                  <p className="text-xs text-slate-400">{vault.ownerEntity}</p>
                  <p className="text-[11px] font-mono text-slate-500 truncate">{vault.linkedRail}</p>
                </div>

                <div className="pt-2 border-t border-slate-800 space-y-2">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs text-slate-400">Available</span>
                    <span className="text-base font-semibold text-emerald-400 font-mono tabular-nums">
                      ${formatUsdc(vault.availableUsdc)}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="text-slate-500">Settled Cumulative</span>
                    <span className="font-mono tabular-nums text-slate-300">
                      ${formatUsdc(vault.settledUsdc)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSelectVault(vault, true)}
                    className="w-full py-1.5 px-3 bg-slate-800 hover:bg-slate-700 text-xs font-medium text-white rounded-lg transition-colors"
                  >
                    Use Vault in Pay Flow
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Section C: Inter-Vault Rebalancing & Gemini 4 Hydrogen Collaboration */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            <form
              onSubmit={handleTransferVaults}
              className="xl:col-span-5 bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <ArrowLeftRight className="w-4 h-4 text-emerald-400" />
                  Inter-Vault USDC Rebalancing
                </h3>
                <span className="text-[11px] font-mono text-slate-400">Instant Internal Rail</span>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Source Vault</label>
                <select
                  value={fromVaultId}
                  onChange={(e) => setFromVaultId(e.target.value as FundPoolSourceId)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-emerald-500"
                >
                  {(state?.vaults || []).map((v) => (
                    <option key={v.vaultId} value={v.vaultId}>
                      {v.label} (${formatUsdc(v.availableUsdc)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Destination Vault</label>
                <select
                  value={toVaultId}
                  onChange={(e) => setToVaultId(e.target.value as FundPoolSourceId)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-emerald-500"
                >
                  {(state?.vaults || []).map((v) => (
                    <option key={v.vaultId} value={v.vaultId}>
                      {v.label} (${formatUsdc(v.availableUsdc)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Transfer Amount (USDC)</label>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  value={rebalanceAmount}
                  onChange={(e) => setRebalanceAmount(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono tabular-nums text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <button
                type="submit"
                disabled={isRebalancing}
                className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-medium rounded-lg flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                {isRebalancing ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                )}
                <span>Execute Rebalance</span>
              </button>
            </form>

            {/* Gemini 4 Hydrogen Treasury Collaboration */}
            <div className="xl:col-span-7 bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-sky-400" />
                  Gemini 4 Hydrogen × NEOXZ &amp; Founder Treasury Collaboration
                </h3>
                <span className="text-[11px] font-mono text-slate-400">gemini-4-hydrogen</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <div className="sm:col-span-8">
                  <input
                    type="text"
                    value={collabPrompt}
                    onChange={(e) => setCollabPrompt(e.target.value)}
                    placeholder="Ask Gemini 4 Hydrogen for NEOXZ / Founder fund split & L2 chain routing..."
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div className="sm:col-span-4">
                  <select
                    value={collabChainId}
                    onChange={(e) => setCollabChainId(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-white focus:outline-none focus:border-sky-500"
                  >
                    {CHAIN_SELECT_OPTIONS.map((ch) => (
                      <option key={ch.chainId} value={ch.chainId}>
                        {ch.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCollaborate}
                disabled={isCollaborating}
                className="w-full py-2 px-4 bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-xs font-medium rounded-lg flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                {isCollaborating ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>Collaborate on Split, Tokenization &amp; Routing</span>
              </button>

              {collabError && (
                <div className="p-3 bg-rose-950/40 border border-rose-500/40 rounded-lg text-xs text-rose-200 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>{collabError}</span>
                </div>
              )}

              {latestCollab && (
                <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-lg space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-sky-400">
                      Recommended: {latestCollab.recommendedVaultId} · {latestCollab.neoxzSharePct}% NEOXZ /{' '}
                      {latestCollab.founderSharePct}% Founder · {latestCollab.recommendedChainId}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleApplyRecommendation(latestCollab)}
                      className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-[11px] font-medium whitespace-nowrap"
                    >
                      Apply Recommended Vault &amp; Split
                    </button>
                  </div>
                  <p className="text-slate-200 leading-relaxed">{latestCollab.summary}</p>
                  <p className="font-mono text-[11px] text-slate-400">
                    Signing Strategy: {latestCollab.signingStrategy}
                  </p>
                  {latestCollab.complianceChecklist.length > 0 && (
                    <ul className="list-disc list-inside space-y-0.5 text-[11px] text-slate-300">
                      {latestCollab.complianceChecklist.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Section D: Co-Allocation Settlement Ledger */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">
                NEOXZ × Founder Co-Allocation Settlement Ledger
              </h3>
              <span className="text-xs font-mono text-slate-400">
                Firestore Collection: founderFundAllocations
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-xs text-slate-400 bg-slate-950/60">
                    <th className="py-3 px-4 font-medium">Allocation ID</th>
                    <th className="py-3 px-4 font-medium">Vault / Instrument</th>
                    <th className="py-3 px-4 font-medium">Merchant</th>
                    <th className="py-3 px-4 font-medium text-right">Total USDC</th>
                    <th className="py-3 px-4 font-medium text-right">NEOXZ Share</th>
                    <th className="py-3 px-4 font-medium text-right">Founder Share</th>
                    <th className="py-3 px-4 font-medium text-right">Settled</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 text-xs">
                  {(state?.allocations || []).map((alloc) => (
                    <tr key={alloc.allocId} className="hover:bg-slate-800/30">
                      <td className="py-3 px-4 font-mono text-white">{alloc.allocId}</td>
                      <td className="py-3 px-4 text-slate-300">{alloc.vaultLabel}</td>
                      <td className="py-3 px-4 text-slate-300">{alloc.merchantName}</td>
                      <td className="py-3 px-4 font-mono tabular-nums text-right text-white font-medium">
                        ${formatUsdc(alloc.totalUsdc)}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-right text-emerald-400">
                        ${formatUsdc(alloc.neoxzShareUsdc)}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-right text-sky-400">
                        ${formatUsdc(alloc.founderShareUsdc)}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-right text-slate-400">
                        {new Date(alloc.settledAt).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeView === 'ledger' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">
              WalletKit.Pay Settlement Audit Ledger
            </h3>
            <button
              type="button"
              onClick={loadState}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 rounded-lg flex items-center gap-1.5 whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh</span>
            </button>
          </div>

          {!state?.transactions || state.transactions.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-400">
              No confirmed WalletKit.Pay settlements yet. Run the payment flow to record a confirmed transaction.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-xs text-slate-400 bg-slate-950/60">
                    <th className="py-3 px-4 font-medium">Payment ID</th>
                    <th className="py-3 px-4 font-medium">Merchant</th>
                    <th className="py-3 px-4 font-medium">Chain</th>
                    <th className="py-3 px-4 font-medium text-right">Amount</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium">Tx Hash</th>
                    <th className="py-3 px-4 font-medium text-right">Confirmed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 text-xs">
                  {state.transactions.map((txn) => (
                    <tr key={txn.paymentId} className="hover:bg-slate-800/30">
                      <td className="py-3 px-4 font-mono text-white">{txn.paymentId}</td>
                      <td className="py-3 px-4 text-slate-300">{txn.merchantName}</td>
                      <td className="py-3 px-4 font-mono text-slate-400">{txn.chainId}</td>
                      <td className="py-3 px-4 font-mono tabular-nums text-right text-emerald-400 font-medium">
                        {txn.amountFormatted}
                      </td>
                      <td className="py-3 px-4 font-mono text-emerald-400">{txn.status}</td>
                      <td className="py-3 px-4 font-mono text-slate-400 max-w-[180px] truncate">
                        {txn.txHash}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-right text-slate-400">
                        {new Date(txn.confirmedAt).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeView === 'kotlin' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Code2 className="w-4 h-4 text-emerald-400" />
              <h3 className="text-sm font-semibold text-white">
                Android Kotlin WalletKit.Pay Bridge &amp; URI Router
              </h3>
            </div>
            <button
              type="button"
              onClick={() => copyText(state?.kotlinSource || '', 'kotlin')}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 rounded-lg flex items-center gap-1.5 whitespace-nowrap"
            >
              {copiedKey === 'kotlin' ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedKey === 'kotlin' ? 'Copied' : 'Copy Kotlin'}</span>
            </button>
          </div>
          <pre className="p-4 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 overflow-x-auto leading-relaxed">
            {state?.kotlinSource || ''}
          </pre>
        </div>
      )}

      <QrCameraScannerModal
        isOpen={isQrScannerOpen}
        initialTargetMode={qrScanMode}
        onClose={() => setIsQrScannerOpen(false)}
        onDecoded={handleQrDecoded}
      />
    </div>
  );
};

export default WalletKitPayTab;
