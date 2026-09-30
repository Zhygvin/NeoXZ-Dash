import React from 'react';
import { useNotifications } from '../context/NotificationContext';
import { Bell } from 'lucide-react';

export const NotificationBellButton: React.FC = () => {
  const { unreadCount, isCenterOpen, setIsCenterOpen } = useNotifications();

  return (
    <button
      onClick={() => setIsCenterOpen(!isCenterOpen)}
      className={`relative p-2 rounded-lg transition-all cursor-pointer ${
        isCenterOpen 
          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' 
          : 'text-gray-400 hover:text-white hover:bg-white/5'
      }`}
      title={unreadCount > 0 ? `${unreadCount} unread notifications` : 'Notifications'}
      aria-label="Toggle notifications"
    >
      <Bell className="w-5 h-5" />
      {unreadCount > 0 && (
        <span className="absolute -top-1 -right-1 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white font-mono shadow-lg animate-pulse">
          {unreadCount > 9 ? '9+' : unreadCount}
        </span>
      )}
    </button>
  );
};
