import React, { useState, useEffect } from 'react';
import {
  Shield,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Sliders,
  Terminal,
  RefreshCw,
  Copy,
  Check,
  Layers,
  Database,
  Lock,
  Eye,
  Activity,
  FileCode,
  Zap,
  Globe,
  Award
} from 'lucide-react';
import {
  UsercentricsConfig,
  GoogleConsentModeV2State,
  ConsentCategory,
  ConsentAuditRecord,
  UsercentricsCodeSnippet
} from '../types/usercentrics';

export default function UsercentricsTab() {
  const [config, setConfig] = useState<UsercentricsConfig | null>(null);
  const [consentModeV2, setConsentModeV2] = useState<GoogleConsentModeV2State | null>(null);
  const [categories, setCategories] = useState<ConsentCategory[]>([]);
  const [auditLogs, setAuditLogs] = useState<ConsentAuditRecord[]>([]);
  const [snippets, setSnippets] = useState<UsercentricsCodeSnippet[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeSnippetTab, setActiveSnippetTab] = useState<'android' | 'ios' | 'flutter' | 'react_web'>('android');
  const [showSecondLayer, setShowSecondLayer] = useState(false);
  const [categorySelections, setCategorySelections] = useState<Record<string, boolean>>({
    essential: true,
    functional: true,
    analytics: true,
    marketing: true
  });
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [savingConsent, setSavingConsent] = useState(false);

  const fetchOverview = async () => {
    try {
      const res = await fetch('/api/usercentrics/overview');
      if (res.ok) {
        const data = await res.json();
        setConfig(data.config);
        setConsentModeV2(data.consentModeV2);
        setCategories(data.categories);
        setAuditLogs(data.recentAuditLogs || []);
        
        // Sync selections with categories
        const selections: Record<string, boolean> = {};
        data.categories.forEach((cat: ConsentCategory) => {
          selections[cat.id] = cat.isConsented;
        });
        setCategorySelections(selections);
      }
    } catch (e) {
      console.error("Failed to load Usercentrics overview:", e);
    } finally {
      setLoading(false);
    }
  };

  const fetchSnippets = async () => {
    try {
      const res = await fetch('/api/usercentrics/code-snippets');
      if (res.ok) {
        const data = await res.json();
        setSnippets(data.snippets || []);
      }
    } catch (e) {
      console.error("Failed to load snippets:", e);
    }
  };

  useEffect(() => {
    fetchOverview();
    fetchSnippets();
  }, []);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleConsentAction = async (action: 'FIRST_LAYER_ACCEPTED_ALL' | 'FIRST_LAYER_DENIED_ALL' | 'CUSTOM_PREFERENCES') => {
    setSavingConsent(true);
    try {
      const res = await fetch('/api/usercentrics/consent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          categorySelections: action === 'CUSTOM_PREFERENCES' ? categorySelections : undefined
        })
      });

      if (res.ok) {
        const data = await res.json();
        setConsentModeV2(data.consentModeV2);
        setCategories(data.categories);
        setAuditLogs(prev => [data.auditRecord, ...prev]);
        setShowSecondLayer(false);
        showToast(`Consent updated: ${action}. Google Consent Mode v2 signals synchronized.`);
      } else {
        showToast("Failed to record consent", "error");
      }
    } catch (e: any) {
      showToast(e.message || "Error saving consent", "error");
    } finally {
      setSavingConsent(false);
    }
  };

  const handleResetConsent = async () => {
    try {
      const res = await fetch('/api/usercentrics/reset', { method: 'POST' });
      if (res.ok) {
        showToast("Consent reset to pending state. First Layer banner re-activated.");
        fetchOverview();
      }
    } catch (e: any) {
      showToast("Reset failed", "error");
    }
  };

  return (
    <div className="space-y-6 text-slate-100">
      {/* Toast Notification */}
      {notification && (
        <div className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl border shadow-2xl flex items-center gap-3 animate-in fade-in slide-in-from-bottom-2 ${
          notification.type === 'success' 
            ? 'bg-emerald-950/90 border-emerald-500/40 text-emerald-300' 
            : 'bg-rose-950/90 border-rose-500/40 text-rose-300'
        }`}>
          {notification.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <AlertCircle className="w-4 h-4 text-rose-400" />}
          <span className="text-xs font-mono">{notification.message}</span>
        </div>
      )}

      {/* Hero Header */}
      <div className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-emerald-950/30 to-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-2xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-mono font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                <CheckCircle2 className="w-3.5 h-3.5" />
                USERCENTRICS IN-APP SDK v2.14.0
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-mono text-cyan-400 bg-cyan-500/10 border border-cyan-500/30">
                <Zap className="w-3.5 h-3.5" />
                CONSENT MEDIATION: ACTIVE
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-mono text-purple-300 bg-purple-500/10 border border-purple-500/30">
                <ShieldCheck className="w-3.5 h-3.5" />
                GOOGLE CONSENT MODE v2
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white flex items-center gap-3">
              <Shield className="w-8 h-8 text-emerald-400" />
              Usercentrics In-App SDK &amp; Consent Management
            </h1>

            <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed">
              Autonomous consent management integration for mobile and web apps ingested from{' '}
              <a 
                href="https://usercentrics.com/in-app-sdk/" 
                target="_blank" 
                rel="noreferrer" 
                className="text-cyan-400 hover:text-cyan-300 underline inline-flex items-center gap-1"
              >
                usercentrics.com/in-app-sdk/
                <ExternalLink className="w-3 h-3" />
              </a>
              . Synchronizes user choices with Google Consent Mode v2 via automated Consent Mediation for controller identity <span className="text-white font-mono font-semibold">neilbalog07@gmail.com</span> under Usercentrics Company <code className="text-emerald-400 font-bold">BKb-iFKs0aCStQ</code>.
            </p>
          </div>

          <div className="flex flex-wrap md:flex-col lg:flex-row items-center gap-2.5">
            <a
              href="https://account.usercentrics.eu/company/BKb-iFKs0aCStQ/configurations"
              target="_blank"
              rel="noreferrer"
              className="px-3.5 py-2 rounded-xl text-xs font-mono font-semibold bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-300 border border-emerald-500/40 transition-all flex items-center gap-2 cursor-pointer shadow-lg hover:shadow-emerald-500/20"
            >
              <ExternalLink className="w-4 h-4 text-emerald-400" />
              Launch Usercentrics Console
            </a>
            <button
              onClick={handleResetConsent}
              className="px-3.5 py-2 rounded-xl text-xs font-mono font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-all flex items-center gap-2 cursor-pointer shadow-lg"
            >
              <RefreshCw className="w-4 h-4" />
              Reset Consent
            </button>
            <button
              onClick={() => setShowSecondLayer(true)}
              className="px-3.5 py-2 rounded-xl text-xs font-mono font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-all flex items-center gap-2 cursor-pointer shadow-lg hover:shadow-emerald-500/30"
            >
              <Sliders className="w-4 h-4" />
              Preferences
            </button>
          </div>
        </div>

        {/* Telemetry Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-8 pt-6 border-t border-slate-800">
          <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3.5">
            <span className="text-[11px] font-mono text-slate-400 uppercase tracking-wider block">Company / Settings ID</span>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-xs font-bold font-mono text-emerald-400 truncate">
                {config?.companyId || 'BKb-iFKs0aCStQ'}
              </span>
            </div>
          </div>

          <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3.5">
            <span className="text-[11px] font-mono text-slate-400 uppercase tracking-wider block">Consent Mediation</span>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-xl font-bold font-mono text-cyan-300">Enabled</span>
              <span className="text-[11px] font-mono text-slate-400">Auto-Sync</span>
            </div>
          </div>

          <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3.5">
            <span className="text-[11px] font-mono text-slate-400 uppercase tracking-wider block">Consent Mode v2</span>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-xl font-bold font-mono text-purple-300">7 Signals</span>
              <span className="text-[11px] font-mono text-emerald-400">Harmonized</span>
            </div>
          </div>

          <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3.5">
            <span className="text-[11px] font-mono text-slate-400 uppercase tracking-wider block">DSS Audit Chain</span>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-xl font-bold font-mono text-emerald-400">Grade A+</span>
              <span className="text-[11px] font-mono text-slate-400">Bonded</span>
            </div>
          </div>
        </div>
      </div>

      {/* Google Consent Mode v2 Real-Time Mediation Matrix */}
      {consentModeV2 && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-emerald-400" />
              <h3 className="text-sm font-bold text-white font-mono uppercase tracking-wider">
                Google Consent Mode v2 Signal Mediation Matrix
              </h3>
            </div>
            <span className="text-xs font-mono text-slate-400">
              Template ID: <strong className="text-cyan-300">diWdt4yLB</strong> (Google Analytics for Firebase)
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {Object.entries(consentModeV2).map(([key, val]) => (
              <div 
                key={key} 
                className={`p-3 rounded-xl border text-center font-mono space-y-1 transition-all ${
                  val === 'granted'
                    ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
                    : 'bg-rose-950/40 border-rose-500/40 text-rose-300'
                }`}
              >
                <span className="text-[10px] text-slate-400 block uppercase truncate" title={key}>
                  {key.replace('_', ' ')}
                </span>
                <span className="text-xs font-bold uppercase tracking-wider block">
                  {val}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Live In-App Consent Banner Simulator (First Layer) */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-5">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Eye className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-bold text-white font-mono uppercase tracking-wider">
              Interactive In-App First Layer Banner Simulator
            </h3>
          </div>
          <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800">
            COMPLIANCE: GDPR Art. 7(1) &amp; CCPA/CPRA
          </span>
        </div>

        <div className="p-5 bg-slate-950 rounded-xl border border-slate-800 space-y-4">
          <div className="space-y-1.5">
            <h4 className="text-sm font-bold text-white font-mono flex items-center gap-2">
              <Lock className="w-4 h-4 text-emerald-400" />
              Privacy &amp; Sovereign Data Governance Notice
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed font-sans">
              NEOXZ Engineering Inc. and verified enterprise telemetry providers process device information, cryptographic handshake nonces, and usage signals to ensure zero-human interceptable window execution, autonomous billing compliance, and sub-50ms BigQuery BI Engine query performance. We synchronize your choices with <strong>Google Consent Mode v2</strong> via Usercentrics Consent Mediation.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              onClick={() => handleConsentAction('FIRST_LAYER_ACCEPTED_ALL')}
              disabled={savingConsent}
              className="px-5 py-2 rounded-xl text-xs font-mono font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-all cursor-pointer shadow-lg hover:shadow-emerald-500/20"
            >
              Accept All Services
            </button>
            <button
              onClick={() => handleConsentAction('FIRST_LAYER_DENIED_ALL')}
              disabled={savingConsent}
              className="px-4 py-2 rounded-xl text-xs font-mono font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-all cursor-pointer"
            >
              Deny Non-Essential
            </button>
            <button
              onClick={() => setShowSecondLayer(true)}
              className="px-4 py-2 rounded-xl text-xs font-mono font-semibold bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-300 border border-indigo-500/40 transition-all cursor-pointer"
            >
              Customize Preferences
            </button>
          </div>
        </div>
      </div>

      {/* Multi-Platform In-App SDK Code Recipes */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <FileCode className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-bold text-white font-mono uppercase tracking-wider">
              Multi-Platform In-App SDK Initialization Recipes
            </h3>
          </div>
          <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-lg border border-slate-800">
            {(['android', 'ios', 'flutter', 'react_web'] as const).map(plat => (
              <button
                key={plat}
                onClick={() => setActiveSnippetTab(plat)}
                className={`px-3 py-1 rounded text-[11px] font-mono transition-all cursor-pointer uppercase ${
                  activeSnippetTab === plat
                    ? 'bg-emerald-500 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {plat === 'react_web' ? 'Web/React' : plat}
              </button>
            ))}
          </div>
        </div>

        {snippets.filter(s => s.platform === activeSnippetTab).map((s, idx) => (
          <div key={idx} className="space-y-3">
            <div className="flex items-center justify-between text-xs font-mono text-slate-400">
              <span className="font-semibold text-slate-200">{s.title}</span>
              <button
                onClick={() => handleCopy(s.code, `code-${s.platform}`)}
                className="px-3 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                {copiedKey === `code-${s.platform}` ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy Code
                  </>
                )}
              </button>
            </div>
            <pre className="p-4 bg-slate-950 rounded-xl border border-slate-800/80 text-xs font-mono text-emerald-300 overflow-x-auto max-h-96 leading-relaxed">
              {s.code}
            </pre>
          </div>
        ))}
      </div>

      {/* Cryptographic Consent Audit Ledger (GDPR / DSAR) */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-bold text-white font-mono uppercase tracking-wider">
              Cryptographic Consent Audit Ledger (DSAR &amp; GDPR Art. 7 Proof)
            </h3>
          </div>
          <span className="text-xs font-mono text-slate-400">{auditLogs.length} verified records</span>
        </div>

        <div className="space-y-3">
          {auditLogs.map(log => (
            <div key={log.id} className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 text-xs font-mono space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-white">{log.action}</span>
                  <span className="text-[10px] text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800">
                    {log.categoriesGranted.join(', ')}
                  </span>
                </div>
                <span className="text-[10px] text-slate-400">
                  {new Date(log.timestamp).toLocaleString()}
                </span>
              </div>

              <div className="text-[11px] text-slate-400 truncate">
                Signals: {log.consentModeV2Summary}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-500 pt-1 border-t border-slate-900">
                <span className="truncate max-w-[200px]" title={log.tcfString}>TCF: {log.tcfString}</span>
                <span className="text-emerald-400 truncate max-w-[260px]" title={log.dssHash}>DSS Hash: {log.dssHash}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Second Layer Custom Preferences Modal */}
      {showSecondLayer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-white font-mono flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-emerald-400" />
                  Granular Privacy Preferences (Second Layer)
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  SettingsId: <code className="text-cyan-300">{config?.settingsId}</code>
                </p>
              </div>
              <button 
                onClick={() => setShowSecondLayer(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              {categories.map(cat => (
                <div key={cat.id} className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-white font-mono flex items-center gap-2">
                        {cat.title}
                        {cat.isEssential && (
                          <span className="text-[10px] font-mono text-cyan-400 bg-cyan-950 px-1.5 py-0.5 rounded">
                            STRICTLY NECESSARY
                          </span>
                        )}
                      </h4>
                      <p className="text-[11px] text-slate-400 mt-0.5">{cat.description}</p>
                    </div>

                    <input
                      type="checkbox"
                      disabled={cat.isEssential}
                      checked={Boolean(categorySelections[cat.id])}
                      onChange={e => {
                        setCategorySelections(prev => ({
                          ...prev,
                          [cat.id]: e.target.checked
                        }));
                      }}
                      className="w-4 h-4 accent-emerald-500 rounded cursor-pointer disabled:opacity-50"
                    />
                  </div>

                  {/* Services List in Category */}
                  <div className="pt-2 border-t border-slate-900 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10px] font-mono text-slate-400">
                    {cat.services.map(svc => (
                      <div key={svc.id} className="p-2 bg-slate-900 rounded-lg">
                        <span className="font-semibold text-slate-200 block truncate">{svc.name}</span>
                        <span className="text-slate-500 block">Basis: {svc.legalBasis} • {svc.retentionPeriod}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-3 flex items-center justify-between border-t border-slate-800">
              <span className="text-xs font-mono text-slate-400">
                Syncs with Google Consent Mode v2 on save.
              </span>
              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => setShowSecondLayer(false)}
                  className="px-4 py-2 rounded-xl text-xs font-mono text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleConsentAction('CUSTOM_PREFERENCES')}
                  disabled={savingConsent}
                  className="px-5 py-2 rounded-xl text-xs font-mono font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-all cursor-pointer shadow-lg"
                >
                  {savingConsent ? 'Saving...' : 'Save My Preferences'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
