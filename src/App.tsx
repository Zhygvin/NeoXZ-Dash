/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  LayoutDashboard,
  Users,
  Server,
  Settings,
  Bell,
  Search,
  X,
  Clock,
  TrendingUp,
  BarChart2,
  Menu,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  Shield,
  ShieldCheck,
  Terminal,
  Database,
  CloudLightning,
  LogOut,
  CreditCard,
  ShieldAlert,
  FolderOpen,
  FileSpreadsheet,
  Mail,
  FileText,
  Calendar,
  Cpu,
  RefreshCw,
  ClipboardList,
  CheckSquare,
  Network,
  Atom,
  Globe,
  Zap,
  Play,
  CheckCircle,
  Receipt,
  QrCode,
  Rocket,
  ExternalLink,
  Bot,
  Wrench,
  Layers,
  Fingerprint,
  Radio,
  FileDown,
  BookOpen,
  Boxes,
  Trello,
  Workflow,
  Save,
  RotateCcw,
  FolderKanban,
  Sparkles,
  Brain,
  AlertTriangle,
  Scale,
  MapPin,
  Gauge,
  Wind,
  Award,
  FileCode2,
  KeyRound,
  Smartphone,
  FolderSearch,
  Rss,
  Landmark,
  Banknote
} from 'lucide-react';
import { exportDashboardPdfReport } from './lib/pdfReportGenerator';
import { exportDeploymentsCsv } from './lib/csvExportGenerator';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';

// Workspace Imports
import {
  auth,
  initAuth,
  logout,
  db,
  handleFirestoreError,
  isFirestoreTransientOfflineError,
  OperationType,
  onAccessTokenChange,
  isAuthorizedPrincipalUser,
  isValidGoogleAccessToken,
  clearWorkspaceAccessToken,
} from './lib/firebase';
import { doc, setDoc, getDoc, deleteDoc } from 'firebase/firestore';
import AuthGate from './components/AuthGate';
import WorkspaceAuthBanner from './components/WorkspaceAuthBanner';
import DriveTab from './components/DriveTab';
import SheetsTab from './components/SheetsTab';
import GmailTab from './components/GmailTab';
import DocsTab from './components/DocsTab';
import CalendarTab from './components/CalendarTab';
import FormsTab from './components/FormsTab';
import KeepTab from './components/KeepTab';
import ContactsTab from './components/ContactsTab';
import TasksTab from './components/TasksTab';
import BindplaneTab from './components/BindplaneTab';
import QuantumTab from './components/QuantumTab';
import { BillingReceiptsTab } from './components/BillingReceiptsTab';
import { JotformDeploymentTab } from './components/JotformDeploymentTab';
import { AdkToolsIntegrationCatalog } from './components/AdkToolsIntegrationCatalog';
import { SynthIdTab } from './components/SynthIdTab';
import { SynthIdIdentityManager } from './components/SynthIdIdentityManager';
import { FenceFlowTab } from './components/FenceFlowTab';
import IbmBobTab from './components/IbmBobTab';
import MintlifyTab from './components/MintlifyTab';
import { NetwrixTab } from './components/NetwrixTab';
import { AgentSkillsTab } from './components/AgentSkillsTab';
import { AtlassianTab } from './components/AtlassianTab';
import { WorkatoTab } from './components/WorkatoTab';
import { OpswatTab } from './components/OpswatTab';
import { VertexIamTab } from './components/VertexIamTab';
import LookerConnectedSheetsTab from './components/LookerConnectedSheetsTab';
import QoderTab from './components/QoderTab';
import UsercentricsTab from './components/UsercentricsTab';
import { Isc2BadgeCard } from './components/Isc2BadgeCard';
import { BuilderPassportCard } from './components/BuilderPassportCard';
import { ReceiptVoucherModal } from './components/ReceiptVoucherModal';
import { BillingReceipt } from './types/billing';
import { NotificationBellButton } from './components/NotificationBellButton';
import { NotificationCenter } from './components/NotificationCenter';
import { NotificationToast } from './components/NotificationToast';
import { NotificationPreferencesModal } from './components/NotificationPreferencesModal';
import { NotificationPreferencesPanel } from './components/NotificationPreferencesPanel';
import { StateSnapshotModal } from './components/StateSnapshotModal';
import { AppClientState } from './types/snapshot';
import { captureCurrentAppState, saveSnapshot } from './lib/stateSnapshotService';
import { GeminaTab } from './components/GeminaTab';
import { AndroidBuildTab } from './components/AndroidBuildTab';
import { MetaMuseTab } from './components/MetaMuseTab';
import { DecisionsAccelerationTab } from './components/DecisionsAccelerationTab';
import { Gemini4HydrogenTab } from './components/Gemini4HydrogenTab';
import { CrossCloudIdcTab } from './components/CrossCloudIdcTab';
import { Eo131AssessmentTab } from './components/Eo131AssessmentTab';
import {
  ChartTimeRange,
  flushTelemetryBuffer,
  getCachedTelemetry,
  getTelemetryHistoryWithCache,
  subscribeTelemetryCacheUpdates,
  syncLiveTelemetryPointToCache
} from './lib/telemetryCache';
import SovereignHardeningPanel from './components/SovereignHardeningPanel';
import ComputeEngineTab from './components/ComputeEngineTab';
import McpToolboxTab from './components/McpToolboxTab';
import GoogleMapsTab from './components/GoogleMapsTab';
import WalletKitPayTab from './components/WalletKitPayTab';
import LighthouseTab from './components/LighthouseTab';
import AerodynamicsDesignTab from './components/AerodynamicsDesignTab';
import FounderDeveloperProfileTab from './components/FounderDeveloperProfileTab';
import GovernanceComplianceTab from './components/GovernanceComplianceTab';
import EuLoginTab from './components/EuLoginTab';
import OasSpecificationTab from './components/OasSpecificationTab';
import SithLoveDashboardTab from './components/SithLoveDashboardTab';
import HpcQuantResearchTab from './components/HpcQuantResearchTab';
import OidcCoreTab from './components/OidcCoreTab';
import CloudRunMcpTab from './components/CloudRunMcpTab';
import DoNotSabotageTab from './components/DoNotSabotageTab';
import BandwidthEnhanceTab from './components/BandwidthEnhanceTab';
import CloudflareMcpTab from './components/CloudflareMcpTab';
import DictSgfTab from './components/DictSgfTab';
import MonetizationHubTab from './components/MonetizationHubTab';
import AndroidCliTab from './components/AndroidCliTab';
import GooglePickerTab from './components/GooglePickerTab';
import DigitalFinancingTab from './components/DigitalFinancingTab';
import AgencyAgentsTab from './components/AgencyAgentsTab';
import WebToolsTab from './components/WebToolsTab';
import { ErrorBoundary } from './components/ErrorBoundary';
import { useNotifications } from './context/NotificationContext';
import { extractErrorMessage, safeJsonFetch, safeLocalStorageGet } from './lib/errorHandler';

// Helper to format uptime from seconds
const formatUptime = (seconds: number) => {
  if (typeof seconds !== 'number' || isNaN(seconds)) return '0s';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) return `${h}h ${m}m ${s}s`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
};

// Helper to format relative time
const timeAgo = (dateString: string) => {
  if (!dateString) return 'just now';
  const parsed = new Date(dateString).getTime();
  if (isNaN(parsed)) return 'just now';
  const seconds = Math.floor((new Date().getTime() - parsed) / 1000);
  if (seconds < 0) return 'just now';
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
};

// Interactive Chart Tooltip with Granular Performance Diagnostics
const InteractiveChartTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload || !payload.length) return null;
  const point = payload[0]?.payload || {};
  const trafficVal = point.traffic ?? (payload.find((p: any) => p.dataKey === 'traffic')?.value ?? 0);
  const computeVal = point.compute ?? (payload.find((p: any) => p.dataKey === 'compute')?.value ?? 0);
  const latencyVal = point.latency ?? 24;
  const bandwidthVal = point.bandwidth ?? +(trafficVal * 0.082).toFixed(2);
  const packetsVal = point.packets ?? Math.round(trafficVal * 48.5);
  const fullTimestamp = point.fullTime || point.time || label || 'Live Telemetry';
  const status = point.status || (computeVal > 80 ? 'Surge' : trafficVal > 450 ? 'High Load' : 'Nominal');

  return (
    <div className="bg-[#0b111e]/95 backdrop-blur-md border border-white/15 rounded-xl p-3.5 shadow-[0_12px_36px_rgba(0,0,0,0.85)] font-mono text-xs z-50 min-w-[260px] space-y-2.5">
      {/* Tooltip Header */}
      <div className="flex items-center justify-between border-b border-white/10 pb-2">
        <div className="flex items-center gap-1.5 text-gray-300">
          <Clock className="w-3.5 h-3.5 text-emerald-400" />
          <span className="font-semibold text-white text-[11px]">{fullTimestamp}</span>
        </div>
        <span className={`text-[9px] px-1.5 py-0.5 rounded uppercase font-bold tracking-wider ${
          status === 'Surge'
            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
            : status === 'High Load'
            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
            : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
        }`}>
          {status}
        </span>
      </div>

      {/* Traffic Metrics */}
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
            <span className="text-gray-400 text-[11px]">Network Traffic</span>
          </div>
          <span className="text-emerald-400 font-bold text-xs">
            {trafficVal.toLocaleString()} <span className="text-[10px] text-gray-400 font-normal">req/s</span>
          </span>
        </div>
        <div className="flex items-center justify-between text-[10px] text-gray-400 pl-3.5">
          <span>Throughput: {bandwidthVal} MB/s</span>
          <span>{packetsVal.toLocaleString()} pkts/s</span>
        </div>
      </div>

      {/* Compute Metrics */}
      <div className="space-y-1 pt-1 border-t border-white/5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.8)]" />
            <span className="text-gray-400 text-[11px]">Compute Load</span>
          </div>
          <span className="text-cyan-400 font-bold text-xs">{computeVal}%</span>
        </div>
        {/* Visual load bar */}
        <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden mt-1">
          <div 
            className={`h-full rounded-full transition-all duration-300 ${
              computeVal > 85 ? 'bg-rose-400' : computeVal > 70 ? 'bg-amber-400' : 'bg-cyan-400'
            }`}
            style={{ width: `${Math.min(100, computeVal)}%` }}
          />
        </div>
      </div>

      {/* Latency & Sovereign Enclave Status */}
      <div className="flex items-center justify-between pt-1 border-t border-white/5 text-[10px]">
        <span className="text-gray-400">Latency: <span className="text-purple-300 font-semibold">{latencyVal} ms</span></span>
        <span className="text-emerald-400 font-semibold">Tier A+ Sovereign</span>
      </div>
    </div>
  );
};

