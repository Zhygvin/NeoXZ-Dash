import crypto from 'crypto';
import type {
  AeroCollaborationRecord,
  AeroLicenseTier,
  AeroMonetizationQuote,
  AerodynamicsStateResponse,
  InternalLiftMetrics,
  InternalLiftParams,
  InternalLiftSimulationResult,
  LiftSweepPoint,
  MetaAiArtifactMeta,
  VelocitySweepPoint,
} from '../src/types/aerodynamics';

export const META_AI_AERO_SHARE_URL =
  'https://www.meta.ai/share/a/1fa44d63-9faa-459d-9249-46570aaf6027';

const DEFAULT_PARAMS: InternalLiftParams = {
  ductVelocityMs: 68,
  plenumPressureKpa: 9.4,
  statorPitchDeg: 13.5,
  diffuserExpansionRatio: 1.48,
  nozzleAreaCm2: 460,
  airDensityKgM3: 1.225,
};

let currentArtifact: MetaAiArtifactMeta = {
  shareUrl: META_AI_AERO_SHARE_URL,
  artifactUuid: '1fa44d63-9faa-459d-9249-46570aaf6027',
  assetId: '1499824966536742',
  displayTitle: 'Neoxz Internal Flow Lifting',
  artifactType: 'MINI_APP',
  assetType: 'html',
  deploymentUrl:
    'https://maiwa-p-fbbf2f78a8fb8f3e7906f7807f60dc3414eaed436806db66.h.metaaiusercontent.com/',
  buildHash: '701923c08f9d336e19c3e78f0d7d4c884537d674f9411b721184eff065a4496d',
  servedVersion: 3,
  sourceMode: 'CANONICAL_CACHE',
  ingestedAt: new Date().toISOString(),
  sovereignChecksum: '',
};

currentArtifact.sovereignChecksum = computeChecksum(
  `${currentArtifact.artifactUuid}|${currentArtifact.assetId}|${currentArtifact.buildHash}`
);

export const AERO_LICENSE_TIERS: AeroLicenseTier[] = [
  {
    tierId: 'oem-sdk-cfd',
    sku: 'NXZ-AERO-SDK-01',
    name: 'OEM Internal Flow SDK & CFD Core',
    segment: 'Aerospace R&D Teams',
    unitPriceUsd: 12500,
    billingCycle: 'annual_enterprise',
    annualRoyaltyPct: 4.5,
    targetSegment: 'Ducted Fan Startups, UAV Propulsors, University Aero Labs',
    includedDeliverables: [
      'Parametric Internal Flow Lift Solver API',
      'Meta AI Interactive Simulation Schematic & Nozzle Profiles',
      'CAD/STEP Duct & Stator Geometry Export License',
    ],
  },
  {
    tierId: 'vtol-lift-cell',
    sku: 'NXZ-AERO-VTOL-02',
    name: 'Modular VTOL Internal Lift Cell License',
    segment: 'Commercial Drone & Cargo VTOL',
    unitPriceUsd: 48000,
    billingCycle: 'one_time_oem',
    annualRoyaltyPct: 6.0,
    targetSegment: 'Heavy-Lift Logistics UAVs, Maritime & Industrial Hover Platforms',
    includedDeliverables: [
      'Production-Grade Coanda Plenum & Stator Blueprints',
      'Active Pressure-Feedback Control Firmware (Real-Time Telemetry)',
      'Commercial Manufacturing Right up to 250 Airframes',
    ],
  },
  {
    tierId: 'uam-fleet-enterprise',
    sku: 'NXZ-AERO-UAM-03',
    name: 'Urban Air Mobility Fleet Suite',
    segment: 'Enterprise Mobility Operators',
    unitPriceUsd: 145000,
    billingCycle: 'annual_enterprise',
    annualRoyaltyPct: 7.5,
    targetSegment: 'eVTOL Fleet Manufacturers, Defense & Emergency Response Logistics',
    includedDeliverables: [
      'Unlimited Fleet Propulsion Telemetry & Predictive Stall Guard',
      'Custom Multi-Duct Acoustic & Thermal Exhaust Integration',
      'Dedicated NEOXZ Engineering Principal Review & Calibration',
    ],
  },
  {
    tierId: 'sovereign-ip-royalty',
    sku: 'NXZ-AERO-SOV-04',
    name: 'Exclusive Territory Patent & IP Royalty',
    segment: 'Tier-1 Aerospace Contractors',
    unitPriceUsd: 420000,
    billingCycle: 'perpetual_sovereign',
    annualRoyaltyPct: 9.0,
    targetSegment: 'National Defense & Global Prime Propulsion Integrators',
    includedDeliverables: [
      'Exclusive Regional Commercialization Rights',
      'Full Sovereign Source Code, SynthID Provenance & WalletConnect Auto-Royalty',
      'Co-Branded NEOXZ Engineering Inc. Flight Certification Package',
    ],
  },
];

