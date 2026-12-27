import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  initializeAuth,
  indexedDBLocalPersistence,
  browserLocalPersistence,
  inMemoryPersistence,
  browserPopupRedirectResolver,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  User
} from 'firebase/auth';
import {
  initializeFirestore,
  getFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  AUTHORIZED_PRINCIPAL_EMAIL,
  AUTHORIZED_PRINCIPAL_NAME,
  establishSovereignBackendSession,
  clearSovereignBackendSession,
} from './sovereignSecurity';

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

let authInstance;
try {
  authInstance = initializeAuth(app, {
    persistence: [indexedDBLocalPersistence, browserLocalPersistence, inMemoryPersistence],
    popupRedirectResolver: browserPopupRedirectResolver,
  });
} catch (_) {
  authInstance = getAuth(app);
}
export const auth = authInstance;

export const SOVEREIGN_FIRESTORE_DATABASE_ID =
  'ai-studio-remixneoxzadmind-6b23a1b1-2c34-4d9c-87e3-4d0de311039e';

const databaseId =
  (firebaseConfig as any).firestoreDatabaseId || SOVEREIGN_FIRESTORE_DATABASE_ID;
let dbInstance;
try {
  // Use auto-detect long polling with default timeout (avoiding premature 8s abort < 10s health check)
  // and multi-tab persistent cache so brief offline windows serve local data seamlessly.
  dbInstance = initializeFirestore(
    app,
    {
      experimentalAutoDetectLongPolling: true,
      ignoreUndefinedProperties: true,
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager(),
      }),
    },
    databaseId
  );
} catch (_) {
  try {
    dbInstance = initializeFirestore(
      app,
      {
        experimentalAutoDetectLongPolling: true,
        ignoreUndefinedProperties: true,
      },
      databaseId
    );
  } catch (__) {
    dbInstance = getFirestore(app, databaseId);
  }
}
export const db = dbInstance;

export const isFirestoreTransientOfflineError = (error: unknown): boolean => {
  if (!error) return false;
  const code = typeof (error as { code?: unknown })?.code === 'string'
    ? (error as { code: string }).code.toLowerCase()
    : '';
  const message = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  return (
    code === 'unavailable' ||
    code === 'deadline-exceeded' ||
    code === 'failed-precondition' ||
    message.includes('client is offline') ||
    message.includes('could not reach cloud firestore backend') ||
    message.includes('backend didn\'t respond') ||
    message.includes('network-request-failed')
  );
};

const provider = new GoogleAuthProvider();
// Request the Google Workspace scopes configured for this application
provider.addScope('https://www.googleapis.com/auth/drive');
provider.addScope('https://www.googleapis.com/auth/drive.file');
provider.addScope('https://www.googleapis.com/auth/drive.metadata.readonly');
provider.addScope('https://www.googleapis.com/auth/spreadsheets');
provider.addScope('https://www.googleapis.com/auth/calendar');
provider.addScope('https://www.googleapis.com/auth/documents');
provider.addScope('https://www.googleapis.com/auth/gmail.modify');
provider.addScope('https://www.googleapis.com/auth/forms.body');
provider.addScope('https://www.googleapis.com/auth/forms.responses.readonly');
provider.addScope('https://www.googleapis.com/auth/contacts');
provider.addScope('https://www.googleapis.com/auth/contacts.other.readonly');
provider.addScope('https://www.googleapis.com/auth/tasks');

const SOVEREIGN_SESSION_KEY = 'neoxz_sovereign_session';
const TOKEN_TTL_MS = 50 * 60 * 1000; // 50 minutes conservative lifetime for Google OAuth access tokens

export const isAuthorizedPrincipalUser = (user: User | null | undefined): boolean => {
  if (!user) return false;
  if (user.uid === 'sovereign-node-neilbalog07' && user.email?.toLowerCase() === AUTHORIZED_PRINCIPAL_EMAIL) {
    return true;
  }
  return (
    user.email?.toLowerCase() === AUTHORIZED_PRINCIPAL_EMAIL &&
    user.emailVerified === true
  );
};

