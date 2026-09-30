import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { db, auth } from '../lib/firebase';
import { 
  collection, 
  doc, 
  getDoc, 
  setDoc, 
  deleteDoc, 
  getDocs, 
  query, 
  where 
} from 'firebase/firestore';
import { 
  AppNotification, 
  NotificationCategory, 
  NotificationPreferences, 
  PushPermissionStatus 
} from '../types/notifications';
import { soundFX } from '../lib/notificationSound';

const DEFAULT_PREFERENCES: NotificationPreferences = {
  userId: 'guest',
  pushEnabled: true,
  soundEnabled: true,
  toastsEnabled: true,
  importantEvents: true,
  newFeatures: true,
  recommendations: true,
  updatedAt: new Date().toISOString()
};

const SEED_NOTIFICATIONS: (userId: string) => AppNotification[] = (userId: string) => [
  {
    id: `notif-seed-1-${userId.slice(-6)}`,
    userId,
    title: 'DSS Autonomous Handshake Verified',
    message: 'Discrete Sovereign Settlement background handshake reached 9.8/10 security resilience with zero message-tier overhead.',
    category: 'important_event',
    read: false,
    timestamp: new Date(Date.now() - 1000 * 60 * 15).toISOString(), // 15 mins ago
    linkTab: 'dashboard',
    actionLabel: 'View Settlement'
  },
  {
    id: `notif-seed-2-${userId.slice(-6)}`,
    userId,
    title: 'IBM Quantum Hardware Bound',
    message: 'IBM Quantum Cloud CRN node registered. Eagle (127Q) and Heron (133Q) processors are ready for Qiskit runtime jobs.',
    category: 'new_feature',
    read: false,
    timestamp: new Date(Date.now() - 1000 * 60 * 65).toISOString(), // 1 hr ago
    linkTab: 'quantum',
    actionLabel: 'Explore Quantum'
  },
  {
    id: `notif-seed-3-${userId.slice(-6)}`,
    userId,
    title: 'Transpiler Optimization Suggestion',
    message: 'Optimization level 3 is recommended for quantum circuits on ibm_sherbrooke to reduce CNOT depth and improve fidelity.',
    category: 'recommendation',
    read: true,
    timestamp: new Date(Date.now() - 1000 * 60 * 180).toISOString(), // 3 hrs ago
    linkTab: 'quantum',
    actionLabel: 'Tune Transpiler'
  }
];

