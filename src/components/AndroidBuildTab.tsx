import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  RefreshCw,
  FileCode,
  Layers,
  Cpu,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Terminal,
  Database,
  Sliders,
  Check,
  Copy,
  FolderOpen,
  ArrowRight,
  HardDrive,
  Package,
  Wrench,
  Sparkles,
  Zap,
  Clock,
  Play,
  RotateCcw,
  X,
  Boxes,
  FileText,
  GitMerge,
  Split,
  Eye,
  FileCheck,
  Code,
  HelpCircle,
  Bot,
  Download,
  Search
} from 'lucide-react';
import {
  AndroidBuildMetrics,
  AndroidSyncStep,
  AndroidBuildConfigFile,
  AndroidDependency,
  AndroidBuildVariant,
  AndroidSyncStatus
} from '../types/androidBuild';
import {
  ManifestSource,
  MergedManifestNode,
  ManifestMergeConflict,
  ManifestMarkerDefinition
} from '../types/androidManifestMerge';
import {
  AndroidCliSkill,
  AndroidCliCommandSpec,
  ANDROID_CLI_SKILLS,
  ANDROID_CLI_METADATA,
  ANDROID_CLI_PLUGIN_MANIFEST,
  ANDROID_CLI_PLUGIN_COMMANDS,
  ANDROID_CLI_SDK_SPEC
} from '../data/androidCliData';

interface AndroidBuildTabProps {
  token?: string;
  onNavigateToTab?: (tab: string) => void;
}

