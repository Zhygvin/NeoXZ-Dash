import React, { useState, useEffect } from 'react';
import {
  FolderSearch,
  FolderOpen,
  FileText,
  FileSpreadsheet,
  Upload,
  Layers,
  ExternalLink,
  RefreshCw,
  Info,
  Bookmark,
  Trash2,
  Copy,
  Check,
  ShieldCheck,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  isAuthorizedPrincipalUser,
  isValidGoogleAccessToken,
} from '../lib/firebase';
import { AUTHORIZED_PRINCIPAL_EMAIL } from '../lib/sovereignSecurity';
import {
  DriveFileMetadata,
  fetchDriveFileMetadata,
  getPickerOrigin,
  GooglePickerDocument,
  GooglePickerViewPreset,
  openGooglePicker,
  sanitizeDriveExternalUrl,
} from '../lib/googlePicker';
import { deleteDriveFile, isWorkspaceAuthError } from '../lib/workspace';
import WorkspaceAuthBanner from './WorkspaceAuthBanner';

interface GooglePickerTabProps {
  token: string;
  onNavigateToTab?: (tab: string) => void;
}

interface SavedPickerSelection {
  selectionId: string;
  fileId: string;
  fileName: string;
  mimeType: string;
  viewPreset: GooglePickerViewPreset;
  webViewLink: string;
  sizeBytes: number;
  isShared: boolean;
  ownerEmail: string;
  enforcedBy: string;
  pickedAt: string;
}

const VIEW_PRESETS: Array<{
  id: GooglePickerViewPreset;
  label: string;
  subtitle: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'all_docs',
    label: 'All Drive Files',
    subtitle: 'Docs, Sheets, PDFs & Upload tab',
    icon: <Layers className="w-4 h-4 text-sky-400" />,
  },
  {
    id: 'documents',
    label: 'Google Docs',
    subtitle: 'Word & Google Documents only',
    icon: <FileText className="w-4 h-4 text-blue-400" />,
  },
  {
    id: 'spreadsheets',
    label: 'Google Sheets',
    subtitle: 'Spreadsheets & financial ledgers',
    icon: <FileSpreadsheet className="w-4 h-4 text-emerald-400" />,
  },
  {
    id: 'folders',
    label: 'Drive Folders',
    subtitle: 'Select directories & shared folders',
    icon: <FolderOpen className="w-4 h-4 text-amber-400" />,
  },
  {
    id: 'upload',
    label: 'Upload to Drive',
    subtitle: 'Direct local file upload dialog',
    icon: <Upload className="w-4 h-4 text-purple-400" />,
  },
];