interface NotificationContextType {
  notifications: AppNotification[];
  unreadCount: number;
  preferences: NotificationPreferences;
  permissionStatus: PushPermissionStatus;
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
    linkTab?: string;
    actionLabel?: string;
  }) => Promise<void>;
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

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [preferences, setPreferences] = useState<NotificationPreferences>(DEFAULT_PREFERENCES);
  const [permissionStatus, setPermissionStatus] = useState<PushPermissionStatus>('default');
  const [activeToast, setActiveToast] = useState<AppNotification | null>(null);
  const [isCenterOpen, setIsCenterOpen] = useState(false);
  const [isPreferencesModalOpen, setIsPreferencesModalOpen] = useState(false);
  const [navigateTabFn, setNavigateTabFn] = useState<((tab: string) => void) | undefined>(undefined);

  // Detect current browser push permission
  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setPermissionStatus(Notification.permission as PushPermissionStatus);
    } else {
      setPermissionStatus('unsupported');
    }
  }, []);

  // Sync preferences and notification stream on auth state or mount
  const currentUserId = auth.currentUser?.uid || 'sovereign-guest';

  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      // 1. Load Preferences
      try {
        const localKey = `neoxz_notif_prefs_${currentUserId}`;
        const cachedPrefs = localStorage.getItem(localKey);
        if (cachedPrefs) {
          try {
            setPreferences(JSON.parse(cachedPrefs));
          } catch (e) {
            console.warn('Failed parsing cached prefs', e);
          }
        }

        if (auth.currentUser) {
          const prefRef = doc(db, 'notificationPreferences', auth.currentUser.uid);
          const prefSnap = await getDoc(prefRef);
          if (prefSnap.exists()) {
            const data = prefSnap.data() as NotificationPreferences;
            if (isMounted) {
              setPreferences(data);
              localStorage.setItem(localKey, JSON.stringify(data));
            }
          } else {
            // Seed initial preferences in Firestore
            const initial: NotificationPreferences = {
              ...DEFAULT_PREFERENCES,
              userId: auth.currentUser.uid,
              updatedAt: new Date().toISOString()
            };
            await setDoc(prefRef, initial);
            if (isMounted) {
              setPreferences(initial);
              localStorage.setItem(localKey, JSON.stringify(initial));
            }
          }
        }
      } catch (err) {
        console.warn('Firestore notification preferences load warning:', err);
      }

      // 2. Load Notifications
      try {
        const localNotifKey = `neoxz_notifications_${currentUserId}`;
        const cachedNotifs = localStorage.getItem(localNotifKey);
        let loadedNotifs: AppNotification[] = [];

        if (cachedNotifs) {
          try {
            loadedNotifs = JSON.parse(cachedNotifs);
          } catch (e) {
            console.warn('Failed parsing cached notifs', e);
          }
        }

        if (auth.currentUser) {
          const notifsCol = collection(db, 'notifications');
          const q = query(notifsCol, where('userId', '==', auth.currentUser.uid));
          const snapshot = await getDocs(q);
          const fromDb: AppNotification[] = [];
          snapshot.forEach((d) => {
            fromDb.push({ id: d.id, ...d.data() } as AppNotification);
          });

          if (fromDb.length > 0) {
            // Sort newest first
            loadedNotifs = fromDb.sort(
              (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
            );
          } else if (loadedNotifs.length === 0) {
            // Seed default alerts to show user capabilities immediately
            const seeds = SEED_NOTIFICATIONS(auth.currentUser.uid);
            for (const s of seeds) {
              try {
                await setDoc(doc(db, 'notifications', s.id), s);
              } catch (e) {
                console.warn('Seed alert firestore warning:', e);
              }
            }
            loadedNotifs = seeds;
          }
        } else if (loadedNotifs.length === 0) {
          loadedNotifs = SEED_NOTIFICATIONS('sovereign-guest');
        }

        if (isMounted) {
          setNotifications(loadedNotifs);
          localStorage.setItem(localNotifKey, JSON.stringify(loadedNotifs));
        }
      } catch (err) {
        console.warn('Firestore notification load warning:', err);
        if (isMounted && notifications.length === 0) {
          setNotifications(SEED_NOTIFICATIONS(currentUserId));
        }
      }
    }

    loadData();

    return () => {
      isMounted = false;
    };
  }, [currentUserId]);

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
      
      // Update pushEnabled preference accordingly
      await updatePreferences({ pushEnabled: isGranted });
      return isGranted;
    } catch (e) {
      console.warn('Push permission request error:', e);
      return false;
    }
  }, []);

  // Update preferences with Firestore & local sync
  const updatePreferences = useCallback(
    async (updates: Partial<NotificationPreferences>) => {
      setPreferences((prev) => {
        const next: NotificationPreferences = {
          ...prev,
          ...updates,
          updatedAt: new Date().toISOString()
        };

        const localKey = `neoxz_notif_prefs_${currentUserId}`;
        localStorage.setItem(localKey, JSON.stringify(next));

        if (auth.currentUser) {
          setDoc(doc(db, 'notificationPreferences', auth.currentUser.uid), next).catch((err) => {
            console.warn('Failed saving notification preferences to Firestore:', err);
          });
        }
        return next;
      });
    },
    [currentUserId]
  );

  // Dispatch a notification across configured delivery channels
  const dispatchNotification = useCallback(
    async (notifData: {
      title: string;
      message: string;
      category: NotificationCategory;
      linkTab?: string;
      actionLabel?: string;
    }) => {
      // Check user preferences for category
      if (notifData.category === 'important_event' && !preferences.importantEvents) return;
      if (notifData.category === 'new_feature' && !preferences.newFeatures) return;
      if (notifData.category === 'recommendation' && !preferences.recommendations) return;

      const uid = auth.currentUser?.uid || 'sovereign-guest';
      const newId = `notif-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      const newNotif: AppNotification = {
        id: newId,
        userId: uid,
        title: notifData.title,
        message: notifData.message,
        category: notifData.category,
        read: false,
        timestamp: new Date().toISOString(),
        linkTab: notifData.linkTab,
        actionLabel: notifData.actionLabel
      };

      // 1. Update state & localStorage
      setNotifications((prev) => {
        const updated = [newNotif, ...prev];
        localStorage.setItem(`neoxz_notifications_${currentUserId}`, JSON.stringify(updated));
        return updated;
      });

      // 2. Play Audio Chime if enabled
      if (preferences.soundEnabled) {
        soundFX.playChime(notifData.category);
      }

      // 3. Show In-App Toast if enabled
      if (preferences.toastsEnabled) {
        setActiveToast(newNotif);
      }

      // 4. Send Browser Desktop Push if granted and enabled
      if (preferences.pushEnabled && typeof window !== 'undefined' && 'Notification' in window) {
        if (Notification.permission === 'granted') {
          try {
            const browserNotif = new Notification(newNotif.title, {
              body: newNotif.message,
              icon: '/favicon.ico',
              tag: newNotif.id
            });
            browserNotif.onclick = () => {
              window.focus();
              if (newNotif.linkTab && navigateTabFn) {
                navigateTabFn(newNotif.linkTab);
              }
              browserNotif.close();
            };
          } catch (err) {
            console.warn('Native notification invocation failed:', err);
          }
        }
      }

      // 5. Persist to Firestore
      if (auth.currentUser) {
        try {
          await setDoc(doc(db, 'notifications', newId), newNotif);
        } catch (err) {
          console.warn('Saving notification to Firestore warning:', err);
        }
      }
    },
    [preferences, currentUserId, navigateTabFn]
  );

  // Trigger test alerts for each category
  const triggerTestNotification = useCallback(
    async (category: NotificationCategory) => {
      if (category === 'important_event') {
        await dispatchNotification({
          title: 'DSS Real-time Node Handshake',
          message: 'Zero-latency node synchronization handshake executed across Asian Cloud Run container node and Firestore ledger.',
          category: 'important_event',
          linkTab: 'dashboard',
          actionLabel: 'Inspect Metrics'
        });
      } else if (category === 'new_feature') {
        await dispatchNotification({
          title: 'Quantum Hardware Transpiler v4 Released',
          message: 'Upgraded Qiskit pulse calibration enables automated error mitigation on Heron 133Q processors.',
          category: 'new_feature',
          linkTab: 'quantum',
          actionLabel: 'View Quantum Tab'
        });
      } else {
        await dispatchNotification({
          title: 'Personalized Core Recommendation',
          message: 'Activating OpenTelemetry streaming in Bindplane will enhance anomaly detection speed by 42%.',
          category: 'recommendation',
          linkTab: 'bindplane',
          actionLabel: 'Configure OTel'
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

      if (auth.currentUser) {
        try {
          const docRef = doc(db, 'notifications', id);
          const snap = await getDoc(docRef);
          if (snap.exists()) {
            await setDoc(docRef, { ...snap.data(), read: true });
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

    if (auth.currentUser) {
      notifications.forEach(async (n) => {
        if (!n.read) {
          try {
            await setDoc(doc(db, 'notifications', n.id), { ...n, read: true });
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

      if (auth.currentUser) {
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

    if (auth.currentUser) {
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
        requestPermission,
        updatePreferences,
        markAsRead,
        markAllAsRead,
        deleteNotification,
        clearAll,
        dispatchNotification,
        triggerTestNotification,
        activeToast,
        dismissToast,
        isCenterOpen,
        setIsCenterOpen,
        isPreferencesModalOpen,
        setIsPreferencesModalOpen,
        onNavigateTab: navigateTabFn,
        setOnNavigateTab: (fn) => setNavigateTabFn(() => fn)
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
