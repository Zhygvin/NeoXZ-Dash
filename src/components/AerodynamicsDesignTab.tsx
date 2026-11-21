import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle,
  Copy,
  Database,
  DollarSign,
  Download,
  ExternalLink,
  Layers,
  RefreshCw,
  ShieldCheck,
  Sliders,
  Sparkles,
  TrendingUp,
  Wind,
} from 'lucide-react';
import { doc, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { LiftVelocityD3Chart, buildVelocityCurvePoints } from './LiftVelocityD3Chart';
import type {
  AeroCollaborationRecord,
  AeroDesignSnapshotDoc,
  AeroMonetizationQuote,
  AerodynamicsStateResponse,
  InternalLiftParams,
} from '../types/aerodynamics';

interface AerodynamicsDesignTabProps {
  onNavigateToWalletPay?: (uri: string) => void;
}

type AeroSubView = 'simulator' | 'monetize' | 'collaborate' | 'artifact';
type CollabFocusArea = 'full_stack' | 'aerodynamics' | 'commercialization' | 'pricing';

const CHAIN_OPTIONS = [
  { chainId: 'eip155:8453', label: 'Base Mainnet (eip155:8453)' },
  { chainId: 'eip155:42161', label: 'Arbitrum One (eip155:42161)' },
  { chainId: 'eip155:137', label: 'Polygon POS (eip155:137)' },
  { chainId: 'eip155:10', label: 'OP Mainnet (eip155:10)' },
];

const PHYSICS_PRESETS: { name: string; subtitle: string; params: InternalLiftParams }[] = [
  {
    name: 'Cruise Efficiency',
    subtitle: 'Optimal L/D balance · low boundary drag',
    params: {
      ductVelocityMs: 68,
      plenumPressureKpa: 9.4,
      statorPitchDeg: 13.5,
      diffuserExpansionRatio: 1.48,
      nozzleAreaCm2: 460,
      airDensityKgM3: 1.225,
    },
  },
  {
    name: 'Max VTOL Thrust',
    subtitle: 'High plenum blowing · peak net lift',
    params: {
      ductVelocityMs: 108,
      plenumPressureKpa: 21.5,
      statorPitchDeg: 18.0,
      diffuserExpansionRatio: 1.68,
      nozzleAreaCm2: 640,
      airDensityKgM3: 1.225,
    },
  },
  {
    name: 'Acoustic Quiet Hover',
    subtitle: 'Sub-sonic duct · wide diffuser recovery',
    params: {
      ductVelocityMs: 44,
      plenumPressureKpa: 6.2,
      statorPitchDeg: 10.5,
      diffuserExpansionRatio: 1.72,
      nozzleAreaCm2: 520,
      airDensityKgM3: 1.225,
    },
  },
];

interface StreamlineParticle {
  x: number;
  yNorm: number;
  speedMult: number;
}

export const AerodynamicsDesignTab: React.FC<AerodynamicsDesignTabProps> = ({
  onNavigateToWalletPay,
}) => {
  const [state, setState] = useState<AerodynamicsStateResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeView, setActiveView] = useState<AeroSubView>('simulator');

  // Simulator controls
  const [params, setParams] = useState<InternalLiftParams>({
    ductVelocityMs: 68,
    plenumPressureKpa: 9.4,
    statorPitchDeg: 13.5,
    diffuserExpansionRatio: 1.48,
    nozzleAreaCm2: 460,
    airDensityKgM3: 1.225,
  });
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [isIngesting, setIsIngesting] = useState<boolean>(false);
  const [isSavingSnapshot, setIsSavingSnapshot] = useState<boolean>(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // Canvas probe hover readout
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<StreamlineParticle[]>([]);
  const [probeReadout, setProbeReadout] = useState<{
    xPct: number;
    localVelocityMs: number;
    localDeltaKpa: number;
  } | null>(null);

  // Commercialization / Monetization builder
  const [selectedTierId, setSelectedTierId] = useState<string>('vtol-lift-cell');
  const [units, setUnits] = useState<number>(2);
  const [customerOrg, setCustomerOrg] = useState<string>('AeroMesh Pacific Logistics Corp.');
  const [chainId, setChainId] = useState<string>('eip155:8453');
  const [settlementRail, setSettlementRail] = useState<'WALLETKIT_PAY_USDC' | 'TOKENIZED_NXZF_COALLOC'>(
    'WALLETKIT_PAY_USDC'
  );
  const [neoxzSplitPct, setNeoxzSplitPct] = useState<number>(70);
  const [isCreatingQuote, setIsCreatingQuote] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Gemini 4 Hydrogen Collaboration
  const [collabFocus, setCollabFocus] = useState<CollabFocusArea>('full_stack');
  const [collabPrompt, setCollabPrompt] = useState<string>(
    'Calibrate the internal flow stator pitch and plenum pressure for maximum Lift-to-Drag above 1200 N lift, and recommend the best OEM monetization tier and WalletConnect settlement positioning.'
  );
  const [isCollaborating, setIsCollaborating] = useState<boolean>(false);
  const [collabError, setCollabError] = useState<string | null>(null);
  const [latestCollab, setLatestCollab] = useState<AeroCollaborationRecord | null>(null);

  const loadState = async () => {
    try {
      setErrorBanner(null);
      const res = await fetch('/api/aerodynamics/state');
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to load NEOXZ Aerodynamics state');
      }
      setState(data.state);
      setParams(data.state.latestSimulation.params);
      if (data.state.collaborations?.length > 0 && !latestCollab) {
        setLatestCollab(data.state.collaborations[0]);
      }
    } catch (err: any) {
      setErrorBanner(err?.message || 'Unable to load Aerodynamics state');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadState();
  }, []);

  const runSimulation = async (nextParams: InternalLiftParams) => {
    setIsSimulating(true);
    try {
      const res = await fetch('/api/aerodynamics/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nextParams),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Simulation failed');
      }
      setState(data.state);
    } catch (err: any) {
      setErrorBanner(err?.message || 'Aerodynamic simulation failed');
    } finally {
      setIsSimulating(false);
    }
  };

  const handleParamChange = <K extends keyof InternalLiftParams>(key: K, value: number) => {
    const next = { ...params, [key]: value };
    setParams(next);
    void runSimulation(next);
  };

  const handleReIngestMetaAi = async () => {
    setIsIngesting(true);
    setErrorBanner(null);
    setStatusNotice(null);
    try {
      const res = await fetch('/api/aerodynamics/ingest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shareUrl:
            state?.artifact.shareUrl ||
            'https://www.meta.ai/share/a/1fa44d63-9faa-459d-9249-46570aaf6027',
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Meta AI ingestion failed');
      }
      setState(data.state);
      setStatusNotice(
        `Meta AI artifact synchronized (${data.artifact.sourceMode} · v${data.artifact.servedVersion} · Build ${data.artifact.buildHash.slice(0, 10)})`
      );
    } catch (err: any) {
      setErrorBanner(err?.message || 'Meta AI ingestion error');
    } finally {
      setIsIngesting(false);
    }
  };

  const handleSaveFirestoreSnapshot = async () => {
    if (!state) return;
    setIsSavingSnapshot(true);
    setStatusNotice(null);
    setErrorBanner(null);
    try {
      const designId = `aero-${Date.now().toString(36)}`;
      const latestOrder = state.monetizationOrders[0];
      const payload: AeroDesignSnapshotDoc = {
        designId,
        artifactUuid: state.artifact.artifactUuid,
        displayTitle: state.artifact.displayTitle,
        ductVelocityMs: state.latestSimulation.params.ductVelocityMs,
        plenumPressureKpa: state.latestSimulation.params.plenumPressureKpa,
        statorPitchDeg: state.latestSimulation.params.statorPitchDeg,
        diffuserExpansionRatio: state.latestSimulation.params.diffuserExpansionRatio,
        netLiftForceN: state.latestSimulation.metrics.netLiftForceN,
        liftToDragRatio: state.latestSimulation.metrics.liftToDragRatio,
        activeTierId: selectedTierId,
        projectedArrUsd: state.revenueMetrics.projectedAnnualArrUsd,
        walletPayLink:
          latestOrder?.walletPayLink ||
          'https://pay.walletconnect.com/nxz-aero-vtol-02-seed',
        sovereignChecksum: state.latestSimulation.sovereignChecksum,
        enforcedBy: 'neilbalog07@gmail.com',
        capturedAt: new Date().toISOString(),
      };
      await setDoc(doc(db, 'aerodynamicsDesigns', designId), payload);
      setStatusNotice(`Snapshot ${designId} anchored cleanly to Firestore (aerodynamicsDesigns).`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'aerodynamicsDesigns');
      setErrorBanner('Firestore snapshot write was rejected by security rules or network.');
    } finally {
      setIsSavingSnapshot(false);
    }
  };

  const handleExportVelocityCurve = (format: 'json' | 'csv') => {
    const curvePoints = buildVelocityCurvePoints(params);
    const timestampTag = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const filename = `neoxz-aerodynamics-lift-velocity-${timestampTag}.${format}`;

    let content = '';
    let mimeType = 'application/json';

    if (format === 'json') {
      const payload = {
        project: 'NEOXZ AERODYNAMICS DESIGN',
        artifactUuid: state?.artifact.artifactUuid || '1fa44d63-9faa-459d-9249-46570aaf6027',
        displayTitle: state?.artifact.displayTitle || 'Neoxz Internal Flow Lifting',
        exportedAt: new Date().toISOString(),
        airfoilConfig: {
          ductVelocityMs: params.ductVelocityMs,
          plenumPressureKpa: params.plenumPressureKpa,
          statorPitchDeg: params.statorPitchDeg,
          diffuserExpansionRatio: params.diffuserExpansionRatio,
          nozzleAreaCm2: params.nozzleAreaCm2,
          airDensityKgM3: params.airDensityKgM3,
        },
        operatingMetrics: state?.latestSimulation.metrics
          ? {
              netLiftForceN: state.latestSimulation.metrics.netLiftForceN,
              axialDragN: state.latestSimulation.metrics.axialDragN,
              liftToDragRatio: state.latestSimulation.metrics.liftToDragRatio,
              boundaryAttachmentPct: state.latestSimulation.metrics.boundaryAttachmentPct,
              stallWarning: state.latestSimulation.metrics.stallWarning,
            }
          : null,
        pointsCount: curvePoints.length,
        liftVelocityCurve: curvePoints.map((pt) => ({
          ...pt,
          equivalentLiftKgf: +(pt.liftN / 9.80665).toFixed(2),
        })),
      };
      content = JSON.stringify(payload, null, 2);
      mimeType = 'application/json;charset=utf-8';
    } else {
      const headers = [
        'velocity_ms',
        'lift_force_n',
        'equivalent_lift_kgf',
        'axial_drag_n',
        'lift_to_drag_ratio',
        'dynamic_pressure_pa',
        'stator_pitch_deg',
        'plenum_pressure_kpa',
        'diffuser_expansion_ratio',
        'nozzle_area_cm2',
        'air_density_kg_m3',
      ];
      const rows = curvePoints.map((pt) =>
        [
          pt.velocityMs.toFixed(1),
          pt.liftN.toFixed(1),
          (pt.liftN / 9.80665).toFixed(2),
          pt.dragN.toFixed(1),
          pt.ldRatio.toFixed(2),
          pt.dynamicPressurePa,
          params.statorPitchDeg,
          params.plenumPressureKpa,
          params.diffuserExpansionRatio,
          params.nozzleAreaCm2,
          params.airDensityKgM3,
        ].join(',')
      );
      content = [headers.join(','), ...rows].join('\n');
      mimeType = 'text/csv;charset=utf-8';
    }

    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);

    setStatusNotice(
      `Exported ${curvePoints.length} lift-vs-velocity curve points (${format.toUpperCase()}) -> ${filename}`
    );
  };

  const handleGenerateMonetizationQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreatingQuote(true);
    setErrorBanner(null);
    setStatusNotice(null);
    try {
      const res = await fetch('/api/aerodynamics/monetize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tierId: selectedTierId,
          units,
          customerOrg,
          chainId,
          settlementRail,
          neoxzSplitPct,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to generate monetization checkout link');
      }
      setState(data.state);
      setStatusNotice(
        `Generated ${data.order.quoteId} ($${data.order.grossTotalUsd.toLocaleString()} USDC) ready for WalletKit.Pay settlement.`
      );
    } catch (err: any) {
      setErrorBanner(err?.message || 'Failed to generate quote');
    } finally {
      setIsCreatingQuote(false);
    }
  };

  const handleCollaborateGemini = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!collabPrompt.trim()) return;
    setIsCollaborating(true);
    setCollabError(null);
    try {
      const res = await fetch('/api/aerodynamics/collaborate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          focusArea: collabFocus,
          prompt: collabPrompt,
          params,
          selectedTierId,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || `Collaboration request failed (${res.status})`);
      }
      setState(data.state);
      setLatestCollab(data.collaboration);
    } catch (err: any) {
      setCollabError(err?.message || 'Gemini 4 Hydrogen collaboration failed');
    } finally {
      setIsCollaborating(false);
    }
  };

  const handleCopyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  // Interactive HTML5 Canvas Internal Flow Lift Visualizer
  useEffect(() => {
    if (activeView !== 'simulator') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (particlesRef.current.length === 0) {
      const seed: StreamlineParticle[] = [];
      for (let i = 0; i < 64; i++) {
        seed.push({
          x: (i / 64) * 760,
          yNorm: ((i % 8) + 0.5) / 8,
          speedMult: 0.85 + ((i * 13) % 30) / 100,
        });
      }
      particlesRef.current = seed;
    }

    let rafId = 0;
    const renderFrame = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Background subtle engineering grid
      ctx.fillStyle = '#070c17';
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.lineWidth = 1;
      for (let gx = 40; gx < w; gx += 40) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = 30; gy < h; gy += 30) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }

      const exp = params.diffuserExpansionRatio;
      const throatHalfH = 56;
      const exitHalfH = Math.min(115, 56 * Math.sqrt(exp));
      const inletHalfH = 74;
      const cy = h * 0.5;

      const wallY = (x: number, side: -1 | 1): number => {
        const t = x / w;
        let half = inletHalfH;
        if (t < 0.35) {
          const k = t / 0.35;
          half = inletHalfH + (throatHalfH - inletHalfH) * (0.5 - 0.5 * Math.cos(Math.PI * k));
        } else {
          const k = (t - 0.35) / 0.65;
          half = throatHalfH + (exitHalfH - throatHalfH) * (0.5 - 0.5 * Math.cos(Math.PI * k));
        }
        return cy + side * half;
      };

      // Plenum pressure glow fill along upper Coanda slot (throat region 0.25..0.55)
      const plenumIntensity = Math.min(0.42, 0.08 + (params.plenumPressureKpa / 28) * 0.34);
      const grad = ctx.createLinearGradient(w * 0.22, cy - throatHalfH, w * 0.22, cy);
      grad.addColorStop(0, `rgba(56, 189, 248, ${plenumIntensity})`);
      grad.addColorStop(1, 'rgba(56, 189, 248, 0.02)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(w * 0.22, wallY(w * 0.22, -1));
      for (let x = w * 0.22; x <= w * 0.62; x += 12) {
        ctx.lineTo(x, wallY(x, -1));
      }
      ctx.lineTo(w * 0.62, cy);
      ctx.lineTo(w * 0.22, cy);
      ctx.closePath();
      ctx.fill();

      // Duct shroud walls (upper & lower)
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2.5;
      for (const side of [-1, 1] as const) {
        ctx.beginPath();
        for (let x = 0; x <= w; x += 10) {
          const y = wallY(x, side);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // Draw Coanda plenum injection manifolds at upper wall throat
      ctx.fillStyle = '#0ea5e9';
      ctx.fillRect(w * 0.26, wallY(w * 0.26, -1) - 10, 88, 7);

      // Advance & draw streamline particles
      const baseSpeed = 1.6 + (params.ductVelocityMs / 140) * 6.8;
      const pitchRad = (params.statorPitchDeg * Math.PI) / 180;
      const stallFactor = state?.latestSimulation.metrics.stallWarning ? 1 : 0;

      for (const p of particlesRef.current) {
        const t = p.x / w;
        const speedBoost = t > 0.22 && t < 0.45 ? 1.38 : 1.0;
        p.x += baseSpeed * p.speedMult * speedBoost;
        if (p.x > w + 10) p.x = -10;

        const topY = wallY(Math.max(0, Math.min(w, p.x)), -1) + 8;
        const botY = wallY(Math.max(0, Math.min(w, p.x)), 1) - 8;
        const span = Math.max(20, botY - topY);

        // Deflection past internal stator at x = 0.44w
        let deflect = 0;
        if (t > 0.42) {
          const k = Math.min(1, (t - 0.42) / 0.4);
          deflect = Math.sin(pitchRad) * k * 24 * (1 - stallFactor * 0.35);
          if (stallFactor && p.yNorm < 0.35) {
            deflect += Math.sin(p.x * 0.08) * 7;
          }
        }
        const py = Math.max(topY, Math.min(botY, topY + p.yNorm * span + deflect));

        const tailLen = Math.min(28, 8 + (params.ductVelocityMs / 140) * 20);
        ctx.strokeStyle =
          p.yNorm < 0.35
            ? 'rgba(56, 189, 248, 0.85)'
            : stallFactor
            ? 'rgba(251, 191, 36, 0.72)'
            : 'rgba(16, 185, 129, 0.72)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(p.x - tailLen, py - (t > 0.42 ? deflect * 0.14 : 0));
        ctx.lineTo(p.x, py);
        ctx.stroke();
      }

      // Draw pivoted internal lift stator airfoil at x = 0.42w
      ctx.save();
      ctx.translate(w * 0.42, cy);
      ctx.rotate(pitchRad * 0.72);
      ctx.fillStyle = stallFactor ? '#f59e0b' : '#e2e8f0';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-48, 0);
      ctx.quadraticCurveTo(-8, -17, 54, 0);
      ctx.quadraticCurveTo(0, 7, -48, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Net vertical lift vector arrow
      const liftNorm = Math.min(1, (state?.latestSimulation.metrics.netLiftForceN || 900) / 3500);
      const vecLen = 28 + liftNorm * 44;
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(w * 0.42, cy);
      ctx.lineTo(w * 0.42, cy - vecLen);
      ctx.stroke();
      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.moveTo(w * 0.42, cy - vecLen - 7);
      ctx.lineTo(w * 0.42 - 5, cy - vecLen + 3);
      ctx.lineTo(w * 0.42 + 5, cy - vecLen + 3);
      ctx.closePath();
      ctx.fill();

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [activeView, params, state?.latestSimulation.metrics.stallWarning, state?.latestSimulation.metrics.netLiftForceN]);

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    // Throat venturi acceleration around x = 0.35
    const venturiBoost = 1 + 0.42 * Math.exp(-Math.pow((xPct - 0.35) / 0.16, 2));
    const localVelocityMs = +(params.ductVelocityMs * venturiBoost).toFixed(1);
    const localDeltaKpa = +(
      params.plenumPressureKpa * Math.exp(-Math.pow((xPct - 0.42) / 0.28, 2))
    ).toFixed(2);
    setProbeReadout({
      xPct: Math.round(xPct * 100),
      localVelocityMs,
      localDeltaKpa,
    });
  };

  // Commercial Quote live calculation preview
  const activeTier = useMemo(
    () => state?.licenseTiers.find((t) => t.tierId === selectedTierId) || state?.licenseTiers[0],
    [state?.licenseTiers, selectedTierId]
  );

  const quotePreview = useMemo(() => {
    if (!activeTier) return { discountPct: 0, grossUsd: 0, neoxzUsd: 0, founderUsd: 0, arrUsd: 0 };
    const safeUnits = Math.max(1, Math.min(500, Number(units) || 1));
    const discountPct = safeUnits >= 10 ? 12 : safeUnits >= 3 ? 5 : 0;
    const grossUsd = +(activeTier.unitPriceUsd * safeUnits * (1 - discountPct / 100)).toFixed(2);
    const neoxzUsd = +(grossUsd * (neoxzSplitPct / 100)).toFixed(2);
    const founderUsd = +(grossUsd - neoxzUsd).toFixed(2);
    const arrUsd =
      activeTier.billingCycle === 'annual_enterprise'
        ? grossUsd
        : Math.round(grossUsd * (0.28 + activeTier.annualRoyaltyPct / 100));
    return { discountPct, grossUsd, neoxzUsd, founderUsd, arrUsd };
  }, [activeTier, units, neoxzSplitPct]);

  if (loading && !state) {
    return (
      <div className="p-8 bg-slate-950 border border-slate-800 rounded-xl font-mono text-xs text-slate-400">
        Loading NEOXZ AERODYNAMICS DESIGN workbench...
      </div>
    );
  }

  const metrics = state?.latestSimulation.metrics;
  const sweep = metrics?.sweepCurve || [];
  const maxLiftSweep = Math.max(200, ...sweep.map((s) => s.liftN));
  const maxLdSweep = Math.max(4, ...sweep.map((s) => s.ldRatio));

  return (
    <div className="space-y-5 text-slate-100">
      {/* Compact Header Strip */}
      <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-3">
            <Wind className="w-5 h-5 text-sky-400" />
            <h2 className="text-lg font-semibold tracking-tight text-white">
              NEOXZ AERODYNAMICS DESIGN
            </h2>
            <span className="text-xs font-mono text-emerald-400">
              {state?.artifact.sourceMode === 'LIVE_META_AI' ? 'Meta AI Live Sync' : 'Canonical Verified'}
            </span>
          </div>
          <p className="text-xs text-slate-400 font-mono">
            Internal Flow Lifting System · Artifact {state?.artifact.artifactUuid} · Asset #{state?.artifact.assetId} · v{state?.artifact.servedVersion}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleReIngestMetaAi}
            disabled={isIngesting}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-mono text-slate-200 transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isIngesting ? 'animate-spin' : ''}`} />
            {isIngesting ? 'Syncing Meta AI...' : 'Sync Meta AI Artifact'}
          </button>

          <button
            type="button"
            onClick={handleSaveFirestoreSnapshot}
            disabled={isSavingSnapshot}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-xs font-mono text-emerald-300 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Database className="w-3.5 h-3.5" />
            {isSavingSnapshot ? 'Writing Ledger...' : 'Snapshot to Firestore'}
          </button>

          <div className="inline-flex items-center rounded-lg bg-slate-900 border border-slate-700 overflow-hidden">
            <button
              type="button"
              onClick={() => handleExportVelocityCurve('csv')}
              className="inline-flex items-center gap-1.5 px-3 py-2 hover:bg-slate-800 text-xs font-mono text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
              title="Export current Lift vs. Velocity curve as CSV"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={() => handleExportVelocityCurve('json')}
              className="inline-flex items-center gap-1.5 px-3 py-2 border-l border-slate-700 hover:bg-slate-800 text-xs font-mono text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
              title="Export current Lift vs. Velocity curve as JSON"
            >
              <Download className="w-3.5 h-3.5 text-sky-400" />
              <span>Export JSON</span>
            </button>
          </div>

          <a
            href={state?.artifact.shareUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-mono font-medium text-white transition-colors"
          >
            <span>Meta AI Source</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Notices */}
      {statusNotice && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-lg flex items-center gap-2.5 text-xs font-mono text-emerald-300">
          <CheckCircle className="w-4 h-4 shrink-0" />
          <span>{statusNotice}</span>
        </div>
      )}
      {errorBanner && (
        <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-lg flex items-center gap-2.5 text-xs font-mono text-rose-300">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorBanner}</span>
        </div>
      )}

      {/* Segmented View Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="inline-flex bg-slate-950 border border-slate-800 rounded-lg p-1 gap-1">
          {[
            { id: 'simulator', label: 'CFD & Lift Simulator', icon: Sliders },
            { id: 'monetize', label: 'Commercialize & Monetize', icon: DollarSign },
            { id: 'collaborate', label: 'Gemini 4 Hydrogen', icon: Sparkles },
            { id: 'artifact', label: 'Ingested Artifact & Manifest', icon: Layers },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeView === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveView(tab.id as AeroSubView)}
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-md text-xs font-mono transition-colors cursor-pointer ${
                  active
                    ? 'bg-sky-600 text-white font-semibold'
                    : 'text-slate-400 hover:text-white hover:bg-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-5 text-xs font-mono tabular-nums text-slate-400">
          <span>
            Lift:{' '}
            <strong className="text-emerald-400">
              {metrics?.netLiftForceN.toLocaleString()} N
            </strong>
          </span>
          <span>
            L/D: <strong className="text-sky-400">{metrics?.liftToDragRatio}</strong>
          </span>
          <span>
            Pipeline ARR:{' '}
            <strong className="text-amber-300">
              ${state?.revenueMetrics.projectedAnnualArrUsd.toLocaleString()}/yr
            </strong>
          </span>
        </div>
      </div>

      {/* VIEW 1: CFD & INTERNAL LIFT SIMULATOR */}
      {activeView === 'simulator' && metrics && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Primary Analytical Viewport */}
          <div className="xl:col-span-8 space-y-4">
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between text-xs font-mono">
                <div className="flex items-center gap-2 text-slate-300">
                  <Activity className="w-4 h-4 text-sky-400" />
                  <span>Internal Coandă Plenum & Stator Cross-Section</span>
                </div>
                <div className="tabular-nums text-slate-400">
                  {probeReadout ? (
                    <span>
                      Station {probeReadout.xPct}% · V_local {probeReadout.localVelocityMs} m/s · ΔP{' '}
                      {probeReadout.localDeltaKpa} kPa
                    </span>
                  ) : (
                    <span>Hover duct section for streamline probe</span>
                  )}
                </div>
              </div>

              <div className="relative rounded-lg overflow-hidden border border-slate-800">
                <canvas
                  ref={canvasRef}
                  width={760}
                  height={280}
                  onMouseMove={handleCanvasMouseMove}
                  onMouseLeave={() => setProbeReadout(null)}
                  className="w-full h-[260px] object-cover cursor-crosshair block"
                />
                {metrics.stallWarning && (
                  <div className="absolute top-3 left-3 bg-amber-950/90 border border-amber-500/50 text-amber-200 px-3 py-1 rounded text-[11px] font-mono flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                    <span>Stator boundary separation threshold crossed — increase plenum ΔP or lower pitch</span>
                  </div>
                )}
              </div>

              {/* Primary 4 Physics KPIs */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                <div className="bg-slate-900/70 border border-slate-800 rounded-lg p-3">
                  <div className="text-[11px] text-slate-400 font-mono">Net Internal Lift</div>
                  <div className="text-xl font-semibold font-mono tabular-nums text-emerald-400 mt-1">
                    {metrics.netLiftForceN.toLocaleString()} N
                  </div>
                  <div className="text-[11px] font-mono tabular-nums text-slate-500">
                    {metrics.equivalentLiftKgf} kgf payload lift
                  </div>
                </div>
                <div className="bg-slate-900/70 border border-slate-800 rounded-lg p-3">
                  <div className="text-[11px] text-slate-400 font-mono">Lift-to-Drag Ratio</div>
                  <div className="text-xl font-semibold font-mono tabular-nums text-sky-400 mt-1">
                    {metrics.liftToDragRatio} : 1
                  </div>
                  <div className="text-[11px] font-mono tabular-nums text-slate-500">
                    Drag {metrics.axialDragN} N
                  </div>
                </div>
                <div className="bg-slate-900/70 border border-slate-800 rounded-lg p-3">
                  <div className="text-[11px] text-slate-400 font-mono">Boundary Attachment</div>
                  <div
                    className={`text-xl font-semibold font-mono tabular-nums mt-1 ${
                      metrics.boundaryAttachmentPct < 80 ? 'text-amber-400' : 'text-white'
                    }`}
                  >
                    {metrics.boundaryAttachmentPct}%
                  </div>
                  <div className="text-[11px] font-mono tabular-nums text-slate-500">
                    Re {metrics.reynoldsNumber.toLocaleString()}
                  </div>
                </div>
                <div className="bg-slate-900/70 border border-slate-800 rounded-lg p-3">
                  <div className="text-[11px] text-slate-400 font-mono">Specific Efficiency</div>
                  <div className="text-xl font-semibold font-mono tabular-nums text-white mt-1">
                    {metrics.specificLiftEfficiencyNPkW} N/kW
                  </div>
                  <div className="text-[11px] font-mono tabular-nums text-slate-500">
                    Draw {metrics.shaftPowerKw} kW
                  </div>
                </div>
              </div>
            </div>

            {/* Real-Time D3.js Lift Force vs. Velocity Curve */}
            <LiftVelocityD3Chart
              params={params}
              metrics={metrics}
              onExportCurve={handleExportVelocityCurve}
            />

            {/* Dual-Curve SVG Pitch Sweep Analysis */}
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between text-xs font-mono">
                <div className="flex items-center gap-2 text-slate-300">
                  <TrendingUp className="w-4 h-4 text-emerald-400" />
                  <span>Stator Pitch Polar Sweep (2° – 28°)</span>
                </div>
                <div className="flex items-center gap-4 text-[11px]">
                  <span className="text-emerald-400">Net Lift (N)</span>
                  <span className="text-sky-400">L/D Efficiency</span>
                </div>
              </div>

              <div className="w-full overflow-x-auto">
                <svg viewBox="0 0 680 185" className="w-full h-[185px] font-mono">
                  {[0.25, 0.5, 0.75].map((ratio) => (
                    <line
                      key={ratio}
                      x1="44"
                      x2="650"
                      y1={155 - ratio * 130}
                      y2={155 - ratio * 130}
                      stroke="rgba(148,163,184,0.12)"
                      strokeDasharray="3 3"
                    />
                  ))}

                  {/* Lift Polyline */}
                  <polyline
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="2.2"
                    points={sweep
                      .map((pt, idx) => {
                        const x = 44 + (idx / Math.max(1, sweep.length - 1)) * 606;
                        const y = 155 - (pt.liftN / maxLiftSweep) * 130;
                        return `${x},${y}`;
                      })
                      .join(' ')}
                  />

                  {/* L/D Polyline */}
                  <polyline
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="2"
                    strokeDasharray="5 3"
                    points={sweep
                      .map((pt, idx) => {
                        const x = 44 + (idx / Math.max(1, sweep.length - 1)) * 606;
                        const y = 155 - (pt.ldRatio / maxLdSweep) * 130;
                        return `${x},${y}`;
                      })
                      .join(' ')}
                  />

                  {/* Active Operating Point Marker */}
                  {(() => {
                    const ratioX = (params.statorPitchDeg - 2) / 26;
                    const opX = 44 + Math.max(0, Math.min(1, ratioX)) * 606;
                    const opY = 155 - (metrics.netLiftForceN / maxLiftSweep) * 130;
                    return (
                      <g>
                        <line x1={opX} x2={opX} y1="20" y2="155" stroke="rgba(255,255,255,0.28)" />
                        <circle cx={opX} cy={opY} r="4.5" fill="#10b981" stroke="#0f172a" strokeWidth="1.5" />
                      </g>
                    );
                  })()}

                  {sweep.map((pt, idx) => {
                    if (idx % 2 !== 0) return null;
                    const x = 44 + (idx / Math.max(1, sweep.length - 1)) * 606;
                    return (
                      <text key={pt.pitchDeg} x={x} y="174" textAnchor="middle" fill="#64748b" fontSize="10">
                        {pt.pitchDeg}°
                      </text>
                    );
                  })}
                </svg>
              </div>
            </div>
          </div>

          {/* Right Control Dock */}
          <div className="xl:col-span-4 space-y-4">
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-mono uppercase tracking-wider text-slate-300">
                  Ducted Flow Parameters
                </h3>
                {isSimulating && (
                  <span className="text-[11px] font-mono text-sky-400">Solving...</span>
                )}
              </div>

              <div className="space-y-3.5 text-xs font-mono">
                <label className="block space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Duct Axial Velocity</span>
                    <span className="tabular-nums text-white">{params.ductVelocityMs} m/s</span>
                  </div>
                  <input
                    type="range"
                    min={15}
                    max={140}
                    step={1}
                    value={params.ductVelocityMs}
                    onChange={(e) => handleParamChange('ductVelocityMs', Number(e.target.value))}
                    className="w-full accent-sky-500 cursor-pointer"
                  />
                </label>

                <label className="block space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Coandă Plenum ΔP</span>
                    <span className="tabular-nums text-white">{params.plenumPressureKpa} kPa</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={28}
                    step={0.1}
                    value={params.plenumPressureKpa}
                    onChange={(e) => handleParamChange('plenumPressureKpa', Number(e.target.value))}
                    className="w-full accent-sky-500 cursor-pointer"
                  />
                </label>

                <label className="block space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Internal Stator Pitch</span>
                    <span className="tabular-nums text-white">{params.statorPitchDeg}°</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={28}
                    step={0.5}
                    value={params.statorPitchDeg}
                    onChange={(e) => handleParamChange('statorPitchDeg', Number(e.target.value))}
                    className="w-full accent-emerald-500 cursor-pointer"
                  />
                </label>

                <label className="block space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Diffuser Expansion Ratio</span>
                    <span className="tabular-nums text-white">{params.diffuserExpansionRatio}×</span>
                  </div>
                  <input
                    type="range"
                    min={1.05}
                    max={2.2}
                    step={0.01}
                    value={params.diffuserExpansionRatio}
                    onChange={(e) =>
                      handleParamChange('diffuserExpansionRatio', Number(e.target.value))
                    }
                    className="w-full accent-sky-500 cursor-pointer"
                  />
                </label>

                <label className="block space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Nozzle Throat Area</span>
                    <span className="tabular-nums text-white">{params.nozzleAreaCm2} cm²</span>
                  </div>
                  <input
                    type="range"
                    min={120}
                    max={1200}
                    step={10}
                    value={params.nozzleAreaCm2}
                    onChange={(e) => handleParamChange('nozzleAreaCm2', Number(e.target.value))}
                    className="w-full accent-sky-500 cursor-pointer"
                  />
                </label>
              </div>

              <div className="pt-2 border-t border-slate-800 space-y-2">
                <div className="text-[11px] font-mono text-slate-400">Flight Regime Presets</div>
                <div className="grid grid-cols-1 gap-2">
                  {PHYSICS_PRESETS.map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => {
                        setParams(preset.params);
                        void runSimulation(preset.params);
                      }}
                      className="text-left px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 transition-colors cursor-pointer"
                    >
                      <div className="text-xs font-mono font-medium text-white">{preset.name}</div>
                      <div className="text-[11px] text-slate-400">{preset.subtitle}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-800 grid grid-cols-2 gap-2 text-[11px] font-mono tabular-nums">
                <div className="text-slate-400">
                  Mass Flow: <span className="text-white">{metrics.massFlowKgPerSec} kg/s</span>
                </div>
                <div className="text-slate-400">
                  q∞: <span className="text-white">{metrics.dynamicPressurePa.toLocaleString()} Pa</span>
                </div>
                <div className="text-slate-400">
                  Effective ΔP: <span className="text-white">{metrics.pressureDifferentialKpa} kPa</span>
                </div>
                <div className="text-slate-400">
                  Air ρ: <span className="text-white">{params.airDensityKgM3} kg/m³</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: COMMERCIALIZE & MONETIZE */}
      {activeView === 'monetize' && state && (
        <div className="space-y-5">
          {/* Revenue Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
              <div className="text-xs font-mono text-slate-400">Quoted Contract Value</div>
              <div className="text-2xl font-semibold font-mono tabular-nums text-emerald-400 mt-1">
                ${state.revenueMetrics.totalQuotedUsd.toLocaleString()}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Settled + Checkout Ready USDC</div>
            </div>
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
              <div className="text-xs font-mono text-slate-400">Projected Annual ARR</div>
              <div className="text-2xl font-semibold font-mono tabular-nums text-white mt-1">
                ${state.revenueMetrics.projectedAnnualArrUsd.toLocaleString()}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Includes recurring telemetry royalties</div>
            </div>
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
              <div className="text-xs font-mono text-slate-400">Active Licensing SKUs</div>
              <div className="text-2xl font-semibold font-mono tabular-nums text-sky-400 mt-1">
                {state.revenueMetrics.activeSkuCount}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">OEM SDK to Sovereign Royalty</div>
            </div>
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
              <div className="text-xs font-mono text-slate-400">Commercial Quotes Issued</div>
              <div className="text-2xl font-semibold font-mono tabular-nums text-amber-300 mt-1">
                {state.revenueMetrics.ordersCount}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">WalletKit.Pay enabled</div>
            </div>
          </div>

          {/* License Tiers + Configurator */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <div className="xl:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {state.licenseTiers.map((tier) => {
                const selected = tier.tierId === selectedTierId;
                return (
                  <button
                    key={tier.tierId}
                    type="button"
                    onClick={() => setSelectedTierId(tier.tierId)}
                    className={`text-left p-4 rounded-xl border transition-colors cursor-pointer flex flex-col justify-between gap-3 ${
                      selected
                        ? 'bg-sky-950/30 border-sky-500'
                        : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-mono">
                        <span className="text-sky-400">{tier.sku}</span>
                        <span className="text-slate-400">{tier.annualRoyaltyPct}% royalty</span>
                      </div>
                      <h4 className="text-sm font-semibold text-white">{tier.name}</h4>
                      <div className="text-xl font-semibold font-mono tabular-nums text-emerald-400">
                        ${tier.unitPriceUsd.toLocaleString()}
                        <span className="text-xs text-slate-400 font-normal">
                          {' '}
                          / {tier.billingCycle === 'annual_enterprise' ? 'year' : 'license'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400">{tier.targetSegment}</p>
                    </div>
                    <ul className="space-y-1 border-t border-slate-800 pt-2.5 text-[11px] text-slate-300">
                      {tier.includedDeliverables.map((d) => (
                        <li key={d} className="flex items-start gap-1.5">
                          <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{d}</span>
                        </li>
                      ))}
                    </ul>
                  </button>
                );
              })}
            </div>

            {/* Monetization Checkout Link Generator */}
            <form
              onSubmit={handleGenerateMonetizationQuote}
              className="xl:col-span-5 bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-4"
            >
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-white">
                  Issue Commercial License &amp; WalletKit.Pay Link
                </h3>
                <p className="text-xs text-slate-400">
                  Selected SKU: <span className="font-mono text-sky-400">{activeTier?.sku}</span>
                </p>
              </div>

              <div className="space-y-3 text-xs font-mono">
                <label className="block space-y-1">
                  <span className="text-slate-400">Enterprise Customer Organization</span>
                  <input
                    type="text"
                    required
                    value={customerOrg}
                    onChange={(e) => setCustomerOrg(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-sky-500"
                  />
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block space-y-1">
                    <span className="text-slate-400">Units / Seats</span>
                    <input
                      type="number"
                      min={1}
                      max={500}
                      value={units}
                      onChange={(e) => setUnits(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white tabular-nums focus:outline-none focus:border-sky-500"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="text-slate-400">Settlement Chain</span>
                    <select
                      value={chainId}
                      onChange={(e) => setChainId(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-sky-500"
                    >
                      {CHAIN_OPTIONS.map((c) => (
                        <option key={c.chainId} value={c.chainId}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="block space-y-1">
                  <span className="text-slate-400">Settlement Rail</span>
                  <select
                    value={settlementRail}
                    onChange={(e) =>
                      setSettlementRail(
                        e.target.value as 'WALLETKIT_PAY_USDC' | 'TOKENIZED_NXZF_COALLOC'
                      )
                    }
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-sky-500"
                  >
                    <option value="WALLETKIT_PAY_USDC">Reown WalletKit.Pay (USDC Direct)</option>
                    <option value="TOKENIZED_NXZF_COALLOC">
                      Tokenized NXZF-CO Vault Co-Allocation
                    </option>
                  </select>
                </label>

                <label className="block space-y-1.5 pt-1">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Treasury Split (NEOXZ / Founder Reserve)</span>
                    <span className="tabular-nums text-white">
                      {neoxzSplitPct}% / {100 - neoxzSplitPct}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={90}
                    step={5}
                    value={neoxzSplitPct}
                    onChange={(e) => setNeoxzSplitPct(Number(e.target.value))}
                    className="w-full accent-emerald-500 cursor-pointer"
                  />
                </label>
              </div>

              <div className="bg-slate-900/70 border border-slate-800 rounded-lg p-3 space-y-1.5 text-xs font-mono tabular-nums">
                <div className="flex justify-between text-slate-400">
                  <span>Volume Discount</span>
                  <span>{quotePreview.discountPct}%</span>
                </div>
                <div className="flex justify-between text-white font-semibold">
                  <span>Total Contract Checkout</span>
                  <span className="text-emerald-400">${quotePreview.grossUsd.toLocaleString()} USDC</span>
                </div>
                <div className="flex justify-between text-slate-400 text-[11px]">
                  <span>NEOXZ Engineering Share</span>
                  <span>${quotePreview.neoxzUsd.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-slate-400 text-[11px]">
                  <span>Founder Reserve (NE.B.RU.)</span>
                  <span>${quotePreview.founderUsd.toLocaleString()}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={isCreatingQuote}
                className="w-full py-2.5 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                {isCreatingQuote ? 'Minting Checkout Quote...' : 'Generate Monetization Checkout Link'}
              </button>
            </form>
          </div>

          {/* Commercial Orders Table */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-xs font-mono uppercase tracking-wider text-slate-300">
                Commercial Monetization &amp; WalletKit.Pay Order Ledger
              </h3>
              <span className="text-[11px] font-mono text-slate-500">
                {state.monetizationOrders.length} active records
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-slate-900/70 text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="px-4 py-2.5">Quote ID</th>
                    <th className="px-4 py-2.5">Customer &amp; SKU</th>
                    <th className="px-4 py-2.5">Gross Total</th>
                    <th className="px-4 py-2.5">ARR / Royalty</th>
                    <th className="px-4 py-2.5">Split (NEOXZ / Founder)</th>
                    <th className="px-4 py-2.5">Checkout Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 tabular-nums">
                  {state.monetizationOrders.map((order: AeroMonetizationQuote) => (
                    <tr key={order.quoteId} className="hover:bg-slate-900/40">
                      <td className="px-4 py-3 text-white font-medium">{order.quoteId}</td>
                      <td className="px-4 py-3">
                        <div className="text-slate-200">{order.customerOrg}</div>
                        <div className="text-[11px] text-slate-500">
                          {order.sku} · {order.units} unit{order.units > 1 ? 's' : ''}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-emerald-400 font-semibold">
                        ${order.grossTotalUsd.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-slate-300">
                        ${order.projectedArrUsd.toLocaleString()}/yr
                      </td>
                      <td className="px-4 py-3 text-slate-400 text-[11px]">
                        ${order.neoxzEngineeringShareUsd.toLocaleString()} / $
                        {order.founderReserveShareUsd.toLocaleString()}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleCopyText(order.quoteId, order.walletPayLink)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] text-slate-200 cursor-pointer"
                          >
                            {copiedId === order.quoteId ? (
                              <Check className="w-3 h-3 text-emerald-400" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                            <span>{copiedId === order.quoteId ? 'Copied' : 'Copy Link'}</span>
                          </button>

                          {onNavigateToWalletPay && (
                            <button
                              type="button"
                              onClick={() => onNavigateToWalletPay(order.walletPayLink)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-sky-600 hover:bg-sky-500 text-[11px] text-white cursor-pointer"
                            >
                              <span>Pay via WalletKit</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 3: GEMINI 4 HYDROGEN COLLABORATION */}
      {activeView === 'collaborate' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form
            onSubmit={handleCollaborateGemini}
            className="lg:col-span-5 bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-4"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sky-400 text-xs font-mono">
                <Sparkles className="w-4 h-4" />
                <span>Gemini 4 Hydrogen Engineering &amp; GTM Collaborator</span>
              </div>
              <p className="text-xs text-slate-400">
                Grounds recommendations on live CFD lift parameters ({params.ductVelocityMs} m/s,{' '}
                {params.plenumPressureKpa} kPa, {params.statorPitchDeg}°) and active license catalog.
              </p>
            </div>

            <div className="space-y-3 text-xs font-mono">
              <label className="block space-y-1">
                <span className="text-slate-400">Collaboration Track</span>
                <select
                  value={collabFocus}
                  onChange={(e) => setCollabFocus(e.target.value as CollabFocusArea)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-sky-500"
                >
                  <option value="full_stack">Full Stack (Aerodynamics + Commercialization)</option>
                  <option value="aerodynamics">Internal Flow Lift &amp; Stall Optimization</option>
                  <option value="commercialization">Go-To-Market &amp; Target OEM Positioning</option>
                  <option value="pricing">Royalty &amp; WalletConnect Pricing Architecture</option>
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-slate-400">Engineering / Commercial Prompt</span>
                <textarea
                  rows={5}
                  value={collabPrompt}
                  onChange={(e) => setCollabPrompt(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-sky-500"
                />
              </label>
            </div>

            {collabError && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-lg text-xs font-mono text-rose-300">
                {collabError}
              </div>
            )}

            <button
              type="submit"
              disabled={isCollaborating}
              className="w-full py-2.5 px-4 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-mono font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              {isCollaborating ? 'Running Gemini 4 Hydrogen...' : 'Run Engineering Collaboration'}
            </button>
          </form>

          <div className="lg:col-span-7 bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-4">
            {!latestCollab ? (
              <div className="h-full flex flex-col items-center justify-center py-12 text-center text-xs font-mono text-slate-500 space-y-2">
                <Sparkles className="w-6 h-6 text-slate-600" />
                <p>Submit a calibration or monetization brief to synthesize live Gemini 4 Hydrogen guidance.</p>
              </div>
            ) : (
              <div className="space-y-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3 font-mono">
                  <span className="text-sky-400 font-semibold">
                    Model: {latestCollab.model} · Checksum {latestCollab.sovereignChecksum.slice(0, 12)}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const next: InternalLiftParams = {
                        ...params,
                        ductVelocityMs: latestCollab.recommendedParams.ductVelocityMs,
                        plenumPressureKpa: latestCollab.recommendedParams.plenumPressureKpa,
                        statorPitchDeg: latestCollab.recommendedParams.statorPitchDeg,
                        diffuserExpansionRatio: latestCollab.recommendedParams.diffuserExpansionRatio,
                      };
                      setParams(next);
                      void runSimulation(next);
                      setActiveView('simulator');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium cursor-pointer"
                  >
                    <Sliders className="w-3.5 h-3.5" />
                    <span>Apply Recommended CFD Parameters</span>
                  </button>
                </div>

                <p className="text-sm text-slate-200 leading-relaxed">{latestCollab.summary}</p>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 bg-slate-900/70 border border-slate-800 rounded-lg p-3 font-mono tabular-nums">
                  <div>
                    <div className="text-[10px] text-slate-500">Recommended Velocity</div>
                    <div className="text-white font-semibold">
                      {latestCollab.recommendedParams.ductVelocityMs} m/s
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500">Plenum ΔP</div>
                    <div className="text-white font-semibold">
                      {latestCollab.recommendedParams.plenumPressureKpa} kPa
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500">Stator Pitch</div>
                    <div className="text-white font-semibold">
                      {latestCollab.recommendedParams.statorPitchDeg}°
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500">Diffuser Ratio</div>
                    <div className="text-white font-semibold">
                      {latestCollab.recommendedParams.diffuserExpansionRatio}×
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <h4 className="font-mono text-slate-400 uppercase text-[11px]">
                      Aerodynamic Recommendations
                    </h4>
                    <ul className="space-y-1.5 text-slate-300">
                      {latestCollab.aerodynamicsRecommendations.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="space-y-2">
                    <h4 className="font-mono text-slate-400 uppercase text-[11px]">
                      Commercial Positioning &amp; Pricing ({latestCollab.recommendedTierId})
                    </h4>
                    <p className="text-slate-300">{latestCollab.gtmPositioning}</p>
                    <p className="text-slate-400">{latestCollab.pricingStrategy}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* VIEW 4: INGESTED META AI ARTIFACT & INTEGRITY MANIFEST */}
      {activeView === 'artifact' && state && (
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <h3 className="text-sm font-semibold text-white">
                Ingested Meta AI Artifact Provenance Manifest
              </h3>
            </div>
            <span className="text-xs font-mono text-slate-400">
              Principal: neilbalog07@gmail.com
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs font-mono">
            {[
              { label: 'Share URL', value: state.artifact.shareUrl },
              { label: 'Display Title', value: state.artifact.displayTitle },
              { label: 'Artifact UUID', value: state.artifact.artifactUuid },
              { label: 'Meta Asset ID', value: state.artifact.assetId },
              { label: 'Artifact Format', value: `${state.artifact.artifactType} (${state.artifact.assetType})` },
              { label: 'Served Version', value: `v${state.artifact.servedVersion}` },
              { label: 'Build Hash (SHA-256)', value: state.artifact.buildHash },
              { label: 'Sovereign Checksum', value: state.artifact.sovereignChecksum },
              { label: 'Deployment Origin', value: state.artifact.deploymentUrl },
              { label: 'Last Synced At', value: state.artifact.ingestedAt },
            ].map((row) => (
              <div key={row.label} className="bg-slate-900/60 border border-slate-800 rounded-lg p-3">
                <div className="text-[11px] text-slate-400">{row.label}</div>
                <div className="text-slate-100 break-all mt-1">{row.value}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default AerodynamicsDesignTab;
