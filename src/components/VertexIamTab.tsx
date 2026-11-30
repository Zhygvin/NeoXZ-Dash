import React, { useState, useEffect, useMemo } from 'react';
import {
  Shield,
  ShieldCheck,
  CheckCircle,
  ExternalLink,
  Copy,
  Check,
  RefreshCw,
  Search,
  Filter,
  Play,
  Terminal,
  Cpu,
  Layers,
  Database,
  Lock,
  AlertTriangle,
  ArrowRight,
  Code2,
  Users,
  Key,
  Network,
  Activity,
  FileText
} from 'lucide-react';
import { VertexIamRoleData, VertexPermission, IamSimulationResult } from '../types/vertexIam';
import { VERTEX_USER_ROLE_DATA } from '../data/vertexIamData';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { doc, setDoc } from 'firebase/firestore';

interface VertexIamTabProps {
  token?: string;
}

export const VertexIamTab: React.FC<VertexIamTabProps> = ({ token }) => {
  const [roleData, setRoleData] = useState<VertexIamRoleData>(VERTEX_USER_ROLE_DATA);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedAccessType, setSelectedAccessType] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeView, setActiveView] = useState<'matrix' | 'simulator' | 'bindings' | 'export' | 'python-sdk'>('matrix');
  
  // Simulation State
  const [simulationPermission, setSimulationPermission] = useState<string>('aiplatform.endpoints.predict');
  const [simulationPrincipal, setSimulationPrincipal] = useState<string>('user:neilbalog07@gmail.com');
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [simulationResult, setSimulationResult] = useState<IamSimulationResult | null>(null);

  // Sync & Export State
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const [exportData, setExportData] = useState<{ gcloudCli: string; terraformCode: string; jsonBinding: any } | null>(null);

  // Python SDK (google-cloud-aiplatform) State
  const [sdkStatus, setSdkStatus] = useState<{
    installed: boolean;
    venvActive?: boolean;
    pipBin?: string;
    pythonBin?: string;
    pythonVersion?: string;
    aiplatformVersion?: string | null;
    packages?: Record<string, string | null>;
    checkedAt?: string;
    stdout?: string;
    durationMs?: number;
    initConfig?: {
      project: string;
      location: string;
      experiment: string;
      staging_bucket: string;
      credentialsMode: 'default' | 'anonymous';
      encryption_spec_key_name: string;
      service_account: string;
    };
    lastInitRun?: {
      project?: string | null;
      location?: string | null;
      experimentName?: string | null;
      stagingBucket?: string | null;
      encryptionSpecKeyName?: string | null;
      serviceAccount?: string | null;
      credentialsType?: string;
      vertexaiVersion?: string | null;
      durationMs?: number;
      executedAt?: string;
    } | null;
  } | null>(null);
  const [sdkLoading, setSdkLoading] = useState<boolean>(false);
  const [sdkUpgrading, setSdkUpgrading] = useState<boolean>(false);
  const [sdkError, setSdkError] = useState<string | null>(null);

  // Vertex AI init_sample() Form State
  const [initProject, setInitProject] = useState<string>('neoxz-core-alpha-v16-pro');
  const [initLocation, setInitLocation] = useState<string>('asia-southeast1');
  const [initExperiment, setInitExperiment] = useState<string>('');
  const [initStagingBucket, setInitStagingBucket] = useState<string>('');
  const [initCredentialsMode, setInitCredentialsMode] = useState<'default' | 'anonymous'>('default');
  const [initEncryptionKeyName, setInitEncryptionKeyName] = useState<string>('');
  const [initServiceAccount, setInitServiceAccount] = useState<string>('');
  const [initRunning, setInitRunning] = useState<boolean>(false);
  const [initError, setInitError] = useState<string | null>(null);

  const authHeaders = useMemo<Record<string, string>>(() => {
    const headers: Record<string, string> = {};
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    return headers;
  }, [token]);

  // Fetch live role state
  const fetchRoleData = async () => {
    try {
      const res = await fetch('/api/iam/vertex-user', { headers: authHeaders });
      if (res.ok) {
        const json = await res.json();
        if (json.role) {
          setRoleData(json.role);
        }
      }
    } catch (e) {
      console.warn('Using cached Vertex IAM role data:', e);
    }
  };

  const fetchExportData = async () => {
    try {
      const res = await fetch('/api/iam/vertex-user/export', { headers: authHeaders });
      if (res.ok) {
        const json = await res.json();
        setExportData(json.exports);
      }
    } catch (e) {
      console.error('Failed to load export data:', e);
    }
  };

  const fetchSdkStatus = async () => {
    setSdkLoading(true);
    setSdkError(null);
    try {
      const res = await fetch('/api/iam/vertex-sdk/status', { headers: authHeaders });
      const json = await res.json();
      if (res.ok && json.success) {
        setSdkStatus(json);
        if (json.initConfig) {
          setInitProject(json.initConfig.project ?? '');
          setInitLocation(json.initConfig.location ?? '');
          setInitExperiment(json.initConfig.experiment ?? '');
          setInitStagingBucket(json.initConfig.staging_bucket ?? '');
          setInitCredentialsMode(json.initConfig.credentialsMode === 'anonymous' ? 'anonymous' : 'default');
          setInitEncryptionKeyName(json.initConfig.encryption_spec_key_name ?? '');
          setInitServiceAccount(json.initConfig.service_account ?? '');
        }
      } else {
        setSdkError(json.error || 'Failed to inspect Python SDK runtime.');
      }
    } catch (e: any) {
      setSdkError(e?.message || 'Unable to query Python SDK runtime.');
    } finally {
      setSdkLoading(false);
    }
  };

  const handleUpgradeSdk = async () => {
    setSdkUpgrading(true);
    setSdkError(null);
    try {
      const res = await fetch('/api/iam/vertex-sdk/upgrade', {
        method: 'POST',
        headers: authHeaders,
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setSdkStatus(json);
      } else {
        setSdkError(json.error || 'pip install --upgrade google-cloud-aiplatform failed.');
      }
    } catch (e: any) {
      setSdkError(e?.message || 'Network error while running pip upgrade.');
    } finally {
      setSdkUpgrading(false);
    }
  };

  const handleRunInitSample = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setInitRunning(true);
    setInitError(null);
    try {
      const res = await fetch('/api/iam/vertex-sdk/init', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
        },
        body: JSON.stringify({
          project: initProject.trim(),
          location: initLocation.trim(),
          experiment: initExperiment.trim(),
          staging_bucket: initStagingBucket.trim(),
          credentialsMode: initCredentialsMode,
          encryption_spec_key_name: initEncryptionKeyName.trim(),
          service_account: initServiceAccount.trim(),
        }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setSdkStatus((prev) => ({
          ...(prev || { installed: true }),
          initConfig: json.initConfig,
          lastInitRun: json.initialized,
        }));
      } else {
        setInitError(json.error || 'vertexai.init() execution failed.');
      }
    } catch (err: any) {
      setInitError(err?.message || 'Network error while executing vertexai.init().');
    } finally {
      setInitRunning(false);
    }
  };

  const initSamplePythonCode = useMemo(() => {
    const pyStr = (v: string) => (v.trim() ? JSON.stringify(v.trim()) : 'None');
    const credsExpr =
      initCredentialsMode === 'anonymous'
        ? 'google.auth.credentials.AnonymousCredentials()'
        : 'None';

    return `from typing import Optional
import google.auth.credentials


def init_sample(
    project: Optional[str] = None,
    location: Optional[str] = None,
    experiment: Optional[str] = None,
    staging_bucket: Optional[str] = None,
    credentials: Optional[google.auth.credentials.Credentials] = None,
    encryption_spec_key_name: Optional[str] = None,
    service_account: Optional[str] = None,
):
    import vertexai

    vertexai.init(
        project=project,
        location=location,
        experiment=experiment,
        staging_bucket=staging_bucket,
        credentials=credentials,
        encryption_spec_key_name=encryption_spec_key_name,
        service_account=service_account,
    )


init_sample(
    project=${pyStr(initProject)},
    location=${pyStr(initLocation)},
    experiment=${pyStr(initExperiment)},
    staging_bucket=${pyStr(initStagingBucket)},
    credentials=${credsExpr},
    encryption_spec_key_name=${pyStr(initEncryptionKeyName)},
    service_account=${pyStr(initServiceAccount)},
)`;
  }, [
    initProject,
    initLocation,
    initExperiment,
    initStagingBucket,
    initCredentialsMode,
    initEncryptionKeyName,
    initServiceAccount,
  ]);

  useEffect(() => {
    fetchRoleData();
    fetchExportData();
    fetchSdkStatus();
  }, []);

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(label);
    setTimeout(() => setCopiedText(null), 2500);
  };

  // Run simulation
  const handleSimulate = async (permToTest?: string) => {
    const action = permToTest || simulationPermission;
    setIsSimulating(true);
    setSimulationResult(null);

    try {
      const res = await fetch('/api/iam/vertex-user/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          permission: action,
          principal: simulationPrincipal
        })
      });

      if (res.ok) {
        const data = await res.json();
        setSimulationResult(data.result);
      }
    } catch (err) {
      console.error('Simulation error:', err);
    } finally {
      setIsSimulating(false);
    }
  };

  // Re-sync with Cloud IAM & Firestore
  const handleSyncWithCloudIam = async () => {
    setIsSyncing(true);
    setSyncMessage(null);

    try {
      const res = await fetch('/api/iam/vertex-user/sync', {
        method: 'POST'
      });

      if (res.ok) {
        const data = await res.json();
        if (data.role) {
          setRoleData(data.role);
        }

        // Persist to Firestore sovereign collection
        try {
          await setDoc(doc(db, 'vertexIamRoles', 'roles_aiplatform_user'), {
            id: 'roles_aiplatform_user',
            roleId: data.role.roleId,
            title: data.role.title,
            description: data.role.description,
            sourceUrl: data.role.sourceUrl,
            status: 'SYNCED',
            ingestedAt: new Date().toISOString(),
            enforcedBy: 'neilbalog07@gmail.com',
            sovereignHash: data.role.sovereignEnclaveHash,
            totalPermissions: data.role.totalPermissions
          });
        } catch (fsErr) {
          handleFirestoreError(fsErr, OperationType.WRITE, 'vertexIamRoles/roles_aiplatform_user');
        }

        setSyncMessage('Canonical Vertex AI User IAM specification successfully re-verified and bonded to sovereign ledger.');
        setTimeout(() => setSyncMessage(null), 5000);
      }
    } catch (e) {
      console.error('Failed to sync Vertex IAM role:', e);
    } finally {
      setIsSyncing(false);
    }
  };

  // Filtered permissions
  const filteredPermissions = useMemo(() => {
    return roleData.permissions.filter((p) => {
      const matchesCategory = selectedCategory === 'ALL' || p.category === selectedCategory;
      const matchesAccessType = selectedAccessType === 'ALL' || p.accessType === selectedAccessType;
      const matchesSearch =
        searchQuery === '' ||
        p.permission.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.resourceType.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesAccessType && matchesSearch;
    });
  }, [roleData.permissions, selectedCategory, selectedAccessType, searchQuery]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16 font-sans">
      {/* Top Banner / Hero */}
      <div className="glass-panel border border-emerald-500/30 bg-gradient-to-r from-emerald-950/20 via-[#0a1120] to-indigo-950/20 rounded-2xl p-6 lg:p-8 relative overflow-hidden shadow-[0_0_40px_rgba(16,185,129,0.12)]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-[11px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 uppercase tracking-wider">
                <ShieldCheck className="w-3.5 h-3.5" />
                GOOGLE CLOUD IAM INGESTED
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-mono bg-blue-500/20 text-blue-300 border border-blue-500/30">
                roles/aiplatform.user
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-mono bg-purple-500/20 text-purple-300 border border-purple-500/30">
                #aiplatform.user7
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-mono bg-white/10 text-gray-300">
                v{roleData.version}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight flex items-center gap-3">
              <Cpu className="w-8 h-8 text-emerald-400" />
              Vertex AI User Role Governance Enclave
            </h1>

            <p className="text-xs sm:text-sm text-gray-300 max-w-3xl leading-relaxed">
              Ingested from Google Cloud IAM specification{' '}
              <a
                href={roleData.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-cyan-400 hover:text-cyan-300 underline inline-flex items-center gap-1 font-mono font-medium"
              >
                https://docs.cloud.google.com/iam/docs/roles-permissions/aiplatform#aiplatform.user7
                <ExternalLink className="w-3 h-3" />
              </a>
              . Enforces execution and inference workloads across online endpoints, batch predictions, custom training,
              feature stores, and pipeline orchestrations with zero destructive delete attack surface.
            </p>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1 text-xs font-mono text-gray-400">
              <span className="flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-emerald-400" />
                Principal:{' '}
                <strong className="text-white">neilbalog07@gmail.com</strong>
              </span>
              <span className="flex items-center gap-1.5">
                <Network className="w-3.5 h-3.5 text-cyan-400" />
                Project:{' '}
                <strong className="text-white">{roleData.projectId}</strong>
              </span>
              <span className="flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-purple-400" />
                Defense Tier:{' '}
                <strong className="text-purple-300">Least Privilege Enforced</strong>
              </span>
            </div>
          </div>

          {/* Action Button */}
          <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 shrink-0">
            <button
              onClick={handleSyncWithCloudIam}
              disabled={isSyncing}
              className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-black font-mono text-xs font-bold px-5 py-3 rounded-xl shadow-[0_0_25px_rgba(16,185,129,0.35)] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isSyncing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>SYNCING WITH CLOUD IAM...</span>
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4" />
                  <span>RE-SYNC & BOND TO LEDGER</span>
                </>
              )}
            </button>
            <div className="text-right">
              <span className="text-[10px] font-mono text-gray-400 block">Sovereign Hash:</span>
              <span className="text-[10px] font-mono text-emerald-400/80 max-w-[200px] truncate block" title={roleData.sovereignEnclaveHash}>
                {roleData.sovereignEnclaveHash.slice(0, 24)}...
              </span>
            </div>
          </div>
        </div>

        {/* Sync Success Notification */}
        {syncMessage && (
          <div className="mt-4 p-3.5 bg-emerald-500/15 border border-emerald-500/40 rounded-xl flex items-center justify-between text-xs font-mono text-emerald-300">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{syncMessage}</span>
            </div>
            <span className="text-[10px] text-gray-400 uppercase tracking-wider">FIRESTORE RECORD BONDED</span>
          </div>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="glass-panel border border-white/10 rounded-xl p-4 flex flex-col justify-between">
          <span className="text-xs font-mono text-gray-400 uppercase">Ingested Permissions</span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl font-bold font-mono text-emerald-400">{roleData.totalPermissions}</span>
            <span className="text-[10px] font-mono text-emerald-400/70 bg-emerald-500/10 px-2 py-0.5 rounded">
              100% INGESTED
            </span>
          </div>
          <span className="text-[10px] text-gray-400 mt-1">From official GCP IAM specification</span>
        </div>

        <div className="glass-panel border border-white/10 rounded-xl p-4 flex flex-col justify-between">
          <span className="text-xs font-mono text-gray-400 uppercase">Destructive Actions</span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl font-bold font-mono text-purple-300">0</span>
            <span className="text-[10px] font-mono text-purple-300 bg-purple-500/10 px-2 py-0.5 rounded">
              ZERO RISK
            </span>
          </div>
          <span className="text-[10px] text-gray-400 mt-1">Zero delete/drop permissions</span>
        </div>

        <div className="glass-panel border border-white/10 rounded-xl p-4 flex flex-col justify-between">
          <span className="text-xs font-mono text-gray-400 uppercase">Platform Domains</span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl font-bold font-mono text-cyan-400">{roleData.categories.length}</span>
            <span className="text-[10px] font-mono text-cyan-300 bg-cyan-500/10 px-2 py-0.5 rounded">
              FULL VERTEX MESH
            </span>
          </div>
          <span className="text-[10px] text-gray-400 mt-1">Endpoints, Pipelines, Feature Store, etc.</span>
        </div>

        <div className="glass-panel border border-white/10 rounded-xl p-4 flex flex-col justify-between">
          <span className="text-xs font-mono text-gray-400 uppercase">Active Principals</span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl font-bold font-mono text-white">{roleData.assignedPrincipals.length}</span>
            <span className="text-[10px] font-mono text-emerald-300 bg-emerald-500/10 px-2 py-0.5 rounded">
              BONDED
            </span>
          </div>
          <span className="text-[10px] text-gray-400 mt-1">neilbalog07@gmail.com bound</span>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center justify-between border-b border-white/10 pb-3 overflow-x-auto">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveView('matrix')}
            className={`px-4 py-2 rounded-lg text-xs font-mono font-medium transition-all cursor-pointer flex items-center gap-2 ${
              activeView === 'matrix'
                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>PERMISSION MATRIX ({roleData.totalPermissions})</span>
          </button>

          <button
            onClick={() => setActiveView('simulator')}
            className={`px-4 py-2 rounded-lg text-xs font-mono font-medium transition-all cursor-pointer flex items-center gap-2 ${
              activeView === 'simulator'
                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Play className="w-4 h-4 text-cyan-400" />
            <span>IAM SIMULATOR & AUDIT</span>
          </button>

          <button
            onClick={() => setActiveView('bindings')}
            className={`px-4 py-2 rounded-lg text-xs font-mono font-medium transition-all cursor-pointer flex items-center gap-2 ${
              activeView === 'bindings'
                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Users className="w-4 h-4 text-indigo-400" />
            <span>PRINCIPALS & SOVEREIGN ENCLAVES</span>
          </button>

          <button
            onClick={() => setActiveView('export')}
            className={`px-4 py-2 rounded-lg text-xs font-mono font-medium transition-all cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0 ${
              activeView === 'export'
                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Code2 className="w-4 h-4 text-amber-400" />
            <span>GCLOUD & TERRAFORM EXPORT</span>
          </button>

          <button
            onClick={() => setActiveView('python-sdk')}
            className={`px-4 py-2 rounded-lg text-xs font-mono font-medium transition-all cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0 ${
              activeView === 'python-sdk'
                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Terminal className="w-4 h-4 text-cyan-400" />
            <span>
              PYTHON SDK{sdkStatus?.aiplatformVersion ? ` (v${sdkStatus.aiplatformVersion})` : ''}
            </span>
          </button>
        </div>

        <a
          href={roleData.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs font-mono text-gray-400 hover:text-cyan-400 flex items-center gap-1 transition-colors shrink-0"
        >
          <span>Upstream Docs</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      {/* VIEW 1: PERMISSION MATRIX */}
      {activeView === 'matrix' && (
        <div className="space-y-4">
          {/* Controls: Search and Filters */}
          <div className="glass-panel border border-white/10 rounded-xl p-4 space-y-4">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter permissions, resource, description..."
                  className="w-full pl-9 pr-3 py-2 bg-white/5 border border-white/10 rounded-lg text-xs font-mono text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500/50"
                />
              </div>

              {/* Access Type filter */}
              <div className="flex items-center gap-1.5 self-start sm:self-auto overflow-x-auto">
                <span className="text-[11px] font-mono text-gray-400 mr-1 flex items-center gap-1">
                  <Filter className="w-3 h-3" /> Access:
                </span>
                {['ALL', 'Execute', 'Create', 'Read', 'List', 'Query', 'Cancel'].map((type) => (
                  <button
                    key={type}
                    onClick={() => setSelectedAccessType(type)}
                    className={`px-2.5 py-1 rounded text-[10px] font-mono transition-colors cursor-pointer ${
                      selectedAccessType === type
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-bold'
                        : 'bg-white/5 text-gray-400 hover:text-white'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            {/* Category Pills */}
            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-white/5">
              <button
                onClick={() => setSelectedCategory('ALL')}
                className={`px-2.5 py-1 rounded text-[11px] font-mono transition-colors cursor-pointer ${
                  selectedCategory === 'ALL'
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 font-bold'
                    : 'bg-white/5 text-gray-400 hover:text-white'
                }`}
              >
                All Categories ({roleData.totalPermissions})
              </button>
              {roleData.categories.map((cat) => (
                <button
                  key={cat.key}
                  onClick={() => setSelectedCategory(cat.name)}
                  className={`px-2.5 py-1 rounded text-[11px] font-mono transition-colors cursor-pointer flex items-center gap-1 ${
                    selectedCategory === cat.name
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 font-bold'
                      : 'bg-white/5 text-gray-400 hover:text-white'
                  }`}
                >
                  <span>{cat.name}</span>
                  <span className="text-[9px] opacity-75">({cat.count})</span>
                </button>
              ))}
            </div>
          </div>

          {/* Permissions Count */}
          <div className="flex items-center justify-between text-xs font-mono text-gray-400 px-1">
            <span>
              Showing <strong className="text-white">{filteredPermissions.length}</strong> of{' '}
              {roleData.totalPermissions} permissions
            </span>
            <span className="text-emerald-400 flex items-center gap-1">
              <CheckCircle className="w-3 h-3" /> Fully Compatible with Vertex AI 2026 Sovereign SDK
            </span>
          </div>

          {/* Permission Items Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredPermissions.map((perm) => (
              <div
                key={perm.permission}
                className="glass-panel border border-white/10 hover:border-emerald-500/30 transition-all rounded-xl p-4 flex flex-col justify-between gap-3 group"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-white group-hover:text-emerald-300 transition-colors break-all">
                      {perm.permission}
                    </span>
                    <span
                      className={`text-[9px] font-mono px-2 py-0.5 rounded uppercase font-semibold shrink-0 ${
                        perm.accessType === 'Execute'
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : perm.accessType === 'Create'
                          ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                          : perm.accessType === 'Query'
                          ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                          : perm.accessType === 'Cancel'
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                          : 'bg-white/10 text-gray-300'
                      }`}
                    >
                      {perm.accessType}
                    </span>
                  </div>

                  <p className="text-xs text-gray-400 leading-relaxed">{perm.description}</p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-white/5 text-[10px] font-mono text-gray-500">
                  <span className="text-gray-400">
                    Resource: <span className="text-cyan-300">{perm.resourceType}</span>
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-gray-400">{perm.category}</span>
                    <button
                      onClick={() => {
                        setSimulationPermission(perm.permission);
                        setActiveView('simulator');
                        handleSimulate(perm.permission);
                      }}
                      className="text-emerald-400 hover:text-emerald-300 flex items-center gap-1 cursor-pointer"
                      title="Test this permission in IAM Simulator"
                    >
                      <Play className="w-2.5 h-2.5" />
                      <span>Test</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {filteredPermissions.length === 0 && (
            <div className="glass-panel border border-white/10 rounded-xl p-12 text-center space-y-3">
              <Search className="w-8 h-8 text-gray-500 mx-auto" />
              <p className="text-sm font-mono text-gray-300">No permissions matched your search criteria.</p>
              <button
                onClick={() => {
                  setSelectedCategory('ALL');
                  setSelectedAccessType('ALL');
                  setSearchQuery('');
                }}
                className="text-xs font-mono text-emerald-400 hover:underline cursor-pointer"
              >
                Reset filters
              </button>
            </div>
          )}
        </div>
      )}

      {/* VIEW 2: IAM SIMULATOR & AUDIT */}
      {activeView === 'simulator' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 space-y-4">
            <div className="glass-panel border border-white/10 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <h3 className="text-sm font-mono font-bold text-white flex items-center gap-2">
                  <Play className="w-4 h-4 text-emerald-400" />
                  Live Vertex AI Permission Simulator
                </h3>
                <span className="text-[10px] font-mono text-gray-400">Sovereign Decision Engine</span>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="text-xs font-mono text-gray-400 block mb-1">Principal (User / Service Account)</label>
                  <input
                    type="text"
                    value={simulationPrincipal}
                    onChange={(e) => setSimulationPrincipal(e.target.value)}
                    className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-xs font-mono text-white focus:outline-none focus:border-emerald-500/50"
                  />
                </div>

                <div>
                  <label className="text-xs font-mono text-gray-400 block mb-1">Permission / API Action</label>
                  <input
                    type="text"
                    value={simulationPermission}
                    onChange={(e) => setSimulationPermission(e.target.value)}
                    placeholder="e.g. aiplatform.endpoints.predict"
                    className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-xs font-mono text-white focus:outline-none focus:border-emerald-500/50"
                  />
                </div>

                {/* Quick Presets */}
                <div>
                  <label className="text-[11px] font-mono text-gray-400 block mb-1.5">Quick Evaluation Presets:</label>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { action: 'aiplatform.endpoints.predict', label: 'predict (Allowed)', expected: 'allow' },
                      { action: 'aiplatform.customJobs.create', label: 'customJobs.create (Allowed)', expected: 'allow' },
                      { action: 'aiplatform.pipelineJobs.create', label: 'pipelines.create (Allowed)', expected: 'allow' },
                      { action: 'aiplatform.featureViews.fetchFeatureValues', label: 'features.fetch (Allowed)', expected: 'allow' },
                      { action: 'aiplatform.models.delete', label: 'models.delete (Denied)', expected: 'deny' },
                      { action: 'aiplatform.endpoints.delete', label: 'endpoints.delete (Denied)', expected: 'deny' },
                      { action: 'resourcemanager.projects.delete', label: 'projects.delete (Denied)', expected: 'deny' }
                    ].map((preset) => (
                      <button
                        key={preset.action}
                        onClick={() => {
                          setSimulationPermission(preset.action);
                          handleSimulate(preset.action);
                        }}
                        className={`text-[10px] font-mono px-2 py-1 rounded transition-colors cursor-pointer ${
                          preset.expected === 'allow'
                            ? 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            : 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  onClick={() => handleSimulate()}
                  disabled={isSimulating}
                  className="w-full bg-emerald-500 hover:bg-emerald-400 text-black font-mono text-xs font-bold py-2.5 rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 mt-2"
                >
                  {isSimulating ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>EVALUATING IAM POLICY...</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" />
                      <span>EVALUATE PERMISSION</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Simulation Output Card */}
          <div className="lg:col-span-6 space-y-4">
            <div className="glass-panel border border-white/10 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <h3 className="text-sm font-mono font-bold text-white flex items-center gap-2">
                  <Activity className="w-4 h-4 text-cyan-400" />
                  Policy Evaluation Verdict
                </h3>
                {simulationResult && (
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold uppercase ${
                      simulationResult.granted
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                    }`}
                  >
                    {simulationResult.status}
                  </span>
                )}
              </div>

              {simulationResult ? (
                <div className="space-y-3 font-mono text-xs">
                  <div className="p-3 bg-white/5 rounded-lg space-y-2 border border-white/5">
                    <div className="flex justify-between items-center text-gray-400 text-[11px]">
                      <span>Action Tested:</span>
                      <strong className="text-white break-all">{simulationResult.action}</strong>
                    </div>
                    <div className="flex justify-between items-center text-gray-400 text-[11px]">
                      <span>Principal:</span>
                      <span className="text-cyan-300">{simulationResult.principal}</span>
                    </div>
                    <div className="flex justify-between items-center text-gray-400 text-[11px]">
                      <span>Enforcing Role:</span>
                      <span className="text-purple-300">{simulationResult.roleId}</span>
                    </div>
                    <div className="flex justify-between items-center text-gray-400 text-[11px]">
                      <span>Audit Trace ID:</span>
                      <span className="text-emerald-400">{simulationResult.sovereignAuditTraceId}</span>
                    </div>
                  </div>

                  <div
                    className={`p-4 rounded-xl border ${
                      simulationResult.granted
                        ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-300'
                        : 'bg-rose-950/20 border-rose-500/30 text-rose-300'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      {simulationResult.granted ? (
                        <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <strong className="block font-bold">
                          {simulationResult.granted ? 'POLICY ALLOWED' : 'POLICY DENIED'}
                        </strong>
                        <p className="text-[11px] mt-1 leading-relaxed text-gray-300">{simulationResult.reason}</p>
                      </div>
                    </div>
                  </div>

                  <p className="text-[10px] text-gray-500 italic">
                    Simulation result automatically dispatched to Sovereign Node system event log and audit ledger.
                  </p>
                </div>
              ) : (
                <div className="p-8 text-center text-gray-500 font-mono text-xs">
                  Select a preset action or enter a permission on the left to evaluate against{' '}
                  <span className="text-emerald-400">roles/aiplatform.user</span>.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 3: PRINCIPALS & SOVEREIGN ENCLAVES */}
      {activeView === 'bindings' && (
        <div className="space-y-4">
          <div className="glass-panel border border-white/10 rounded-xl p-6 space-y-4">
            <div>
              <h3 className="text-base font-semibold text-white flex items-center gap-2">
                <Users className="w-5 h-5 text-indigo-400" />
                Active Sovereign Enclave Principals Bonded to roles/aiplatform.user
              </h3>
              <p className="text-xs text-gray-400 mt-1">
                Authorized identity members holding Vertex AI User role privileges under the NEOXZ sovereign cloud architecture.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              {roleData.assignedPrincipals.map((prc) => (
                <div key={prc.id} className="glass-panel border border-white/10 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono text-gray-400 uppercase">{prc.type}</span>
                    <span className="text-[10px] font-mono font-bold text-emerald-300 bg-emerald-500/10 px-2 py-0.5 rounded">
                      {prc.status}
                    </span>
                  </div>

                  <div>
                    <h4 className="font-mono text-xs font-bold text-white break-all">{prc.email}</h4>
                    <p className="text-[11px] text-indigo-300 mt-1">{prc.sovereignTier}</p>
                  </div>

                  <div className="pt-2 border-t border-white/5 text-[10px] font-mono text-gray-500 flex justify-between">
                    <span>Role: {prc.role}</span>
                    <span>Bonded: {new Date(prc.assignedAt).toLocaleDateString()}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 4: GCLOUD & TERRAFORM EXPORT */}
      {activeView === 'export' && (
        <div className="space-y-6">
          {/* gcloud CLI */}
          <div className="glass-panel border border-white/10 rounded-xl p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-mono font-bold text-white flex items-center gap-2">
                <Terminal className="w-4 h-4 text-emerald-400" />
                Google Cloud CLI IAM Binding Command
              </h4>
              <button
                onClick={() => handleCopy(exportData?.gcloudCli || '', 'gcloud')}
                className="text-xs font-mono text-gray-400 hover:text-white flex items-center gap-1 cursor-pointer bg-white/5 hover:bg-white/10 px-2.5 py-1 rounded"
              >
                {copiedText === 'gcloud' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedText === 'gcloud' ? 'Copied' : 'Copy gcloud'}</span>
              </button>
            </div>
            <pre className="p-4 bg-black/60 border border-white/10 rounded-lg text-xs font-mono text-emerald-300 overflow-x-auto whitespace-pre-wrap leading-relaxed">
              {exportData?.gcloudCli || 'Loading command...'}
            </pre>
          </div>

          {/* Terraform */}
          <div className="glass-panel border border-white/10 rounded-xl p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-mono font-bold text-white flex items-center gap-2">
                <Code2 className="w-4 h-4 text-cyan-400" />
                Terraform HCL Resource Declaration
              </h4>
              <button
                onClick={() => handleCopy(exportData?.terraformCode || '', 'terraform')}
                className="text-xs font-mono text-gray-400 hover:text-white flex items-center gap-1 cursor-pointer bg-white/5 hover:bg-white/10 px-2.5 py-1 rounded"
              >
                {copiedText === 'terraform' ? <Check className="w-3.5 h-3.5 text-cyan-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedText === 'terraform' ? 'Copied' : 'Copy HCL'}</span>
              </button>
            </div>
            <pre className="p-4 bg-black/60 border border-white/10 rounded-lg text-xs font-mono text-cyan-300 overflow-x-auto whitespace-pre-wrap leading-relaxed">
              {exportData?.terraformCode || 'Loading terraform...'}
            </pre>
          </div>

          {/* JSON Binding */}
          <div className="glass-panel border border-white/10 rounded-xl p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-mono font-bold text-white flex items-center gap-2">
                <FileText className="w-4 h-4 text-purple-400" />
                Cloud IAM Policy JSON Binding
              </h4>
              <button
                onClick={() => handleCopy(JSON.stringify(exportData?.jsonBinding || {}, null, 2), 'json')}
                className="text-xs font-mono text-gray-400 hover:text-white flex items-center gap-1 cursor-pointer bg-white/5 hover:bg-white/10 px-2.5 py-1 rounded"
              >
                {copiedText === 'json' ? <Check className="w-3.5 h-3.5 text-purple-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedText === 'json' ? 'Copied' : 'Copy JSON'}</span>
              </button>
            </div>
            <pre className="p-4 bg-black/60 border border-white/10 rounded-lg text-xs font-mono text-purple-300 overflow-x-auto whitespace-pre-wrap leading-relaxed">
              {exportData?.jsonBinding ? JSON.stringify(exportData.jsonBinding, null, 2) : 'Loading json...'}
            </pre>
          </div>
        </div>
      )}

      {/* VIEW 5: GOOGLE-CLOUD-AIPLATFORM PYTHON SDK RUNTIME */}
      {activeView === 'python-sdk' && (
        <div className="space-y-6">
          <div className="glass-panel border border-white/10 rounded-xl p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-white/10">
              <div>
                <h3 className="text-base font-semibold text-white flex items-center gap-2">
                  <Terminal className="w-5 h-5 text-cyan-400" />
                  Vertex AI Python SDK Runtime (google-cloud-aiplatform)
                </h3>
                <p className="text-xs text-gray-400 mt-1 font-mono">
                  pip install --upgrade google-cloud-aiplatform · Python {sdkStatus?.pythonVersion || '3.11'} ·{' '}
                  {sdkStatus?.installed ? `Installed v${sdkStatus.aiplatformVersion}` : 'Checking runtime'}
                </p>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={fetchSdkStatus}
                  disabled={sdkLoading || sdkUpgrading}
                  className="px-3.5 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-gray-200 border border-white/10 text-xs font-mono flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${sdkLoading ? 'animate-spin' : ''}`} />
                  <span>Refresh Status</span>
                </button>
                <button
                  type="button"
                  onClick={handleUpgradeSdk}
                  disabled={sdkUpgrading}
                  className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-semibold text-xs font-mono flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${sdkUpgrading ? 'animate-spin' : ''}`} />
                  <span>{sdkUpgrading ? 'Upgrading SDK...' : 'Run pip install --upgrade'}</span>
                </button>
              </div>
            </div>

            {sdkError && (
              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs font-mono text-rose-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{sdkError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-mono">
              <div className="p-4 rounded-lg bg-black/30 border border-white/10 space-y-1">
                <span className="text-gray-400">Package Version</span>
                <div className="text-lg font-bold text-emerald-400 tabular-nums">
                  {sdkStatus?.aiplatformVersion ? `v${sdkStatus.aiplatformVersion}` : sdkLoading ? 'Loading...' : 'Not Found'}
                </div>
                <span className="text-[11px] text-gray-500">google-cloud-aiplatform</span>
              </div>

              <div className="p-4 rounded-lg bg-black/30 border border-white/10 space-y-1">
                <span className="text-gray-400">Python Runtime</span>
                <div className="text-lg font-bold text-white tabular-nums">
                  Python {sdkStatus?.pythonVersion || '—'}
                </div>
                <span className="text-[11px] text-gray-500 truncate block">{sdkStatus?.pythonBin || '/opt/vertex-ai-venv/bin/python'}</span>
              </div>

              <div className="p-4 rounded-lg bg-black/30 border border-white/10 space-y-1">
                <span className="text-gray-400">Pip Executable</span>
                <div className="text-sm font-semibold text-cyan-300 truncate">
                  {sdkStatus?.pipBin || '/opt/vertex-ai-venv/bin/pip'}
                </div>
                <span className="text-[11px] text-gray-500">
                  {sdkStatus?.checkedAt ? `Verified ${new Date(sdkStatus.checkedAt).toLocaleTimeString()}` : 'Ready'}
                </span>
              </div>
            </div>

            {sdkStatus?.packages && (
              <div className="overflow-x-auto border border-white/10 rounded-lg">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="bg-white/5 text-gray-400 border-b border-white/10">
                    <tr>
                      <th className="py-2.5 px-4">Package</th>
                      <th className="py-2.5 px-4 text-right">Installed Version</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {Object.entries(sdkStatus.packages).map(([pkg, ver]) => (
                      <tr key={pkg} className="hover:bg-white/[0.02]">
                        <td className="py-2.5 px-4 text-white">{pkg}</td>
                        <td className="py-2.5 px-4 text-right text-emerald-400 tabular-nums">
                          {ver || 'Not installed'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {sdkStatus?.stdout && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-mono text-gray-400">
                  <span>Last pip upgrade output ({sdkStatus.durationMs}ms)</span>
                </div>
                <pre className="p-4 bg-black/60 border border-white/10 rounded-lg text-xs font-mono text-emerald-300 overflow-x-auto max-h-56 overflow-y-auto whitespace-pre-wrap">
                  {sdkStatus.stdout}
                </pre>
              </div>
            )}
          </div>

          {/* Vertex AI SDK Initializer (init_sample) */}
          <div className="glass-panel border border-white/10 rounded-xl p-6 space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-white/10">
              <div>
                <h3 className="text-base font-semibold text-white flex items-center gap-2">
                  <Code2 className="w-5 h-5 text-emerald-400" />
                  Vertex AI SDK Initializer (init_sample)
                </h3>
                <p className="text-xs text-gray-400 mt-1 font-mono">
                  Configure and execute vertexai.init(...) against the active google-cloud-aiplatform runtime
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleRunInitSample()}
                disabled={initRunning || !sdkStatus?.installed}
                className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black font-semibold text-xs font-mono flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                {initRunning ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
                <span>{initRunning ? 'Initializing...' : 'Run vertexai.init()'}</span>
              </button>
            </div>

            {initError && (
              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs font-mono text-rose-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{initError}</span>
              </div>
            )}

            <form onSubmit={handleRunInitSample} className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
              <label className="space-y-1.5">
                <span className="text-gray-400 block">project</span>
                <input
                  type="text"
                  value={initProject}
                  onChange={(e) => setInitProject(e.target.value)}
                  placeholder="neoxz-core-alpha-v16-pro"
                  className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/15 text-white placeholder-gray-600 focus:outline-none focus:border-cyan-400"
                />
              </label>

              <label className="space-y-1.5">
                <span className="text-gray-400 block">location</span>
                <input
                  type="text"
                  value={initLocation}
                  onChange={(e) => setInitLocation(e.target.value)}
                  placeholder="asia-southeast1"
                  className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/15 text-white placeholder-gray-600 focus:outline-none focus:border-cyan-400"
                />
              </label>

              <label className="space-y-1.5">
                <span className="text-gray-400 block">experiment (optional)</span>
                <input
                  type="text"
                  value={initExperiment}
                  onChange={(e) => setInitExperiment(e.target.value)}
                  placeholder="sovereign-eval-run"
                  className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/15 text-white placeholder-gray-600 focus:outline-none focus:border-cyan-400"
                />
              </label>

              <label className="space-y-1.5">
                <span className="text-gray-400 block">staging_bucket (optional)</span>
                <input
                  type="text"
                  value={initStagingBucket}
                  onChange={(e) => setInitStagingBucket(e.target.value)}
                  placeholder="gs://neoxz-staging-bucket"
                  className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/15 text-white placeholder-gray-600 focus:outline-none focus:border-cyan-400"
                />
              </label>

              <label className="space-y-1.5">
                <span className="text-gray-400 block">credentials</span>
                <select
                  value={initCredentialsMode}
                  onChange={(e) =>
                    setInitCredentialsMode(e.target.value === 'anonymous' ? 'anonymous' : 'default')
                  }
                  className="w-full px-3 py-2 rounded-lg bg-black/60 border border-white/15 text-white focus:outline-none focus:border-cyan-400"
                >
                  <option value="default">None (google.auth.default / ADC)</option>
                  <option value="anonymous">google.auth.credentials.AnonymousCredentials()</option>
                </select>
              </label>

              <label className="space-y-1.5">
                <span className="text-gray-400 block">service_account (optional)</span>
                <input
                  type="text"
                  value={initServiceAccount}
                  onChange={(e) => setInitServiceAccount(e.target.value)}
                  placeholder="vertex-runner@project.iam.gserviceaccount.com"
                  className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/15 text-white placeholder-gray-600 focus:outline-none focus:border-cyan-400"
                />
              </label>

              <label className="space-y-1.5 md:col-span-2">
                <span className="text-gray-400 block">encryption_spec_key_name (optional KMS key path)</span>
                <input
                  type="text"
                  value={initEncryptionKeyName}
                  onChange={(e) => setInitEncryptionKeyName(e.target.value)}
                  placeholder="projects/my-project/locations/asia-southeast1/keyRings/my-ring/cryptoKeys/my-key"
                  className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/15 text-white placeholder-gray-600 focus:outline-none focus:border-cyan-400"
                />
              </label>
            </form>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
              {/* Live global_config Output */}
              <div className="border border-white/10 rounded-lg overflow-hidden bg-black/30">
                <div className="flex items-center justify-between px-4 py-2.5 bg-white/5 border-b border-white/10 text-xs font-mono">
                  <span className="text-white font-semibold flex items-center gap-2">
                    <CheckCircle className={`w-3.5 h-3.5 ${sdkStatus?.lastInitRun ? 'text-emerald-400' : 'text-gray-500'}`} />
                    Initialized global_config
                  </span>
                  <span className="text-gray-400 tabular-nums">
                    {sdkStatus?.lastInitRun?.durationMs != null
                      ? `${sdkStatus.lastInitRun.durationMs}ms`
                      : 'Not executed yet'}
                  </span>
                </div>

                <table className="w-full text-left text-xs font-mono">
                  <tbody className="divide-y divide-white/5">
                    {[
                      ['project', sdkStatus?.lastInitRun?.project],
                      ['location', sdkStatus?.lastInitRun?.location],
                      ['experiment_name', sdkStatus?.lastInitRun?.experimentName],
                      ['staging_bucket', sdkStatus?.lastInitRun?.stagingBucket],
                      ['credentials', sdkStatus?.lastInitRun?.credentialsType],
                      ['service_account', sdkStatus?.lastInitRun?.serviceAccount],
                      ['encryption_spec_key_name', sdkStatus?.lastInitRun?.encryptionSpecKeyName],
                      ['sdk_version', sdkStatus?.lastInitRun?.vertexaiVersion],
                      [
                        'executed_at',
                        sdkStatus?.lastInitRun?.executedAt
                          ? new Date(sdkStatus.lastInitRun.executedAt).toLocaleTimeString()
                          : null,
                      ],
                    ].map(([label, val]) => (
                      <tr key={String(label)} className="hover:bg-white/[0.02]">
                        <td className="py-2 px-4 text-gray-400 whitespace-nowrap">{label}</td>
                        <td className="py-2 px-4 text-right text-cyan-300 break-all tabular-nums">
                          {val || 'None'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Copyable Python Snippet */}
              <div className="border border-white/10 rounded-lg overflow-hidden bg-black/40 flex flex-col">
                <div className="flex items-center justify-between px-4 py-2.5 bg-white/5 border-b border-white/10 text-xs font-mono">
                  <span className="text-white font-semibold">Python init_sample Snippet</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(initSamplePythonCode, 'init-sample')}
                    className="text-xs font-mono text-gray-300 hover:text-white flex items-center gap-1.5 cursor-pointer bg-white/5 hover:bg-white/10 px-2.5 py-1 rounded whitespace-nowrap shrink-0"
                  >
                    {copiedText === 'init-sample' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedText === 'init-sample' ? 'Copied' : 'Copy Python'}</span>
                  </button>
                </div>
                <pre className="p-4 text-xs font-mono text-emerald-300 overflow-x-auto whitespace-pre leading-relaxed flex-1">
                  {initSamplePythonCode}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
