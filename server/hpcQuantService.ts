import crypto from 'crypto';
import type {
  HpcClusterEconomics,
  HpcClusterSimulationConfig,
  HpcQuantCollaborationRecord,
  HpcQuantDocumentMeta,
  HpcQuantGpuAccelerator,
  HpcQuantProductBinding,
  HpcQuantStateResponse,
  HpcQuantValuePillar,
  HpcScalingPoint,
} from '../src/types/hpcQuant';

export const GCP_HPC_QUANT_PDF_URL =
  'https://services.google.com/fh/files/misc/google_cloud_hpc_for_quant_research_one_pager.pdf';

const ALLOWED_PDF_URL_REGEX =
  /^https:\/\/services\.google\.com\/fh\/files\/misc\/google_cloud_hpc_for_quant_research_one_pager\.pdf$/i;

function computeSovereignChecksum(seed: string): string {
  return crypto
    .createHash('sha256')
    .update(`${seed}|neilbalog07@gmail.com`)
    .digest('hex')
    .slice(0, 32);
}

let currentDocument: HpcQuantDocumentMeta = {
  sourceUrl: GCP_HPC_QUANT_PDF_URL,
  title: 'Perform Quantitative Research on Efficient, Scalable Compute Resources',
  subtitle: 'Google Cloud for Financial Services',
  tagline:
    'Google Cloud gives quantitative analysts and researchers the scale and speed they need to convert ideas into profitable strategies easily.',
  publisherNote: 'Google Cloud · Quantitative Research & High-Performance Computing (HPC)',
  pageCount: 2,
  contentLengthBytes: 378880,
  sha256Digest: computeSovereignChecksum(GCP_HPC_QUANT_PDF_URL),
  etag: 'canonical-pdf',
  lastModified: 'Thu, 01 Jun 2023 00:00:00 GMT',
  sourceMode: 'CANONICAL_CACHE',
  ingestedAt: new Date().toISOString(),
  sovereignChecksum: '',
};

currentDocument.sovereignChecksum = computeSovereignChecksum(
  `${currentDocument.sourceUrl}|${currentDocument.sha256Digest}`
);

const NARRATIVES = [
  {
    id: 'speed-of-ideas',
    heading: 'Move at the Speed of Ideas',
    summary:
      'Quantitative researchers and modelers update existing algorithms and deploy new same-day research models on Google Compute Engine without waiting on shared on-premise queues. Autoscale up or down based on workload demand with per-second billing.',
  },
  {
    id: 'drive-greater-value',
    heading: 'Drive Greater Value with Google Cloud',
    summary:
      'Gain elastic high-performance computing power to formulate trading strategies in an evolving regulatory environment, overcome on-premise cost constraints, and generate the alpha investors demand.',
  },
];

const VALUE_PILLARS: HpcQuantValuePillar[] = [
  {
    pillarId: 'scalability',
    rank: 1,
    title: 'Scalability',
    description:
      'Spin up quantitative research workloads, scale up when necessary, and only pay for the compute seconds you use.',
    keyControl: 'Autoscaled Compute Engine Worker Pools + Per-Second Billing',
  },
  {
    pillarId: 'efficiency',
    rank: 2,
    title: 'Efficiency',
    description:
      'Take advantage of automation, templated configurations, and preemptible compute instances to increase agility while optimizing costs.',
    keyControl: 'Preemptible VMs + Infrastructure Templates',
  },
  {
    pillarId: 'speed',
    rank: 3,
    title: 'Speed',
    description:
      'Accelerate complex backtesting and portfolio simulations quickly on purpose-built Google Cloud infrastructure.',
    keyControl: 'High-Throughput Dataflow ETL & Parallel Scheduler',
  },
  {
    pillarId: 'performance',
    rank: 4,
    title: 'Performance',
    description:
      'Access high-performance infrastructure including GPUs to accelerate large-scale data analytics and reduce time to market.',
    keyControl: 'NVIDIA GPU Nodes (T4 / L4 / H100) + Bigtable Output',
  },
  {
    pillarId: 'security',
    rank: 5,
    title: 'Security',
    description:
      'In-depth defense with multiple physical and logical layers, 100% data at rest encrypted by default, and 24x7x365 monitoring.',
    keyControl: 'Default Encryption at Rest + Single-Principal IAM Lock',
  },
];

