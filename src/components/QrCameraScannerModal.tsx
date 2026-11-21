import React, { useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  FlipHorizontal2,
  ImageUp,
  QrCode,
  RefreshCw,
  X,
} from 'lucide-react';

export type QrScanTargetMode = 'auto' | 'payment_uri' | 'wallet_address';

export interface ParsedQrScanResult {
  rawValue: string;
  detectedType: 'payment_uri' | 'wallet_address';
  normalizedUri?: string;
  extractedAddress?: string;
  caip10ChainPrefix?: string;
}

export function parseScannedQrPayload(
  raw: string,
  targetMode: QrScanTargetMode = 'auto'
): ParsedQrScanResult {
  const trimmed = raw.trim();

  // Check explicit CAIP-10 format e.g. eip155:137:0x...
  const caip10Match = trimmed.match(/^([a-z0-9-]+:[a-zA-Z0-9-]+):((0x[a-fA-F0-9]{40})|[1-9A-HJ-NP-Za-km-z]{32,44})$/);
  // Check EIP-681 / ethereum: URI e.g. ethereum:0x...@137/transfer... or pay-0x...
  const eip681Match = trimmed.match(/^ethereum:(?:pay-)?(0x[a-fA-F0-9]{40})(?:@(\d+))?/i);
  // Check raw EVM address
  const rawEvmMatch = trimmed.match(/^(0x[a-fA-F0-9]{40})$/);
  // Check Solana raw address (base58, 32-44 chars, no URL delimiters)
  const rawSolMatch = trimmed.match(/^solana:([1-9A-HJ-NP-Za-km-z]{32,44})/i);

  const isPaymentUrl =
    /^https?:\/\//i.test(trimmed) ||
    /^wc:/i.test(trimmed) ||
    /^walletconnect:/i.test(trimmed);

  if (targetMode === 'payment_uri' || (targetMode === 'auto' && isPaymentUrl)) {
    return {
      rawValue: trimmed,
      detectedType: 'payment_uri',
      normalizedUri: trimmed,
    };
  }

  if (caip10Match) {
    return {
      rawValue: trimmed,
      detectedType: 'wallet_address',
      caip10ChainPrefix: caip10Match[1],
      extractedAddress: caip10Match[2],
    };
  }

  if (eip681Match) {
    const chainId = eip681Match[2] || '1';
    return {
      rawValue: trimmed,
      detectedType: 'wallet_address',
      caip10ChainPrefix: `eip155:${chainId}`,
      extractedAddress: eip681Match[1],
    };
  }

  if (rawEvmMatch) {
    return {
      rawValue: trimmed,
      detectedType: 'wallet_address',
      caip10ChainPrefix: 'eip155:1',
      extractedAddress: rawEvmMatch[1],
    };
  }

  if (rawSolMatch) {
    return {
      rawValue: trimmed,
      detectedType: 'wallet_address',
      caip10ChainPrefix: 'solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp',
      extractedAddress: rawSolMatch[1],
    };
  }

  if (targetMode === 'wallet_address') {
    return {
      rawValue: trimmed,
      detectedType: 'wallet_address',
      extractedAddress: trimmed,
    };
  }

  return {
    rawValue: trimmed,
    detectedType: 'payment_uri',
    normalizedUri: trimmed,
  };
}

interface QrCameraScannerModalProps {
  isOpen: boolean;
  initialTargetMode?: QrScanTargetMode;
  onClose: () => void;
  onDecoded: (result: ParsedQrScanResult) => void;
}

