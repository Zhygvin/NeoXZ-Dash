import React, { useState, useEffect } from 'react';
import { 
  FolderOpen, FolderSearch, Search, Trash2, Plus, ExternalLink, RefreshCw, FileText, FileSpreadsheet, File, AlertTriangle 
} from 'lucide-react';
import { listDriveFiles, createDriveFile, deleteDriveFile, isWorkspaceAuthError, WorkspaceFile } from '../lib/workspace';
import { isValidGoogleAccessToken } from '../lib/firebase';
import { openGooglePicker } from '../lib/googlePicker';
import WorkspaceAuthBanner from './WorkspaceAuthBanner';

interface DriveTabProps {
  token: string;
}

export default function DriveTab({ token }: DriveTabProps) {
  const [files, setFiles] = useState<WorkspaceFile[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Create File State
  const [isCreating, setIsCreating] = useState(false);
  const [newFileName, setNewFileName] = useState('');
  const [newFileType, setNewFileType] = useState('application/vnd.google-apps.document'); // Default: Doc

  // Delete Confirmation State
  const [deleteConfirmFile, setDeleteConfirmFile] = useState<WorkspaceFile | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isOpeningPicker, setIsOpeningPicker] = useState(false);
  const [pickerNotice, setPickerNotice] = useState<string | null>(null);

  const hasGoogleAuth = isValidGoogleAccessToken(token);

  const loadFiles = async (query?: string) => {
    if (!isValidGoogleAccessToken(token)) {
      setFiles([]);
      setError(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await listDriveFiles(token, query);
      setFiles(data);
    } catch (err: any) {
      if (isWorkspaceAuthError(err)) {
        console.warn('Drive authorization required:', err.message);
        setFiles([]);
        setError(null);
      } else {
        console.error(err);
        setError('Failed to fetch Drive files: ' + (err?.message || 'Unknown error'));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFiles();
  }, [token]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadFiles(searchQuery);
  };

  const handleCreateFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFileName.trim()) return;
    setIsCreating(true);
    setError(null);
    try {
      await createDriveFile(token, newFileName, newFileType);
      setNewFileName('');
      setIsCreating(false);
      loadFiles();
    } catch (err: any) {
      console.error(err);
      setError('Failed to create file: ' + err.message);
      setIsCreating(false);
    }
  };

  const handleDeleteClick = (file: WorkspaceFile) => {
    setDeleteConfirmFile(file);
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirmFile) return;
    setIsDeleting(true);
    setError(null);
    try {
      await deleteDriveFile(token, deleteConfirmFile.id);
      setFiles(prev => prev.filter(f => f.id !== deleteConfirmFile.id));
      setDeleteConfirmFile(null);
    } catch (err: any) {
      console.error(err);
      setError('Failed to delete file: ' + err.message);
    } finally {
      setIsDeleting(false);
    }
  };

  const getFileIcon = (mimeType: string) => {
    if (mimeType.includes('document')) return <FileText className="w-4 h-4 text-blue-400" />;
    if (mimeType.includes('spreadsheet')) return <FileSpreadsheet className="w-4 h-4 text-emerald-400" />;
    return <File className="w-4 h-4 text-gray-400" />;
  };

  const getFriendlyType = (mimeType: string) => {
    if (mimeType.includes('document')) return 'Google Doc';
    if (mimeType.includes('spreadsheet')) return 'Google Sheet';
    if (mimeType.includes('folder')) return 'Folder';
    return 'Binary File';
  };

  const handleOpenPicker = async () => {
    setError(null);
    setPickerNotice(null);
    setIsOpeningPicker(true);
    try {
      await openGooglePicker({
        accessToken: token,
        viewPreset: 'all_docs',
        multiSelect: true,
        title: 'Select Google Drive Files',
        onPicked: (docs) => {
          setIsOpeningPicker(false);
          if (docs.length === 0) return;
          const mapped: WorkspaceFile[] = docs.map((d) => ({
            id: d.id,
            name: d.name,
            mimeType: d.mimeType,
            webViewLink: d.url,
            iconLink: d.iconUrl,
            modifiedTime: d.lastEditedUtc ? new Date(d.lastEditedUtc).toISOString() : undefined,
          }));
          setFiles((prev) => {
            const pickedIds = new Set(mapped.map((m) => m.id));
            return [...mapped, ...prev.filter((f) => !pickedIds.has(f.id))];
          });
          setPickerNotice(`Added ${mapped.length} file${mapped.length === 1 ? '' : 's'} from Google Picker.`);
        },
        onCancel: () => {
          setIsOpeningPicker(false);
        },
      });
    } catch (err: any) {
      setIsOpeningPicker(false);
      if (!isWorkspaceAuthError(err)) {
        setError(err?.message || 'Failed to launch Google Picker.');
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Header and Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-white flex items-center gap-2">
            <FolderOpen className="w-5 h-5 text-emerald-400" />
            Google Drive File Explorer
          </h2>
          <p className="text-xs text-gray-400 mt-1">Manage and index security archives directly inside the cloud drive node.</p>
        </div>

        {/* Picker + Refresh buttons */}
        <div className="flex items-center gap-2 self-start sm:self-center">
          <button
            type="button"
            onClick={handleOpenPicker}
            disabled={!hasGoogleAuth || isOpeningPicker}
            className="px-3 py-2 bg-sky-500/15 border border-sky-400/30 hover:bg-sky-500/25 disabled:opacity-50 disabled:cursor-not-allowed text-sky-300 rounded-lg transition-colors flex items-center gap-1.5 font-mono text-xs cursor-pointer"
          >
            <FolderSearch className="w-3.5 h-3.5" />
            {isOpeningPicker ? 'Opening Picker...' : 'Google Picker'}
          </button>
          <button
            onClick={() => loadFiles()}
            className="p-2 bg-white/5 border border-white/10 hover:bg-white/10 text-gray-300 hover:text-white rounded-lg transition-colors flex items-center gap-1.5 font-mono text-xs cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Reload Explorer
          </button>
        </div>
      </div>

      {!hasGoogleAuth && (
        <WorkspaceAuthBanner
          serviceName="Google Drive & Picker"
          description="Sign in with Google to browse files, launch Google Picker, and manage your Google Drive explorer."
        />
      )}

      {pickerNotice && (
        <div className="bg-sky-500/10 border border-sky-500/20 rounded-xl p-3.5 text-xs text-sky-300 font-mono">
          {pickerNotice}
        </div>
      )}

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 text-xs text-red-400">
          {error}
        </div>
      )}

      {/* Grid Layout: Create node & Search */}
      {hasGoogleAuth && (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left column: Create file form */}
        <div className="glass-panel border border-white/10 rounded-xl p-5 space-y-4 h-fit">
          <h3 className="text-sm font-semibold text-white tracking-wider uppercase font-mono border-b border-white/5 pb-2">
            CREATE CLOUD NODE
          </h3>
          <form onSubmit={handleCreateFile} className="space-y-4">
            <div>
              <label className="block text-xs text-gray-400 font-mono mb-1.5">NODE FILENAME</label>
              <input
                type="text"
                placeholder="e.g., Q3 Security Ledger"
                value={newFileName}
                onChange={e => setNewFileName(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-lg p-2.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500 font-mono"
                required
              />
            </div>

            <div>
              <label className="block text-xs text-gray-400 font-mono mb-1.5">NODE FILE TYPE</label>
              <select
                value={newFileType}
                onChange={e => setNewFileType(e.target.value)}
                className="w-full bg-[#0d0d0d] border border-white/15 rounded-lg p-2.5 text-xs text-gray-300 focus:outline-none focus:border-emerald-500 font-mono"
              >
                <option value="application/vnd.google-apps.document">Google Document (.gdoc)</option>
                <option value="application/vnd.google-apps.spreadsheet">Google Spreadsheet (.gsheet)</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={isCreating}
              className="w-full bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-lg py-2 px-4 text-xs font-semibold tracking-wider font-mono uppercase flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {isCreating ? 'Spinning up Node...' : 'Initialize File Node'}
            </button>
          </form>
        </div>

        {/* Right columns: File Explorer List */}
        <div className="lg:col-span-2 glass-panel border border-white/10 rounded-xl p-5 flex flex-col min-h-[300px]">
          
          {/* Search box */}
          <form onSubmit={handleSearch} className="flex gap-2 mb-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input
                type="text"
                placeholder="Search files by name..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-lg py-2 pl-9 pr-4 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500 font-mono"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-gray-300 hover:text-white rounded-lg font-mono transition-colors cursor-pointer"
            >
              Query
            </button>
          </form>

          {/* Files Table */}
          <div className="flex-1 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-[10px] tracking-wider text-gray-500 font-mono uppercase">
                  <th className="p-3">File Name</th>
                  <th className="p-3">Type</th>
                  <th className="p-3">Last Modified</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-xs">
                {files.map(file => (
                  <tr key={file.id} className="hover:bg-white/5 transition-colors group">
                    <td className="p-3 font-medium text-gray-200">
                      <div className="flex items-center gap-2.5">
                        {getFileIcon(file.mimeType)}
                        <span className="truncate max-w-[180px] sm:max-w-[240px]" title={file.name}>
                          {file.name}
                        </span>
                      </div>
                    </td>
                    <td className="p-3 font-mono text-gray-400 text-[11px]">{getFriendlyType(file.mimeType)}</td>
                    <td className="p-3 text-gray-400 font-mono text-[11px]">
                      {file.modifiedTime ? new Date(file.modifiedTime).toLocaleDateString() : 'N/A'}
                    </td>
                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {file.webViewLink && (
                          <a
                            href={file.webViewLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 hover:bg-white/10 rounded text-gray-400 hover:text-white transition-colors"
                            title="Open in Workspace"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                        <button
                          onClick={() => handleDeleteClick(file)}
                          className="p-1.5 hover:bg-red-500/10 rounded text-gray-500 hover:text-red-400 transition-colors"
                          title="Delete File Node"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                
                {loading && (
                  <tr>
                    <td colSpan={4} className="p-8 text-center text-gray-500">
                      <div className="flex items-center justify-center gap-2">
                        <div className="w-4 h-4 rounded-full border border-emerald-500/30 border-t-emerald-400 animate-spin" />
                        <span className="font-mono text-[11px] tracking-wider uppercase">Polling storage node ledger...</span>
                      </div>
                    </td>
                  </tr>
                )}

                {!loading && files.length === 0 && (
                  <tr>
                    <td colSpan={4} className="p-8 text-center text-gray-500 font-mono text-xs">
                      No matching files located on Drive node.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      )}

      {/* Delete Confirmation Modal (DESTRUCTIVE CONFIRMATION DIALOG REQUIRED BY SKILL) */}
      {deleteConfirmFile && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="w-full max-w-md bg-[#0d0d0d] border border-red-500/30 rounded-xl p-6 space-y-6 relative overflow-hidden shadow-[0_0_20px_rgba(239,68,68,0.1)]">
            <div className="absolute top-0 inset-x-0 h-[2px] bg-red-500" />
            
            <div className="flex items-start gap-3">
              <div className="p-2 bg-red-500/10 rounded-lg text-red-400 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-white tracking-wider uppercase font-mono">
                  DESTRUCTIVE COMMAND WARNING
                </h3>
                <p className="text-xs text-gray-400 leading-relaxed uppercase">
                  UNRECOVERABLE FILE REMOVAL REQUEST DETECTED ON CORE NODE
                </p>
              </div>
            </div>

            <div className="bg-white/5 border border-white/5 p-4 rounded-lg font-mono text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-500">TARGET FILE:</span>
                <span className="text-white truncate max-w-[200px]" title={deleteConfirmFile.name}>{deleteConfirmFile.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">FILE ID:</span>
                <span className="text-gray-300 font-mono text-[10px]">{deleteConfirmFile.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">IMPACT LEVEL:</span>
                <span className="text-red-400 font-bold">PERMANENT DELETION</span>
              </div>
            </div>

            <p className="text-xs text-gray-400">
              Are you sure you want to permanently delete this file? This command cannot be rolled back or restored on the Drive.
            </p>

            <div className="flex gap-3">
              <button
                onClick={() => setDeleteConfirmFile(null)}
                className="flex-1 bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 hover:text-white rounded-lg py-2.5 text-xs font-mono tracking-wider uppercase transition-colors cursor-pointer"
                disabled={isDeleting}
              >
                Abort
              </button>
              <button
                onClick={handleConfirmDelete}
                className="flex-1 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 rounded-lg py-2.5 text-xs font-semibold font-mono tracking-wider uppercase transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                disabled={isDeleting}
              >
                {isDeleting ? 'Deleting...' : 'Confirm Destroy'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
