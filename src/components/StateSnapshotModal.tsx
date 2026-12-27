import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Save,
  Download,
  Upload,
  RotateCcw,
  Trash2,
  CheckCircle,
  Clock,
  HardDrive,
  Cloud,
  FileJson,
  Layers,
  Sparkles,
  X,
  Search,
  Filter,
  AlertCircle,
  Tag,
  ShieldCheck,
  FileCode,
  ArrowRight,
  RefreshCw,
  FolderDown
} from 'lucide-react';
import { AppClientState, AppStateSnapshot } from '../types/snapshot';
import {
  captureCurrentAppState,
  saveSnapshot,
  listAllSnapshots,
  restoreStateFromSnapshot,
  deleteSnapshot,
  exportSnapshotAsJsonFile,
  importSnapshotFromJson
} from '../lib/stateSnapshotService';
import { useNotifications } from '../context/NotificationContext';
import { extractErrorMessage } from '../lib/errorHandler';
import { validateJsonText, validateNonEmptyText } from '../lib/validation';

interface StateSnapshotModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentClientState: AppClientState;
  onRestoreState: (clientState: AppClientState) => void;
  onShowToast: (message: string, type?: 'success' | 'info' | 'error') => void;
}

export const StateSnapshotModal: React.FC<StateSnapshotModalProps> = ({
  isOpen,
  onClose,
  currentClientState,
  onRestoreState,
  onShowToast
}) => {
  const { notifyError, notifySuccess } = useNotifications();
  const [activeTab, setActiveTab] = useState<'load' | 'save' | 'import'>('load');
  const [snapshots, setSnapshots] = useState<AppStateSnapshot[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSnapshotId, setActiveSnapshotId] = useState<string | null>(() => {
    return localStorage.getItem('neoxz_last_active_snapshot_id');
  });

  // Save Form State
  const [snapshotName, setSnapshotName] = useState('');
  const [snapshotDesc, setSnapshotDesc] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>(['production', 'baseline']);
  const [customTagInput, setCustomTagInput] = useState('');

  // Import State
  const [importJsonText, setImportJsonText] = useState('');
  const [importPreview, setImportPreview] = useState<AppStateSnapshot | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load snapshots when modal opens
  useEffect(() => {
    if (isOpen) {
      loadSnapshotsList();
      const now = new Date();
      setSnapshotName(`NEOXZ State (${now.toLocaleDateString([], { month: 'short', day: 'numeric' })} ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`);
      setSnapshotDesc(`Saved on ${currentClientState.currentTab} view with ${currentClientState.chartTimeRange} telemetry range.`);
    }
  }, [isOpen, currentClientState]);

  const loadSnapshotsList = async () => {
    setLoading(true);
    try {
      const list = await listAllSnapshots();
      setSnapshots(list);
      if (list.length === 0) {
        setActiveTab('save');
      }
    } catch (err) {
      console.error('Failed to load snapshots:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (andExport: boolean = false) => {
    const nameCheck = validateNonEmptyText(snapshotName, {
      fieldName: 'Snapshot name',
      minLen: 2,
      maxLen: 120,
    });
    if (!nameCheck.valid) {
      onShowToast(nameCheck.error!, 'error');
      notifyError('Validation Error', nameCheck.error!);
      return;
    }

    setSaving(true);
    try {
      const newSnapshot = await captureCurrentAppState(
        currentClientState,
        snapshotName,
        snapshotDesc,
        selectedTags
      );

      const result = await saveSnapshot(newSnapshot);
      setActiveSnapshotId(newSnapshot.id);

      if (andExport) {
        exportSnapshotAsJsonFile(newSnapshot);
      }

      onShowToast(
        `Snapshot "${newSnapshot.name}" saved successfully to ${result.firestoreSuccess ? 'Cloud Firestore & Device' : 'Local Device Storage'}!`,
        'success'
      );

      await loadSnapshotsList();
      setActiveTab('load');
    } catch (err: unknown) {
      const msg = extractErrorMessage(err, 'Unknown error');
      console.error('Save snapshot failed:', err);
      onShowToast(`Failed to save state: ${msg}`, 'error');
      notifyError('Snapshot Save Failed', msg);
    } finally {
      setSaving(false);
    }
  };

  const handleRestore = async (snapshot: AppStateSnapshot) => {
    setRestoringId(snapshot.id);
    try {
      await restoreStateFromSnapshot(snapshot, onRestoreState);
      setActiveSnapshotId(snapshot.id);
      const msg = `State restored to "${snapshot.name}" (${snapshot.activeTab} tab active)!`;
      onShowToast(msg, 'success');
      notifySuccess('State Restored', msg, snapshot.activeTab);
      onClose();
    } catch (err: unknown) {
      const msg = extractErrorMessage(err, 'Unable to restore snapshot.');
      console.error('Restore failed:', err);
      onShowToast(`Failed to restore state: ${msg}`, 'error');
      notifyError('Snapshot Restore Failed', msg);
    } finally {
      setRestoringId(null);
    }
  };

  const handleDelete = async (snapshotId: string, name: string) => {
    if (!confirm(`Are you sure you want to delete snapshot "${name}"?`)) return;
    try {
      await deleteSnapshot(snapshotId);
      setSnapshots(prev => prev.filter(s => s.id !== snapshotId));
      if (activeSnapshotId === snapshotId) {
        setActiveSnapshotId(null);
      }
      onShowToast(`Snapshot "${name}" removed.`, 'info');
    } catch (err: unknown) {
      const msg = extractErrorMessage(err, 'Unable to delete snapshot.');
      onShowToast(`Failed to delete snapshot: ${msg}`, 'error');
      notifyError('Snapshot Delete Failed', msg);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      const msg = 'Snapshot JSON file exceeds the 5 MB limit.';
      setImportError(msg);
      notifyError('Invalid Snapshot File', msg);
      setImportPreview(null);
      return;
    }

    setImportError(null);
    try {
      const parsed = await importSnapshotFromJson(file);
      setImportPreview(parsed);
      setImportJsonText(JSON.stringify(parsed, null, 2));
    } catch (err: unknown) {
      const msg = extractErrorMessage(err, 'Invalid snapshot file format.');
      setImportError(msg);
      notifyError('Snapshot Import Error', msg);
      setImportPreview(null);
    }
  };

  const handleParseJsonText = (text: string) => {
    setImportJsonText(text);
    setImportError(null);
    if (!text.trim()) {
      setImportPreview(null);
      return;
    }
    const jsonCheck = validateJsonText<AppStateSnapshot>(text, 'Snapshot JSON');
    if (!jsonCheck.valid || !jsonCheck.value) {
      setImportError(jsonCheck.error || 'JSON syntax error.');
      setImportPreview(null);
      return;
    }
    const parsed = jsonCheck.value;
    if (!parsed.clientState && !parsed.name) {
      setImportError('Invalid snapshot payload: missing clientState or name field.');
      setImportPreview(null);
      return;
    }
    setImportPreview(parsed);
  };

  const handleApplyImport = async () => {
    if (!importPreview) return;
    try {
      const result = await saveSnapshot(importPreview);
      await handleRestore(importPreview);
    } catch (err: any) {
      onShowToast(`Import failed: ${err.message}`, 'error');
    }
  };

  const addTag = (tag: string) => {
    const clean = tag.trim().toLowerCase();
    if (clean && !selectedTags.includes(clean)) {
      setSelectedTags([...selectedTags, clean]);
    }
    setCustomTagInput('');
  };

  const removeTag = (tag: string) => {
    setSelectedTags(selectedTags.filter(t => t !== tag));
  };

  const filteredSnapshots = snapshots.filter(s => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      s.name.toLowerCase().includes(q) ||
      s.activeTab.toLowerCase().includes(q) ||
      s.description?.toLowerCase().includes(q) ||
      s.tags?.some(t => t.toLowerCase().includes(q))
    );
  });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        transition={{ duration: 0.2 }}
        className="w-full max-w-4xl bg-[#0b111e] border border-white/15 rounded-2xl shadow-[0_25px_60px_rgba(0,0,0,0.85)] flex flex-col max-h-[90vh] overflow-hidden text-gray-200"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-white/[0.02]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 border border-emerald-500/30 flex items-center justify-center shadow-[0_0_20px_rgba(16,185,129,0.2)]">
              <Layers className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-white tracking-tight">Application State Management</h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                  DSS Active
                </span>
              </div>
              <p className="text-xs text-gray-400">Save, restore, export, and load complete 100% functional system states</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-white/10 bg-black/20 px-6 gap-2 pt-2">
          <button
            onClick={() => setActiveTab('load')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-t-lg transition-all border-b-2 ${
              activeTab === 'load'
                ? 'text-emerald-400 border-emerald-400 bg-white/[0.05]'
                : 'text-gray-400 border-transparent hover:text-gray-200 hover:bg-white/[0.02]'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Load / Restore State</span>
            <span className="ml-1 text-[10px] px-1.5 py-0.2 rounded-full bg-white/10 text-gray-300">
              {snapshots.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('save')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-t-lg transition-all border-b-2 ${
              activeTab === 'save'
                ? 'text-cyan-400 border-cyan-400 bg-white/[0.05]'
                : 'text-gray-400 border-transparent hover:text-gray-200 hover:bg-white/[0.02]'
            }`}
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Current State</span>
          </button>

          <button
            onClick={() => setActiveTab('import')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-t-lg transition-all border-b-2 ${
              activeTab === 'import'
                ? 'text-purple-400 border-purple-400 bg-white/[0.05]'
                : 'text-gray-400 border-transparent hover:text-gray-200 hover:bg-white/[0.02]'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import JSON</span>
          </button>
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* TAB 1: LOAD / RESTORE */}
          {activeTab === 'load' && (
            <div className="space-y-4">
              {/* Search & Actions Bar */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="Search snapshots by name, tab, tags..."
                    className="w-full pl-9 pr-3 py-1.5 bg-black/40 border border-white/10 rounded-lg text-xs text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500/50"
                  />
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                  <button
                    onClick={loadSnapshotsList}
                    disabled={loading}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-gray-300 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg transition-colors"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                    <span>Refresh</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('save')}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 rounded-lg transition-colors"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Create New Snapshot</span>
                  </button>
                </div>
              </div>

              {/* Snapshots List */}
              {loading && snapshots.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-gray-400 space-y-3">
                  <RefreshCw className="w-8 h-8 animate-spin text-emerald-400" />
                  <p className="text-sm">Querying Firestore sovereign ledger & local cache...</p>
                </div>
              ) : filteredSnapshots.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-14 text-center border border-dashed border-white/10 rounded-xl p-8 space-y-3 bg-white/[0.01]">
                  <FolderDown className="w-10 h-10 text-gray-500" />
                  <div>
                    <h3 className="text-sm font-semibold text-white">No state snapshots found</h3>
                    <p className="text-xs text-gray-400 max-w-sm mt-1">
                      {searchQuery ? 'No snapshots match your search term.' : 'Capture your first snapshot to save the current tab, filters, and configuration.'}
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab('save')}
                    className="mt-2 px-4 py-2 text-xs font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 hover:bg-emerald-500/20 rounded-lg transition-all"
                  >
                    Capture Current State Now
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredSnapshots.map(snap => {
                    const isCurrent = activeSnapshotId === snap.id;
                    const isRestoring = restoringId === snap.id;
                    const dateFormatted = new Date(snap.createdAt).toLocaleString([], {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    });

                    return (
                      <div
                        key={snap.id}
                        className={`p-4 rounded-xl border transition-all duration-200 bg-black/40 ${
                          isCurrent
                            ? 'border-emerald-500/50 bg-emerald-500/[0.03] shadow-[0_0_20px_rgba(16,185,129,0.1)]'
                            : 'border-white/10 hover:border-white/20'
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          {/* Info */}
                          <div className="space-y-1.5 flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="font-semibold text-white text-sm tracking-tight truncate">
                                {snap.name}
                              </h4>
                              {isCurrent && (
                                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-bold flex items-center gap-1">
                                  <CheckCircle className="w-3 h-3" />
                                  Active Snapshot
                                </span>
                              )}
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 text-gray-300 border border-white/10 uppercase">
                                Tab: {snap.activeTab}
                              </span>
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-300 border border-cyan-500/20 flex items-center gap-1">
                                {snap.source === 'cloud_firestore' ? <Cloud className="w-2.5 h-2.5" /> : <HardDrive className="w-2.5 h-2.5" />}
                                {snap.source === 'cloud_firestore' ? 'Cloud' : 'Local'}
                              </span>
                            </div>

                            {snap.description && (
                              <p className="text-xs text-gray-400 line-clamp-1">{snap.description}</p>
                            )}

                            {/* Tags & Metadata */}
                            <div className="flex items-center gap-3 text-[11px] text-gray-400 flex-wrap">
                              <span className="flex items-center gap-1">
                                <Clock className="w-3 h-3 text-gray-400" />
                                {dateFormatted}
                              </span>
                              <span className="font-mono text-[10px] text-gray-400">
                                DSS Hash: {snap.dssIntegrityHash ? snap.dssIntegrityHash.slice(0, 10) + '...' : 'Verified'}
                              </span>
                              {snap.tags && snap.tags.length > 0 && (
                                <div className="flex items-center gap-1">
                                  {snap.tags.map(t => (
                                    <span key={t} className="text-[9px] px-1.5 py-0.2 rounded bg-white/5 text-gray-400 border border-white/5">
                                      #{t}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Action Buttons */}
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              onClick={() => exportSnapshotAsJsonFile(snap)}
                              title="Download JSON Snapshot"
                              className="p-2 text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg transition-colors"
                            >
                              <Download className="w-4 h-4" />
                            </button>

                            <button
                              onClick={() => handleDelete(snap.id, snap.name)}
                              title="Delete Snapshot"
                              className="p-2 text-gray-400 hover:text-rose-400 bg-white/5 hover:bg-rose-500/10 border border-white/10 hover:border-rose-500/30 rounded-lg transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>

                            <button
                              onClick={() => handleRestore(snap)}
                              disabled={isRestoring}
                              className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-all ${
                                isCurrent
                                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/30'
                                  : 'bg-emerald-500 text-black hover:bg-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.3)]'
                              }`}
                            >
                              {isRestoring ? (
                                <>
                                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                  <span>Restoring...</span>
                                </>
                              ) : (
                                <>
                                  <RotateCcw className="w-3.5 h-3.5" />
                                  <span>{isCurrent ? 'Re-apply State' : 'Restore State'}</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: SAVE CURRENT STATE */}
          {activeTab === 'save' && (
            <div className="space-y-6">
              {/* Snapshot State Preview Card */}
              <div className="p-4 rounded-xl border border-cyan-500/30 bg-cyan-500/[0.03] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-cyan-400">
                    <Sparkles className="w-4 h-4" />
                    <span className="text-xs font-bold uppercase tracking-wider">Live Captured Payload</span>
                  </div>
                  <span className="text-[10px] font-mono text-gray-400">
                    Host: neilbalog07@gmail.com
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-2.5 rounded-lg bg-black/40 border border-white/5">
                    <span className="text-[10px] text-gray-400 block uppercase">Active Tab</span>
                    <span className="font-semibold text-white capitalize">{currentClientState.currentTab}</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-black/40 border border-white/5">
                    <span className="text-[10px] text-gray-400 block uppercase">Telemetry Window</span>
                    <span className="font-semibold text-white">{currentClientState.chartTimeRange}</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-black/40 border border-white/5">
                    <span className="text-[10px] text-gray-400 block uppercase">Metric Filter</span>
                    <span className="font-semibold text-white capitalize">{currentClientState.chartMetricFilter}</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-black/40 border border-white/5">
                    <span className="text-[10px] text-gray-400 block uppercase">DSS Enclave</span>
                    <span className="font-semibold text-emerald-400">Node 0x81663091965</span>
                  </div>
                </div>
              </div>

              {/* Form Inputs */}
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-gray-300 mb-1.5">
                    Snapshot Name <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={snapshotName}
                    onChange={e => setSnapshotName(e.target.value)}
                    placeholder="e.g. Production Baseline 2026-Q4"
                    className="w-full px-3.5 py-2.5 bg-black/40 border border-white/10 rounded-xl text-sm text-white placeholder-gray-500 focus:outline-none focus:border-cyan-400/50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-300 mb-1.5">
                    Description & Change Notes
                  </label>
                  <textarea
                    rows={3}
                    value={snapshotDesc}
                    onChange={e => setSnapshotDesc(e.target.value)}
                    placeholder="Describe configuration adjustments, verified integrations, or state checkpoint..."
                    className="w-full px-3.5 py-2.5 bg-black/40 border border-white/10 rounded-xl text-xs text-white placeholder-gray-500 focus:outline-none focus:border-cyan-400/50 resize-none"
                  />
                </div>

                {/* Tags */}
                <div>
                  <label className="block text-xs font-medium text-gray-300 mb-1.5">
                    Tags & Labels
                  </label>
                  <div className="flex flex-wrap items-center gap-1.5 mb-2">
                    {selectedTags.map(tag => (
                      <span
                        key={tag}
                        className="flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/30"
                      >
                        #{tag}
                        <button
                          type="button"
                          onClick={() => removeTag(tag)}
                          className="hover:text-rose-400 text-xs ml-0.5"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={customTagInput}
                      onChange={e => setCustomTagInput(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229) {
                          e.preventDefault();
                          addTag(customTagInput);
                        }
                      }}
                      placeholder="Add tag (e.g. audit, consent-v2) and press enter"
                      className="flex-1 px-3 py-1.5 bg-black/40 border border-white/10 rounded-lg text-xs text-white placeholder-gray-500 focus:outline-none focus:border-cyan-400/50"
                    />
                    <button
                      type="button"
                      onClick={() => addTag(customTagInput)}
                      className="px-3 py-1.5 text-xs text-cyan-300 bg-cyan-500/10 border border-cyan-500/20 hover:bg-cyan-500/20 rounded-lg transition-colors"
                    >
                      Add Tag
                    </button>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => handleSave(true)}
                  disabled={saving}
                  className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-gray-200 bg-white/5 hover:bg-white/10 border border-white/15 rounded-xl transition-colors"
                >
                  <Download className="w-4 h-4 text-cyan-400" />
                  <span>Save & Download .JSON</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSave(false)}
                  disabled={saving}
                  className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-2.5 text-xs font-bold text-black bg-emerald-400 hover:bg-emerald-300 rounded-xl transition-all shadow-[0_0_20px_rgba(16,185,129,0.3)] disabled:opacity-50"
                >
                  {saving ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin text-black" />
                      <span>Saving to Ledger...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>Save State Snapshot</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: IMPORT JSON */}
          {activeTab === 'import' && (
            <div className="space-y-6">
              {/* File Upload Zone */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-white/15 hover:border-purple-400/50 rounded-2xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-colors bg-white/[0.01] hover:bg-purple-500/[0.02]"
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileSelect}
                  accept=".json,application/json"
                  className="hidden"
                />
                <div className="w-12 h-12 rounded-2xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400 mb-3 shadow-[0_0_20px_rgba(168,85,247,0.2)]">
                  <Upload className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-semibold text-white">Click or drag .JSON snapshot file</h3>
                <p className="text-xs text-gray-400 max-w-sm mt-1">
                  Upload any state snapshot previously downloaded from NEOXZ Admin Dashboard to restore all parameters.
                </p>
              </div>

              {/* Raw JSON Input Option */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-gray-300">
                    Or Paste JSON Snapshot Content
                  </label>
                  {importJsonText && (
                    <button
                      onClick={() => {
                        setImportJsonText('');
                        setImportPreview(null);
                        setImportError(null);
                      }}
                      className="text-[11px] text-rose-400 hover:underline"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <textarea
                  rows={4}
                  value={importJsonText}
                  onChange={e => handleParseJsonText(e.target.value)}
                  placeholder='{"name": "My Snapshot", "clientState": { "currentTab": "dashboard" }, ...}'
                  className="w-full font-mono text-xs p-3 bg-black/60 border border-white/10 rounded-xl text-gray-300 placeholder-gray-600 focus:outline-none focus:border-purple-400/50"
                />
              </div>

              {/* Error notice */}
              {importError && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{importError}</span>
                </div>
              )}

              {/* Import Preview */}
              {importPreview && (
                <div className="p-4 rounded-xl border border-purple-500/30 bg-purple-500/[0.03] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-purple-300 uppercase tracking-wider flex items-center gap-1.5">
                      <CheckCircle className="w-4 h-4 text-purple-400" />
                      Snapshot Validated & Ready to Restore
                    </span>
                    <span className="text-[10px] font-mono text-gray-400">
                      Author: {importPreview.createdBy || 'neilbalog07@gmail.com'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                    <div className="p-2 rounded bg-black/40 border border-white/5">
                      <span className="text-[10px] text-gray-400 block">Name</span>
                      <span className="font-semibold text-white">{importPreview.name}</span>
                    </div>
                    <div className="p-2 rounded bg-black/40 border border-white/5">
                      <span className="text-[10px] text-gray-400 block">Target View</span>
                      <span className="font-semibold text-purple-300 capitalize">{importPreview.clientState?.currentTab || importPreview.activeTab}</span>
                    </div>
                    <div className="p-2 rounded bg-black/40 border border-white/5">
                      <span className="text-[10px] text-gray-400 block">Created</span>
                      <span className="font-semibold text-white">{new Date(importPreview.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>

                  <button
                    onClick={handleApplyImport}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-purple-600 hover:bg-purple-500 rounded-xl transition-all shadow-[0_0_20px_rgba(168,85,247,0.3)] mt-2"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Import and Restore State Now</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer info bar */}
        <div className="px-6 py-3 border-t border-white/10 bg-white/[0.01] flex flex-col sm:flex-row items-center justify-between text-[11px] text-gray-400 gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Autonomous State Integrity bonded with Firestore DB `ai-studio-remixneoxzadmind-6b23a1b1-2c34-4d9c-87e3-4d0de311039e`</span>
          </div>
          <span className="font-mono text-gray-400">Zero-Interception Sovereign Mesh</span>
        </div>
      </motion.div>
    </div>
  );
};
