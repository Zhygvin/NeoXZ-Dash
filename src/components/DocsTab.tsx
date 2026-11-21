import React, { useState, useEffect } from 'react';
import { 
  FileText, Plus, FileEdit, RefreshCw, PenTool, CheckCircle, Save 
} from 'lucide-react';
import { listDriveFiles, createGoogleDoc, getGoogleDocContent, appendTextToGoogleDoc, isWorkspaceAuthError, WorkspaceFile } from '../lib/workspace';
import { isValidGoogleAccessToken } from '../lib/firebase';
import WorkspaceAuthBanner from './WorkspaceAuthBanner';

interface DocsTabProps {
  token: string;
}

export default function DocsTab({ token }: DocsTabProps) {
  const [docs, setDocs] = useState<WorkspaceFile[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<string>('');
  const [loadingList, setLoadingList] = useState(false);

  // Doc Detail State
  const [docContent, setDocContent] = useState<string>('');
  const [docTitle, setDocTitle] = useState<string>('');
  const [loadingContent, setLoadingContent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // New Doc Form
  const [newTitle, setNewTitle] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  // Editing Text area
  const [textToAppend, setTextToAppend] = useState('');
  const [isAppending, setIsAppending] = useState(false);

  const hasGoogleAuth = isValidGoogleAccessToken(token);

  // Load document list from Drive
  const loadDocsList = async () => {
    if (!isValidGoogleAccessToken(token)) {
      setDocs([]);
      setSelectedDocId('');
      setDocTitle('');
      setDocContent('');
      setError(null);
      setLoadingList(false);
      return;
    }
    setLoadingList(true);
    setError(null);
    try {
      const allFiles = await listDriveFiles(token);
      const filtered = allFiles.filter(f => f.mimeType === 'application/vnd.google-apps.document');
      setDocs(filtered);
      if (filtered.length > 0 && !selectedDocId) {
        setSelectedDocId(filtered[0].id);
      }
    } catch (err: any) {
      if (isWorkspaceAuthError(err)) {
        console.warn('Docs authorization required:', err.message);
        setError(null);
      } else {
        console.error(err);
        setError('Failed to list document nodes.');
      }
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    loadDocsList();
  }, [token]);

  // Load active doc text contents
  const loadDocContent = async () => {
    if (!selectedDocId || !isValidGoogleAccessToken(token)) return;
    setLoadingContent(true);
    setError(null);
    try {
      const data = await getGoogleDocContent(token, selectedDocId);
      setDocTitle(data.title);
      setDocContent(data.content);
    } catch (err: any) {
      if (isWorkspaceAuthError(err)) {
        console.warn('Docs read authorization required:', err.message);
        setDocTitle('');
        setDocContent('');
        setError(null);
      } else {
        console.error(err);
        setError('Failed to fetch document content buffer.');
      }
    } finally {
      setLoadingContent(false);
    }
  };

  useEffect(() => {
    if (selectedDocId) {
      loadDocContent();
    }
  }, [selectedDocId]);

  // Create new Doc
  const handleCreateDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setIsCreating(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const created = await createGoogleDoc(token, newTitle);
      setNewTitle('');
      setSuccessMsg(`Document "${created.title || 'New Document'}" deployed successfully!`);
      
      // Reload list and select new document
      const allFiles = await listDriveFiles(token);
      const filtered = allFiles.filter(f => f.mimeType === 'application/vnd.google-apps.document');
      setDocs(filtered);
      if (created.documentId) {
        setSelectedDocId(created.documentId);
      }
    } catch (err: any) {
      console.error(err);
      setError('Creation failed: ' + err.message);
    } finally {
      setIsCreating(false);
    }
  };

  // Append paragraph
  const handleAppendText = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDocId || !textToAppend.trim()) return;
    setIsAppending(true);
    setError(null);
    try {
      // Append newline automatically
      const formattedText = textToAppend + '\n';
      await appendTextToGoogleDoc(token, selectedDocId, formattedText);
      setTextToAppend('');
      setSuccessMsg('Document text buffer modified successfully.');
      // Reload document content
      await loadDocContent();
    } catch (err: any) {
      console.error(err);
      setError('Write failed: ' + err.message);
    } finally {
      setIsAppending(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-semibold text-white flex items-center gap-2">
          <FileText className="w-5 h-5 text-emerald-400" />
          Google Docs Editor Terminal
        </h2>
        <p className="text-xs text-gray-400 mt-1">Deploy, read, and write document nodes within the secure Google Docs workspace.</p>
      </div>

      {!hasGoogleAuth && (
        <WorkspaceAuthBanner
          serviceName="Google Docs"
          description="Sign in with Google to deploy, read, and append content to Google Docs."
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

      {/* Primary Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Creation/Selection sidebar */}
        <div className="space-y-6">
          
          {/* Create Doc Form */}
          <div className="glass-panel border border-white/10 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-semibold text-white tracking-wider uppercase font-mono border-b border-white/5 pb-2">
              DEPLOY DOC NODE
            </h3>
            <form onSubmit={handleCreateDoc} className="space-y-4">
              <div>
                <label className="block text-xs text-gray-400 font-mono mb-1.5">DOCUMENT TITLE</label>
                <input
                  type="text"
                  placeholder="e.g., Security Operations Standard"
                  value={newTitle}
                  onChange={e => setNewTitle(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-lg p-2.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500 font-mono"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={isCreating}
                className="w-full bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-lg py-2 px-4 text-xs font-semibold tracking-wider font-mono uppercase flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {isCreating ? 'Deploying...' : 'Deploy Document'}
              </button>
            </form>
          </div>

          {/* Select Doc */}
          <div className="glass-panel border border-white/10 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-semibold text-white tracking-wider uppercase font-mono border-b border-white/5 pb-2">
              SELECT ACTIVE FILE NODE
            </h3>
            
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-gray-400 font-mono mb-1.5">DOCUMENT FILE</label>
                <select
                  value={selectedDocId}
                  onChange={e => setSelectedDocId(e.target.value)}
                  className="w-full bg-[#0d0d0d] border border-white/15 rounded-lg p-2.5 text-xs text-gray-300 focus:outline-none focus:border-emerald-500 font-mono"
                  disabled={loadingList}
                >
                  <option value="">-- Choose Document --</option>
                  {docs.map(doc => (
                    <option key={doc.id} value={doc.id}>
                      {doc.name}
                    </option>
                  ))}
                </select>
                {loadingList && <span className="text-[10px] text-gray-500 font-mono">Indexing storage nodes...</span>}
              </div>

              {selectedDocId && (
                <button
                  onClick={loadDocContent}
                  className="w-full bg-white/5 border border-white/10 hover:bg-white/10 text-gray-300 hover:text-white rounded-lg py-2 px-4 text-xs font-mono flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingContent ? 'animate-spin' : ''}`} />
                  Sync Doc Buffer
                </button>
              )}
            </div>
          </div>

        </div>

        {/* Editor Main Canvas (Right Column) */}
        <div className="lg:col-span-2 glass-panel border border-white/10 rounded-xl p-5 flex flex-col min-h-[350px] space-y-4">
          <div className="flex justify-between items-center border-b border-white/5 pb-2">
            <h3 className="text-sm font-semibold text-white tracking-wider uppercase font-mono flex items-center gap-2">
              <PenTool className="w-4 h-4 text-emerald-400" />
              Document Monitor Buffer
            </h3>
            {docTitle && <span className="text-[10px] font-mono text-emerald-400 uppercase bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">{docTitle}</span>}
          </div>

          {/* Doc Reader Screen */}
          <div className="flex-1 bg-black/40 border border-white/5 rounded-xl p-4 overflow-y-auto max-h-64 min-h-[160px]">
            {loadingContent ? (
              <div className="h-full flex flex-col items-center justify-center gap-3 py-12">
                <div className="w-5 h-5 rounded-full border border-emerald-500/30 border-t-emerald-400 animate-spin" />
                <span className="text-[10px] font-mono text-gray-500 tracking-widest uppercase">READING DOCUMENT BUFFER...</span>
              </div>
            ) : selectedDocId ? (
              docContent ? (
                <div className="text-xs text-gray-300 leading-relaxed font-sans whitespace-pre-wrap">
                  {docContent}
                </div>
              ) : (
                <div className="h-full flex items-center justify-center py-12 text-gray-500 font-mono text-xs">
                  This document node is currently empty.
                </div>
              )
            ) : (
              <div className="h-full flex items-center justify-center py-12 text-gray-500 font-mono text-xs">
                Select an active document node to load text buffer.
              </div>
            )}
          </div>

          {/* Append text module */}
          {selectedDocId && (
            <form onSubmit={handleAppendText} className="border-t border-white/10 pt-4 space-y-3">
              <div className="flex justify-between items-center">
                <label className="block text-xs font-semibold text-white tracking-wider uppercase font-mono">
                  WRITE/APPEND TO BEGINNING OF DOC
                </label>
                <span className="text-[9px] font-mono text-gray-500">WILL INSERT AT POS 1</span>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Type paragraph text to prepend..."
                  value={textToAppend}
                  onChange={e => setTextToAppend(e.target.value)}
                  className="flex-1 bg-white/5 border border-white/10 rounded-lg p-2.5 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-emerald-500 font-sans"
                  required
                />
                <button
                  type="submit"
                  disabled={isAppending || !textToAppend.trim()}
                  className="bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-lg px-4 text-xs font-semibold font-mono tracking-wider uppercase flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  {isAppending ? 'Writing...' : 'Push Text'}
                </button>
              </div>
            </form>
          )}

        </div>

      </div>
    </div>
  );
}
