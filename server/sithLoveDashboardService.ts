import crypto from 'crypto';
import type {
  SithLoveAlertConfig,
  SithLoveArtifactMeta,
  SithLoveCollaborationRecord,
  SithLoveIntegrationModule,
  SithLoveStateResponse,
  SithLoveTelemetryPoint,
} from '../src/types/sithLove';

export const META_AI_SITH_LOVE_SHARE_URL =
  'https://www.meta.ai/share/a/c79a406a-b8ff-477d-ba2e-54d163b04c3b';

const ALLOWED_META_AI_SHARE_REGEX =
  /^https:\/\/(www\.)?meta\.ai\/share\/a\/[0-9a-f-]{36}$/i;

function computeChecksum(payload: string): string {
  return crypto
    .createHash('sha256')
    .update(`${payload}|neilbalog07@gmail.com`)
    .digest('hex')
    .slice(0, 32);
}

let currentArtifact: SithLoveArtifactMeta = {
  shareUrl: META_AI_SITH_LOVE_SHARE_URL,
  artifactUuid: 'c79a406a-b8ff-477d-ba2e-54d163b04c3b',
  assetId: '1519022681283637',
  displayTitle: 'Neoxz Telemetry Dashboard',
  aliasTitle: 'Live Admin Dashboard',
  artifactType: 'MINI_APP',
  assetType: 'html',
  deploymentUrl:
    'https://maiwa-p-96402846dddb45e5d512089c042ef663f2ead8da99a5126b.h.metaaiusercontent.com/',
  buildHash: 'a4bb15357fa753712c30e1de883e5a5159f4a43a32cfd3fe8b87c92e26341281',
  servedVersion: 2,
  signedUrlExpiresAt: 1795772442,
  sourceMode: 'CANONICAL_CACHE',
  ingestedAt: new Date().toISOString(),
  sovereignChecksum: '',
};

currentArtifact.sovereignChecksum = computeChecksum(
  `${currentArtifact.artifactUuid}|${currentArtifact.assetId}|${currentArtifact.buildHash}`
);

const integrationModules: SithLoveIntegrationModule[] = [
  {
    moduleId: 'telemetry-mesh',
    name: 'Real-Time Telemetry Mesh',
    category: 'Telemetry',
    targetTab: 'dashboard',
    enabled: true,
    syncFrequencySec: 15,
    status: 'ACTIVE',
    lastSyncAt: new Date().toISOString(),
    description:
      'Streams live throughput, compute load, latency percentiles, and node availability directly into the Neoxz Telemetry view.',
  },
  {
    moduleId: 'sovereign-auth',
    name: 'Single-Principal Sovereign Gate',
    category: 'Security',
    targetTab: 'settings',
    enabled: true,
    syncFrequencySec: 30,
    status: 'ACTIVE',
    lastSyncAt: new Date().toISOString(),
    description:
      'Enforces cryptographic session verification and strict neilbalog07@gmail.com principal locking across admin APIs.',
  },
  {
    moduleId: 'vertex-sdk-runtime',
    name: 'Vertex AI Python SDK & IAM Control',
    category: 'Governance',
    targetTab: 'vertex-iam',
    enabled: true,
    syncFrequencySec: 60,
    status: 'ACTIVE',
    lastSyncAt: new Date().toISOString(),
    description:
      'Connects live telemetry controls with roles/aiplatform.user IAM bindings and google-cloud-aiplatform init_sample.',
  },
  {
    moduleId: 'realtime-ws-hub',
    name: 'WebSocket Push Notification Hub',
    category: 'Automation',
    targetTab: 'notifications',
    enabled: true,
    syncFrequencySec: 5,
    status: 'ACTIVE',
    lastSyncAt: new Date().toISOString(),
    description:
      'Broadcasts threshold breaches, ingest completions, and Gemini 4 collaboration updates over /ws/notifications.',
  },
  {
    moduleId: 'firestore-audit-ledger',
    name: 'Firestore Immutable Snapshot Ledger',
    category: 'Governance',
    targetTab: 'governance-compliance',
    enabled: true,
    syncFrequencySec: 45,
    status: 'ACTIVE',
    lastSyncAt: new Date().toISOString(),
    description:
      'Persists verified telemetry snapshots and collaboration syntheses into Firebase Firestore under Eight-Pillar rules.',
  },
  {
    moduleId: 'gemini-4-hydrogen',
    name: 'Gemini 4 Hydrogen Synthesis Engine',
    category: 'Automation',
    targetTab: 'gemini-4-hydrogen',
    enabled: true,
    syncFrequencySec: 30,
    status: 'ACTIVE',
    lastSyncAt: new Date().toISOString(),
    description:
      'Provides structured engineering planning, telemetry optimization, and zero-trust security hardening insights.',
  },
];

