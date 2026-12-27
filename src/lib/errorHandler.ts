// Centralized Error Handling, Safe Parsing & API Fetch Utilities for NEOXZ Core

export class AppApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(
    message: string,
    status = 500,
    code = 'APP_API_ERROR',
    details?: unknown
  ) {
    super(message);
    this.name = 'AppApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const FIREBASE_ERROR_MAP: Record<string, string> = {
  'auth/popup-blocked':
    'Google sign-in popup was blocked by your browser or iframe sandbox. Allow popups or use Sovereign Node Access.',
  'auth/popup-closed-by-user':
    'Sign-in popup was closed before completing authentication.',
  'auth/network-request-failed':
    'Network connection error during authentication. Check your internet connection or use Sovereign Node Access.',
  'auth/permission-denied-on-the-service':
    'Firebase Identity Toolkit service rejected OAuth initialization. Use Sovereign Node Access or verify OAuth consent settings.',
  'auth/operation-not-allowed':
    'Google OAuth sign-in is disabled for this project configuration. Use Sovereign Node Access.',
  'auth/unauthorized-domain':
    'This preview domain is not in the Firebase authorized domains list. Open in standalone mode or use Sovereign Node Access.',
  'permission-denied':
    'Access denied by Firestore security rules. Ensure you are authenticated as neilbalog07@gmail.com.',
  unavailable:
    'Cloud database service is temporarily unavailable. Your changes will remain safe locally.',
  'resource-exhausted':
    'Request quota temporarily exceeded. Please wait a moment and try again.',
};

/**
 * Safely extracts a clear, user-friendly error message from any thrown value.
 */
export function extractErrorMessage(
  err: unknown,
  fallback = 'An unexpected error occurred. Please try again.'
): string {
  if (!err) return fallback;

  if (err instanceof AppApiError) {
    return err.message || fallback;
  }

  if (typeof err === 'string') {
    const trimmed = err.trim();
    return trimmed || fallback;
  }

  if (typeof err === 'object') {
    const obj = err as Record<string, unknown>;
    const code = typeof obj.code === 'string' ? obj.code : '';
    if (code && FIREBASE_ERROR_MAP[code]) {
      return FIREBASE_ERROR_MAP[code];
    }

    if (typeof obj.message === 'string' && obj.message.trim()) {
      for (const [fbCode, friendly] of Object.entries(FIREBASE_ERROR_MAP)) {
        if (obj.message.includes(fbCode)) {
          return friendly;
        }
      }
      return obj.message.trim();
    }

    if (typeof obj.error === 'string' && obj.error.trim()) {
      return obj.error.trim();
    }
  }

  return fallback;
}

/**
 * Safely parses JSON without throwing uncaught SyntaxError exceptions.
 */
export function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw || typeof raw !== 'string') return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch (err) {
    console.warn('safeJsonParse recovered from malformed JSON:', err);
    return fallback;
  }
}

/**
 * Reads and safely parses a JSON value from localStorage.
 */
export function safeLocalStorageGet<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
    return fallback;
  }
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return safeJsonParse<T>(raw, fallback);
  } catch (err) {
    console.warn(`safeLocalStorageGet("${key}") error:`, err);
    return fallback;
  }
}

/**
 * Safely serializes and stores a value in localStorage without crashing on quota errors.
 */
export function safeLocalStorageSet(key: string, value: unknown): boolean {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
    return false;
  }
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (err) {
    console.warn(`safeLocalStorageSet("${key}") error:`, err);
    return false;
  }
}

/**
 * Fetches JSON safely from an endpoint, converting HTTP failures or non-JSON
 * responses into structured AppApiError instances.
 */
export async function safeJsonFetch<T = Record<string, unknown>>(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(input, init);
  } catch (networkErr) {
    throw new AppApiError(
      extractErrorMessage(
        networkErr,
        'Network request failed. Please check that the server is reachable.'
      ),
      0,
      'NETWORK_ERROR'
    );
  }

  const contentType = response.headers.get('content-type') || '';
  let parsed: unknown = null;

  if (contentType.includes('application/json')) {
    try {
      parsed = await response.json();
    } catch {
      parsed = null;
    }
  } else {
    try {
      const text = await response.text();
      parsed = text ? safeJsonParse<unknown>(text, { rawText: text }) : null;
    } catch {
      parsed = null;
    }
  }

  if (!response.ok) {
    const payload = (parsed && typeof parsed === 'object' ? parsed : {}) as Record<
      string,
      unknown
    >;
    const msg =
      (typeof payload.message === 'string' && payload.message.trim()) ||
      (typeof payload.error === 'string' && payload.error.trim()) ||
      `Request failed with HTTP status ${response.status}`;
    const code =
      (typeof payload.error === 'string' && payload.error.trim()) ||
      (typeof payload.code === 'string' && payload.code.trim()) ||
      `HTTP_${response.status}`;
    throw new AppApiError(msg, response.status, code, parsed);
  }

  return (parsed ?? {}) as T;
}
