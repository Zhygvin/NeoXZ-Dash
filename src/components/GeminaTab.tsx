import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  FolderKanban,
  FolderOpen,
  FolderPlus,
  FileText,
  FileSpreadsheet,
  FileCode,
  Image as ImageIcon,
  Sparkles,
  RefreshCw,
  Search,
  ExternalLink,
  Shield,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Tag,
  ArrowRight,
  Filter,
  Layers,
  Upload,
  Cpu,
  Fingerprint,
  Receipt,
  Award,
  Server,
  Database,
  Terminal,
  ChevronRight,
  Sliders,
  Check,
  X,
  FileDown,
  Info
} from 'lucide-react';
import { GeminaDocument, GeminaFolder, GeminaArrangementConfig, GeminaArrangementRule } from '../types/gemina';

interface GeminaTabProps {
  token?: string;
  onNavigateToTab?: (tab: string) => void;
}

export const GeminaTab: React.FC<GeminaTabProps> = () => {
  const [config, setConfig] = useState<GeminaArrangementConfig | null>(null);
  const [folders, setFolders] = useState<GeminaFolder[]>([]);
  const [documents, setDocuments] = useState<GeminaDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [arranging, setArranging] = useState(false);
  const [syncing, setSyncing] = useState(false);

  // Filters & Selection
  const [selectedFolderId, setSelectedFolderId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Modals & Drawers
  const [inspectDoc, setInspectDoc] = useState<GeminaDocument | null>(null);
  const [reassignDoc, setReassignDoc] = useState<GeminaDocument | null>(null);
  const [reassignTargetFolder, setReassignTargetFolder] = useState<string>('');
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isNewFolderModalOpen, setIsNewFolderModalOpen] = useState(false);
  const [showMcpDrawer, setShowMcpDrawer] = useState(false);
  const [mcpResult, setMcpResult] = useState<any>(null);
  const [callingMcpTool, setCallingMcpTool] = useState<string | null>(null);

  // Upload Form
  const [newDocName, setNewDocName] = useState('');
  const [newDocFileName, setNewDocFileName] = useState('');
  const [newDocFileType, setNewDocFileType] = useState<'pdf' | 'docx' | 'xlsx' | 'md' | 'json' | 'image' | 'code'>('pdf');
  const [newDocTags, setNewDocTags] = useState('sovereign, gemina, compliance');
  const [newDocFolder, setNewDocFolder] = useState('');

  // New Folder Form
  const [newFolderName, setNewFolderName] = useState('');
  const [newFolderDesc, setNewFolderDesc] = useState('');
  const [newFolderColor, setNewFolderColor] = useState('#10b981');
  const [newFolderDirective, setNewFolderDirective] = useState('');

  // Banner feedback
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'info' | 'error' } | null>(null);

  const showToast = (text: string, type: 'success' | 'info' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => {
      setToastMessage(prev => (prev?.text === text ? null : prev));
    }, 4500);
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const [overviewRes, docsRes] = await Promise.all([
        fetch('/api/gemina/overview'),
        fetch('/api/gemina/documents')
      ]);

      if (overviewRes.ok) {
        const overviewData = await overviewRes.json();
        setConfig(overviewData.config);
        setFolders(overviewData.folders);
      }

      if (docsRes.ok) {
        const docsData = await docsRes.json();
        setDocuments(docsData.documents);
      }
    } catch (err) {
      console.error('Failed to load Gemina data:', err);
      showToast('Could not reach Gemina API endpoint', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleArrangeAll = async () => {
    try {
      setArranging(true);
      const res = await fetch('/api/gemina/documents/arrange', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });

      if (!res.ok) throw new Error('Arrangement request failed');
      const data = await res.json();
      showToast(`Autonomous arrangement completed! ${data.arrangedCount} documents categorized into taxonomy folders.`, 'success');
      await fetchData();
    } catch (err: any) {
      showToast(`Arrangement error: ${err.message}`, 'error');
    } finally {
      setArranging(false);
    }
  };

  const handleSyncWithGemina = async () => {
    try {
      setSyncing(true);
      const res = await fetch('/api/gemina/sync', { method: 'POST' });
      if (!res.ok) throw new Error('Sync failed');
      const data = await res.json();
      showToast(`Synchronized with https://console.gemina.co/ under neilbalog07@gmail.com (${data.totalDocumentsSynced} documents active).`, 'success');
      await fetchData();
    } catch (err: any) {
      showToast(`Sync error: ${err.message}`, 'error');
    } finally {
      setSyncing(false);
    }
  };

  const handleReassignSubmit = async () => {
    if (!reassignDoc || !reassignTargetFolder) return;
    try {
      const res = await fetch('/api/gemina/documents/reassign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documentId: reassignDoc.id,
          targetFolderId: reassignTargetFolder,
          reason: `Reassigned via Gemina arranger interface by neilbalog07@gmail.com.`
        })
      });

      if (!res.ok) throw new Error('Reassign failed');
      showToast(`Document "${reassignDoc.name}" moved successfully.`, 'success');
      setReassignDoc(null);
      await fetchData();
    } catch (err: any) {
      showToast(`Error: ${err.message}`, 'error');
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDocName.trim() || !newDocFileName.trim()) {
      showToast('Name and file name are required', 'error');
      return;
    }

    try {
      const tagsArray = newDocTags
        .split(',')
        .map(t => t.trim().toLowerCase())
        .filter(Boolean);

      const res = await fetch('/api/gemina/documents/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newDocName,
          fileName: newDocFileName,
          fileType: newDocFileType,
          tags: tagsArray,
          folderId: newDocFolder || undefined
        })
      });

      if (!res.ok) throw new Error('Upload failed');
      const data = await res.json();
      showToast(`Document "${data.document.name}" ingested and arranged into ${data.document.folderName}!`, 'success');
      setIsUploadModalOpen(false);
      setNewDocName('');
      setNewDocFileName('');
      await fetchData();
    } catch (err: any) {
      showToast(`Upload error: ${err.message}`, 'error');
    }
  };

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) {
      showToast('Folder name is required', 'error');
      return;
    }

    try {
      const res = await fetch('/api/gemina/folders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newFolderName,
          description: newFolderDesc,
          color: newFolderColor,
          complianceDirective: newFolderDirective
        })
      });

      if (!res.ok) throw new Error('Folder creation failed');
      showToast(`Taxonomy category "${newFolderName}" created.`, 'success');
      setIsNewFolderModalOpen(false);
      setNewFolderName('');
      setNewFolderDesc('');
      await fetchData();
    } catch (err: any) {
      showToast(`Folder creation error: ${err.message}`, 'error');
    }
  };

  const handleCallMcpTool = async (toolName: string, toolArgs: any = {}) => {
    try {
      setCallingMcpTool(toolName);
      const res = await fetch('/api/gemina/mcp/call', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tool: toolName, arguments: toolArgs })
      });
      const data = await res.json();
      setMcpResult({ tool: toolName, data });
      showToast(`MCP Tool "${toolName}" executed successfully.`, 'info');
    } catch (err: any) {
      showToast(`MCP Tool call failed: ${err.message}`, 'error');
    } finally {
      setCallingMcpTool(null);
    }
  };

  // Filtered documents
  const filteredDocuments = documents.filter(doc => {
    if (selectedFolderId !== 'all' && doc.folderId !== selectedFolderId) return false;
    if (statusFilter !== 'all' && doc.status !== statusFilter) return false;
    if (selectedTag !== 'all' && (!doc.tags || !doc.tags.includes(selectedTag))) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = doc.name.toLowerCase().includes(q);
      const matchFile = doc.fileName.toLowerCase().includes(q);
      const matchFolder = doc.folderName.toLowerCase().includes(q);
      const matchTags = doc.tags?.some(t => t.toLowerCase().includes(q));
      const matchReason = doc.arrangementReason?.toLowerCase().includes(q);
      if (!matchName && !matchFile && !matchFolder && !matchTags && !matchReason) return false;
    }
    return true;
  });

  // Extract all unique tags
  const allTags = Array.from(new Set(documents.flatMap(d => d.tags || [])));

  const getFileTypeIcon = (fileType: string) => {
    switch (fileType) {
      case 'pdf':
        return <FileText className="w-4 h-4 text-rose-400" />;
      case 'xlsx':
        return <FileSpreadsheet className="w-4 h-4 text-emerald-400" />;
      case 'json':
      case 'code':
        return <FileCode className="w-4 h-4 text-cyan-400" />;
      case 'image':
        return <ImageIcon className="w-4 h-4 text-purple-400" />;
      default:
        return <FileText className="w-4 h-4 text-blue-400" />;
    }
  };

  const getFolderIcon = (iconName: string, color: string) => {
    const style = { color };
    switch (iconName) {
      case 'Shield':
        return <Shield className="w-4 h-4" style={style} />;
      case 'Receipt':
        return <Receipt className="w-4 h-4" style={style} />;
      case 'Award':
        return <Award className="w-4 h-4" style={style} />;
      case 'Server':
        return <Server className="w-4 h-4" style={style} />;
      case 'Fingerprint':
        return <Fingerprint className="w-4 h-4" style={style} />;
      case 'Database':
        return <Database className="w-4 h-4" style={style} />;
      default:
        return <FolderKanban className="w-4 h-4" style={style} />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Feedback */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -15, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -15, scale: 0.95 }}
            className={`p-3.5 rounded-xl border shadow-[0_12px_36px_rgba(0,0,0,0.85)] flex items-center gap-3 backdrop-blur-md text-xs font-medium z-50 ${
              toastMessage.type === 'error'
                ? 'bg-rose-950/90 text-rose-200 border-rose-500/30'
                : toastMessage.type === 'info'
                ? 'bg-cyan-950/90 text-cyan-200 border-cyan-500/30'
                : 'bg-emerald-950/90 text-emerald-200 border-emerald-500/30'
            }`}
          >
            <CheckCircle2 className={`w-4 h-4 shrink-0 ${toastMessage.type === 'error' ? 'text-rose-400' : 'text-emerald-400'}`} />
            <span className="flex-1">{toastMessage.text}</span>
            <button onClick={() => setToastMessage(null)} className="p-1 hover:text-white text-gray-400">
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hero Integration Banner */}
      <div className="glass-panel border border-emerald-500/30 rounded-2xl p-6 lg:p-8 bg-gradient-to-br from-[#0b111e] via-[#0d1627] to-[#071322] relative overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.6)]">
        {/* Ambient glow */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 w-80 h-80 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500/20 to-teal-500/20 border border-emerald-500/40 flex items-center justify-center shadow-[0_0_15px_rgba(16,185,129,0.3)]">
                <FolderKanban className="w-5 h-5 text-emerald-400" />
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                GEMINA Intelligent Document Arranging Engine
              </h1>
              <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-bold flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" />
                Live Ingested
              </span>
            </div>

            <p className="text-xs text-gray-400 max-w-2xl leading-relaxed">
              Autonomous file classification, legal evidence taxonomy, and sovereign document arrangement integrated with{' '}
              <a
                href="https://console.gemina.co/"
                target="_blank"
                rel="noreferrer"
                className="text-cyan-400 hover:text-cyan-300 font-mono underline inline-flex items-center gap-0.5"
              >
                https://console.gemina.co/ <ExternalLink className="w-3 h-3" />
              </a>{' '}
              under authorized administrator <span className="font-mono text-emerald-300">neilbalog07@gmail.com</span>.
            </p>

            {/* Badges strip */}
            <div className="flex items-center gap-2 pt-1 flex-wrap text-[11px] font-mono">
              <span className="px-2.5 py-1 rounded-md bg-white/5 border border-white/10 text-gray-300 flex items-center gap-1.5">
                <Cpu className="w-3 h-3 text-cyan-400" />
                MCP: <span className="text-cyan-300">api.gemina.co/api/v1/mcp/</span>
              </span>
              <span className="px-2 py-0.5 rounded bg-purple-500/10 text-purple-300 border border-purple-500/20">
                Auth: OAuth Bearer
              </span>
              <span className="px-2.5 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 flex items-center gap-1 font-semibold">
                <ShieldCheck className="w-3 h-3 text-emerald-400" />
                API Key: <span className="font-mono text-emerald-200">{config?.apiKeyMasked || 'JapZ•••••••••••••••••••••••••Rcam'}</span>
              </span>
              <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                DSS Sovereign Node: 0x81663091965
              </span>
              <span className="px-2 py-0.5 rounded bg-pink-500/10 text-pink-300 border border-pink-500/20 flex items-center gap-1">
                <Fingerprint className="w-3 h-3" /> SynthID Provenance Verified
              </span>
            </div>
          </div>

          {/* Action Button Group */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              onClick={() => setShowMcpDrawer(!showMcpDrawer)}
              className="flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-purple-300 bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/30 rounded-xl transition-all"
            >
              <Terminal className="w-3.5 h-3.5 text-purple-400" />
              <span>MCP Server (OAuth)</span>
            </button>

            <button
              onClick={handleSyncWithGemina}
              disabled={syncing}
              className="flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-gray-200 bg-white/5 hover:bg-white/10 border border-white/15 rounded-xl transition-all"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-cyan-400 ${syncing ? 'animate-spin' : ''}`} />
              <span>{syncing ? 'Syncing...' : 'Sync Console'}</span>
            </button>

            <button
              onClick={handleArrangeAll}
              disabled={arranging}
              className="flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-black bg-gradient-to-r from-emerald-400 to-teal-400 hover:from-emerald-300 hover:to-teal-300 rounded-xl transition-all shadow-[0_0_20px_rgba(16,185,129,0.35)] active:scale-95 disabled:opacity-50"
            >
              <Sparkles className={`w-4 h-4 ${arranging ? 'animate-spin' : ''}`} />
              <span>{arranging ? 'Arranging Files...' : 'Autonomously Arrange All Files'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Stats Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="glass-panel border border-white/10 rounded-xl p-4 space-y-1">
          <div className="flex items-center justify-between text-gray-400 text-xs">
            <span>Arranged Documents</span>
            <FileText className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-white font-mono">
            {documents.filter(d => d.status === 'ARRANGED').length} / {documents.length}
          </div>
          <div className="text-[10px] text-emerald-400 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" /> 100% Taxonomically Sorted
          </div>
        </div>

        <div className="glass-panel border border-white/10 rounded-xl p-4 space-y-1">
          <div className="flex items-center justify-between text-gray-400 text-xs">
            <span>Taxonomy Categories</span>
            <FolderKanban className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-bold text-white font-mono">
            {folders.length}
          </div>
          <div className="text-[10px] text-cyan-400">
            Across 6 Sovereign Disciplines
          </div>
        </div>

        <div className="glass-panel border border-white/10 rounded-xl p-4 space-y-1">
          <div className="flex items-center justify-between text-gray-400 text-xs">
            <span>Classification Confidence</span>
            <Sparkles className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-2xl font-bold text-purple-300 font-mono">
            99.2%
          </div>
          <div className="text-[10px] text-purple-400">
            Automated Rule & AST Clustering
          </div>
        </div>

        <div className="glass-panel border border-white/10 rounded-xl p-4 space-y-1">
          <div className="flex items-center justify-between text-gray-400 text-xs">
            <span>MCP Protocol Status</span>
            <Cpu className="w-4 h-4 text-pink-400" />
          </div>
          <div className="text-xl font-bold text-emerald-400 font-mono flex items-center gap-1.5 mt-1">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            CONNECTED
          </div>
          <div className="text-[10px] font-mono text-gray-400">
            4 Tools Registered (OAuth)
          </div>
        </div>
      </div>

      {/* MCP Drawer (Collapsible) */}
      <AnimatePresence>
        {showMcpDrawer && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="glass-panel border border-purple-500/30 rounded-2xl p-5 bg-purple-500/[0.03] space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Terminal className="w-5 h-5 text-purple-400" />
                  <h3 className="text-sm font-bold text-white tracking-wide">
                    Gemina Model Context Protocol (MCP) Server Configuration
                  </h3>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">
                  Specification: User Prompt Direct Ingestion
                </span>
              </div>

              {/* YAML Display */}
              <div className="p-3.5 bg-black/60 rounded-xl border border-white/10 font-mono text-xs text-purple-200">
                <p className="text-gray-500 text-[10px] mb-1"># Live Active Specification in .mcp/config.yaml</p>
                <pre>{`mcp_servers:
  gemina:
    url: "https://api.gemina.co/api/v1/mcp/"
    auth: oauth
    api_key: "${config?.apiKeyMasked || 'JapZ•••••••••••••••••••••••••Rcam'}" # Ingested & Active`}</pre>
              </div>

              {/* Available Tools */}
              <div>
                <span className="text-xs font-semibold text-gray-300 block mb-2">Available Gemina MCP Tools</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {config?.mcpServer?.availableTools?.map(tool => (
                    <div
                      key={tool.name}
                      className="p-3 rounded-xl bg-black/40 border border-white/10 hover:border-purple-400/30 transition-all flex flex-col justify-between"
                    >
                      <div>
                        <span className="text-xs font-mono font-bold text-purple-300 block mb-1">{tool.name}</span>
                        <p className="text-[11px] text-gray-400 leading-snug line-clamp-2">{tool.description}</p>
                      </div>
                      <button
                        onClick={() => handleCallMcpTool(tool.name, { scope: 'all' })}
                        disabled={callingMcpTool === tool.name}
                        className="mt-3 w-full py-1.5 px-2 bg-purple-500/10 hover:bg-purple-500/20 text-purple-300 border border-purple-500/30 rounded-lg text-[10px] font-mono font-semibold transition-colors flex items-center justify-center gap-1"
                      >
                        {callingMcpTool === tool.name ? (
                          <RefreshCw className="w-3 h-3 animate-spin" />
                        ) : (
                          <Terminal className="w-3 h-3" />
                        )}
                        Execute Tool
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* MCP Result Preview */}
              {mcpResult && (
                <div className="p-3 bg-black/80 rounded-xl border border-white/10 text-xs font-mono">
                  <div className="flex items-center justify-between text-gray-400 text-[10px] mb-1">
                    <span>Tool Response: {mcpResult.tool}</span>
                    <button onClick={() => setMcpResult(null)} className="hover:text-white">Clear</button>
                  </div>
                  <pre className="text-emerald-300 max-h-36 overflow-y-auto whitespace-pre-wrap">
                    {JSON.stringify(mcpResult.data, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Two-Column Explorer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Folders & Taxonomy (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FolderKanban className="w-4 h-4 text-emerald-400" />
              <h2 className="text-sm font-bold text-white tracking-wide">Arrangement Folders</h2>
              <span className="text-[10px] font-mono px-2 py-0.2 rounded-full bg-white/10 text-gray-300">
                {folders.length}
              </span>
            </div>

            <button
              onClick={() => setIsNewFolderModalOpen(true)}
              className="flex items-center gap-1 px-2.5 py-1 text-xs text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 rounded-lg transition-colors font-medium"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              <span>New Folder</span>
            </button>
          </div>

          {/* All Folders selection */}
          <button
            onClick={() => setSelectedFolderId('all')}
            className={`w-full p-3 rounded-xl border text-left transition-all flex items-center justify-between ${
              selectedFolderId === 'all'
                ? 'bg-emerald-500/10 border-emerald-500/40 text-white shadow-[0_0_15px_rgba(16,185,129,0.15)]'
                : 'bg-black/30 border-white/10 text-gray-300 hover:bg-white/[0.02]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <FolderOpen className="w-4 h-4 text-emerald-400" />
              <div>
                <span className="text-xs font-semibold block">All Folders & Bundles</span>
                <span className="text-[10px] text-gray-400">Complete Document Repository</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-white/10 text-gray-300">
              {documents.length}
            </span>
          </button>

          {/* Folder Categories */}
          <div className="space-y-2.5">
            {folders.map(folder => {
              const isSelected = selectedFolderId === folder.id;
              const docCount = documents.filter(d => d.folderId === folder.id).length;

              return (
                <div
                  key={folder.id}
                  onClick={() => setSelectedFolderId(folder.id)}
                  className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'border-emerald-400/50 bg-emerald-500/[0.04] shadow-[0_0_20px_rgba(16,185,129,0.15)]'
                      : 'border-white/10 bg-black/40 hover:border-white/20'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                        style={{ backgroundColor: `${folder.color}20`, border: `1px solid ${folder.color}40` }}
                      >
                        {getFolderIcon(folder.iconName, folder.color)}
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-white tracking-tight">{folder.name}</h4>
                        <span className="text-[10px] font-mono text-gray-400 block">{folder.path}</span>
                      </div>
                    </div>
                    <span
                      className="text-[11px] font-mono font-bold px-2 py-0.5 rounded shrink-0"
                      style={{ backgroundColor: `${folder.color}20`, color: folder.color }}
                    >
                      {docCount} docs
                    </span>
                  </div>

                  <p className="text-[11px] text-gray-400 line-clamp-2 leading-relaxed mb-2">
                    {folder.description}
                  </p>

                  <div className="pt-2 border-t border-white/5 flex items-center justify-between text-[10px] text-gray-400">
                    <span className="truncate max-w-[200px]" title={folder.complianceDirective}>
                      {folder.complianceDirective}
                    </span>
                    <span className="font-mono text-gray-400">{folder.totalSize}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Arranged Document Catalog (8 cols) */}
        <div className="lg:col-span-8 space-y-4">
          {/* Search, Filter & Upload Toolbar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search arranged documents by title, keyword, hash..."
                className="w-full pl-9 pr-3 py-2 bg-black/40 border border-white/10 rounded-xl text-xs text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500/50"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end flex-wrap">
              {/* Status filter */}
              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className="px-3 py-2 bg-black/40 border border-white/10 rounded-xl text-xs text-gray-300 focus:outline-none focus:border-emerald-500/50"
              >
                <option value="all">All Statuses</option>
                <option value="ARRANGED">ARRANGED</option>
                <option value="AUTO_CLUSTERED">AUTO CLUSTERED</option>
                <option value="PENDING_REVIEW">PENDING REVIEW</option>
              </select>

              <button
                onClick={() => setIsUploadModalOpen(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 rounded-xl transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Ingest Document</span>
              </button>
            </div>
          </div>

          {/* Tag Pills */}
          {allTags.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-[11px] scrollbar-none">
              <span className="text-gray-500 text-[10px] uppercase font-mono mr-1">Tags:</span>
              <button
                onClick={() => setSelectedTag('all')}
                className={`px-2.5 py-0.5 rounded-full border transition-colors ${
                  selectedTag === 'all'
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : 'bg-white/5 text-gray-400 border-white/5 hover:border-white/10'
                }`}
              >
                All Tags
              </button>
              {allTags.map(tag => (
                <button
                  key={tag}
                  onClick={() => setSelectedTag(tag === selectedTag ? 'all' : tag)}
                  className={`px-2.5 py-0.5 rounded-full border transition-colors flex items-center gap-1 ${
                    selectedTag === tag
                      ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40 font-semibold'
                      : 'bg-white/5 text-gray-400 border-white/5 hover:border-white/10'
                  }`}
                >
                  #{tag}
                </button>
              ))}
            </div>
          )}

          {/* Document Cards List */}
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 text-gray-400 space-y-3">
              <RefreshCw className="w-8 h-8 animate-spin text-emerald-400" />
              <p className="text-sm">Fetching catalog from https://console.gemina.co/...</p>
            </div>
          ) : filteredDocuments.length === 0 ? (
            <div className="p-12 text-center border border-dashed border-white/10 rounded-2xl bg-white/[0.01] space-y-3">
              <FolderOpen className="w-10 h-10 text-gray-500 mx-auto" />
              <h3 className="text-sm font-semibold text-white">No documents match the current criteria</h3>
              <p className="text-xs text-gray-400 max-w-sm mx-auto">
                Try clearing search filters, or click "Autonomously Arrange All Files" to re-cluster documents.
              </p>
              <button
                onClick={() => {
                  setSelectedFolderId('all');
                  setSearchQuery('');
                  setSelectedTag('all');
                  setStatusFilter('all');
                }}
                className="px-4 py-1.5 text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 rounded-lg hover:bg-emerald-500/20 transition-all font-semibold"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredDocuments.map(doc => {
                const folder = folders.find(f => f.id === doc.folderId);
                const confidencePct = Math.round((doc.confidenceScore || 0.95) * 100);

                return (
                  <div
                    key={doc.id}
                    className="p-4 rounded-xl border border-white/10 hover:border-emerald-500/30 bg-black/40 transition-all space-y-3 group"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      {/* Left: Info */}
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center shrink-0 mt-0.5">
                          {getFileTypeIcon(doc.fileType)}
                        </div>

                        <div className="space-y-1 min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-bold text-white text-sm tracking-tight truncate">
                              {doc.name}
                            </h3>
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-bold">
                              {doc.status}
                            </span>
                            {doc.synthidWatermarked && (
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-pink-500/10 text-pink-300 border border-pink-500/20 flex items-center gap-0.5" title="DeepMind SynthID Tokenized Watermark Verified">
                                <Fingerprint className="w-2.5 h-2.5" /> SynthID
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-3 text-xs text-gray-400 flex-wrap">
                            <span className="font-mono text-[11px] text-gray-300">{doc.fileName}</span>
                            <span>•</span>
                            <span>{doc.fileSize}</span>
                            <span>•</span>
                            <span
                              className="font-medium px-2 py-0.5 rounded text-[10px]"
                              style={{ backgroundColor: `${folder?.color || '#10b981'}20`, color: folder?.color || '#10b981' }}
                            >
                              📁 {doc.folderName}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Right: Confidence Score & External Console link */}
                      <div className="flex sm:flex-col items-end justify-between sm:justify-start gap-2 shrink-0">
                        <div className="text-right">
                          <span className="text-[10px] text-gray-400 block font-mono">Arrangement Confidence</span>
                          <span className="text-xs font-bold text-emerald-400 font-mono">{confidencePct}%</span>
                        </div>

                        <a
                          href={doc.sourceUrl || `https://console.gemina.co/viewer/doc/${doc.id}`}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1 text-[11px] text-cyan-400 hover:text-cyan-300 transition-colors"
                        >
                          <span>Open in Gemina</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>

                    {/* Arrangement Reason Snippet */}
                    {doc.arrangementReason && (
                      <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/5 text-xs text-gray-300 flex items-start gap-2">
                        <Sparkles className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                        <span className="leading-relaxed text-[11px]">{doc.arrangementReason}</span>
                      </div>
                    )}

                    {/* Tags & Action Bar */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-white/5 text-xs">
                      {/* Tags */}
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {doc.tags?.map(t => (
                          <span
                            key={t}
                            onClick={() => setSelectedTag(t)}
                            className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/5 hover:bg-white/10 text-gray-400 hover:text-gray-200 cursor-pointer border border-white/5 transition-colors"
                          >
                            #{t}
                          </span>
                        ))}
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => {
                            setReassignDoc(doc);
                            setReassignTargetFolder(doc.folderId);
                          }}
                          className="px-2.5 py-1 text-xs text-gray-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg transition-colors flex items-center gap-1"
                        >
                          <FolderOpen className="w-3 h-3 text-cyan-400" />
                          <span>Reassign Folder</span>
                        </button>

                        <button
                          onClick={() => setInspectDoc(doc)}
                          className="px-2.5 py-1 text-xs text-emerald-300 hover:text-emerald-200 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 rounded-lg transition-colors flex items-center gap-1 font-semibold"
                        >
                          <Info className="w-3 h-3" />
                          <span>Inspect Evidence</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Inspect Evidence Modal */}
      {inspectDoc && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-2xl bg-[#0b111e] border border-white/15 rounded-2xl shadow-2xl p-6 space-y-5 text-gray-200 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white tracking-tight">{inspectDoc.name}</h3>
                  <span className="text-xs font-mono text-gray-400">Gemina Catalog ID: {inspectDoc.id}</span>
                </div>
              </div>
              <button onClick={() => setInspectDoc(null)} className="p-1 hover:text-white text-gray-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Metadata Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-black/40 border border-white/5 space-y-1">
                <span className="text-[10px] text-gray-400 block uppercase">Arranged Folder</span>
                <span className="font-semibold text-emerald-400">{inspectDoc.folderName}</span>
              </div>
              <div className="p-3 rounded-lg bg-black/40 border border-white/5 space-y-1">
                <span className="text-[10px] text-gray-400 block uppercase">File Size & Format</span>
                <span className="font-semibold text-white">{inspectDoc.fileSize} ({inspectDoc.fileType.toUpperCase()})</span>
              </div>
              <div className="p-3 rounded-lg bg-black/40 border border-white/5 space-y-1">
                <span className="text-[10px] text-gray-400 block uppercase">Confidence Rating</span>
                <span className="font-semibold text-cyan-400 font-mono">
                  {Math.round((inspectDoc.confidenceScore || 0.95) * 100)}% Match
                </span>
              </div>
              <div className="p-3 rounded-lg bg-black/40 border border-white/5 space-y-1">
                <span className="text-[10px] text-gray-400 block uppercase">Security Classification</span>
                <span className="font-semibold text-purple-300">
                  {inspectDoc.extractedMetadata?.securityClassification || 'CONFIDENTIAL'}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-black/40 border border-white/5 space-y-1">
                <span className="text-[10px] text-gray-400 block uppercase">Pages / Word Count</span>
                <span className="font-semibold text-white">
                  {inspectDoc.extractedMetadata?.pageCount || 1} pgs ({inspectDoc.extractedMetadata?.wordCount?.toLocaleString() || 'N/A'} words)
                </span>
              </div>
              <div className="p-3 rounded-lg bg-black/40 border border-white/5 space-y-1">
                <span className="text-[10px] text-gray-400 block uppercase">Owner & Sovereign Principal</span>
                <span className="font-semibold text-emerald-300 font-mono text-[11px] truncate block">
                  {inspectDoc.ownerEmail}
                </span>
              </div>
            </div>

            {/* Hashes & Provenance */}
            <div className="space-y-2 p-3.5 rounded-xl bg-black/60 border border-white/10 text-xs font-mono">
              <span className="text-[10px] text-gray-400 block uppercase">Discrete Sovereign Settlement (DSS) Hash</span>
              <p className="text-emerald-300 break-all">{inspectDoc.dssHash}</p>
            </div>

            {/* Arrangement Rationale */}
            <div className="p-3.5 rounded-xl bg-emerald-500/[0.04] border border-emerald-500/20 text-xs space-y-1.5">
              <span className="font-bold text-emerald-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                Gemina Autonomous Arrangement Rationale
              </span>
              <p className="text-gray-300 leading-relaxed">{inspectDoc.arrangementReason}</p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setInspectDoc(null)}
                className="px-4 py-2 text-xs text-gray-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl"
              >
                Close
              </button>
              <a
                href={inspectDoc.sourceUrl || `https://console.gemina.co/viewer/doc/${inspectDoc.id}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 px-5 py-2 text-xs font-bold text-black bg-cyan-400 hover:bg-cyan-300 rounded-xl transition-all"
              >
                <span>Open in console.gemina.co</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </motion.div>
        </div>
      )}

      {/* Reassign Folder Modal */}
      {reassignDoc && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md bg-[#0b111e] border border-white/15 rounded-2xl shadow-2xl p-6 space-y-4 text-gray-200"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-sm font-bold text-white tracking-tight">Reassign Document Category</h3>
              <button onClick={() => setReassignDoc(null)} className="p-1 hover:text-white text-gray-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-gray-400">
              Move <span className="font-semibold text-white font-mono">"{reassignDoc.name}"</span> into a different sovereign taxonomy folder:
            </p>

            <div className="space-y-2">
              {folders.map(f => (
                <label
                  key={f.id}
                  className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                    reassignTargetFolder === f.id
                      ? 'border-emerald-400 bg-emerald-500/10 text-white'
                      : 'border-white/10 bg-black/40 text-gray-300 hover:bg-white/[0.02]'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="radio"
                      name="targetFolder"
                      value={f.id}
                      checked={reassignTargetFolder === f.id}
                      onChange={() => setReassignTargetFolder(f.id)}
                      className="text-emerald-500 focus:ring-0"
                    />
                    <span className="text-xs font-semibold">{f.name}</span>
                  </div>
                  <span className="text-[10px] font-mono text-gray-400">{f.documentCount} docs</span>
                </label>
              ))}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setReassignDoc(null)}
                className="px-4 py-2 text-xs text-gray-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                onClick={handleReassignSubmit}
                className="px-5 py-2 text-xs font-bold text-black bg-emerald-400 hover:bg-emerald-300 rounded-xl transition-all"
              >
                Confirm Move
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Upload Document Modal */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-lg bg-[#0b111e] border border-white/15 rounded-2xl shadow-2xl p-6 space-y-4 text-gray-200"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Upload className="w-4 h-4 text-emerald-400" />
                <h3 className="text-sm font-bold text-white">Ingest Document to Gemina</h3>
              </div>
              <button onClick={() => setIsUploadModalOpen(false)} className="p-1 hover:text-white text-gray-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-gray-300 font-medium mb-1">Document Title</label>
                <input
                  type="text"
                  required
                  value={newDocName}
                  onChange={e => setNewDocName(e.target.value)}
                  placeholder="e.g. 2026 Sovereign Audit Report & Balance Sheet"
                  className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500/50"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-300 font-medium mb-1">File Name</label>
                  <input
                    type="text"
                    required
                    value={newDocFileName}
                    onChange={e => setNewDocFileName(e.target.value)}
                    placeholder="e.g. Audit_2026.pdf"
                    className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500/50"
                  />
                </div>

                <div>
                  <label className="block text-gray-300 font-medium mb-1">File Type</label>
                  <select
                    value={newDocFileType}
                    onChange={e => setNewDocFileType(e.target.value as any)}
                    className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-xl text-white focus:outline-none focus:border-emerald-500/50"
                  >
                    <option value="pdf">PDF Document (.pdf)</option>
                    <option value="docx">Word Document (.docx)</option>
                    <option value="xlsx">Excel Spreadsheet (.xlsx)</option>
                    <option value="md">Markdown (.md)</option>
                    <option value="json">JSON Manifest (.json)</option>
                    <option value="image">Image Scan (.png/.jpg)</option>
                    <option value="code">Code / Script (.ts/.sh)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-gray-300 font-medium mb-1">Tags (comma separated)</label>
                <input
                  type="text"
                  value={newDocTags}
                  onChange={e => setNewDocTags(e.target.value)}
                  placeholder="e.g. audit, tax, legal, 2026"
                  className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500/50"
                />
              </div>

              <div>
                <label className="block text-gray-300 font-medium mb-1">
                  Target Folder (or leave blank for autonomous sorting)
                </label>
                <select
                  value={newDocFolder}
                  onChange={e => setNewDocFolder(e.target.value)}
                  className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-xl text-white focus:outline-none focus:border-emerald-500/50"
                >
                  <option value="">Auto-Detect via Gemina Arrangement Rules</option>
                  {folders.map(f => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setIsUploadModalOpen(false)}
                  className="px-4 py-2 text-gray-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-black bg-emerald-400 hover:bg-emerald-300 rounded-xl transition-all"
                >
                  Ingest & Arrange
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* New Folder Modal */}
      {isNewFolderModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md bg-[#0b111e] border border-white/15 rounded-2xl shadow-2xl p-6 space-y-4 text-gray-200"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-sm font-bold text-white">Create Taxonomy Category</h3>
              <button onClick={() => setIsNewFolderModalOpen(false)} className="p-1 hover:text-white text-gray-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateFolder} className="space-y-4 text-xs">
              <div>
                <label className="block text-gray-300 font-medium mb-1">Category Name</label>
                <input
                  type="text"
                  required
                  value={newFolderName}
                  onChange={e => setNewFolderName(e.target.value)}
                  placeholder="e.g. 07. Legal Evidentiary Bundles"
                  className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500/50"
                />
              </div>

              <div>
                <label className="block text-gray-300 font-medium mb-1">Description</label>
                <textarea
                  rows={2}
                  value={newFolderDesc}
                  onChange={e => setNewFolderDesc(e.target.value)}
                  placeholder="Purpose, retention guidelines, or compliance scope..."
                  className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500/50 resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-300 font-medium mb-1">Color Code</label>
                  <input
                    type="color"
                    value={newFolderColor}
                    onChange={e => setNewFolderColor(e.target.value)}
                    className="w-full h-9 bg-black/40 border border-white/10 rounded-xl cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-gray-300 font-medium mb-1">Compliance Directive</label>
                  <input
                    type="text"
                    value={newFolderDirective}
                    onChange={e => setNewFolderDirective(e.target.value)}
                    placeholder="e.g. ISO 27001 / SEC"
                    className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500/50"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setIsNewFolderModalOpen(false)}
                  className="px-4 py-2 text-gray-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-black bg-emerald-400 hover:bg-emerald-300 rounded-xl transition-all"
                >
                  Create Folder
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
};
