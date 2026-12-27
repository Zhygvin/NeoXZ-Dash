import React, { useState } from 'react';
import { googleSignIn } from '../lib/firebase';
import { ExternalLink, ShieldAlert, Lock } from 'lucide-react';

interface WorkspaceAuthBannerProps {
  serviceName: string;
  description?: string;
  variant?: 'card' | 'compact';
  onConnected?: (token: string) => void;
}

export default function WorkspaceAuthBanner({
  serviceName,
  description,
  variant = 'card',
  onConnected,
}: WorkspaceAuthBannerProps) {
  const [isConnecting, setIsConnecting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const handleConnect = async () => {
    setIsConnecting(true);
    setAuthError(null);
    try {
      const result = await googleSignIn();
      if (result?.accessToken && onConnected) {
        onConnected(result.accessToken);
      }
    } catch (err: any) {
      const msg = err?.code || err?.message || 'Unable to complete Google sign-in popup.';
      setAuthError(
        msg.includes('permission-denied-on-the-service')
          ? 'Firebase Identity Toolkit returned permission-denied-on-the-service (the Firebase project OAuth consent brand or Identity Toolkit service is currently disabled in Google Cloud).'
          : msg.includes('popup-blocked') || msg.includes('network-request-failed') || msg.includes('cancelled-popup-request')
            ? 'Browser popup or cross-origin iframe cookie restrictions blocked sign-in. Open in a standalone browser tab to connect Google Workspace.'
            : msg
      );
    } finally {
      setIsConnecting(false);
    }
  };

  const googleButton = (
    <button
      type="button"
      onClick={handleConnect}
      disabled={isConnecting}
      className="inline-flex items-center gap-3 bg-white hover:bg-gray-100 text-[#1f1f1f] font-medium text-xs px-4 py-2.5 rounded-md border border-[#747775]/40 shadow-sm transition-all cursor-pointer disabled:opacity-60"
    >
      <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" className="w-4 h-4 shrink-0">
        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
        <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
        <path fill="none" d="M0 0h48v48H0z" />
      </svg>
      <span>{isConnecting ? 'Authorizing...' : 'Sign in with Google'}</span>
    </button>
  );

  if (variant === 'compact') {
    return (
      <div className="bg-amber-500/10 border border-amber-500/25 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Lock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-medium text-amber-200">
              {serviceName}: Using Local Sovereign Buffer
            </p>
            <p className="text-[11px] text-gray-400 mt-0.5">
              {description || 'Sign in with Google to synchronize live Google Workspace records (tokens are kept strictly in memory).'}
            </p>
            {authError && (
              <p className="text-[11px] text-amber-300 mt-1.5 flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                <span>{authError}</span>
              </p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {googleButton}
          {authError && (
            <a
              href={window.location.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[11px] font-mono px-3 py-2 rounded-md bg-white/10 hover:bg-white/20 text-white border border-white/15"
            >
              <span>Open Tab</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="glass-panel border border-white/10 rounded-xl p-6 sm:p-8 flex flex-col items-start gap-4">
      <div className="flex items-center gap-2.5 text-amber-400">
        <Lock className="w-5 h-5" />
        <h3 className="text-base font-semibold text-white">
          Connect {serviceName}
        </h3>
      </div>

      <p className="text-xs text-gray-400 leading-relaxed max-w-2xl">
        {description ||
          `An active Google OAuth access token is required to read and update ${serviceName} data. Access tokens are held strictly in memory for security and expire automatically after your session ends.`}
      </p>

      {authError && (
        <div className="w-full bg-amber-500/10 border border-amber-500/30 rounded-lg p-3 text-xs text-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{authError}</span>
          </div>
          <a
            href={window.location.href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-[11px] font-mono px-3 py-1.5 rounded bg-white/10 hover:bg-white/20 text-white border border-white/15 shrink-0 self-start sm:self-center"
          >
            <span>Open Standalone Tab</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      )}

      <div className="pt-1">{googleButton}</div>
    </div>
  );
}