const PRODUCT_BINDINGS: HpcQuantProductBinding[] = [
  {
    productId: 'compute-engine',
    name: 'Compute Engine',
    stage: 'HPC Cluster',
    roleInArchitecture: 'Login node, HPC Scheduler Controller, and Autoscaled Preemptible Worker Nodes',
    targetTab: 'compute-v1',
    enabled: true,
    status: 'ACTIVE',
    syncLatencyMs: 14,
    lastSyncedAt: new Date().toISOString(),
  },
  {
    productId: 'bigquery',
    name: 'BigQuery',
    stage: 'Input Data Sources',
    roleInArchitecture: 'Petabyte-scale tick-history data source and downstream quantitative business analysis SQL',
    targetTab: 'looker-sheets',
    enabled: true,
    status: 'ACTIVE',
    syncLatencyMs: 18,
    lastSyncedAt: new Date().toISOString(),
  },
  {
    productId: 'cloud-storage',
    name: 'Cloud Storage',
    stage: 'Input Data Sources',
    roleInArchitecture: 'Durable input market archives and high-throughput backtest result buckets',
    targetTab: 'mcp-toolbox',
    enabled: true,
    status: 'ACTIVE',
    syncLatencyMs: 11,
    lastSyncedAt: new Date().toISOString(),
  },
  {
    productId: 'dataflow',
    name: 'Dataflow',
    stage: 'Input Data Sources',
    roleInArchitecture: 'Managed streaming and batch ETL normalization pipelines feeding HPC worker pools',
    targetTab: 'bindplane',
    enabled: true,
    status: 'ACTIVE',
    syncLatencyMs: 22,
    lastSyncedAt: new Date().toISOString(),
  },
  {
    productId: 'filestore',
    name: 'Filestore',
    stage: 'Input Data Sources',
    roleInArchitecture: 'Low-latency managed NFS POSIX share shared across HPC scheduler and worker nodes',
    targetTab: 'compute-v1',
    enabled: true,
    status: 'ACTIVE',
    syncLatencyMs: 9,
    lastSyncedAt: new Date().toISOString(),
  },
  {
    productId: 'persistent-disk',
    name: 'Persistent Disk',
    stage: 'Input Data Sources',
    roleInArchitecture: 'Multi-reader Read-Only PD volumes holding immutable market calibration datasets',
    targetTab: 'compute-v1',
    enabled: true,
    status: 'ACTIVE',
    syncLatencyMs: 8,
    lastSyncedAt: new Date().toISOString(),
  },
  {
    productId: 'cloud-bigtable',
    name: 'Cloud Bigtable',
    stage: 'Output Storage',
    roleInArchitecture: 'Sub-10ms wide-column NoSQL time-series output store for simulated strategy factors',
    targetTab: 'mcp-toolbox',
    enabled: true,
    status: 'ACTIVE',
    syncLatencyMs: 7,
    lastSyncedAt: new Date().toISOString(),
  },
  {
    productId: 'ai-platform',
    name: 'AI Platform / Vertex AI',
    stage: 'Business Analysis',
    roleInArchitecture: 'Alpha signal training, hyperparameter sweeps, and factor scoring under roles/aiplatform.user',
    targetTab: 'vertex-iam',
    enabled: true,
    status: 'ACTIVE',
    syncLatencyMs: 24,
    lastSyncedAt: new Date().toISOString(),
  },
  {
    productId: 'datalab',
    name: 'Datalab / Colab Enterprise',
    stage: 'Business Analysis',
    roleInArchitecture: 'Interactive quantitative notebook exploration and strategy verification workspace',
    targetTab: 'vertex-iam',
    enabled: true,
    status: 'ACTIVE',
    syncLatencyMs: 19,
    lastSyncedAt: new Date().toISOString(),
  },
  {
    productId: 'data-studio',
    name: 'Data Studio / Looker Studio',
    stage: 'Business Analysis',
    roleInArchitecture: 'Executive risk attribution, Sharpe stability, and alpha telemetry visualization',
    targetTab: 'looker-sheets',
    enabled: true,
    status: 'ACTIVE',
    syncLatencyMs: 21,
    lastSyncedAt: new Date().toISOString(),
  },
];

let clusterConfig: HpcClusterSimulationConfig = {
  strategyName: 'Intraday Cross-Asset Statistical Arbitrage',
  targetWorkers: 256,
  preemptiblePct: 80,
  gpuAccelerator: 'NVIDIA L4',
  lookbackDays: 730,
  universeSymbolsCount: 3500,
  updatedAt: new Date().toISOString(),
};

const collaborations: HpcQuantCollaborationRecord[] = [];

