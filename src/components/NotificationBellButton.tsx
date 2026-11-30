import React from 'react';
import { useNotifications } from '../context/NotificationContext';
import { Bell } from 'lucide-react';

export const NotificationBellButton: React.FC = () => {
  const { unreadCount, wsStatus, isCenterOpen, setIsCenterOpen } = useNotifications();

  return (
    <button
      onClick={() => setIsCenterOpen(!isCenterOpen)}
      className={`relative p-2 rounded-lg transition-all cursor-pointer ${
        isCenterOpen
          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
          : 'text-gray-400 hover:text-white hover:bg-white/5'
      }`}
      title={
        unreadCount > 0
          ? `${unreadCount} unread notifications (${wsStatus === 'connected' ? 'WebSocket live' : wsStatus})`
          : `Notifications (${wsStatus === 'connected' ? 'WebSocket live' : wsStatus})`
      }
      aria-label="Toggle notifications"
    >
      <Bell className="w-5 h-5" />
      {wsStatus === 'connected' && unreadCount === 0 && (
        <span
          className="absolute bottom-1 right-1 h-2 w-2 rounded-full bg-emerald-400"
          aria-hidden="true"
        />
      )}
      {unreadCount > 0 && (
        <span className="absolute -top-1 -right-1 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white font-mono shadow-lg">
          {unreadCount > 9 ? '9+' : unreadCount}
        </span>
      )}
    </button>
  );
};