function computeChecksum(payload: string): string {
  return crypto
    .createHash('sha256')
    .update(`${payload}|neilbalog07@gmail.com`)
    .digest('hex')
    .slice(0, 32);
}

function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

export function sanitizeLiftParams(raw?: Partial<InternalLiftParams>): InternalLiftParams {
  return {
    ductVelocityMs: clamp(Number(raw?.ductVelocityMs ?? DEFAULT_PARAMS.ductVelocityMs), 15, 140),
    plenumPressureKpa: clamp(Number(raw?.plenumPressureKpa ?? DEFAULT_PARAMS.plenumPressureKpa), 0.5, 28),
    statorPitchDeg: clamp(Number(raw?.statorPitchDeg ?? DEFAULT_PARAMS.statorPitchDeg), 2, 28),
    diffuserExpansionRatio: clamp(
      Number(raw?.diffuserExpansionRatio ?? DEFAULT_PARAMS.diffuserExpansionRatio),
      1.05,
      2.2
    ),
    nozzleAreaCm2: clamp(Number(raw?.nozzleAreaCm2 ?? DEFAULT_PARAMS.nozzleAreaCm2), 120, 1200),
    airDensityKgM3: clamp(Number(raw?.airDensityKgM3 ?? DEFAULT_PARAMS.airDensityKgM3), 0.85, 1.35),
  };
}

function evaluateLiftPoint(
  velocityMs: number,
  plenumKpa: number,
  pitchDeg: number,
  diffuserRatio: number,
  areaM2: number,
  rho: number
) {
  const pitchRad = (pitchDeg * Math.PI) / 180;
  // Boundary-layer attachment degrades sharply above 19.5 degrees without plenum blowing boost
  const plenumStabilizationDeg = Math.min(4.5, plenumKpa * 0.25);
  const effectiveStallDeg = 18.0 + plenumStabilizationDeg;
  const overStall = Math.max(0, pitchDeg - effectiveStallDeg);
  const attachmentRatio = clamp(
    0.98 - Math.pow(overStall / 9.5, 1.85) - Math.max(0, diffuserRatio - 1.75) * 0.22,
    0.34,
    0.992
  );

  const massFlowKgPerSec = rho * areaM2 * velocityMs * Math.sqrt(diffuserRatio * 0.88);
  const dynamicPressurePa = 0.5 * rho * velocityMs * velocityMs;
  const effectiveDeltaPa = plenumKpa * 1000 * (0.78 + 0.14 * Math.min(diffuserRatio, 1.8));

  // Combined momentum deflection (internal stator turning + Coanda plenum differential across duct foil)
  const momentumLiftN = massFlowKgPerSec * velocityMs * Math.sin(pitchRad) * 1.68 * attachmentRatio;
  const pressureLiftN = effectiveDeltaPa * areaM2 * (0.62 + 0.35 * Math.sin(pitchRad)) * attachmentRatio;
  const netLiftForceN = Math.max(5, momentumLiftN + pressureLiftN);

  // Parasitic skin friction + induced swirl drag + stall pressure drag
  const clProxy = netLiftForceN / Math.max(1, dynamicPressurePa * areaM2 * 4.2);
  const cd0 = 0.042 + 0.015 * Math.max(0, diffuserRatio - 1.3);
  const inducedCd = (clProxy * clProxy) / (Math.PI * 3.8 * 0.86);
  const stallCd = Math.pow(overStall / 8.0, 2) * 0.35;
  const axialDragN = Math.max(2, dynamicPressurePa * areaM2 * 3.4 * (cd0 + inducedCd + stallCd));

  const ldRatio = netLiftForceN / axialDragN;
  return {
    massFlowKgPerSec,
    dynamicPressurePa,
    pressureDifferentialKpa: effectiveDeltaPa / 1000,
    netLiftForceN,
    axialDragN,
    ldRatio,
    attachmentPct: attachmentRatio * 100,
    stallWarning: overStall > 0.5,
  };
}

let latestSimulation: InternalLiftSimulationResult;