export const QrCameraScannerModal: React.FC<QrCameraScannerModalProps> = ({
  isOpen,
  initialTargetMode = 'auto',
  onClose,
  onDecoded,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [targetMode, setTargetMode] = useState<QrScanTargetMode>(initialTargetMode);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [cameraStatus, setCameraStatus] = useState<
    'starting' | 'active' | 'error' | 'decoded'
  >('starting');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [lastScanned, setLastScanned] = useState<ParsedQrScanResult | null>(null);

  useEffect(() => {
    setTargetMode(initialTargetMode);
  }, [initialTargetMode, isOpen]);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const handleSuccessfulDecode = useCallback(
    (rawValue: string) => {
      const parsed = parseScannedQrPayload(rawValue, targetMode);
      setLastScanned(parsed);
      setCameraStatus('decoded');
      stopCamera();
      onDecoded(parsed);
    },
    [onDecoded, stopCamera, targetMode]
  );

  const startCamera = useCallback(async () => {
    stopCamera();
    setCameraStatus('starting');
    setCameraError(null);
    setLastScanned(null);

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      setCameraStatus('error');
      setCameraError(
        'Camera API (navigator.mediaDevices.getUserMedia) is unavailable in this browser context. Upload a QR image below instead.'
      );
      return;
    }

    try {
      const videoConstraints: MediaTrackConstraints = selectedDeviceId
        ? {
            deviceId: { exact: selectedDeviceId },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          }
        : {
            facingMode: { ideal: facingMode },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          };

      const stream = await navigator.mediaDevices.getUserMedia({
        video: videoConstraints,
        audio: false,
      });

      streamRef.current = stream;

      try {
        const allDevices = await navigator.mediaDevices.enumerateDevices();
        setDevices(allDevices.filter((d) => d.kind === 'videoinput'));
      } catch {
        // Device enumeration is optional
      }

      const video = videoRef.current;
      if (!video) {
        stopCamera();
        return;
      }
      video.srcObject = stream;
      await video.play();
      setCameraStatus('active');

      const barcodeDetectorCtor = (
        window as unknown as {
          BarcodeDetector?: new (opts: { formats: string[] }) => {
            detect: (
              source: HTMLVideoElement | HTMLCanvasElement
            ) => Promise<{ rawValue?: string }[]>;
          };
        }
      ).BarcodeDetector;
      const detector = barcodeDetectorCtor
        ? new barcodeDetectorCtor({ formats: ['qr_code'] })
        : null;

      let lastFrameTime = 0;
      let detectBusy = false;

      const scanFrame = async (timestamp: number) => {
        if (!streamRef.current || !videoRef.current) return;

        if (
          timestamp - lastFrameTime >= 90 &&
          !detectBusy &&
          videoRef.current.readyState >= HTMLMediaElement.HAVE_ENOUGH_DATA
        ) {
          lastFrameTime = timestamp;
          const v = videoRef.current;
          const w = v.videoWidth;
          const h = v.videoHeight;

          if (w > 0 && h > 0) {
            if (detector) {
              detectBusy = true;
              try {
                const results = await detector.detect(v);
                const firstVal = results.find((r) => r.rawValue)?.rawValue;
                if (firstVal) {
                  handleSuccessfulDecode(firstVal);
                  return;
                }
              } catch {
                // Fall back seamlessly to jsQR canvas frame scan
              } finally {
                detectBusy = false;
              }
            }

            const canvas = canvasRef.current;
            if (canvas) {
              if (canvas.width !== w) canvas.width = w;
              if (canvas.height !== h) canvas.height = h;
              const ctx = canvas.getContext('2d', { willReadFrequently: true });
              if (ctx) {
                ctx.drawImage(v, 0, 0, w, h);
                const imageData = ctx.getImageData(0, 0, w, h);
                const qr = jsQR(imageData.data, w, h, {
                  inversionAttempts: 'attemptBoth',
                });
                if (qr?.data) {
                  handleSuccessfulDecode(qr.data);
                  return;
                }
              }
            }
          }
        }

        rafRef.current = requestAnimationFrame(scanFrame);
      };

      rafRef.current = requestAnimationFrame(scanFrame);
    } catch (err: unknown) {
      stopCamera();
      setCameraStatus('error');
      const errName = err instanceof DOMException ? err.name : '';
      if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
        setCameraError(
          'Camera permission was denied. Allow camera access in browser site settings or upload a QR code image below.'
        );
      } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
        setCameraError(
          'No camera device was detected on this machine. Upload a QR code image below to decode.'
        );
      } else if (errName === 'NotReadableError' || errName === 'TrackStartError') {
        setCameraError(
          'Camera hardware is currently in use by another application. Close other camera apps and retry, or upload a QR image.'
        );
      } else {
        setCameraError(
          err instanceof Error
            ? err.message
            : 'Unable to initialize device camera stream.'
        );
      }
    }
  }, [facingMode, handleSuccessfulDecode, selectedDeviceId, stopCamera]);

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      return;
    }
    startCamera();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopCamera();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      stopCamera();
    };
  }, [isOpen, onClose, startCamera, stopCamera]);

  const handleImageFileUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const bitmap = await createImageBitmap(file);
      const canvas = canvasRef.current || document.createElement('canvas');
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) throw new Error('Canvas 2D context unavailable.');
      ctx.drawImage(bitmap, 0, 0);
      const imageData = ctx.getImageData(0, 0, bitmap.width, bitmap.height);
      bitmap.close();

      const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: 'attemptBoth',
      });
      if (!decoded?.data) {
        setCameraError(
          'No valid QR code was detected in the uploaded image. Try a clearer crop or higher-contrast QR image.'
        );
        return;
      }
      handleSuccessfulDecode(decoded.data);
    } catch (err) {
      setCameraError(
        err instanceof Error ? err.message : 'Failed to decode uploaded QR image.'
      );
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-scanner-modal-title"
    >
      <div className="w-full max-w-xl bg-slate-900 border border-slate-700 rounded-xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <QrCode className="w-5 h-5 text-emerald-400 shrink-0" />
            <div>
              <h3
                id="qr-scanner-modal-title"
                className="text-sm font-semibold text-white"
              >
                QR Code Camera Scanner
              </h3>
              <p className="text-xs text-slate-400">
                Routes via <span className="font-mono">onQrCodeScanned(scannedUri)</span> or populates CAIP-10 wallet address
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            aria-label="Close QR scanner"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Scan Destination Selector */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-slate-400">Scan Target</span>
            <div className="inline-flex rounded-lg border border-slate-800 bg-slate-950 p-1">
              {(
                [
                  { id: 'auto', label: 'Auto-Detect' },
                  { id: 'wallet_address', label: 'Wallet Address' },
                  { id: 'payment_uri', label: 'Payment Link' },
                ] as { id: QrScanTargetMode; label: string }[]
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setTargetMode(mode.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    targetMode === mode.id
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>

          {/* Camera Viewport */}
          <div className="relative aspect-video w-full bg-slate-950 border border-slate-800 rounded-xl overflow-hidden flex items-center justify-center">
            <video
              ref={videoRef}
              playsInline
              muted
              className={`w-full h-full object-cover ${
                cameraStatus === 'active' ? 'opacity-100' : 'opacity-20'
              }`}
            />
            <canvas ref={canvasRef} className="hidden" />

            {/* Viewfinder Corner Reticle */}
            {cameraStatus === 'active' && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="relative w-48 h-48 sm:w-56 sm:h-56">
                  <span className="absolute top-0 left-0 w-7 h-7 border-t-2 border-l-2 border-emerald-400 rounded-tl-md" />
                  <span className="absolute top-0 right-0 w-7 h-7 border-t-2 border-r-2 border-emerald-400 rounded-tr-md" />
                  <span className="absolute bottom-0 left-0 w-7 h-7 border-b-2 border-l-2 border-emerald-400 rounded-bl-md" />
                  <span className="absolute bottom-0 right-0 w-7 h-7 border-b-2 border-r-2 border-emerald-400 rounded-br-md" />
                </div>
              </div>
            )}

            {cameraStatus === 'starting' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-xs text-slate-300">
                <Camera className="w-6 h-6 text-emerald-400" />
                <span>Initializing device camera...</span>
              </div>
            )}

            {cameraStatus === 'error' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
                <AlertTriangle className="w-7 h-7 text-amber-400" />
                <p className="text-xs text-slate-200 max-w-sm leading-relaxed">
                  {cameraError}
                </p>
                <button
                  type="button"
                  onClick={startCamera}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-white transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Retry Camera</span>
                </button>
              </div>
            )}

            {cameraStatus === 'decoded' && lastScanned && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 bg-slate-950/90 text-center">
                <CheckCircle2 className="w-8 h-8 text-emerald-400" />
                <p className="text-sm font-medium text-white">QR Payload Captured</p>
                <p className="text-xs font-mono text-emerald-300 break-all max-w-md">
                  {lastScanned.extractedAddress || lastScanned.normalizedUri || lastScanned.rawValue}
                </p>
              </div>
            )}
          </div>

          {/* Camera Controls & Upload Fallback */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {devices.length > 1 ? (
                <select
                  value={selectedDeviceId}
                  onChange={(e) => setSelectedDeviceId(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-200 focus:outline-none"
                >
                  <option value="">Default Camera</option>
                  {devices.map((dev, i) => (
                    <option key={dev.deviceId} value={dev.deviceId}>
                      {dev.label || `Camera ${i + 1}`}
                    </option>
                  ))}
                </select>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDeviceId('');
                    setFacingMode((prev) =>
                      prev === 'environment' ? 'user' : 'environment'
                    );
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-800 bg-slate-950 hover:bg-slate-800 text-xs text-slate-200 transition-colors"
                >
                  <FlipHorizontal2 className="w-3.5 h-3.5" />
                  <span>
                    {facingMode === 'environment' ? 'Rear Camera' : 'Front Camera'}
                  </span>
                </button>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageFileUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-800 bg-slate-950 hover:bg-slate-800 text-xs text-slate-200 transition-colors"
              >
                <ImageUp className="w-3.5 h-3.5 text-sky-400" />
                <span>Upload QR Image</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                stopCamera();
                onClose();
              }}
              className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QrCameraScannerModal;
