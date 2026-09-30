import React, { useEffect } from 'react';
import { useNotifications } from '../context/NotificationContext';
import { 
  AlertTriangle, 
  Sparkles, 
  Lightbulb, 
  X, 
  ArrowRight, 
  Volume2 
} from 'lucide-react';

interface NotificationToastProps {
  onNavigateTab?: (tab: string) => void;
}

export const NotificationToast: React.FC<NotificationToastProps> = ({ onNavigateTab }) => {
  const { activeToast, dismissToast } = useNotifications();

  useEffect(() => {
    if (!activeToast) return;
    const timer = setTimeout(() => {
      dismissToast();
    }, 6000);
    return () => clearTimeout(timer);
  }, [activeToast, dismissToast]);

  if (!activeToast) return null;

  const getCategoryConfig = (cat: string) => {
    switch (cat) {
      case 'important_event':
        return {
          icon: <AlertTriangle className="w-5 h-5 text-amber-400" />,
          badgeBg: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
          label: 'IMPORTANT EVENT',
          border: 'border-amber-500/30'
        };
      case 'new_feature':
        return {
          icon: <Sparkles className="w-5 h-5 text-cyan-400" />,
          badgeBg: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
          label: 'NEW FEATURE',
          border: 'border-cyan-500/30'
        };
      default:
        return {
          icon: <Lightbulb className="w-5 h-5 text-emerald-400" />,
          badgeBg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
          label: 'RECOMMENDATION',
          border: 'border-emerald-500/30'
        };
    }
  };

  const config = getCategoryConfig(activeToast.category);

  return (
    <div className="fixed bottom-6 right-6 z-50 max-w-md w-full animate-in fade-in slide-in-from-bottom-5 duration-300">
      <div className={`glass-panel bg-[#0d1117]/95 backdrop-blur-xl border ${config.border} p-4 rounded-xl shadow-2xl space-y-3 relative`}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-white/5 border border-white/10 shrink-0">
              {config.icon}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded border font-semibold ${config.badgeBg}`}>
                  {config.label}
                </span>
                <span className="text-[11px] text-gray-500 font-mono">Just now</span>
              </div>
              <h4 className="text-sm font-semibold text-white mt-1 leading-snug">
                {activeToast.title}
              </h4>
            </div>
          </div>
          <button
            onClick={dismissToast}
            className="text-gray-400 hover:text-white p-1 rounded-md hover:bg-white/5 transition-colors cursor-pointer"
            title="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-gray-300 leading-relaxed pl-1">
          {activeToast.message}
        </p>

        <div className="flex items-center justify-between pt-1 border-t border-white/5">
          <div className="flex items-center gap-1.5 text-[10px] text-gray-500 font-mono">
            <Volume2 className="w-3 h-3 text-emerald-400/70" />
            <span>Chime Active</span>
          </div>

          {activeToast.linkTab && onNavigateTab && (
            <button
              onClick={() => {
                if (activeToast.linkTab) onNavigateTab(activeToast.linkTab);
                dismissToast();
              }}
              className="inline-flex items-center gap-1.5 text-xs text-emerald-400 hover:text-emerald-300 font-medium transition-colors cursor-pointer"
            >
              <span>{activeToast.actionLabel || 'View Details'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
