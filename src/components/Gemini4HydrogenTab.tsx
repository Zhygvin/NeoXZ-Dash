import React, { useEffect, useState } from 'react';
import {
  Atom,
  Play,
  ExternalLink,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Check,
  Terminal,
  Zap,
  Layers,
  Clock
} from 'lucide-react';
import {
  GEMINI_4_HYDROGEN_SPEC,
  HYDROGEN_THINKING_TIERS,
  HYDROGEN_AUTOMATION_PLAYBOOKS,
  HydrogenThinkingLevel,
  HydrogenAutomationPlaybook,
  HydrogenExecutionRecord
} from '../data/gemini4HydrogenData';

interface Gemini4HydrogenTabProps {
  token?: string;
  onNavigateToTab?: (tab: string) => void;
}

export const Gemini4HydrogenTab: React.FC<Gemini4HydrogenTabProps> = () => {
  const [subTab, setSubTab] = useState<'runner' | 'playbooks' | 'history'>('runner');
  const [apiKeyConfigured, setApiKeyConfigured] = useState<boolean>(true);
  const [autonomousEnabled, setAutonomousEnabled] = useState<boolean>(true);
  const [togglingAutomation, setTogglingAutomation] = useState<boolean>(false);

  // Runner state
  const [thinkingLevel, setThinkingLevel] = useState<HydrogenThinkingLevel>('HIGH');
  const [structuredJson, setStructuredJson] = useState<boolean>(false);
  const [systemInstruction, setSystemInstruction] = useState<string>(
    'You are the NEOXZ Engineering Sovereign AI orchestrator. Be concise, technical, and accurate.'
  );
  const [prompt, setPrompt] = useState<string>(
    'Summarize the key engineering advantages of gemini-4-hydrogen with ThinkingLevel.XHIGH for autonomous node triage and structured workflow routing.'
  );
  const [runningGenerate, setRunningGenerate] = useState<boolean>(false);
  const [activeResult, setActiveResult] = useState<HydrogenExecutionRecord | null>(null);
  const [runnerError, setRunnerError] = useState<string | null>(null);

  // Playbook state
  const [runningPlaybookId, setRunningPlaybookId] = useState<string | null>(null);
  const [playbookContext, setPlaybookContext] = useState<string>('');
  const [playbookResult, setPlaybookResult] = useState<{
    playbook: HydrogenAutomationPlaybook;
    record: HydrogenExecutionRecord;
  } | null>(null);

  // History state
  const [history, setHistory] = useState<HydrogenExecutionRecord[]>([]);
  const [loadingStatus, setLoadingStatus] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadStatus = async () => {
    setLoadingStatus(true);
    try {
      const res = await fetch('/api/gemini-4-hydrogen/status');
      if (!res.ok) return;
      const data = await res.json();
      setApiKeyConfigured(Boolean(data.apiKeyConfigured));
      setAutonomousEnabled(Boolean(data.autonomousEnabled));
      if (Array.isArray(data.history)) {
        setHistory(data.history);
      }
    } catch {
      // Ignore transient load failures
    } finally {
      setLoadingStatus(false);
    }
  };

  useEffect(() => {
    loadStatus();
  }, []);

  const handleToggleAutomation = async () => {
    setTogglingAutomation(true);
    try {
      const res = await fetch('/api/gemini-4-hydrogen/automation-state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: !autonomousEnabled })
      });
      if (res.ok) {
        const data = await res.json();
        setAutonomousEnabled(Boolean(data.autonomousEnabled));
      }
    } finally {
      setTogglingAutomation(false);
    }
  };

  const handleRunGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    setRunningGenerate(true);
    setRunnerError(null);
    try {
      const res = await fetch('/api/gemini-4-hydrogen/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          systemInstruction,
          thinkingLevel,
          structuredJson
        })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setRunnerError(data.error || `Request failed with status ${res.status}`);
        if (data.record) {
          setHistory((prev) => [data.record, ...prev].slice(0, 20));
        }
        return;
      }
      setActiveResult(data.record);
      setHistory((prev) => [data.record, ...prev].slice(0, 20));
    } catch (err: any) {
      setRunnerError(err?.message || 'Failed to reach server endpoint');
    } finally {
      setRunningGenerate(false);
    }
  };

  const handleRunPlaybook = async (playbookId: string) => {
    setRunningPlaybookId(playbookId);
    setRunnerError(null);
    try {
      const res = await fetch('/api/gemini-4-hydrogen/automate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playbookId,
          customContext: playbookContext
        })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setRunnerError(data.error || `Playbook execution failed with status ${res.status}`);
        return;
      }
      setPlaybookResult({ playbook: data.playbook, record: data.record });
      setHistory((prev) => [data.record, ...prev].slice(0, 20));
    } catch (err: any) {
      setRunnerError(err?.message || 'Failed to run automated playbook');
    } finally {
      setRunningPlaybookId(null);
    }
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Specification & Status Header */}
      <div className="glass-panel rounded-xl border border-white/10 p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-gray-300">
              <span className="text-sky-300 font-semibold">models/gemini-4-hydrogen</span>
              <span aria-hidden="true">·</span>
              <span>{GEMINI_4_HYDROGEN_SPEC.sdkRequirement}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                ${GEMINI_4_HYDROGEN_SPEC.pricing.inputPerMillionUsd.toFixed(2)} in / ${GEMINI_4_HYDROGEN_SPEC.pricing.outputPerMillionUsd.toFixed(2)} out per 1M tokens
              </span>
            </div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2.5">
              <Atom className="w-5 h-5 text-sky-400 shrink-0" />
              <span>Gemini 4 Hydrogen — Server-Side Inference &amp; Automation</span>
            </h2>
            <p className="text-sm text-gray-300 max-w-3xl leading-relaxed">
              Integrated server-side orchestration for Google DeepMind&apos;s Gemini 4 Hydrogen model with configurable LOW, MEDIUM, HIGH, and exclusive XHIGH thinking tiers, typed JSON schema routing, and autonomous operational playbooks.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={handleToggleAutomation}
              disabled={togglingAutomation}
              className={`px-4 py-2 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2 ${
                autonomousEnabled
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/25'
                  : 'bg-white/5 text-gray-300 border-white/15 hover:bg-white/10'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Automation: {autonomousEnabled ? 'Active' : 'Paused'}</span>
            </button>

            <a
              href={GEMINI_4_HYDROGEN_SPEC.announcementUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/15 text-white border border-white/10 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5"
            >
              <span>Release Spec</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Summary Metrics Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 border-t border-white/10 text-xs font-mono">
          <div>
            <span className="text-gray-400 block">Server API Key</span>
            <span className={`font-semibold mt-0.5 flex items-center gap-1.5 ${apiKeyConfigured ? 'text-emerald-400' : 'text-amber-300'}`}>
              {apiKeyConfigured ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
              {apiKeyConfigured ? 'Configured in Secrets' : 'Configure in Settings > Secrets'}
            </span>
          </div>
          <div>
            <span className="text-gray-400 block">Default Thinking Tier</span>
            <span className="text-white font-semibold mt-0.5 block">ThinkingLevel.HIGH</span>
          </div>
          <div>
            <span className="text-gray-400 block">Automated Playbooks</span>
            <span className="text-white font-semibold mt-0.5 tabular-nums block">{HYDROGEN_AUTOMATION_PLAYBOOKS.length} Registered</span>
          </div>
          <div>
            <span className="text-gray-400 block">Session Executions</span>
            <span className="text-white font-semibold mt-0.5 tabular-nums block">{history.length} Logged</span>
          </div>
        </div>
      </div>

      {/* Mode Selector Tabs */}
      <div className="flex items-center gap-1 p-1 bg-white/5 border border-white/10 rounded-lg w-fit">
        <button
          onClick={() => setSubTab('runner')}
          className={`px-4 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2 ${
            subTab === 'runner' ? 'bg-sky-500/20 text-sky-300' : 'text-gray-300 hover:text-white'
          }`}
        >
          <Terminal className="w-3.5 h-3.5" />
          <span>Interactive Runner</span>
        </button>
        <button
          onClick={() => setSubTab('playbooks')}
          className={`px-4 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2 ${
            subTab === 'playbooks' ? 'bg-sky-500/20 text-sky-300' : 'text-gray-300 hover:text-white'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Automated Playbooks</span>
        </button>
        <button
          onClick={() => {
            setSubTab('history');
            loadStatus();
          }}
          className={`px-4 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2 ${
            subTab === 'history' ? 'bg-sky-500/20 text-sky-300' : 'text-gray-300 hover:text-white'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>Execution History ({history.length})</span>
        </button>
      </div>

      {/* Global Error Surface */}
      {runnerError && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-950/20 p-4 flex items-start gap-3 text-xs text-amber-200">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-semibold text-amber-300">Gemini 4 Hydrogen Execution Notice</div>
            <p className="leading-relaxed">{runnerError}</p>
          </div>
        </div>
      )}

      {/* Tab 1: Interactive Runner */}
      {subTab === 'runner' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={handleRunGenerate} className="glass-panel rounded-xl border border-white/10 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">Prompt &amp; Thinking Configuration</h3>
              <span className="text-xs font-mono text-gray-400">POST /api/gemini-4-hydrogen/generate</span>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-gray-300 block">Thinking Tier</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {HYDROGEN_THINKING_TIERS.map((tier) => (
                  <button
                    key={tier.level}
                    type="button"
                    onClick={() => setThinkingLevel(tier.level)}
                    className={`px-3 py-2 rounded-lg text-xs font-mono border text-left transition-colors cursor-pointer ${
                      thinkingLevel === tier.level
                        ? 'bg-sky-500/20 border-sky-400/60 text-sky-200 font-semibold'
                        : 'bg-black/40 border-white/10 text-gray-300 hover:border-white/25'
                    }`}
                  >
                    <div>{tier.level}</div>
                    {tier.exclusiveToHydrogen && (
                      <div className="text-[10px] text-sky-400">Hydrogen Only</div>
                    )}
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-400">
                {HYDROGEN_THINKING_TIERS.find((t) => t.level === thinkingLevel)?.description}
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-gray-300 block">System Instruction</label>
              <input
                type="text"
                value={systemInstruction}
                onChange={(e) => setSystemInstruction(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-black/60 border border-white/10 text-xs text-white focus:outline-none focus:border-sky-400"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-gray-300 block">Prompt Input</label>
              <textarea
                rows={5}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                required
                className="w-full p-3 rounded-lg bg-black/60 border border-white/10 text-xs text-white font-mono focus:outline-none focus:border-sky-400"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
              <label className="flex items-center gap-2 text-xs text-gray-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={structuredJson}
                  onChange={(e) => setStructuredJson(e.target.checked)}
                  className="rounded border-white/20 bg-black text-sky-500"
                />
                <span>Enforce Structured JSON (responseSchema)</span>
              </label>

              <button
                type="submit"
                disabled={runningGenerate}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                {runningGenerate ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Running...</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span>Run Gemini 4 Hydrogen</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Response Viewer */}
          <div className="glass-panel rounded-xl border border-white/10 p-6 space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">Model Output</h3>
                {activeResult && (
                  <div className="flex items-center gap-2 text-xs font-mono text-gray-300 tabular-nums">
                    <span className="text-emerald-400">{activeResult.thinkingLevel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeResult.durationMs}ms</span>
                  </div>
                )}
              </div>

              {activeResult ? (
                <div className="space-y-3">
                  {activeResult.parsedJson ? (
                    <div className="p-4 rounded-lg bg-black/60 border border-white/10 space-y-2.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-gray-400 font-mono">Structured Schema Output</span>
                        <span className="font-mono text-sky-300 uppercase">
                          Severity: {String(activeResult.parsedJson.severity || 'nominal')}
                        </span>
                      </div>
                      <p className="text-white leading-relaxed">{String(activeResult.parsedJson.summary || '')}</p>
                      {Array.isArray(activeResult.parsedJson.recommendedActions) && (
                        <ul className="space-y-1 text-gray-300 list-disc list-inside">
                          {activeResult.parsedJson.recommendedActions.map((act, i) => (
                            <li key={i}>{String(act)}</li>
                          ))}
                        </ul>
                      )}
                      {activeResult.parsedJson.nextStep && (
                        <div className="pt-2 border-t border-white/10 text-emerald-300 font-mono">
                          Next: {String(activeResult.parsedJson.nextStep)}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="p-4 rounded-lg bg-black/60 border border-white/10 text-xs text-gray-100 whitespace-pre-wrap leading-relaxed max-h-80 overflow-y-auto">
                      {activeResult.outputText || '(Empty response)'}
                    </div>
                  )}

                  <div className="flex items-center justify-between text-[11px] font-mono text-gray-400 pt-1">
                    <span className="truncate max-w-xs">DSS SHA-256: {activeResult.dssChecksum.slice(0, 24)}...</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(activeResult.outputText, activeResult.id)}
                      className="text-gray-300 hover:text-white flex items-center gap-1 cursor-pointer"
                    >
                      {copiedId === activeResult.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedId === activeResult.id ? 'Copied' : 'Copy Output'}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-8 rounded-lg border border-dashed border-white/10 text-center space-y-2 text-xs text-gray-400">
                  <Atom className="w-6 h-6 text-sky-400/70 mx-auto" />
                  <p>Select a thinking tier and click &quot;Run Gemini 4 Hydrogen&quot; to invoke <code className="text-sky-300">gemini-4-hydrogen</code> on the server.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Automated Playbooks */}
      {subTab === 'playbooks' && (
        <div className="space-y-6">
          <div className="glass-panel rounded-xl border border-white/10 p-5 space-y-2">
            <label className="text-xs font-medium text-gray-300 block">
              Optional Live Cluster Context Injection (Appended to Playbook Execution)
            </label>
            <input
              type="text"
              value={playbookContext}
              onChange={(e) => setPlaybookContext(e.target.value)}
              placeholder="e.g., Asia-Southeast1 latency 162ms · 3 active DSS nodes · Qwix LoRA enabled"
              className="w-full px-3 py-2 rounded-lg bg-black/60 border border-white/10 text-xs text-white font-mono placeholder-gray-500 focus:outline-none focus:border-sky-400"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {HYDROGEN_AUTOMATION_PLAYBOOKS.map((pb) => {
              const isRunning = runningPlaybookId === pb.id;
              return (
                <div key={pb.id} className="glass-panel rounded-xl border border-white/10 p-5 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-mono text-gray-400">
                      <span>{pb.category} · {pb.cadence}</span>
                      <span className="text-sky-300 font-semibold">{pb.thinkingLevel}</span>
                    </div>
                    <h4 className="text-sm font-semibold text-white">{pb.name}</h4>
                    <p className="text-xs text-gray-300 leading-relaxed">{pb.description}</p>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-white/10">
                    <span className="text-[11px] font-mono text-gray-400">Schema: Structured JSON</span>
                    <button
                      onClick={() => handleRunPlaybook(pb.id)}
                      disabled={isRunning}
                      className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      {isRunning ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                      <span>{isRunning ? 'Executing...' : 'Execute Playbook'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {playbookResult && (
            <div className="glass-panel rounded-xl border border-sky-500/30 p-6 space-y-3">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-sky-300 font-semibold">
                  Completed: {playbookResult.playbook.name} ({playbookResult.record.thinkingLevel})
                </span>
                <span className="text-emerald-400 tabular-nums">{playbookResult.record.durationMs}ms</span>
              </div>
              {playbookResult.record.parsedJson ? (
                <div className="space-y-2 text-xs">
                  <p className="text-white leading-relaxed">{String(playbookResult.record.parsedJson.summary || '')}</p>
                  {Array.isArray(playbookResult.record.parsedJson.recommendedActions) && (
                    <ul className="space-y-1 text-gray-300 list-disc list-inside">
                      {playbookResult.record.parsedJson.recommendedActions.map((act, i) => (
                        <li key={i}>{String(act)}</li>
                      ))}
                    </ul>
                  )}
                  <div className="text-emerald-300 font-mono pt-1">
                    Next Step: {String(playbookResult.record.parsedJson.nextStep || '')}
                  </div>
                </div>
              ) : (
                <pre className="text-xs font-mono text-gray-200 whitespace-pre-wrap">{playbookResult.record.outputText}</pre>
              )}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Execution History */}
      {subTab === 'history' && (
        <div className="glass-panel rounded-xl border border-white/10 overflow-hidden">
          <div className="p-4 border-b border-white/10 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">Server-Side Execution Telemetry</h3>
            <button
              onClick={loadStatus}
              disabled={loadingStatus}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white/5 hover:bg-white/10 text-gray-200 border border-white/10 cursor-pointer flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingStatus ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
          {history.length === 0 ? (
            <div className="p-8 text-center text-xs text-gray-400">
              No executions recorded in this server session yet. Run a prompt or playbook to populate telemetry.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-white/5 text-gray-400 border-b border-white/10">
                  <tr>
                    <th className="py-2.5 px-4">ID</th>
                    <th className="py-2.5 px-4">Mode</th>
                    <th className="py-2.5 px-4">Thinking</th>
                    <th className="py-2.5 px-4">Prompt / Playbook</th>
                    <th className="py-2.5 px-4 text-right">Latency</th>
                    <th className="py-2.5 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {history.map((rec) => (
                    <tr key={rec.id} className="hover:bg-white/5">
                      <td className="py-2.5 px-4 text-gray-300 tabular-nums">{rec.id}</td>
                      <td className="py-2.5 px-4 text-sky-300">{rec.mode}</td>
                      <td className="py-2.5 px-4 text-white">{rec.thinkingLevel}</td>
                      <td className="py-2.5 px-4 text-gray-300 max-w-md truncate">{rec.promptPreview}</td>
                      <td className="py-2.5 px-4 text-right text-gray-200 tabular-nums">{rec.durationMs}ms</td>
                      <td className={`py-2.5 px-4 font-semibold ${rec.status === 'SUCCESS' ? 'text-emerald-400' : 'text-amber-300'}`}>
                        {rec.status}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
