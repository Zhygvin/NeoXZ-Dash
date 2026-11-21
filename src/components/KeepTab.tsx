import React, { useState, useEffect } from 'react';
import { 
  FileText, Plus, Trash2, RefreshCw, CheckCircle, Search, Pin, AlertTriangle
} from 'lucide-react';
import { 
  listKeepNotes, createKeepNote, deleteKeepNote, KeepNote 
} from '../lib/workspace';
import { isValidGoogleAccessToken } from '../lib/firebase';
import WorkspaceAuthBanner from './WorkspaceAuthBanner';

interface KeepTabProps {
  token: string;
}

export default function KeepTab({ token }: KeepTabProps) {
  const [notes, setNotes] = useState<KeepNote[]>([]);
  const [selectedNoteName, setSelectedNoteName] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // New Note fields
  const [newTitle, setNewTitle] = useState('');
  const [newText, setNewText] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadNotes = async () => {
    setLoading(true);
    setError(null);
    try {
      const allNotes = await listKeepNotes(token);
      setNotes(allNotes);
      if (allNotes.length > 0 && !selectedNoteName) {
        setSelectedNoteName(allNotes[0].name);
      }
    } catch (err: any) {
      console.error(err);
      setError('Could not establish Keep notes connection buffer.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotes();
  }, [token]);

  const handleCreateNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() && !newText.trim()) return;
    setIsCreating(true);
    setError(null);
    setSuccess(null);
    try {
      const created = await createKeepNote(token, newTitle, newText);
      setNewTitle('');
      setNewText('');
      setSuccess(`Note "${created.title || 'Untitled Note'}" deployed to Keep memory!`);
      
      // Reload lists and select the new note
      const allNotes = await listKeepNotes(token);
      setNotes(allNotes);
      setSelectedNoteName(created.name);
    } catch (err: any) {
      console.error(err);
      setError('Failed to deploy note: ' + err.message);
    } finally {
      setIsCreating(false);
    }
  };

  const handleDelete = async (noteName: string) => {
    const targetNote = notes.find(n => n.name === noteName);
    const confirmed = window.confirm(
      `Are you sure you want to permanently delete note "${targetNote?.title || 'Untitled Note'}"? This action cannot be undone.`
    );
    if (!confirmed) return;

    setError(null);
    setSuccess(null);
    try {
      await deleteKeepNote(token, noteName);
      setSuccess('Note destroyed and removed from ledger.');
      const allNotes = await listKeepNotes(token);
      setNotes(allNotes);
      if (allNotes.length > 0) {
        setSelectedNoteName(allNotes[0].name);
      } else {
        setSelectedNoteName('');
      }
    } catch (err: any) {
      console.error(err);
      setError('Deletion failed: ' + err.message);
    }
  };

  const activeNote = notes.find(n => n.name === selectedNoteName);

  const filteredNotes = notes.filter(n => {
    const titleMatch = n.title?.toLowerCase().includes(searchQuery.toLowerCase());
    const textMatch = n.body?.text?.text?.toLowerCase().includes(searchQuery.toLowerCase());
    return titleMatch || textMatch;
  });

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h2 className="text-xl font-semibold text-white flex items-center gap-2">
          <FileText className="w-5 h-5 text-emerald-400" />
          Google Keep Integration Nodes
        </h2>
        <p className="text-xs text-gray-400 mt-1">Sovereign scratchpad for engineering logs, credentials records, and task guidelines.</p>
      </div>

      {!isValidGoogleAccessToken(token) && (
        <WorkspaceAuthBanner
          variant="compact"
          serviceName="Google Keep"
        />
      )}

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 text-xs text-red-400 font-mono">
          {error}
        </div>
      )}

      {success && (
        <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-4 text-xs text-emerald-400 flex items-center gap-2">
          <CheckCircle className="w-4 h-4" />
          <span>{success}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Note Creator Form */}
        <div className="space-y-6">
          <div className="glass-panel border border-white/10 rounded-xl p-6 space-y-4">
            <h3 className="text-sm font-semibold text-white tracking-wider uppercase font-mono border-b border-white/5 pb-2 flex items-center gap-2">
              <Plus className="w-4 h-4 text-emerald-400" />
              CREATE KEEP NOTE
            </h3>
            <form onSubmit={handleCreateNote} className="space-y-3">
              <div>
                <label className="block text-[10px] font-mono text-gray-400 uppercase mb-1">Title</label>
                <input 
                  type="text" 
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Wise ledger access guidelines"
                  className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-xs text-white placeholder-gray-500 focus:border-emerald-400/50 outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono text-gray-400 uppercase mb-1">Text Content</label>
                <textarea 
                  value={newText}
                  onChange={(e) => setNewText(e.target.value)}
                  placeholder="Write your note description..."
                  rows={4}
                  className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-xs text-white placeholder-gray-500 focus:border-emerald-400/50 outline-none resize-none font-mono"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={isCreating}
                className="w-full bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white font-medium py-2 rounded text-xs transition-colors cursor-pointer"
              >
                {isCreating ? 'Deploying...' : 'Deploy Note'}
              </button>
            </form>
          </div>

          {/* Directory Search & List */}
          <div className="glass-panel border border-white/10 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-white/5 pb-2">
              <h3 className="text-sm font-semibold text-white tracking-wider uppercase font-mono">
                NOTES INDEX
              </h3>
              <button 
                onClick={loadNotes}
                disabled={loading}
                className="p-1 hover:bg-white/5 rounded text-gray-400 hover:text-white transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {/* Search Input */}
            <div className="relative">
              <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-gray-500" />
              <input 
                type="text"
                placeholder="Search notes..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-lg pl-9 pr-4 py-2 text-xs text-white placeholder-gray-500 focus:border-emerald-400/50 outline-none"
              />
            </div>

            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
              {filteredNotes.map((note) => (
                <div
                  key={note.name}
                  onClick={() => setSelectedNoteName(note.name)}
                  className={`w-full text-left p-3 rounded-lg border transition-all flex items-start gap-2 cursor-pointer relative group ${
                    selectedNoteName === note.name 
                      ? 'bg-emerald-500/10 border-emerald-500/30' 
                      : 'bg-white/5 border-white/5 hover:bg-white/10'
                  }`}
                >
                  <Pin className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${selectedNoteName === note.name ? 'text-emerald-400' : 'text-gray-500'}`} />
                  <div className="min-w-0 pr-6">
                    <p className="text-xs font-medium text-gray-200 truncate">{note.title || 'Untitled Note'}</p>
                    <p className="text-[10px] text-gray-500 font-mono mt-0.5 truncate">{note.body?.text?.text || '(Empty Body)'}</p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(note.name);
                    }}
                    className="absolute right-3 top-3 opacity-0 group-hover:opacity-100 p-1 hover:bg-red-500/10 text-gray-400 hover:text-red-400 rounded transition-all"
                    title="Delete Note"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}

              {filteredNotes.length === 0 && !loading && (
                <div className="text-center py-8 text-xs text-gray-500 font-mono">
                  NO NOTES FOUND.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Note Content Viewer */}
        <div className="lg:col-span-2">
          {loading ? (
            <div className="glass-panel border border-white/10 rounded-xl p-12 flex flex-col items-center justify-center gap-3">
              <div className="w-8 h-8 rounded-full border-2 border-emerald-500/30 border-t-emerald-400 animate-spin" />
              <span className="text-xs font-mono text-gray-500 tracking-widest uppercase">INITIALIZING TELEMETRY STREAM...</span>
            </div>
          ) : activeNote ? (
            <div className="glass-panel border border-white/10 rounded-xl p-6 space-y-6 flex flex-col h-full min-h-[400px]">
              <div className="flex items-start justify-between gap-4 border-b border-white/5 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[9px] font-mono text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/10 uppercase font-bold tracking-wider">
                      KEEP NOTE BUFFER
                    </span>
                    {activeNote.name.includes('local') && (
                      <span className="text-[9px] font-mono text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/10 uppercase font-bold tracking-wider">
                        SECURE LOCAL SYNCED
                      </span>
                    )}
                  </div>
                  <h3 className="text-lg font-semibold text-white mt-2">{activeNote.title || 'Untitled Note'}</h3>
                  <p className="text-[10px] text-gray-500 font-mono mt-0.5">RESOURCE: {activeNote.name}</p>
                </div>
                <button
                  onClick={() => handleDelete(activeNote.name)}
                  className="bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 px-3 py-1.5 rounded text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete Note
                </button>
              </div>

              <div className="flex-1 bg-black/30 border border-white/5 rounded-xl p-6 font-mono text-xs text-gray-300 leading-relaxed whitespace-pre-wrap overflow-y-auto max-h-[400px]">
                {activeNote.body?.text?.text || 'No text content.'}
              </div>

              {activeNote.name.includes('local') && (
                <div className="flex items-start gap-2 p-3 bg-amber-500/5 border border-amber-500/10 rounded-lg">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <p className="text-[10px] text-gray-400 leading-normal uppercase">
                    Note is saved in the local Secure Cache as the consumer Google Keep API scopes require a Google Workspace Enterprise project configuration to modify external brands. Your data is active, secured, and safely persistent in your local browser storage.
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="glass-panel border border-white/10 rounded-xl p-12 text-center text-gray-500 space-y-3 flex flex-col items-center justify-center min-h-[400px]">
              <FileText className="w-12 h-12 text-gray-600 mx-auto" />
              <p className="text-sm font-mono uppercase tracking-wider">No Note Selected</p>
              <p className="text-xs text-gray-500">Deploy a new instruction note or choose an existing record from the index sidebar.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