// Sovereign Admin Node User Profile (dashboard access without fake Google OAuth token)
export const SOVEREIGN_ADMIN_USER: User = {
  uid: 'sovereign-node-neilbalog07',
  email: 'neilbalog07@gmail.com',
  displayName: 'Neil Rubio Balog (aka NE.B.RU.)',
  photoURL: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop&crop=face',
  emailVerified: true,
  isAnonymous: false,
  metadata: {
    creationTime: '2026-01-01T00:00:00.000Z',
    lastSignInTime: new Date().toISOString(),
  },
  providerData: [{
    providerId: 'google.com',
    uid: '639186013113',
    displayName: 'Neil Rubio Balog (aka NE.B.RU.)',
    email: 'neilbalog07@gmail.com',
    phoneNumber: null,
    photoURL: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop&crop=face',
  }],
  refreshToken: 'sovereign-root-refresh-token',
  tenantId: null,
  delete: async () => {},
  getIdToken: async () => 'sovereign-node-bearer-token',
  getIdTokenResult: async () => ({
    authTime: new Date().toISOString(),
    claims: { admin: true, sovereign: true },
    expirationTime: new Date(Date.now() + 86400000).toISOString(),
    issuedAtTime: new Date().toISOString(),
    signInProvider: 'google.com',
    signInSecondFactor: null,
    token: 'sovereign-node-bearer-token'
  } as any),
  reload: async () => {},
  toJSON: () => ({}),
  phoneNumber: null,
  providerId: 'google.com',
};

// In-memory-only Google Workspace OAuth access token cache
let isSigningIn = false;
let cachedAccessToken: string | null = null;
let tokenExpiresAt = 0;
const tokenListeners = new Set<(token: string | null) => void>();

const notifyTokenListeners = (nextToken: string | null) => {
  tokenListeners.forEach((listener) => {
    try {
      listener(nextToken);
    } catch (_) {}
  });
};

export const onAccessTokenChange = (listener: (token: string | null) => void): (() => void) => {
  tokenListeners.add(listener);
  return () => {
    tokenListeners.delete(listener);
  };
};

export const isValidGoogleAccessToken = (token?: string | null): token is string => {
  if (!token || typeof token !== 'string') return false;
  const trimmed = token.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('sovereign-root-token-')) return false;
  if (cachedAccessToken && trimmed === cachedAccessToken && tokenExpiresAt > 0 && Date.now() >= tokenExpiresAt) {
    return false;
  }
  return true;
};

export const clearWorkspaceAccessToken = (): void => {
  const hadToken = cachedAccessToken !== null;
  cachedAccessToken = null;
  tokenExpiresAt = 0;
  if (hadToken) {
    notifyTokenListeners(null);
  }
};

// Strip any legacy accessToken persisted in browser storage from previous versions
const readSovereignProfile = (): User | null => {
  try {
    const raw = localStorage.getItem(SOVEREIGN_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);

    // Migrate/purge any stale or synthetic accessToken from storage immediately
    if (parsed && typeof parsed === 'object' && 'accessToken' in parsed) {
      if (parsed.mode === 'sovereign' || parsed.user?.uid === SOVEREIGN_ADMIN_USER.uid) {
        localStorage.setItem(SOVEREIGN_SESSION_KEY, JSON.stringify({
          mode: 'sovereign',
          user: parsed.user || SOVEREIGN_ADMIN_USER,
        }));
      } else {
        localStorage.removeItem(SOVEREIGN_SESSION_KEY);
        return null;
      }
    }

    if (
      parsed?.mode === 'sovereign' &&
      parsed?.user?.email?.toLowerCase() === AUTHORIZED_PRINCIPAL_EMAIL
    ) {
      return parsed.user as User;
    }
    localStorage.removeItem(SOVEREIGN_SESSION_KEY);
  } catch (_) {
    try {
      localStorage.removeItem(SOVEREIGN_SESSION_KEY);
    } catch (_) {}
  }
  return null;
};