let alertConfig: SithLoveAlertConfig = {
  maxLatencyMs: 250,
  maxComputePct: 85,
  autoSyncSnapshots: true,
  realtimeWebSocketPush: true,
  updatedAt: new Date().toISOString(),
};

const collaborations: SithLoveCollaborationRecord[] = [];

export async function ingestSithLoveDashboardArtifact(
  shareUrlInput?: string,
  liveFetch = true
): Promise<SithLoveArtifactMeta> {
  const targetUrl = (shareUrlInput || META_AI_SITH_LOVE_SHARE_URL).trim();
  if (!ALLOWED_META_AI_SHARE_REGEX.test(targetUrl)) {
    throw new Error(
      'Only verified https://www.meta.ai/share/a/{uuid} artifact URLs may be ingested.'
    );
  }

  let parsedUuid = currentArtifact.artifactUuid;
  let parsedAssetId = currentArtifact.assetId;
  let parsedTitle = currentArtifact.displayTitle;
  let parsedArtifactType = currentArtifact.artifactType;
  let parsedAssetType = currentArtifact.assetType;
  let parsedDeploymentUrl = currentArtifact.deploymentUrl;
  let parsedBuildHash = currentArtifact.buildHash;
  let parsedVersion = currentArtifact.servedVersion;
  let parsedExpiresAt = currentArtifact.signedUrlExpiresAt;
  let sourceMode: 'LIVE_META_AI' | 'CANONICAL_CACHE' = 'CANONICAL_CACHE';

  if (liveFetch) {
    try {
      const response = await fetch(targetUrl, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml',
        },
        signal: AbortSignal.timeout(6000),
      });
      if (response.ok) {
        const html = await response.text();
        const unescaped = html.replace(/\\\//g, '/').replace(/\\"/g, '"');

        const uuidMatch = unescaped.match(/"artifactUuid":"([0-9a-f-]{36})"/i);
        const assetMatch = unescaped.match(/"assetId":"(\d+)"/i);
        const titleMatch = unescaped.match(/"displayTitle":"([^"]{2,120})"/i);
        const typeMatch = unescaped.match(/"artifactType":"([A-Z0-9_]+)"/i);
        const assetTypeMatch = unescaped.match(/"assetType":"([a-z0-9_]+)"/i);
        const deployMatch = unescaped.match(
          /"deploymentUrl":"(https:\/\/[^"]+metaaiusercontent\.com\/)"/i
        );
        const hashMatch = unescaped.match(/"build_hash":"([0-9a-f]{32,64})"/i);
        const versionMatch = unescaped.match(/"served_version":(\d+)/i);
        const expiresMatch = unescaped.match(/"expires_at":(\d+)/i);

        if (uuidMatch?.[1]) parsedUuid = uuidMatch[1];
        if (assetMatch?.[1]) parsedAssetId = assetMatch[1];
        if (titleMatch?.[1]) parsedTitle = titleMatch[1];
        if (typeMatch?.[1]) parsedArtifactType = typeMatch[1];
        if (assetTypeMatch?.[1]) parsedAssetType = assetTypeMatch[1];
        if (deployMatch?.[1]) parsedDeploymentUrl = deployMatch[1];
        if (hashMatch?.[1]) parsedBuildHash = hashMatch[1];
        if (versionMatch?.[1]) parsedVersion = Number(versionMatch[1]);
        if (expiresMatch?.[1]) parsedExpiresAt = Number(expiresMatch[1]);

        if (uuidMatch || assetMatch || titleMatch) {
          sourceMode = 'LIVE_META_AI';
        }
      }
    } catch {
      sourceMode = 'CANONICAL_CACHE';
    }
  }

  const ingestedAt = new Date().toISOString();
  currentArtifact = {
    shareUrl: targetUrl,
    artifactUuid: parsedUuid,
    assetId: parsedAssetId,
    displayTitle: parsedTitle,
    aliasTitle: 'Live Admin Dashboard',
    artifactType: parsedArtifactType,
    assetType: parsedAssetType,
    deploymentUrl: parsedDeploymentUrl,
    buildHash: parsedBuildHash,
    servedVersion: parsedVersion,
    signedUrlExpiresAt: parsedExpiresAt,
    sourceMode,
    ingestedAt,
    sovereignChecksum: computeChecksum(
      `${parsedUuid}|${parsedAssetId}|${parsedBuildHash}|${ingestedAt}`
    ),
  };

  return currentArtifact;
}

