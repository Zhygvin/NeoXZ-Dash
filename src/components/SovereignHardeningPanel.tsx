import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Lock,
  Activity,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Play,
  Terminal,
  ShieldAlert,
} from 'lucide-react';
import { getSovereignSessionMeta } from '../lib/sovereignSecurity';

interface DefenseLayer {
  id: string;
  name: string;
  status: string;
  detail: string;
}

interface SecurityAuditEntry {
  id: string;
  timestamp: string;
  category: string;
  severity: 'info' | 'warning' | 'critical';
  route: string;
  method: string;
  sourceIp: string;
  detail: string;
}

interface SecurityStatusPayload {
  hardeningState: string;
  principal: {
    fullName: string;
    alias: string;
    displayName: string;
    jurisdiction: string;
    email: string;
    role: string;
  };
  activeSession: {
    sub: string;
    method: string;
    issuedAt: string;
    expiresAt: string;
  } | null;
  defenseLayers: DefenseLayer[];
  metrics: {
    verifiedSessions: number;
    blockedUnauthorized: number;
    blockedInjections: number;
    blockedRateLimits: number;
    strippedPrototypeKeys: number;
  };
  auditLog: SecurityAuditEntry[];
}

interface SelfTestVector {
  name: string;
  passed: boolean;
}

