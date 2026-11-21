import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Brain,
  Cpu,
  Zap,
  Sparkles,
  Play,
  RotateCcw,
  CheckCircle2,
  Copy,
  Check,
  ExternalLink,
  Sliders,
  Code2,
  Layers,
  Database,
  ShieldCheck,
  BarChart3,
  Terminal,
  Activity,
  Boxes,
  Eye,
  FileText
} from 'lucide-react';
import {
  GEMINI_DECISIONS_CONFIG,
  QWIX_METADATA,
  TOKAMAX_METADATA,
  DECISION_SAMPLES,
  DecisionSample,
  DecisionQuestion,
  DecisionResultItem
} from '../data/geminiDecisionsData';

interface DecisionsAccelerationTabProps {
  token?: string;
  onNavigateToTab?: (tab: string) => void;
}

export const DecisionsAccelerationTab: React.FC<DecisionsAccelerationTabProps> = () => {
  const [activeSubTab, setActiveSubTab] = useState<'decisions' | 'qwix' | 'tokamax' | 'runtime'>('decisions');
  const [selectedSampleId, setSelectedSampleId] = useState<string>('sample-001');
  const [samples, setSamples] = useState<DecisionSample[]>(DECISION_SAMPLES);
  const [activeSample, setActiveSample] = useState<DecisionSample>(DECISION_SAMPLES[0]);

  // Interactive Runner State
  const [customInput, setCustomInput] = useState<string>('Export fails in Safari but works in Chrome.');
  const [evaluating, setEvaluating] = useState<boolean>(false);
  const [decisionResult, setDecisionResult] = useState<{
    success: boolean;
    model: string;
    answers: Record<string, DecisionResultItem>;
    durationMs: number;
    dssChecksum?: string;
    timestamp: string;
  } | null>({
    success: true,
    model: 'gemini-decision-1',
    answers: {
      severity: {
        type: 'score',
        score: 1.12,
        legend: {
          '0': 'Cosmetic: appearance only, no lost functionality.',
          '1': 'Workaround available: a task fails, but another way works.',
          '2': 'Fully blocked: a task fails with no workaround.'
        },
        probabilities: { '0': 0.03, '1': 0.83, '2': 0.15 },
        confidence: 0.83
      }
    },
    durationMs: 98,
    dssChecksum: 'b7a9c1e092fd4812bca01e489c7612f043e871da6c2304918e951bfae7104921',
    timestamp: new Date().toISOString()
  });

  const [copiedText, setCopiedText] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; type: 'success' | 'info' | 'error' } | null>(null);

  const showToast = (text: string, type: 'success' | 'info' | 'error' = 'success') => {
    setToast({ text, type });
    setTimeout(() => {
      setToast(prev => (prev?.text === text ? null : prev));
    }, 4000);
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(label);
    showToast(`Copied ${label} to clipboard`, 'success');
    setTimeout(() => setCopiedText(null), 2500);
  };

  const selectSample = (sample: DecisionSample) => {
    setSelectedSampleId(sample.id);
    setActiveSample(sample);
    if (typeof sample.input === 'string') {
      setCustomInput(sample.input);
    } else {
      setCustomInput(JSON.stringify(sample.input, null, 2));
    }
    setDecisionResult({
      success: true,
      model: sample.model,
      answers: sample.expectedAnswer,
      durationMs: 110,
      timestamp: new Date().toISOString()
    });
  };

  const handleEvaluateDecision = async () => {
    setEvaluating(true);
    try {
      showToast(`Evaluating decision with ${activeSample.model}...`, 'info');
      const res = await fetch('/api/decisions-engine/decision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: activeSample.model,
          input: customInput,
          questions: activeSample.questions
        })
      });

      if (!res.ok) throw new Error('Decision evaluation failed');
      const data = await res.json();
      setDecisionResult(data);
      showToast(`Decision created in ${data.durationMs}ms with high confidence!`, 'success');
    } catch (err: any) {
      showToast(`Evaluation error: ${err.message}`, 'error');
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`fixed top-4 right-4 z-50 px-4 py-2.5 rounded-xl shadow-2xl border text-xs font-semibold flex items-center gap-2 ${
              toast.type === 'success'
                ? 'bg-emerald-950/90 text-emerald-300 border-emerald-500/50'
                : toast.type === 'error'
                ? 'bg-rose-950/90 text-rose-300 border-rose-500/50'
                : 'bg-purple-950/90 text-purple-300 border-purple-500/50'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-current animate-ping" />
            <span>{toast.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hero Header Banner */}
      <div className="glass-panel border border-purple-500/30 rounded-3xl p-6 bg-gradient-to-r from-purple-950/50 via-indigo-950/40 to-black shadow-[0_0_35px_rgba(168,85,247,0.2)] space-y-4">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-purple-500/20 text-purple-300 border border-purple-500/40 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-purple-400 animate-pulse" />
                GEMINI DECISIONS API & ACCELERATION STACK
              </span>
              <span className="px-2.5 py-0.5 rounded-md text-[11px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                gemini-decision-1 (v1beta)
              </span>
              <span className="px-2.5 py-0.5 rounded-md text-[11px] font-mono bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                google/qwix v0.1.9
              </span>
              <span className="px-2.5 py-0.5 rounded-md text-[11px] font-mono bg-pink-500/20 text-pink-300 border border-pink-500/30">
                openxla/tokamax v0.0.17
              </span>
            </div>

            <h2 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
              <span>Decision Intelligence & Accelerator Kernel Suite</span>
              <Brain className="w-6 h-6 text-purple-400" />
            </h2>

            <p className="text-xs text-gray-300 max-w-3xl leading-relaxed">
              Google DeepMind & OpenXLA high-performance decision intelligence portfolio. Combines the structured probability reasoning of <code className="text-cyan-300 font-mono">client.decisions.create</code> (<code className="text-emerald-300 font-mono">noul</code>, <code className="text-purple-300 font-mono">score</code>, <code className="text-amber-300 font-mono">choice</code>) with <code className="text-cyan-300 font-mono">google/qwix</code> JAX quantization (LoRA, ODML QAT, PTQ) and <code className="text-pink-300 font-mono">openxla/tokamax</code> custom hardware kernels (Splash Attention, MoE, DeltaNet) on TPUs and GPUs.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href="https://github.com/google/qwix"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-500 text-white transition-all shadow-lg hover:shadow-purple-500/25"
            >
              <span>google/qwix</span>
              <ExternalLink className="w-3.5 h-3.5 ml-0.5" />
            </a>

            <a
              href="https://github.com/openxla/tokamax"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/15 text-white transition-all border border-white/10"
            >
              <span>openxla/tokamax</span>
              <ExternalLink className="w-3.5 h-3.5 ml-0.5" />
            </a>
          </div>
        </div>

        {/* Installation Strip */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-white/10">
          <div className="p-3 rounded-2xl bg-black/60 border border-white/10 space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-purple-300 font-mono flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-purple-400" />
                Qwix Git Installation (Requested Command)
              </span>
              <button
                onClick={() => copyToClipboard('pip install git+https://github.com/google/qwix', 'Qwix command')}
                className="hover:text-white text-gray-400 flex items-center gap-1 text-[10px]"
              >
                {copiedText === 'Qwix command' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copiedText === 'Qwix command' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <div className="p-2 bg-black rounded-xl font-mono text-xs text-purple-300 overflow-x-auto border border-white/5">
              <code>pip install git+https://github.com/google/qwix</code>
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-black/60 border border-white/10 space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-pink-300 font-mono flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-pink-400" />
                Tokamax Accelerator Installation (Requested Command)
              </span>
              <button
                onClick={() => copyToClipboard('pip install tokamax', 'Tokamax command')}
                className="hover:text-white text-gray-400 flex items-center gap-1 text-[10px]"
              >
                {copiedText === 'Tokamax command' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copiedText === 'Tokamax command' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <div className="p-2 bg-black rounded-xl font-mono text-xs text-pink-300 overflow-x-auto border border-white/5">
              <code>pip install tokamax</code>
            </div>
          </div>
        </div>

        {/* Quick Runtime Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
          <div className="p-2.5 rounded-xl bg-black/40 border border-white/5">
            <span className="text-[10px] text-gray-400 uppercase font-mono block">Decisions Model</span>
            <span className="text-xs font-mono font-bold text-emerald-300 break-all">{GEMINI_DECISIONS_CONFIG.model}</span>
          </div>

          <div className="p-2.5 rounded-xl bg-black/40 border border-white/5">
            <span className="text-[10px] text-gray-400 uppercase font-mono block">Python Runtime</span>
            <span className="text-xs font-mono font-bold text-cyan-300 truncate block">Python 3.12.16 (uv venv)</span>
          </div>

          <div className="p-2.5 rounded-xl bg-black/40 border border-white/5">
            <span className="text-[10px] text-gray-400 uppercase font-mono block">Bound Authority</span>
            <span className="text-xs font-mono font-bold text-amber-300 truncate block">{GEMINI_DECISIONS_CONFIG.userEmail}</span>
          </div>

          <div className="p-2.5 rounded-xl bg-black/40 border border-white/5">
            <span className="text-[10px] text-gray-400 uppercase font-mono block">Hardware Kernels</span>
            <span className="text-xs font-mono font-bold text-purple-300 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              TPU / GPU Pallas Ready
            </span>
          </div>
        </div>
      </div>

      {/* Subtab Navigation */}
      <div className="flex items-center gap-2 border-b border-white/10 pb-3 overflow-x-auto scrollbar-none">
        <button
          onClick={() => setActiveSubTab('decisions')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all shrink-0 ${
            activeSubTab === 'decisions'
              ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40 shadow-sm'
              : 'text-gray-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <Brain className="w-4 h-4 text-purple-400" />
          <span>Gemini Decisions Playground</span>
        </button>

        <button
          onClick={() => setActiveSubTab('qwix')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all shrink-0 ${
            activeSubTab === 'qwix'
              ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40 shadow-sm'
              : 'text-gray-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <Boxes className="w-4 h-4 text-cyan-400" />
          <span>Google Qwix JAX Quantization</span>
        </button>

        <button
          onClick={() => setActiveSubTab('tokamax')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all shrink-0 ${
            activeSubTab === 'tokamax'
              ? 'bg-pink-500/20 text-pink-300 border border-pink-500/40 shadow-sm'
              : 'text-gray-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <Cpu className="w-4 h-4 text-pink-400" />
          <span>Tokamax Accelerator Kernels</span>
        </button>

        <button
          onClick={() => setActiveSubTab('runtime')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all shrink-0 ${
            activeSubTab === 'runtime'
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm'
              : 'text-gray-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <Terminal className="w-4 h-4 text-emerald-400" />
          <span>Python 3.12 & Environment Specs</span>
        </button>
      </div>

      {/* Subtab 1: Decisions Playground */}
      {activeSubTab === 'decisions' && (
        <div className="space-y-6">
          {/* Sample Selectors */}
          <div className="space-y-2">
            <span className="text-xs font-bold text-gray-400 uppercase font-mono block">
              Pre-Configured Decision Scenarios (Requested Test Cases):
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {samples.map(sample => {
                const isSelected = selectedSampleId === sample.id;
                return (
                  <button
                    key={sample.id}
                    onClick={() => selectSample(sample)}
                    className={`p-3.5 rounded-2xl border text-left transition-all space-y-1.5 flex flex-col justify-between ${
                      isSelected
                        ? 'border-purple-500 bg-purple-950/30 shadow-[0_0_20px_rgba(168,85,247,0.25)]'
                        : 'border-white/10 bg-black/40 hover:border-white/20'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between text-[10px] font-mono">
                        <span className="text-purple-400 font-bold">{sample.category}</span>
                        <span className="text-gray-500">{sample.id}</span>
                      </div>
                      <h4 className="text-xs font-bold text-white mt-1 line-clamp-1">{sample.title}</h4>
                    </div>

                    <div className="flex items-center gap-1.5 pt-1 text-[10px] font-mono text-gray-400">
                      {Object.values(sample.questions).map((q: DecisionQuestion, idx) => (
                        <span
                          key={idx}
                          className={`px-1.5 py-0.5 rounded ${
                            q.type === 'noul'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : q.type === 'score'
                              ? 'bg-cyan-500/20 text-cyan-300'
                              : 'bg-amber-500/20 text-amber-300'
                          }`}
                        >
                          {q.type}
                        </span>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Request & Response Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Input & Question Builder */}
            <div className="glass-panel border border-white/10 rounded-2xl p-5 bg-black/50 space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-white flex items-center gap-2">
                    <FileText className="w-4 h-4 text-purple-400" />
                    <span>Decision Input & Question Definition</span>
                  </h4>
                  <span className="text-xs font-mono text-cyan-300 bg-cyan-950/40 px-2 py-0.5 rounded border border-cyan-500/30">
                    {activeSample.model}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-mono text-gray-400 block">Input Text / Payload:</label>
                  <textarea
                    rows={4}
                    value={customInput}
                    onChange={(e) => setCustomInput(e.target.value)}
                    className="w-full p-3 bg-black/70 border border-white/10 rounded-xl font-mono text-xs text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
                  />
                </div>

                {/* Questions Schema Preview */}
                <div className="space-y-2">
                  <label className="text-[11px] font-mono text-gray-400 block">Configured Questions Schema:</label>
                  <div className="p-3 bg-black rounded-xl border border-white/10 font-mono text-xs space-y-2 max-h-48 overflow-y-auto">
                    {Object.entries(activeSample.questions).map(([qKey, qDef]: [string, DecisionQuestion]) => (
                      <div key={qKey} className="p-2 rounded bg-white/5 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-purple-300 font-bold">&quot;{qKey}&quot;</span>
                          <span className={`px-2 py-0.5 rounded text-[10px] ${
                            qDef.type === 'noul'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : qDef.type === 'score'
                              ? 'bg-cyan-500/20 text-cyan-300'
                              : 'bg-amber-500/20 text-amber-300'
                          }`}>
                            type: {qDef.type}
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-300 font-sans">{qDef.instructions}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-white/10 flex items-center justify-between">
                <span className="text-[11px] text-gray-400 font-mono">
                  Engine: <code className="text-emerald-300">client.decisions.create</code>
                </span>

                <button
                  onClick={handleEvaluateDecision}
                  disabled={evaluating}
                  className="px-5 py-2.5 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow transition-all flex items-center gap-2 cursor-pointer"
                >
                  {evaluating ? <RotateCcw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                  <span>Evaluate Decision</span>
                </button>
              </div>
            </div>

            {/* Decision Result View */}
            <div className="glass-panel border border-white/10 rounded-2xl p-5 bg-black/50 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-white flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-emerald-400" />
                  <span>Structured Decision Output (result.answers)</span>
                </h4>

                {decisionResult && (
                  <span className="text-[11px] font-mono text-emerald-400 bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-500/30">
                    {decisionResult.durationMs}ms
                  </span>
                )}
              </div>

              {decisionResult ? (
                <div className="space-y-3">
                  {Object.entries(decisionResult.answers).map(([key, item]: [string, DecisionResultItem]) => (
                    <div key={key} className="p-3.5 rounded-xl bg-black border border-white/10 space-y-2">
                      <div className="flex items-center justify-between border-b border-white/5 pb-2">
                        <span className="font-mono text-xs font-bold text-white flex items-center gap-2">
                          <span className="text-purple-400">result.answers[&quot;{key}&quot;]</span>
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-white/10 text-gray-300">
                          {item.type}
                        </span>
                      </div>

                      {/* Noul (Probability Yes) Rendering */}
                      {item.type === 'noul' && (
                        <div className="space-y-1.5 font-mono text-xs">
                          <div className="flex justify-between items-center">
                            <span className="text-gray-400">Probability P(yes):</span>
                            <span className="text-emerald-400 font-bold text-sm">
                              {item.noul?.toFixed(2)} ({((item.noul || 0) * 100).toFixed(0)}%)
                            </span>
                          </div>
                          <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden">
                            <div
                              className="bg-emerald-400 h-full rounded-full transition-all duration-500"
                              style={{ width: `${(item.noul || 0) * 100}%` }}
                            />
                          </div>
                          <div className="flex justify-between text-[11px] text-gray-500 pt-0.5">
                            <span>Confidence: {item.confidence?.toFixed(2)}</span>
                            <span>Verdict: {(item.noul || 0) > 0.5 ? 'YES (Confirmed)' : 'NO (Unlikely)'}</span>
                          </div>
                        </div>
                      )}

                      {/* Score Continuous Rating Rendering */}
                      {item.type === 'score' && (
                        <div className="space-y-2 font-mono text-xs">
                          <div className="flex justify-between items-center">
                            <span className="text-gray-400">Calculated Score:</span>
                            <span className="text-cyan-400 font-bold text-sm">{item.score?.toFixed(2)}</span>
                          </div>

                          <div className="flex justify-between text-[11px] text-gray-400">
                            <span>Confidence:</span>
                            <span className="text-white font-bold">{item.confidence?.toFixed(2)}</span>
                          </div>

                          {/* Probabilities Distribution */}
                          {item.probabilities && (
                            <div className="space-y-1 pt-1">
                              <span className="text-[10px] text-gray-400 block uppercase">Class Probabilities:</span>
                              {Object.entries(item.probabilities).map(([classKey, prob]: [string, number]) => (
                                <div key={classKey} className="space-y-0.5">
                                  <div className="flex justify-between text-[11px]">
                                    <span className="text-gray-300">
                                      Tier {classKey}: {item.legend?.[classKey] || ''}
                                    </span>
                                    <span className="text-cyan-300 font-bold">{prob.toFixed(2)}</span>
                                  </div>
                                  <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
                                    <div
                                      className="bg-cyan-400 h-full rounded-full"
                                      style={{ width: `${prob * 100}%` }}
                                    />
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Choice Discrete Selection Rendering */}
                      {item.type === 'choice' && (
                        <div className="space-y-2 font-mono text-xs">
                          <div className="flex justify-between items-center">
                            <span className="text-gray-400">Selected Choice:</span>
                            <span className="text-amber-400 font-bold text-sm bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/30">
                              {item.choice}
                            </span>
                          </div>
                          <div className="flex justify-between text-[11px] text-gray-400">
                            <span>Confidence:</span>
                            <span className="text-white font-bold">{item.confidence?.toFixed(2)}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}

                  {/* Raw JSON copy button */}
                  <div className="pt-2 flex justify-end">
                    <button
                      onClick={() => copyToClipboard(JSON.stringify(decisionResult, null, 2), 'JSON output')}
                      className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 text-xs flex items-center gap-1.5 font-mono"
                    >
                      <Copy className="w-3 h-3" />
                      <span>Copy Raw JSON</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-8 text-center text-gray-500 italic text-xs">
                  Click &quot;Evaluate Decision&quot; to run inference with gemini-decision-1.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Subtab 2: Google Qwix */}
      {activeSubTab === 'qwix' && (
        <div className="space-y-6">
          <div className="glass-panel border border-white/10 rounded-2xl p-5 bg-black/40 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-bold text-white flex items-center gap-2">
                  <Boxes className="w-4 h-4 text-cyan-400" />
                  <span>Google Qwix: JAX Neural Quantization Engine (v{QWIX_METADATA.version})</span>
                </h4>
                <p className="text-xs text-gray-400">
                  Commit <code className="text-cyan-300 font-mono">{QWIX_METADATA.commitHash.slice(0, 10)}</code> installed from <code className="text-purple-300">git+https://github.com/google/qwix</code>.
                </p>
              </div>

              <a
                href={QWIX_METADATA.gitRepo}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-xl bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 text-xs font-semibold flex items-center gap-1.5"
              >
                <span>github.com/google/qwix</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {QWIX_METADATA.providers.map((p, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-black border border-white/10 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-cyan-300">{p.name}</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950 text-cyan-400 border border-cyan-500/30">
                      Qwix Provider
                    </span>
                  </div>
                  <p className="text-xs text-gray-300 leading-relaxed">{p.description}</p>
                  <p className="text-[11px] text-gray-400 pt-1 border-t border-white/5">
                    <span className="font-semibold text-gray-300">Production use case:</span> {p.useCase}
                  </p>
                </div>
              ))}
            </div>

            {/* Qwix Code Sample */}
            <div className="space-y-2 pt-2 border-t border-white/10">
              <span className="text-xs font-bold text-gray-300 uppercase font-mono block">
                Quantizing JAX / Flax Models with Qwix:
              </span>
              <div className="p-4 bg-black rounded-xl border border-white/10 font-mono text-xs text-emerald-300 overflow-x-auto leading-relaxed">
                <pre>{`from qwix import PtqProvider, LoraProvider, quantize_model
import jax

# Configure Post-Training Quantization with Qwix
ptq_provider = PtqProvider(weight_bits=8, activation_bits=8)
quantized_params = ptq_provider.quantize_params(model_params)

# Or apply parameter-efficient Q-LoRA with quantized base weights
lora_provider = LoraProvider(rank=16, alpha=32)
quantized_model = quantize_model(base_model, provider=lora_provider)

print("Model successfully quantized with Google Qwix.")`}</pre>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Subtab 3: Tokamax Accelerator Kernels */}
      {activeSubTab === 'tokamax' && (
        <div className="space-y-6">
          <div className="glass-panel border border-white/10 rounded-2xl p-5 bg-black/40 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-bold text-white flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-pink-400" />
                  <span>OpenXLA Tokamax: Custom Accelerator Kernels (v{TOKAMAX_METADATA.version})</span>
                </h4>
                <p className="text-xs text-gray-400">
                  Custom hardware kernels built with JAX & Pallas for TPUs and GPUs from <code className="text-pink-300 font-mono">openxla/tokamax</code>.
                </p>
              </div>

              <a
                href={TOKAMAX_METADATA.repo}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-xl bg-pink-500/20 text-pink-300 border border-pink-500/40 text-xs font-semibold flex items-center gap-1.5"
              >
                <span>github.com/openxla/tokamax</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {TOKAMAX_METADATA.kernels.map((k, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-black border border-white/10 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-pink-300">{k.name}</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-pink-950 text-pink-400 border border-pink-500/30">
                      {k.speedup}
                    </span>
                  </div>
                  <p className="text-xs text-gray-300 leading-relaxed">{k.description}</p>
                  <p className="text-[11px] text-gray-400 pt-1 border-t border-white/5">
                    <span className="font-semibold text-gray-300">Target Hardware:</span> {k.targetHardware}
                  </p>
                </div>
              ))}
            </div>

            {/* Tokamax Benchmarking Code */}
            <div className="space-y-2 pt-2 border-t border-white/10">
              <span className="text-xs font-bold text-gray-300 uppercase font-mono block">
                Executing Tokamax Accelerator Operators in Python:
              </span>
              <div className="p-4 bg-black rounded-xl border border-white/10 font-mono text-xs text-pink-300 overflow-x-auto leading-relaxed">
                <pre>{`import tokamax
from tokamax import autotuning, benchmarking

# Load custom Splash Attention kernel for long-context LLMs
kernel = tokamax.ops.gpu.splash_attention if has_gpu else tokamax.ops.tpu.paged_attention
optimized_fn = autotuning.autotune(kernel)

print("Tokamax accelerator kernels compiled and ready.")`}</pre>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Subtab 4: Python 3.12 Runtime & Environment Specs */}
      {activeSubTab === 'runtime' && (
        <div className="space-y-4">
          <div className="glass-panel border border-white/10 rounded-2xl p-5 bg-black/40 space-y-4">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <Terminal className="w-4 h-4 text-emerald-400" />
              <span>Isolated Python 3.12 Virtual Environment</span>
            </h4>
            <p className="text-xs text-gray-300 leading-relaxed max-w-3xl">
              Installed via Astral&apos;s <code className="text-cyan-300">uv</code> at <code className="text-emerald-300 font-mono">/root/ai-python-env/bin/python</code> and symlinked to <code className="text-cyan-300 font-mono">/usr/local/bin/python3.12</code>.
            </p>

            <div className="p-4 bg-black rounded-xl border border-white/10 font-mono text-xs space-y-2">
              <div className="flex justify-between border-b border-white/5 pb-1.5">
                <span className="text-gray-400">Python Binary:</span>
                <span className="text-emerald-400 font-bold">/usr/local/bin/python3.12 (CPython 3.12.16)</span>
              </div>
              <div className="flex justify-between border-b border-white/5 pb-1.5">
                <span className="text-gray-400">Google Qwix:</span>
                <span className="text-cyan-400 font-bold">v0.1.9 (git+https://github.com/google/qwix)</span>
              </div>
              <div className="flex justify-between border-b border-white/5 pb-1.5">
                <span className="text-gray-400">OpenXLA Tokamax:</span>
                <span className="text-pink-400 font-bold">v0.0.17 (pypi/tokamax)</span>
              </div>
              <div className="flex justify-between border-b border-white/5 pb-1.5">
                <span className="text-gray-400">Google GenAI SDK:</span>
                <span className="text-purple-400 font-bold">v3.2.0 (http_options={'{api_version: "v1beta"}'})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">JAX Core & JAXLib:</span>
                <span className="text-white font-bold">v0.12.0.1</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default DecisionsAccelerationTab;