// Initialize Auth listener using in-memory caching for OAuth tokens and backend HMAC verification
export const initAuth = (
  onAuthSuccess?: (user: User, token: string | null) => void,
  onAuthFailure?: () => void
) => {
  const existingSovereignUser = readSovereignProfile();
  if (existingSovereignUser && onAuthSuccess) {
    establishSovereignBackendSession(null)
      .then((backendToken) => {
        if (backendToken) {
          onAuthSuccess(existingSovereignUser, null);
        } else {
          try {
            localStorage.removeItem(SOVEREIGN_SESSION_KEY);
          } catch (_) {}
          if (onAuthFailure) onAuthFailure();
        }
      })
      .catch(() => {
        try {
          localStorage.removeItem(SOVEREIGN_SESSION_KEY);
        } catch (_) {}
        if (onAuthFailure) onAuthFailure();
      });
  }

  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      if (!isAuthorizedPrincipalUser(user)) {
        console.warn(`SECURITY ALERT: Rejected non-authorized Firebase user (${user.email || 'unknown'}).`);
        clearWorkspaceAccessToken();
        clearSovereignBackendSession();
        try {
          localStorage.removeItem(SOVEREIGN_SESSION_KEY);
        } catch (_) {}
        try {
          await auth.signOut();
        } catch (_) {}
        if (onAuthFailure) onAuthFailure();
        return;
      }

      const validToken = isValidGoogleAccessToken(cachedAccessToken) ? cachedAccessToken : null;
      if (!validToken && cachedAccessToken) {
        clearWorkspaceAccessToken();
      }
      try {
        const firebaseIdToken = await user.getIdToken();
        await establishSovereignBackendSession(firebaseIdToken);
      } catch (err) {
        console.warn('Could not bind Firebase principal to backend session:', err);
        clearWorkspaceAccessToken();
        clearSovereignBackendSession();
        if (onAuthFailure) onAuthFailure();
        return;
      }
      if (onAuthSuccess) {
        onAuthSuccess(user, validToken);
      }
    } else if (!isSigningIn) {
      clearWorkspaceAccessToken();
      const sovereignUser = readSovereignProfile();
      if (sovereignUser) {
        try {
          const backendToken = await establishSovereignBackendSession(null);
          if (backendToken) {
            if (onAuthSuccess) onAuthSuccess(sovereignUser, null);
            return;
          }
        } catch (_) {}
      }
      clearSovereignBackendSession();
      if (onAuthFailure) onAuthFailure();
    }
  });
};

// Explicit Sovereign Admin Node access (verified against backend challenge without fake OAuth tokens)
export const signInAsSovereignAdmin = async (
  accessKey?: string
): Promise<{ user: User; accessToken: null }> => {
  clearWorkspaceAccessToken();
  const backendToken = await establishSovereignBackendSession(null, accessKey);
  if (!backendToken) {
    throw new Error(`Sovereign Node verification rejected. Restricted exclusively to ${AUTHORIZED_PRINCIPAL_NAME}.`);
  }
  try {
    localStorage.setItem(SOVEREIGN_SESSION_KEY, JSON.stringify({
      mode: 'sovereign',
      user: SOVEREIGN_ADMIN_USER,
    }));
  } catch (_) {}
  return { user: SOVEREIGN_ADMIN_USER, accessToken: null };
};

// Login via Google Pop-up strictly locked to Neil Rubio Balog (neilbalog07@gmail.com)
export const googleSignIn = async (): Promise<{ user: User; accessToken: string }> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    if (!isAuthorizedPrincipalUser(result.user)) {
      const attemptedEmail = result.user?.email || 'unknown';
      clearWorkspaceAccessToken();
      clearSovereignBackendSession();
      try {
        await auth.signOut();
      } catch (_) {}
      throw new Error(
        `ACCESS DENIED for ${attemptedEmail}. NeoXZ Admin Infrastructure is strictly locked to ${AUTHORIZED_PRINCIPAL_NAME} (${AUTHORIZED_PRINCIPAL_EMAIL}).`
      );
    }

    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Failed to obtain Google OAuth access token from sign-in result.');
    }

    const firebaseIdToken = await result.user.getIdToken();
    await establishSovereignBackendSession(firebaseIdToken);

    cachedAccessToken = credential.accessToken;
    tokenExpiresAt = Date.now() + TOKEN_TTL_MS;
    try {
      localStorage.removeItem(SOVEREIGN_SESSION_KEY);
    } catch (_) {}
    notifyTokenListeners(cachedAccessToken);
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error: any) {
    console.warn('Google sign-in popup notice:', error?.code || error?.message || error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = (): string | null => {
  if (!isValidGoogleAccessToken(cachedAccessToken)) {
    clearWorkspaceAccessToken();
    return null;
  }
  return cachedAccessToken;
};

export const logout = async () => {
  clearWorkspaceAccessToken();
  clearSovereignBackendSession();
  try {
    localStorage.removeItem(SOVEREIGN_SESSION_KEY);
  } catch (_) {}
  try {
    await auth.signOut();
  } catch (_) {}
};

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}
