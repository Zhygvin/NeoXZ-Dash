import React from 'react';
import { useNotifications } from '../context/NotificationContext';
import { NotificationPreferencesPanel } from './NotificationPreferencesPanel';
import { X, Sliders } from 'lucide-react';

export const NotificationPreferencesModal: React.FC = () => {
  const { isPreferencesModalOpen, setIsPreferencesModalOpen } = useNotifications();

  if (!isPreferencesModalOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/70 backdrop-blur-md"
        onClick={() => setIsPreferencesModalOpen(false)}
      />

      {/* Modal Dialog */}
      <div className="relative w-full max-w-2xl bg-[#090d13] border border-white/10 rounded-2xl shadow-2xl overflow-hidden z-10 animate-in fade-in zoom-in-95 duration-200">
        {/* Top Header */}
        <div className="p-4 sm:px-6 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white tracking-wide font-mono uppercase">
                PUSH NOTIFICATION PREFERENCES
              </h2>
              <p className="text-[11px] text-gray-400 font-mono">
                Manage automated system notifications & personalized alerts
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsPreferencesModalOpen(false)}
            className="p-1.5 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white transition-colors cursor-pointer"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 max-h-[75vh] overflow-y-auto">
          <NotificationPreferencesPanel />
        </div>

        {/* Modal Footer */}
        <div className="p-3 sm:px-6 bg-white/[0.02] border-t border-white/10 flex items-center justify-end">
          <button
            onClick={() => setIsPreferencesModalOpen(false)}
            className="px-4 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-mono font-medium transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
