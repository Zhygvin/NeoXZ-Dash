export type ChartTimeRange = '1h' | '6h' | '24h' | '7d';

export interface TelemetryPoint {
  time: string;
  fullTime: string;
  timestamp: string;
  traffic: number;
  compute: number;
  latency: number;
  bandwidth: number;
  packets: number;
  status: string;
}

export interface TelemetrySummary {
  peakTraffic: number;
  avgCompute: number;
  minLatency: number;
  avgLatency: number;
  totalBandwidthGb: number;
}

export interface TelemetryHistoryPayload {
  range: ChartTimeRange;
  intervalMs: number;
  count: number;
  summary: TelemetrySummary;
  data: TelemetryPoint[];
}

export interface CachedTelemetryEntry {
  range: ChartTimeRange;
  payload: TelemetryHistoryPayload;
  fetchedAt: number;
  expiresAt: number;
}

export interface TelemetryFetchResult {
  payload: TelemetryHistoryPayload;
  source: 'cache' | 'network';
  fetchedAt: number;
}

export type TelemetryCacheUpdateListener = (
  range: ChartTimeRange,
  entry: CachedTelemetryEntry
) => void;

export const TELEMETRY_BATCH_MAX_SIZE = 5;
export const TELEMETRY_BATCH_FLUSH_INTERVAL_MS = 6000;

const STORAGE_KEY = 'neoxz_telemetry_cache_v1';
const MAX_REALTIME_POINTS = 40;

// Range-proportional cache TTLs aligned to each chart bucket interval
const RANGE_TTL_MS: Record<ChartTimeRange, number> = {
  '1h': 2 * 60 * 1000,   // 2 minutes
  '6h': 5 * 60 * 1000,   // 5 minutes
  '24h': 10 * 60 * 1000, // 10 minutes
  '7d': 15 * 60 * 1000   // 15 minutes
};

const memoryCache = new Map<ChartTimeRange, CachedTelemetryEntry>();
const inFlightRequests = new Map<ChartTimeRange, Promise<TelemetryFetchResult>>();
const pendingPointBuffers = new Map<ChartTimeRange, TelemetryPoint[]>();
const batchFlushTimers = new Map<ChartTimeRange, ReturnType<typeof setTimeout>>();
const flushListeners = new Set<TelemetryCacheUpdateListener>();

let storageHydrated = false;
let lifecycleFlushBound = false;

function ensureLifecycleFlushHook(): void {
  if (lifecycleFlushBound || typeof window === 'undefined') return;
  lifecycleFlushBound = true;
  window.addEventListener('pagehide', () => {
    flushTelemetryBuffer();
  });
}

function hydrateFromSessionStorage(): void {
  if (storageHydrated || typeof window === 'undefined' || !window.sessionStorage) {
    storageHydrated = true;
    return;
  }
  storageHydrated = true;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Partial<Record<ChartTimeRange, CachedTelemetryEntry>>;
    const now = Date.now();
    (['1h', '6h', '24h', '7d'] as const).forEach((range) => {
      const entry = parsed[range];
      if (
        entry &&
        entry.payload &&
        Array.isArray(entry.payload.data) &&
        entry.payload.data.length > 0 &&
        typeof entry.expiresAt === 'number' &&
        entry.expiresAt > now
      ) {
        memoryCache.set(range, entry);
      }
    });
  } catch {
    // Ignore corrupted sessionStorage cache
  }
}

function persistToSessionStorage(): void {
  if (typeof window === 'undefined' || !window.sessionStorage) return;
  try {
    const serialized: Partial<Record<ChartTimeRange, CachedTelemetryEntry>> = {};
    memoryCache.forEach((entry, range) => {
      serialized[range] = entry;
    });
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(serialized));
  } catch {
    // Ignore quota or storage restriction errors
  }
}

function clearPendingRangeBuffer(range: ChartTimeRange): void {
  const existingTimer = batchFlushTimers.get(range);
  if (existingTimer !== undefined) {
    clearTimeout(existingTimer);
    batchFlushTimers.delete(range);
  }
  pendingPointBuffers.delete(range);
}

