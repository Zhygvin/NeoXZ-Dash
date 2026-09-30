export type NotificationCategory = 'important_event' | 'new_feature' | 'recommendation';

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  category: NotificationCategory;
  read: boolean;
  timestamp: string;
  linkTab?: string;
  actionLabel?: string;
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