export async function ingestHpcQuantPdf(
  sourceUrlInput?: string,
  liveFetch = true
): Promise<HpcQuantDocumentMeta> {
  const targetUrl = (sourceUrlInput || GCP_HPC_QUANT_PDF_URL).trim();
  if (!ALLOWED_PDF_URL_REGEX.test(targetUrl)) {
    throw new Error(
      'Only the verified Google Cloud HPC for Quant Research PDF URL on services.google.com may be ingested.'
    );
  }

  let contentLengthBytes = currentDocument.contentLengthBytes;
  let sha256Digest = currentDocument.sha256Digest;
  let etag = currentDocument.etag;
  let lastModified = currentDocument.lastModified;
  let pageCount = currentDocument.pageCount;
  let sourceMode: 'LIVE_PDF_VERIFIED' | 'CANONICAL_CACHE' = 'CANONICAL_CACHE';

  if (liveFetch) {
    try {
      const response = await fetch(targetUrl, {
        headers: {
          'User-Agent': 'NEOXZ-Sovereign-HPC-Ingestor/1.0',
          Accept: 'application/pdf',
        },
        signal: AbortSignal.timeout(8000),
      });

      if (response.ok) {
        const buffer = Buffer.from(await response.arrayBuffer());
        if (buffer.subarray(0, 5).toString('ascii') === '%PDF-') {
          contentLengthBytes = buffer.byteLength;
          sha256Digest = crypto.createHash('sha256').update(buffer).digest('hex');
          etag = response.headers.get('etag') || sha256Digest.slice(0, 16);
          lastModified = response.headers.get('last-modified') || lastModified;
          const pageMarkers = buffer.toString('latin1').match(/\/Type\s*\/Page\b/g);
          if (pageMarkers && pageMarkers.length > 0) {
            pageCount = pageMarkers.length;
          }
          sourceMode = 'LIVE_PDF_VERIFIED';
        }
      }
    } catch {
      sourceMode = 'CANONICAL_CACHE';
    }
  }

  const ingestedAt = new Date().toISOString();
  currentDocument = {
    ...currentDocument,
    sourceUrl: targetUrl,
    pageCount,
    contentLengthBytes,
    sha256Digest,
    etag,
    lastModified,
    sourceMode,
    ingestedAt,
    sovereignChecksum: computeSovereignChecksum(`${targetUrl}|${sha256Digest}|${ingestedAt}`),
  };

  return { ...currentDocument };
}

export function updateHpcQuantConfig(input: {
  strategyName?: unknown;
  targetWorkers?: unknown;
  preemptiblePct?: unknown;
  gpuAccelerator?: unknown;
  lookbackDays?: unknown;
  universeSymbolsCount?: unknown;
  toggleProductId?: unknown;
}): { clusterConfig: HpcClusterSimulationConfig; products: HpcQuantProductBinding[] } {
  if (typeof input.toggleProductId === 'string' && input.toggleProductId.trim()) {
    const target = PRODUCT_BINDINGS.find(
      (p) => p.productId === input.toggleProductId?.toString().trim()
    );
    if (!target) {
      throw new Error('Requested Google Cloud product binding was not found.');
    }
    target.enabled = !target.enabled;
    target.status = target.enabled ? 'ACTIVE' : 'STANDBY';
    target.lastSyncedAt = new Date().toISOString();
  }

  if (typeof input.strategyName === 'string' && input.strategyName.trim()) {
    clusterConfig.strategyName = input.strategyName.trim().slice(0, 120);
  }

  if (input.targetWorkers !== undefined) {
    const val = Number(input.targetWorkers);
    if (!Number.isFinite(val) || val < 4 || val > 2048) {
      throw new Error('targetWorkers must be between 4 and 2048 worker nodes.');
    }
    clusterConfig.targetWorkers = Math.round(val);
  }

  if (input.preemptiblePct !== undefined) {
    const val = Number(input.preemptiblePct);
    if (!Number.isFinite(val) || val < 0 || val > 95) {
      throw new Error('preemptiblePct must be between 0% and 95%.');
    }
    clusterConfig.preemptiblePct = Math.round(val);
  }

  if (input.gpuAccelerator !== undefined) {
    const allowedGpus: HpcQuantGpuAccelerator[] = [
      'None',
      'NVIDIA T4',
      'NVIDIA L4',
      'NVIDIA H100',
    ];
    const candidate = String(input.gpuAccelerator) as HpcQuantGpuAccelerator;
    if (!allowedGpus.includes(candidate)) {
      throw new Error('Unsupported GPU accelerator tier requested.');
    }
    clusterConfig.gpuAccelerator = candidate;
  }

  if (input.lookbackDays !== undefined) {
    const val = Number(input.lookbackDays);
    if (!Number.isFinite(val) || val < 30 || val > 3650) {
      throw new Error('lookbackDays must be between 30 and 3650 days.');
    }
    clusterConfig.lookbackDays = Math.round(val);
  }

  if (input.universeSymbolsCount !== undefined) {
    const val = Number(input.universeSymbolsCount);
    if (!Number.isFinite(val) || val < 50 || val > 20000) {
      throw new Error('universeSymbolsCount must be between 50 and 20000 instruments.');
    }
    clusterConfig.universeSymbolsCount = Math.round(val);
  }

  clusterConfig.updatedAt = new Date().toISOString();

  return {
    clusterConfig: { ...clusterConfig },
    products: PRODUCT_BINDINGS.map((p) => ({ ...p })),
  };
}

