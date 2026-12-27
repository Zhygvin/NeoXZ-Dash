export type NotificationCategory = 'important_event' | 'new_feature' | 'recommendation';

export type NotificationSeverity = 'info' | 'success' | 'warning' | 'error';

export type RealtimeConnectionStatus =
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'disconnected';

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  category: NotificationCategory;
  severity?: NotificationSeverity;
  read: boolean;
  timestamp: string;
  linkTab?: string;
  actionLabel?: string;
  source?: string;
}

export interface NotificationPreferences {
  userId: string;
  pushEnabled: boolean;
  soundEnabled: boolean;
  toastsEnabled: boolean;
  importantEvents: boolean;
  newFeatures: boolean;
  recommendations: boolean;
  updatedAt: string;
}

export type PushPermissionStatus = 'default' | 'granted' | 'denied' | 'unsupported';
