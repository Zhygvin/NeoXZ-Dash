import React, { useState } from 'react';
import { useNotifications } from '../context/NotificationContext';
import { 
  Bell, 
  CheckCheck, 
  Trash2, 
  X, 
  Settings, 
  AlertTriangle, 
  Sparkles, 
  Lightbulb, 
  ArrowRight, 
  Check, 
  Send,
  Wifi,
  WifiOff,
  RefreshCw,
  XCircle,
  CheckCircle2,
  Info
} from 'lucide-react';
import { NotificationCategory, AppNotification } from '../types/notifications';

interface NotificationCenterProps {
  onNavigateTab?: (tab: string) => void;
}

export const NotificationCenter: React.FC<NotificationCenterProps> = ({ onNavigateTab }) => {
  const { 
    notifications, 
    unreadCount, 
    wsStatus,
    activeClients,
    reconnectWebSocket,
    isCenterOpen, 
    setIsCenterOpen, 
    setIsPreferencesModalOpen,
    markAsRead, 
    markAllAsRead, 
    deleteNotification, 
    clearAll, 
    triggerTestNotification 
  } = useNotifications();

  const [activeFilter, setActiveFilter] = useState<'all' | NotificationCategory>('all');
  const [testingCategory, setTestingCategory] = useState<string | null>(null);

  if (!isCenterOpen) return null;

  const filteredNotifications = notifications.filter((n) => {
    if (activeFilter === 'all') return true;
    return n.category === activeFilter;
  });

  const getRelativeTime = (isoString: string) => {
    try {
      const now = Date.now();
      const diffSec = Math.floor((now - new Date(isoString).getTime()) / 1000);
      if (diffSec < 60) return 'Just now';
      if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
      if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
      return `${Math.floor(diffSec / 86400)}d ago`;
    } catch {
      return 'Recent';
    }
  };

  const getCategoryConfig = (notif: AppNotification) => {
    if (notif.severity === 'error') {
      return {
        icon: <XCircle className="w-4 h-4 text-rose-400" />,
        bg: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
        label: 'ERROR'
      };
    }
    if (notif.severity === 'success') {
      return {
        icon: <CheckCircle2 className="w-4 h-4 text-emerald-400" />,
        bg: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
        label: 'SUCCESS'
      };
    }
    if (notif.severity === 'info') {
      return {
        icon: <Info className="w-4 h-4 text-cyan-400" />,
        bg: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
        label: 'INFO'
      };
    }
    switch (notif.category) {
      case 'important_event':
        return {
          icon: <AlertTriangle className="w-4 h-4 text-amber-400" />,
          bg: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
          label: 'IMPORTANT EVENT'
        };
      case 'new_feature':
        return {
          icon: <Sparkles className="w-4 h-4 text-cyan-400" />,
          bg: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
          label: 'NEW FEATURE'
        };
      case 'recommendation':
        return {
          icon: <Lightbulb className="w-4 h-4 text-emerald-400" />,
          bg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
          label: 'RECOMMENDATION'
        };
    }
  };

  const handleTestTrigger = async (cat: NotificationCategory) => {
    setTestingCategory(cat);
    try {
      await triggerTestNotification(cat);
    } finally {
      setTimeout(() => setTestingCategory(null), 500);
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm"
        onClick={() => setIsCenterOpen(false)}
      />

      {/* Floating Center Drawer / Panel */}
      <div className="fixed top-16 right-4 sm:right-6 w-full max-w-lg z-50 animate-in fade-in slide-in-from-top-4 duration-200">
        <div className="glass-panel bg-[#090d13]/95 backdrop-blur-2xl border border-white/10 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
          {/* Header */}
          <div className="p-4 sm:px-6 border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                <Bell className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-white tracking-wide uppercase font-mono">
                    NOTIFICATIONS
                  </h3>
                  {unreadCount > 0 && (
                    <span className="px-2 py-0.5 rounded bg-red-500/20 text-red-400 border border-red-500/30 text-[10px] font-mono font-bold">
                      {unreadCount} NEW
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 text-[11px] font-mono mt-0.5">
                  <span
                    className={`inline-flex items-center gap-1 ${
                      wsStatus === 'connected'
                        ? 'text-emerald-400'
                        : wsStatus === 'connecting' || wsStatus === 'reconnecting'
                        ? 'text-amber-400'
                        : 'text-gray-400'
                    }`}
                  >
                    {wsStatus === 'connected' ? (
                      <Wifi className="w-3 h-3" />
                    ) : wsStatus === 'connecting' || wsStatus === 'reconnecting' ? (
                      <RefreshCw className="w-3 h-3 animate-spin" />
                    ) : (
                      <WifiOff className="w-3 h-3" />
                    )}
                    <span>
                      {wsStatus === 'connected'
                        ? `WS Live · ${Math.max(1, activeClients)} client${activeClients === 1 ? '' : 's'}`
                        : wsStatus === 'reconnecting'
                        ? 'WS Reconnecting'
                        : wsStatus === 'connecting'
                        ? 'WS Connecting'
                        : 'WS Standby'}
                    </span>
                  </span>
                  {wsStatus !== 'connected' && (
                    <button
                      type="button"
                      onClick={reconnectWebSocket}
                      className="text-cyan-400 hover:text-cyan-300 underline cursor-pointer"
                    >
                      Reconnect
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => {
                  setIsCenterOpen(false);
                  setIsPreferencesModalOpen(true);
                }}
                className="p-1.5 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white transition-colors cursor-pointer"
                title="Notification Preferences"
              >
                <Settings className="w-4 h-4" />
              </button>
              {unreadCount > 0 && (
                <button
                  onClick={markAllAsRead}
                  className="p-1.5 rounded-lg hover:bg-white/10 text-gray-400 hover:text-emerald-400 transition-colors cursor-pointer"
                  title="Mark all as read"
                >
                  <CheckCheck className="w-4 h-4" />
                </button>
              )}
              <button
                onClick={() => setIsCenterOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white transition-colors cursor-pointer"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Quick Test Bar */}
          <div className="px-4 sm:px-6 py-2 bg-white/[0.02] border-b border-white/5 flex items-center justify-between gap-2 overflow-x-auto text-[11px] font-mono">
            <span className="text-gray-500 uppercase shrink-0">Test Push:</span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={() => handleTestTrigger('important_event')}
                disabled={testingCategory === 'important_event'}
                className="px-2 py-0.5 rounded bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/20 transition-all flex items-center gap-1 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-2.5 h-2.5" />
                <span>Event</span>
              </button>
              <button
                onClick={() => handleTestTrigger('new_feature')}
                disabled={testingCategory === 'new_feature'}
                className="px-2 py-0.5 rounded bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 border border-cyan-500/20 transition-all flex items-center gap-1 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-2.5 h-2.5" />
                <span>Feature</span>
              </button>
              <button
                onClick={() => handleTestTrigger('recommendation')}
                disabled={testingCategory === 'recommendation'}
                className="px-2 py-0.5 rounded bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 transition-all flex items-center gap-1 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-2.5 h-2.5" />
                <span>Recommend</span>
              </button>
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center px-4 sm:px-6 pt-3 pb-2 gap-2 border-b border-white/5 overflow-x-auto text-xs font-mono">
            <button
              onClick={() => setActiveFilter('all')}
              className={`px-3 py-1 rounded-md transition-colors cursor-pointer shrink-0 ${
                activeFilter === 'all'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              onClick={() => setActiveFilter('important_event')}
              className={`px-3 py-1 rounded-md transition-colors cursor-pointer shrink-0 ${
                activeFilter === 'important_event'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              Events ({notifications.filter((n) => n.category === 'important_event').length})
            </button>
            <button
              onClick={() => setActiveFilter('new_feature')}
              className={`px-3 py-1 rounded-md transition-colors cursor-pointer shrink-0 ${
                activeFilter === 'new_feature'
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              Features ({notifications.filter((n) => n.category === 'new_feature').length})
            </button>
            <button
              onClick={() => setActiveFilter('recommendation')}
              className={`px-3 py-1 rounded-md transition-colors cursor-pointer shrink-0 ${
                activeFilter === 'recommendation'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              Insights ({notifications.filter((n) => n.category === 'recommendation').length})
            </button>
          </div>

          {/* Notification List Body */}
          <div className="overflow-y-auto p-4 sm:px-6 space-y-3 flex-1 divide-y divide-white/5">
            {filteredNotifications.length === 0 ? (
              <div className="py-12 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mx-auto text-gray-500">
                  <Bell className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-sm font-medium text-white">No notifications in this filter</p>
                  <p className="text-xs text-gray-500 mt-1">
                    System events, releases, and personalized recommendations will appear here.
                  </p>
                </div>
              </div>
            ) : (
              filteredNotifications.map((n) => {
                const config = getCategoryConfig(n);
                return (
                  <div
                    key={n.id}
                    className={`pt-3 first:pt-0 pb-1 group transition-all ${
                      !n.read ? 'opacity-100' : 'opacity-75 hover:opacity-100'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5 flex-1">
                        <div className="p-1.5 rounded bg-white/5 border border-white/10 shrink-0 mt-0.5">
                          {config.icon}
                        </div>
                        <div className="space-y-1 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={`text-[9px] font-mono px-1.5 py-0.2 rounded border font-semibold ${config.bg}`}>
                              {config.label}
                            </span>
                            {!n.read && (
                              <span className="text-[9px] font-mono text-emerald-400 uppercase tracking-wider font-semibold">
                                Unread
                              </span>
                            )}
                            <span className="text-[10px] text-gray-500 font-mono">
                              {getRelativeTime(n.timestamp)}
                            </span>
                          </div>

                          <h4 className="text-xs font-semibold text-white leading-snug">
                            {n.title}
                          </h4>

                          <p className="text-[11px] text-gray-300 leading-relaxed">
                            {n.message}
                          </p>

                          {n.linkTab && (
                            <div className="pt-1">
                              <button
                                onClick={() => {
                                  markAsRead(n.id);
                                  if (n.linkTab && onNavigateTab) {
                                    onNavigateTab(n.linkTab);
                                    setIsCenterOpen(false);
                                  }
                                }}
                                className="inline-flex items-center gap-1 text-[11px] text-emerald-400 hover:text-emerald-300 font-mono transition-colors cursor-pointer"
                              >
                                <span>{n.actionLabel || 'Navigate to module'}</span>
                                <ArrowRight className="w-3 h-3" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
                        {!n.read && (
                          <button
                            onClick={() => markAsRead(n.id)}
                            className="p-1 rounded text-gray-400 hover:text-emerald-400 transition-colors cursor-pointer"
                            title="Mark as read"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          onClick={() => deleteNotification(n.id)}
                          className="p-1 rounded text-gray-400 hover:text-red-400 transition-colors cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div className="p-3 sm:px-6 bg-white/[0.02] border-t border-white/10 flex items-center justify-between text-xs font-mono">
            <button
              onClick={() => {
                setIsCenterOpen(false);
                setIsPreferencesModalOpen(true);
              }}
              className="text-gray-400 hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5 text-emerald-400" />
              <span>Notification Preferences</span>
            </button>

            {notifications.length > 0 && (
              <button
                onClick={clearAll}
                className="text-gray-500 hover:text-red-400 flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                <span>Clear All</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  );
};
