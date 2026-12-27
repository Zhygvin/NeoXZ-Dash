import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  db,
  auth,
  isAuthorizedPrincipalUser,
  OperationType,
  handleFirestoreError,
  isFirestoreTransientOfflineError,
} from '../lib/firebase';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import {
  AppNotification,
  NotificationCategory,
  NotificationPreferences,
  NotificationSeverity,
  PushPermissionStatus,
  RealtimeConnectionStatus,
} from '../types/notifications';
import { soundFX } from '../lib/notificationSound';
import { getSovereignBackendToken } from '../lib/sovereignSecurity';
import { extractErrorMessage, safeJsonParse } from '../lib/errorHandler';

const DEFAULT_PREFERENCES: NotificationPreferences = {
  userId: 'guest',
  pushEnabled: true,
  soundEnabled: true,
  toastsEnabled: true,
  importantEvents: true,
  newFeatures: true,
  recommendations: true,
  updatedAt: new Date().toISOString(),
};

const SEED_NOTIFICATIONS: (userId: string) => AppNotification[] = (userId: string) => [
  {
    id: `notif-seed-1-${userId.slice(-6)}`,
    userId,
    title: 'DSS Autonomous Handshake Verified',
    message:
      'Discrete Sovereign Settlement background handshake reached 9.8/10 security resilience with zero message-tier overhead.',
    category: 'important_event',
    read: false,
    timestamp: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
    linkTab: 'dashboard',
    actionLabel: 'View Settlement',
  },
  {
    id: `notif-seed-2-${userId.slice(-6)}`,
    userId,
    title: 'IBM Quantum Hardware Bound',
    message:
      'IBM Quantum Cloud CRN node registered. Eagle (127Q) and Heron (133Q) processors are ready for Qiskit runtime jobs.',
    category: 'new_feature',
    read: false,
    timestamp: new Date(Date.now() - 1000 * 60 * 65).toISOString(),
    linkTab: 'quantum',
    actionLabel: 'Explore Quantum',
  },
  {
    id: `notif-seed-3-${userId.slice(-6)}`,
    userId,
    title: 'Transpiler Optimization Suggestion',
    message:
      'Optimization level 3 is recommended for quantum circuits on ibm_sherbrooke to reduce CNOT depth and improve fidelity.',
    category: 'recommendation',
    read: true,
    timestamp: new Date(Date.now() - 1000 * 60 * 180).toISOString(),
    linkTab: 'quantum',
    actionLabel: 'Tune Transpiler',
  },
];

interface NotificationContextType {
  notifications: AppNotification[];
  unreadCount: number;
  preferences: NotificationPreferences;
  permissionStatus: PushPermissionStatus;
  wsStatus: RealtimeConnectionStatus;
  activeClients: number;
  lastSyncedAt: string | null;
  reconnectWebSocket: () => void;
  requestPermission: () => Promise<boolean>;
  updatePreferences: (updates: Partial<NotificationPreferences>) => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
  clearAll: () => Promise<void>;
  dispatchNotification: (notif: {
    title: string;
    message: string;
    category: NotificationCategory;
    severity?: NotificationSeverity;
    linkTab?: string;
    actionLabel?: string;
    source?: string;
    localOnly?: boolean;
  }) => Promise<void>;
  addNotification: (notif: {
    title: string;
    message: string;
    type?: NotificationSeverity;
    severity?: NotificationSeverity;
    category?: NotificationCategory;
    linkTab?: string;
    actionLabel?: string;
    source?: string;
  }) => Promise<void>;
  notifyError: (title: string, messageOrErr: unknown, linkTab?: string) => void;
  notifySuccess: (title: string, message: string, linkTab?: string) => void;
  notifyWarning: (title: string, message: string, linkTab?: string) => void;
  notifyInfo: (title: string, message: string, linkTab?: string) => void;
  triggerTestNotification: (category: NotificationCategory) => Promise<void>;
  activeToast: AppNotification | null;
  dismissToast: () => void;
  isCenterOpen: boolean;
  setIsCenterOpen: (open: boolean) => void;
  isPreferencesModalOpen: boolean;
  setIsPreferencesModalOpen: (open: boolean) => void;
  onNavigateTab?: (tab: string) => void;
  setOnNavigateTab: (fn: (tab: string) => void) => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

function sortNewestFirst(items: AppNotification[]): AppNotification[] {
  return [...items].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );
}