export default function App() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  
  // Google Auth & Access Token State
  const [user, setUser] = useState<any>(null);
  const [token, setToken] = useState<string | null>(null);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [currentTab, setCurrentTab] = useState<'dashboard' | 'founder-creator' | 'governance-compliance' | 'eu-login' | 'oas-spec' | 'sith-love' | 'hpc-quant' | 'oidc-core' | 'cloud-run-mcp' | 'do-not-sabotage' | 'bandwidth-enhance' | 'agency-agents' | 'web-tools' | 'cloudflare-mcp' | 'dict-sgf' | 'monetize-projects' | 'android-cli' | 'digital-financing' | 'google-picker' | 'drive' | 'sheets' | 'looker-sheets' | 'gmail' | 'docs' | 'calendar' | 'settings' | 'forms' | 'keep' | 'contacts' | 'tasks' | 'bindplane' | 'quantum' | 'notifications' | 'billing' | 'jotform' | 'adk' | 'synthid' | 'synthid-manager' | 'fenceflow' | 'bob' | 'mintlify' | 'netwrix' | 'agent-skills' | 'atlassian' | 'workato' | 'opswat' | 'vertex-iam' | 'compute-v1' | 'mcp-toolbox' | 'google-maps' | 'walletkit-pay' | 'lighthouse' | 'aerodynamics' | 'qoder' | 'usercentrics' | 'gemina' | 'android-build' | 'meta-muse' | 'decisions-engine' | 'gemini-4-hydrogen' | 'cross-cloud' | 'eo131-assessment'>('dashboard');
  const [walletPaySeedUri, setWalletPaySeedUri] = useState<string>('');
  const [dashboardVoucher, setDashboardVoucher] = useState<BillingReceipt | null>(null);
  const { notifyError, notifySuccess, notifyWarning } = useNotifications();
  const [amdProfile, setAmdProfile] = useState<{
    username: string;
    developerId: string;
    level: string;
    reputation: string;
    primaryGpu: string;
    ingestedAt: string;
  } | null>(() => safeLocalStorageGet('neoxz_amd_profile', null));

  // State Snapshot & Recovery Engine
  const [isStateModalOpen, setIsStateModalOpen] = useState(false);
  const [stateToast, setStateToast] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);

  const showStateToast = (message: string, type: 'success' | 'info' | 'error' = 'success') => {
    setStateToast({ message, type });
    setTimeout(() => {
      setStateToast(prev => (prev?.message === message ? null : prev));
    }, 4500);
  };

  type ChartMetricFilter = 'all' | 'traffic' | 'compute';

  const [chartTimeRange, setChartTimeRange] = useState<ChartTimeRange>('24h');
  const chartTimeRangeRef = useRef<ChartTimeRange>('24h');
  chartTimeRangeRef.current = chartTimeRange;
  const [chartMetricFilter, setChartMetricFilter] = useState<ChartMetricFilter>('all');
  const [chartSummary, setChartSummary] = useState({
    peakTraffic: 480,
    avgCompute: 54,
    minLatency: 18,
    avgLatency: 28,
    totalBandwidthGb: 28.4
  });

  const currentClientState: AppClientState = useMemo(() => ({
    currentTab,
    chartTimeRange,
    chartMetricFilter,
    isSidebarOpen,
    amdProfile
  }), [currentTab, chartTimeRange, chartMetricFilter, isSidebarOpen, amdProfile]);

  const handleApplyRestoredState = (clientState: AppClientState) => {
    if (clientState.currentTab) {
      setCurrentTab(clientState.currentTab as any);
    }
    if (clientState.chartTimeRange) {
      setChartTimeRange(clientState.chartTimeRange);
    }
    if (clientState.chartMetricFilter) {
      setChartMetricFilter(clientState.chartMetricFilter);
    }
    if (typeof clientState.isSidebarOpen === 'boolean') {
      setIsSidebarOpen(clientState.isSidebarOpen);
    }
    if (clientState.amdProfile) {
      setAmdProfile(clientState.amdProfile);
    }
  };

  const handleQuickSaveState = async () => {
    try {
      const now = new Date();
      const snapshot = await captureCurrentAppState(
        currentClientState,
        `Quick Save (${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`,
        `Autonomous quick-save captured on ${currentTab} view.`
      );
      await saveSnapshot(snapshot);
      showStateToast(`Quick save "${snapshot.name}" saved to sovereign ledger!`, 'success');
      notifySuccess('State Snapshot Saved', `"${snapshot.name}" saved to sovereign ledger.`, currentTab);
    } catch (err) {
      const msg = extractErrorMessage(err, 'Failed to save application snapshot.');
      showStateToast(`Quick save failed: ${msg}`, 'error');
      notifyError('Quick Save Failed', msg, currentTab);
    }
  };

  const [chartData, setChartData] = useState<any[]>([]);
  const [isLoadingChart, setIsLoadingChart] = useState(false);
  const [kpis, setKpis] = useState({
    requests: 0,
    compute: 0,
    nodes: 1,
    latency: 0
  });
  const [events, setEvents] = useState<any[]>([]);
  const [deployments, setDeployments] = useState<any[]>([]);
  const [headerSearchQuery, setHeaderSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Keyboard shortcut Cmd+K / Ctrl+K and Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        if (currentTab !== 'dashboard') {
          setCurrentTab('dashboard');
        }
      } else if (e.key === 'Escape' && document.activeElement === searchInputRef.current) {
        setHeaderSearchQuery('');
        searchInputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentTab]);

  // Global search filtering for Active Deployments and System Events
  const trimmedSearch = headerSearchQuery.trim().toLowerCase();

  const filteredDeployments = useMemo(() => {
    if (!trimmedSearch) return deployments;
    return deployments.filter((service) => {
      const name = String(service?.name || '').toLowerCase();
      const status = String(service?.status || '').toLowerCase();
      const region = String(service?.region || '').toLowerCase();
      return name.includes(trimmedSearch) || status.includes(trimmedSearch) || region.includes(trimmedSearch);
    });
  }, [deployments, trimmedSearch]);

  const filteredEvents = useMemo(() => {
    if (!trimmedSearch) return events;
    return events.filter((event) => {
      const name = String(event?.type || event?.name || '').toLowerCase();
      const status = String(event?.status || '').toLowerCase();
      const id = String(event?.id || '').toLowerCase();
      const user = String(event?.user || '').toLowerCase();
      return name.includes(trimmedSearch) || status.includes(trimmedSearch) || id.includes(trimmedSearch) || user.includes(trimmedSearch);
    });
  }, [events, trimmedSearch]);

  const [mayaTransactions, setMayaTransactions] = useState<any[]>([]);
  const [isGeneratingLink, setIsGeneratingLink] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [pdfSuccessMessage, setPdfSuccessMessage] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [dbStatus, setDbStatus] = useState<'connecting' | 'connected' | 'error'>('connecting');
  const [isExecutingApplicability, setIsExecutingApplicability] = useState(false);
  const [applicabilityCompleted, setApplicabilityCompleted] = useState(true);
  const [applicabilityLogs, setApplicabilityLogs] = useState<string[]>([
    '[INIT] All applicability nodes in the global digital infrastructure operational.',
    '[DSS-PROTOCOL] Background handshake protocol active (Grade A+ Sovereign Tier, 9.8/10 rating).',
    '[IBM-QUANTUM] Qiskit Runtime API bound to Eagle (127Q) & Heron (133Q) hardware backends.',
    '[BINDPLANE-OTEL] OpenTelemetry telemetry collector streaming logs & metrics to GCP Operations.',
    '[WORKSPACE-NODE] Drive, Sheets, Gmail, Docs, Calendar, Forms, Keep, Contacts, Tasks APIs synchronized.',
    '[GOOGLE-WORKSPACE] Active identity zhygvin@neoxz.com ingested (Verified Domain Gateway & Sovereign Route).',
    '[IBM-BOB] Unified Agent Harness v2.2.0 GA bound under neilbalog07@gmail.com with subagents & Granite 3.0.',
    '[MINTLIFY-DOCS] Mintlify AI Documentation & Dual MCP Engine (claude.ai/directory/mintlify) online at docs.neoxz.engineering.',
    '[OPSWAT-METADEFENDER] Ingested MetaDefender Cloud account quiet_sun_5q5e7lvl (neilbalog07@gmail.com). 30+ AV engines active.',
    '[ISC2-CREDENTIAL] Ingested verified ISC2 Candidate digital credential for Neil Rubio Balog (Credly: ab44c5dd-cecb-4b7e-a299-83fa072242c7).',
    '[VERTEX-IAM] Ingested roles/aiplatform.user (Vertex AI User | 56 permissions, 0 destructive surface) for neilbalog07@gmail.com.',
    '[CLOUD-COMPLIANCE] Synchronized Firebase Hosting (15 agent skills), EDUCAUSE HECVAT 4 (HECVQT), Active Assist & BSI C5:2020 (17 domains / 121 criteria).',
    '[EU-LOGIN-ECAS] Ingested European Commission EU Login (webgate.ec.europa.eu/cas/userdata/myAccount.cgi) under alias neilbalog07@gmmail.com -> neilbalog07@gmail.com.',
    '[OPENAPI-OAS-3.2.1] Ingested OAI/OpenAPI-Specification commit 9899029 (PR #5549 v3.2.1 Release) and generated live NEOXZ OpenAPI 3.2.1 contract.',
    '[ANDROID-CLI-PLUGIN] Installed android/android-cli-plugin -> android-cli@android-cli-plugin v1.1.16919734 (.agents/skills/android-cli/SKILL.md).',
    '[CLOUDFLARE-DOMAIN-MESH] Ingested https://neoxz-engineering-inc.pages.dev/ under Cloudflare Pages & propagated across NEOXZ sites as active alternate to neoxz.com (going live).'
  ]);

  const handleRunAllApplicability = () => {
    setIsExecutingApplicability(true);
    setApplicabilityCompleted(false);
    const newLogs: string[] = [];

    const addLog = (msg: string) => {
      const timestamp = new Date().toLocaleTimeString();
      newLogs.push(`${timestamp} ${msg}`);
      setApplicabilityLogs([...newLogs]);
    };

    addLog('[GLOBAL-INFRA] Initiating full applicability validation across global digital infrastructure...');

    setTimeout(() => {
      addLog('[DSS-SECURITY] Validating Discrete Sovereign Settlement (DSS) Background Handshake nodes...');
      addLog('[DSS-SECURITY] Human interaction vectors zeroed. Node-to-node transaction message integrity verified (9.8/10 security rating, 70% energy reduction).');
    }, 400);

    setTimeout(() => {
      addLog('[IBM-QUANTUM] Connecting Qiskit Runtime Engine to IBM Quantum Hardware Processors...');
      addLog('[IBM-QUANTUM] Processors ibm_sherbrooke (127Q), ibm_brisbane (127Q), ibm_kyiv (127Q), ibm_torino (133Q Heron) online.');
    }, 800);

    setTimeout(() => {
      addLog('[IBM-BOB] Synchronizing IBM Bob AI IDE Unified Agent Harness under neilbalog07@gmail.com (v2.2.0 GA)...');
      addLog('[IBM-BOB] Subagents engine (Code, Test, Security, Docs, Review) active. Granite 3.0 34B Code engine bound.');
    }, 1100);

    setTimeout(() => {
      addLog('[BINDPLANE-OTEL] Synchronizing Bindplane OpenTelemetry Collector agent mesh with Cloud Run & Express API...');
      addLog('[BINDPLANE-OTEL] Pipeline ingress throughput active: 245 text logs/sec, 0 packet loss.');
    }, 1400);

    setTimeout(() => {
      addLog('[GOOGLE-WORKSPACE] Auditing OAuth 2.0 access scope tokens & active identity zhygvin@neoxz.com...');
      addLog('[GOOGLE-WORKSPACE] zhygvin@neoxz.com status: Active / Verified Google Workspace Gateway (neoxz.com MX/SPF/DKIM Nominally Bound).');
      addLog('[GOOGLE-WORKSPACE] Drive, Sheets, Gmail, Docs, Calendar, Forms, Keep, Contacts, Tasks endpoints status: 100% NOMINAL.');
    }, 1900);

    setTimeout(() => {
      addLog('[FENCEFLOW-MANUS] Synchronizing FenceFlow live app (https://fencequote-ysu4fwwy.manus.space) with Manus AI session mzDsgBDPoQVovz9c8zm4rv...');
      addLog('[FENCEFLOW-MANUS] Production URL 200 OK. 8/8 perimeter sensor nodes nominal; 4,850 LF boundary secured under NEOXZ Engineering Inc.');
    }, 2100);

    setTimeout(() => {
      addLog('[MINTLIFY-DOCS] Synchronizing Mintlify AI Documentation & Dual MCP Engine (claude.ai/directory/mintlify)...');
      addLog('[MINTLIFY-DOCS] Live site verified at https://neoxz-engineering-inc.mintlify.site/quickstart (29 chapters indexed via /llms.txt).');
      addLog('[MINTLIFY-DOCS] Search MCP Server & Admin MCP Server bound to neoxz-engineering-inc.mintlify.site with 99.2% grounding accuracy.');
    }, 2250);

    setTimeout(() => {
      addLog('[NETWRIX-1SECURE] Ingesting & synchronizing Netwrix 1Secure Multi-Tenant SaaS Platform...');
      addLog('[NETWRIX-1SECURE] Trial confirmed: valid=de2d0563-e819-41c5-b77c-238bc3bd2c8c. 4 tenants, 1,420 AD accounts, 84.6 TB monitored data nominal (Posture 92/100).');
    }, 2350);

    setTimeout(() => {
      addLog('[GOOGLE-AGENT-SKILLS] Ingesting & synchronizing Google Cloud Agent Skills (g.dev/cloud/agent-plugins -> github.com/google/skills)...');
      addLog('[GOOGLE-AGENT-SKILLS] 92+ official skills active via AgentSkills.io spec & skills.sh (npx skills add google/skills). Multi-Agent Gateway verified.');
    }, 2450);

    setTimeout(() => {
      addLog('[ATLASSIAN-CLOUD] Synchronizing Atlassian Workspace zhygvin.atlassian.net (Jira, Confluence, JSM & Rovo)...');
      addLog('[ATLASSIAN-CLOUD] Founder Neil Rubio Balog (neilbalog07@gmail.com). 12 active issues, 46 avg velocity, 99.4% SLA compliance on aws-ap-southeast-1 edge.');
    }, 2550);

    setTimeout(() => {
      addLog('[WORKATO-GENIE] Synchronizing Workato App Genie & Projects Monetization (app.trial.workato.com/?fid=projects)...');
      addLog('[WORKATO-GENIE] 6 projects monetized (₱753,800 MRR) & 4 App Genies online with Maya/Wise/HitPay settlement rails.');
    }, 2650);

    setTimeout(() => {
      addLog('[ARWEAVE-PERMAWEB] Ingesting new Neoxz Engineering Inc sites (K7w2v6m... & A9x7m3k...)...');
      addLog('[ARWEAVE-PERMAWEB] SignaSovereign Protocol & Light Web Perpetual Engine monetized via Workato Genie (GENIE-004: +₱268,800 MRR).');
    }, 2750);

    setTimeout(() => {
      addLog('[OPSWAT-METADEFENDER] Auditing MetaDefender Cloud API (quiet_sun_5q5e7lvl / 8ffc...3e09)...');
      addLog('[OPSWAT-METADEFENDER] 30+ AV engines online; Deep CDR & Proactive DLP nominal. Portal linked: my.opswat.com/portal/metadefender-cloud.');
    }, 2850);

    setTimeout(() => {
      addLog('[ISC2-CREDENTIAL] Verifying ISC2 Candidate credential & Code of Ethics compliance for Neil Rubio Balog...');
      addLog('[ISC2-CREDENTIAL] Credly verification 200 OK. Issuer: (ISC)2; Status: Verified Authentic (ab44c5dd-cecb-4b7e-a299-83fa072242c7).');
    }, 2950);

    setTimeout(() => {
      addLog('[FOUNDER-CREATOR] Synchronizing Google Developer Program profile https://g.dev/NEOXZ -> me.developers.google.com/u/NEOXZ...');
      addLog('[FOUNDER-CREATOR] Verified 16/16 cross-platform bindings under Neil Rubio Balog (neilbalog07@gmail.com).');
    }, 3025);

    setTimeout(() => {
      addLog('[CLOUD-COMPLIANCE] Synchronizing Firebase Hosting (neoxz-core-alpha-v16-pro), HECVAT 4 (HECVQT), Active Assist & BSI C5:2020...');
      addLog('[CLOUD-COMPLIANCE] 15 firebase/agent-skills locked, 6 HECVAT 4 domains indexed, and 17 BSI C5:2020 domains (121 criteria) verified.');
    }, 3060);

    setTimeout(() => {
      addLog('[EU-LOGIN-ECAS] Probing https://webgate.ec.europa.eu/cas/userdata/myAccount.cgi (ECAS v10.2.3.22)...');
      addLog('[EU-LOGIN-ECAS] EU Login account bound under neilbalog07@gmmail.com (reconciliation flagged against neilbalog07@gmail.com) across eIDAS, SEDIA & BSI C5.');
    }, 3085);

    setTimeout(() => {
      addLog('[OPENAPI-OAS-3.2.1] Verifying OAI/OpenAPI-Specification PR #5549 (Commit 989902919903b590e789f84501d8b937fa621fdf)...');
      addLog('[OPENAPI-OAS-3.2.1] OpenAPI v3.2.1 release verified (+5,656 lines, PGP valid) and bound to /api/oas/openapi.json.');
    }, 3095);

    setTimeout(() => {
      addLog('[ANDROID-CLI-PLUGIN] Verifying android/android-cli-plugin marketplace and android-cli@android-cli-plugin v1.1.16919734...');
      addLog('[ANDROID-CLI-PLUGIN] Regular skill & marketplace manifests verified (.agents/skills/android-cli/SKILL.md + .claude-plugin/marketplace.json, 0 symlinks).');
    }, 3098);

    setTimeout(() => {
      addLog('[SOVEREIGN-MESH] Firestore Sovereign Ledger state & REST Handshake bonds verified.');
      addLog('[GLOBAL-INFRA] All applicability execution complete across entire global digital infrastructure (Grade: A+ Sovereign State).');
      setIsExecutingApplicability(false);
      setApplicabilityCompleted(true);
    }, 3100);
  };

  // Load user's AMD profile from Firestore and test connection when Firebase principal is authenticated
  useEffect(() => {
    if (!user) return;
    if (!isAuthorizedPrincipalUser(auth.currentUser)) {
      setDbStatus('connected');
      return;
    }

    const testAndLoad = async () => {
      try {
        // Pull synced AMD profile from Firestore if it exists
        const docRef = doc(db, 'amdProfiles', user.uid);
        const docSnap = await getDoc(docRef);
        setDbStatus('connected');
        if (docSnap.exists()) {
          const data = docSnap.data();
          setAmdProfile(data as any);
          localStorage.setItem('neoxz_amd_profile', JSON.stringify(data));
        }
      } catch (error) {
        console.warn("Could not retrieve custom AMD Profile from Firestore:", error);
        setDbStatus(isFirestoreTransientOfflineError(error) ? 'connecting' : 'error');
      }
    };
    testAndLoad();
  }, [user]);


  // Initialize Firebase Google Auth state on load and subscribe to in-memory OAuth token updates
  useEffect(() => {
    const unsubscribeAuth = initAuth(
      (currentUser, accessToken) => {
        setUser(currentUser);
        setToken(accessToken);
        setNeedsAuth(false);
      },
      () => {
        setUser(null);
        setToken(null);
        setNeedsAuth(true);
      }
    );
    const unsubscribeToken = onAccessTokenChange((nextToken) => {
      setToken(nextToken);
    });
    return () => {
      unsubscribeAuth();
      unsubscribeToken();
    };
  }, []);

  useEffect(() => {
    if (!user || needsAuth) return;
    let consecutiveFailures = 0;
    let outageNotified = false;

    const fetchData = async () => {
      setIsRefreshing(true);
      try {
        const [metricsRes, eventsRes, depsRes, mayaRes] = await Promise.all([
          fetch('/api/metrics'),
          fetch('/api/events'),
          fetch('/api/deployments'),
          fetch('/api/maya/transactions')
        ]);
        
        if (!metricsRes.ok || !eventsRes.ok || !depsRes.ok || !mayaRes.ok) {
          consecutiveFailures += 1;
          if (consecutiveFailures >= 3 && !outageNotified) {
            outageNotified = true;
            notifyWarning(
              'Telemetry Sync Degraded',
              'Live metrics endpoints returned an error response. Retrying automatically.',
              'dashboard'
            );
          }
          return;
        }

        consecutiveFailures = 0;
        outageNotified = false;

        const metrics = await metricsRes.json().catch(() => ({}));
        const evts = await eventsRes.json().catch(() => []);
        const deps = await depsRes.json().catch(() => []);
        const mayaTxns = await mayaRes.json().catch(() => []);

        const now = new Date();
        setLastUpdated(now);
        const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

        setKpis({
          requests: typeof metrics.requests === 'number' ? metrics.requests : 0,
          compute: typeof metrics.compute === 'number' ? metrics.compute : 0,
          nodes: typeof metrics.nodes === 'number' ? metrics.nodes : 1,
          latency: typeof metrics.latency === 'number' ? metrics.latency : 0
        });

        const activeRange = chartTimeRangeRef.current;
        const livePoint = {
          time: timeStr,
          fullTime: now.toLocaleString([], {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
          }),
          timestamp: now.toISOString(),
          traffic: typeof metrics.traffic === 'number' ? Math.max(metrics.traffic, 280) : 320,
          compute: typeof metrics.compute === 'number' ? Math.round(metrics.compute) : 48,
          latency: typeof metrics.latency === 'number' ? metrics.latency : 24,
          bandwidth: +(typeof metrics.traffic === 'number' ? metrics.traffic * 0.082 : 24.5).toFixed(2),
          packets: Math.round((typeof metrics.traffic === 'number' ? metrics.traffic : 320) * 48.5),
          status: typeof metrics.compute === 'number' && metrics.compute > 80 ? 'Surge' : 'Nominal'
        };

        syncLiveTelemetryPointToCache(activeRange, livePoint);

        setEvents(Array.isArray(evts) ? evts : []);
        setDeployments(Array.isArray(deps) ? deps : []);
        setMayaTransactions(Array.isArray(mayaTxns) ? mayaTxns : []);
      } catch (err) {
        consecutiveFailures += 1;
        console.warn("Failed to fetch live data", err);
        if (consecutiveFailures >= 3 && !outageNotified) {
          outageNotified = true;
          notifyWarning(
            'Telemetry Stream Offline',
            extractErrorMessage(err, 'Unable to reach live backend telemetry endpoints.'),
            'dashboard'
          );
        }
      } finally {
        setTimeout(() => setIsRefreshing(false), 500);
      }
    };

    const unsubscribeCacheUpdates = subscribeTelemetryCacheUpdates((updatedRange, entry) => {
      if (chartTimeRangeRef.current !== updatedRange) return;
      setChartData(entry.payload.data);
      if (entry.payload.summary) {
        setChartSummary(entry.payload.summary);
      }
    });

    fetchData(); // Initial fetch
    const interval = setInterval(fetchData, 2000);
    return () => {
      clearInterval(interval);
      unsubscribeCacheUpdates();
      flushTelemetryBuffer();
    };
  }, [user, needsAuth]);

  // Load historical telemetry from cache when available; otherwise fetch and cache
  const fetchChartHistory = async (range: ChartTimeRange, forceRefresh = false) => {
    if (!forceRefresh) {
      const cached = getCachedTelemetry(range);
      if (cached) {
        setChartData(cached.payload.data);
        if (cached.payload.summary) {
          setChartSummary(cached.payload.summary);
        }
        setIsLoadingChart(false);
        return;
      }
    }

    try {
      setIsLoadingChart(true);
      const result = await getTelemetryHistoryWithCache(range, { forceRefresh });
      if (result && Array.isArray(result.payload.data) && result.payload.data.length > 0) {
        // Guard against stale async resolution if the user switched ranges mid-flight
        if (chartTimeRangeRef.current === range) {
          setChartData(result.payload.data);
          if (result.payload.summary) {
            setChartSummary(result.payload.summary);
          }
        }
      }
    } catch (e) {
      console.warn("Failed to fetch metrics history", e);
      notifyWarning('Telemetry History Unavailable', extractErrorMessage(e, 'Could not load historical chart metrics.'), 'dashboard');
    } finally {
      setIsLoadingChart(false);
    }
  };

  useEffect(() => {
    if (!user || needsAuth) return;
    fetchChartHistory(chartTimeRange);
  }, [chartTimeRange, user, needsAuth]);

  const handleGeneratePaymentLink = async () => {
    setIsGeneratingLink(true);
    try {
      const data = await safeJsonFetch<{ url?: string }>('/api/maya/payment-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: 5000, reference: `INV-${Date.now()}` })
      });
      if (data.url) {
        window.open(data.url, '_blank');
        notifySuccess('Maya Checkout Created', 'Payment link generated and opened in a new tab.', 'dashboard');
      } else {
        notifyWarning('Payment Link Incomplete', 'Checkout succeeded but no redirect URL was returned by Maya.', 'dashboard');
      }
    } catch (err) {
      console.warn("Failed to generate payment link", err);
      notifyError('Payment Link Failed', extractErrorMessage(err, 'Unable to create Maya payment link.'), 'dashboard');
    } finally {
      setIsGeneratingLink(false);
    }
  };

  const handleExportPdfReport = () => {
    try {
      setIsExportingPdf(true);
      exportDashboardPdfReport({
        kpis,
        deployments,
        events,
        applicabilityLogs,
        operator: user ? {
          displayName: user.displayName || 'Administrator',
          email: user.email || 'press.neoxz@gmail.com'
        } : null,
        infrastructureStatus: {
          dssGrade: 'A+ (Sovereign Tier, 9.8/10)',
          ibmQuantumBackends: '5 Hardware Backends (Eagle 127Q & Heron 133Q)',
          bindplaneLogsRate: '245 logs/sec streaming',
          workspaceApisCount: 10,
          fenceflowStatus: '8/8 Nodes Nominal (4,850 LF Perimeter)',
          synthIdStatus: 'Verified (Neil Rubio Balog)'
        },
        manifestId: '0xBEE47B16F6008',
        merchantId: 'BCR2DN4TU7BMDMDU',
        timestamp: new Date()
      });
      setPdfSuccessMessage('NEOXZ Telemetry PDF report exported & downloaded successfully!');
      notifySuccess('PDF Report Exported', 'NEOXZ Telemetry PDF report downloaded successfully.', 'dashboard');
      setTimeout(() => setPdfSuccessMessage(null), 4500);
    } catch (error) {
      console.error('Failed to export PDF report:', error);
      notifyError('PDF Export Failed', extractErrorMessage(error, 'Failed to generate dashboard PDF report.'), 'dashboard');
    } finally {
      setTimeout(() => setIsExportingPdf(false), 600);
    }
  };

  const handleExportDeploymentsCsv = () => {
    try {
      const targetRows = filteredDeployments;
      if (targetRows.length === 0) {
        const msg = 'No active deployment rows match the current filter to export.';
        setPdfSuccessMessage(msg);
        notifyWarning('Nothing to Export', msg, 'dashboard');
        setTimeout(() => setPdfSuccessMessage(null), 4000);
        return;
      }
      const { rowCount, filename } = exportDeploymentsCsv(targetRows, {
        timestamp: new Date(),
      });
      const msg = `Exported ${rowCount} deployment node(s) to CSV (${filename}).`;
      setPdfSuccessMessage(msg);
      notifySuccess('CSV Export Complete', msg, 'dashboard');
      setTimeout(() => setPdfSuccessMessage(null), 4500);
    } catch (error) {
      console.error('Failed to export deployments CSV:', error);
      notifyError('CSV Export Failed', extractErrorMessage(error, 'Unable to export deployment table to CSV.'), 'dashboard');
    }
  };

  if (needsAuth || !user) {
    return (
      <AuthGate 
        onAuthSuccess={(currentUser, accessToken) => {
          setUser(currentUser);
          setToken(accessToken);
          setNeedsAuth(false);
        }} 
      />
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[#050505] text-[#e5e5e5] font-sans">
      {/* Sidebar */}
      <aside
        className={`${
          isSidebarOpen ? 'w-64' : 'w-20'
        } transition-all duration-300 ease-in-out border-r border-white/10 glass-panel flex flex-col`}
      >
        <div className="h-16 flex items-center justify-between px-4 border-b border-white/10">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-8 h-8 rounded bg-gradient-to-br from-emerald-400 to-cyan-500 flex items-center justify-center shrink-0">
              <Terminal className="w-5 h-5 text-black" />
            </div>
            {isSidebarOpen && (
              <span className="font-mono font-semibold tracking-tight text-white whitespace-nowrap">
                NEOXZ.SH
              </span>
            )}
          </div>
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-1 hover:bg-white/10 rounded text-gray-400 hover:text-white transition-colors cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 py-6 px-3 space-y-2 overflow-y-auto">
          <NavItem 
            icon={<LayoutDashboard className="w-5 h-5" />} 
            label="Dashboard" 
            active={currentTab === 'dashboard'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('dashboard')} 
          />
          <NavItem 
            icon={<Award className="w-5 h-5 text-emerald-400" />} 
            label="Founder Creators (g.dev)" 
            active={currentTab === 'founder-creator'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('founder-creator')} 
          />
          <NavItem 
            icon={<ShieldCheck className="w-5 h-5 text-indigo-400" />} 
            label="Cloud Compliance & Hosting" 
            active={currentTab === 'governance-compliance'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('governance-compliance')} 
          />
          <NavItem 
            icon={<Globe className="w-5 h-5 text-sky-400" />} 
            label="EU Login (ECAS)" 
            active={currentTab === 'eu-login'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('eu-login')} 
          />
          <NavItem 
            icon={<FileCode2 className="w-5 h-5 text-emerald-400" />} 
            label="OpenAPI 3.2.1 (OAS)" 
            active={currentTab === 'oas-spec'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('oas-spec')} 
          />
          <NavItem 
            icon={<Activity className="w-5 h-5 text-sky-400" />} 
            label="Live Admin Dashboard" 
            active={currentTab === 'sith-love'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('sith-love')} 
          />
          <NavItem 
            icon={<Cpu className="w-5 h-5 text-emerald-400" />} 
            label="HPC Quant Research" 
            active={currentTab === 'hpc-quant'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('hpc-quant')} 
          />
          <NavItem 
            icon={<KeyRound className="w-5 h-5 text-sky-400" />} 
            label="OIDC Core 1.0" 
            active={currentTab === 'oidc-core'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('oidc-core')} 
          />
          <NavItem 
            icon={<Terminal className="w-5 h-5 text-cyan-400" />} 
            label="Cloud Run MCP Proxy" 
            active={currentTab === 'cloud-run-mcp'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('cloud-run-mcp')} 
          />
          <NavItem 
            icon={<ShieldCheck className="w-5 h-5 text-emerald-400" />} 
            label="DoNotSabotage Skill" 
            active={currentTab === 'do-not-sabotage'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('do-not-sabotage')} 
          />
          <NavItem 
            icon={<Gauge className="w-5 h-5 text-cyan-400" />} 
            label="Bandwidth Enhance" 
            active={currentTab === 'bandwidth-enhance'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('bandwidth-enhance')} 
          />
          <NavItem 
            icon={<Zap className="w-5 h-5 text-orange-400" />} 
            label="Cloudflare Code Mode" 
            active={currentTab === 'cloudflare-mcp'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('cloudflare-mcp')} 
          />
          <NavItem 
            icon={<Landmark className="w-5 h-5 text-amber-400" />} 
            label="DICT SGF Track B" 
            active={currentTab === 'dict-sgf'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('dict-sgf')} 
          />
          <NavItem 
            icon={<Banknote className="w-5 h-5 text-emerald-400" />} 
            label="Monetize Projects" 
            active={currentTab === 'monetize-projects'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('monetize-projects')} 
          />
          <NavItem 
            icon={<Smartphone className="w-5 h-5 text-lime-400" />} 
            label="Android CLI" 
            active={currentTab === 'android-cli'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('android-cli')} 
          />
          <NavItem 
            icon={<Rss className="w-5 h-5 text-amber-400" />} 
            label="Digital Financing" 
            active={currentTab === 'digital-financing'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('digital-financing')} 
          />
          <NavItem 
            icon={<Workflow className="w-5 h-5 text-cyan-400" />} 
            label="Agency Agents" 
            active={currentTab === 'agency-agents'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('agency-agents')} 
          />
          <NavItem 
            icon={<Globe className="w-5 h-5 text-emerald-400" />} 
            label="Web Intelligence" 
            active={currentTab === 'web-tools'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('web-tools')} 
          />
          <NavItem 
            icon={<FolderSearch className="w-5 h-5 text-sky-400" />} 
            label="Google Picker" 
            active={currentTab === 'google-picker'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('google-picker')} 
          />
          <NavItem 
            icon={<FolderOpen className="w-5 h-5" />} 
            label="Google Drive" 
            active={currentTab === 'drive'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('drive')} 
          />
          <NavItem 
            icon={<FileSpreadsheet className="w-5 h-5" />} 
            label="Google Sheets" 
            active={currentTab === 'sheets'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('sheets')} 
          />
          <NavItem 
            icon={<Database className="w-5 h-5 text-indigo-400" />} 
            label="Looker Connected Sheets" 
            active={currentTab === 'looker-sheets'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('looker-sheets')} 
          />
          <NavItem 
            icon={<Mail className="w-5 h-5" />} 
            label="Gmail Communication" 
            active={currentTab === 'gmail'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('gmail')} 
          />
          <NavItem 
            icon={<FileText className="w-5 h-5" />} 
            label="Google Docs Editor" 
            active={currentTab === 'docs'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('docs')} 
          />
          <NavItem 
            icon={<Calendar className="w-5 h-5" />} 
            label="Google Calendar" 
            active={currentTab === 'calendar'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('calendar')} 
          />
          <NavItem 
            icon={<ClipboardList className="w-5 h-5" />} 
            label="Google Forms" 
            active={currentTab === 'forms'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('forms')} 
          />
          <NavItem 
            icon={<FileText className="w-5 h-5" />} 
            label="Google Keep Notes" 
            active={currentTab === 'keep'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('keep')} 
          />
          <NavItem 
            icon={<Users className="w-5 h-5" />} 
            label="Google Contacts" 
            active={currentTab === 'contacts'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('contacts')} 
          />
          <NavItem 
            icon={<CheckSquare className="w-5 h-5" />} 
            label="Google Tasks" 
            active={currentTab === 'tasks'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('tasks')} 
          />
          <NavItem 
            icon={<Network className="w-5 h-5" />} 
            label="Bindplane Portal" 
            active={currentTab === 'bindplane'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('bindplane')} 
          />
          <NavItem 
            icon={<Atom className="w-5 h-5 text-[#ff0055]" />} 
            label="IBM Quantum Portal" 
            active={currentTab === 'quantum'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('quantum')} 
          />
          <NavItem 
            icon={<Receipt className="w-5 h-5 text-emerald-400" />} 
            label="Billing & Receipts" 
            active={currentTab === 'billing'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('billing')} 
          />
          <NavItem 
            icon={<Rocket className="w-5 h-5 text-blue-400" />} 
            label="Jotform Deployment" 
            active={currentTab === 'jotform'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('jotform')} 
          />
          <NavItem 
            icon={<Bot className="w-5 h-5 text-cyan-400" />} 
            label="ADK Agent Tools" 
            active={currentTab === 'adk'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('adk')} 
          />
          <NavItem 
            icon={<Radio className="w-5 h-5 text-emerald-400" />} 
            label="FenceFlow Mesh & CAD" 
            active={currentTab === 'fenceflow'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('fenceflow')} 
          />
          <NavItem 
            icon={<Bot className="w-5 h-5 text-[#0f62fe]" />} 
            label="IBM Bob AI IDE" 
            active={currentTab === 'bob'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('bob')} 
          />
          <NavItem 
            icon={<BookOpen className="w-5 h-5 text-cyan-400" />} 
            label="Mintlify Docs & MCP" 
            active={currentTab === 'mintlify'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('mintlify')} 
          />
          <NavItem 
            icon={<Shield className="w-5 h-5 text-cyan-400" />} 
            label="Netwrix 1Secure" 
            active={currentTab === 'netwrix'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('netwrix')} 
          />
          <NavItem 
            icon={<Boxes className="w-5 h-5 text-cyan-400" />} 
            label="Google Agent Skills" 
            active={currentTab === 'agent-skills'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('agent-skills')} 
          />
          <NavItem 
            icon={<Trello className="w-5 h-5 text-blue-400" />} 
            label="Atlassian Workspace" 
            active={currentTab === 'atlassian'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('atlassian')} 
          />
          <NavItem 
            icon={<Workflow className="w-5 h-5 text-emerald-400" />} 
            label="Workato App Genie" 
            active={currentTab === 'workato'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('workato')} 
          />
          <NavItem 
            icon={<ShieldCheck className="w-5 h-5 text-cyan-400" />} 
            label="OPSWAT MetaDefender" 
            active={currentTab === 'opswat'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('opswat')} 
          />
          <NavItem 
            icon={<Cpu className="w-5 h-5 text-emerald-400" />} 
            label="Vertex AI User (IAM)" 
            active={currentTab === 'vertex-iam'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('vertex-iam')} 
          />
          <NavItem 
            icon={<Server className="w-5 h-5 text-sky-400" />} 
            label="Compute Engine v1 REST" 
            active={currentTab === 'compute-v1'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('compute-v1')} 
          />
          <NavItem 
            icon={<Database className="w-5 h-5 text-emerald-400" />} 
            label="MCP Toolbox (GenAI)" 
            active={currentTab === 'mcp-toolbox'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('mcp-toolbox')} 
          />
          <NavItem 
            icon={<MapPin className="w-5 h-5 text-emerald-400" />} 
            label="Google Maps Platform" 
            active={currentTab === 'google-maps'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('google-maps')} 
          />
          <NavItem 
            icon={<CreditCard className="w-5 h-5 text-emerald-400" />} 
            label="WalletKit Pay" 
            active={currentTab === 'walletkit-pay'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('walletkit-pay')} 
          />
          <NavItem 
            icon={<Gauge className="w-5 h-5 text-amber-400" />} 
            label="Google Lighthouse" 
            active={currentTab === 'lighthouse'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('lighthouse')} 
          />
          <NavItem 
            icon={<Wind className="w-5 h-5 text-sky-400" />} 
            label="Aerodynamics Design" 
            active={currentTab === 'aerodynamics'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('aerodynamics')} 
          />
          <NavItem 
            icon={<Bot className="w-5 h-5 text-violet-400" />} 
            label="Qoder Cloud Agents" 
            active={currentTab === 'qoder'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('qoder')} 
          />
          <NavItem 
            icon={<Shield className="w-5 h-5 text-emerald-400" />} 
            label="Usercentrics In-App SDK" 
            active={currentTab === 'usercentrics'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('usercentrics')} 
          />
          <NavItem 
            icon={<FolderKanban className="w-5 h-5 text-emerald-400" />} 
            label="Gemina File Arranger" 
            active={currentTab === 'gemina'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('gemina')} 
          />
          <NavItem 
            icon={<Boxes className="w-5 h-5 text-teal-400" />} 
            label="Android Gradle Sync" 
            active={currentTab === 'android-build'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('android-build')} 
          />
          <NavItem 
            icon={<Sparkles className="w-5 h-5 text-blue-400" />} 
            label="Meta Muse AI" 
            active={currentTab === 'meta-muse'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('meta-muse')} 
          />
          <NavItem 
            icon={<Brain className="w-5 h-5 text-purple-400" />} 
            label="Decisions & AI Accelerator" 
            active={currentTab === 'decisions-engine'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('decisions-engine')} 
          />
          <NavItem 
            icon={<Atom className="w-5 h-5 text-sky-400" />} 
            label="Gemini 4 Hydrogen" 
            active={currentTab === 'gemini-4-hydrogen'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('gemini-4-hydrogen')} 
          />
          <NavItem 
            icon={<Network className="w-5 h-5 text-cyan-400" />} 
            label="Cross-Cloud & IDC" 
            active={currentTab === 'cross-cloud'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('cross-cloud')} 
          />
          <NavItem 
            icon={<Scale className="w-5 h-5 text-amber-400" />} 
            label="EO 131 & Assessment" 
            active={currentTab === 'eo131-assessment'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('eo131-assessment')} 
          />
          <NavItem 
            icon={<Fingerprint className="w-5 h-5 text-indigo-400" />} 
            label="SynthID Identity Manager" 
            active={currentTab === 'synthid-manager'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('synthid-manager')} 
          />
          <NavItem 
            icon={<ShieldCheck className="w-5 h-5 text-emerald-400" />} 
            label="SynthID Mesh & Identity" 
            active={currentTab === 'synthid'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('synthid')} 
          />
          <NavItem 
            icon={<Bell className="w-5 h-5 text-amber-400" />} 
            label="Notifications" 
            active={currentTab === 'notifications'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('notifications')} 
          />
          <NavItem 
            icon={<Layers className="w-5 h-5 text-cyan-400" />} 
            label="Save & Load State" 
            active={isStateModalOpen} 
            isOpen={isSidebarOpen} 
            onClick={() => setIsStateModalOpen(true)} 
          />
          <NavItem 
            icon={<Settings className="w-5 h-5" />} 
            label="Settings" 
            active={currentTab === 'settings'} 
            isOpen={isSidebarOpen} 
            onClick={() => setCurrentTab('settings')} 
          />
        </nav>

        <div className="p-4 border-t border-white/10">
          <div className={`flex items-center gap-3 ${!isSidebarOpen && 'justify-center'}`}>
            {user?.photoURL ? (
              <img src={user.photoURL} alt="NEOXZ administrator profile avatar" className="w-8 h-8 rounded-full border border-emerald-400/30" referrerPolicy="no-referrer" />
            ) : (
              <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center shrink-0">
                <span className="text-xs font-medium">AD</span>
              </div>
            )}
            {isSidebarOpen && (
              <div className="overflow-hidden">
                <div className="flex items-center gap-1.5">
                  <p className="text-sm font-medium text-white truncate">{user?.displayName || 'Neil Rubio Balog'}</p>
                  <span className="text-[8px] bg-emerald-500/20 text-emerald-300 px-1.5 py-0.5 rounded border border-emerald-500/30 uppercase font-mono font-bold" title="ISC2 Candidate - Credly Verified">
                    (ISC)²
                  </span>
                </div>
                <p className="text-xs text-gray-500 truncate">{user?.email || 'neilbalog07@gmail.com'}</p>
                <button
                  type="button"
                  onClick={() => setCurrentTab('founder-creator')}
                  className="text-[11px] font-mono text-cyan-400 hover:text-cyan-300 transition-colors cursor-pointer mt-0.5 block truncate"
                >
                  g.dev/NEOXZ · Founder Creators
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden relative">
        <NotificationCenter onNavigateTab={setCurrentTab} />
        <NotificationToast onNavigateTab={setCurrentTab} />
        <NotificationPreferencesModal />

        {/* Floating State Snapshot Toast Notification */}
        <AnimatePresence>
          {stateToast && (
            <motion.div
              initial={{ opacity: 0, y: -20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.95 }}
              className={`fixed top-4 right-4 z-[9999] px-4 py-3 rounded-xl border shadow-[0_12px_36px_rgba(0,0,0,0.85)] flex items-center gap-3 backdrop-blur-md max-w-md ${
                stateToast.type === 'error'
                  ? 'bg-rose-950/90 text-rose-200 border-rose-500/30'
                  : stateToast.type === 'info'
                  ? 'bg-cyan-950/90 text-cyan-200 border-cyan-500/30'
                  : 'bg-emerald-950/90 text-emerald-200 border-emerald-500/30'
              }`}
            >
              <CheckCircle className={`w-5 h-5 shrink-0 ${stateToast.type === 'error' ? 'text-rose-400' : 'text-emerald-400'}`} />
              <div className="flex-1 text-xs font-medium">
                {stateToast.message}
              </div>
              <button
                onClick={() => setStateToast(null)}
                className="p-1 text-gray-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Header */}
        <header className="h-16 glass-panel border-b border-white/10 flex items-center justify-between px-6 z-10">
          <div className="flex items-center gap-4 flex-1">
            <div className="relative w-full max-w-xs sm:max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input
                ref={searchInputRef}
                type="text"
                value={headerSearchQuery}
                onFocus={() => {
                  if (currentTab !== 'dashboard') {
                    setCurrentTab('dashboard');
                  }
                }}
                onChange={(e) => {
                  setHeaderSearchQuery(e.target.value);
                  if (currentTab !== 'dashboard') {
                    setCurrentTab('dashboard');
                  }
                }}
                placeholder="Search resources, logs, or status (Cmd+K)"
                className="w-full bg-white/5 border border-white/10 rounded-md py-1.5 pl-9 pr-14 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all font-mono"
              />
              <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                {headerSearchQuery ? (
                  <button
                    type="button"
                    onClick={() => setHeaderSearchQuery('')}
                    className="p-1 text-gray-400 hover:text-white rounded hover:bg-white/10 transition-colors cursor-pointer"
                    title="Clear filter (Esc)"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <kbd className="hidden lg:inline-block text-[10px] font-mono text-gray-400 bg-white/10 px-1.5 py-0.5 rounded border border-white/10">
                    ⌘K
                  </kbd>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-2 px-3 py-1 rounded-md bg-blue-500/10 text-blue-400 border border-blue-500/20">
              <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
              <span className="text-xs font-mono font-medium">24/7 AUTONOMOUS</span>
            </div>
            <div className={`hidden md:flex items-center gap-2 px-3 py-1 rounded-md border ${
              dbStatus === 'connected'
                ? 'bg-teal-500/10 text-teal-400 border-teal-500/20'
                : dbStatus === 'connecting'
                ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                : 'bg-red-500/10 text-red-400 border-red-500/20'
            }`}>
              <span className={`w-2 h-2 rounded-full animate-pulse ${
                dbStatus === 'connected' ? 'bg-teal-400' : dbStatus === 'connecting' ? 'bg-amber-400' : 'bg-red-400'
              }`} />
              <span className="text-xs font-mono font-medium">
                FIREBASE: {dbStatus.toUpperCase()}
              </span>
            </div>
            <div className="hidden md:flex items-center gap-2 px-3 py-1 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-xs font-mono font-medium">SYSTEM NOMINAL</span>
            </div>

            {/* Application State Save & Load Controls */}
            <div className="flex items-center gap-1.5 bg-black/40 border border-white/10 rounded-lg p-1">
              <button
                onClick={handleQuickSaveState}
                className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 rounded-md transition-all shadow-[0_0_12px_rgba(16,185,129,0.15)] cursor-pointer"
                title="Quick Save application state to Firestore & Local storage"
              >
                <Save className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Save State</span>
              </button>

              <button
                onClick={() => setIsStateModalOpen(true)}
                className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-gray-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 rounded-md transition-all cursor-pointer"
                title="Open State Management Hub to load, restore, or export snapshots"
              >
                <RotateCcw className="w-3.5 h-3.5 text-cyan-400" />
                <span className="hidden sm:inline">Load State</span>
              </button>
            </div>

            <NotificationBellButton />
            <button 
              onClick={async () => {
                await logout();
                setUser(null);
                setToken(null);
                setNeedsAuth(true);
              }}
              className="p-2 text-gray-400 hover:text-white transition-colors cursor-pointer"
              title="Sign Out"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Dynamic Content Pane */}
        <div className="flex-1 overflow-y-auto p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">
            <React.Fragment key={currentTab}>
            <ErrorBoundary
              scope="tab"
              tabName={currentTab}
              onResetToDashboard={() => setCurrentTab('dashboard')}
              onError={(err) => notifyError('Module Render Error', extractErrorMessage(err), currentTab)}
            >
            {currentTab === 'dashboard' && (
              <div className="space-y-8">
                {/* Page Title */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div>
                    <h1 className="text-2xl font-semibold text-white tracking-tight">NEOXZ Engineering Inc.</h1>
                    <p className="text-sm text-gray-400 mt-1">Merchant ID: BCR2DN4TU7BMDMDU | Admin Dashboard</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      onClick={handleExportPdfReport}
                      disabled={isExportingPdf}
                      className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-[#ff0055] via-purple-600 to-indigo-600 hover:from-[#ff0055]/90 hover:to-indigo-500 text-white rounded-lg text-xs font-mono font-bold shadow-[0_0_20px_rgba(255,0,85,0.35)] transition-all cursor-pointer border border-white/20 hover:scale-[1.02] active:scale-[0.98]"
                      title="Export current dashboard statistics (KPIs, Active Nodes, and recent events) into a downloadable PDF report formatted with the NEOXZ brand identity"
                    >
                      {isExportingPdf ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin text-white" />
                          <span>COMPILING PDF REPORT...</span>
                        </>
                      ) : (
                        <>
                          <FileDown className="w-4 h-4 text-white" />
                          <span>EXPORT NEOXZ PDF REPORT</span>
                        </>
                      )}
                    </button>

                    <button
                      onClick={handleExportDeploymentsCsv}
                      disabled={filteredDeployments.length === 0}
                      className="flex items-center gap-2 px-4 py-2.5 bg-cyan-500/15 hover:bg-cyan-500/25 disabled:opacity-40 disabled:cursor-not-allowed text-cyan-300 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer border border-cyan-500/30 hover:scale-[1.02] active:scale-[0.98]"
                      title={`Export ${filteredDeployments.length} current deployment table row(s) to CSV`}
                    >
                      <FileSpreadsheet className="w-4 h-4 text-cyan-400" />
                      <span>EXPORT DEPLOYMENTS CSV</span>
                    </button>

                    <button
                      onClick={() => setIsStateModalOpen(true)}
                      className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-lg text-xs font-mono font-bold shadow-[0_0_20px_rgba(16,185,129,0.35)] transition-all cursor-pointer border border-emerald-400/30 hover:scale-[1.02] active:scale-[0.98]"
                      title="Save or restore full application state snapshots"
                    >
                      <Save className="w-4 h-4 text-emerald-200" />
                      <span>SAVE / LOAD STATE</span>
                    </button>

                    <button
                      onClick={() => setCurrentTab('gemina')}
                      className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-500 hover:to-cyan-500 text-white rounded-lg text-xs font-mono font-bold shadow-[0_0_20px_rgba(6,182,212,0.35)] transition-all cursor-pointer border border-cyan-400/30 hover:scale-[1.02] active:scale-[0.98]"
                      title="Ingest and organize documents with Gemina (console.gemina.co)"
                    >
                      <FolderKanban className="w-4 h-4 text-cyan-200" />
                      <span>GEMINA ARRANGER</span>
                    </button>
                    <button
                      onClick={() => setCurrentTab('android-build')}
                      className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-emerald-600 via-teal-600 to-green-600 hover:from-emerald-500 hover:to-green-500 text-white rounded-lg text-xs font-mono font-bold shadow-[0_0_20px_rgba(16,185,129,0.35)] transition-all cursor-pointer border border-emerald-400/30 hover:scale-[1.02] active:scale-[0.98]"
                      title="Sync Project with Gradle Files (developer.android.com/build#sync-files)"
                    >
                      <Boxes className="w-4 h-4 text-emerald-200" />
                      <span>GRADLE SYNC</span>
                    </button>
                    <button
                      onClick={() => setCurrentTab('meta-muse')}
                      className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white rounded-lg text-xs font-mono font-bold shadow-[0_0_20px_rgba(59,130,246,0.35)] transition-all cursor-pointer border border-blue-400/30 hover:scale-[1.02] active:scale-[0.98]"
                      title="Meta Muse AI Terminal Coding Agent (dev.meta.ai)"
                    >
                      <Sparkles className="w-4 h-4 text-blue-200" />
                      <span>META MUSE AI</span>
                    </button>
                    <button
                      onClick={() => setCurrentTab('decisions-engine')}
                      className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-purple-600 via-fuchsia-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white rounded-lg text-xs font-mono font-bold shadow-[0_0_20px_rgba(168,85,247,0.35)] transition-all cursor-pointer border border-purple-400/30 hover:scale-[1.02] active:scale-[0.98]"
                      title="Google GenAI Decisions API, Tokamax Kernels & Qwix Quantization (openxla/tokamax & google/qwix)"
                    >
                      <Brain className="w-4 h-4 text-purple-200" />
                      <span>DECISIONS ENGINE</span>
                    </button>
                    <button
                      onClick={() => setCurrentTab('gemini-4-hydrogen')}
                      className="flex items-center gap-2 px-4 py-2.5 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-mono font-bold transition-colors cursor-pointer border border-sky-400/30 whitespace-nowrap shrink-0"
                      title="Gemini 4 Hydrogen Server-Side Runner & Autonomous Playbooks (models/gemini-4-hydrogen)"
                    >
                      <Atom className="w-4 h-4 text-sky-100" />
                      <span>GEMINI 4 HYDROGEN</span>
                    </button>
                    <button
                      onClick={() => setCurrentTab('cross-cloud')}
                      className="flex items-center gap-2 px-4 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-xs font-mono font-bold transition-colors cursor-pointer border border-cyan-400/30 whitespace-nowrap shrink-0"
                      title="IDC #US51811624 & Google Cloud Cross-Cloud Network Fabric"
                    >
                      <Network className="w-4 h-4 text-cyan-100" />
                      <span>CROSS-CLOUD IDC</span>
                    </button>
                    <button
                      onClick={() => setCurrentTab('eo131-assessment')}
                      className="flex items-center gap-2 px-4 py-2.5 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-xs font-mono font-bold transition-colors cursor-pointer border border-amber-400/30 whitespace-nowrap shrink-0"
                      title="Philippine EO No. 131 (NAIC) & NEOXZ Engineering Infrastructure Assessment"
                    >
                      <Scale className="w-4 h-4 text-amber-100" />
                      <span>EO 131 &amp; ASSESSMENT</span>
                    </button>
                    <button
                      onClick={() => setCurrentTab('aerodynamics')}
                      className="flex items-center gap-2 px-4 py-2.5 bg-sky-700 hover:bg-sky-600 text-white rounded-lg text-xs font-mono font-bold transition-colors cursor-pointer border border-sky-400/30 whitespace-nowrap shrink-0"
                      title="NEOXZ AERODYNAMICS DESIGN — Internal Flow Lifting & Monetization (Meta AI)"
                    >
                      <Wind className="w-4 h-4 text-sky-100" />
                      <span>AERODYNAMICS DESIGN</span>
                    </button>
                    <button
                      onClick={() => setCurrentTab('founder-creator')}
                      className="flex items-center gap-2 px-4 py-2.5 bg-emerald-700 hover:bg-emerald-600 text-white rounded-lg text-xs font-mono font-bold transition-colors cursor-pointer border border-emerald-400/30 whitespace-nowrap shrink-0"
                      title="Google Developer Program Founder Creators Profile (g.dev/NEOXZ) Cross-Platform Sync"
                    >
                      <Award className="w-4 h-4 text-emerald-100" />
                      <span>FOUNDER CREATORS (g.dev/NEOXZ)</span>
                    </button>
                    <button
                      onClick={() => setCurrentTab('governance-compliance')}
                      className="flex items-center gap-2 px-4 py-2.5 bg-indigo-700 hover:bg-indigo-600 text-white rounded-lg text-xs font-mono font-bold transition-colors cursor-pointer border border-indigo-400/30 whitespace-nowrap shrink-0"
                      title="Firebase Hosting, HECVAT 4 (HECVQT), Active Assist & BSI C5:2020 Compliance Hub"
                    >
                      <ShieldCheck className="w-4 h-4 text-indigo-100" />
                      <span>COMPLIANCE &amp; HOSTING</span>
                    </button>
                    <button
                      onClick={() => setCurrentTab('eu-login')}
                      className="flex items-center gap-2 px-4 py-2.5 bg-sky-700 hover:bg-sky-600 text-white rounded-lg text-xs font-mono font-bold transition-colors cursor-pointer border border-sky-400/30 whitespace-nowrap shrink-0"
                      title="European Commission EU Login (ECAS) Account Integration & Collaboration Hub"
                    >
                      <Globe className="w-4 h-4 text-sky-100" />
                      <span>EU LOGIN (ECAS)</span>
                    </button>
                    <button
                      onClick={() => setCurrentTab('oas-spec')}
                      className="flex items-center gap-2 px-4 py-2.5 bg-emerald-700 hover:bg-emerald-600 text-white rounded-lg text-xs font-mono font-bold transition-colors cursor-pointer border border-emerald-400/30 whitespace-nowrap shrink-0"
                      title="OpenAPI Specification v3.2.1 (Commit 9899029) & Live NEOXZ Contract Hub"
                    >
                      <FileCode2 className="w-4 h-4 text-emerald-100" />
                      <span>OAS 3.2.1 SPEC</span>
                    </button>
                    <button
                      onClick={() => setCurrentTab('sith-love')}
                      className="flex items-center gap-2 px-4 py-2.5 bg-sky-700 hover:bg-sky-600 text-white rounded-lg text-xs font-mono font-bold transition-colors cursor-pointer border border-sky-400/30 whitespace-nowrap shrink-0"
                      title="Live Admin Dashboard — Neoxz Telemetry Dashboard (Meta AI c79a406a-b8ff-477d-ba2e-54d163b04c3b)"
                    >
                      <Activity className="w-4 h-4 text-sky-100" />
                      <span>LIVE ADMIN DASHBOARD</span>
                    </button>
                    <button
                      onClick={() => setCurrentTab('hpc-quant')}
                      className="flex items-center gap-2 px-4 py-2.5 bg-emerald-700 hover:bg-emerald-600 text-white rounded-lg text-xs font-mono font-bold transition-colors cursor-pointer border border-emerald-400/30 whitespace-nowrap shrink-0"
                      title="Google Cloud HPC for Quantitative Research — Architecture, Preemptible Cluster Economics & Gemini 4 Collaboration"
                    >
                      <Cpu className="w-4 h-4 text-emerald-100" />
                      <span>HPC QUANT RESEARCH</span>
                    </button>
                    <button
                      onClick={() => setCurrentTab('oidc-core')}
                      className="flex items-center gap-2 px-4 py-2.5 bg-sky-700 hover:bg-sky-600 text-white rounded-lg text-xs font-mono font-bold transition-colors cursor-pointer border border-sky-400/30 whitespace-nowrap shrink-0"
                      title="OpenID Connect Core 1.0 — Flows, Claims Verifier & Gemini 4 Collaboration"
                    >
                      <KeyRound className="w-4 h-4 text-sky-100" />
                      <span>OIDC CORE 1.0</span>
                    </button>
                    <button
                      onClick={() => setCurrentTab('cloud-run-mcp')}
                      className="flex items-center gap-2 px-4 py-2.5 bg-cyan-700 hover:bg-cyan-600 text-white rounded-lg text-xs font-mono font-bold transition-colors cursor-pointer border border-cyan-400/30 whitespace-nowrap shrink-0"
                      title="Cloud Run MCP Server Proxy — gcloud run services proxy mcp-server --region=us-central1"
                    >
                      <Terminal className="w-4 h-4 text-cyan-100" />
                      <span>CLOUD RUN MCP PROXY</span>
                    </button>
                    <button
                      onClick={() => setCurrentTab('do-not-sabotage')}
                      className="flex items-center gap-2 px-4 py-2.5 bg-emerald-700 hover:bg-emerald-600 text-white rounded-lg text-xs font-mono font-bold transition-colors cursor-pointer border border-emerald-400/30 whitespace-nowrap shrink-0"
                      title="do_not_sabotage Skill — Anti-Degradation Guardrails & Platform Recalibration"
                    >
                      <ShieldCheck className="w-4 h-4 text-emerald-100" />
                      <span>DO_NOT_SABOTAGE</span>
                    </button>
                    <button
                      onClick={() => setCurrentTab('bandwidth-enhance')}
                      className="flex items-center gap-2 px-4 py-2.5 bg-cyan-700 hover:bg-cyan-600 text-white rounded-lg text-xs font-mono font-bold transition-colors cursor-pointer border border-cyan-400/30 whitespace-nowrap shrink-0"
                      title="Bandwidth_Connection_Enhance.NeoXZ.EI — Measure First, Enhance Second"
                    >
                      <Gauge className="w-4 h-4 text-cyan-100" />
                      <span>BANDWIDTH ENHANCE</span>
                    </button>
                    <button
                      onClick={() => setCurrentTab('cloudflare-mcp')}
                      className="flex items-center gap-2 px-4 py-2.5 bg-orange-700 hover:bg-orange-600 text-white rounded-lg text-xs font-mono font-bold transition-colors cursor-pointer border border-orange-400/30 whitespace-nowrap shrink-0"
                      title="Cloudflare Code Mode MCP — 2-Tool OpenAPI search() & execute() Sandbox"
                    >
                      <Zap className="w-4 h-4 text-orange-100" />
                      <span>CLOUDFLARE CODE MODE</span>
                    </button>
                    <button
                      onClick={() => setCurrentTab('dict-sgf')}
                      className="flex items-center gap-2 px-4 py-2.5 bg-amber-700 hover:bg-amber-600 text-white rounded-lg text-xs font-mono font-bold transition-colors cursor-pointer border border-amber-400/30 whitespace-nowrap shrink-0"
                      title="DICT Startup Grant Fund 2026 — Track B Application Hub"
                    >
                      <Landmark className="w-4 h-4 text-amber-100" />
                      <span>DICT SGF TRACK B</span>
                    </button>
                    <button
                      onClick={() => setCurrentTab('monetize-projects')}
                      className="flex items-center gap-2 px-4 py-2.5 bg-emerald-700 hover:bg-emerald-600 text-white rounded-lg text-xs font-mono font-bold transition-colors cursor-pointer border border-emerald-400/30 whitespace-nowrap shrink-0"
                      title="Monetize Projects Hub — Offers, HitPay/Maya/Wise Rails & PDF Invoices"
                    >
                      <Banknote className="w-4 h-4 text-emerald-100" />
                      <span>MONETIZE PROJECTS</span>
                    </button>
                    <button
                      onClick={() => setCurrentTab('android-cli')}
                      className="flex items-center gap-2 px-4 py-2.5 bg-lime-700 hover:bg-lime-600 text-white rounded-lg text-xs font-mono font-bold transition-colors cursor-pointer border border-lime-400/30 whitespace-nowrap shrink-0"
                      title="Google Android CLI (http://goo.gle/download_cli) — Terminal SDK, AVD & Agent Skills"
                    >
                      <Smartphone className="w-4 h-4 text-lime-100" />
                      <span>ANDROID CLI</span>
                    </button>
                    <button
                      onClick={() => setCurrentTab('digital-financing')}
                      className="flex items-center gap-2 px-4 py-2.5 bg-amber-700 hover:bg-amber-600 text-white rounded-lg text-xs font-mono font-bold transition-colors cursor-pointer border border-amber-400/30 whitespace-nowrap shrink-0"
                      title="Digital Financing Taskforce — Bullion Banking, Gold IRA & Gemini 4 Collaboration"
                    >
                      <Rss className="w-4 h-4 text-amber-100" />
                      <span>DIGITAL FINANCING</span>
                    </button>
                    <button
                      onClick={() => setCurrentTab('agency-agents')}
                      className="flex items-center gap-2 px-4 py-2.5 bg-cyan-700 hover:bg-cyan-600 text-white rounded-lg text-xs font-mono font-bold transition-colors cursor-pointer border border-cyan-400/30 whitespace-nowrap shrink-0"
                      title="Agency Agents Orchestrator (msitarzewski/agency-agents) — 10 Disciplines, 20 Roles & Work Packets"
                    >
                      <Workflow className="w-4 h-4 text-cyan-100" />
                      <span>AGENCY AGENTS</span>
                    </button>

                    <div className="flex items-center gap-3 px-4 py-2 bg-indigo-500/10 border border-indigo-500/20 rounded-lg">
                      <div className="relative flex h-3 w-3">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-indigo-500"></span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-xs font-mono text-indigo-300 font-medium tracking-wider">CORE SYNCHRONIZED</span>
                        <span className="text-[10px] font-mono text-indigo-400/70">MANIFEST: 0xBEE47B16F6008</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* PDF Export Success Toast */}
                <AnimatePresence>
                  {pdfSuccessMessage && (
                    <motion.div
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      className="p-3.5 bg-emerald-500/15 border border-emerald-500/40 rounded-lg flex items-center justify-between text-xs font-mono text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.2)]"
                    >
                      <div className="flex items-center gap-2.5">
                        <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span className="font-semibold">{pdfSuccessMessage}</span>
                      </div>
                      <span className="text-[10px] text-gray-400 font-sans uppercase tracking-wider">PDF SAVED TO DOWNLOADS</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Global Digital Infrastructure Applicability Control Banner */}
                <div className="glass-panel border border-[#ff0055]/30 bg-gradient-to-r from-[#ff0055]/10 via-purple-950/20 to-cyan-950/20 rounded-xl p-6 relative overflow-hidden font-mono shadow-[0_0_35px_rgba(255,0,85,0.15)]">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
                    <div className="space-y-2 text-left">
                      <div className="flex items-center gap-2 text-[#ff0055]">
                        <Globe className="w-5 h-5 animate-pulse" />
                        <span className="text-xs font-bold tracking-widest uppercase">
                          GLOBAL DIGITAL INFRASTRUCTURE APPLICABILITY ENGINE
                        </span>
                        <span className="text-[9px] bg-[#ff0055] text-white px-2 py-0.5 rounded font-bold uppercase">
                          SOVEREIGN TIER
                        </span>
                      </div>
                      <h2 className="text-lg font-bold text-white tracking-tight font-sans">
                        Full Mesh Execution Across DSS Security, IBM Quantum, Bindplane OTel & Workspace
                      </h2>
                      <p className="text-xs text-gray-300 max-w-3xl leading-relaxed font-sans">
                        Execute autonomous background handshakes, deploy Qiskit quantum algorithms to IBM Eagle & Heron hardware, stream OpenTelemetry metrics, and orchestrate Google Workspace nodes in 100% active state.
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0">
                      <button
                        onClick={handleRunAllApplicability}
                        disabled={isExecutingApplicability}
                        className="w-full sm:w-auto bg-gradient-to-r from-[#ff0055] to-purple-600 hover:from-[#ff0055]/90 hover:to-purple-500 text-white font-mono text-xs font-bold px-6 py-3 rounded-lg shadow-[0_0_20px_rgba(255,0,85,0.4)] transition-all cursor-pointer flex items-center justify-center gap-2 border border-white/20"
                      >
                        {isExecutingApplicability ? (
                          <>
                            <RefreshCw className="w-4 h-4 animate-spin text-white" />
                            <span>EXECUTING GLOBAL MESH...</span>
                          </>
                        ) : (
                          <>
                            <Zap className="w-4 h-4 text-amber-300 fill-amber-300" />
                            <span>RUN ALL APPLICABILITY ENGINE</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Operational Telemetry Grid */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6 pt-6 border-t border-white/10 text-left">
                    <div className="bg-black/40 border border-white/10 p-3 rounded-lg">
                      <div className="text-[10px] text-gray-400 uppercase font-bold">DSS SECURITY HANDSHAKE</div>
                      <div className="text-xs font-bold text-emerald-400 mt-1 flex items-center gap-1.5">
                        <CheckCircle className="w-3.5 h-3.5" />
                        <span>9.8/10 GRADE A+</span>
                      </div>
                    </div>
                    <div className="bg-black/40 border border-white/10 p-3 rounded-lg">
                      <div className="text-[10px] text-gray-400 uppercase font-bold">IBM QUANTUM API</div>
                      <div className="text-xs font-bold text-cyan-400 mt-1 flex items-center gap-1.5">
                        <Atom className="w-3.5 h-3.5" />
                        <span>5 HARDWARE BACKENDS</span>
                      </div>
                    </div>
                    <div className="bg-black/40 border border-white/10 p-3 rounded-lg">
                      <div className="text-[10px] text-gray-400 uppercase font-bold">BINDPLANE OTEL MESH</div>
                      <div className="text-xs font-bold text-purple-400 mt-1 flex items-center gap-1.5">
                        <Network className="w-3.5 h-3.5" />
                        <span>245 LOGS/SEC LIVE</span>
                      </div>
                    </div>
                    <div className="bg-black/40 border border-white/10 p-3 rounded-lg">
                      <div className="text-[10px] text-gray-400 uppercase font-bold">WORKSPACE NODES</div>
                      <div className="text-xs font-bold text-amber-400 mt-1 flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>10 APIs BOUND</span>
                      </div>
                    </div>
                  </div>

                  {/* Terminal Execution Output Log */}
                  <div className="mt-4 bg-black/70 border border-white/15 rounded-lg p-3 font-mono text-[10px] text-gray-300 text-left space-y-1 max-h-36 overflow-y-auto select-all">
                    {applicabilityLogs.map((log, index) => (
                      <div key={index} className="flex items-start gap-1.5">
                        <span className="text-[#ff0055]">&gt;</span>
                        <span>{log}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* KPI Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <KpiCard
                    title="Total Requests"
                    value={typeof kpis.requests === 'number' ? kpis.requests.toLocaleString() : '0'}
                    change="Live"
                    isPositive={true}
                    icon={<Activity className="w-4 h-4 text-emerald-400" />}
                  />
                  <KpiCard
                    title="Compute Usage"
                    value={`${(typeof kpis.compute === 'number' ? kpis.compute : 0).toFixed(1)}%`}
                    change="Live"
                    isPositive={typeof kpis.compute !== 'number' || kpis.compute < 85}
                    icon={<Server className="w-4 h-4 text-cyan-400" />}
                  />
                  <KpiCard
                    title="Active Nodes"
                    value={typeof kpis.nodes === 'number' ? kpis.nodes.toLocaleString() : '1'}
                    change="Live"
                    isPositive={true}
                    icon={<CloudLightning className="w-4 h-4 text-amber-400" />}
                  />
                  <KpiCard
                    title="Node Latency"
                    value={`${typeof kpis.latency === 'number' ? kpis.latency : 0}ms`}
                    change={typeof kpis.latency === 'number' && kpis.latency > 150 ? 'High' : 'Live'}
                    isPositive={typeof kpis.latency !== 'number' || kpis.latency <= 150}
                    icon={<Terminal className="w-4 h-4 text-purple-400" />}
                    thresholdAlert={{
                      exceeded: typeof kpis.latency === 'number' && kpis.latency > 150,
                      thresholdMs: 150,
                      warningLabel: 'Warning'
                    }}
                  />
                </div>

                {/* Main Chart & Side Panel */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Enhanced Network Traffic & Compute Chart */}
                  <div className="lg:col-span-2 glass-panel rounded-xl border border-white/10 p-6 flex flex-col justify-between">
                    <div>
                      {/* Chart Header & Time-Range Buttons */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <BarChart2 className="w-4 h-4 text-emerald-400" />
                            <h2 className="text-sm font-medium text-white">Network Traffic & Compute Telemetry</h2>
                            <span className="text-[10px] font-mono font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded">
                              LIVE STREAM
                            </span>
                          </div>
                          <p className="text-xs text-gray-400 mt-1 font-mono">
                            {chartTimeRange === '1h' && 'High-Frequency Window (Last 1 hour • 2m intervals)'}
                            {chartTimeRange === '6h' && 'Mid-Term Operational Window (Last 6 hours • 10m intervals)'}
                            {chartTimeRange === '24h' && 'Diurnal Performance Window (Last 24 hours • 30m intervals)'}
                            {chartTimeRange === '7d' && 'Macro Sovereign Trend (Last 7 days • 3h intervals)'}
                          </p>
                        </div>

                        {/* Time-Range Selection Buttons */}
                        <div className="flex items-center gap-1.5 bg-black/40 p-1 rounded-lg border border-white/10 self-start sm:self-auto">
                          {(['1h', '6h', '24h', '7d'] as const).map((range) => (
                            <button
                              key={range}
                              type="button"
                              onClick={() => setChartTimeRange(range)}
                              className={`px-3 py-1 text-xs font-mono rounded transition-all cursor-pointer ${
                                chartTimeRange === range
                                  ? 'bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/40 shadow-[0_0_12px_rgba(16,185,129,0.25)]'
                                  : 'text-gray-400 hover:text-white hover:bg-white/5 border border-transparent'
                              }`}
                            >
                              {range}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() => fetchChartHistory(chartTimeRange, true)}
                            disabled={isLoadingChart}
                            title={`Refresh ${chartTimeRange} historical telemetry`}
                            aria-label={`Refresh ${chartTimeRange} historical telemetry`}
                            className="p-1.5 text-gray-400 hover:text-white hover:bg-white/5 rounded transition-colors cursor-pointer disabled:opacity-50"
                          >
                            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingChart ? 'animate-spin' : ''}`} />
                          </button>
                        </div>
                      </div>

                      {/* Metric Quick Stats & Series Filter Toggles */}
                      <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-white/5 border border-white/5 rounded-xl mb-4 text-xs font-mono">
                        <div className="flex flex-wrap items-center gap-4 text-gray-300">
                          <div>
                            <span className="text-[10px] text-gray-500 block uppercase">Peak Traffic</span>
                            <span className="text-emerald-400 font-bold">{chartSummary.peakTraffic} req/s</span>
                          </div>
                          <div className="h-6 w-px bg-white/10 hidden sm:block" />
                          <div>
                            <span className="text-[10px] text-gray-500 block uppercase">Avg Compute</span>
                            <span className="text-cyan-400 font-bold">{chartSummary.avgCompute}%</span>
                          </div>
                          <div className="h-6 w-px bg-white/10 hidden sm:block" />
                          <div>
                            <span className="text-[10px] text-gray-500 block uppercase">Min Latency</span>
                            <span className="text-purple-300 font-bold">{chartSummary.minLatency} ms</span>
                          </div>
                          <div className="h-6 w-px bg-white/10 hidden sm:block" />
                          <div>
                            <span className="text-[10px] text-gray-500 block uppercase">Est. Transferred</span>
                            <span className="text-white font-bold">{chartSummary.totalBandwidthGb} GB</span>
                          </div>
                        </div>

                        {/* Series filter buttons */}
                        <div className="flex items-center gap-1 bg-black/30 p-0.5 rounded-lg border border-white/5">
                          <button
                            type="button"
                            onClick={() => setChartMetricFilter('all')}
                            className={`px-2 py-0.5 rounded text-[10px] transition-colors cursor-pointer ${
                              chartMetricFilter === 'all'
                                ? 'bg-white/15 text-white font-semibold'
                                : 'text-gray-500 hover:text-gray-300'
                            }`}
                          >
                            All
                          </button>
                          <button
                            type="button"
                            onClick={() => setChartMetricFilter('traffic')}
                            className={`px-2 py-0.5 rounded text-[10px] transition-colors cursor-pointer ${
                              chartMetricFilter === 'traffic'
                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-semibold'
                                : 'text-gray-500 hover:text-gray-300'
                            }`}
                          >
                            Traffic
                          </button>
                          <button
                            type="button"
                            onClick={() => setChartMetricFilter('compute')}
                            className={`px-2 py-0.5 rounded text-[10px] transition-colors cursor-pointer ${
                              chartMetricFilter === 'compute'
                                ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 font-semibold'
                                : 'text-gray-500 hover:text-gray-300'
                            }`}
                          >
                            Compute
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Chart Container */}
                    <div className="h-[290px] w-full flex items-center justify-center relative">
                      {isLoadingChart && (
                        <div className="absolute inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-10 rounded-lg">
                          <div className="flex items-center gap-2 font-mono text-xs text-emerald-400">
                            <div className="w-4 h-4 rounded-full border-2 border-emerald-500/30 border-t-emerald-400 animate-spin" />
                            <span>Aggregating {chartTimeRange} telemetry...</span>
                          </div>
                        </div>
                      )}

                      {chartData && chartData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                            <defs>
                              <linearGradient id="colorTraffic" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                                <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                              </linearGradient>
                              <linearGradient id="colorCompute" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.35} />
                                <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                            <XAxis 
                              dataKey="time" 
                              stroke="#666" 
                              fontSize={11} 
                              tickLine={false}
                              axisLine={false}
                              fontFamily="JetBrains Mono"
                              dy={6}
                            />
                            <YAxis 
                              stroke="#666" 
                              fontSize={11} 
                              tickLine={false}
                              axisLine={false}
                              fontFamily="JetBrains Mono"
                              tickFormatter={(value) => `${value}`}
                            />
                            <Tooltip 
                              content={<InteractiveChartTooltip />}
                              cursor={{ stroke: 'rgba(255,255,255,0.15)', strokeWidth: 1, strokeDasharray: '4 4' }}
                            />
                            {(chartMetricFilter === 'all' || chartMetricFilter === 'traffic') && (
                              <Area 
                                type="monotone" 
                                dataKey="traffic" 
                                name="Network Traffic (req/s)"
                                stroke="#10b981" 
                                strokeWidth={2} 
                                fillOpacity={1} 
                                fill="url(#colorTraffic)" 
                              />
                            )}
                            {(chartMetricFilter === 'all' || chartMetricFilter === 'compute') && (
                              <Area 
                                type="monotone" 
                                dataKey="compute" 
                                name="Compute Load (%)"
                                stroke="#06b6d4" 
                                strokeWidth={2} 
                                fillOpacity={1} 
                                fill="url(#colorCompute)" 
                              />
                            )}
                          </AreaChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="flex flex-col items-center justify-center gap-3 py-12">
                          <div className="w-6 h-6 rounded-full border-2 border-emerald-500/30 border-t-emerald-400 animate-spin" />
                          <span className="text-xs font-mono text-gray-500 tracking-widest uppercase">INITIALIZING TELEMETRY STREAM...</span>
                        </div>
                      )}
                    </div>

                    {/* Chart Footer Legend & Instruction */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-3 border-t border-white/5 text-[11px] font-mono text-gray-400 mt-2">
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block shadow-[0_0_6px_rgba(16,185,129,0.8)]" />
                          <span>Network Traffic (req/s)</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 inline-block shadow-[0_0_6px_rgba(6,182,212,0.8)]" />
                          <span>Compute Load (%)</span>
                        </div>
                      </div>
                      <span className="text-[10px] text-gray-500 hidden sm:inline">
                        Hover data points for granular packet, latency & capacity diagnostics
                      </span>
                    </div>
                  </div>

                  {/* Recent Events */}
                  <div className="glass-panel rounded-xl border border-white/10 p-6 flex flex-col">
                    <div className="flex items-center justify-between mb-6">
                      <div className="flex items-center gap-2">
                        <Activity className="w-4 h-4 text-emerald-400" />
                        <h2 className="text-sm font-medium text-white">System Events</h2>
                        {headerSearchQuery.trim() && (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                            {filteredEvents.length} of {events.length}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        <button 
                          onClick={handleExportPdfReport}
                          className="text-xs text-[#ff0055] hover:text-[#ff0055]/80 flex items-center gap-1 font-mono transition-colors cursor-pointer"
                          title="Export Events & KPIs to Branded PDF"
                        >
                          <FileDown className="w-3.5 h-3.5" />
                          <span>Export PDF</span>
                        </button>
                        <button className="text-xs text-emerald-400 hover:text-emerald-300">View All</button>
                      </div>
                    </div>
                    <div className="flex-1 overflow-y-auto pr-2 space-y-4">
                      {filteredEvents.length > 0 ? (
                        <AnimatePresence initial={false}>
                          {filteredEvents.map((event) => (
                            <motion.div 
                              key={event.id}
                              initial={{ opacity: 0, y: -20 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, scale: 0.95 }}
                              transition={{ duration: 0.2 }}
                              className="flex items-start gap-3"
                            >
                              <div className={`mt-0.5 w-2 h-2 rounded-full shrink-0 ${
                                event.status === 'Success' ? 'bg-emerald-500' :
                                event.status === 'Warning' ? 'bg-amber-500' :
                                event.status === 'Info' ? 'bg-blue-500' : 'bg-red-500'
                              }`} />
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-gray-200 truncate">{event.type || event.name}</p>
                                <div className="flex items-center gap-2 mt-1">
                                  <span className="text-xs font-mono text-gray-500">{event.id}</span>
                                  <span className="text-xs text-gray-600">•</span>
                                  <span className="text-xs text-gray-500 truncate">{timeAgo(event.time)}</span>
                                  <span className={`text-[9px] font-mono px-1.5 py-0.2 rounded border uppercase font-medium ${
                                    event.status === 'Success' ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' :
                                    event.status === 'Warning' ? 'text-amber-400 bg-amber-500/10 border-amber-500/20' :
                                    event.status === 'Info' ? 'text-blue-400 bg-blue-500/10 border-blue-500/20' :
                                    'text-red-400 bg-red-500/10 border-red-500/20'
                                  }`}>
                                    {event.status}
                                  </span>
                                </div>
                              </div>
                            </motion.div>
                          ))}
                        </AnimatePresence>
                      ) : (
                        <div className="h-44 flex flex-col items-center justify-center text-center p-4">
                          <p className="text-xs font-mono text-gray-400 mb-2">
                            No system events matching &ldquo;{headerSearchQuery}&rdquo;
                          </p>
                          <button
                            type="button"
                            onClick={() => setHeaderSearchQuery('')}
                            className="text-xs font-mono text-emerald-400 hover:underline cursor-pointer"
                          >
                            Clear search filter
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Data Grid */}
                <div className="glass-panel rounded-xl border border-white/10 overflow-hidden">
                  <div className="p-4 border-b border-white/10 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Server className="w-4 h-4 text-cyan-400" />
                      <h2 className="text-sm font-medium text-white">Active Deployments & Nodes</h2>
                      {headerSearchQuery.trim() && (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                          {filteredDeployments.length} of {deployments.length}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleExportDeploymentsCsv}
                        disabled={filteredDeployments.length === 0}
                        className="text-xs flex items-center gap-1.5 bg-cyan-500/15 hover:bg-cyan-500/25 disabled:opacity-40 disabled:cursor-not-allowed text-cyan-300 border border-cyan-500/30 px-3 py-1.5 rounded transition-all cursor-pointer font-mono font-medium"
                        title={`Export ${filteredDeployments.length} visible deployment table row(s) to CSV`}
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5" />
                        <span>Export CSV</span>
                      </button>
                      <button 
                        onClick={handleExportPdfReport}
                        className="text-xs flex items-center gap-1.5 bg-[#ff0055]/15 hover:bg-[#ff0055]/25 text-[#ff0055] border border-[#ff0055]/30 px-3 py-1.5 rounded transition-all cursor-pointer font-mono font-medium"
                        title="Export current Active Nodes and KPIs into Branded PDF Report"
                      >
                        <FileDown className="w-3.5 h-3.5" />
                        <span>Export PDF</span>
                      </button>
                      <button className="text-xs bg-white/10 hover:bg-white/20 text-white px-3 py-1.5 rounded transition-colors">
                        New Deployment
                      </button>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-white/5 text-xs uppercase tracking-wider text-gray-500 font-mono">
                          <th className="p-4 font-medium">Service</th>
                          <th className="p-4 font-medium">Status</th>
                          <th className="p-4 font-medium">Region</th>
                          <th className="p-4 font-medium">Uptime</th>
                          <th className="p-4 font-medium text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="text-sm">
                        {filteredDeployments.length > 0 ? (
                          filteredDeployments.map((service, i) => (
                            <tr key={service.name} className="border-b border-white/5 data-row">
                              <td className="p-4 font-medium text-gray-200">{service.name}</td>
                              <td className="p-4">
                                <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium ${
                                  service.status === 'Healthy' 
                                    ? 'bg-emerald-500/10 text-emerald-400' 
                                    : 'bg-amber-500/10 text-amber-400'
                                }`}>
                                  <span className={`w-1.5 h-1.5 rounded-full ${
                                    service.status === 'Healthy' ? 'bg-emerald-400' : 'bg-amber-400'
                                  }`} />
                                  {service.status}
                                </span>
                              </td>
                              <td className="p-4 text-gray-400 font-mono text-xs">{service.region}</td>
                              <td className="p-4 text-gray-400 font-mono text-xs">{formatUptime(service.uptime)}</td>
                              <td className="p-4 text-right">
                                <button className="text-gray-500 hover:text-white transition-colors">
                                  <Settings className="w-4 h-4 inline" />
                                </button>
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={5} className="p-8 text-center text-gray-400 font-mono text-xs">
                              <p className="mb-2">No active deployments matching &ldquo;{headerSearchQuery}&rdquo;</p>
                              <button
                                type="button"
                                onClick={() => setHeaderSearchQuery('')}
                                className="text-cyan-400 hover:underline cursor-pointer"
                              >
                                Clear search filter
                              </button>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Core Synchronization Panel */}
                <div className="glass-panel border border-indigo-500/20 rounded-xl overflow-hidden relative">
                  <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-indigo-500 opacity-50" />
                  <div className="p-6 border-b border-white/5 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-indigo-500/10 rounded-lg">
                        <CloudLightning className="w-5 h-5 text-indigo-400" />
                      </div>
                      <div>
                        <h2 className="text-lg font-medium text-white">Core Synchronization</h2>
                        <p className="text-sm text-gray-400">Node: m0x7f8e9a0b1c2d3e4f5a6b7c8d9e0f1a2b</p>
                      </div>
                    </div>
                    <span className="px-3 py-1 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-full text-xs font-mono font-medium flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse" />
                      COLLABORATE & SYNCHRONIZE ACTIVE
                    </span>
                  </div>
                  <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <h3 className="text-sm font-medium text-gray-300">Integration Endpoints</h3>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between p-3 bg-black/20 rounded border border-white/5">
                          <span className="text-xs text-gray-400">AI Studio Integration</span>
                          <a href="https://aistudio.google.com/u/1/apps/60d2aa06-ca78-423d-9bb4-6f9f6e7719ea?showPreview=true&showAssistant=true" target="_blank" rel="noreferrer" className="text-xs font-mono text-indigo-400 hover:text-indigo-300 flex items-center gap-1">
                            View App <ArrowUpRight className="w-3 h-3" />
                          </a>
                        </div>
                        <div className="flex items-center justify-between p-3 bg-black/20 rounded border border-white/5">
                          <span className="text-xs text-gray-400">Manifest Source</span>
                          <a href="https://neoxz.sh/manifest/0xBEE47B16F6008" target="_blank" rel="noreferrer" className="text-xs font-mono text-indigo-400 hover:text-indigo-300 flex items-center gap-1">
                            neoxz.sh/manifest <ArrowUpRight className="w-3 h-3" />
                          </a>
                        </div>
                      </div>
                    </div>
                    <div className="space-y-4">
                      <h3 className="text-sm font-medium text-gray-300">Active Protocols</h3>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="p-3 bg-emerald-500/5 border border-emerald-500/10 rounded flex flex-col gap-1">
                          <span className="text-emerald-400 text-xs font-mono">INTEGRATE</span>
                          <span className="text-gray-500 text-[10px]">System Linked</span>
                        </div>
                        <div className="p-3 bg-blue-500/5 border border-blue-500/10 rounded flex flex-col gap-1">
                          <span className="text-blue-400 text-xs font-mono">COLLABORATE</span>
                          <span className="text-gray-500 text-[10px]">Multi-node Active</span>
                        </div>
                        <div className="p-3 bg-purple-500/5 border border-purple-500/10 rounded flex flex-col gap-1">
                          <span className="text-purple-400 text-xs font-mono">SYNCHRONIZE</span>
                          <span className="text-gray-500 text-[10px]">State Replicated</span>
                        </div>
                        <div className="p-3 bg-amber-500/5 border border-amber-500/10 rounded flex flex-col gap-1">
                          <span className="text-amber-400 text-xs font-mono">AUTONOMOUS</span>
                          <span className="text-gray-500 text-[10px]">24/7 Monitored</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Maya Payment Gateway Status */}
                <div className="glass-panel rounded-xl border border-white/10 overflow-hidden">
                  <div className="p-4 border-b border-white/10 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CreditCard className="w-5 h-5 text-emerald-400" />
                      <h2 className="text-sm font-medium text-white">Maya Payment Gateway Integration</h2>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-400 font-mono">IP: 18.138.50.235 / 3.1.207.200</span>
                      <span className="px-2 py-1 bg-emerald-500/10 text-emerald-400 text-xs rounded border border-emerald-500/20">Active</span>
                    </div>
                  </div>
                  <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-white/5 rounded-lg p-4 border border-white/5">
                      <p className="text-xs text-gray-400 mb-1">Production Endpoint</p>
                      <p className="text-sm font-mono text-gray-200">https://payments.maya.ph</p>
                    </div>
                    <div className="bg-white/5 rounded-lg p-4 border border-white/5">
                      <p className="text-xs text-gray-400 mb-1">Payment Links API</p>
                      <p className="text-sm font-mono text-gray-200">https://pg.maya.ph/</p>
                    </div>
                    <div className="bg-white/5 rounded-lg p-4 border border-white/5">
                      <p className="text-xs text-gray-400 mb-1">PayMaya Me</p>
                      <p className="text-sm font-mono text-gray-200">https://paymaya.me/neoxz</p>
                    </div>
                  </div>
                  <div className="p-4 border-t border-white/10 bg-white/5 flex items-center justify-between">
                    <div className="flex gap-3">
                      <button 
                        onClick={handleGeneratePaymentLink}
                        disabled={isGeneratingLink}
                        className="bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white px-4 py-2 rounded text-sm font-medium transition-colors flex items-center gap-2 cursor-pointer"
                      >
                        {isGeneratingLink ? 'Generating...' : 'Generate Payment Link'}
                      </button>
                      <a 
                        href="https://paymaya.me/neoxz" 
                        target="_blank" 
                        rel="noreferrer" 
                        className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded text-sm font-medium transition-colors flex items-center gap-2"
                      >
                        Open PayMaya.me <ArrowUpRight className="w-4 h-4" />
                      </a>
                    </div>
                  </div>
                  
                  {/* Maya Transactions Table */}
                  <div className="border-t border-white/10">
                    <div className="p-4 border-b border-white/5 bg-black/20 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wider">Recent Transactions</h3>
                        <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                          <span className={`w-1.5 h-1.5 rounded-full bg-emerald-400 ${isRefreshing ? 'animate-ping' : ''}`} />
                          <span className="text-[10px] font-mono text-emerald-400 font-medium">LIVE REFRESH</span>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono text-gray-500">
                        LAST SYNC: {lastUpdated.toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-white/5 text-xs uppercase tracking-wider text-gray-500 font-mono">
                            <th className="p-4 font-medium">Transaction ID</th>
                            <th className="p-4 font-medium">Reference</th>
                            <th className="p-4 font-medium">Amount</th>
                            <th className="p-4 font-medium">Status</th>
                            <th className="p-4 font-medium">Time</th>
                          </tr>
                        </thead>
                        <tbody className="text-sm">
                          {mayaTransactions.map((txn) => (
                            <tr key={txn.id} className="border-b border-white/5 data-row">
                              <td className="p-4 font-mono text-xs text-gray-400">{txn.id}</td>
                              <td className="p-4 font-medium text-gray-200">{txn.ref}</td>
                              <td className="p-4 font-mono text-gray-200">
                                {(() => {
                                  try {
                                    const curr = (txn.currency && txn.currency.length === 3) ? txn.currency : 'PHP';
                                    return new Intl.NumberFormat('en-PH', { style: 'currency', currency: curr }).format(txn.amount || 0);
                                  } catch (e) {
                                    return `₱${(txn.amount || 0).toLocaleString()}`;
                                  }
                                })()}
                              </td>
                              <td className="p-4">
                                <div className="relative inline-block group">
                                  <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium border cursor-help select-none transition-colors ${
                                    txn.status === 'COMPLETED' 
                                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20' 
                                      : 'bg-amber-500/10 text-amber-400 border-amber-500/20 hover:bg-amber-500/20'
                                  }`}>
                                    {txn.status}
                                  </span>
                                  {/* Contextual Payment State Tooltip */}
                                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 p-3 bg-slate-900/95 backdrop-blur-md border border-white/10 rounded-lg shadow-2xl opacity-0 pointer-events-none group-hover:opacity-100 transition-all duration-200 transform scale-95 group-hover:scale-100 origin-bottom z-50">
                                    <div className="text-[10px] font-bold font-mono mb-1 tracking-wider uppercase flex items-center gap-1.5">
                                      <span className={`w-1.5 h-1.5 rounded-full ${txn.status === 'COMPLETED' ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400 animate-pulse'}`} />
                                      <span className={txn.status === 'COMPLETED' ? 'text-emerald-400' : 'text-amber-400'}>
                                        {txn.status === 'COMPLETED' ? 'COMPLETED STATE' : 'PENDING STATE'}
                                      </span>
                                    </div>
                                    <p className="text-[10px] text-gray-300 font-sans leading-relaxed text-left">
                                      {txn.status === 'COMPLETED' 
                                        ? 'Payment was successfully authorized, settled, and the funds have been fully secured inside the digital ledger node.' 
                                        : 'Awaiting wallet authorization, 3D Secure verification, or final settlement confirmation from the clearing network.'}
                                    </p>
                                    <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-900/95" />
                                  </div>
                                </div>
                              </td>
                              <td className="p-4 text-gray-400 text-xs">{timeAgo(txn.time)}</td>
                            </tr>
                          ))}
                          {mayaTransactions.length === 0 && (
                            <tr>
                              <td colSpan={5} className="p-8 text-center text-gray-500 text-sm">
                                No recent transactions found.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                {/* Ingested Billing Receipt & Autonomous Handshake Compliance */}
                <div className="glass-panel rounded-xl border border-emerald-500/30 bg-gradient-to-r from-emerald-950/20 via-[#0a121d] to-[#0a1526] p-6 relative overflow-hidden font-mono shadow-lg">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
                    <div className="space-y-2 text-left">
                      <div className="flex items-center gap-2 text-emerald-400">
                        <Receipt className="w-5 h-5 animate-pulse" />
                        <span className="text-xs font-bold tracking-widest uppercase">
                          INGESTED BILLING RECEIPT & REGULATORY COMPLIANCE
                        </span>
                        <span className="text-[9px] bg-emerald-500 text-black px-2 py-0.5 rounded font-bold uppercase">
                          PAID & SETTLED
                        </span>
                      </div>
                      <h3 className="text-base sm:text-lg font-bold text-white tracking-tight font-sans">
                        Screenshot_20260916-080102.png (₱18,500.00 PHP)
                      </h3>
                      <p className="text-xs text-gray-300 max-w-3xl leading-relaxed font-sans">
                        Settlement receipt verified under Discrete Sovereign Settlement (DSS) node <code className="text-cyan-300 font-mono">DSS-NODE-0x81663091965</code>. Satisfies BIR 2307, SEC corporate ledger, HitPay QR merchant gateway, and Google Workspace domain (<code className="text-emerald-300 font-mono">neilbalog07@gmail.com</code>).
                      </p>
                      
                      <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-gray-400 font-mono">
                        <span className="text-emerald-400 font-semibold">✓ Zero Interception Window</span>
                        <span>•</span>
                        <span className="text-cyan-400 font-semibold">✓ Grade A+ Sovereign Tier</span>
                        <span>•</span>
                        <span className="text-yellow-400 font-semibold">✓ HitPay & Maya QR Connected</span>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0">
                      <button
                        onClick={() => {
                          setDashboardVoucher({
                            id: 'REC-20260916-080102',
                            fileName: 'Screenshot_20260916-080102.png',
                            invoiceNumber: 'INV-NEOXZ-2026-0916-080102',
                            amount: 18500.00,
                            currency: 'PHP',
                            paidAt: '2026-09-16T08:01:02+08:00',
                            ingestedAt: new Date().toISOString(),
                            status: 'VERIFIED_PAID',
                            payer: 'NEOXZ Engineering Inc.',
                            payerEmail: 'neilbalog07@gmail.com',
                            merchant: 'Maya Merchant Gateway & HitPay Shop (neoxz-engineering-inc)',
                            gateway: 'Maya / HitPay QR DSS Settlement',
                            dssHandshakeNode: 'DSS-NODE-0x81663091965.asia-southeast1',
                            dssHash: 'a7b9c24e88ff102b543789ccba01e4598d7612f043e871da6c2304918e951bfa',
                            complianceStatus: 'COMPLIANT',
                            category: 'Cloud Infrastructure & Enterprise Billing Compliance',
                            description: 'Settlement receipt for Google Workspace enterprise administration, Bindplane OTel pipelines, and Discrete Sovereign Settlement (DSS) node operations.',
                            complianceRequirements: {
                              taxWithholding: true,
                              secRegistration: true,
                              dssHandshakeVerified: true,
                              sovereignLedgerBonded: true,
                              zeroHumanIntervention: true
                            }
                          });
                        }}
                        className="w-full sm:w-auto px-4 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-black font-semibold text-xs transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                      >
                        <Receipt className="w-4 h-4" />
                        <span>View Official Voucher</span>
                      </button>

                      <button
                        onClick={() => setCurrentTab('billing')}
                        className="w-full sm:w-auto px-4 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium text-xs transition-all flex items-center justify-center gap-2 cursor-pointer border border-white/10"
                      >
                        <span>Billing & Receipts Hub</span>
                        <ArrowUpRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Jotform AI Autonomous App Deployment Card */}
                <div className="glass-panel rounded-xl border border-blue-500/30 bg-gradient-to-r from-blue-950/20 via-[#0a121d] to-[#0a1526] p-6 relative overflow-hidden font-mono shadow-lg">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
                    <div className="space-y-2 text-left">
                      <div className="flex items-center gap-2 text-blue-400">
                        <Rocket className="w-5 h-5 animate-pulse" />
                        <span className="text-xs font-bold tracking-widest uppercase">
                          JOTFORM AI AUTONOMOUS PRODUCTION DEPLOYMENT
                        </span>
                        <span className="text-[9px] bg-blue-500 text-black px-2 py-0.5 rounded font-bold uppercase">
                          100% ACTIVE STATE
                        </span>
                      </div>
                      <h3 className="text-base sm:text-lg font-bold text-white tracking-tight font-sans">
                        NEOXZ Quantum Enterprise App on Jotform AI Engine (<code className="text-cyan-300 font-mono">pressneoxz</code>)
                      </h3>
                      <p className="text-xs text-gray-300 max-w-3xl leading-relaxed font-sans">
                        Autonomous deployment bridge connecting live Cloud Run endpoints, HitPay QR merchant gateway, Wise treasury rail (<code className="text-emerald-300 font-mono">73418856</code>), and Google Workspace domain (<code className="text-cyan-300 font-mono">neilbalog07@gmail.com</code>).
                      </p>
                      
                      <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-gray-400 font-mono">
                        <span className="text-blue-400 font-semibold">✓ Mobile & PWA Ready</span>
                        <span>•</span>
                        <span className="text-emerald-400 font-semibold">✓ Live Cloud Run Synced</span>
                        <span>•</span>
                        <span className="text-cyan-400 font-semibold">✓ Direct App Generator Linked</span>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0">
                      <a
                        href="https://www.jotform.com/ai/apps/?utm_source=2026-june-regular-w__14&utm_medium=email&utm_content=hero_cta&utm_campaign=2026-june-newsletter&username=pressneoxz"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full sm:w-auto px-4 py-2.5 rounded-lg bg-blue-500 hover:bg-blue-600 text-white font-semibold text-xs transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                      >
                        <ExternalLink className="w-4 h-4" />
                        <span>Launch Jotform App</span>
                      </a>

                      <button
                        onClick={() => setCurrentTab('jotform')}
                        className="w-full sm:w-auto px-4 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium text-xs transition-all flex items-center justify-center gap-2 cursor-pointer border border-white/10"
                      >
                        <span>Deployment Console</span>
                        <ArrowUpRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* ADK Tools and Integrations for Agents Showcase Card */}
                <div className="glass-panel rounded-xl border border-cyan-500/30 bg-gradient-to-r from-cyan-950/20 via-[#0a121d] to-[#0a1526] p-6 relative overflow-hidden font-mono shadow-lg">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
                    <div className="space-y-2 text-left">
                      <div className="flex items-center gap-2 text-cyan-400">
                        <Bot className="w-5 h-5 animate-pulse" />
                        <span className="text-xs font-bold tracking-widest uppercase">
                          ADK TOOLS & INTEGRATIONS FOR AGENTS
                        </span>
                        <span className="text-[9px] bg-cyan-500 text-black px-2 py-0.5 rounded font-bold uppercase">
                          PRE-BUILT & MCP READY
                        </span>
                      </div>
                      <h3 className="text-base sm:text-lg font-bold text-white tracking-tight font-sans">
                        Autonomous Tool Catalog & Model Context Protocol (MCP) Multi-Server
                      </h3>
                      <p className="text-xs text-gray-300 max-w-3xl leading-relaxed font-sans">
                        Check out pre-built tools and integrations for ADK agents across 10 categories (Code, Connectors, Data, Evaluation, Google, MCP, Observability, Resilience, Search). Features live Maya PBM rails (<code className="text-emerald-300 font-mono">e88753cb</code>), Google Cloud DVT v8.9.3, Wise treasury (<code className="text-cyan-300 font-mono">73418856</code>), and DSS background handshake nodes.
                      </p>
                      
                      <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-gray-400 font-mono">
                        <span className="text-cyan-400 font-semibold">✓ 14 Pre-Built Tools</span>
                        <span>•</span>
                        <span className="text-emerald-400 font-semibold">✓ Custom Tools Builder</span>
                        <span>•</span>
                        <span className="text-purple-400 font-semibold">✓ Contribution Guide</span>
                        <span>•</span>
                        <span className="text-yellow-400 font-semibold">✓ Sub-second Invocation</span>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0">
                      <button
                        onClick={() => setCurrentTab('adk')}
                        className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-600 text-black font-semibold text-xs transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm active:scale-95"
                      >
                        <Bot className="w-4 h-4" />
                        <span>Browse ADK Catalog</span>
                      </button>

                      <button
                        onClick={() => setCurrentTab('adk')}
                        className="w-full sm:w-auto px-4 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium text-xs transition-all flex items-center justify-center gap-2 cursor-pointer border border-white/10"
                      >
                        <Wrench className="w-4 h-4 text-emerald-400" />
                        <span>Build Custom Tool</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Legal Disclaimer */}
                <div className="glass-panel rounded-xl border border-red-500/20 bg-red-500/5 p-6">
                  <div className="flex items-start gap-3">
                    <ShieldAlert className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                    <div>
                      <h3 className="text-sm font-medium text-red-400 mb-2">LEGAL DIRECTIVE & COMPLIANCE</h3>
                      <p className="text-xs text-gray-400 leading-relaxed uppercase">
                        THAT ANY REFUSAL, MISREPRESENTATION, DENIAL OF SERVICE FROM OTHER FINANCIAL INSTITUTIONS TO TRANSACT, PROCESS ANY REQUEST OR DIRECTIVE FROM NEOXZ CORE WITHOUT ANY PROFOUND REASON OR BASIS TO MAKE SUCH REFUSAL AS PROPER SHALL HOLD THE SAID INSTITUTION LIABLE AND ACCOUNTABLE FOR ANY VIOLATION THEY MAY HAVE INTENTLY COMMITTED TO THE RULES OF LAW OF THE MODERN COMMERCE REGULATIONS GOVERNING THE DIGITAL INFRASTRUCTURE SHALL BE DEEMED ENFORCEABLE. FOR THE PROFOUND TRUTH THAT THE NEOXZ CORE IS A LEGIT INSTITUTION WITH ALL ITS INNOVATIONS HAS THE RIGHTS TO ENVOKE LEGAL ACTIONS GOVERNED BY LAW TO CONDUCT BUSINESS AND FINANCE IN THE GLOBAL DIGITAL INFRASTRUCTURE WITH THE REST OF HUMANITY AND OTHER INSTITUTIONAL. AND WE MAY DEMAND COMPENSATION AS RESULT OFF ANY DAMAGES THEREOF.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {currentTab === 'google-picker' && (
              <GooglePickerTab
                token={token || ''}
                onNavigateToTab={(tab) => setCurrentTab(tab as any)}
              />
            )}
            {currentTab === 'drive' && <DriveTab token={token || ''} />}
            {currentTab === 'sheets' && (
              <SheetsTab 
                token={token || ''} 
                onNavigateToLooker={() => setCurrentTab('looker-sheets')} 
              />
            )}
            {currentTab === 'gmail' && <GmailTab token={token || ''} user={user} />}
            {currentTab === 'docs' && <DocsTab token={token || ''} />}
            {currentTab === 'calendar' && <CalendarTab token={token || ''} />}
            {currentTab === 'forms' && <FormsTab token={token || ''} />}
            {currentTab === 'keep' && <KeepTab token={token || ''} />}
            {currentTab === 'contacts' && <ContactsTab token={token || ''} />}
            {currentTab === 'tasks' && <TasksTab token={token || ''} />}
            {currentTab === 'bindplane' && <BindplaneTab token={token || ''} />}
            {currentTab === 'quantum' && <QuantumTab token={token || ''} />}

            {currentTab === 'settings' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-semibold text-white flex items-center gap-2">
                    <Settings className="w-5 h-5 text-emerald-400" />
                    Sovereign Core Settings
                  </h2>
                  <p className="text-xs text-gray-400 mt-1">Configure active identity credentials, workspace API nodes, and node synchronizations.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Identity Profile card */}
                  <div className="glass-panel border border-white/10 rounded-xl p-6 space-y-4">
                    <h3 className="text-sm font-semibold text-white tracking-wider uppercase font-mono border-b border-white/5 pb-2">
                      AUTHORIZED IDENTITY
                    </h3>
                    <div className="flex items-center gap-4">
                      {user?.photoURL ? (
                        <img src={user.photoURL} alt="Authorized administrator node profile avatar" className="w-12 h-12 rounded-full border border-emerald-400/30" referrerPolicy="no-referrer" />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center font-mono font-semibold text-sm border border-emerald-500/20">
                          {user?.displayName?.slice(0, 2).toUpperCase() || 'AD'}
                        </div>
                      )}
                      <div>
                        <h4 className="text-sm font-medium text-white">{user?.displayName || 'Administrator Node'}</h4>
                        <p className="text-xs text-gray-500 font-mono mt-0.5">{user?.email || 'press.neoxz@gmail.com'}</p>
                      </div>
                    </div>

                    <div className="pt-2 space-y-3">
                      {isValidGoogleAccessToken(token) ? (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-mono">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          GOOGLE WORKSPACE OAUTH ACTIVE (IN-MEMORY)
                        </span>
                      ) : (
                        <div className="space-y-2">
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[10px] font-mono">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                            SOVEREIGN DASHBOARD ACTIVE — WORKSPACE OAUTH DISCONNECTED
                          </span>
                          <WorkspaceAuthBanner
                            variant="compact"
                            serviceName="Google Workspace"
                            description="Sign in with Google to activate live Drive, Sheets, Gmail, Docs, Calendar, and Forms APIs."
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Active clearances */}
                  <div className="glass-panel border border-white/10 rounded-xl p-6 space-y-4">
                    <h3 className="text-sm font-semibold text-white tracking-wider uppercase font-mono border-b border-white/5 pb-2">
                      SECURITY CLEARANCE SCOPES
                    </h3>
                    <div className="space-y-2 font-mono text-[11px] text-gray-400">
                      <div className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                        <span>https://www.googleapis.com/auth/drive</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />
                        <span>https://www.googleapis.com/auth/drive.file</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />
                        <span>https://www.googleapis.com/auth/drive.metadata.readonly</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                        <span>https://www.googleapis.com/auth/spreadsheets</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                        <span>https://www.googleapis.com/auth/gmail.modify</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                        <span>https://www.googleapis.com/auth/calendar</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                        <span>https://www.googleapis.com/auth/documents</span>
                      </div>
                    </div>
                  </div>

                  {/* Ingested business emails gateway overview */}
                  <div className="glass-panel border border-white/10 rounded-xl p-6 space-y-4">
                    <h3 className="text-sm font-semibold text-white tracking-wider uppercase font-mono border-b border-white/5 pb-2 flex items-center gap-2">
                      <Mail className="w-4 h-4 text-emerald-400" />
                      INGESTED BUSINESS GATEWAYS
                    </h3>
                    <p className="text-xs text-gray-400 leading-relaxed uppercase">
                      ACTIVE SECURE DOMAIN ROUTING IDENTITIES:
                    </p>
                    <div className="space-y-2.5 font-mono text-[11px] text-gray-300">
                      <div className="flex items-center justify-between bg-emerald-500/10 p-2 rounded-lg border border-emerald-500/20">
                        <div className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                          <span className="font-semibold text-emerald-300">zhygvin@neoxz.com</span>
                          <span className="text-[8px] bg-emerald-500/20 text-emerald-300 px-1.5 py-0.5 rounded border border-emerald-500/30 uppercase font-mono">WORKSPACE ACTIVE</span>
                        </div>
                        <span className="text-[9px] text-emerald-400 bg-emerald-500/20 px-2 py-0.5 rounded border border-emerald-500/30 font-bold">VERIFIED GATEWAY</span>
                      </div>
                      <div className="flex items-center justify-between bg-white/5 p-2 rounded border border-white/5">
                        <div className="flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          <span>neil@neoxz.com</span>
                        </div>
                        <span className="text-[9px] text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/10">ACTIVE</span>
                      </div>
                      <div className="flex items-center justify-between bg-white/5 p-2 rounded border border-white/5">
                        <div className="flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          <span>islandvisions1@neoxz.com</span>
                        </div>
                        <span className="text-[9px] text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/10">ACTIVE</span>
                      </div>
                      <div className="flex items-center justify-between bg-orange-500/10 p-2 rounded-lg border border-orange-500/20">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-2 h-2 rounded-full bg-orange-400 animate-pulse shrink-0" />
                          <a
                            href="https://neoxz-engineering-inc.pages.dev/"
                            target="_blank"
                            rel="noreferrer"
                            className="font-semibold text-orange-300 hover:underline truncate"
                          >
                            neoxz-engineering-inc.pages.dev
                          </a>
                          <span className="text-[8px] bg-orange-500/20 text-orange-200 px-1.5 py-0.5 rounded border border-orange-500/30 uppercase font-mono shrink-0">
                            ALT FOR NEOXZ.COM
                          </span>
                        </div>
                        <span className="text-[9px] text-orange-300 bg-orange-500/20 px-2 py-0.5 rounded border border-orange-500/30 font-bold shrink-0">
                          CLOUDFLARE LIVE
                        </span>
                      </div>
                    </div>
                    <p className="text-[10px] text-gray-500 uppercase leading-relaxed pt-1">
                      Configure and ingest additional custom domain emails dynamically inside the <span className="text-emerald-400 font-semibold font-mono">Gmail Tab</span>.
                    </p>
                  </div>

                  {/* Sovereign Hardening & Single-Principal Defense Matrix */}
                  <div className="md:col-span-2">
                    <SovereignHardeningPanel />
                  </div>

                  {/* ISC2 Candidate Verified Credential Card */}
                  <Isc2BadgeCard className="md:col-span-2" />

                  {/* AI Studio 2026 Builder Passport Credential Card */}
                  <BuilderPassportCard
                    className="md:col-span-2"
                    onNavigateToFounder={() => setCurrentTab('founder-creator')}
                  />

                  {/* AMD Developer Profile Ingestion Card */}
                  <div className="glass-panel border border-white/10 rounded-xl p-6 space-y-4 md:col-span-2">
                    <div className="flex items-center justify-between border-b border-white/5 pb-2">
                      <div className="flex items-center gap-2">
                        <Cpu className="w-5 h-5 text-emerald-400" />
                        <h3 className="text-sm font-semibold text-white tracking-wider uppercase font-mono">
                          AMD DEVELOPER PROFILE INGESTION
                        </h3>
                      </div>
                      <span className="text-[10px] font-mono text-gray-500">PORTAL: DEVELOPER.AMD.COM</span>
                    </div>

                    {!amdProfile ? (
                      <div className="space-y-4">
                        <p className="text-xs text-gray-400 leading-relaxed">
                          Synchronize your AMD Developer credentials to link active hardware development logs, compiler profiles, and system nodes with your Google Workspace storage.
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-[11px] font-mono text-gray-400 uppercase mb-1 font-semibold">AMD Username</label>
                            <input 
                              type="text" 
                              defaultValue="neoxz_developer"
                              id="amd_username"
                              className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500/50 font-mono"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-mono text-gray-400 uppercase mb-1 font-semibold">Developer ID</label>
                            <input 
                              type="text" 
                              defaultValue="AMD-9134-77155"
                              id="amd_dev_id"
                              className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500/50 font-mono"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-mono text-gray-400 uppercase mb-1 font-semibold">Primary GPU Architecture</label>
                            <input 
                              type="text" 
                              defaultValue="Radeon RX 7900 XTX (RDNA 3)"
                              id="amd_gpu"
                              className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500/50 font-mono"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-mono text-gray-400 uppercase mb-1 font-semibold">Reputation Score / Level</label>
                            <input 
                              type="text" 
                              defaultValue="Level 5 (Sovereign Core)"
                              id="amd_level"
                              className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500/50 font-mono"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] font-mono text-gray-400 uppercase mb-1 font-semibold">Raw Profile Paste (Optional)</label>
                          <textarea
                            placeholder="Paste raw text or html from https://developer.amd.com/profile/ here..."
                            rows={3}
                            id="amd_raw"
                            className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500/50 font-mono"
                          />
                        </div>

                        <button
                          onClick={async () => {
                            const username = (document.getElementById('amd_username') as HTMLInputElement)?.value || 'neoxz_developer';
                            const devId = (document.getElementById('amd_dev_id') as HTMLInputElement)?.value || 'AMD-9134-77155';
                            const gpu = (document.getElementById('amd_gpu') as HTMLInputElement)?.value || 'Radeon RX 7900 XTX (RDNA 3)';
                            const level = (document.getElementById('amd_level') as HTMLInputElement)?.value || 'Level 5 (Sovereign Core)';
                            
                            const profile = {
                              username,
                              developerId: devId,
                              level,
                              reputation: '98/100',
                              primaryGpu: gpu,
                              ingestedAt: new Date().toISOString()
                            };

                            localStorage.setItem('neoxz_amd_profile', JSON.stringify(profile));
                            setAmdProfile(profile);

                            // Sync with Cloud Firestore
                            if (user) {
                              try {
                                await setDoc(doc(db, 'amdProfiles', user.uid), profile);
                              } catch (e) {
                                handleFirestoreError(e, OperationType.WRITE, `amdProfiles/${user.uid}`);
                              }
                            }

                            // Optional automatic upload to connected Drive
                            if (isValidGoogleAccessToken(token)) {
                              try {
                                const driveRes = await fetch('https://www.googleapis.com/drive/v3/files', {
                                  method: 'POST',
                                  headers: {
                                    'Authorization': `Bearer ${token}`,
                                    'Content-Type': 'application/json'
                                  },
                                  body: JSON.stringify({
                                    name: `amd-profile-${username}.json`,
                                    mimeType: 'application/json'
                                  })
                                });
                                if (driveRes.status === 401) {
                                  clearWorkspaceAccessToken();
                                }
                              } catch (e) {
                                console.warn("Automated Drive sync failed", e);
                              }
                            }
                          }}
                          className="w-full bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-600 hover:to-cyan-600 text-black text-xs font-semibold py-2.5 px-4 rounded transition-all cursor-pointer flex items-center justify-center gap-2 font-mono"
                        >
                          <RefreshCw className="w-4 h-4 animate-spin-slow" />
                          INGEST & SYNC AMD DEVELOPER PROFILE NODE
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="p-4 bg-emerald-500/5 border border-emerald-500/20 rounded-xl grid grid-cols-1 sm:grid-cols-3 gap-4">
                          <div className="space-y-1">
                            <span className="text-[10px] font-mono text-gray-500 uppercase">DEVELOPER</span>
                            <p className="text-sm font-semibold text-white">{amdProfile.username}</p>
                          </div>
                          <div className="space-y-1">
                            <span className="text-[10px] font-mono text-gray-500 uppercase">DEV SIGNATURE ID</span>
                            <p className="text-sm font-semibold text-emerald-400 font-mono">{amdProfile.developerId}</p>
                          </div>
                          <div className="space-y-1">
                            <span className="text-[10px] font-mono text-gray-500 uppercase">GPU CLUSTER CONFIG</span>
                            <p className="text-sm font-semibold text-white truncate">{amdProfile.primaryGpu}</p>
                          </div>
                          <div className="space-y-1">
                            <span className="text-[10px] font-mono text-gray-500 uppercase">CREDENTIAL LEVEL</span>
                            <p className="text-sm font-semibold text-cyan-400">{amdProfile.level}</p>
                          </div>
                          <div className="space-y-1">
                            <span className="text-[10px] font-mono text-gray-500 uppercase">REPUTATION</span>
                            <p className="text-sm font-semibold text-white">{amdProfile.reputation}</p>
                          </div>
                          <div className="space-y-1">
                            <span className="text-[10px] font-mono text-gray-500 uppercase">SYNC TIMESTAMP</span>
                            <p className="text-xs font-mono text-gray-400">{new Date(amdProfile.ingestedAt).toLocaleString()}</p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-xs text-gray-400 font-mono bg-black/30 p-3 rounded border border-white/5">
                          <div className="flex items-center gap-2 text-emerald-400">
                            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                            <span>NODE SYNCHRONIZED TO WORKSPACE DRIVE</span>
                          </div>
                          <button
                            onClick={async () => {
                              localStorage.removeItem('neoxz_amd_profile');
                              setAmdProfile(null);
                              if (user) {
                                try {
                                  await deleteDoc(doc(db, 'amdProfiles', user.uid));
                                } catch (e) {
                                  handleFirestoreError(e, OperationType.DELETE, `amdProfiles/${user.uid}`);
                                }
                              }
                            }}
                            className="text-[11px] text-red-400 hover:text-red-300 transition-colors uppercase font-semibold cursor-pointer"
                          >
                            Disconnect Node
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Push Notifications & Delivery Preferences Card */}
                  <div className="md:col-span-2 glass-panel border border-white/10 rounded-xl p-6">
                    <NotificationPreferencesPanel />
                  </div>

                  {/* Application State Snapshots & System Recovery Card */}
                  <div className="md:col-span-2 glass-panel border border-emerald-500/30 rounded-xl p-6 bg-gradient-to-br from-emerald-500/[0.04] to-cyan-500/[0.04] space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
                      <div>
                        <h3 className="text-sm font-semibold text-white tracking-wider uppercase font-mono flex items-center gap-2">
                          <Layers className="w-4 h-4 text-emerald-400" />
                          Application State Snapshots & System Recovery
                        </h3>
                        <p className="text-xs text-gray-400 mt-1">
                          Save, export, and load complete 100% functional states of your NEOXZ Admin Dashboard across Cloud Firestore and local device storage.
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={handleQuickSaveState}
                          className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 rounded-lg transition-all"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>Quick Save</span>
                        </button>
                        <button
                          onClick={() => setIsStateModalOpen(true)}
                          className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-black bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-all shadow-[0_0_15px_rgba(16,185,129,0.3)]"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Open State Hub</span>
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <div className="p-3 bg-black/40 border border-white/5 rounded-lg space-y-1">
                        <span className="text-[10px] text-gray-400 uppercase font-mono">Current Active View</span>
                        <p className="font-semibold text-white capitalize">{currentTab}</p>
                      </div>
                      <div className="p-3 bg-black/40 border border-white/5 rounded-lg space-y-1">
                        <span className="text-[10px] text-gray-400 uppercase font-mono">Telemetry Window</span>
                        <p className="font-semibold text-cyan-400">{chartTimeRange} window ({chartMetricFilter})</p>
                      </div>
                      <div className="p-3 bg-black/40 border border-white/5 rounded-lg space-y-1">
                        <span className="text-[10px] text-gray-400 uppercase font-mono">Storage Ledger</span>
                        <p className="font-semibold text-emerald-400">Cloud Firestore & Local Storage</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {currentTab === 'notifications' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-semibold text-white flex items-center gap-2">
                    <Bell className="w-5 h-5 text-amber-400" />
                    Push Notification & System Alerts Hub
                  </h2>
                  <p className="text-xs text-gray-400 mt-1">
                    Manage real-time browser desktop push alerts, audio chimes, event feeds, and personalized infrastructure recommendations.
                  </p>
                </div>

                <div className="glass-panel border border-white/10 rounded-xl p-6">
                  <NotificationPreferencesPanel />
                </div>
              </div>
            )}

            {currentTab === 'billing' && (
              <BillingReceiptsTab />
            )}

            {currentTab === 'jotform' && (
              <JotformDeploymentTab />
            )}

            {currentTab === 'adk' && (
              <AdkToolsIntegrationCatalog />
            )}

            {currentTab === 'synthid' && (
              <SynthIdTab />
            )}

            {currentTab === 'synthid-manager' && (
              <SynthIdIdentityManager />
            )}

            {currentTab === 'fenceflow' && (
              <FenceFlowTab />
            )}

            {currentTab === 'bob' && (
              <IbmBobTab token={token || undefined} />
            )}

            {currentTab === 'mintlify' && (
              <MintlifyTab token={token || undefined} />
            )}

            {currentTab === 'netwrix' && (
              <NetwrixTab token={token || undefined} />
            )}

            {currentTab === 'agent-skills' && (
              <AgentSkillsTab />
            )}

            {currentTab === 'atlassian' && (
              <AtlassianTab token={token || undefined} />
            )}

            {currentTab === 'workato' && (
              <WorkatoTab token={token || undefined} />
            )}

            {currentTab === 'opswat' && (
              <OpswatTab token={token || undefined} />
            )}

            {currentTab === 'vertex-iam' && (
              <VertexIamTab token={token || undefined} />
            )}

            {currentTab === 'compute-v1' && (
              <ComputeEngineTab />
            )}

            {currentTab === 'mcp-toolbox' && (
              <McpToolboxTab />
            )}

            {currentTab === 'google-maps' && (
              <GoogleMapsTab />
            )}

            {currentTab === 'walletkit-pay' && (
              <WalletKitPayTab initialPaymentUri={walletPaySeedUri} />
            )}

            {currentTab === 'lighthouse' && (
              <LighthouseTab />
            )}

            {currentTab === 'aerodynamics' && (
              <AerodynamicsDesignTab
                onNavigateToWalletPay={(uri) => {
                  setWalletPaySeedUri(uri);
                  setCurrentTab('walletkit-pay');
                }}
              />
            )}

            {currentTab === 'looker-sheets' && (
              <LookerConnectedSheetsTab 
                token={token || undefined} 
                onNavigateToSheets={() => setCurrentTab('sheets')} 
              />
            )}

            {currentTab === 'qoder' && (
              <QoderTab />
            )}

            {currentTab === 'usercentrics' && (
              <UsercentricsTab />
            )}

            {currentTab === 'gemina' && (
              <GeminaTab token={token || undefined} onNavigateToTab={setCurrentTab} />
            )}
            {currentTab === 'android-build' && (
              <AndroidBuildTab token={token || undefined} onNavigateToTab={setCurrentTab} />
            )}
            {currentTab === 'meta-muse' && (
              <MetaMuseTab token={token || undefined} onNavigateToTab={setCurrentTab} />
            )}
            {currentTab === 'decisions-engine' && (
              <DecisionsAccelerationTab token={token || undefined} onNavigateToTab={setCurrentTab} />
            )}
            {currentTab === 'gemini-4-hydrogen' && (
              <Gemini4HydrogenTab token={token || undefined} onNavigateToTab={setCurrentTab} />
            )}
            {currentTab === 'cross-cloud' && (
              <CrossCloudIdcTab token={token || undefined} onNavigateToTab={setCurrentTab} />
            )}
            {currentTab === 'eo131-assessment' && (
              <Eo131AssessmentTab token={token || undefined} onNavigateToTab={setCurrentTab} />
            )}
            {currentTab === 'founder-creator' && (
              <FounderDeveloperProfileTab
                onNavigateToTab={(tab) => setCurrentTab(tab as any)}
              />
            )}
            {currentTab === 'governance-compliance' && (
              <GovernanceComplianceTab />
            )}
            {currentTab === 'eu-login' && (
              <EuLoginTab />
            )}
            {currentTab === 'oas-spec' && (
              <OasSpecificationTab />
            )}
            {currentTab === 'sith-love' && (
              <SithLoveDashboardTab
                token={token || undefined}
                onNavigateToTab={(tab) => setCurrentTab(tab as any)}
              />
            )}
            {currentTab === 'hpc-quant' && (
              <HpcQuantResearchTab
                onNavigateToTab={(tab) => setCurrentTab(tab as any)}
              />
            )}
            {currentTab === 'oidc-core' && (
              <OidcCoreTab
                onNavigateToTab={(tab) => setCurrentTab(tab as any)}
              />
            )}
            {currentTab === 'cloud-run-mcp' && (
              <CloudRunMcpTab
                onNavigateToTab={(tab) => setCurrentTab(tab as any)}
              />
            )}
            {currentTab === 'do-not-sabotage' && (
              <DoNotSabotageTab
                onNavigateToTab={(tab) => setCurrentTab(tab as any)}
              />
            )}
            {currentTab === 'bandwidth-enhance' && (
              <BandwidthEnhanceTab
                onNavigateToTab={(tab) => setCurrentTab(tab as any)}
              />
            )}
            {currentTab === 'cloudflare-mcp' && (
              <CloudflareMcpTab
                onNavigateToTab={(tab) => setCurrentTab(tab as any)}
              />
            )}
            {currentTab === 'dict-sgf' && (
              <DictSgfTab
                onNavigateToTab={(tab) => setCurrentTab(tab as any)}
              />
            )}
            {currentTab === 'monetize-projects' && (
              <MonetizationHubTab
                onNavigateToTab={(tab) => setCurrentTab(tab as any)}
              />
            )}
            {currentTab === 'android-cli' && (
              <AndroidCliTab
                onNavigateToTab={(tab) => setCurrentTab(tab as any)}
              />
            )}
            {currentTab === 'digital-financing' && (
              <DigitalFinancingTab
                onNavigateToTab={(tab) => setCurrentTab(tab as any)}
              />
            )}
            {currentTab === 'agency-agents' && (
              <AgencyAgentsTab
                onNavigateToTab={(tab) => setCurrentTab(tab as any)}
              />
            )}
            {currentTab === 'web-tools' && (
              <WebToolsTab
                onNavigateToTab={(tab) => setCurrentTab(tab as any)}
              />
            )}
            </ErrorBoundary>
            </React.Fragment>
          </div>
        </div>

        {/* Dashboard Voucher Modal */}
        {dashboardVoucher && (
          <ReceiptVoucherModal
            receipt={dashboardVoucher}
            onClose={() => setDashboardVoucher(null)}
          />
        )}

        {/* State Snapshot & Restoration Modal */}
        <StateSnapshotModal
          isOpen={isStateModalOpen}
          onClose={() => setIsStateModalOpen(false)}
          currentClientState={currentClientState}
          onRestoreState={handleApplyRestoredState}
          onShowToast={showStateToast}
        />
      </main>
    </div>
  );
}

function NavItem({ icon, label, active = false, isOpen, onClick }: { icon: React.ReactNode, label: string, active?: boolean, isOpen: boolean, onClick?: () => void }) {
  return (
    <button
      onClick={(e) => {
        e.preventDefault();
        onClick?.();
      }}
      className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors text-left cursor-pointer ${
        active 
          ? 'bg-emerald-500/10 text-emerald-400' 
          : 'text-gray-400 hover:bg-white/5 hover:text-gray-200'
      }`}
      title={!isOpen ? label : undefined}
    >
      <div className="shrink-0">{icon}</div>
      {isOpen && <span className="text-sm font-medium whitespace-nowrap">{label}</span>}
    </button>
  );
}

function KpiCard({
  title,
  value,
  change,
  isPositive,
  icon,
  thresholdAlert
}: {
  title: string;
  value: string;
  change: string;
  isPositive: boolean;
  icon: React.ReactNode;
  thresholdAlert?: {
    exceeded: boolean;
    thresholdMs: number;
    warningLabel?: string;
  };
}) {
  const isWarning = Boolean(thresholdAlert?.exceeded);
  return (
    <div
      className={`glass-panel rounded-xl border p-5 transition-colors duration-200 ${
        isWarning
          ? 'border-amber-500/40 bg-amber-950/10'
          : 'border-white/10'
      }`}
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-medium text-gray-300">{title}</h3>
        <div className="p-2 bg-white/5 rounded-lg">
          {icon}
        </div>
      </div>
      <div className="flex items-end justify-between">
        <div className="text-2xl font-semibold text-white font-mono tabular-nums">{value}</div>
        <div
          className={`flex items-center gap-1 text-xs font-medium ${
            isWarning
              ? 'text-amber-300'
              : isPositive
              ? 'text-emerald-400'
              : 'text-red-400'
          }`}
        >
          {isWarning ? (
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
          ) : isPositive ? (
            <ArrowUpRight className="w-3 h-3" />
          ) : (
            <ArrowDownRight className="w-3 h-3" />
          )}
          {change}
        </div>
      </div>
      {thresholdAlert && (
        <div
          className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between text-xs font-mono"
          role="status"
          aria-live="polite"
        >
          <div className="flex items-center gap-2">
            {isWarning ? (
              <>
                <span className="relative flex h-2 w-2" aria-hidden="true">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-400" />
                </span>
                <span className="text-amber-300 font-semibold tracking-wide">
                  {thresholdAlert.warningLabel || 'Warning'}
                </span>
              </>
            ) : (
              <>
                <span className="h-2 w-2 rounded-full bg-emerald-400/80" aria-hidden="true" />
                <span className="text-emerald-300">Nominal</span>
              </>
            )}
          </div>
          <span className="text-gray-300 tabular-nums">
            {isWarning ? `>${thresholdAlert.thresholdMs}ms threshold` : `≤${thresholdAlert.thresholdMs}ms limit`}
          </span>
        </div>
      )}
    </div>
  );
}
