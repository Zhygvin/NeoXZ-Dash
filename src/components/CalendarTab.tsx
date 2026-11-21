import React, { useState, useEffect } from 'react';
import { 
  Calendar as CalendarIcon, Plus, RefreshCw, Clock, MapPin, AlignLeft, CheckCircle 
} from 'lucide-react';
import { listCalendarEvents, createCalendarEvent, isWorkspaceAuthError, CalendarEvent } from '../lib/workspace';
import { isValidGoogleAccessToken } from '../lib/firebase';
import WorkspaceAuthBanner from './WorkspaceAuthBanner';

interface CalendarTabProps {
  token: string;
}

export default function CalendarTab({ token }: CalendarTabProps) {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Form State
  const [summary, setSummary] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [startDate, setStartDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endDate, setEndDate] = useState('');
  const [endTime, setEndTime] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const hasGoogleAuth = isValidGoogleAccessToken(token);

  const loadEvents = async () => {
    if (!isValidGoogleAccessToken(token)) {
      setEvents([]);
      setError(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await listCalendarEvents(token);
      setEvents(data);
    } catch (err: any) {
      if (isWorkspaceAuthError(err)) {
        console.warn('Calendar authorization required:', err.message);
        setEvents([]);
        setError(null);
      } else {
        console.error(err);
        setError('Failed to fetch calendar schedules. Please confirm Calendar scope permissions.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvents();
    
    // Set default dates in form to today
    const today = new Date().toISOString().split('T')[0];
    setStartDate(today);
    setEndDate(today);
    setStartTime('10:00');
    setEndTime('11:00');
  }, [token]);

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!summary.trim() || !startDate || !startTime || !endDate || !endTime) return;
    
    setIsCreating(true);
    setError(null);
    setSuccessMsg(null);
    
    // Format start/end dateTimes to full ISO strings
    const startISO = new Date(`${startDate}T${startTime}:00`).toISOString();
    const endISO = new Date(`${endDate}T${endTime}:00`).toISOString();
    
    try {
      await createCalendarEvent(token, summary, startISO, endISO, description, location);
      
      // Reset form title/desc
      setSummary('');
      setDescription('');
      setLocation('');
      
      setSuccessMsg('Calendar schedule node allocated and deployed successfully.');
      loadEvents();
    } catch (err: any) {
      console.error(err);
      setError('Event allocation failed: ' + err.message);
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-white flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-emerald-400" />
            Google Calendar Scheduler
          </h2>
          <p className="text-xs text-gray-400 mt-1">Audit, register, and allocate scheduling milestones inside the cloud calendar engine.</p>
        </div>

        <button
          onClick={loadEvents}
          className="p-2 bg-white/5 border border-white/10 hover:bg-white/10 text-gray-300 hover:text-white rounded-lg transition-colors flex items-center gap-1.5 self-start sm:self-center font-mono text-xs"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Sync Schedules
        </button>
      </div>

      {!hasGoogleAuth && (
        <WorkspaceAuthBanner
          serviceName="Google Calendar"
          description="Sign in with Google to view upcoming events and schedule milestones on your primary calendar."
        />
      )}

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 text-xs text-red-400">
          {error}
        </div>
      )}

      {successMsg && (
        <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-4 text-xs text-emerald-400 flex items-center gap-2">
          <CheckCircle className="w-4 h-4" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Create Scheduling Node */}
        <div className="glass-panel border border-white/10 rounded-xl p-5 space-y-4 h-fit">
          <h3 className="text-sm font-semibold text-white tracking-wider uppercase font-mono border-b border-white/5 pb-2">
            ALLOCATE EVENT NODE
          </h3>
          <form onSubmit={handleCreateEvent} className="space-y-4">
            <div>
              <label className="block text-xs text-gray-400 font-mono mb-1.5">EVENT SUMMARY (TITLE)</label>
              <input
                type="text"
                placeholder="e.g., Q3 Operations Audit"
                value={summary}
                onChange={e => setSummary(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-lg p-2.5 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-emerald-500 font-mono"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-gray-400 font-mono mb-1.5">START DATE</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={e => setStartDate(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-gray-400 font-mono mb-1.5">START TIME</label>
                <input
                  type="time"
                  value={startTime}
                  onChange={e => setStartTime(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-gray-400 font-mono mb-1.5">END DATE</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={e => setEndDate(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-gray-400 font-mono mb-1.5">END TIME</label>
                <input
                  type="time"
                  value={endTime}
                  onChange={e => setEndTime(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-gray-400 font-mono mb-1.5">LOCATION COORD</label>
              <input
                type="text"
                placeholder="e.g., Boardroom Alpha or Remote Meet"
                value={location}
                onChange={e => setLocation(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-lg p-2.5 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-emerald-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs text-gray-400 font-mono mb-1.5">EVENT BRIEF DESCRIPTION</label>
              <textarea
                placeholder="Enter briefing notes or agenda..."
                value={description}
                onChange={e => setDescription(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-lg p-2.5 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-emerald-500 font-mono h-20 resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={isCreating}
              className="w-full bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-lg py-2.5 px-4 text-xs font-semibold tracking-wider font-mono uppercase flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {isCreating ? 'Allocating Event...' : 'Allocate Event Node'}
            </button>
          </form>
        </div>

        {/* Right Columns: Upcoming Schedules list */}
        <div className="lg:col-span-2 glass-panel border border-white/10 rounded-xl p-5 flex flex-col min-h-[350px]">
          <h3 className="text-sm font-semibold text-white tracking-wider uppercase font-mono border-b border-white/5 pb-2 mb-4">
            UPCOMING SCHEDULE MONITOR
          </h3>

          <div className="flex-1 overflow-y-auto max-h-[500px] space-y-3 pr-2">
            {loading ? (
              <div className="h-full flex flex-col items-center justify-center gap-3 py-16">
                <div className="w-5 h-5 rounded-full border border-emerald-500/30 border-t-emerald-400 animate-spin" />
                <span className="text-[10px] font-mono text-gray-500 tracking-widest uppercase">TUNING SCHEDULE CHANNELS...</span>
              </div>
            ) : events.length > 0 ? (
              events.map(evt => (
                <div key={evt.id} className="bg-white/5 border border-white/5 hover:border-white/15 rounded-xl p-4 transition-all space-y-2">
                  <div className="flex justify-between items-start gap-4">
                    <h4 className="text-xs font-semibold text-white tracking-wide font-mono">
                      {evt.summary}
                    </h4>
                    <span className="text-[10px] text-emerald-400 font-mono bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded shrink-0">
                      ALLOCATED
                    </span>
                  </div>

                  {evt.description && (
                    <p className="text-[11px] text-gray-400 line-clamp-2">
                      {evt.description}
                    </p>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-white/5 text-[10px] font-mono text-gray-400">
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3 h-3 text-emerald-400 shrink-0" />
                      <span>{new Date(evt.start).toLocaleString()}</span>
                    </div>
                    {evt.location && (
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3 h-3 text-cyan-400 shrink-0" />
                        <span className="truncate" title={evt.location}>{evt.location}</span>
                      </div>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="h-full flex items-center justify-center py-16 text-gray-500 font-mono text-xs">
                No active calendar allocations scheduled.
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