export function simulateInternalLift(rawParams?: Partial<InternalLiftParams>): InternalLiftSimulationResult {
  const params = sanitizeLiftParams(rawParams);
  const areaM2 = params.nozzleAreaCm2 / 10_000;
  const hydraulicDiameterM = Math.sqrt((4 * areaM2) / Math.PI);
  const kinematicViscosity = 1.48e-5;

  const core = evaluateLiftPoint(
    params.ductVelocityMs,
    params.plenumPressureKpa,
    params.statorPitchDeg,
    params.diffuserExpansionRatio,
    areaM2,
    params.airDensityKgM3
  );

  // Mechanical + compressor plenum shaft power (kW)
  const kineticPowerW = 0.5 * core.massFlowKgPerSec * params.ductVelocityMs * params.ductVelocityMs;
  const plenumCompressorW = (params.plenumPressureKpa * 1000 * (core.massFlowKgPerSec / params.airDensityKgM3)) * 0.34;
  const shaftPowerKw = Math.max(0.25, (kineticPowerW + plenumCompressorW) / (1000 * 0.82));

  const sweepCurve: LiftSweepPoint[] = [];
  for (let pitch = 2; pitch <= 28; pitch += 2) {
    const pt = evaluateLiftPoint(
      params.ductVelocityMs,
      params.plenumPressureKpa,
      pitch,
      params.diffuserExpansionRatio,
      areaM2,
      params.airDensityKgM3
    );
    sweepCurve.push({
      pitchDeg: pitch,
      liftN: +pt.netLiftForceN.toFixed(1),
      dragN: +pt.axialDragN.toFixed(1),
      ldRatio: +pt.ldRatio.toFixed(2),
      attachmentPct: +pt.attachmentPct.toFixed(1),
    });
  }

  const velocityCurve: VelocitySweepPoint[] = [];
  for (let v = 15; v <= 140; v += 5) {
    const pt = evaluateLiftPoint(
      v,
      params.plenumPressureKpa,
      params.statorPitchDeg,
      params.diffuserExpansionRatio,
      areaM2,
      params.airDensityKgM3
    );
    velocityCurve.push({
      velocityMs: v,
      liftN: +pt.netLiftForceN.toFixed(1),
      dragN: +pt.axialDragN.toFixed(1),
      ldRatio: +pt.ldRatio.toFixed(2),
      dynamicPressurePa: Math.round(pt.dynamicPressurePa),
    });
  }

  const metrics: InternalLiftMetrics = {
    massFlowKgPerSec: +core.massFlowKgPerSec.toFixed(3),
    dynamicPressurePa: Math.round(core.dynamicPressurePa),
    pressureDifferentialKpa: +core.pressureDifferentialKpa.toFixed(2),
    netLiftForceN: +core.netLiftForceN.toFixed(1),
    equivalentLiftKgf: +(core.netLiftForceN / 9.80665).toFixed(2),
    axialDragN: +core.axialDragN.toFixed(1),
    liftToDragRatio: +core.ldRatio.toFixed(2),
    boundaryAttachmentPct: +core.attachmentPct.toFixed(1),
    shaftPowerKw: +shaftPowerKw.toFixed(2),
    specificLiftEfficiencyNPkW: +(core.netLiftForceN / shaftPowerKw).toFixed(1),
    reynoldsNumber: Math.round((params.ductVelocityMs * hydraulicDiameterM) / kinematicViscosity),
    stallWarning: core.stallWarning,
    sweepCurve,
    velocityCurve,
  };

  const simulatedAt = new Date().toISOString();
  const simId = `aero-sim-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`;
  latestSimulation = {
    simId,
    params,
    metrics,
    simulatedAt,
    sovereignChecksum: computeChecksum(`${simId}|${metrics.netLiftForceN}|${metrics.liftToDragRatio}`),
  };
  return latestSimulation;
}

latestSimulation = simulateInternalLift(DEFAULT_PARAMS);

function buildAeroPayLink(
  sku: string,
  tierName: string,
  customerOrg: string,
  grossTotalUsd: number,
  chainId: string
): string {
  const slug = sku.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const merchantLabel = `${tierName} (${customerOrg})`;
  const params = new URLSearchParams({
    merchant: merchantLabel,
    amount: grossTotalUsd.toFixed(2),
    currency: 'USDC',
    chain: chainId,
    sku,
    project: 'neoxz-aerodynamics-design',
  });
  return `https://pay.walletconnect.com/${slug}-${Date.now().toString(36)}?${params.toString()}`;
}

