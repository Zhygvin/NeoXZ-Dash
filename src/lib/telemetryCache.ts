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

const STORAGE_KEY = 'neoxz_telemetry_cache_v1';

// Range-proportional cache TTLs aligned to each chart bucket interval
const RANGE_TTL_MS: Record<ChartTimeRange, number> = {
  '1h': 2 * 60 * 1000,   // 2 minutes
  '6h': 5 * 60 * 1000,   // 5 minutes
  '24h': 10 * 60 * 1000, // 10 minutes
  '7d': 15 * 60 * 1000   // 15 minutes
};

const memoryCache = new Map<ChartTimeRange, CachedTelemetryEntry>();
const inFlightRequests = new Map<ChartTimeRange, Promise<TelemetryFetchResult>>();
let storageHydrated = false;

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

export function getCachedTelemetry(range: ChartTimeRange): CachedTelemetryEntry | null {
  hydrateFromSessionStorage();
  const entry = memoryCache.get(range);
  if (!entry) return null;
  if (Date.now() >= entry.expiresAt) {
    memoryCache.delete(range);
    persistToSessionStorage();
    return null;
  }
  return entry;
}

export function setCachedTelemetry(range: ChartTimeRange, payload: TelemetryHistoryPayload): CachedTelemetryEntry {
  const now = Date.now();
  const entry: CachedTelemetryEntry = {
    range,
    payload,
    fetchedAt: now,
    expiresAt: now + RANGE_TTL_MS[range]
  };
  memoryCache.set(range, entry);
  persistToSessionStorage();
  return entry;
}

export function syncLiveTelemetryPointToCache(range: ChartTimeRange, livePoint: TelemetryPoint): void {
  hydrateFromSessionStorage();
  const existing = memoryCache.get(range);
  if (!existing || Date.now() >= existing.expiresAt || !existing.payload.data.length) {
    return;
  }

  let updatedPoints: TelemetryPoint[];
  if (range === '1h') {
    const next = [...existing.payload.data, livePoint];
    updatedPoints = next.length > 40 ? next.slice(next.length - 40) : next;
  } else {
    updatedPoints = [...existing.payload.data];
    updatedPoints[updatedPoints.length - 1] = {
      ...updatedPoints[updatedPoints.length - 1],
      ...livePoint
    };
  }

  const peakTraffic = Math.max(...updatedPoints.map((p) => p.traffic));
  const avgCompute = Math.round(updatedPoints.reduce((acc, p) => acc + p.compute, 0) / updatedPoints.length);
  const minLatency = Math.min(...updatedPoints.map((p) => p.latency));
  const avgLatency = Math.round(updatedPoints.reduce((acc, p) => acc + p.latency, 0) / updatedPoints.length);

  memoryCache.set(range, {
    ...existing,
    payload: {
      ...existing.payload,
      count: updatedPoints.length,
      summary: {
        ...existing.payload.summary,
        peakTraffic,
        avgCompute,
        minLatency,
        avgLatency
      },
      data: updatedPoints
    }
  });
  persistToSessionStorage();
}

export function invalidateTelemetryCache(range?: ChartTimeRange): void {
  hydrateFromSessionStorage();
  if (range) {
    memoryCache.delete(range);
  } else {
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
        fetchedAt: cached.fetchedAt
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
      fetchedAt: entry.fetchedAt
    };
  })();

  inFlightRequests.set(range, requestPromise);

  try {
    return await requestPromise;
  } finally {
    inFlightRequests.delete(range);
  }
}
