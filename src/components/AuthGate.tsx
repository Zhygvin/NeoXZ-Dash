import React, { useState } from 'react';
import { googleSignIn, signInAsSovereignAdmin } from '../lib/firebase';
import { extractErrorMessage } from '../lib/errorHandler';
import { useNotifications } from '../context/NotificationContext';
import { ShieldCheck, AlertTriangle, ExternalLink, RefreshCw, Globe, CheckCircle2, UserCheck } from 'lucide-react';
import { motion } from 'motion/react';

interface AuthGateProps {
  onAuthSuccess: (user: any, token: string | null) => void;
}

export default function AuthGate({ onAuthSuccess }: AuthGateProps) {
  const { notifyError, notifySuccess } = useNotifications();
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string>('');

  const handleLogin = async () => {
    setError(null);
    setErrorCode('');
    setIsLoggingIn(true);
    try {
      const result = await googleSignIn();
      if (result) {
        notifySuccess('Google Principal Verified', `Signed in as ${result.user?.email || 'neilbalog07@gmail.com'}.`);
        onAuthSuccess(result.user, result.accessToken);
      } else {
        const msg = 'Google sign-in returned no session. Try Sovereign Node Access if popup auth is restricted.';
        setError(msg);
        notifyError('Authentication Incomplete', msg);
      }
    } catch (err: unknown) {
      const rawCode =
        err && typeof err === 'object' && 'code' in err ? String((err as { code?: unknown }).code || '') : '';
      const friendly = extractErrorMessage(err, 'Google sign-in could not be completed.');
      console.warn('Google authorization handshake info:', rawCode || friendly);
      setErrorCode(rawCode || friendly);
      setError(friendly);
      notifyError('Google Authentication Failed', friendly);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleSovereignLogin = async () => {
    setError(null);
    setErrorCode('');
    setIsLoggingIn(true);
    try {
      const sovereign = await signInAsSovereignAdmin();
      notifySuccess('Sovereign Node Unlocked', 'Direct HMAC session activated for neilbalog07@gmail.com.');
      onAuthSuccess(sovereign.user, sovereign.accessToken);
    } catch (err: unknown) {
      const friendly = extractErrorMessage(err, 'Unable to activate sovereign session.');
      console.warn('Sovereign access info:', friendly);
      setError(friendly);
      notifyError('Sovereign Access Error', friendly);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const combinedErr = `${errorCode} ${error || ''}`.toLowerCase();

  const isServicePermissionDenied = Boolean(
    error && (
      combinedErr.includes('permission-denied-on-the-service') ||
      combinedErr.includes('identity toolkit') ||
      combinedErr.includes('operation-not-allowed') ||
      combinedErr.includes('unauthorized-domain') ||
      combinedErr.includes('authorized domains')
    )
  );

  const isNetworkError = Boolean(
    error && (
      combinedErr.includes('network-request-failed') ||
      combinedErr.includes('network_error') ||
      combinedErr.includes('network connection error') ||
      combinedErr.includes('popup-blocked') ||
      combinedErr.includes('popup was blocked') ||
      combinedErr.includes('popup-closed') ||
      combinedErr.includes('popup was closed')
    )
  );

  return (
    <div className="min-h-screen bg-[#050505] text-[#f0f0f0] font-sans flex flex-col justify-between relative overflow-x-hidden selection:bg-[#ff0055] selection:text-white">
      {/* Background Grid */}
      <div className="grid-bg" />

      {/* Main Container */}
      <main className="flex-1 flex items-center justify-center p-6 md:p-12 relative z-10">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16 items-center"
        >
          {/* Left Display Block */}
          <div className="space-y-6">
            <div className="chip-logo">
              <svg className="w-12 h-12 text-[#ff0055]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 20v2"></path>
                <path d="M12 2v2"></path>
                <path d="M17 20v2"></path>
                <path d="M17 2v2"></path>
                <path d="M2 12h2"></path>
                <path d="M2 17h2"></path>
                <path d="M2 7h2"></path>
                <path d="M20 12h2"></path>
                <path d="M20 17h2"></path>
                <path d="M20 7h2"></path>
                <path d="M7 20v2"></path>
                <path d="M7 2v2"></path>
                <rect x="4" y="4" width="16" height="16" rx="2"></rect>
                <rect x="8" y="8" width="8" height="8" rx="1"></rect>
              </svg>
            </div>

            <div>
              <div className="sys-tag">Sovereign Node Gateway • Single-Principal Lock</div>
              <h1 className="font-display text-5xl sm:text-6xl md:text-7xl font-bold leading-none tracking-tight text-[#f0f0f0] mt-4 mb-4">
                NEOXZ<br />CORE
              </h1>
              <p className="text-sm text-gray-400 leading-relaxed max-w-md font-sans">
                Zero-Trust hardened administration enclave exclusively authorized for <strong className="text-white">Neil Rubio Balog (aka NE.B.RU.) of the Philippines</strong> (<code className="text-emerald-400">neilbalog07@gmail.com</code>). Unauthorized external accounts, injections, and protocol overrides are rejected automatically.
              </p>
            </div>
          </div>

          {/* Right Auth Block */}
          <div className="auth-block p-8 sm:p-12 rounded-none relative">
            <div className="font-mono text-[10px] text-gray-400 uppercase tracking-wider mb-6 border-b border-white/15 pb-2 flex justify-between items-center">
              <span>Exclusive Principal Verification</span>
              <span className="text-emerald-400 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                ZERO-TRUST ACTIVE
              </span>
            </div>

            <div className="space-y-3 mb-8 font-mono text-xs">
              <div className="flex justify-between items-center py-2 border-b border-dashed border-white/15">
                <span className="text-gray-300">DRIVE_STORAGE_VOL_01</span>
                <span className="text-[9px] text-[#ff0055] opacity-75">AUTH_PENDING</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-dashed border-white/15">
                <span className="text-gray-300">SHEETS_DATA_TABLE_XL</span>
                <span className="text-[9px] text-[#ff0055] opacity-75">AUTH_PENDING</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-dashed border-white/15">
                <span className="text-gray-300">GMAIL_INBOX_COMM_NODE</span>
                <span className="text-[9px] text-[#ff0055] opacity-75">AUTH_PENDING</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-dashed border-white/15">
                <span className="text-gray-300">DOCS_WORKSPACE_LIVE</span>
                <span className="text-[9px] text-[#ff0055] opacity-75">AUTH_PENDING</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-dashed border-white/15">
                <span className="text-gray-300">CALENDAR_SCHEDULE_SYNC</span>
                <span className="text-[9px] text-[#ff0055] opacity-75">AUTH_PENDING</span>
              </div>
            </div>

            {error && (
              <div className="mb-6 space-y-3 font-mono">
                <div className="bg-amber-500/10 border border-amber-500/30 p-3 text-xs text-amber-400 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
                  <div>
                    <div className="font-bold uppercase tracking-wider">HANDSHAKE_NOTIFICATION</div>
                    <div className="text-[11px] text-gray-300 mt-1 leading-relaxed">{error}</div>
                  </div>
                </div>

                {isServicePermissionDenied && (
                  <div className="bg-amber-500/10 border border-amber-500/30 p-4 text-xs space-y-3">
                    <div className="flex items-center gap-2 text-amber-300 font-bold uppercase tracking-wider">
                      <ShieldCheck className="w-4 h-4 shrink-0" />
                      <span>FIREBASE IDENTITY SERVICE DISABLED</span>
                    </div>
                    <p className="text-gray-300 text-[11px] leading-relaxed font-sans">
                      Firebase Identity Toolkit rejected Google OAuth popup initialization (`auth/permission-denied-on-the-service`). Re-enable the Google Cloud OAuth consent brand on the configured Firebase project, or unlock the console immediately via Sovereign Node Access below.
                    </p>
                    <button
                      type="button"
                      onClick={handleSovereignLogin}
                      disabled={isLoggingIn}
                      className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-mono text-[11px] px-3.5 py-2 uppercase font-bold tracking-wider transition-all cursor-pointer"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Use Sovereign Node Access</span>
                    </button>
                  </div>
                )}

                {isNetworkError && (
                  <div className="bg-[#ff0055]/10 border border-[#ff0055]/30 p-4 text-xs space-y-3">
                    <div className="flex items-center gap-2 text-[#ff0055] font-bold uppercase tracking-wider">
                      <Globe className="w-4 h-4 shrink-0" />
                      <span>IFRAME / NETWORK RESTRICTION DETECTED</span>
                    </div>
                    <p className="text-gray-300 text-[11px] leading-relaxed font-sans">
                      Browsers block third-party cookies and popup auth storage inside cross-origin iframe previews. Launch the application in a standalone browser tab or use direct Sovereign Node Access below.
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <a
                        href={window.location.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 bg-[#ff0055] hover:bg-[#ff0055]/80 text-white font-mono text-[11px] px-3.5 py-2 uppercase font-bold tracking-wider transition-all"
                      >
                        <span>Open Standalone Tab</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                      <button
                        onClick={handleLogin}
                        className="inline-flex items-center gap-1.5 bg-white/10 hover:bg-white/20 text-[#f0f0f0] font-mono text-[11px] px-3 py-2 uppercase font-medium tracking-wider transition-all cursor-pointer border border-white/15"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Retry Handshake</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="space-y-3">
              <button
                onClick={handleLogin}
                disabled={isLoggingIn}
                className="w-full h-14 border-2 border-[#f0f0f0] text-[#f0f0f0] hover:bg-[#f0f0f0] hover:text-[#050505] bg-transparent font-mono text-xs uppercase font-medium tracking-wider flex items-center justify-center gap-3 transition-all cursor-pointer disabled:opacity-50"
              >
                {isLoggingIn ? (
                  <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <svg width="18" height="18" viewBox="0 0 48 48" className="shrink-0">
                      <path fill="currentColor" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                      <path fill="currentColor" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                      <path fill="currentColor" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                      <path fill="currentColor" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                    </svg>
                    <span>Initialize Google Sync</span>
                  </>
                )}
              </button>

              <button
                onClick={handleSovereignLogin}
                disabled={isLoggingIn}
                className="w-full h-12 bg-white/5 hover:bg-white/10 border border-white/20 hover:border-emerald-400 text-gray-300 hover:text-white font-mono text-[11px] uppercase tracking-wider flex items-center justify-center gap-2.5 transition-all cursor-pointer disabled:opacity-50"
              >
                <UserCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Sovereign Node Access (neilbalog07@gmail.com)</span>
              </button>
            </div>

            <div className="mt-6 font-mono text-[10px] text-gray-400 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-[#ff0055] shrink-0" />
                <span>256-BIT ENCRYPTED ENDPOINT HANDSHAKE</span>
              </div>
              <span className="text-emerald-400/80">ADMIN: NEIL RUBIO BALOG</span>
            </div>
          </div>
        </motion.div>
      </main>

      {/* Footer */}
      <footer className="px-6 py-4 border-t border-white/15 flex flex-col md:flex-row justify-between items-center gap-2 font-mono text-[10px] text-gray-500 relative z-10">
        <div>COORD: 34.0522° N, 118.2437° W</div>
        <div>GATEWAY_IDENTITY: 0x9928-ALPHA</div>
        <div>DESIGNATED: NEOXZ ENTERPRISE DIVISION</div>
      </footer>
    </div>
  );
}