function mergeDeduplicated(
  incoming: AppNotification[],
  existing: AppNotification[]
): AppNotification[] {
  const map = new Map<string, AppNotification>();
  for (const item of existing) {
    if (item?.id) map.set(item.id, item);
  }
  for (const item of incoming) {
    if (item?.id) map.set(item.id, item);
  }
  return sortNewestFirst(Array.from(map.values())).slice(0, 150);
}

function toFirestoreNotification(notif: AppNotification, uid: string): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    id: notif.id.slice(0, 128),
    userId: uid,
    title: notif.title.slice(0, 256),
    message: notif.message.slice(0, 1024),
    category: notif.category,
    read: Boolean(notif.read),
    timestamp: notif.timestamp.slice(0, 64),
  };
  if (notif.severity) {
    payload.severity = notif.severity;
  }
  if (notif.linkTab) {
    payload.linkTab = notif.linkTab.slice(0, 64);
  }
  if (notif.actionLabel) {
    payload.actionLabel = notif.actionLabel.slice(0, 128);
  }
  return payload;
}

function toFirestorePreferences(
  prefs: NotificationPreferences,
  uid: string
): NotificationPreferences {
  return {
    userId: uid,
    pushEnabled: Boolean(prefs.pushEnabled),
    soundEnabled: Boolean(prefs.soundEnabled),
    toastsEnabled: Boolean(prefs.toastsEnabled),
    importantEvents: Boolean(prefs.importantEvents),
    newFeatures: Boolean(prefs.newFeatures),
    recommendations: Boolean(prefs.recommendations),
    updatedAt: prefs.updatedAt || new Date().toISOString(),
  };
}

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [preferences, setPreferences] = useState<NotificationPreferences>(DEFAULT_PREFERENCES);
  const [permissionStatus, setPermissionStatus] = useState<PushPermissionStatus>('default');
  const [activeToast, setActiveToast] = useState<AppNotification | null>(null);
  const [isCenterOpen, setIsCenterOpen] = useState(false);
  const [isPreferencesModalOpen, setIsPreferencesModalOpen] = useState(false);
  const [navigateTabFn, setNavigateTabFn] = useState<((tab: string) => void) | undefined>(undefined);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(() => auth.currentUser);
  const [hasSovereignSession, setHasSovereignSession] = useState<boolean>(() =>
    Boolean(getSovereignBackendToken())
  );
  const [wsStatus, setWsStatus] = useState<RealtimeConnectionStatus>('disconnected');
  const [activeClients, setActiveClients] = useState<number>(0);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [wsConnectNonce, setWsConnectNonce] = useState(0);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const heartbeatTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const reconnectAttemptsRef = useRef<number>(0);
  const seenIdsRef = useRef<Set<string>>(new Set());
  const preferencesRef = useRef<NotificationPreferences>(preferences);
  const navigateTabRef = useRef<((tab: string) => void) | undefined>(navigateTabFn);

  useEffect(() => {
    preferencesRef.current = preferences;
  }, [preferences]);

  useEffect(() => {
    navigateTabRef.current = navigateTabFn;
  }, [navigateTabFn]);

  const currentUserId =
    firebaseUser && isAuthorizedPrincipalUser(firebaseUser)
      ? firebaseUser.uid
      : 'sovereign-guest';

  // Detect current browser push permission on boot
  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setPermissionStatus(Notification.permission as PushPermissionStatus);
    } else {
      setPermissionStatus('unsupported');
    }
  }, []);

  // Track real Firebase auth transitions
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
    });
    return () => unsub();
  }, []);

  // Track Sovereign backend HMAC session availability without polling
  useEffect(() => {
    const syncSessionFlag = () => {
      setHasSovereignSession(Boolean(getSovereignBackendToken()));
    };
    syncSessionFlag();
    if (typeof window === 'undefined') return;
    window.addEventListener('neoxz:sovereign-session', syncSessionFlag);
    return () => {
      window.removeEventListener('neoxz:sovereign-session', syncSessionFlag);
    };
  }, []);

  const isCategoryAllowed = useCallback((cat: NotificationCategory): boolean => {
    const prefs = preferencesRef.current;
    if (cat === 'important_event') return prefs.importantEvents;
    if (cat === 'new_feature') return prefs.newFeatures;
    if (cat === 'recommendation') return prefs.recommendations;
    return true;
  }, []);

  const deliverLocalAlertEffects = useCallback(
    (notif: AppNotification) => {
      const isCritical = notif.severity === 'error' || notif.severity === 'warning';
      if (!isCritical && !isCategoryAllowed(notif.category)) return;
      const prefs = preferencesRef.current;

      if (prefs.soundEnabled) {
        soundFX.playChime(notif.category);
      }

      if (prefs.toastsEnabled || notif.severity === 'error') {
        setActiveToast(notif);
      }

      if (
        prefs.pushEnabled &&
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        try {
          const browserNotif = new Notification(notif.title, {
            body: notif.message,
            icon: '/favicon.ico',
            tag: notif.id,
          });
          browserNotif.onclick = () => {
            window.focus();
            if (notif.linkTab && navigateTabRef.current) {
              navigateTabRef.current(notif.linkTab);
            }
            browserNotif.close();
          };
        } catch (err) {
          console.warn('Native notification invocation failed:', err);
        }
      }
    },
    [isCategoryAllowed]
  );

  // Sync preferences + real-time Firestore notification stream when Firebase-authenticated
  useEffect(() => {
    let isMounted = true;
    const localPrefKey = `neoxz_notif_prefs_${currentUserId}`;
    const localNotifKey = `neoxz_notifications_${currentUserId}`;

    const cachedPrefs = localStorage.getItem(localPrefKey);
    if (cachedPrefs) {
      const parsedPrefs = safeJsonParse<NotificationPreferences | null>(cachedPrefs, null);
      if (parsedPrefs && typeof parsedPrefs === 'object') {
        setPreferences(parsedPrefs);
      }
    }

    const cachedNotifs = localStorage.getItem(localNotifKey);
    if (cachedNotifs) {
      const parsed = safeJsonParse<AppNotification[]>(cachedNotifs, []);
      if (Array.isArray(parsed) && parsed.length > 0) {
        parsed.forEach((n) => n?.id && seenIdsRef.current.add(n.id));
        setNotifications(sortNewestFirst(parsed.filter((n) => Boolean(n?.id))));
      }
    } else if (!hasSovereignSession && !(firebaseUser && isAuthorizedPrincipalUser(firebaseUser))) {
      const seeds = SEED_NOTIFICATIONS(currentUserId);
      seeds.forEach((n) => seenIdsRef.current.add(n.id));
      setNotifications(seeds);
    }

    const activeFbUser =
      firebaseUser && isAuthorizedPrincipalUser(firebaseUser) ? firebaseUser : null;

    if (!activeFbUser) {
      return () => {
        isMounted = false;
      };
    }

    // Load preferences for authenticated Firebase user
    (async () => {
      try {
        const prefRef = doc(db, 'notificationPreferences', activeFbUser.uid);
        const prefSnap = await getDoc(prefRef);
        if (prefSnap.exists()) {
          const data = prefSnap.data() as NotificationPreferences;
          if (isMounted) {
            setPreferences(data);
            localStorage.setItem(localPrefKey, JSON.stringify(data));
          }
        } else {
          const initial = toFirestorePreferences(DEFAULT_PREFERENCES, activeFbUser.uid);
          await setDoc(prefRef, initial);
          if (isMounted) {
            setPreferences(initial);
            localStorage.setItem(localPrefKey, JSON.stringify(initial));
          }
        }
      } catch (err) {
        console.warn('Firestore notification preferences sync warning:', err);
      }
    })();

    // Real-time Firestore listener for cross-device notification persistence
    const notifsQuery = query(
      collection(db, 'notifications'),
      where('userId', '==', activeFbUser.uid)
    );
    const unsubNotifs = onSnapshot(
      notifsQuery,
      (snapshot) => {
        if (!isMounted) return;
        const fromDb: AppNotification[] = [];
        snapshot.forEach((d) => {
          fromDb.push({ id: d.id, ...d.data() } as AppNotification);
        });
        setNotifications((prev) => {
          const merged = mergeDeduplicated(fromDb, prev);
          merged.forEach((n) => seenIdsRef.current.add(n.id));
          localStorage.setItem(localNotifKey, JSON.stringify(merged));
          return merged;
        });
      },
      (error) => {
        if (isFirestoreTransientOfflineError(error)) {
          console.warn(
            'Firestore notifications temporarily offline/reconnecting; continuing with local cache and WebSocket.'
          );
          return;
        }
        handleFirestoreError(error, OperationType.LIST, 'notifications');
      }
    );

    return () => {
      isMounted = false;
      unsubNotifs();
    };
  }, [currentUserId, firebaseUser, hasSovereignSession]);

  // Real-time WebSocket client connection (/ws/notifications) with exponential backoff reconnect
  useEffect(() => {
    if (typeof window === 'undefined' || !hasSovereignSession) {
      setWsStatus('disconnected');
      setActiveClients(0);
      return;
    }

    const token = getSovereignBackendToken();
    if (!token) {
      setWsStatus('disconnected');
      return;
    }

    let isDisposed = false;

    const cleanupSocketTimers = () => {
      if (heartbeatTimerRef.current) {
        clearInterval(heartbeatTimerRef.current);
        heartbeatTimerRef.current = null;
      }
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
    };

    const connect = () => {
      if (isDisposed) return;
      const liveToken = getSovereignBackendToken();
      if (!liveToken) {
        setWsStatus('disconnected');
        return;
      }

      setWsStatus(reconnectAttemptsRef.current > 0 ? 'reconnecting' : 'connecting');

      const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${wsProtocol}//${window.location.host}/ws/notifications`;

      let socket: WebSocket;
      try {
        socket = new WebSocket(wsUrl);
      } catch {
        setWsStatus('disconnected');
        return;
      }

      wsRef.current = socket;

      socket.onopen = () => {
        if (isDisposed) {
          socket.close(1000, 'Disposed');
          return;
        }
        // Authenticate cleanly via first WebSocket JSON frame (never URL query string)
        socket.send(JSON.stringify({ type: 'auth', token: liveToken }));
      };

      socket.onmessage = (event) => {
        if (isDisposed) return;
        let payload: any;
        try {
          payload = JSON.parse(String(event.data || '{}'));
        } catch {
          return;
        }

        if (typeof payload.activeClients === 'number') {
          setActiveClients(payload.activeClients);
        }
        if (payload.serverTime) {
          setLastSyncedAt(payload.serverTime);
        }

        switch (payload.event) {
          case 'notifications:init': {
            reconnectAttemptsRef.current = 0;
            setWsStatus('connected');

            const serverList: AppNotification[] = Array.isArray(payload.notifications)
              ? payload.notifications
              : [];
            serverList.forEach((n) => seenIdsRef.current.add(n.id));

            setNotifications((prev) => {
              const next = mergeDeduplicated(serverList, prev);
              localStorage.setItem(`neoxz_notifications_${currentUserId}`, JSON.stringify(next));
              return next;
            });

            if (heartbeatTimerRef.current) clearInterval(heartbeatTimerRef.current);
            heartbeatTimerRef.current = setInterval(() => {
              if (socket.readyState === WebSocket.OPEN) {
                socket.send(JSON.stringify({ type: 'ping' }));
              }
            }, 25000);
            break;
          }

          case 'notification:created': {
            const incoming = payload.notification as AppNotification | undefined;
            if (!incoming?.id) break;

            const isNew = !seenIdsRef.current.has(incoming.id);
            seenIdsRef.current.add(incoming.id);

            setNotifications((prev) => {
              if (prev.some((n) => n.id === incoming.id)) return prev;
              const next = sortNewestFirst([incoming, ...prev]).slice(0, 150);
              localStorage.setItem(`neoxz_notifications_${currentUserId}`, JSON.stringify(next));
              return next;
            });

            if (isNew) {
              deliverLocalAlertEffects(incoming);
              const fbUser = auth.currentUser;
              if (fbUser && isAuthorizedPrincipalUser(fbUser)) {
                setDoc(
                  doc(db, 'notifications', incoming.id),
                  toFirestoreNotification(incoming, fbUser.uid)
                ).catch((err) => {
                  console.warn('Firestore mirror warning:', err);
                });
              }
            }
            break;
          }

          case 'notification:updated': {
            const updated = payload.notification as AppNotification | undefined;
            if (!updated?.id) break;
            setNotifications((prev) => {
              const next = prev.map((n) => (n.id === updated.id ? { ...n, ...updated } : n));
              localStorage.setItem(`neoxz_notifications_${currentUserId}`, JSON.stringify(next));
              return next;
            });
            break;
          }

          case 'notifications:read_all': {
            setNotifications((prev) => {
              const next = prev.map((n) => ({ ...n, read: true }));
              localStorage.setItem(`neoxz_notifications_${currentUserId}`, JSON.stringify(next));
              return next;
            });
            break;
          }

          case 'notification:deleted': {
            const deletedId = String(payload.id || '');
            if (!deletedId) break;
            setNotifications((prev) => {
              const next = prev.filter((n) => n.id !== deletedId);
              localStorage.setItem(`neoxz_notifications_${currentUserId}`, JSON.stringify(next));
              return next;
            });
            break;
          }

          case 'notifications:cleared': {
            setNotifications([]);
            localStorage.removeItem(`neoxz_notifications_${currentUserId}`);
            break;
          }

          case 'auth:error': {
            setWsStatus('disconnected');
            break;
          }

          default:
            break;
        }
      };

      socket.onclose = (ev) => {
        if (heartbeatTimerRef.current) {
          clearInterval(heartbeatTimerRef.current);
          heartbeatTimerRef.current = null;
        }
        if (isDisposed) return;

        // 4001 = explicit auth rejection, 1000 = clean close
        if (ev.code === 4001 || !getSovereignBackendToken()) {
          setWsStatus('disconnected');
          return;
        }

        const attempt = reconnectAttemptsRef.current + 1;
        reconnectAttemptsRef.current = attempt;
        const delayMs = Math.min(15000, 1000 * Math.pow(2, Math.min(attempt - 1, 4)));
        setWsStatus('reconnecting');
        reconnectTimerRef.current = setTimeout(connect, delayMs);
      };

      socket.onerror = () => {
        // Browser will also invoke onclose right after onerror
      };
    };

    connect();

    return () => {
      isDisposed = true;
      cleanupSocketTimers();
      if (wsRef.current) {
        try {
          wsRef.current.close(1000, 'Provider cleanup');
        } catch {
          // ignore
        }
        wsRef.current = null;
      }
    };
  }, [hasSovereignSession, currentUserId, deliverLocalAlertEffects, wsConnectNonce]);

  const reconnectWebSocket = useCallback(() => {
    reconnectAttemptsRef.current = 0;
    if (wsRef.current) {
      try {
        wsRef.current.close(1000, 'Manual reconnect');
      } catch {
        // ignore
      }
      wsRef.current = null;
    }
    setWsConnectNonce((n) => n + 1);
  }, []);

  // Update preferences with Firestore & local sync
  const updatePreferences = useCallback(
    async (updates: Partial<NotificationPreferences>) => {
      setPreferences((prev) => {
        const next: NotificationPreferences = {
          ...prev,
          ...updates,
          updatedAt: new Date().toISOString(),
        };

        const localKey = `neoxz_notif_prefs_${currentUserId}`;
        localStorage.setItem(localKey, JSON.stringify(next));

        const fbUser = auth.currentUser;
        if (fbUser && isAuthorizedPrincipalUser(fbUser)) {
          setDoc(
            doc(db, 'notificationPreferences', fbUser.uid),
            toFirestorePreferences(next, fbUser.uid)
          ).catch((err) => {
            console.warn('Failed saving notification preferences to Firestore:', err);
          });
        }
        return next;
      });
    },
    [currentUserId]
  );

  // Request browser desktop push permission
  const requestPermission = useCallback(async (): Promise<boolean> => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPermissionStatus('unsupported');
      return false;
    }

    try {
      const permission = await Notification.requestPermission();
      setPermissionStatus(permission as PushPermissionStatus);
      const isGranted = permission === 'granted';
      await updatePreferences({ pushEnabled: isGranted });
      return isGranted;
    } catch (e) {
      console.warn('Push permission request error:', e);
      return false;
    }
  }, [updatePreferences]);

  // Dispatch a notification through the server hub (broadcasts via WebSocket) + Firestore mirror
  const dispatchNotification = useCallback(
    async (notifData: {
      title: string;
      message: string;
      category: NotificationCategory;
      severity?: NotificationSeverity;
      linkTab?: string;
      actionLabel?: string;
      source?: string;
      localOnly?: boolean;
    }) => {
      const isCritical = notifData.severity === 'error' || notifData.severity === 'warning';
      if (!isCritical && !isCategoryAllowed(notifData.category)) return;

      const uid =
        auth.currentUser && isAuthorizedPrincipalUser(auth.currentUser)
          ? auth.currentUser.uid
          : 'sovereign-node-neilbalog07';
      const newId = `notif-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      const fallbackNotif: AppNotification = {
        id: newId,
        userId: uid,
        title: String(notifData.title || 'System Notification').slice(0, 200),
        message: String(notifData.message || '').slice(0, 1000),
        category: notifData.category,
        severity: notifData.severity,
        read: false,
        timestamp: new Date().toISOString(),
        linkTab: notifData.linkTab,
        actionLabel: notifData.actionLabel,
        source: notifData.source,
      };

      const token = getSovereignBackendToken();
      if (token && !notifData.localOnly && notifData.severity !== 'error') {
        try {
          const resp = await fetch('/api/notifications/dispatch', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-NEOXZ-Sovereign-Token': token,
            },
            body: JSON.stringify({
              id: newId,
              userId: uid,
              title: fallbackNotif.title,
              message: fallbackNotif.message,
              category: notifData.category,
              severity: notifData.severity,
              linkTab: notifData.linkTab,
              actionLabel: notifData.actionLabel,
              source: notifData.source || 'client-dispatch',
            }),
          });
          if (resp.ok) {
            const data = await resp.json();
            const serverNotif: AppNotification = {
              ...(data.notification || fallbackNotif),
              severity: notifData.severity || data.notification?.severity,
            };
            const isNew = !seenIdsRef.current.has(serverNotif.id);
            seenIdsRef.current.add(serverNotif.id);

            setNotifications((prev) => {
              if (prev.some((n) => n.id === serverNotif.id)) return prev;
              const next = sortNewestFirst([serverNotif, ...prev]).slice(0, 150);
              try {
                localStorage.setItem(`neoxz_notifications_${currentUserId}`, JSON.stringify(next));
              } catch {
                // ignore storage quota errors
              }
              return next;
            });

            if (isNew) {
              deliverLocalAlertEffects(serverNotif);
            }

            if (auth.currentUser && isAuthorizedPrincipalUser(auth.currentUser)) {
              setDoc(
                doc(db, 'notifications', serverNotif.id),
                toFirestoreNotification(serverNotif, auth.currentUser.uid)
              ).catch((err) => {
                console.warn('Saving notification to Firestore warning:', err);
              });
            }
            return;
          }
        } catch (err) {
          console.warn('Server notification dispatch fallback notice:', err);
        }
      }

      // Local + Firestore fallback when localOnly, error severity, or backend token unavailable
      seenIdsRef.current.add(fallbackNotif.id);
      setNotifications((prev) => {
        const updated = sortNewestFirst([fallbackNotif, ...prev]).slice(0, 150);
        try {
          localStorage.setItem(`neoxz_notifications_${currentUserId}`, JSON.stringify(updated));
        } catch {
          // ignore storage quota errors
        }
        return updated;
      });
      deliverLocalAlertEffects(fallbackNotif);

      if (auth.currentUser && isAuthorizedPrincipalUser(auth.currentUser)) {
        try {
          await setDoc(
            doc(db, 'notifications', fallbackNotif.id),
            toFirestoreNotification(fallbackNotif, auth.currentUser.uid)
          );
        } catch (err) {
          console.warn('Saving notification to Firestore warning:', err);
        }
      }
    },
    [currentUserId, deliverLocalAlertEffects, isCategoryAllowed]
  );

  const addNotification = useCallback(
    async (notif: {
      title: string;
      message: string;
      type?: NotificationSeverity;
      severity?: NotificationSeverity;
      category?: NotificationCategory;
      linkTab?: string;
      actionLabel?: string;
      source?: string;
    }) => {
      const severity = notif.severity ?? notif.type ?? 'info';
      const category: NotificationCategory =
        notif.category ??
        (severity === 'error' || severity === 'warning' ? 'important_event' : 'recommendation');
      await dispatchNotification({
        title: notif.title,
        message: notif.message,
        category,
        severity,
        linkTab: notif.linkTab,
        actionLabel: notif.actionLabel,
        source: notif.source,
        localOnly: severity === 'error',
      });
    },
    [dispatchNotification]
  );

  const recentErrorTimestampsRef = useRef<Map<string, number>>(new Map());

  const notifyError = useCallback(
    (title: string, messageOrErr: unknown, linkTab?: string) => {
      const message = extractErrorMessage(messageOrErr);
      const dedupeKey = `${title}::${message}`;
      const now = Date.now();
      const lastShown = recentErrorTimestampsRef.current.get(dedupeKey) ?? 0;
      if (now - lastShown < 5000) return;
      recentErrorTimestampsRef.current.set(dedupeKey, now);
      if (recentErrorTimestampsRef.current.size > 50) {
        const firstKey = recentErrorTimestampsRef.current.keys().next().value;
        if (firstKey) recentErrorTimestampsRef.current.delete(firstKey);
      }
      void dispatchNotification({
        title,
        message,
        category: 'important_event',
        severity: 'error',
        linkTab,
        source: 'error-handler',
        localOnly: true,
      });
    },
    [dispatchNotification]
  );

  const notifySuccess = useCallback(
    (title: string, message: string, linkTab?: string) => {
      void dispatchNotification({
        title,
        message,
        category: 'recommendation',
        severity: 'success',
        linkTab,
        source: 'ui-feedback',
        localOnly: true,
      });
    },
    [dispatchNotification]
  );

  const notifyWarning = useCallback(
    (title: string, message: string, linkTab?: string) => {
      void dispatchNotification({
        title,
        message,
        category: 'important_event',
        severity: 'warning',
        linkTab,
        source: 'ui-feedback',
        localOnly: true,
      });
    },
    [dispatchNotification]
  );

  const notifyInfo = useCallback(
    (title: string, message: string, linkTab?: string) => {
      void dispatchNotification({
        title,
        message,
        category: 'new_feature',
        severity: 'info',
        linkTab,
        source: 'ui-feedback',
        localOnly: true,
      });
    },
    [dispatchNotification]
  );

  // Global uncaught error and unhandled promise rejection capture
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleWindowError = (event: ErrorEvent) => {
      const msg = event.message || extractErrorMessage(event.error, '');
      if (!msg || msg.includes('ResizeObserver loop')) return;
      notifyError('Runtime Error Caught', msg);
    };

    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason;
      if (reason && typeof reason === 'object' && (reason as { name?: string }).name === 'AbortError') {
        return;
      }
      const msg = extractErrorMessage(reason, '');
      if (!msg || msg.includes('ResizeObserver loop')) return;
      notifyError('Unhandled Async Failure', msg);
    };

    window.addEventListener('error', handleWindowError);
    window.addEventListener('unhandledrejection', handleUnhandledRejection);
    return () => {
      window.removeEventListener('error', handleWindowError);
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
    };
  }, [notifyError]);

  // Trigger test alerts for each category via server WebSocket broadcast
  const triggerTestNotification = useCallback(
    async (category: NotificationCategory) => {
      if (category === 'important_event') {
        await dispatchNotification({
          title: 'DSS Real-time Node Handshake',
          message:
            'Zero-latency node synchronization handshake executed across WebSocket channel and Sovereign ledger.',
          category: 'important_event',
          linkTab: 'dashboard',
          actionLabel: 'Inspect Metrics',
          source: 'test-push',
        });
      } else if (category === 'new_feature') {
        await dispatchNotification({
          title: 'Quantum Hardware Transpiler v4 Released',
          message:
            'Upgraded Qiskit pulse calibration enables automated error mitigation on Heron 133Q processors.',
          category: 'new_feature',
          linkTab: 'quantum',
          actionLabel: 'View Quantum Tab',
          source: 'test-push',
        });
      } else {
        await dispatchNotification({
          title: 'Personalized Core Recommendation',
          message:
            'Activating OpenTelemetry streaming in Bindplane will enhance anomaly detection speed by 42%.',
          category: 'recommendation',
          linkTab: 'bindplane',
          actionLabel: 'Configure OTel',
          source: 'test-push',
        });
      }
    },
    [dispatchNotification]
  );

  const markAsRead = useCallback(
    async (id: string) => {
      setNotifications((prev) => {
        const next = prev.map((n) => (n.id === id ? { ...n, read: true } : n));
        localStorage.setItem(`neoxz_notifications_${currentUserId}`, JSON.stringify(next));
        return next;
      });

      const token = getSovereignBackendToken();
      if (token) {
        fetch(`/api/notifications/${encodeURIComponent(id)}/read`, {
          method: 'PATCH',
          headers: { 'X-NEOXZ-Sovereign-Token': token },
        }).catch(() => {});
      }

      if (auth.currentUser && isAuthorizedPrincipalUser(auth.currentUser)) {
        try {
          const docRef = doc(db, 'notifications', id);
          const snap = await getDoc(docRef);
          if (snap.exists()) {
            const existing = snap.data() as AppNotification;
            await setDoc(
              docRef,
              toFirestoreNotification({ ...existing, read: true }, auth.currentUser.uid)
            );
          }
        } catch (e) {
          console.warn('Failed marking notification read in Firestore:', e);
        }
      }
    },
    [currentUserId]
  );

  const markAllAsRead = useCallback(async () => {
    setNotifications((prev) => {
      const next = prev.map((n) => ({ ...n, read: true }));
      localStorage.setItem(`neoxz_notifications_${currentUserId}`, JSON.stringify(next));
      return next;
    });

    const token = getSovereignBackendToken();
    if (token) {
      fetch('/api/notifications/read-all', {
        method: 'POST',
        headers: { 'X-NEOXZ-Sovereign-Token': token },
      }).catch(() => {});
    }

    const fbUser = auth.currentUser;
    if (fbUser && isAuthorizedPrincipalUser(fbUser)) {
      notifications.forEach(async (n) => {
        if (!n.read) {
          try {
            await setDoc(
              doc(db, 'notifications', n.id),
              toFirestoreNotification({ ...n, read: true }, fbUser.uid)
            );
          } catch (e) {
            console.warn('Mark all as read sync warning:', e);
          }
        }
      });
    }
  }, [notifications, currentUserId]);

  const deleteNotification = useCallback(
    async (id: string) => {
      setNotifications((prev) => {
        const next = prev.filter((n) => n.id !== id);
        localStorage.setItem(`neoxz_notifications_${currentUserId}`, JSON.stringify(next));
        return next;
      });

      const token = getSovereignBackendToken();
      if (token) {
        fetch(`/api/notifications/${encodeURIComponent(id)}`, {
          method: 'DELETE',
          headers: { 'X-NEOXZ-Sovereign-Token': token },
        }).catch(() => {});
      }

      if (auth.currentUser && isAuthorizedPrincipalUser(auth.currentUser)) {
        try {
          await deleteDoc(doc(db, 'notifications', id));
        } catch (e) {
          console.warn('Failed deleting notification in Firestore:', e);
        }
      }
    },
    [currentUserId]
  );

  const clearAll = useCallback(async () => {
    const toDelete = [...notifications];
    setNotifications([]);
    localStorage.removeItem(`neoxz_notifications_${currentUserId}`);

    const token = getSovereignBackendToken();
    if (token) {
      fetch('/api/notifications', {
        method: 'DELETE',
        headers: { 'X-NEOXZ-Sovereign-Token': token },
      }).catch(() => {});
    }

    if (auth.currentUser && isAuthorizedPrincipalUser(auth.currentUser)) {
      for (const n of toDelete) {
        try {
          await deleteDoc(doc(db, 'notifications', n.id));
        } catch (e) {
          console.warn('Clear all warning:', e);
        }
      }
    }
  }, [notifications, currentUserId]);

  const dismissToast = useCallback(() => {
    setActiveToast(null);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        preferences,
        permissionStatus,
        wsStatus,
        activeClients,
        lastSyncedAt,
        reconnectWebSocket,
        requestPermission,
        updatePreferences,
        markAsRead,
        markAllAsRead,
        deleteNotification,
        clearAll,
        dispatchNotification,
        addNotification,
        notifyError,
        notifySuccess,
        notifyWarning,
        notifyInfo,
        triggerTestNotification,
        activeToast,
        dismissToast,
        isCenterOpen,
        setIsCenterOpen,
        isPreferencesModalOpen,
        setIsPreferencesModalOpen,
        onNavigateTab: navigateTabFn,
        setOnNavigateTab: (fn) => setNavigateTabFn(() => fn),
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};