function formatBytes(bytes?: number | string): string {
  const num = typeof bytes === 'string' ? Number(bytes) : bytes;
  if (typeof num !== 'number' || isNaN(num) || num <= 0) return '—';
  if (num < 1024) return `${num} B`;
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`;
  if (num < 1024 * 1024 * 1024) return `${(num / (1024 * 1024)).toFixed(2)} MB`;
  return `${(num / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function getFriendlyMime(mimeType: string): string {
  if (mimeType.includes('document')) return 'Google Doc';
  if (mimeType.includes('spreadsheet')) return 'Google Sheet';
  if (mimeType.includes('presentation')) return 'Google Slides';
  if (mimeType.includes('folder')) return 'Drive Folder';
  if (mimeType.includes('pdf')) return 'PDF Document';
  return mimeType.split('/').pop() || 'File';
}

export default function GooglePickerTab({ token, onNavigateToTab }: GooglePickerTabProps) {
  const [viewPreset, setViewPreset] = useState<GooglePickerViewPreset>('all_docs');
  const [multiSelect, setMultiSelect] = useState(true);
  const [isLaunching, setIsLaunching] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [pickedDocs, setPickedDocs] = useState<GooglePickerDocument[]>([]);
  const [inspectedMetadata, setInspectedMetadata] = useState<DriveFileMetadata | null>(null);
  const [inspectingId, setInspectingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [savedSelections, setSavedSelections] = useState<SavedPickerSelection[]>([]);
  const [loadingSaved, setLoadingSaved] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);

  const [deleteTargetDoc, setDeleteTargetDoc] = useState<GooglePickerDocument | null>(null);
  const [isDeletingDriveFile, setIsDeletingDriveFile] = useState(false);

  const hasGoogleAuth = isValidGoogleAccessToken(token);
  const canUseFirestore = isAuthorizedPrincipalUser(auth.currentUser);

  const loadSavedSelections = async () => {
    if (!canUseFirestore) {
      setSavedSelections([]);
      return;
    }
    setLoadingSaved(true);
    try {
      const q = query(
        collection(db, 'googlePickerSelections'),
        where('enforcedBy', '==', AUTHORIZED_PRINCIPAL_EMAIL),
        limit(40)
      );
      const snap = await getDocs(q);
      const items: SavedPickerSelection[] = [];
      snap.forEach((docSnap) => {
        items.push(docSnap.data() as SavedPickerSelection);
      });
      items.sort((a, b) => (b.pickedAt || '').localeCompare(a.pickedAt || ''));
      setSavedSelections(items);
    } catch (err: any) {
      console.warn('Could not load saved Google Picker selections:', err?.message || err);
    } finally {
      setLoadingSaved(false);
    }
  };

  useEffect(() => {
    loadSavedSelections();
  }, [token]);

  const handleOpenPicker = async () => {
    setError(null);
    setStatusMessage(null);
    setIsLaunching(true);
    try {
      await openGooglePicker({
        accessToken: token,
        viewPreset,
        multiSelect,
        title: `NEOXZ Google Picker — ${VIEW_PRESETS.find((v) => v.id === viewPreset)?.label || 'Drive'}`,
        onPicked: async (docs) => {
          setIsLaunching(false);
          if (docs.length === 0) {
            setStatusMessage('Picker completed with 0 files selected.');
            return;
          }
          setPickedDocs((prev) => {
            const existingIds = new Set(docs.map((d) => d.id));
            return [...docs, ...prev.filter((item) => !existingIds.has(item.id))];
          });
          setStatusMessage(`Selected ${docs.length} file${docs.length === 1 ? '' : 's'} via Google Picker.`);

          // Auto-inspect the first picked item via drive.metadata.readonly
          const primary = docs[0];
          if (primary?.id && isValidGoogleAccessToken(token)) {
            setInspectingId(primary.id);
            try {
              const meta = await fetchDriveFileMetadata(token, primary.id);
              setInspectedMetadata(meta);
            } catch (metaErr: any) {
              if (!isWorkspaceAuthError(metaErr)) {
                console.warn('Metadata lookup warning:', metaErr?.message || metaErr);
              }
            } finally {
              setInspectingId(null);
            }
          }
        },
        onCancel: () => {
          setIsLaunching(false);
          setStatusMessage('Google Picker dialog closed without changes.');
        },
      });
    } catch (err: any) {
      setIsLaunching(false);
      if (isWorkspaceAuthError(err)) {
        setError('Google OAuth authorization expired or missing. Please sign in with Google above.');
      } else {
        setError(err?.message || 'Unable to launch Google Picker widget.');
      }
    }
  };

  const handleInspectMetadata = async (fileId: string) => {
    setError(null);
    setInspectingId(fileId);
    try {
      const meta = await fetchDriveFileMetadata(token, fileId);
      setInspectedMetadata(meta);
    } catch (err: any) {
      if (isWorkspaceAuthError(err)) {
        setError('Google OAuth session expired. Re-authorize with Google to inspect metadata.');
      } else {
        setError(err?.message || 'Failed to retrieve file metadata.');
      }
    } finally {
      setInspectingId(null);
    }
  };

  const handleSaveReference = async (picked: GooglePickerDocument) => {
    if (!canUseFirestore) {
      setStatusMessage('Reference kept in active session (sign in with Google Firebase Auth to persist to Firestore).');
      return;
    }
    setSavingId(picked.id);
    setError(null);
    try {
      const safeSelectionId = `pick_${picked.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 72)}_${Date.now()}`.slice(0, 128);
      const webLink =
        sanitizeDriveExternalUrl(
          (inspectedMetadata?.id === picked.id ? inspectedMetadata.webViewLink : undefined) || picked.url
        ) || `https://drive.google.com/file/d/${encodeURIComponent(picked.id)}/view`;

      const record: SavedPickerSelection = {
        selectionId: safeSelectionId,
        fileId: picked.id.slice(0, 256),
        fileName: picked.name.slice(0, 512),
        mimeType: picked.mimeType.slice(0, 256),
        viewPreset,
        webViewLink: webLink.slice(0, 1024),
        sizeBytes: typeof picked.sizeBytes === 'number' && picked.sizeBytes >= 0 ? Math.round(picked.sizeBytes) : 0,
        isShared: Boolean(picked.isShared),
        ownerEmail: AUTHORIZED_PRINCIPAL_EMAIL,
        enforcedBy: AUTHORIZED_PRINCIPAL_EMAIL,
        pickedAt: new Date().toISOString(),
      };

      await setDoc(doc(db, 'googlePickerSelections', safeSelectionId), record);
      setSavedSelections((prev) => [record, ...prev]);
      setStatusMessage(`Saved "${picked.name}" reference to Firestore ledger.`);
    } catch (err: any) {
      setError(`Failed to save reference: ${err?.message || 'Unknown error'}`);
    } finally {
      setSavingId(null);
    }
  };

  const handleRemoveSavedSelection = async (selectionId: string) => {
    if (!canUseFirestore) return;
    try {
      await deleteDoc(doc(db, 'googlePickerSelections', selectionId));
      setSavedSelections((prev) => prev.filter((item) => item.selectionId !== selectionId));
      setStatusMessage('Removed saved file reference from Firestore ledger.');
    } catch (err: any) {
      setError(`Failed to remove saved reference: ${err?.message || 'Unknown error'}`);
    }
  };

  const handleCopyId = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(value);
      setTimeout(() => setCopiedId((prev) => (prev === value ? null : prev)), 2000);
    } catch (_) {}
  };

  const handleConfirmDeleteDriveFile = async () => {
    if (!deleteTargetDoc) return;
    setIsDeletingDriveFile(true);
    setError(null);
    try {
      await deleteDriveFile(token, deleteTargetDoc.id);
      setPickedDocs((prev) => prev.filter((d) => d.id !== deleteTargetDoc.id));
      if (inspectedMetadata?.id === deleteTargetDoc.id) {
        setInspectedMetadata(null);
      }
      setStatusMessage(`Deleted "${deleteTargetDoc.name}" from Google Drive.`);
      setDeleteTargetDoc(null);
    } catch (err: any) {
      setError(`Failed to delete Drive file: ${err?.message || 'Unknown error'}`);
    } finally {
      setIsDeletingDriveFile(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-white flex items-center gap-2">
            <FolderSearch className="w-5 h-5 text-sky-400" />
            Google Picker & Drive File Selector
          </h2>
          <p className="text-xs text-gray-400 mt-1">
            Client-side Google Picker dialog scoped with <code className="text-sky-300">drive.file</code> and{' '}
            <code className="text-sky-300">drive.metadata.readonly</code> (no developer key required).
          </p>
        </div>

        <div className="flex items-center gap-2">
          {onNavigateToTab && (
            <button
              type="button"
              onClick={() => onNavigateToTab('drive')}
              className="px-3 py-2 bg-white/5 border border-white/10 hover:bg-white/10 text-gray-300 hover:text-white rounded-lg transition-colors text-xs font-mono flex items-center gap-1.5 cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5 text-emerald-400" />
              Drive Explorer
            </button>
          )}
          <button
            type="button"
            onClick={handleOpenPicker}
            disabled={!hasGoogleAuth || isLaunching}
            className="px-4 py-2 bg-sky-500 hover:bg-sky-400 disabled:opacity-50 disabled:cursor-not-allowed text-black font-semibold rounded-lg transition-all text-xs flex items-center gap-2 cursor-pointer shadow-sm"
          >
            <FolderSearch className={`w-4 h-4 ${isLaunching ? 'animate-pulse' : ''}`} />
            {isLaunching ? 'Opening Picker...' : 'Open Google Picker'}
          </button>
        </div>
      </div>

      {!hasGoogleAuth && (
        <WorkspaceAuthBanner
          serviceName="Google Picker"
          description="Sign in with Google to authorize OAuth access (drive.file + drive.metadata.readonly) and launch the native Google Picker widget."
        />
      )}

      {error && (
        <div className="bg-red-500/10 border border-red-500/25 rounded-xl p-4 text-xs text-red-300 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
          <span>{error}</span>
        </div>
      )}

      {statusMessage && (
        <div className="bg-sky-500/10 border border-sky-500/25 rounded-xl p-3.5 text-xs text-sky-200 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-sky-400 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Picker Launcher Controls */}
      <div className="glass-panel border border-white/10 rounded-xl p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/5 pb-3">
          <div>
            <h3 className="text-sm font-semibold text-white tracking-wider uppercase font-mono">
              Picker View Configuration
            </h3>
            <p className="text-[11px] text-gray-400 mt-0.5 font-mono">
              Origin: {getPickerOrigin()}
            </p>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-mono text-gray-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={multiSelect}
              onChange={(e) => setMultiSelect(e.target.checked)}
              className="rounded border-white/20 bg-white/5 text-sky-400 focus:ring-sky-500"
            />
            Allow Multi-Select
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {VIEW_PRESETS.map((preset) => {
            const active = viewPreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => setViewPreset(preset.id)}
                className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                  active
                    ? 'bg-sky-500/15 border-sky-400/50 text-white shadow-sm'
                    : 'bg-white/5 border-white/10 text-gray-300 hover:bg-white/10'
                }`}
              >
                <div className="flex items-center gap-2 mb-1.5">
                  {preset.icon}
                  <span className="text-xs font-semibold">{preset.label}</span>
                </div>
                <p className="text-[11px] text-gray-400 leading-snug">{preset.subtitle}</p>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="text-[11px] font-mono text-gray-400 flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-sky-400" />
            <span>
              Supports Shared Drives (`SUPPORT_DRIVES`) & in-memory OAuth token handoff
            </span>
          </div>
          <button
            type="button"
            onClick={handleOpenPicker}
            disabled={!hasGoogleAuth || isLaunching}
            className="px-5 py-2.5 bg-sky-500 hover:bg-sky-400 disabled:opacity-50 disabled:cursor-not-allowed text-black font-semibold rounded-lg transition-all text-xs flex items-center gap-2 cursor-pointer"
          >
            <FolderSearch className="w-4 h-4" />
            {isLaunching ? 'Waiting for Picker Selection...' : 'Launch Google Picker Dialog'}
          </button>
        </div>
      </div>

      {/* Main Split: Session Picked Files + Metadata Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Picked Files Session Table */}
        <div className="lg:col-span-2 glass-panel border border-white/10 rounded-xl p-5 flex flex-col min-h-[280px]">
          <div className="flex items-center justify-between border-b border-white/5 pb-3 mb-4">
            <h3 className="text-sm font-semibold text-white tracking-wider uppercase font-mono">
              Session Picked Files ({pickedDocs.length})
            </h3>
            {pickedDocs.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setPickedDocs([]);
                  setInspectedMetadata(null);
                }}
                className="text-[11px] font-mono text-gray-400 hover:text-white transition-colors cursor-pointer"
              >
                Clear Session
              </button>
            )}
          </div>

          {pickedDocs.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-10 text-center space-y-2">
              <FolderSearch className="w-8 h-8 text-gray-600" />
              <p className="text-xs text-gray-400 font-mono">
                No files selected yet in this session.
              </p>
              <p className="text-[11px] text-gray-500 max-w-md">
                Click "Open Google Picker" to choose documents, spreadsheets, folders, or upload a file directly to Google Drive.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/10 text-[10px] tracking-wider text-gray-500 font-mono uppercase">
                    <th className="p-2.5">File</th>
                    <th className="p-2.5">Type</th>
                    <th className="p-2.5">Size</th>
                    <th className="p-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-xs">
                  {pickedDocs.map((picked) => {
                    const safeUrl = sanitizeDriveExternalUrl(picked.url);
                    return (
                      <tr key={picked.id} className="hover:bg-white/5 transition-colors">
                        <td className="p-2.5">
                          <div className="font-medium text-gray-100 truncate max-w-[220px]" title={picked.name}>
                            {picked.name}
                          </div>
                          <div className="text-[10px] font-mono text-gray-500 flex items-center gap-1.5 mt-0.5">
                            <span className="truncate max-w-[160px]">{picked.id}</span>
                            <button
                              type="button"
                              onClick={() => handleCopyId(picked.id)}
                              className="text-gray-500 hover:text-sky-300 cursor-pointer"
                              title="Copy File ID"
                            >
                              {copiedId === picked.id ? (
                                <Check className="w-3 h-3 text-emerald-400" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          </div>
                        </td>
                        <td className="p-2.5 font-mono text-[11px] text-gray-400">
                          {getFriendlyMime(picked.mimeType)}
                        </td>
                        <td className="p-2.5 font-mono text-[11px] text-gray-400">
                          {formatBytes(picked.sizeBytes)}
                        </td>
                        <td className="p-2.5 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleInspectMetadata(picked.id)}
                              disabled={inspectingId === picked.id}
                              className="px-2 py-1 bg-sky-500/10 hover:bg-sky-500/20 text-sky-300 border border-sky-500/25 rounded text-[11px] font-mono cursor-pointer flex items-center gap-1"
                              title="Inspect Drive Metadata"
                            >
                              <Info className="w-3 h-3" />
                              {inspectingId === picked.id ? '...' : 'Metadata'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSaveReference(picked)}
                              disabled={savingId === picked.id}
                              className="p-1.5 hover:bg-emerald-500/15 text-gray-400 hover:text-emerald-300 rounded transition-colors cursor-pointer"
                              title="Save Reference to Firestore Ledger"
                            >
                              <Bookmark className="w-3.5 h-3.5" />
                            </button>
                            {safeUrl && (
                              <a
                                href={safeUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-1.5 hover:bg-white/10 text-gray-400 hover:text-white rounded transition-colors"
                                title="Open in Google Drive"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => setDeleteTargetDoc(picked)}
                              className="p-1.5 hover:bg-red-500/10 text-gray-500 hover:text-red-400 rounded transition-colors cursor-pointer"
                              title="Delete File from Drive"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Metadata Inspector Panel */}
        <div className="glass-panel border border-white/10 rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-semibold text-white tracking-wider uppercase font-mono border-b border-white/5 pb-2">
            Drive Metadata Inspector
          </h3>

          {!inspectedMetadata ? (
            <p className="text-xs text-gray-400 leading-relaxed">
              Select a file in Google Picker or click <span className="text-sky-300 font-mono">Metadata</span> on any picked row to inspect owners, permissions, and timestamps via{' '}
              <code className="text-sky-300">drive.metadata.readonly</code>.
            </p>
          ) : (
            <div className="space-y-3 text-xs">
              <div>
                <div className="text-[10px] uppercase font-mono text-gray-500">File Name</div>
                <div className="text-white font-medium break-words mt-0.5">{inspectedMetadata.name}</div>
              </div>
              <div className="grid grid-cols-2 gap-2.5 bg-white/5 border border-white/5 rounded-lg p-3 font-mono text-[11px]">
                <div>
                  <span className="text-gray-500 block text-[10px]">MIME TYPE</span>
                  <span className="text-gray-200 break-all">{getFriendlyMime(inspectedMetadata.mimeType)}</span>
                </div>
                <div>
                  <span className="text-gray-500 block text-[10px]">SIZE</span>
                  <span className="text-gray-200">{formatBytes(inspectedMetadata.size)}</span>
                </div>
                <div>
                  <span className="text-gray-500 block text-[10px]">SHARED</span>
                  <span className={inspectedMetadata.shared ? 'text-amber-300' : 'text-emerald-300'}>
                    {inspectedMetadata.shared ? 'Yes' : 'Private'}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500 block text-[10px]">CAN EDIT</span>
                  <span className="text-gray-200">
                    {inspectedMetadata.capabilities?.canEdit ? 'Yes' : 'Read-only'}
                  </span>
                </div>
              </div>

              {inspectedMetadata.owners && inspectedMetadata.owners.length > 0 && (
                <div className="text-[11px] font-mono bg-white/5 border border-white/5 rounded-lg p-3">
                  <span className="text-gray-500 block text-[10px] mb-1">OWNER</span>
                  <span className="text-gray-200">
                    {inspectedMetadata.owners[0].displayName || 'Owner'}{' '}
                    {inspectedMetadata.owners[0].emailAddress
                      ? `(${inspectedMetadata.owners[0].emailAddress})`
                      : ''}
                  </span>
                </div>
              )}

              {inspectedMetadata.modifiedTime && (
                <div className="text-[11px] font-mono text-gray-400">
                  Modified: {new Date(inspectedMetadata.modifiedTime).toLocaleString()}
                </div>
              )}

              {sanitizeDriveExternalUrl(inspectedMetadata.webViewLink) && (
                <a
                  href={sanitizeDriveExternalUrl(inspectedMetadata.webViewLink)!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-mono transition-colors"
                >
                  <span>Open in Google Drive</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Persisted Firestore Ledger */}
      <div className="glass-panel border border-white/10 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-white/5 pb-3">
          <div>
            <h3 className="text-sm font-semibold text-white tracking-wider uppercase font-mono">
              Saved Drive File References
            </h3>
            <p className="text-[11px] text-gray-400 mt-0.5">
              Immutable Picker references stored in <code className="text-gray-300">googlePickerSelections</code>
            </p>
          </div>
          <button
            type="button"
            onClick={loadSavedSelections}
            className="p-2 bg-white/5 border border-white/10 hover:bg-white/10 text-gray-300 hover:text-white rounded-lg transition-colors flex items-center gap-1.5 font-mono text-xs cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingSaved ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {savedSelections.length === 0 ? (
          <p className="text-xs text-gray-500 font-mono py-4">
            {canUseFirestore
              ? 'No saved Drive file references yet. Click the bookmark icon on any picked file to save it.'
              : 'Sign in with Google Firebase Auth to synchronize saved references across sessions.'}
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {savedSelections.map((item) => {
              const safeUrl = sanitizeDriveExternalUrl(item.webViewLink);
              return (
                <div
                  key={item.selectionId}
                  className="bg-white/5 border border-white/10 rounded-lg p-3.5 space-y-2 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-xs font-medium text-white truncate" title={item.fileName}>
                        {item.fileName}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveSavedSelection(item.selectionId)}
                        className="text-gray-500 hover:text-red-400 transition-colors cursor-pointer shrink-0"
                        title="Remove saved reference"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="text-[10px] font-mono text-gray-400 mt-1">
                      {getFriendlyMime(item.mimeType)} • {new Date(item.pickedAt).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-white/5 text-[10px] font-mono">
                    <span className="text-gray-500 truncate max-w-[140px]">{item.fileId}</span>
                    {safeUrl && (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sky-400 hover:text-sky-300 inline-flex items-center gap-1"
                      >
                        Open
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Explicit Confirmation Dialog Before Destructive Drive Mutation */}
      {deleteTargetDoc && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="w-full max-w-md bg-[#0d0d0d] border border-red-500/30 rounded-xl p-6 space-y-5 relative overflow-hidden">
            <div className="absolute top-0 inset-x-0 h-[2px] bg-red-500" />
            <div className="flex items-start gap-3">
              <div className="p-2 bg-red-500/10 rounded-lg text-red-400 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white tracking-wider uppercase font-mono">
                  Confirm Drive File Deletion
                </h3>
                <p className="text-xs text-gray-400 mt-1">
                  This permanently deletes the selected file from Google Drive and cannot be undone.
                </p>
              </div>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-lg p-3.5 font-mono text-xs space-y-1.5">
              <div className="flex justify-between gap-3">
                <span className="text-gray-500">FILE:</span>
                <span className="text-white truncate">{deleteTargetDoc.name}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-gray-500">ID:</span>
                <span className="text-gray-300 truncate">{deleteTargetDoc.id}</span>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setDeleteTargetDoc(null)}
                disabled={isDeletingDriveFile}
                className="flex-1 bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 rounded-lg py-2 text-xs font-mono uppercase cursor-pointer"
              >
                Abort
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteDriveFile}
                disabled={isDeletingDriveFile}
                className="flex-1 bg-red-500/15 hover:bg-red-500/25 border border-red-500/35 text-red-300 rounded-lg py-2 text-xs font-mono font-semibold uppercase cursor-pointer"
              >
                {isDeletingDriveFile ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