const monetizationOrders: AeroMonetizationQuote[] = [
  (() => {
    const tier = AERO_LICENSE_TIERS[1]; // Modular VTOL Internal Lift Cell ($48,000)
    const createdAt = new Date(Date.now() - 86_400_000).toISOString();
    const quoteId = 'AERO-QTE-1042';
    const grossTotalUsd = tier.unitPriceUsd;
    const neoxzShare = +(grossTotalUsd * 0.7).toFixed(2);
    const founderShare = +(grossTotalUsd * 0.3).toFixed(2);
    const walletPayLink =
      'https://pay.walletconnect.com/nxz-aero-vtol-02-seed?merchant=Modular+VTOL+Internal+Lift+Cell+License+(NEOXZ+Partner)&amount=48000.00&currency=USDC&chain=eip155%3A8453&sku=NXZ-AERO-VTOL-02&project=neoxz-aerodynamics-design';
    return {
      quoteId,
      tierId: tier.tierId,
      tierName: tier.name,
      sku: tier.sku,
      customerOrg: 'AeroMesh Pacific Logistics Corp.',
      units: 1,
      unitPriceUsd: tier.unitPriceUsd,
      grossTotalUsd,
      projectedArrUsd: Math.round(grossTotalUsd * (1 + tier.annualRoyaltyPct / 100)),
      neoxzEngineeringShareUsd: neoxzShare,
      founderReserveShareUsd: founderShare,
      settlementRail: 'WALLETKIT_PAY_USDC',
      chainId: 'eip155:8453',
      tokenizedAssetSymbol: 'NXZF-CO',
      walletPayLink,
      status: 'SETTLED_LEDGER',
      sovereignChecksum: computeChecksum(`${quoteId}|${grossTotalUsd}|${createdAt}`),
      createdAt,
    };
  })(),
];

const collaborations: AeroCollaborationRecord[] = [];

export async function ingestMetaAiAeroArtifact(
  shareUrlInput?: string,
  liveFetch = true
): Promise<MetaAiArtifactMeta> {
  const targetUrl = (shareUrlInput || META_AI_AERO_SHARE_URL).trim();
  if (!/^https:\/\/(www\.)?meta\.ai\/share\//i.test(targetUrl)) {
    throw new Error('Only verified https://www.meta.ai/share/... artifact URLs may be ingested.');
  }

  let parsedUuid = currentArtifact.artifactUuid;
  let parsedAssetId = currentArtifact.assetId;
  let parsedTitle = currentArtifact.displayTitle;
  let parsedArtifactType = currentArtifact.artifactType;
  let parsedAssetType = currentArtifact.assetType;
  let parsedDeploymentUrl = currentArtifact.deploymentUrl;
  let parsedBuildHash = currentArtifact.buildHash;
  let parsedVersion = currentArtifact.servedVersion;
  let sourceMode: 'LIVE_META_AI' | 'CANONICAL_CACHE' = 'CANONICAL_CACHE';

  if (liveFetch) {
    try {
      const response = await fetch(targetUrl, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml',
        },
        signal: AbortSignal.timeout(6000),
      });
      if (response.ok) {
        const html = await response.text();
        const unescaped = html.replace(/\\\//g, '/');

        const uuidMatch = unescaped.match(/"artifactUuid":"([0-9a-f-]{36})"/i);
        const assetMatch = unescaped.match(/"assetId":"(\d+)"/i);
        const titleMatch = unescaped.match(/"displayTitle":"([^"]{2,120})"/i);
        const typeMatch = unescaped.match(/"artifactType":"([A-Z0-9_]+)"/i);
        const assetTypeMatch = unescaped.match(/"assetType":"([a-z0-9_]+)"/i);
        const deployMatch = unescaped.match(/"deploymentUrl":"(https:\/\/[^"]+metaaiusercontent\.com\/)"/i);
        const hashMatch = unescaped.match(/"build_hash":"([0-9a-f]{32,64})"/i);
        const versionMatch = unescaped.match(/"served_version":(\d+)/i);

        if (uuidMatch?.[1]) parsedUuid = uuidMatch[1];
        if (assetMatch?.[1]) parsedAssetId = assetMatch[1];
        if (titleMatch?.[1]) parsedTitle = titleMatch[1];
        if (typeMatch?.[1]) parsedArtifactType = typeMatch[1];
        if (assetTypeMatch?.[1]) parsedAssetType = assetTypeMatch[1];
        if (deployMatch?.[1]) parsedDeploymentUrl = deployMatch[1];
        if (hashMatch?.[1]) parsedBuildHash = hashMatch[1];
        if (versionMatch?.[1]) parsedVersion = Number(versionMatch[1]);
        if (uuidMatch || assetMatch || titleMatch) {
          sourceMode = 'LIVE_META_AI';
        }
      }
    } catch {
      // Fallback to verified canonical Meta AI SSR artifact snapshot
      sourceMode = 'CANONICAL_CACHE';
    }
  }

  const ingestedAt = new Date().toISOString();
  currentArtifact = {
    shareUrl: targetUrl,
    artifactUuid: parsedUuid,
    assetId: parsedAssetId,
    displayTitle: parsedTitle,
    artifactType: parsedArtifactType,
    assetType: parsedAssetType,
    deploymentUrl: parsedDeploymentUrl,
    buildHash: parsedBuildHash,
    servedVersion: parsedVersion,
    sourceMode,
    ingestedAt,
    sovereignChecksum: computeChecksum(`${parsedUuid}|${parsedAssetId}|${parsedBuildHash}|${ingestedAt}`),
  };

  return currentArtifact;
}