export function recordHpcQuantCollaboration(record: HpcQuantCollaborationRecord): void {
  collaborations.unshift(record);
  if (collaborations.length > 25) {
    collaborations.length = 25;
  }
}

function computeClusterEconomics(cfg: HpcClusterSimulationConfig): HpcClusterEconomics {
  const preemptibleWorkers = Math.round((cfg.targetWorkers * cfg.preemptiblePct) / 100);
  const standardWorkers = Math.max(1, cfg.targetWorkers - preemptibleWorkers);

  const gpuMultiplier =
    cfg.gpuAccelerator === 'NVIDIA H100'
      ? 3.8
      : cfg.gpuAccelerator === 'NVIDIA L4'
      ? 2.2
      : cfg.gpuAccelerator === 'NVIDIA T4'
      ? 1.5
      : 1.0;

  const baseWorkUnits = cfg.lookbackDays * cfg.universeSymbolsCount * 0.012;
  const effectiveComputePower = cfg.targetWorkers * gpuMultiplier;
  const estimatedRuntimeSec = Math.max(
    18,
    Math.round((baseWorkUnits / effectiveComputePower) * 10)
  );

  // Hourly per-node baseline (~$0.38 on-demand CPU node + optional GPU adder)
  const gpuRateHr =
    cfg.gpuAccelerator === 'NVIDIA H100'
      ? 2.4
      : cfg.gpuAccelerator === 'NVIDIA L4'
      ? 0.56
      : cfg.gpuAccelerator === 'NVIDIA T4'
      ? 0.35
      : 0;
  const onDemandHourlyPerNode = 0.38 + gpuRateHr;
  const preemptibleDiscountFactor = 0.25; // Up to 75% cost savings using Preemptible VMs

  const runtimeHours = estimatedRuntimeSec / 3600;
  const onDemandCostUsd = +(cfg.targetWorkers * onDemandHourlyPerNode * runtimeHours).toFixed(2);
  const preemptibleOptimizedCostUsd = +(
    (standardWorkers * onDemandHourlyPerNode +
      preemptibleWorkers * onDemandHourlyPerNode * preemptibleDiscountFactor) *
    runtimeHours
  ).toFixed(2);

  const savingsPct =
    onDemandCostUsd > 0
      ? Math.max(
          0,
          Math.round(((onDemandCostUsd - preemptibleOptimizedCostUsd) / onDemandCostUsd) * 100)
        )
      : 0;

  const speedupVsOnPrem = +((cfg.targetWorkers / 16) * gpuMultiplier).toFixed(1);
  const throughputEventsPerSec = Math.round(cfg.targetWorkers * gpuMultiplier * 1450);

  return {
    standardWorkers,
    preemptibleWorkers,
    estimatedRuntimeSec,
    onDemandCostUsd,
    preemptibleOptimizedCostUsd,
    savingsPct,
    speedupVsOnPrem,
    throughputEventsPerSec,
  };
}

function buildScalingSeries(cfg: HpcClusterSimulationConfig): HpcScalingPoint[] {
  const points: HpcScalingPoint[] = [];
  const intervals = ['00m', '02m', '04m', '06m', '08m', '10m', '12m', '14m'];
  const curve = [0.22, 0.58, 0.92, 1.0, 0.98, 0.84, 0.45, 0.16];
  const preRatio = cfg.preemptiblePct / 100;

  for (let i = 0; i < intervals.length; i++) {
    const active = Math.max(2, Math.round(cfg.targetWorkers * curve[i]));
    const pre = Math.round(active * preRatio);
    const util = Math.min(99, Math.max(18, Math.round(curve[i] * 94)));
    points.push({
      minuteLabel: intervals[i],
      activeWorkers: active,
      preemptibleWorkers: pre,
      utilizationPct: util,
    });
  }
  return points;
}

export function getHpcQuantState(): HpcQuantStateResponse {
  return {
    document: { ...currentDocument },
    narratives: NARRATIVES,
    pillars: VALUE_PILLARS,
    products: PRODUCT_BINDINGS.map((p) => ({ ...p })),
    clusterConfig: { ...clusterConfig },
    economics: computeClusterEconomics(clusterConfig),
    scalingSeries: buildScalingSeries(clusterConfig),
    collaborations: [...collaborations],
    enforcedBy: 'neilbalog07@gmail.com',
    projectId: 'neoxz-core-alpha-v16-pro',
  };
}