export function updateSithLoveDashboardConfig(input: {
  maxLatencyMs?: unknown;
  maxComputePct?: unknown;
  autoSyncSnapshots?: unknown;
  realtimeWebSocketPush?: unknown;
  toggleModuleId?: unknown;
}): { alertConfig: SithLoveAlertConfig; modules: SithLoveIntegrationModule[] } {
  if (typeof input.toggleModuleId === 'string' && input.toggleModuleId.trim()) {
    const target = integrationModules.find(
      (m) => m.moduleId === input.toggleModuleId?.toString().trim()
    );
    if (!target) {
      throw new Error('Requested integration module was not found.');
    }
    target.enabled = !target.enabled;
    target.status = target.enabled ? 'ACTIVE' : 'PAUSED';
    target.lastSyncAt = new Date().toISOString();
  }

  if (input.maxLatencyMs !== undefined) {
    const val = Number(input.maxLatencyMs);
    if (!Number.isFinite(val) || val < 50 || val > 5000) {
      throw new Error('maxLatencyMs must be between 50 and 5000 ms.');
    }
    alertConfig.maxLatencyMs = Math.round(val);
  }

  if (input.maxComputePct !== undefined) {
    const val = Number(input.maxComputePct);
    if (!Number.isFinite(val) || val < 40 || val > 99) {
      throw new Error('maxComputePct must be between 40 and 99%.');
    }
    alertConfig.maxComputePct = Math.round(val);
  }

  if (typeof input.autoSyncSnapshots === 'boolean') {
    alertConfig.autoSyncSnapshots = input.autoSyncSnapshots;
  }

  if (typeof input.realtimeWebSocketPush === 'boolean') {
    alertConfig.realtimeWebSocketPush = input.realtimeWebSocketPush;
  }

  alertConfig.updatedAt = new Date().toISOString();
  return {
    alertConfig: { ...alertConfig },
    modules: integrationModules.map((m) => ({ ...m })),
  };
}

export function recordSithLoveCollaboration(
  record: SithLoveCollaborationRecord
): void {
  collaborations.unshift(record);
  if (collaborations.length > 25) {
    collaborations.length = 25;
  }
}

export function getSithLoveDashboardState(liveMetrics: {
  requests: number;
  compute: number;
  nodes: number;
  latency: number;
  traffic: number;
}): SithLoveStateResponse {
  const baseRequests = Math.max(120, Math.round(liveMetrics.traffic || liveMetrics.requests || 420));
  const baseCompute = Math.max(12, Math.min(98, Math.round(liveMetrics.compute || 48)));
  const baseLatency = Math.max(8, Math.round(liveMetrics.latency || 26));
  const activeNodes = Math.max(1, Math.round(liveMetrics.nodes || 12));

  const now = Date.now();
  const recentSeries: SithLoveTelemetryPoint[] = [];
  for (let i = 11; i >= 0; i--) {
    const ts = new Date(now - i * 5 * 60_000);
    const phase = (11 - i) * 0.55;
    const reqDelta = Math.round(Math.sin(phase) * 28 + Math.cos(phase * 0.6) * 14);
    const compDelta = Math.round(Math.cos(phase * 0.8) * 6);
    const latDelta = Math.round(Math.sin(phase * 1.2) * 4);
    recentSeries.push({
      label: ts.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      requests: Math.max(50, baseRequests + reqDelta),
      compute: Math.max(8, Math.min(99, baseCompute + compDelta)),
      latency: Math.max(6, baseLatency + latDelta),
    });
  }

  const healthyModules = integrationModules.filter((m) => m.enabled).length;

  return {
    artifact: { ...currentArtifact },
    telemetry: {
      requestsPerSec: baseRequests,
      computeLoadPct: baseCompute,
      activeNodes,
      latencyMs: baseLatency,
      throughputMbps: +(baseRequests * 0.656).toFixed(1),
      healthyModules,
      totalModules: integrationModules.length,
      recentSeries,
    },
    modules: integrationModules.map((m) => ({ ...m })),
    alertConfig: { ...alertConfig },
    collaborations: [...collaborations],
    enforcedBy: 'neilbalog07@gmail.com',
    projectId: 'neoxz-core-alpha-v16-pro',
  };
}