function recomputeSummarySinglePass(
  points: TelemetryPoint[],
  previousSummary: TelemetrySummary
): TelemetrySummary {
  if (points.length === 0) {
    return previousSummary;
  }

  let peakTraffic = points[0].traffic;
  let computeSum = 0;
  let minLatency = points[0].latency;
  let latencySum = 0;

  for (let i = 0; i < points.length; i++) {
    const pt = points[i];
    if (pt.traffic > peakTraffic) peakTraffic = pt.traffic;
    if (pt.latency < minLatency) minLatency = pt.latency;
    computeSum += pt.compute;
    latencySum += pt.latency;
  }

  return {
    ...previousSummary,
    peakTraffic,
    avgCompute: Math.round(computeSum / points.length),
    minLatency,
    avgLatency: Math.round(latencySum / points.length),
  };
}

function flushRangeBuffer(range: ChartTimeRange): CachedTelemetryEntry | null {
  const existingTimer = batchFlushTimers.get(range);
  if (existingTimer !== undefined) {
    clearTimeout(existingTimer);
    batchFlushTimers.delete(range);
  }

  const batch = pendingPointBuffers.get(range);
  if (!batch || batch.length === 0) {
    pendingPointBuffers.delete(range);
    return null;
  }
  pendingPointBuffers.delete(range);

  hydrateFromSessionStorage();
  const existing = memoryCache.get(range);
  if (!existing || Date.now() >= existing.expiresAt || !existing.payload.data.length) {
    return null;
  }

  let updatedPoints: TelemetryPoint[];
  if (range === '1h') {
    const combined = [...existing.payload.data, ...batch];
    updatedPoints =
      combined.length > MAX_REALTIME_POINTS
        ? combined.slice(combined.length - MAX_REALTIME_POINTS)
        : combined;
  } else {
    const latestPoint = batch[batch.length - 1];
    updatedPoints = [...existing.payload.data];
    updatedPoints[updatedPoints.length - 1] = {
      ...updatedPoints[updatedPoints.length - 1],
      ...latestPoint,
    };
  }

  const nextSummary = recomputeSummarySinglePass(updatedPoints, existing.payload.summary);
  const nextEntry: CachedTelemetryEntry = {
    ...existing,
    payload: {
      ...existing.payload,
      count: updatedPoints.length,
      summary: nextSummary,
      data: updatedPoints,
    },
  };

  memoryCache.set(range, nextEntry);
  persistToSessionStorage();

  flushListeners.forEach((listener) => {
    try {
      listener(range, nextEntry);
    } catch {
      // Isolate subscriber callback errors from cache flushing
    }
  });

  return nextEntry;
}

export function subscribeTelemetryCacheUpdates(
  listener: TelemetryCacheUpdateListener
): () => void {
  flushListeners.add(listener);
  return () => {
    flushListeners.delete(listener);
  };
}

export function flushTelemetryBuffer(range?: ChartTimeRange): CachedTelemetryEntry | null {
  if (range) {
    return flushRangeBuffer(range);
  }
  let lastFlushed: CachedTelemetryEntry | null = null;
  Array.from(pendingPointBuffers.keys()).forEach((bufferedRange) => {
    const entry = flushRangeBuffer(bufferedRange);
    if (entry) {
      lastFlushed = entry;
    }
  });
  return lastFlushed;
}

export function getTelemetryBufferStats(range?: ChartTimeRange): {
  pendingCount: number;
  maxBatchSize: number;
  flushIntervalMs: number;
} {
  let pendingCount = 0;
  if (range) {
    pendingCount = pendingPointBuffers.get(range)?.length ?? 0;
  } else {
    pendingPointBuffers.forEach((buf) => {
      pendingCount += buf.length;
    });
  }
  return {
    pendingCount,
    maxBatchSize: TELEMETRY_BATCH_MAX_SIZE,
    flushIntervalMs: TELEMETRY_BATCH_FLUSH_INTERVAL_MS,
  };
}

