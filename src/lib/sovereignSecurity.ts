// Client-side Zero-Trust Sovereign Principal Security Runtime
// Strictly enforces Neil Rubio Balog (aka NE.B.RU.) of the Philippines (neilbalog07@gmail.com)

export const AUTHORIZED_PRINCIPAL_EMAIL = 'neilbalog07@gmail.com';
export const AUTHORIZED_PRINCIPAL_NAME = 'Neil Rubio Balog (aka NE.B.RU.) of the Philippines';

let inMemorySovereignSessionToken: string | null = null;
let inMemorySessionExpiresAt = 0;
let inMemoryVerificationMethod: string | null = null;
let interceptorInstalled = false;
let pendingEstablishPromise: Promise<string | null> | null = null;

const originalFetch: typeof fetch =
  typeof window !== 'undefined' && typeof window.fetch === 'function'
    ? window.fetch.bind(window)
    : globalThis.fetch.bind(globalThis);

export function getSovereignBackendToken(): string | null {
  if (!inMemorySovereignSessionToken) return null;
  if (inMemorySessionExpiresAt > 0 && Date.now() >= inMemorySessionExpiresAt) {
    clearSovereignBackendSession();
    return null;
  }
  return inMemorySovereignSessionToken;
}

export function getSovereignSessionMeta() {
  return {
    active: Boolean(getSovereignBackendToken()),
    verificationMethod: inMemoryVerificationMethod,
    expiresAt: inMemorySessionExpiresAt ? new Date(inMemorySessionExpiresAt).toISOString() : null,
    principalEmail: AUTHORIZED_PRINCIPAL_EMAIL,
    principalName: AUTHORIZED_PRINCIPAL_NAME,
  };
}

export function clearSovereignBackendSession(): void {
  const hadToken = Boolean(inMemorySovereignSessionToken);
  inMemorySovereignSessionToken = null;
  inMemorySessionExpiresAt = 0;
  inMemoryVerificationMethod = null;
  if (hadToken && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('neoxz:sovereign-session', { detail: { active: false } }));
  }
}

/**
 * Same-origin fetch wrapper that automatically injects the server-verified
 * HMAC Sovereign Session token ONLY onto local /api/* routes (never external URLs).
 */
export async function sovereignFetch(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  const rawUrl =
    typeof input === 'string'
      ? input
      : input instanceof URL
        ? input.toString()
        : input.url;

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const isSameOriginApi =
    rawUrl.startsWith('/api/') ||
    (origin !== '' && rawUrl.startsWith(`${origin}/api/`));

  if (!isSameOriginApi) {
    return originalFetch(input, init);
  }

  const token = getSovereignBackendToken();
  const headers = new Headers(
    init?.headers || (input instanceof Request ? input.headers : undefined)
  );
  if (token && !headers.has('X-NEOXZ-Sovereign-Token')) {
    headers.set('X-NEOXZ-Sovereign-Token', token);
  }

  const response = await originalFetch(input, { ...init, headers });
  if (response.status === 401 && !rawUrl.includes('/api/auth/')) {
    // Clear stale in-memory backend token if server rejected it (e.g. server rebooted)
    clearSovereignBackendSession();
  }
  return response;
}

/**
 * Installs a descriptor-safe same-origin fetch wrapper on window/globalThis.
 * Uses Object.defineProperty instead of direct assignment so getter-only
 * sandbox/iframe Window.fetch descriptors never throw TypeError on boot.
 */
export function installSovereignFetchInterceptor(): void {
  if (interceptorInstalled || typeof window === 'undefined') return;
  interceptorInstalled = true;

  try {
    const ownDesc = Object.getOwnPropertyDescriptor(window, 'fetch');

    if (ownDesc && !ownDesc.configurable) {
      if (ownDesc.writable) {
        window.fetch = sovereignFetch;
      }
      return;
    }

    Object.defineProperty(window, 'fetch', {
      value: sovereignFetch,
      writable: true,
      enumerable: true,
      configurable: true,
    });
  } catch (err) {
    // Never crash React mount if host browser locks window.fetch
    console.warn('Sovereign global fetch hook skipped (locked host descriptor):', err);
  }
}

/**
 * Establishes a cryptographically signed Sovereign Session with the backend server.
 * When a Firebase ID token is supplied, the server verifies its RS256 Google signature and claims.
 */
export async function establishSovereignBackendSession(
  firebaseIdToken?: string | null,
  accessKey?: string
): Promise<string | null> {
  if (pendingEstablishPromise) {
    return pendingEstablishPromise;
  }

  pendingEstablishPromise = (async () => {
    try {
      let bodyPayload: Record<string, unknown>;

      if (firebaseIdToken) {
        bodyPayload = {
          idToken: firebaseIdToken,
          principalEmail: AUTHORIZED_PRINCIPAL_EMAIL,
        };
      } else {
        const challengeRes = await originalFetch('/api/auth/challenge');
        if (!challengeRes.ok) {
          return null;
        }
        const challenge = await challengeRes.json();
        bodyPayload = {
          challengeId: challenge.challengeId,
          nonce: challenge.nonce,
          principalEmail: AUTHORIZED_PRINCIPAL_EMAIL,
          ...(accessKey ? { accessKey } : {}),
        };
      }

      const res = await originalFetch('/api/auth/sovereign-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyPayload),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || `Sovereign session rejected (${res.status})`);
      }

      const data = await res.json();
      if (data?.sessionToken) {
        inMemorySovereignSessionToken = data.sessionToken;
        inMemorySessionExpiresAt = Number(data.expiresAt) || Date.now() + 3600_000;
        inMemoryVerificationMethod = data.verificationMethod || 'verified';
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('neoxz:sovereign-session', {
              detail: { active: true, expiresAt: inMemorySessionExpiresAt },
            })
          );
        }
        return inMemorySovereignSessionToken;
      }
      return null;
    } catch (err: any) {
      console.warn('Sovereign backend handshake notice:', err?.message || err);
      clearSovereignBackendSession();
      throw err;
    } finally {
      pendingEstablishPromise = null;
    }
  })();

  return pendingEstablishPromise;
}