export function createMonetizationOrder(params: {
  tierId: string;
  units: number;
  customerOrg: string;
  chainId: string;
  settlementRail: 'WALLETKIT_PAY_USDC' | 'TOKENIZED_NXZF_COALLOC';
  tokenizedAssetSymbol?: string;
  neoxzSplitPct?: number;
}): AeroMonetizationQuote {
  const tier = AERO_LICENSE_TIERS.find((t) => t.tierId === params.tierId) || AERO_LICENSE_TIERS[0];
  const units = Math.max(1, Math.min(500, Math.round(Number(params.units) || 1)));
  const customerOrg = String(params.customerOrg || 'Enterprise Aviation Buyer').trim().slice(0, 120);
  const chainId = String(params.chainId || 'eip155:8453').trim();
  const splitPct = clamp(Number(params.neoxzSplitPct ?? 70), 10, 90);

  // Volume discount: 5% off for >= 3 units, 12% off for >= 10 units
  const discountMultiplier = units >= 10 ? 0.88 : units >= 3 ? 0.95 : 1.0;
  const grossTotalUsd = +(tier.unitPriceUsd * units * discountMultiplier).toFixed(2);
  const annualBase =
    tier.billingCycle === 'annual_enterprise'
      ? grossTotalUsd
      : +(grossTotalUsd * (0.28 + tier.annualRoyaltyPct / 100)).toFixed(2);

  const neoxzEngineeringShareUsd = +(grossTotalUsd * (splitPct / 100)).toFixed(2);
  const founderReserveShareUsd = +(grossTotalUsd - neoxzEngineeringShareUsd).toFixed(2);
  const quoteId = `AERO-QTE-${Date.now().toString(36).toUpperCase().slice(-6)}`;
  const createdAt = new Date().toISOString();

  const order: AeroMonetizationQuote = {
    quoteId,
    tierId: tier.tierId,
    tierName: tier.name,
    sku: tier.sku,
    customerOrg,
    units,
    unitPriceUsd: tier.unitPriceUsd,
    grossTotalUsd,
    projectedArrUsd: Math.round(annualBase),
    neoxzEngineeringShareUsd,
    founderReserveShareUsd,
    settlementRail: params.settlementRail,
    chainId,
    tokenizedAssetSymbol: params.tokenizedAssetSymbol || 'NXZF-CO',
    walletPayLink: buildAeroPayLink(tier.sku, tier.name, customerOrg, grossTotalUsd, chainId),
    status: 'CHECKOUT_READY',
    sovereignChecksum: computeChecksum(`${quoteId}|${grossTotalUsd}|${customerOrg}|${createdAt}`),
    createdAt,
  };

  monetizationOrders.unshift(order);
  if (monetizationOrders.length > 25) monetizationOrders.length = 25;
  return order;
}

export function recordAeroCollaboration(entry: AeroCollaborationRecord): AeroCollaborationRecord {
  collaborations.unshift(entry);
  if (collaborations.length > 12) collaborations.length = 12;
  return entry;
}

export function getAerodynamicsState(): AerodynamicsStateResponse {
  const totalQuotedUsd = +monetizationOrders
    .reduce((acc, o) => acc + o.grossTotalUsd, 0)
    .toFixed(2);
  const projectedAnnualArrUsd = +monetizationOrders
    .reduce((acc, o) => acc + o.projectedArrUsd, 0)
    .toFixed(2);

  return {
    artifact: currentArtifact,
    defaultParams: DEFAULT_PARAMS,
    latestSimulation,
    licenseTiers: AERO_LICENSE_TIERS,
    monetizationOrders: monetizationOrders.slice(0, 15),
    collaborations: collaborations.slice(0, 8),
    revenueMetrics: {
      totalQuotedUsd,
      projectedAnnualArrUsd,
      ordersCount: monetizationOrders.length,
      activeSkuCount: AERO_LICENSE_TIERS.length,
    },
  };
}