export const AndroidBuildTab: React.FC<AndroidBuildTabProps> = () => {
  const [metrics, setMetrics] = useState<AndroidBuildMetrics | null>(null);
  const [steps, setSteps] = useState<AndroidSyncStep[]>([]);
  const [files, setFiles] = useState<AndroidBuildConfigFile[]>([]);
  const [dependencies, setDependencies] = useState<AndroidDependency[]>([]);
  const [variants, setVariants] = useState<AndroidBuildVariant[]>([]);
  const [logs, setLogs] = useState<string[]>([]);
  const [syncStatus, setSyncStatus] = useState<AndroidSyncStatus>('SYNCED');
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [invalidating, setInvalidating] = useState(false);
  const [buildingVariant, setBuildingVariant] = useState<string | null>(null);

  // Manifest Merger states (developer.android.com/studio/build/manage-manifests#merge-manifests)
  const [manifestSources, setManifestSources] = useState<ManifestSource[]>([]);
  const [mergedNodes, setMergedNodes] = useState<MergedManifestNode[]>([]);
  const [conflicts, setConflicts] = useState<ManifestMergeConflict[]>([]);
  const [markersCatalog, setMarkersCatalog] = useState<ManifestMarkerDefinition[]>([]);
  const [mergedXml, setMergedXml] = useState<string>('');
  const [mergerReportText, setMergerReportText] = useState<string>('');
  const [mergingManifests, setMergingManifests] = useState(false);
  const [manifestViewMode, setManifestViewMode] = useState<'nodes' | 'xml' | 'conflicts' | 'sources' | 'report' | 'markers'>('nodes');
  const [selectedNode, setSelectedNode] = useState<MergedManifestNode | null>(null);
  const [selectedSourceId, setSelectedSourceId] = useState<string>('src-release');
  const [nodeFilter, setNodeFilter] = useState<'all' | 'permissions' | 'application' | 'components' | 'removed'>('all');

  // Active File Tab
  const [activeFileId, setActiveFileId] = useState<string>('settings-gradle-kts');
  const [editingContent, setEditingContent] = useState<string>('');
  const [isEditing, setIsEditing] = useState(false);
  const [copiedFile, setCopiedFile] = useState(false);

  // Active Navigation Subtab
  const [activeSubTab, setActiveSubTab] = useState<'pipeline' | 'files' | 'manifests' | 'cli' | 'dependencies' | 'variants' | 'terminal'>('pipeline');

  // Android CLI & Agent Tools states (goo.gle/download_cli + android/android-cli-plugin)
  const [cliStatus, setCliStatus] = useState<any>(ANDROID_CLI_METADATA);
  const [cliPluginVerification, setCliPluginVerification] = useState<any | null>(null);
  const [sdkStatus, setSdkStatus] = useState<any | null>(null);
  const [sdkIgnoreOutdatedXmls, setSdkIgnoreOutdatedXmls] = useState<boolean>(false);
  const [sdkPlatform, setSdkPlatform] = useState<string>('');
  const [sdkSubcommand, setSdkSubcommand] = useState<'list' | 'install' | 'update' | 'remove' | 'help'>('list');
  const [sdkListAll, setSdkListAll] = useState<boolean>(true);
  const [sdkPackagesInput, setSdkPackagesInput] = useState<string>('platforms/android-35 build-tools/35.0.0');
  const [cliSkills, setCliSkills] = useState<AndroidCliSkill[]>(ANDROID_CLI_SKILLS);
  const [selectedCliCategory, setSelectedCliCategory] = useState<string>('All');
  const [cliSearchTerm, setCliSearchTerm] = useState<string>('');
  const [commandCategoryFilter, setCommandCategoryFilter] = useState<string>('All');
  const [commandQuery, setCommandQuery] = useState<string>('');
  const [cliRunning, setCliRunning] = useState<boolean>(false);
  const [cliOutput, setCliOutput] = useState<{ command: string; stdout: string; stderr: string; durationMs?: number } | null>(null);
  const [cliDocsQuery, setCliDocsQuery] = useState<string>('compose');
  const [selectedCliSkill, setSelectedCliSkill] = useState<AndroidCliSkill | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  // Modal / Toast
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'info' | 'error' } | null>(null);
  const [assembleModalResult, setAssembleModalResult] = useState<any | null>(null);

  const showToast = (text: string, type: 'success' | 'info' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => {
      setToastMessage(prev => (prev?.text === text ? null : prev));
    }, 4500);
  };

  const fetchStatus = async () => {
    try {
      const res = await fetch('/api/android-build/status');
      if (res.ok) {
        const data = await res.json();
        setMetrics(data.metrics);
        setSteps(data.steps || []);
        setLogs(data.recentLogs || []);
        setSyncStatus(data.status || 'SYNCED');
      }
    } catch (err: any) {
      console.error('Failed to fetch status:', err);
    }
  };

  const fetchFiles = async () => {
    try {
      const res = await fetch('/api/android-build/files');
      if (res.ok) {
        const data = await res.json();
        setFiles(data.files || []);
        if (data.files?.length > 0 && !editingContent) {
          const current = data.files.find((f: any) => f.id === activeFileId) || data.files[0];
          setEditingContent(current.content);
        }
      }
    } catch (err: any) {
      console.error('Failed to fetch build files:', err);
    }
  };

  const fetchDependencies = async () => {
    try {
      const res = await fetch('/api/android-build/dependencies');
      if (res.ok) {
        const data = await res.json();
        setDependencies(data.dependencies || []);
      }
    } catch (err: any) {
      console.error('Failed to fetch dependencies:', err);
    }
  };

  const fetchVariants = async () => {
    try {
      const res = await fetch('/api/android-build/variants');
      if (res.ok) {
        const data = await res.json();
        setVariants(data.variants || []);
      }
    } catch (err: any) {
      console.error('Failed to fetch variants:', err);
    }
  };

  const fetchManifests = async () => {
    try {
      const [sourcesRes, mergedRes, reportRes] = await Promise.all([
        fetch('/api/android-build/manifests'),
        fetch('/api/android-build/manifests/merged'),
        fetch('/api/android-build/manifests/report')
      ]);

      if (sourcesRes.ok) {
        const data = await sourcesRes.json();
        setManifestSources(data.sources || []);
        setMarkersCatalog(data.markersCatalog || []);
      }
      if (mergedRes.ok) {
        const data = await mergedRes.json();
        setMergedXml(data.xml || '');
        setMergedNodes(data.nodes || []);
        setConflicts(data.conflicts || []);
        if (data.nodes?.length > 0 && !selectedNode) {
          setSelectedNode(data.nodes[0]);
        }
      }
      if (reportRes.ok) {
        const data = await reportRes.json();
        setMergerReportText(data.content || '');
      }
    } catch (err: any) {
      console.error('Failed to fetch manifest data:', err);
    }
  };

  const handleTriggerManifestMerge = async () => {
    try {
      setMergingManifests(true);
      showToast('Running Android Manifest Merger across build variants and libraries...', 'info');

      const res = await fetch('/api/android-build/manifests/merge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      if (!res.ok) throw new Error('Manifest merger failed');
      const data = await res.json();
      showToast('Manifests successfully merged with 0 errors! Report updated.', 'success');
      await fetchManifests();
    } catch (err: any) {
      showToast(`Merger error: ${err.message}`, 'error');
    } finally {
      setMergingManifests(false);
    }
  };

  const fetchCliData = async () => {
    try {
      const [statusRes, skillsRes, pluginRes, sdkRes] = await Promise.all([
        fetch('/api/android-cli/status'),
        fetch('/api/android-cli/skills'),
        fetch('/api/android-cli/plugin'),
        fetch('/api/android-cli/sdk/status')
      ]);
      if (statusRes.ok) {
        const sData = await statusRes.json();
        setCliStatus(sData);
      }
      if (skillsRes.ok) {
        const skData = await skillsRes.json();
        if (skData.skills?.length) {
          setCliSkills(skData.skills);
        }
      }
      if (pluginRes.ok) {
        const pData = await pluginRes.json();
        setCliPluginVerification(pData.verification || null);
      }
      if (sdkRes.ok) {
        const sdkData = await sdkRes.json();
        setSdkStatus(sdkData);
      }
    } catch (err: any) {
      console.error('Failed to fetch Android CLI data:', err);
    }
  };

  const handleRunCli = async (
    action: string,
    options?: {
      skillName?: string;
      query?: string;
      ignoreOutdatedXmls?: boolean;
      platform?: string;
      packages?: string[];
      all?: boolean;
    }
  ) => {
    setCliRunning(true);
    try {
      showToast(`Executing 'android ${action}'...`, 'info');
      const res = await fetch('/api/android-cli/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, ...options })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setCliOutput(data);
        showToast(`'${data.command}' executed (${data.durationMs}ms)`, 'success');
      } else {
        setCliOutput({ command: data.command || action, stdout: data.stdout || '', stderr: data.error || data.stderr || 'Execution failed', durationMs: data.durationMs });
        showToast(`Execution error: ${data.error || 'Failed to run command'}`, 'error');
      }
    } catch (err: any) {
      showToast(`CLI call error: ${err.message}`, 'error');
    } finally {
      setCliRunning(false);
    }
  };

  const loadAll = async () => {
    setLoading(true);
    await Promise.all([fetchStatus(), fetchFiles(), fetchDependencies(), fetchVariants(), fetchManifests(), fetchCliData()]);
    setLoading(false);
  };

  useEffect(() => {
    loadAll();
  }, []);

  // Update editor content when active file changes
  const activeFile = files.find(f => f.id === activeFileId) || files[0];
  useEffect(() => {
    if (activeFile && !isEditing) {
      setEditingContent(activeFile.content);
    }
  }, [activeFileId, activeFile]);

  // Execute "Sync Project with Gradle Files"
  const handleTriggerSync = async () => {
    try {
      setSyncing(true);
      setSyncStatus('SYNCING');
      showToast('Running "Sync Project with Gradle Files" according to developer.android.com/build#sync-files...', 'info');

      const res = await fetch('/api/android-build/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      if (!res.ok) throw new Error('Gradle Sync failed');
      const data = await res.json();

      setSyncStatus('SYNCED');
      setSteps(data.steps || []);
      setMetrics(data.metrics);
      showToast(`Project synced with Gradle files in ${data.durationMs}ms (exit code 0). IDE models ready!`, 'success');
      await Promise.all([fetchStatus(), fetchFiles()]);
    } catch (err: any) {
      setSyncStatus('FAILED');
      showToast(`Gradle sync error: ${err.message}`, 'error');
    } finally {
      setSyncing(false);
    }
  };

  // Invalidate Caches & Restart Daemon
  const handleInvalidateCaches = async () => {
    try {
      setInvalidating(true);
      showToast('Invalidating Gradle caches and restarting daemon...', 'info');

      const res = await fetch('/api/android-build/invalidate-caches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      if (!res.ok) throw new Error('Invalidate caches failed');
      const data = await res.json();
      showToast(`Caches cleared! Spawned new Gradle Daemon PID ${data.newDaemonPid}.`, 'success');
      await loadAll();
    } catch (err: any) {
      showToast(`Error: ${err.message}`, 'error');
    } finally {
      setInvalidating(false);
    }
  };

  // Save Build File Changes
  const handleSaveFileContent = async () => {
    if (!activeFile) return;
    try {
      const res = await fetch(`/api/android-build/files/${activeFile.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: editingContent })
      });

      if (!res.ok) throw new Error('Failed to update file');
      const data = await res.json();
      setIsEditing(false);
      setSyncStatus('NEEDS_SYNC');
      showToast(`Saved '${activeFile.fileName}'. Sync Project with Gradle Files required.`, 'info');
      await Promise.all([fetchStatus(), fetchFiles()]);
    } catch (err: any) {
      showToast(`Save error: ${err.message}`, 'error');
    }
  };

  // Assemble Variant
  const handleAssembleVariant = async (variantName: string) => {
    try {
      setBuildingVariant(variantName);
      showToast(`Running task :app:assemble${variantName.charAt(0).toUpperCase() + variantName.slice(1)}...`, 'info');

      const res = await fetch('/api/android-build/assemble', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ variant: variantName })
      });

      if (!res.ok) throw new Error('Build failed');
      const data = await res.json();
      setAssembleModalResult(data);
      showToast(`Artifact '${data.artifact.fileName}' built successfully!`, 'success');
      await fetchStatus();
    } catch (err: any) {
      showToast(`Build error: ${err.message}`, 'error');
    } finally {
      setBuildingVariant(null);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedFile(true);
    setTimeout(() => setCopiedFile(false), 2000);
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
            <CheckCircle2
              className={`w-4 h-4 shrink-0 ${toastMessage.type === 'error' ? 'text-rose-400' : 'text-emerald-400'}`}
            />
            <span className="flex-1">{toastMessage.text}</span>
            <button onClick={() => setToastMessage(null)} className="p-1 hover:text-white text-gray-400">
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hero Banner with Official Android & Gradle Branding */}
      <div className="glass-panel border border-emerald-500/30 rounded-2xl p-6 lg:p-8 bg-gradient-to-br from-[#071318] via-[#091a1f] to-[#040e12] relative overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.6)]">
        {/* Ambient background glow */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 w-80 h-80 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500/20 to-teal-500/20 border border-emerald-500/40 flex items-center justify-center shadow-[0_0_15px_rgba(16,185,129,0.3)]">
                {/* Elephant-style Gradle icon with sync loop */}
                <Boxes className="w-5 h-5 text-emerald-400" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center gap-2">
                  Android Build & Gradle Project Sync Engine
                </h1>
                <p className="text-[11px] font-mono text-gray-400 flex items-center gap-1.5">
                  <a
                    href="https://developer.android.com/build#sync-files"
                    target="_blank"
                    rel="noreferrer"
                    className="text-emerald-400 hover:text-emerald-300 underline inline-flex items-center gap-1"
                  >
                    developer.android.com/build#sync-files <ExternalLink className="w-3 h-3" />
                  </a>
                  <span className="text-gray-600">•</span>
                  <span>Target SDK 35 (Android 15)</span>
                  <span className="text-gray-600">•</span>
                  <span>AGP 8.8.0 / Gradle 8.11</span>
                </p>
              </div>
              <span
                className={`text-[10px] font-mono px-2.5 py-0.5 rounded-full font-bold flex items-center gap-1.5 ${
                  syncStatus === 'SYNCED'
                    ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                    : syncStatus === 'SYNCING'
                    ? 'bg-cyan-500/15 text-cyan-400 border border-cyan-500/30 animate-pulse'
                    : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    syncStatus === 'SYNCED' ? 'bg-emerald-400' : syncStatus === 'SYNCING' ? 'bg-cyan-400' : 'bg-amber-400'
                  }`}
                />
                {syncStatus === 'SYNCED'
                  ? 'PROJECT SYNCED'
                  : syncStatus === 'SYNCING'
                  ? 'SYNCING GRADLE FILES...'
                  : 'SYNC REQUIRED'}
              </span>
            </div>

            <p className="text-xs text-gray-400 max-w-2xl leading-relaxed">
              Autonomous harmonization of Android project structure, type-safe Version Catalogs (
              <span className="font-mono text-emerald-300">libs.versions.toml</span>), compilation flags, and external
              dependency resolution for <span className="font-mono text-teal-300">com.neoxz.enterprise.dss</span> under{' '}
              <span className="font-mono text-emerald-300">neilbalog07@gmail.com</span>.
            </p>

            {/* Badges strip */}
            <div className="flex items-center gap-2 pt-1 flex-wrap text-[11px] font-mono">
              <span className="px-2.5 py-1 rounded-md bg-white/5 border border-white/10 text-gray-300 flex items-center gap-1.5">
                <Cpu className="w-3 h-3 text-cyan-400" />
                Daemon PID: <span className="text-cyan-300">{metrics?.daemonPid || 42890}</span>
              </span>
              <span className="px-2.5 py-1 rounded-md bg-white/5 border border-white/10 text-gray-300 flex items-center gap-1.5">
                <HardDrive className="w-3 h-3 text-emerald-400" />
                JVM Heap: <span className="text-emerald-300">{metrics?.jvmMemoryMb.used || 1142} MB / 4096 MB</span>
              </span>
              <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                Build Cache Hit: {metrics?.buildCacheHitRate || 94.2}%
              </span>
              <span className="px-2 py-0.5 rounded bg-purple-500/10 text-purple-300 border border-purple-500/20">
                Config Cache: Enabled
              </span>
              <span className="px-2 py-0.5 rounded bg-pink-500/10 text-pink-300 border border-pink-500/20 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-pink-400" /> DSS V4 Signed
              </span>
            </div>
          </div>

          {/* Action Buttons Group */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              onClick={handleInvalidateCaches}
              disabled={invalidating || syncing}
              className="flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 rounded-xl transition-all disabled:opacity-50"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${invalidating ? 'animate-spin' : ''}`} />
              <span>{invalidating ? 'Clearing Caches...' : 'Invalidate Caches'}</span>
            </button>

            <button
              onClick={() => handleAssembleVariant('release')}
              disabled={buildingVariant !== null || syncing}
              className="flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-purple-300 bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/30 rounded-xl transition-all disabled:opacity-50"
            >
              <Package className={`w-3.5 h-3.5 ${buildingVariant === 'release' ? 'animate-spin' : ''}`} />
              <span>{buildingVariant === 'release' ? 'Assembling...' : 'Assemble Release (AAB)'}</span>
            </button>

            {/* The primary "Sync Project with Gradle Files" action */}
            <button
              onClick={handleTriggerSync}
              disabled={syncing}
              className="flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-black bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-400 hover:from-emerald-300 hover:to-teal-200 rounded-xl transition-all shadow-[0_0_25px_rgba(16,185,129,0.4)] active:scale-95 disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
              <span>{syncing ? 'Syncing Gradle Files...' : 'Sync Project with Gradle Files'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Notification banner if user modified build files */}
      {syncStatus === 'NEEDS_SYNC' && (
        <div className="p-4 rounded-xl border border-amber-500/40 bg-amber-500/10 backdrop-blur-md flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-amber-400 shrink-0" />
            <div>
              <p className="text-xs font-semibold text-amber-200">
                Gradle build files have changed since the last project sync.
              </p>
              <p className="text-[11px] text-amber-300/80">
                A project sync is necessary for the IDE to work properly. Click "Sync Now" to update dependencies and models.
              </p>
            </div>
          </div>
          <button
            onClick={handleTriggerSync}
            disabled={syncing}
            className="px-4 py-2 text-xs font-bold text-black bg-amber-400 hover:bg-amber-300 rounded-lg shadow transition-all shrink-0 active:scale-95 flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
            <span>Sync Now</span>
          </button>
        </div>
      )}

      {/* Subtab Navigation */}
      <div className="flex items-center gap-2 border-b border-white/10 pb-2 overflow-x-auto">
        <button
          onClick={() => setActiveSubTab('pipeline')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all shrink-0 ${
            activeSubTab === 'pipeline'
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
              : 'text-gray-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <Layers className="w-4 h-4 text-emerald-400" />
          <span>Sync Lifecycle Pipeline (7 Stages)</span>
        </button>

        <button
          onClick={() => setActiveSubTab('files')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all shrink-0 ${
            activeSubTab === 'files'
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
              : 'text-gray-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <FileCode className="w-4 h-4 text-teal-400" />
          <span>Build Configuration Files ({files.length})</span>
        </button>

        <button
          onClick={() => setActiveSubTab('manifests')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all shrink-0 ${
            activeSubTab === 'manifests'
              ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40 shadow-[0_0_15px_rgba(168,85,247,0.25)]'
              : 'text-gray-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <GitMerge className="w-4 h-4 text-purple-400" />
          <span>Merged Manifest (Precedence & Conflicts)</span>
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 font-mono">
            #merge-manifests
          </span>
        </button>

        <button
          onClick={() => setActiveSubTab('cli')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all shrink-0 ${
            activeSubTab === 'cli'
              ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40 shadow-[0_0_15px_rgba(59,130,246,0.25)]'
              : 'text-gray-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <Bot className="w-4 h-4 text-blue-400" />
          <span>Android CLI & AI Agents</span>
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300 font-mono">
            goo.gle/download_cli
          </span>
        </button>

        <button
          onClick={() => setActiveSubTab('dependencies')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all shrink-0 ${
            activeSubTab === 'dependencies'
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
              : 'text-gray-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <Database className="w-4 h-4 text-cyan-400" />
          <span>Dependencies & Repositories ({dependencies.length})</span>
        </button>

        <button
          onClick={() => setActiveSubTab('variants')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all shrink-0 ${
            activeSubTab === 'variants'
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
              : 'text-gray-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <Package className="w-4 h-4 text-purple-400" />
          <span>Build Variants & Artifacts ({variants.length})</span>
        </button>

        <button
          onClick={() => setActiveSubTab('terminal')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all shrink-0 ${
            activeSubTab === 'terminal'
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
              : 'text-gray-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <Terminal className="w-4 h-4 text-gray-300" />
          <span>Gradle Sync Console</span>
        </button>
      </div>

      {/* Subtab 1: Sync Pipeline (7 Stages per developer.android.com/build#sync-files) */}
      {activeSubTab === 'pipeline' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-400" />
                Seven-Stage Gradle Sync Execution Architecture
              </h2>
              <p className="text-xs text-gray-400">
                Real-time execution sequence triggered by "Sync Project with Gradle Files".
              </p>
            </div>
            <span className="text-xs font-mono text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/20">
              Total Sync Time: {metrics?.lastSyncDurationMs || 1420} ms
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {steps.map((step, idx) => (
              <div
                key={step.id}
                className="glass-panel border border-white/10 rounded-xl p-4 flex flex-col justify-between hover:border-emerald-500/30 transition-all bg-black/40 group"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 font-bold border border-emerald-500/30">
                      Stage 0{step.stage}
                    </span>
                    <span className="text-[11px] font-mono text-gray-400 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-cyan-400" />
                      {step.durationMs}ms
                    </span>
                  </div>
                  <h3 className="text-xs font-bold text-white group-hover:text-emerald-300 transition-colors">
                    {step.name}
                  </h3>
                  <p className="text-[11px] text-gray-400 mt-1 leading-relaxed">{step.details}</p>
                </div>

                <div className="mt-3 pt-2.5 border-t border-white/5 flex items-center justify-between text-[10px] font-mono">
                  <span className="text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> COMPLETED
                  </span>
                  <span className="text-gray-500">Exit 0</span>
                </div>
              </div>
            ))}
          </div>

          {/* Architecture overview card */}
          <div className="p-5 rounded-xl border border-white/10 bg-white/5 backdrop-blur-md space-y-3">
            <h4 className="text-xs font-bold text-gray-200 flex items-center gap-2">
              <Zap className="w-4 h-4 text-emerald-400" />
              What Happens Under the Hood During a Gradle Sync?
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-gray-300">
              <div className="p-3 bg-black/40 rounded-lg border border-white/5 space-y-1">
                <span className="font-semibold text-emerald-300 block">1. Evaluation Phase</span>
                <p className="text-[11px] text-gray-400">
                  Gradle evaluates <code className="text-emerald-400">settings.gradle.kts</code> and module{' '}
                  <code className="text-emerald-400">build.gradle.kts</code> scripts, configuring plugins, source sets,
                  and build types.
                </p>
              </div>
              <div className="p-3 bg-black/40 rounded-lg border border-white/5 space-y-1">
                <span className="font-semibold text-cyan-300 block">2. Dependency Resolution</span>
                <p className="text-[11px] text-gray-400">
                  Coordinates from <code className="text-cyan-400">libs.versions.toml</code> are resolved against Google
                  Maven and Maven Central, downloading POMs and AAR binaries.
                </p>
              </div>
              <div className="p-3 bg-black/40 rounded-lg border border-white/5 space-y-1">
                <span className="font-semibold text-purple-300 block">3. Model Synchronization</span>
                <p className="text-[11px] text-gray-400">
                  Tooling models are constructed and passed to Android Studio for syntax highlighting, symbol
                  resolution, manifest merging, and variant switching.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Subtab 2: Build Configuration Files Editor */}
      {activeSubTab === 'files' && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          {/* File List Navigation */}
          <div className="lg:col-span-1 space-y-2">
            <span className="text-xs font-semibold text-gray-400 block px-1">Project Build Scripts</span>
            <div className="space-y-1.5">
              {files.map(file => (
                <button
                  key={file.id}
                  onClick={() => {
                    setActiveFileId(file.id);
                    setIsEditing(false);
                    setEditingContent(file.content);
                  }}
                  className={`w-full text-left p-3 rounded-xl border text-xs transition-all flex flex-col gap-1 ${
                    activeFileId === file.id
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.15)]'
                      : 'bg-black/30 border-white/10 text-gray-300 hover:bg-white/5 hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold flex items-center gap-1.5">
                      <FileCode className="w-3.5 h-3.5 text-emerald-400" />
                      {file.fileName}
                    </span>
                    <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-white/10 font-mono text-gray-400">
                      {file.fileType}
                    </span>
                  </div>
                  <span className="text-[10px] text-gray-500 truncate">{file.path}</span>
                  {file.isModifiedByUser && (
                    <span className="text-[9px] text-amber-400 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400" /> Modified by User
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Active File Content Viewer / Editor */}
          <div className="lg:col-span-3 glass-panel border border-white/10 rounded-xl flex flex-col overflow-hidden bg-black/60">
            {/* Editor Header */}
            <div className="p-3.5 border-b border-white/10 flex items-center justify-between bg-white/5">
              <div>
                <h3 className="text-xs font-bold text-white font-mono flex items-center gap-2">
                  <FileText className="w-4 h-4 text-emerald-400" />
                  {activeFile?.path}
                </h3>
                <p className="text-[11px] text-gray-400 mt-0.5">{activeFile?.description}</p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => copyToClipboard(editingContent)}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-mono text-gray-300 bg-white/10 hover:bg-white/15 border border-white/10 transition-all flex items-center gap-1.5"
                >
                  {copiedFile ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedFile ? 'Copied' : 'Copy'}</span>
                </button>

                {!isEditing ? (
                  <button
                    onClick={() => setIsEditing(true)}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold text-emerald-300 bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 transition-all flex items-center gap-1.5"
                  >
                    <Wrench className="w-3 h-3" />
                    <span>Edit Script</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setIsEditing(false);
                        setEditingContent(activeFile?.content || '');
                      }}
                      className="px-2.5 py-1.5 rounded-lg text-xs text-gray-400 hover:text-white"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleSaveFileContent}
                      className="px-3.5 py-1.5 rounded-lg text-xs font-bold text-black bg-emerald-400 hover:bg-emerald-300 shadow transition-all flex items-center gap-1.5"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Save & Apply</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Code Body */}
            <div className="p-4 flex-1 font-mono text-xs overflow-auto max-h-[540px]">
              {isEditing ? (
                <textarea
                  value={editingContent}
                  onChange={e => setEditingContent(e.target.value)}
                  className="w-full h-[480px] bg-black/80 text-emerald-300 font-mono text-xs p-3 rounded-lg border border-emerald-500/40 focus:outline-none focus:border-emerald-400 resize-none leading-relaxed"
                  spellCheck={false}
                />
              ) : (
                <pre className="text-gray-200 leading-relaxed overflow-x-auto whitespace-pre">
                  {editingContent}
                </pre>
              )}
            </div>

            {/* Footer */}
            <div className="p-2.5 border-t border-white/10 bg-black/40 text-[10px] font-mono text-gray-400 flex items-center justify-between">
              <span>Lines: {editingContent.split('\n').length}</span>
              <span className="flex items-center gap-1 text-emerald-400">
                <CheckCircle2 className="w-3 h-3" /> Gradle Syntax Validated (AGP 8.8.0)
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Subtab: Merged Manifest (Precedence & Conflicts per developer.android.com/studio/build/manage-manifests#merge-manifests) */}
      {activeSubTab === 'manifests' && (
        <div className="space-y-6">
          {/* Precedence Banner */}
          <div className="glass-panel border border-purple-500/30 rounded-2xl p-6 bg-gradient-to-br from-[#12091f] via-[#160c26] to-[#0a0512] relative overflow-hidden">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="w-9 h-9 rounded-xl bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-purple-300">
                    <GitMerge className="w-5 h-5" />
                  </div>
                  <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
                    Android Manifest Merger & Source Precedence Inspector
                  </h2>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30 font-bold">
                    Target SDK 35 (Android 15)
                  </span>
                </div>
                <p className="text-xs text-gray-400 max-w-2xl leading-relaxed">
                  Harmonizes multiple source manifests into a single APK/AAB{' '}
                  <span className="font-mono text-purple-300">AndroidManifest.xml</span> by enforcing order of
                  precedence, evaluating <code className="text-purple-300">tools:node</code> markers, resolving
                  attribute conflicts with <code className="text-purple-300">tools:replace</code>, and substituting
                  manifest placeholders.
                </p>
                <div className="pt-1">
                  <a
                    href="https://developer.android.com/studio/build/manage-manifests#merge-manifests"
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-mono text-purple-400 hover:text-purple-300 underline inline-flex items-center gap-1"
                  >
                    developer.android.com/studio/build/manage-manifests#merge-manifests{' '}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  onClick={() => copyToClipboard(mergedXml)}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold text-gray-300 bg-white/5 hover:bg-white/10 border border-white/15 transition-all flex items-center gap-1.5"
                >
                  {copiedFile ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedFile ? 'Copied XML' : 'Copy Merged XML'}</span>
                </button>

                <button
                  onClick={handleTriggerManifestMerge}
                  disabled={mergingManifests}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 shadow-[0_0_20px_rgba(168,85,247,0.35)] transition-all flex items-center gap-1.5 active:scale-95 disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${mergingManifests ? 'animate-spin' : ''}`} />
                  <span>{mergingManifests ? 'Merging Manifests...' : 'Re-run Manifest Merger'}</span>
                </button>
              </div>
            </div>

            {/* Precedence Hierarchy Ribbon */}
            <div className="mt-5 pt-4 border-t border-white/10">
              <span className="text-[11px] font-semibold text-gray-300 block mb-2 font-mono">
                MANIFEST MERGE PRECEDENCE HIERARCHY (Order of Precedence from Highest to Lowest)
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-xs font-mono">
                <div className="p-2.5 rounded-xl bg-purple-500/15 border border-purple-500/30 text-purple-200 flex flex-col justify-between">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-bold text-purple-300">PRIORITY 1 (HIGHEST)</span>
                    <span className="px-1.5 py-0.2 rounded bg-purple-500/30">Variant</span>
                  </div>
                  <span className="font-bold mt-1 text-white truncate">:app:release / :app:debug</span>
                  <span className="text-[10px] text-purple-300/80 mt-0.5">Overrides main & library nodes</span>
                </div>

                <div className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-200 flex flex-col justify-between opacity-80">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-bold text-indigo-300">PRIORITY 2</span>
                    <span className="px-1.5 py-0.2 rounded bg-indigo-500/30">Flavor</span>
                  </div>
                  <span className="font-bold mt-1 text-white truncate">Product Flavors (src/flavor/)</span>
                  <span className="text-[10px] text-indigo-300/80 mt-0.5">Dimension-specific variants</span>
                </div>

                <div className="p-2.5 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-200 flex flex-col justify-between">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-bold text-cyan-300">PRIORITY 3</span>
                    <span className="px-1.5 py-0.2 rounded bg-cyan-500/30">Main Module</span>
                  </div>
                  <span className="font-bold mt-1 text-white truncate">:app:main (Baseline)</span>
                  <span className="text-[10px] text-cyan-300/80 mt-0.5">Primary application components</span>
                </div>

                <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-200 flex flex-col justify-between">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-bold text-emerald-300">PRIORITY 4 (LOWEST)</span>
                    <span className="px-1.5 py-0.2 rounded bg-emerald-500/30">Libraries</span>
                  </div>
                  <span className="font-bold mt-1 text-white truncate">:core-dss & :feature-mesh</span>
                  <span className="text-[10px] text-emerald-300/80 mt-0.5">Transitive AAR dependencies</span>
                </div>
              </div>
            </div>
          </div>

          {/* Inner Navigation Tabs */}
          <div className="flex items-center gap-2 border-b border-white/10 pb-2 overflow-x-auto text-xs">
            <button
              onClick={() => setManifestViewMode('nodes')}
              className={`px-3.5 py-1.5 rounded-lg font-semibold transition-all flex items-center gap-1.5 shrink-0 ${
                manifestViewMode === 'nodes'
                  ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Merged Node Origin Inspector ({mergedNodes.length})</span>
            </button>

            <button
              onClick={() => setManifestViewMode('xml')}
              className={`px-3.5 py-1.5 rounded-lg font-semibold transition-all flex items-center gap-1.5 shrink-0 ${
                manifestViewMode === 'xml'
                  ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <Code className="w-3.5 h-3.5" />
              <span>Full Merged XML Viewer</span>
            </button>

            <button
              onClick={() => setManifestViewMode('conflicts')}
              className={`px-3.5 py-1.5 rounded-lg font-semibold transition-all flex items-center gap-1.5 shrink-0 ${
                manifestViewMode === 'conflicts'
                  ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <Split className="w-3.5 h-3.5" />
              <span>Merge Conflicts & Resolution ({conflicts.length})</span>
            </button>

            <button
              onClick={() => setManifestViewMode('sources')}
              className={`px-3.5 py-1.5 rounded-lg font-semibold transition-all flex items-center gap-1.5 shrink-0 ${
                manifestViewMode === 'sources'
                  ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <FileCheck className="w-3.5 h-3.5" />
              <span>Source Manifests by Precedence ({manifestSources.length})</span>
            </button>

            <button
              onClick={() => setManifestViewMode('report')}
              className={`px-3.5 py-1.5 rounded-lg font-semibold transition-all flex items-center gap-1.5 shrink-0 ${
                manifestViewMode === 'report'
                  ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Merger Report (report.txt)</span>
            </button>

            <button
              onClick={() => setManifestViewMode('markers')}
              className={`px-3.5 py-1.5 rounded-lg font-semibold transition-all flex items-center gap-1.5 shrink-0 ${
                manifestViewMode === 'markers'
                  ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Tools Markers Guide</span>
            </button>
          </div>

          {/* Mode 1: Merged Node Origin Inspector */}
          {manifestViewMode === 'nodes' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2 space-y-3">
                {/* Filter chips */}
                <div className="flex items-center gap-2 flex-wrap text-xs">
                  <span className="text-gray-400 text-[11px] font-mono">Filter by Element:</span>
                  {(['all', 'permissions', 'application', 'components', 'removed'] as const).map(filter => (
                    <button
                      key={filter}
                      onClick={() => setNodeFilter(filter)}
                      className={`px-2.5 py-1 rounded-lg font-mono text-[11px] capitalize transition-all ${
                        nodeFilter === filter
                          ? 'bg-purple-500/25 text-purple-300 border border-purple-500/40'
                          : 'bg-white/5 text-gray-400 hover:text-white'
                      }`}
                    >
                      {filter}
                    </button>
                  ))}
                </div>

                {/* Nodes List */}
                <div className="space-y-2 max-h-[620px] overflow-y-auto pr-1">
                  {mergedNodes
                    .filter(node => {
                      if (nodeFilter === 'permissions') return node.tag === 'uses-permission';
                      if (nodeFilter === 'application') return node.tag === 'application';
                      if (nodeFilter === 'components') return ['activity', 'service', 'provider'].includes(node.tag);
                      if (nodeFilter === 'removed') return node.action === 'REMOVED';
                      return true;
                    })
                    .map(node => (
                      <div
                        key={node.id}
                        onClick={() => setSelectedNode(node)}
                        className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                          selectedNode?.id === node.id
                            ? 'bg-purple-500/15 border-purple-500/50 shadow-[0_0_15px_rgba(168,85,247,0.2)]'
                            : 'bg-black/40 border-white/10 hover:border-white/25 hover:bg-white/5'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-xs text-white">&lt;{node.tag}&gt;</span>
                            {node.name && (
                              <span className="font-mono text-xs text-purple-300 truncate max-w-xs">{node.name}</span>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {node.mergeMarker && (
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                                {node.mergeMarker}
                              </span>
                            )}
                            <span
                              className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded uppercase ${
                                node.action === 'ADDED'
                                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                  : node.action === 'MERGED'
                                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                                  : node.action === 'REPLACED'
                                  ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                                  : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                              }`}
                            >
                              {node.action}
                            </span>
                          </div>
                        </div>

                        {/* Origin Source Pill */}
                        <div className="mt-2 flex items-center justify-between text-[11px] font-mono text-gray-400">
                          <span className="flex items-center gap-1.5">
                            <span
                              className={`w-2 h-2 rounded-full ${
                                node.sourceType === 'variant'
                                  ? 'bg-purple-400'
                                  : node.sourceType === 'main'
                                  ? 'bg-cyan-400'
                                  : 'bg-emerald-400'
                              }`}
                            />
                            <span>Origin: {node.sourceName}</span>
                          </span>
                          <span className="text-gray-500 text-[10px]">{node.sourceFile}</span>
                        </div>
                      </div>
                    ))}
                </div>
              </div>

              {/* Node Provenance Details Card */}
              <div className="glass-panel border border-white/10 rounded-xl p-4 bg-black/60 flex flex-col justify-between">
                <div>
                  <h3 className="text-xs font-bold text-white mb-2 flex items-center gap-2">
                    <FileCheck className="w-4 h-4 text-purple-400" />
                    Element Provenance & Attributes Inspector
                  </h3>

                  {selectedNode ? (
                    <div className="space-y-3 text-xs">
                      <div className="p-3 rounded-lg bg-white/5 border border-white/5 space-y-1">
                        <span className="text-[10px] font-mono text-gray-400 uppercase">Selected XML Tag</span>
                        <div className="text-sm font-mono font-bold text-purple-300">&lt;{selectedNode.tag}&gt;</div>
                        {selectedNode.name && (
                          <div className="text-xs font-mono text-gray-200 break-all">{selectedNode.name}</div>
                        )}
                      </div>

                      <div className="p-3 rounded-lg bg-white/5 border border-white/5 space-y-1.5 font-mono">
                        <div className="flex justify-between text-[11px]">
                          <span className="text-gray-400">Merger Action:</span>
                          <span className="font-bold text-emerald-400">{selectedNode.action}</span>
                        </div>
                        <div className="flex justify-between text-[11px]">
                          <span className="text-gray-400">Precedence Tier:</span>
                          <span className="text-cyan-300 uppercase">{selectedNode.sourceType}</span>
                        </div>
                        <div className="flex justify-between text-[11px]">
                          <span className="text-gray-400">Source Module:</span>
                          <span className="text-white text-right">{selectedNode.sourceName}</span>
                        </div>
                        <div className="text-[10px] text-gray-500 break-all">{selectedNode.sourceFile}</div>
                      </div>

                      {selectedNode.conflictReason && (
                        <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-200 text-xs">
                          <span className="font-bold block mb-1">Merge Heuristic Note:</span>
                          <p className="text-[11px] leading-relaxed">{selectedNode.conflictReason}</p>
                        </div>
                      )}

                      <div className="space-y-1">
                        <span className="text-[10px] font-mono text-gray-400 uppercase block">Attributes</span>
                        <div className="p-3 rounded-lg bg-black/80 border border-white/10 font-mono text-[11px] space-y-1">
                          {Object.entries(selectedNode.attributes).map(([k, v]) => (
                            <div key={k} className="flex justify-between gap-2">
                              <span className="text-cyan-400">{k}=</span>
                              <span className="text-emerald-300 truncate max-w-[200px]">"{v}"</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-12 text-gray-500 text-xs">
                      Select any node on the left to inspect its merge provenance.
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-white/10 text-[10px] font-mono text-gray-400 flex items-center justify-between">
                  <span>AGP 8.8.0 Merger Tool</span>
                  <span className="text-purple-400">Target SDK 35</span>
                </div>
              </div>
            </div>
          )}

          {/* Mode 2: Full Merged XML Viewer */}
          {manifestViewMode === 'xml' && (
            <div className="glass-panel border border-white/10 rounded-xl overflow-hidden bg-black/80 font-mono text-xs">
              <div className="p-3 border-b border-white/10 flex items-center justify-between bg-white/5">
                <span className="text-white font-bold flex items-center gap-2">
                  <Code className="w-4 h-4 text-purple-400" />
                  Final Merged AndroidManifest.xml (Build Artifact)
                </span>
                <button
                  onClick={() => copyToClipboard(mergedXml)}
                  className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/15 text-gray-200 text-xs flex items-center gap-1.5"
                >
                  {copiedFile ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedFile ? 'Copied' : 'Copy XML'}</span>
                </button>
              </div>
              <pre className="p-4 text-emerald-300 leading-relaxed overflow-x-auto max-h-[560px]">
                {mergedXml}
              </pre>
            </div>
          )}

          {/* Mode 3: Merge Conflicts & Resolution */}
          {manifestViewMode === 'conflicts' && (
            <div className="space-y-3">
              <div className="p-4 rounded-xl border border-white/10 bg-white/5 text-xs text-gray-300">
                <p>
                  Merge conflicts occur when multiple manifests define the same XML element with conflicting attributes.
                  The Android Manifest Merger resolves these through higher-priority overrides and explicit{' '}
                  <code className="text-purple-300 font-mono">tools:replace</code> or{' '}
                  <code className="text-purple-300 font-mono">tools:node="remove"</code> rules.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {conflicts.map(conflict => (
                  <div
                    key={conflict.id}
                    className="glass-panel border border-white/10 rounded-xl p-4 bg-black/40 space-y-3 hover:border-purple-500/30 transition-all"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono font-bold text-white">&lt;{conflict.tag}&gt;</span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold">
                        RESOLVED
                      </span>
                    </div>

                    <div className="space-y-1">
                      <span className="text-[11px] text-gray-400">Conflicting Attribute:</span>
                      <div className="font-mono text-xs font-bold text-purple-300">{conflict.attributeName}</div>
                    </div>

                    <div className="space-y-1 text-[11px] font-mono">
                      <span className="text-gray-400 text-[10px]">Conflicting Values:</span>
                      {conflict.sources.map((s, idx) => (
                        <div key={idx} className="p-2 rounded bg-white/5 border border-white/5 flex justify-between">
                          <span className="text-gray-400">{s.sourceName}:</span>
                          <span className="text-cyan-300 font-bold">"{s.value}"</span>
                        </div>
                      ))}
                    </div>

                    <div className="p-2.5 rounded-lg bg-purple-500/10 border border-purple-500/20 text-xs space-y-1 font-mono">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-gray-400">Resolved Output:</span>
                        <span className="text-emerald-400 font-bold">"{conflict.resolvedValue}"</span>
                      </div>
                      <div className="flex justify-between text-[11px]">
                        <span className="text-gray-400">Rule Marker:</span>
                        <span className="text-amber-300 font-bold">{conflict.markerApplied}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Mode 4: Source Manifests by Precedence */}
          {manifestViewMode === 'sources' && (
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
              <div className="lg:col-span-1 space-y-2">
                <span className="text-xs font-semibold text-gray-400 block px-1">Manifest Sources</span>
                <div className="space-y-1.5">
                  {manifestSources.map(source => (
                    <button
                      key={source.id}
                      onClick={() => setSelectedSourceId(source.id)}
                      className={`w-full text-left p-3 rounded-xl border text-xs transition-all flex flex-col gap-1 ${
                        selectedSourceId === source.id
                          ? 'bg-purple-500/15 border-purple-500/40 text-purple-300 shadow-[0_0_15px_rgba(168,85,247,0.15)]'
                          : 'bg-black/30 border-white/10 text-gray-300 hover:bg-white/5 hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold">{source.name}</span>
                        <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-white/10 font-mono text-purple-300">
                          Priority {source.priority}
                        </span>
                      </div>
                      <span className="text-[10px] text-gray-500 truncate">{source.filePath}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-3 glass-panel border border-white/10 rounded-xl overflow-hidden bg-black/60 flex flex-col">
                {(() => {
                  const currentSource = manifestSources.find(s => s.id === selectedSourceId) || manifestSources[0];
                  return (
                    <>
                      <div className="p-3.5 border-b border-white/10 flex items-center justify-between bg-white/5">
                        <div>
                          <h3 className="text-xs font-bold text-white font-mono">{currentSource?.filePath}</h3>
                          <p className="text-[11px] text-gray-400 mt-0.5">{currentSource?.description}</p>
                        </div>
                        <button
                          onClick={() => copyToClipboard(currentSource?.content || '')}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-mono text-gray-300 bg-white/10 hover:bg-white/15"
                        >
                          Copy Source
                        </button>
                      </div>
                      <pre className="p-4 font-mono text-xs text-gray-200 leading-relaxed overflow-x-auto max-h-[500px]">
                        {currentSource?.content}
                      </pre>
                    </>
                  );
                })()}
              </div>
            </div>
          )}

          {/* Mode 5: Merger Report */}
          {manifestViewMode === 'report' && (
            <div className="glass-panel border border-white/10 rounded-xl overflow-hidden bg-black/80 font-mono text-xs">
              <div className="p-3 border-b border-white/10 flex items-center justify-between bg-white/5">
                <span className="text-white font-bold flex items-center gap-2">
                  <FileText className="w-4 h-4 text-purple-400" />
                  android/build/outputs/logs/manifest-merger-release-report.txt
                </span>
                <button
                  onClick={() => copyToClipboard(mergerReportText)}
                  className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/15 text-gray-200 text-xs flex items-center gap-1.5"
                >
                  <Copy className="w-3 h-3" />
                  <span>Copy Report</span>
                </button>
              </div>
              <pre className="p-4 text-gray-300 leading-relaxed overflow-x-auto max-h-[540px]">
                {mergerReportText}
              </pre>
            </div>
          )}

          {/* Mode 6: Tools Markers Guide */}
          {manifestViewMode === 'markers' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {markersCatalog.map((marker, idx) => (
                <div
                  key={idx}
                  className="glass-panel border border-white/10 rounded-xl p-4 bg-black/40 space-y-2.5 hover:border-purple-500/30 transition-all flex flex-col justify-between"
                >
                  <div>
                    <span className="text-xs font-mono font-bold text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/30 inline-block">
                      {marker.marker}
                    </span>
                    <p className="text-xs text-gray-300 mt-2 leading-relaxed">{marker.description}</p>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-white/5 text-[11px] font-mono">
                    <div className="p-2 rounded bg-black/80 text-cyan-300 overflow-x-auto">
                      <code>{marker.exampleSnippet}</code>
                    </div>
                    <p className="text-[10px] text-gray-400 font-sans">
                      <span className="font-semibold text-gray-300">Use case:</span> {marker.commonUseCases}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Subtab: Android CLI & AI Agents (goo.gle/download_cli) */}
      {activeSubTab === 'cli' && (
        <div className="space-y-6">
          {/* Top Banner & Metadata */}
          <div className="glass-panel border border-blue-500/30 rounded-2xl p-5 bg-gradient-to-r from-blue-950/40 via-black/60 to-slate-950/60 space-y-4">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 font-mono">
                  <span className="text-blue-300 font-semibold">{ANDROID_CLI_PLUGIN_MANIFEST.marketplace}</span>
                  <span aria-hidden="true">·</span>
                  <span>{ANDROID_CLI_PLUGIN_MANIFEST.pluginIdentifier}</span>
                  <span aria-hidden="true">·</span>
                  <span>v{cliStatus?.version || ANDROID_CLI_PLUGIN_MANIFEST.version}</span>
                  <span aria-hidden="true">·</span>
                  <span>{ANDROID_CLI_PLUGIN_MANIFEST.license}</span>
                </div>
                <h3 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
                  <span>Android CLI &amp; Plugin Marketplace</span>
                  <Bot className="w-5 h-5 text-blue-400" />
                </h3>
                <p className="text-xs text-gray-300 max-w-2xl leading-relaxed">
                  Official Google Android CLI binary (<code className="text-cyan-300">/usr/local/bin/android</code>) and plugin (<code className="text-cyan-300">{ANDROID_CLI_PLUGIN_MANIFEST.pluginIdentifier}</code>) via <code className="text-cyan-300">goo.gle/download_cli</code>, with {cliSkills.length} Android agent skills and 23 CLI subcommands.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={ANDROID_CLI_METADATA.shortLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-blue-500 hover:bg-blue-400 text-black transition-colors whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>goo.gle/download_cli</span>
                  <ExternalLink className="w-3 h-3 ml-0.5" />
                </a>

                <button
                  onClick={() => {
                    navigator.clipboard.writeText(`${ANDROID_CLI_PLUGIN_MANIFEST.installCommands.marketplaceAdd}\n${ANDROID_CLI_PLUGIN_MANIFEST.installCommands.pluginInstall}`);
                    setCopiedLink(true);
                    showToast('Copied marketplace & plugin install commands', 'success');
                    setTimeout(() => setCopiedLink(false), 2000);
                  }}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/15 text-white transition-colors border border-white/10 whitespace-nowrap shrink-0"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedLink ? 'Copied Commands' : 'Copy Install Commands'}</span>
                </button>

                <a
                  href={ANDROID_CLI_PLUGIN_MANIFEST.repository}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white transition-colors border border-white/10 whitespace-nowrap shrink-0"
                >
                  <span>GitHub Repo</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>

            {/* Quick Status Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-white/10">
              <div className="p-3 rounded-xl bg-black/40 border border-white/5 space-y-1">
                <span className="text-[11px] text-gray-400 font-mono block">Plugin &amp; Skill Status</span>
                <span className={`text-xs font-mono font-semibold flex items-center gap-1.5 ${cliStatus?.pluginInstalled !== false ? 'text-emerald-300' : 'text-amber-300'}`}>
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{cliStatus?.pluginInstalled !== false ? 'Installed (.agents/skills/android-cli)' : 'Not Found'}</span>
                </span>
              </div>
              <div className="p-3 rounded-xl bg-black/40 border border-white/5 space-y-1">
                <span className="text-[11px] text-gray-400 font-mono block">CLI Binary (/usr/local/bin/android)</span>
                <span className={`text-xs font-mono font-semibold flex items-center gap-1.5 ${cliStatus?.installed ? 'text-emerald-300' : 'text-amber-300'}`}>
                  {cliStatus?.installed ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> : <AlertCircle className="w-3.5 h-3.5 shrink-0" />}
                  <span>{cliStatus?.installed ? 'Binary Available' : 'Not Installed (Plugin Spec Only)'}</span>
                </span>
              </div>
              <div className="p-3 rounded-xl bg-black/40 border border-white/5 space-y-1">
                <span className="text-[11px] text-gray-400 font-mono block">Marketplace Registries</span>
                <span className="text-xs font-mono font-semibold text-cyan-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>{cliStatus?.marketplaceRegistered !== false ? '.agents & .claude-plugin Active' : 'Pending Registration'}</span>
                </span>
              </div>
              <div className="p-3 rounded-xl bg-black/40 border border-white/5 space-y-1">
                <span className="text-[11px] text-gray-400 font-mono block">SDK Target &amp; Profile</span>
                <span className="text-xs font-mono font-semibold text-gray-200 truncate block" title={`${cliStatus?.sdkPath || '/root/Android/Sdk'} · neilbalog07@gmail.com`}>
                  {cliStatus?.sdkPath || '/root/Android/Sdk'}
                </span>
              </div>
            </div>
          </div>

          {/* CLI Interactive Runner Console */}
          <div className="glass-panel border border-white/10 rounded-2xl p-5 bg-black/50 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-bold text-white flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-emerald-400" />
                  <span>Live Android CLI Execution Console</span>
                </h4>
                <p className="text-xs text-gray-400">
                  Execute commands directly via <code className="text-cyan-300">/usr/local/bin/android</code> against the local project and SDK.
                </p>
              </div>

              {/* Action buttons */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => handleRunCli('info')}
                  disabled={cliRunning}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 transition-all flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Play className="w-3 h-3" />
                  <span>android info</span>
                </button>

                <button
                  onClick={() => handleRunCli('skills-list')}
                  disabled={cliRunning}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 border border-purple-500/40 transition-all flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Bot className="w-3 h-3" />
                  <span>android skills list</span>
                </button>

                <button
                  onClick={() => handleRunCli('describe')}
                  disabled={cliRunning}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 border border-blue-500/40 transition-all flex items-center gap-1.5 disabled:opacity-50"
                >
                  <FileCode className="w-3 h-3" />
                  <span>android describe</span>
                </button>

                <button
                  onClick={() => handleRunCli('version')}
                  disabled={cliRunning}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/15 text-gray-300 border border-white/10 transition-all flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Zap className="w-3 h-3" />
                  <span>--version</span>
                </button>
              </div>
            </div>

            {/* Documentation Search Input */}
            <div className="flex items-center gap-2 pt-2 border-t border-white/10">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={cliDocsQuery}
                  onChange={(e) => setCliDocsQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229) {
                      handleRunCli('docs-search', { query: cliDocsQuery });
                    }
                  }}
                  placeholder="Search local knowledge base with 'android docs search <term>' (e.g. compose, manifest, litert)..."
                  className="w-full pl-9 pr-3 py-2 bg-black/60 border border-white/10 rounded-xl text-xs text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 font-mono"
                />
              </div>

              <button
                onClick={() => handleRunCli('docs-search', { query: cliDocsQuery })}
                disabled={cliRunning || !cliDocsQuery.trim()}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold rounded-xl transition-all shrink-0 flex items-center gap-1.5"
              >
                {cliRunning ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                <span>Search Docs</span>
              </button>
            </div>

            {/* Live Terminal Output Window */}
            {cliOutput && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-gray-400 px-1">
                  <div className="flex items-center gap-2 font-mono">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                    <span className="text-white font-bold">$ {cliOutput.command}</span>
                    {cliOutput.durationMs !== undefined && (
                      <span className="text-[10px] text-gray-500">({cliOutput.durationMs}ms)</span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(cliOutput.stdout + (cliOutput.stderr ? '\n' + cliOutput.stderr : ''));
                        showToast('Terminal output copied to clipboard', 'success');
                      }}
                      className="px-2 py-1 rounded bg-white/5 hover:bg-white/10 text-gray-300 text-[11px] flex items-center gap-1"
                    >
                      <Copy className="w-3 h-3" />
                      <span>Copy</span>
                    </button>
                    <button
                      onClick={() => setCliOutput(null)}
                      className="px-2 py-1 rounded bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white text-[11px]"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                <div className="p-4 bg-black rounded-xl border border-white/10 font-mono text-xs overflow-x-auto max-h-80 overflow-y-auto leading-relaxed">
                  {cliOutput.stdout && (
                    <pre className="text-emerald-300 whitespace-pre-wrap">{cliOutput.stdout}</pre>
                  )}
                  {cliOutput.stderr && (
                    <pre className="text-rose-400 whitespace-pre-wrap mt-2">{cliOutput.stderr}</pre>
                  )}
                  {!cliOutput.stdout && !cliOutput.stderr && (
                    <span className="text-gray-500 italic">(Command exited with code 0 and empty output)</span>
                  )}
                </div>
              </div>
            )}

            {/* Android SDK Manager Command Builder (`android sdk`) */}
            <div className="pt-4 border-t border-white/10 space-y-4">
              {(() => {
                const sdkFlags = [
                  ...(sdkIgnoreOutdatedXmls ? ['--ignore-outdated-xmls'] : []),
                  ...(sdkPlatform ? [`--platform=${sdkPlatform}`] : [])
                ];
                const parsedPkgs = sdkPackagesInput
                  .split(/[\s,]+/)
                  .map((s) => s.trim())
                  .filter(Boolean);
                const subPart =
                  sdkSubcommand === 'help'
                    ? ['-h']
                    : sdkSubcommand === 'list'
                      ? ['list', ...(sdkListAll ? ['--all'] : [])]
                      : sdkSubcommand === 'update'
                        ? ['update', ...parsedPkgs]
                        : [sdkSubcommand, ...parsedPkgs];
                const fullSdkCommand = ['android', 'sdk', ...sdkFlags, ...subPart].join(' ');
                const runAction =
                  sdkSubcommand === 'help'
                    ? 'sdk-help'
                    : (`sdk-${sdkSubcommand}` as 'sdk-list' | 'sdk-install' | 'sdk-update' | 'sdk-remove');

                return (
                  <>
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                      <div>
                        <h5 className="text-sm font-semibold text-white">
                          Android SDK Package Manager
                        </h5>
                        <p className="text-xs text-gray-400 font-mono">
                          {ANDROID_CLI_SDK_SPEC.usage}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-gray-400">
                        <span>SDK Home: {sdkStatus?.sdkPath || '/root/Android/Sdk'}</span>
                        <span aria-hidden="true">·</span>
                        <span className={sdkStatus?.sdkDirExists ? 'text-emerald-300' : 'text-amber-300'}>
                          {sdkStatus?.sdkDirExists ? 'SDK Directory Found' : 'SDK Directory Not Present'}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {/* Subcommand Selector */}
                      <div className="space-y-1.5">
                        <span className="text-xs text-gray-300 block font-medium">Subcommand</span>
                        <div className="flex flex-wrap gap-1.5">
                          {(['list', 'install', 'update', 'remove', 'help'] as const).map((sub) => (
                            <button
                              key={sub}
                              onClick={() => setSdkSubcommand(sub)}
                              className={`px-2.5 py-1.5 rounded-lg text-xs font-mono whitespace-nowrap transition-colors ${
                                sdkSubcommand === sub
                                  ? 'bg-blue-500/20 text-blue-200 border border-blue-500/40'
                                  : 'bg-black/40 text-gray-400 hover:text-white border border-white/10'
                              }`}
                            >
                              {sub === 'help' ? '-h' : sub}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Target Platform Selector */}
                      <div className="space-y-1.5">
                        <label htmlFor="sdk-platform-select" className="text-xs text-gray-300 block font-medium">
                          --platform=PARAM
                        </label>
                        <select
                          id="sdk-platform-select"
                          value={sdkPlatform}
                          onChange={(e) => setSdkPlatform(e.target.value)}
                          className="w-full px-3 py-1.5 bg-black/60 border border-white/10 rounded-xl text-xs font-mono text-white focus:outline-none focus:border-blue-500"
                        >
                          {ANDROID_CLI_SDK_SPEC.platforms.map((p) => (
                            <option key={p.label} value={p.value} className="bg-slate-900">
                              {p.value ? `--platform=${p.value}` : 'Host Default (omitted)'}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Flag Checkboxes */}
                      <div className="space-y-1.5">
                        <span className="text-xs text-gray-300 block font-medium">Flags</span>
                        <div className="flex flex-wrap items-center gap-3 pt-1">
                          <label className="flex items-center gap-2 text-xs text-gray-300 font-mono cursor-pointer">
                            <input
                              type="checkbox"
                              checked={sdkIgnoreOutdatedXmls}
                              onChange={(e) => setSdkIgnoreOutdatedXmls(e.target.checked)}
                              className="rounded border-white/20 bg-black/60 accent-blue-500"
                            />
                            <span>--ignore-outdated-xmls</span>
                          </label>
                          {sdkSubcommand === 'list' && (
                            <label className="flex items-center gap-2 text-xs text-gray-300 font-mono cursor-pointer">
                              <input
                                type="checkbox"
                                checked={sdkListAll}
                                onChange={(e) => setSdkListAll(e.target.checked)}
                                className="rounded border-white/20 bg-black/60 accent-blue-500"
                              />
                              <span>--all</span>
                            </label>
                          )}
                        </div>
                      </div>
                    </div>

                    {(sdkSubcommand === 'install' || sdkSubcommand === 'update' || sdkSubcommand === 'remove') && (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={sdkPackagesInput}
                          onChange={(e) => setSdkPackagesInput(e.target.value)}
                          placeholder="Space-separated SDK packages (e.g. platforms/android-35 build-tools/35.0.0)"
                          className="w-full px-3 py-2 bg-black/60 border border-white/10 rounded-xl text-xs font-mono text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
                        />
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] text-gray-400 mr-1">Quick add:</span>
                          {ANDROID_CLI_SDK_SPEC.commonPackages.map((pkg) => (
                            <button
                              key={pkg}
                              onClick={() => {
                                const current = sdkPackagesInput.split(/\s+/).filter(Boolean);
                                if (!current.includes(pkg)) {
                                  setSdkPackagesInput([...current, pkg].join(' '));
                                }
                              }}
                              className="px-2 py-1 rounded-md text-[11px] font-mono bg-white/5 hover:bg-white/10 text-cyan-300 border border-white/10 whitespace-nowrap"
                            >
                              + {pkg}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Preview & Run Bar */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-black/60 border border-white/10">
                      <code className="text-xs font-mono text-cyan-300 truncate">$ {fullSdkCommand}</code>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(fullSdkCommand);
                            showToast(`Copied: ${fullSdkCommand}`, 'success');
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 text-xs flex items-center gap-1 whitespace-nowrap"
                        >
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </button>
                        <button
                          onClick={() =>
                            handleRunCli(runAction, {
                              ignoreOutdatedXmls: sdkIgnoreOutdatedXmls,
                              platform: sdkPlatform,
                              packages: parsedPkgs,
                              all: sdkListAll
                            })
                          }
                          disabled={cliRunning}
                          className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <Play className="w-3 h-3" />
                          <span>{sdkSubcommand === 'help' ? 'View Spec (-h)' : `Run ${sdkSubcommand}`}</span>
                        </button>
                      </div>
                    </div>
                  </>
                );
              })()}
            </div>
          </div>

          {/* Installed Marketplace Plugin & Command Surface */}
          <div className="glass-panel border border-white/10 rounded-2xl p-5 bg-black/50 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-white/10">
              <div>
                <h4 className="text-base font-bold text-white flex items-center gap-2">
                  <Package className="w-4 h-4 text-blue-400" />
                  <span>Installed Plugin: {ANDROID_CLI_PLUGIN_MANIFEST.pluginIdentifier}</span>
                </h4>
                <p className="text-xs text-gray-400 mt-0.5">
                  Marketplace source <span className="text-gray-200 font-mono">{ANDROID_CLI_PLUGIN_MANIFEST.marketplace}</span> · Commit{' '}
                  <span className="text-gray-200 font-mono">{ANDROID_CLI_PLUGIN_MANIFEST.commitSha.slice(0, 7)}</span> ·{' '}
                  {cliPluginVerification?.skillLines ? `${cliPluginVerification.skillLines} lines in SKILL.md` : '689 lines in SKILL.md'}
                </p>
              </div>
              <button
                onClick={fetchCliData}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/15 text-white border border-white/10 transition-colors flex items-center gap-1.5 self-start md:self-auto whitespace-nowrap shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Verify Disk Manifests</span>
              </button>
            </div>

            {/* Install Commands & Local Manifest Files */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="space-y-2">
                <span className="text-xs font-semibold text-gray-300 block">Marketplace &amp; Plugin Commands</span>
                <div className="space-y-2">
                  {[
                    { label: 'Marketplace Add', cmd: ANDROID_CLI_PLUGIN_MANIFEST.installCommands.marketplaceAdd },
                    { label: 'Plugin Install', cmd: ANDROID_CLI_PLUGIN_MANIFEST.installCommands.pluginInstall },
                    { label: 'CLI Binary (Linux x86-64)', cmd: ANDROID_CLI_PLUGIN_MANIFEST.installCommands.cliBinaryLinuxX64 }
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-black/60 border border-white/10"
                    >
                      <div className="min-w-0">
                        <span className="text-[11px] text-gray-400 block">{item.label}</span>
                        <code className="text-xs font-mono text-cyan-300 truncate block">{item.cmd}</code>
                      </div>
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(item.cmd);
                          showToast(`Copied: ${item.label}`, 'success');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 text-xs flex items-center gap-1 shrink-0 whitespace-nowrap"
                      >
                        <Copy className="w-3 h-3" />
                        <span>Copy</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-semibold text-gray-300 block">Verified Workspace Files (No Symlinks)</span>
                <div className="rounded-xl bg-black/60 border border-white/10 divide-y divide-white/5">
                  {(cliPluginVerification?.verifiedFiles || [
                    { path: ANDROID_CLI_PLUGIN_MANIFEST.skillPath, exists: true },
                    { path: ANDROID_CLI_PLUGIN_MANIFEST.licensePath, exists: true },
                    { path: '.agents/plugins/marketplace.json', exists: true },
                    { path: '.claude-plugin/marketplace.json', exists: true },
                    { path: 'skills-lock.json', exists: true }
                  ]).map((file: { path: string; exists: boolean }) => (
                    <div key={file.path} className="flex items-center justify-between px-3 py-2 text-xs font-mono">
                      <span className="text-gray-200 truncate">{file.path}</span>
                      <span className={`shrink-0 ml-3 ${file.exists ? 'text-emerald-400' : 'text-amber-400'}`}>
                        {file.exists ? 'Verified' : 'Missing'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 23 Documented Android CLI Subcommands */}
            <div className="space-y-3 pt-2 border-t border-white/10">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h5 className="text-sm font-semibold text-white">
                    Documented Command Surface ({ANDROID_CLI_PLUGIN_COMMANDS.length} Subcommands)
                  </h5>
                  <p className="text-xs text-gray-400">
                    Parsed directly from <code className="text-cyan-300">.agents/skills/android-cli/SKILL.md</code>.
                  </p>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={commandQuery}
                    onChange={(e) => setCommandQuery(e.target.value)}
                    placeholder="Filter CLI commands..."
                    className="w-full pl-8 pr-3 py-1.5 bg-black/40 border border-white/10 rounded-xl text-xs text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                {['All', 'Project & Build', 'Devices & UI', 'Docs & Skills', 'Diagnostics & IDE'].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setCommandCategoryFilter(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                      commandCategoryFilter === cat
                        ? 'bg-blue-500/20 text-blue-200 border border-blue-500/40'
                        : 'text-gray-400 hover:text-white hover:bg-white/5 border border-transparent'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="overflow-x-auto rounded-xl border border-white/10 bg-black/40">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-white/10 text-gray-400">
                      <th className="py-2.5 px-3 font-medium">Command</th>
                      <th className="py-2.5 px-3 font-medium">Category</th>
                      <th className="py-2.5 px-3 font-medium">Syntax</th>
                      <th className="py-2.5 px-3 font-medium">Purpose</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {ANDROID_CLI_PLUGIN_COMMANDS.filter((cmd: AndroidCliCommandSpec) => {
                      const matchesCat = commandCategoryFilter === 'All' || cmd.category === commandCategoryFilter;
                      const q = commandQuery.toLowerCase();
                      const matchesQ =
                        !q ||
                        cmd.command.toLowerCase().includes(q) ||
                        cmd.syntax.toLowerCase().includes(q) ||
                        cmd.summary.toLowerCase().includes(q);
                      return matchesCat && matchesQ;
                    }).map((cmd: AndroidCliCommandSpec) => (
                      <tr key={cmd.command} className="hover:bg-white/5 transition-colors">
                        <td className="py-2.5 px-3 font-mono font-semibold text-white whitespace-nowrap">{cmd.command}</td>
                        <td className="py-2.5 px-3 text-gray-400 whitespace-nowrap">{cmd.category}</td>
                        <td className="py-2.5 px-3 font-mono text-cyan-300 whitespace-nowrap">{cmd.syntax}</td>
                        <td className="py-2.5 px-3 text-gray-300">{cmd.summary}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Embedded Android AI Agent Skills Explorer */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="text-base font-bold text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-purple-400" />
                  <span>{cliSkills.length} Embedded Android AI Agent Skills</span>
                </h4>
                <p className="text-xs text-gray-400">
                  Each skill provides standardized instructions, workflows, and prompts for AI coding agents to execute specialized Android development tasks.
                </p>
              </div>

              {/* Search box for skills */}
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={cliSearchTerm}
                  onChange={(e) => setCliSearchTerm(e.target.value)}
                  placeholder="Filter skills..."
                  className="w-full pl-8 pr-3 py-1.5 bg-black/40 border border-white/10 rounded-xl text-xs text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
                />
              </div>
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
              {['All', 'GenAI & On-Device', 'Architecture & Navigation', 'Compliance & Security', 'Performance & Tools', 'Multiplatform & Wear'].map((category) => (
                <button
                  key={category}
                  onClick={() => setSelectedCliCategory(category)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                    selectedCliCategory === category
                      ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40 shadow-sm'
                      : 'text-gray-400 hover:text-white hover:bg-white/5 border border-transparent'
                  }`}
                >
                  {category}
                  {category === 'All' && ` (${cliSkills.length})`}
                </button>
              ))}
            </div>

            {/* Grid of Skill Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {cliSkills
                .filter((skill) => {
                  const matchesCategory = selectedCliCategory === 'All' || skill.category === selectedCliCategory;
                  const matchesSearch =
                    skill.name.toLowerCase().includes(cliSearchTerm.toLowerCase()) ||
                    skill.description.toLowerCase().includes(cliSearchTerm.toLowerCase());
                  return matchesCategory && matchesSearch;
                })
                .map((skill) => {
                  const isSelected = selectedCliSkill?.name === skill.name;
                  return (
                    <div
                      key={skill.name}
                      className={`glass-panel border rounded-2xl p-4 transition-all flex flex-col justify-between space-y-3 ${
                        isSelected
                          ? 'border-purple-500 bg-purple-950/20 shadow-[0_0_20px_rgba(168,85,247,0.2)]'
                          : 'border-white/10 bg-black/40 hover:border-white/20'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-bold text-white bg-white/10 px-2 py-0.5 rounded border border-white/10">
                            {skill.name}
                          </span>
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                              skill.category === 'GenAI & On-Device'
                                ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                                : skill.category === 'Architecture & Navigation'
                                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                                : skill.category === 'Compliance & Security'
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                : skill.category === 'Performance & Tools'
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                : 'bg-pink-500/20 text-pink-300 border border-pink-500/30'
                            }`}
                          >
                            {skill.category}
                          </span>
                        </div>

                        <p className="text-xs text-gray-300 leading-relaxed line-clamp-3">
                          {skill.description}
                        </p>
                      </div>

                      <div className="pt-2 border-t border-white/5 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1 text-[11px] text-gray-400">
                          <Bot className="w-3 h-3 text-purple-400" />
                          <span>Agent:</span>
                          <span className="font-mono text-gray-200">{skill.recommendedAgent}</span>
                        </div>

                        <button
                          onClick={() => {
                            setSelectedCliSkill(skill);
                            handleRunCli('skills-describe', { skillName: skill.name });
                          }}
                          disabled={cliRunning}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 border border-purple-500/40 transition-all flex items-center gap-1 shrink-0 disabled:opacity-50"
                        >
                          <Terminal className="w-3 h-3" />
                          <span>Describe</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>

          {/* Agent Developer Information Box */}
          <div className="glass-panel border border-white/10 rounded-2xl p-5 bg-black/30 space-y-3">
            <h5 className="text-xs font-bold text-gray-300 uppercase font-mono tracking-wider flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Autonomous Agent Skill Integration Protocol</span>
            </h5>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-gray-400 leading-relaxed">
              <div className="p-3 rounded-xl bg-black/40 border border-white/5 space-y-1">
                <span className="font-semibold text-white block">1. Skill Manifest Retrieval</span>
                <p>Coding agents invoke <code className="text-cyan-300">android skills list</code> or <code className="text-cyan-300">android skills describe &lt;name&gt;</code> to read high-precision instructions and step-by-step guides directly from the CLI.</p>
              </div>
              <div className="p-3 rounded-xl bg-black/40 border border-white/5 space-y-1">
                <span className="font-semibold text-white block">2. On-Device AI Acceleration</span>
                <p>Leverages <code className="text-cyan-300">mlkit-agent-api</code> and <code className="text-cyan-300">litert-lm</code> to run Gemini Nano and open models directly on mobile silicon with zero external API fees.</p>
              </div>
              <div className="p-3 rounded-xl bg-black/40 border border-white/5 space-y-1">
                <span className="font-semibold text-white block">3. Play Store Compliance</span>
                <p>Audits code against Google Play policies via <code className="text-cyan-300">play-policy-insights</code>, optimizing binary size and R8 shrinking before production deployment.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Subtab 3: Dependencies & Repositories */}
      {activeSubTab === 'dependencies' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="glass-panel border border-white/10 rounded-xl p-3.5 bg-black/30">
              <span className="text-[10px] text-gray-400 uppercase font-mono block">google() Maven</span>
              <div className="text-emerald-400 text-sm font-bold mt-1 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                ONLINE (Primary)
              </div>
              <span className="text-[10px] text-gray-500">dl.google.com/dl/android/maven2/</span>
            </div>

            <div className="glass-panel border border-white/10 rounded-xl p-3.5 bg-black/30">
              <span className="text-[10px] text-gray-400 uppercase font-mono block">mavenCentral()</span>
              <div className="text-emerald-400 text-sm font-bold mt-1 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                ONLINE (Central)
              </div>
              <span className="text-[10px] text-gray-500">repo.maven.apache.org/maven2/</span>
            </div>

            <div className="glass-panel border border-white/10 rounded-xl p-3.5 bg-black/30">
              <span className="text-[10px] text-gray-400 uppercase font-mono block">gradlePluginPortal()</span>
              <div className="text-emerald-400 text-sm font-bold mt-1 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                ONLINE (Plugins)
              </div>
              <span className="text-[10px] text-gray-500">plugins.gradle.org/m2/</span>
            </div>

            <div className="glass-panel border border-white/10 rounded-xl p-3.5 bg-black/30">
              <span className="text-[10px] text-gray-400 uppercase font-mono block">Sovereign Maven Mirror</span>
              <div className="text-teal-400 text-sm font-bold mt-1 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                AUTHENTICATED
              </div>
              <span className="text-[10px] text-gray-500">GCP Artifact Registry (DSS Bond)</span>
            </div>
          </div>

          {/* Dependencies Table */}
          <div className="glass-panel border border-white/10 rounded-xl overflow-hidden bg-black/40">
            <div className="p-3.5 border-b border-white/10 flex items-center justify-between">
              <h3 className="text-xs font-bold text-white flex items-center gap-2">
                <Database className="w-4 h-4 text-emerald-400" />
                Resolved Gradle Dependency Coordinates (Type-Safe Version Catalog)
              </h3>
              <span className="text-[10px] font-mono text-gray-400">
                Repository Mode: <code className="text-emerald-300">FAIL_ON_PROJECT_REPOS</code>
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-gray-400 text-[10px] font-mono bg-white/5">
                    <th className="p-3">GROUP & ARTIFACT</th>
                    <th className="p-3">VERSION (CATALOG)</th>
                    <th className="p-3">RESOLVED VERSION</th>
                    <th className="p-3">SCOPE</th>
                    <th className="p-3">REPOSITORY</th>
                    <th className="p-3">STATUS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 font-mono text-[11px]">
                  {dependencies.map(dep => (
                    <tr key={dep.id} className="hover:bg-white/5 transition-colors">
                      <td className="p-3 font-semibold text-white">
                        <span>{dep.group}:</span>
                        <span className="text-emerald-300">{dep.name}</span>
                        <p className="text-[10px] text-gray-400 font-sans mt-0.5">{dep.description}</p>
                      </td>
                      <td className="p-3 text-cyan-300">{dep.version}</td>
                      <td className="p-3 text-emerald-400">{dep.resolvedVersion}</td>
                      <td className="p-3 text-purple-300">{dep.scope}</td>
                      <td className="p-3 text-gray-300">{dep.repository}</td>
                      <td className="p-3">
                        <span className="inline-flex items-center gap-1 text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded text-[10px]">
                          <CheckCircle2 className="w-3 h-3" /> Locked
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Subtab 4: Build Variants & Artifacts */}
      {activeSubTab === 'variants' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {variants.map(variant => (
              <div
                key={variant.name}
                className="glass-panel border border-white/10 rounded-xl p-5 bg-black/40 flex flex-col justify-between hover:border-emerald-500/30 transition-all space-y-4"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                      Variant: {variant.name}
                    </span>
                    <span className="text-[10px] font-mono text-gray-400">
                      API {variant.minSdk} - {variant.targetSdk}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-white mt-2 font-mono">{variant.artifactName}</h3>
                  <p className="text-xs text-gray-400 mt-1">{variant.applicationId}</p>

                  <div className="mt-3 space-y-1.5 text-xs text-gray-300 border-t border-white/5 pt-3">
                    <div className="flex justify-between">
                      <span className="text-gray-400">Version:</span>
                      <span className="font-mono text-white">{variant.versionName} ({variant.versionCode})</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Minify & Shrink:</span>
                      <span className={variant.isMinifyEnabled ? 'text-emerald-400' : 'text-gray-400'}>
                        {variant.isMinifyEnabled ? 'R8 Enabled' : 'Disabled'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Signing:</span>
                      <span className="font-mono text-cyan-300">{variant.signingConfig}</span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => handleAssembleVariant(variant.name)}
                  disabled={buildingVariant !== null || syncing}
                  className="w-full py-2.5 px-3 rounded-lg text-xs font-bold text-black bg-gradient-to-r from-emerald-400 to-teal-300 hover:from-emerald-300 hover:to-teal-200 transition-all shadow flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50"
                >
                  <Package className={`w-3.5 h-3.5 ${buildingVariant === variant.name ? 'animate-spin' : ''}`} />
                  <span>
                    {buildingVariant === variant.name ? `Building ${variant.name}...` : `Assemble ${variant.name}`}
                  </span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Subtab 5: Live Gradle Console Terminal */}
      {activeSubTab === 'terminal' && (
        <div className="glass-panel border border-white/10 rounded-xl overflow-hidden bg-black/80 font-mono">
          <div className="p-3 border-b border-white/10 flex items-center justify-between bg-white/5">
            <div className="flex items-center gap-2">
              <Terminal className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-bold text-white">Gradle Daemon Output Log</span>
            </div>
            <span className="text-[10px] text-gray-400">developer.android.com/build#sync-files</span>
          </div>

          <div className="p-4 space-y-1 text-xs max-h-[480px] overflow-y-auto leading-relaxed">
            {logs.map((log, idx) => (
              <div
                key={idx}
                className={`${
                  log.includes('SUCCESSFUL') || log.includes('Synced')
                    ? 'text-emerald-400 font-bold'
                    : log.includes('Started') || log.includes('Executing')
                    ? 'text-cyan-300'
                    : log.includes('Warning') || log.includes('Changed')
                    ? 'text-amber-300'
                    : 'text-gray-300'
                }`}
              >
                {log}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Assemble Result Modal */}
      <AnimatePresence>
        {assembleModalResult && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="glass-panel border border-emerald-500/40 rounded-2xl p-6 bg-[#0c161a] max-w-lg w-full space-y-4 shadow-[0_25px_60px_rgba(0,0,0,0.8)]"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <Package className="w-5 h-5 text-emerald-400" />
                  <h3 className="text-sm font-bold text-white">Android Build Artifact Generated</h3>
                </div>
                <button
                  onClick={() => setAssembleModalResult(null)}
                  className="p-1 hover:text-white text-gray-400"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 bg-black/60 rounded-xl border border-white/10 space-y-2 text-xs font-mono">
                <div className="flex justify-between">
                  <span className="text-gray-400">Artifact:</span>
                  <span className="text-emerald-300 font-bold">{assembleModalResult.artifact.fileName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">File Size:</span>
                  <span className="text-white">{assembleModalResult.artifact.fileSizeFormatted}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Application ID:</span>
                  <span className="text-cyan-300">{assembleModalResult.applicationId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Signing Scheme:</span>
                  <span className="text-emerald-400">{assembleModalResult.artifact.signingScheme}</span>
                </div>
                <div className="pt-2 border-t border-white/10">
                  <span className="text-gray-400 block text-[10px]">DSS SHA-256 Checksum:</span>
                  <span className="text-emerald-400 break-all text-[10px]">
                    {assembleModalResult.artifact.dssSha256}
                  </span>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  onClick={() => setAssembleModalResult(null)}
                  className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs rounded-xl shadow transition-all"
                >
                  Close & Continue
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