export function getCachedTelemetry(range: ChartTimeRange): CachedTelemetryEntry | null {
  hydrateFromSessionStorage();
  if (pendingPointBuffers.has(range)) {
    flushRangeBuffer(range);
  }
  const entry = memoryCache.get(range);
  if (!entry) return null;
  if (Date.now() >= entry.expiresAt) {
    clearPendingRangeBuffer(range);
    memoryCache.delete(range);
    persistToSessionStorage();
    return null;
  }
  return entry;
}

export function setCachedTelemetry(
  range: ChartTimeRange,
  payload: TelemetryHistoryPayload
): CachedTelemetryEntry {
  clearPendingRangeBuffer(range);
  const now = Date.now();
  const entry: CachedTelemetryEntry = {
    range,
    payload,
    fetchedAt: now,
    expiresAt: now + RANGE_TTL_MS[range],
  };
  memoryCache.set(range, entry);
  persistToSessionStorage();
  return entry;
}

/**
 * Buffers incoming live telemetry points per chart range and commits them in batches
 * to minimize sessionStorage serialization, summary recalculations, and React/Recharts DOM updates.
 * Returns true if the batch flushed immediately, or false if the sample was queued.
 */
export function syncLiveTelemetryPointToCache(
  range: ChartTimeRange,
  livePoint: TelemetryPoint,
  options?: { flushImmediately?: boolean }
): boolean {
  hydrateFromSessionStorage();
  ensureLifecycleFlushHook();

  const existing = memoryCache.get(range);
  if (!existing || Date.now() >= existing.expiresAt || !existing.payload.data.length) {
    clearPendingRangeBuffer(range);
    return false;
  }

  let buffer = pendingPointBuffers.get(range);
  if (!buffer) {
    buffer = [];
    pendingPointBuffers.set(range, buffer);
  }
  buffer.push(livePoint);

  if (options?.flushImmediately || buffer.length >= TELEMETRY_BATCH_MAX_SIZE) {
    return flushRangeBuffer(range) !== null;
  }

  if (!batchFlushTimers.has(range)) {
    const timer = setTimeout(() => {
      batchFlushTimers.delete(range);
      flushRangeBuffer(range);
    }, TELEMETRY_BATCH_FLUSH_INTERVAL_MS);
    batchFlushTimers.set(range, timer);
  }

  return false;
}

export function invalidateTelemetryCache(range?: ChartTimeRange): void {
  hydrateFromSessionStorage();
  if (range) {
    clearPendingRangeBuffer(range);
    memoryCache.delete(range);
  } else {
    (['1h', '6h', '24h', '7d'] as const).forEach((r) => clearPendingRangeBuffer(r));
    memoryCache.clear();
  }
  persistToSessionStorage();
}

export async function getTelemetryHistoryWithCache(
  range: ChartTimeRange,
  options?: { forceRefresh?: boolean }
): Promise<TelemetryFetchResult | null> {
  const forceRefresh = Boolean(options?.forceRefresh);

  if (!forceRefresh) {
    const cached = getCachedTelemetry(range);
    if (cached) {
      return {
        payload: cached.payload,
        source: 'cache',
        fetchedAt: cached.fetchedAt,
      };
    }
  }

  const existingInFlight = !forceRefresh ? inFlightRequests.get(range) : undefined;
  if (existingInFlight) {
    return existingInFlight;
  }

  const requestPromise = (async (): Promise<TelemetryFetchResult> => {
    const url = forceRefresh
      ? `/api/metrics/history?range=${encodeURIComponent(range)}&refresh=true`
      : `/api/metrics/history?range=${encodeURIComponent(range)}`;

    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Metrics history request failed (${res.status})`);
    }

    const payload = (await res.json()) as TelemetryHistoryPayload;
    if (!payload || !Array.isArray(payload.data) || payload.data.length === 0) {
      throw new Error('Metrics history payload contained no data points');
    }

    const entry = setCachedTelemetry(range, payload);
    return {
      payload: entry.payload,
      source: 'network',
      fetchedAt: entry.fetchedAt,
    };
  })();

  inFlightRequests.set(range, requestPromise);

  try {
    return await requestPromise;
  } finally {
    inFlightRequests.delete(range);
  }
}