export default function SovereignHardeningPanel() {
  const [status, setStatus] = useState<SecurityStatusPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [runningSelfTest, setRunningSelfTest] = useState(false);
  const [selfTestResults, setSelfTestResults] = useState<{
    allPassed: boolean;
    vectors: SelfTestVector[];
    timestamp: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const clientMeta = getSovereignSessionMeta();

  const loadSecurityStatus = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/security/status');
      if (!res.ok) {
        throw new Error(`Security telemetry unavailable (${res.status})`);
      }
      const data = await res.json();
      setStatus(data);
    } catch (err: any) {
      setError(err?.message || 'Unable to query Sovereign security status.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSecurityStatus();
  }, []);

  const handleRunSelfTest = async () => {
    setRunningSelfTest(true);
    setError(null);
    try {
      const res = await fetch('/api/security/self-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trigger: 'sovereign_principal_audit' }),
      });
      if (!res.ok) {
        throw new Error(`Self-test endpoint error (${res.status})`);
      }
      const data = await res.json();
      setSelfTestResults(data);
      await loadSecurityStatus();
    } catch (err: any) {
      setError(err?.message || 'Failed to execute penetration self-test.');
    } finally {
      setRunningSelfTest(false);
    }
  };

  return (
    <div className="glass-panel border border-emerald-500/30 rounded-xl p-6 space-y-6 md:col-span-2">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-semibold text-white tracking-wider uppercase font-mono">
                ZERO-TRUST SOVEREIGN INFRASTRUCTURE HARDENING
              </h3>
              <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-mono text-[10px]">
                {status?.hardeningState || 'ZERO_TRUST_ENFORCED'}
              </span>
            </div>
            <p className="text-xs text-gray-400 mt-1">
              Exclusive Principal Authority: <strong className="text-white">{clientMeta.principalName}</strong> ({clientMeta.principalEmail})
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadSecurityStatus}
            disabled={loading}
            className="px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-xs font-mono text-gray-300 hover:text-white flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={handleRunSelfTest}
            disabled={runningSelfTest}
            className="px-3.5 py-2 bg-emerald-500 hover:bg-emerald-400 text-black font-semibold rounded-lg text-xs font-mono flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <Play className="w-3.5 h-3.5" />
            {runningSelfTest ? 'Auditing...' : 'Run Penetration Self-Test'}
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-3 text-xs text-amber-300 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Telemetry Counters */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="bg-black/40 border border-white/10 rounded-lg p-3">
          <div className="text-[10px] font-mono text-gray-500 uppercase">Verified Sessions</div>
          <div className="text-lg font-bold font-mono text-emerald-400 mt-1">
            {status?.metrics.verifiedSessions ?? 1}
          </div>
        </div>
        <div className="bg-black/40 border border-white/10 rounded-lg p-3">
          <div className="text-[10px] font-mono text-gray-500 uppercase">Unauthorized Blocked</div>
          <div className="text-lg font-bold font-mono text-amber-400 mt-1">
            {status?.metrics.blockedUnauthorized ?? 0}
          </div>
        </div>
        <div className="bg-black/40 border border-white/10 rounded-lg p-3">
          <div className="text-[10px] font-mono text-gray-500 uppercase">Injections Blocked</div>
          <div className="text-lg font-bold font-mono text-[#ff0055] mt-1">
            {status?.metrics.blockedInjections ?? 0}
          </div>
        </div>
        <div className="bg-black/40 border border-white/10 rounded-lg p-3">
          <div className="text-[10px] font-mono text-gray-500 uppercase">Proto Keys Stripped</div>
          <div className="text-lg font-bold font-mono text-cyan-400 mt-1">
            {status?.metrics.strippedPrototypeKeys ?? 0}
          </div>
        </div>
        <div className="bg-black/40 border border-white/10 rounded-lg p-3 col-span-2 sm:col-span-1">
          <div className="text-[10px] font-mono text-gray-500 uppercase">Rate Limits Tripped</div>
          <div className="text-lg font-bold font-mono text-purple-400 mt-1">
            {status?.metrics.blockedRateLimits ?? 0}
          </div>
        </div>
      </div>

      {/* Active Defense Layers */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {(status?.defenseLayers || []).map((layer) => (
          <div
            key={layer.id}
            className="bg-white/[0.03] border border-white/10 rounded-lg p-3.5 flex items-start justify-between gap-3"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Lock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="text-xs font-semibold text-white">{layer.name}</span>
              </div>
              <p className="text-[11px] text-gray-400 leading-relaxed">{layer.detail}</p>
            </div>
            <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 font-mono text-[9px] shrink-0">
              {layer.status}
            </span>
          </div>
        ))}
      </div>

      {/* Penetration Self-Test Results */}
      {selfTestResults && (
        <div className="bg-black/50 border border-emerald-500/30 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-mono font-semibold text-emerald-300">
              <Activity className="w-4 h-4" />
              <span>RED-TEAM PENETRATION SELF-TEST RESULTS</span>
            </div>
            <span className="text-[10px] font-mono text-emerald-400">
              {selfTestResults.allPassed ? '6 / 6 VECTORS HARDENED' : 'REVIEW REQUIRED'}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {selfTestResults.vectors.map((vec) => (
              <div
                key={vec.name}
                className="flex items-center justify-between bg-white/5 border border-white/10 rounded px-3 py-2 text-xs"
              >
                <span className="text-gray-300">{vec.name}</span>
                <span
                  className={`font-mono text-[10px] font-bold flex items-center gap-1 ${
                    vec.passed ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  <CheckCircle2 className="w-3 h-3" />
                  {vec.passed ? 'BLOCKED' : 'FAILED'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Security Audit Feed */}
      {status?.auditLog && status.auditLog.length > 0 && (
        <div className="bg-black/40 border border-white/10 rounded-lg p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-gray-400">
            <Terminal className="w-3.5 h-3.5 text-emerald-400" />
            <span>Sovereign Security & Intrusion Shield Audit Ledger</span>
          </div>
          <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
            {status.auditLog.map((entry) => (
              <div
                key={entry.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px] font-mono bg-white/[0.02] border border-white/5 rounded px-2.5 py-1.5"
              >
                <div className="flex items-center gap-2 min-w-0">
                  {entry.severity === 'critical' ? (
                    <ShieldAlert className="w-3.5 h-3.5 text-[#ff0055] shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  )}
                  <span className="text-cyan-300 shrink-0">[{entry.category}]</span>
                  <span className="text-gray-300 truncate">{entry.detail}</span>
                </div>
                <span className="text-[10px] text-gray-500 shrink-0">
                  {new Date(entry.timestamp).toLocaleTimeString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
