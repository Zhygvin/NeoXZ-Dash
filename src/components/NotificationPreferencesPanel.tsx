import React, { useState } from 'react';
import { useNotifications } from '../context/NotificationContext';
import { 
  Bell, 
  Volume2, 
  Sliders, 
  AlertTriangle, 
  Sparkles, 
  Lightbulb, 
  Check, 
  ShieldCheck, 
  Info, 
  RefreshCw, 
  Send,
  Wifi,
  WifiOff
} from 'lucide-react';
import { soundFX } from '../lib/notificationSound';
import { NotificationCategory } from '../types/notifications';

export const NotificationPreferencesPanel: React.FC = () => {
  const { 
    preferences, 
    updatePreferences, 
    permissionStatus, 
    wsStatus,
    activeClients,
    lastSyncedAt,
    reconnectWebSocket,
    requestPermission, 
    triggerTestNotification 
  } = useNotifications();

  const [requesting, setRequesting] = useState(false);
  const [testingCategory, setTestingCategory] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);

  const handleToggle = async (key: keyof typeof preferences, value: boolean) => {
    await updatePreferences({ [key]: value });
    setSaveStatus('Preferences saved to Cloud Firestore');
    setTimeout(() => setSaveStatus(null), 2500);
  };

  const handleRequestPush = async () => {
    setRequesting(true);
    try {
      const granted = await requestPermission();
      if (granted) {
        setSaveStatus('Browser Push Notifications authorized!');
      } else {
        setSaveStatus('Push permission was not granted by browser.');
      }
    } finally {
      setRequesting(false);
      setTimeout(() => setSaveStatus(null), 3000);
    }
  };

  const handleTestCategory = async (cat: NotificationCategory) => {
    setTestingCategory(cat);
    try {
      await triggerTestNotification(cat);
    } finally {
      setTimeout(() => setTestingCategory(null), 600);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Info */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
        <div>
          <h3 className="text-base font-semibold text-white flex items-center gap-2">
            <Sliders className="w-5 h-5 text-emerald-400" />
            Notification & Push Alert Preferences
          </h3>
          <p className="text-xs text-gray-400 mt-0.5">
            Configure delivery channels, browser desktop push notifications, sound alerts, and topic subscriptions.
          </p>
        </div>
        {saveStatus && (
          <div className="flex items-center gap-1.5 px-3 py-1 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-mono animate-in fade-in">
            <Check className="w-3.5 h-3.5" />
            <span>{saveStatus}</span>
          </div>
        )}
      </div>

      {/* Real-Time WebSocket Delivery Stream Card */}
      <div className="glass-panel border border-white/10 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white/[0.02]">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            {wsStatus === 'connected' ? (
              <Wifi className="w-4 h-4 text-emerald-400" />
            ) : wsStatus === 'connecting' || wsStatus === 'reconnecting' ? (
              <RefreshCw className="w-4 h-4 text-amber-400 animate-spin" />
            ) : (
              <WifiOff className="w-4 h-4 text-gray-400" />
            )}
            <span className="text-sm font-semibold text-white">Real-Time WebSocket Stream</span>
            <span
              className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                wsStatus === 'connected'
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                  : wsStatus === 'connecting' || wsStatus === 'reconnecting'
                  ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                  : 'bg-white/5 text-gray-400 border-white/10'
              }`}
            >
              {wsStatus === 'connected'
                ? 'CONNECTED'
                : wsStatus === 'reconnecting'
                ? 'RECONNECTING'
                : wsStatus === 'connecting'
                ? 'CONNECTING'
                : 'STANDBY'}
            </span>
          </div>
          <p className="text-xs text-gray-400 font-mono">
            Endpoint: /ws/notifications · Active clients: {activeClients}
            {lastSyncedAt ? ` · Last frame: ${new Date(lastSyncedAt).toLocaleTimeString()}` : ''}
          </p>
        </div>

        <button
          type="button"
          onClick={reconnectWebSocket}
          className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-cyan-300 border border-cyan-500/20 text-xs font-mono flex items-center gap-1.5 transition-colors cursor-pointer self-start sm:self-center shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Reconnect WS</span>
        </button>
      </div>

      {/* Browser Push Notification Permission Card */}
      <div className="glass-panel border border-white/10 rounded-xl p-5 space-y-4 bg-white/[0.02]">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-white">Browser Push Notifications</span>
              {permissionStatus === 'granted' && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-mono">
                  <ShieldCheck className="w-3 h-3" />
                  AUTHORIZED
                </span>
              )}
              {permissionStatus === 'denied' && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-500/10 text-red-400 border border-red-500/20 text-[10px] font-mono">
                  DENIED BY BROWSER
                </span>
              )}
              {permissionStatus === 'default' && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[10px] font-mono">
                  PERMISSION REQUIRED
                </span>
              )}
              {permissionStatus === 'unsupported' && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-gray-500/10 text-gray-400 border border-gray-500/20 text-[10px] font-mono">
                  NOT SUPPORTED
                </span>
              )}
            </div>
            <p className="text-xs text-gray-400 leading-relaxed max-w-xl">
              Receive native operating system desktop push alerts for critical infrastructure events and DSS settlements even when the tab is running in the background.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {permissionStatus !== 'granted' && permissionStatus !== 'unsupported' ? (
              <button
                onClick={handleRequestPush}
                disabled={requesting}
                className="px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-black text-xs font-semibold rounded-lg shadow transition-all flex items-center gap-1.5 cursor-pointer"
              >
                {requesting ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Bell className="w-3.5 h-3.5" />}
                <span>Authorize Push</span>
              </button>
            ) : (
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={preferences.pushEnabled}
                  disabled={permissionStatus !== 'granted'}
                  onChange={(e) => handleToggle('pushEnabled', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
              </label>
            )}
          </div>
        </div>

        {permissionStatus === 'denied' && (
          <div className="flex items-center gap-2 p-2.5 rounded-lg bg-red-500/10 border border-red-500/20 text-xs text-red-300">
            <Info className="w-4 h-4 shrink-0 text-red-400" />
            <span>
              Notifications are currently blocked by your browser settings. To enable them, click the padlock / site settings icon in your address bar and toggle Notifications to "Allow".
            </span>
          </div>
        )}
      </div>

      {/* Delivery Channels */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Sound alerts */}
        <div className="glass-panel border border-white/10 rounded-xl p-4 flex items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Volume2 className="w-4 h-4 text-emerald-400" />
              <span className="text-sm font-medium text-white">Audio Chime Alerts</span>
            </div>
            <p className="text-xs text-gray-400">
              Plays a subtle, harmonious synthesized tone when new alerts arrive.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => soundFX.playChime('important_event')}
              className="text-[11px] font-mono px-2 py-1 rounded bg-white/5 hover:bg-white/10 text-gray-300 border border-white/10 transition-colors cursor-pointer"
              title="Test audio chime"
            >
              Test Chime
            </button>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={preferences.soundEnabled}
                onChange={(e) => handleToggle('soundEnabled', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500"></div>
            </label>
          </div>
        </div>

        {/* In-app toasts */}
        <div className="glass-panel border border-white/10 rounded-xl p-4 flex items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-cyan-400" />
              <span className="text-sm font-medium text-white">In-App Toast Banners</span>
            </div>
            <p className="text-xs text-gray-400">
              Presents real-time floating visual toast cards on screen.
            </p>
          </div>

          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={preferences.toastsEnabled}
              onChange={(e) => handleToggle('toastsEnabled', e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-9 h-5 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-cyan-500"></div>
          </label>
        </div>
      </div>

      {/* Category Subscriptions & Real-Time Test Suite */}
      <div className="space-y-3">
        <h4 className="text-xs font-semibold text-gray-400 tracking-wider uppercase font-mono">
          ALERT CATEGORY SUBSCRIPTIONS & TEST DISPATCH
        </h4>

        <div className="space-y-3">
          {/* Important Events */}
          <div className="glass-panel border border-white/10 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-white">Important Events</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20">
                    HIGH PRIORITY
                  </span>
                </div>
                <p className="text-xs text-gray-400 mt-1">
                  Discrete Sovereign Settlement handshakes, ledger anomalies, node disconnects, and quantum job completions.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 self-end sm:self-center">
              <button
                onClick={() => handleTestCategory('important_event')}
                disabled={testingCategory === 'important_event'}
                className="px-2.5 py-1 text-xs font-mono rounded bg-white/5 hover:bg-white/10 text-amber-300 border border-amber-500/20 transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3 h-3" />
                <span>Test Alert</span>
              </button>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={preferences.importantEvents}
                  onChange={(e) => handleToggle('importantEvents', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
              </label>
            </div>
          </div>

          {/* New Features */}
          <div className="glass-panel border border-white/10 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-white">New Features</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                    PLATFORM RELEASES
                  </span>
                </div>
                <p className="text-xs text-gray-400 mt-1">
                  Updates on Qiskit Runtime quantum processors, Bindplane telemetry additions, and Google Workspace integrations.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 self-end sm:self-center">
              <button
                onClick={() => handleTestCategory('new_feature')}
                disabled={testingCategory === 'new_feature'}
                className="px-2.5 py-1 text-xs font-mono rounded bg-white/5 hover:bg-white/10 text-cyan-300 border border-cyan-500/20 transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3 h-3" />
                <span>Test Alert</span>
              </button>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={preferences.newFeatures}
                  onChange={(e) => handleToggle('newFeatures', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cyan-500"></div>
              </label>
            </div>
          </div>

          {/* Personalized Recommendations */}
          <div className="glass-panel border border-white/10 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0">
                <Lightbulb className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-white">Personalized Recommendations</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    AI INSIGHTS
                  </span>
                </div>
                <p className="text-xs text-gray-400 mt-1">
                  Transpiler optimization recommendations, energy efficiency insights, and autonomous node-to-node routing tuning.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 self-end sm:self-center">
              <button
                onClick={() => handleTestCategory('recommendation')}
                disabled={testingCategory === 'recommendation'}
                className="px-2.5 py-1 text-xs font-mono rounded bg-white/5 hover:bg-white/10 text-emerald-300 border border-emerald-500/20 transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3 h-3" />
                <span>Test Alert</span>
              </button>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={preferences.recommendations}
                  onChange={(e) => handleToggle('recommendations', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
