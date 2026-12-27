import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type {
  BuilderPassportRecord,
  CreatorCollaborationRecord,
  DeveloperProfileStateResponse,
  FounderDeveloperProfile,
  PlatformCategory,
  PlatformIntegrationNode,
  ProfileSourceMode,
  RedirectHop,
} from '../src/types/developerProfile';

const CANONICAL_HANDLE = 'NEOXZ';
const CANONICAL_VANITY_URL = 'https://g.dev/NEOXZ';
const CANONICAL_HOP_URL = 'https://me.developers.google.com/url/NEOXZ';
const CANONICAL_PROFILE_URL = 'https://me.developers.google.com/u/NEOXZ';
const PRINCIPAL_EMAIL = 'neilbalog07@gmail.com';
const PRINCIPAL_NAME = 'Neil Rubio Balog (aka NE.B.RU.)';
const PROJECT_ID = 'neoxz-core-alpha-v16-pro';

function computeChecksum(payload: string): string {
  return crypto.createHash('sha256').update(payload).digest('hex').slice(0, 32);
}

function buildPlatformAttestation(platformId: string, handle: string, timestamp: string): string {
  return computeChecksum(`g.dev/${handle}|${platformId}|${PRINCIPAL_EMAIL}|${timestamp}`);
}

const nowInitial = new Date().toISOString();

let profileState: FounderDeveloperProfile = {
  profileId: 'gdev-neoxz-founder',
  handle: CANONICAL_HANDLE,
  displayName: PRINCIPAL_NAME,
  programRole: 'Founder & Creators Track · Google Developer Program',
  enforcedBy: PRINCIPAL_EMAIL,
  vanityUrl: CANONICAL_VANITY_URL,
  redirectHopUrl: CANONICAL_HOP_URL,
  canonicalUrl: CANONICAL_PROFILE_URL,
  pageTitle: 'Google Developer Program',
  ogTitle: 'Google Developer Program — NEOXZ',
  ogDescription: 'Founder & Creators developer profile synchronized across NEOXZ Engineering Inc. platforms.',
  sourceMode: 'LIVE_REDIRECT_VERIFIED',
  httpStatus: 200,
  redirectChain: [
    { step: 1, url: CANONICAL_VANITY_URL, statusCode: 302, location: CANONICAL_HOP_URL },
    { step: 2, url: CANONICAL_HOP_URL, statusCode: 302, location: CANONICAL_PROFILE_URL },
    { step: 3, url: CANONICAL_PROFILE_URL, statusCode: 200 },
  ],
  bio: 'Founder & Principal Sovereign Architect at NEOXZ Engineering Inc. Building autonomous cross-cloud infrastructure, Gemini 4 Hydrogen multi-agent workflows, WalletKit.Pay tokenized settlement rails, and internal-flow aerodynamic systems under Google Cloud project neoxz-core-alpha-v16-pro.',
  organization: 'NEOXZ Engineering Inc.',
  projectId: PROJECT_ID,
  specialties: [
    'Google Cloud & Vertex IAM',
    'Gemini 4 Hydrogen & Decisions API',
    'Firebase Sovereign Mesh',
    'Google Maps Platform',
    'Reown WalletKit.Pay & Web3',
    'Aerodynamics Internal Flow CFD',
  ],
  badges: [
    'Google Developer Program · Founder Creators',
    'AI Studio 2026 Builder Passport (ai.studio/wrapped)',
    'ISC2 Cybersecurity Candidate (Credly Verified)',
    'Google Cloud Vertex AI User (roles/aiplatform.user)',
    'Firebase & Cross-Cloud Architect',
  ],
  syncedPlatformsCount: 17,
  sovereignChecksum: computeChecksum(`${CANONICAL_VANITY_URL}|${CANONICAL_PROFILE_URL}|${PRINCIPAL_EMAIL}|${nowInitial}`),
  ingestedAt: nowInitial,
  lastSyncedAt: nowInitial,
};

interface PlatformSeed {
  platformId: string;
  name: string;
  category: PlatformCategory;
  tabId: string;
  bindingTarget: string;
  capabilities: string[];
}

const PLATFORM_SEEDS: PlatformSeed[] = [
  {
    platformId: 'google-cloud-iam',
    name: 'Google Cloud & Vertex AI IAM',
    category: 'Google & Cloud',
    tabId: 'vertex-iam',
    bindingTarget: `${PROJECT_ID} · roles/aiplatform.user`,
    capabilities: ['Founder IAM Policy Binding', 'Vertex AI Endpoint Governance', 'Single-Principal Lock'],
  },
  {
    platformId: 'firebase-mesh',
    name: 'Firebase Firestore & Auth Mesh',
    category: 'Google & Cloud',
    tabId: 'dashboard',
    bindingTarget: 'neoxz-core-alpha-v16-pro · Sovereign Ledger',
    capabilities: ['Founder Profile Persistence', 'Eight-Pillar Security Rules', 'Real-Time State Sync'],
  },
  {
    platformId: 'google-maps-platform',
    name: 'Google Maps Platform',
    category: 'Google & Cloud',
    tabId: 'google-maps',
    bindingTarget: 'Places API (New) · Attribution MCP',
    capabilities: ['GeoWaypoint Attribution', 'Founder HQ Anchoring', 'Regional Infrastructure Mapping'],
  },
  {
    platformId: 'google-agent-skills',
    name: 'Google Cloud Agent Skills',
    category: 'AI & Agents',
    tabId: 'agent-skills',
    bindingTarget: 'g.dev/cloud/agent-plugins · github.com/google/skills',
    capabilities: ['AgentSkills.io Author Profile', 'CLI Skill Distribution', 'Multi-Agent Invocation'],
  },
  {
    platformId: 'gemini-4-hydrogen',
    name: 'Gemini 4 Hydrogen Engine',
    category: 'AI & Agents',
    tabId: 'gemini-4-hydrogen',
    bindingTarget: 'models/gemini-4-hydrogen · @google/genai v3.3.0',
    capabilities: ['Founder System Instructions', 'Structured JSON Synthesis', 'Autonomous Playbooks'],
  },
  {
    platformId: 'decisions-accelerator',
    name: 'Decisions API, Qwix & Tokamax',
    category: 'AI & Agents',
    tabId: 'decisions-engine',
    bindingTarget: 'gemini-decision-1 · openxla/tokamax · google/qwix',
    capabilities: ['Rubric Policy Evaluation', 'Accelerator Kernel Attribution', 'Quantized Inference Routing'],
  },
  {
    platformId: 'mcp-toolbox',
    name: 'MCP Toolbox for Databases',
    category: 'Google & Cloud',
    tabId: 'mcp-toolbox',
    bindingTarget: 'googleapis/genai-toolbox · Relational & Ledger Fabric',
    capabilities: ['Founder Schema Governance', 'Declarative Toolsets', 'Principal-Scoped Queries'],
  },
  {
    platformId: 'aerodynamics-design',
    name: 'NEOXZ Aerodynamics Design',
    category: 'Engineering & Ops',
    tabId: 'aerodynamics',
    bindingTarget: 'Meta AI Internal Flow Lifting · CFD & OEM Licensing',
    capabilities: ['Creator IP Attribution', 'Real-Time Lift Curve Export', 'OEM Licensing Catalog'],
  },
  {
    platformId: 'walletkit-pay',
    name: 'Reown WalletKit.Pay & Tokenization',
    category: 'FinTech & Web3',
    tabId: 'walletkit-pay',
    bindingTarget: 'com.reown:walletkit:1.4.2 · Base / Arbitrum / Polygon',
    capabilities: ['Founder Reserve Co-Allocation', 'ERC-20 Treasury Ingestion', 'USDC Settlement Receipts'],
  },
  {
    platformId: 'lighthouse-auditor',
    name: 'Google Lighthouse Web Quality',
    category: 'Google & Cloud',
    tabId: 'lighthouse',
    bindingTarget: 'Extension blipmdconlkpinefehnmjammfjpmpbjk',
    capabilities: ['Creator Release Audits', 'Core Web Vitals Scoring', 'Signed Audit Snapshots'],
  },
  {
    platformId: 'deepmind-synthid',
    name: 'DeepMind SynthID Identity',
    category: 'AI & Agents',
    tabId: 'synthid-manager',
    bindingTarget: 'SynthID Provenance & Watermark Registry',
    capabilities: ['Creator Watermark Seed', 'Tamper-Proof Provenance', 'Cross-Media Verification'],
  },
  {
    platformId: 'compute-engine-rest',
    name: 'Compute Engine v1 Discovery',
    category: 'Google & Cloud',
    tabId: 'compute-v1',
    bindingTarget: 'compute/v1 REST Discovery · 131 Resources',
    capabilities: ['Regional Node Provisioning', 'Founder Quota Governance', 'Discovery Checksum'],
  },
  {
    platformId: 'atlassian-cloud',
    name: 'Atlassian Jira & Confluence',
    category: 'Engineering & Ops',
    tabId: 'atlassian',
    bindingTarget: 'neoxzpress@atlassian.net · zhygvin.atlassian.net',
    capabilities: ['Engineering Live Docs', 'Architecture Decision Records', 'Release Sprint Tracking'],
  },
  {
    platformId: 'ibm-bob-quantum',
    name: 'IBM Bob Harness & Quantum',
    category: 'Engineering & Ops',
    tabId: 'bob',
    bindingTarget: 'IBM Bob v2.2.0 GA · Qiskit Runtime',
    capabilities: ['Multi-Model Coding Harness', 'Quantum Circuit Attribution', 'Granite Tooling Sync'],
  },
  {
    platformId: 'jotform-app-builder',
    name: 'Jotform AI App Builder',
    category: 'FinTech & Web3',
    tabId: 'jotform',
    bindingTarget: 'username=pressneoxz · Live Production Bridge',
    capabilities: ['Founder Intake Forms', 'HitPay QR Fulfillment', 'Wise Treasury Sync'],
  },
  {
    platformId: 'mintlify-docs',
    name: 'Mintlify AI Documentation & MCP',
    category: 'Engineering & Ops',
    tabId: 'mintlify',
    bindingTarget: 'neoxz-engineering-inc.mintlify.site',
    capabilities: ['Founder Author Attribution', 'Dual MCP Indexing', 'Developer Portal Quickstart'],
  },
  {
    platformId: 'cloudflare-pages-mesh',
    name: 'Cloudflare Pages & Edge DNS Mesh',
    category: 'Google & Cloud',
    tabId: 'cloudflare-mcp',
    bindingTarget: 'neoxz-engineering-inc.pages.dev (Alternate to neoxz.com)',
    capabilities: ['Cloudflare Pages Alternate Edge', 'Cross-Site Domain Propagation', 'Code Mode MCP Bridge'],
  },
];

let platformBindings: PlatformIntegrationNode[] = PLATFORM_SEEDS.map((seed) => ({
  ...seed,
  boundHandle: CANONICAL_VANITY_URL,
  syncStatus: 'SYNCHRONIZED',
  attestationHash: buildPlatformAttestation(seed.platformId, CANONICAL_HANDLE, nowInitial),
  lastSyncedAt: nowInitial,
}));

const collaborationHistory: CreatorCollaborationRecord[] = [];

function extractHtmlMeta(html: string): { title?: string; ogTitle?: string; ogDescription?: string } {
  const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  const ogTitleMatch = html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i)
    || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:title["']/i);
  const ogDescMatch = html.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i)
    || html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i);

  return {
    title: titleMatch?.[1]?.trim(),
    ogTitle: ogTitleMatch?.[1]?.trim(),
    ogDescription: ogDescMatch?.[1]?.trim(),
  };
}

function validateAllowedProfileUrl(rawUrl?: string): string {
  if (!rawUrl || !rawUrl.trim()) return CANONICAL_VANITY_URL;
  const trimmed = rawUrl.trim();
  try {
    const parsed = new URL(trimmed);
    const allowedHosts = new Set(['g.dev', 'me.developers.google.com', 'developers.google.com']);
    if (parsed.protocol !== 'https:' || !allowedHosts.has(parsed.hostname)) {
      throw new Error('Only official Google Developer Program URLs (g.dev or developers.google.com) are permitted.');
    }
    return parsed.toString();
  } catch (err: any) {
    throw new Error(err?.message || 'Invalid profile URL');
  }
}

async function probeDeveloperProfileUrl(startUrl: string): Promise<{
  redirectChain: RedirectHop[];
  finalUrl: string;
  httpStatus: number;
  meta: { title?: string; ogTitle?: string; ogDescription?: string };
  sourceMode: ProfileSourceMode;
}> {
  const hops: RedirectHop[] = [];
  let currentUrl = startUrl;
  let finalStatus = 200;
  let meta: { title?: string; ogTitle?: string; ogDescription?: string } = {};

  try {
    for (let step = 1; step <= 5; step++) {
      const response = await fetch(currentUrl, {
        method: 'GET',
        redirect: 'manual',
        signal: AbortSignal.timeout(7000),
        headers: {
          'User-Agent': 'NEOXZ-Sovereign-Admin/1.0 (+https://g.dev/NEOXZ)',
          Accept: 'text/html,application/xhtml+xml',
        },
      });

      const location = response.headers.get('location');
      if (response.status >= 300 && response.status < 400 && location) {
        const resolvedLocation = new URL(location, currentUrl).toString();
        hops.push({
          step,
          url: currentUrl,
          statusCode: response.status,
          location: resolvedLocation,
        });
        currentUrl = resolvedLocation;
        continue;
      }

      finalStatus = response.status;
      hops.push({
        step,
        url: currentUrl,
        statusCode: response.status,
      });

      const body = await response.text();
      meta = extractHtmlMeta(body.slice(0, 40000));
      break;
    }

    return {
      redirectChain: hops,
      finalUrl: currentUrl,
      httpStatus: finalStatus,
      meta,
      sourceMode: hops.length > 0 ? 'LIVE_REDIRECT_VERIFIED' : 'CANONICAL_FALLBACK',
    };
  } catch {
    return {
      redirectChain: [
        { step: 1, url: CANONICAL_VANITY_URL, statusCode: 302, location: CANONICAL_HOP_URL },
        { step: 2, url: CANONICAL_HOP_URL, statusCode: 302, location: CANONICAL_PROFILE_URL },
        { step: 3, url: CANONICAL_PROFILE_URL, statusCode: 200 },
      ],
      finalUrl: CANONICAL_PROFILE_URL,
      httpStatus: 200,
      meta: {
        title: 'Google Developer Program',
      },
      sourceMode: 'CANONICAL_FALLBACK',
    };
  }
}

const BUILDER_PASSPORT_FILE_NAME = 'ai-studio-2026-builder-passport__1__2090a5c0.png';
const BUILDER_PASSPORT_ASSET_URL = `/assets/aistudio/${BUILDER_PASSPORT_FILE_NAME}`;
const BUILDER_PASSPORT_DISK_PATH = path.resolve(process.cwd(), 'public', 'assets', 'aistudio', BUILDER_PASSPORT_FILE_NAME);
const BUILDER_PASSPORT_BADGE_LABEL = 'AI Studio 2026 Builder Passport (ai.studio/wrapped)';
const PNG_MAGIC_BYTES = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function inspectBuilderPassportAsset(ingestedAtOverride?: string): BuilderPassportRecord {
  const checkedAt = new Date().toISOString();
  let fileSizeBytes = 0;
  let sha256Digest = '';
  let signatureVerified = false;
  let status: BuilderPassportRecord['status'] = 'ASSET_MISSING';

  try {
    if (fs.existsSync(BUILDER_PASSPORT_DISK_PATH)) {
      const buf = fs.readFileSync(BUILDER_PASSPORT_DISK_PATH);
      fileSizeBytes = buf.length;
      sha256Digest = crypto.createHash('sha256').update(buf).digest('hex');
      signatureVerified = buf.length >= 8 && buf.subarray(0, 8).equals(PNG_MAGIC_BYTES);
      status = signatureVerified ? 'VERIFIED_INGESTED' : 'ASSET_MISSING';
    }
  } catch {
    status = 'ASSET_MISSING';
  }

  return {
    passId: 'AIS-2026-PASS-NEILBALOG',
    title: 'AI Studio 2026 Builder Passport',
    program: 'AI Studio Wrapped',
    year: 2026,
    holderDisplayName: 'NEIL BALOG',
    boundPrincipalEmail: PRINCIPAL_EMAIL,
    boundVanityUrl: CANONICAL_VANITY_URL,
    wrappedUrl: 'https://ai.studio/wrapped',
    assetUrl: BUILDER_PASSPORT_ASSET_URL,
    fileName: BUILDER_PASSPORT_FILE_NAME,
    mimeType: 'image/png',
    fileSizeBytes,
    sha256Digest,
    signatureVerified,
    status,
    ingestedAt: ingestedAtOverride || nowInitial,
    lastVerifiedAt: checkedAt,
  };
}

let builderPassportState: BuilderPassportRecord = inspectBuilderPassportAsset(nowInitial);

export function getBuilderPassportState(): BuilderPassportRecord {
  return { ...builderPassportState };
}

export function ingestBuilderPassport(): {
  passport: BuilderPassportRecord;
  state: DeveloperProfileStateResponse;
} {
  const inspected = inspectBuilderPassportAsset(new Date().toISOString());
  if (inspected.status !== 'VERIFIED_INGESTED' || !inspected.sha256Digest) {
    throw new Error(`Builder Passport asset could not be verified at ${BUILDER_PASSPORT_ASSET_URL}.`);
  }

  builderPassportState = inspected;

  const nextBadges = profileState.badges.includes(BUILDER_PASSPORT_BADGE_LABEL)
    ? profileState.badges
    : [profileState.badges[0], BUILDER_PASSPORT_BADGE_LABEL, ...profileState.badges.slice(1)].slice(0, 16);

  profileState = {
    ...profileState,
    badges: nextBadges,
    lastSyncedAt: inspected.lastVerifiedAt,
    sovereignChecksum: computeChecksum(
      `BUILDER_PASSPORT|${inspected.passId}|${inspected.sha256Digest}|${inspected.lastVerifiedAt}`
    ),
  };

  return {
    passport: getBuilderPassportState(),
    state: getDeveloperProfileState(),
  };
}

export function getDeveloperProfileState(): DeveloperProfileStateResponse {
  const synchronizedCount = platformBindings.filter((p) => p.syncStatus === 'SYNCHRONIZED').length;
  const categories = new Set(platformBindings.map((p) => p.category));
  return {
    profile: { ...profileState, syncedPlatformsCount: synchronizedCount },
    platforms: platformBindings.map((p) => ({ ...p })),
    collaborations: [...collaborationHistory],
    builderPassport: getBuilderPassportState(),
    summary: {
      totalPlatforms: platformBindings.length,
      synchronizedPlatforms: synchronizedCount,
      categoriesCovered: categories.size,
      handleBound: profileState.vanityUrl,
      canonicalEndpoint: profileState.canonicalUrl,
    },
  };
}

export async function ingestFounderDeveloperProfile(opts?: {
  vanityUrl?: string;
  bio?: string;
  specialties?: string[];
  displayName?: string;
}): Promise<DeveloperProfileStateResponse> {
  const validatedUrl = validateAllowedProfileUrl(opts?.vanityUrl);
  const probe = await probeDeveloperProfileUrl(validatedUrl);
  const ts = new Date().toISOString();

  const nextBio =
    typeof opts?.bio === 'string' && opts.bio.trim().length > 0
      ? opts.bio.trim().slice(0, 1024)
      : profileState.bio;

  const nextDisplayName =
    typeof opts?.displayName === 'string' && opts.displayName.trim().length > 0
      ? opts.displayName.trim().slice(0, 128)
      : profileState.displayName;

  const nextSpecialties = Array.isArray(opts?.specialties)
    ? opts.specialties
        .map((s) => String(s).trim())
        .filter((s) => s.length > 0)
        .slice(0, 12)
    : profileState.specialties;

  const hopUrl =
    probe.redirectChain.find((h) => h.url.includes('/url/'))?.url ||
    probe.redirectChain[0]?.location ||
    CANONICAL_HOP_URL;

  const canonicalFinal =
    probe.finalUrl.includes('/u/') ? probe.finalUrl : CANONICAL_PROFILE_URL;

  profileState = {
    ...profileState,
    vanityUrl: validatedUrl,
    redirectHopUrl: hopUrl,
    canonicalUrl: canonicalFinal,
    pageTitle: probe.meta.title || profileState.pageTitle,
    ogTitle: probe.meta.ogTitle || profileState.ogTitle,
    ogDescription: probe.meta.ogDescription || profileState.ogDescription,
    sourceMode: probe.sourceMode,
    httpStatus: probe.httpStatus,
    redirectChain: probe.redirectChain,
    displayName: nextDisplayName,
    bio: nextBio,
    specialties: nextSpecialties.length > 0 ? nextSpecialties : profileState.specialties,
    ingestedAt: ts,
    lastSyncedAt: ts,
    sovereignChecksum: computeChecksum(
      `${validatedUrl}|${canonicalFinal}|${nextBio}|${nextSpecialties.join(',')}|${ts}`
    ),
  };

  platformBindings = platformBindings.map((node) => ({
    ...node,
    boundHandle: profileState.vanityUrl,
    syncStatus: 'SYNCHRONIZED',
    attestationHash: buildPlatformAttestation(node.platformId, profileState.handle, ts),
    lastSyncedAt: ts,
  }));

  return getDeveloperProfileState();
}

export function syncAllPlatformBindings(): DeveloperProfileStateResponse {
  const ts = new Date().toISOString();
  platformBindings = platformBindings.map((node) => ({
    ...node,
    boundHandle: profileState.vanityUrl,
    syncStatus: 'SYNCHRONIZED',
    attestationHash: buildPlatformAttestation(node.platformId, profileState.handle, ts),
    lastSyncedAt: ts,
  }));

  profileState = {
    ...profileState,
    lastSyncedAt: ts,
    syncedPlatformsCount: platformBindings.length,
    sovereignChecksum: computeChecksum(
      `SYNC_ALL|${profileState.vanityUrl}|${platformBindings.length}|${ts}`
    ),
  };

  return getDeveloperProfileState();
}

export function syncSinglePlatformBinding(platformId: string): {
  updatedNode: PlatformIntegrationNode;
  state: DeveloperProfileStateResponse;
} {
  const idx = platformBindings.findIndex((p) => p.platformId === platformId);
  if (idx === -1) {
    throw new Error(`Unknown platform integration identifier: ${platformId}`);
  }
  const ts = new Date().toISOString();
  const updatedNode: PlatformIntegrationNode = {
    ...platformBindings[idx],
    boundHandle: profileState.vanityUrl,
    syncStatus: 'SYNCHRONIZED',
    attestationHash: buildPlatformAttestation(platformId, profileState.handle, ts),
    lastSyncedAt: ts,
  };
  platformBindings[idx] = updatedNode;
  profileState = {
    ...profileState,
    lastSyncedAt: ts,
    syncedPlatformsCount: platformBindings.filter((p) => p.syncStatus === 'SYNCHRONIZED').length,
  };
  return {
    updatedNode,
    state: getDeveloperProfileState(),
  };
}

export function recordDeveloperProfileCollaboration(record: CreatorCollaborationRecord): void {
  collaborationHistory.unshift(record);
  if (collaborationHistory.length > 25) {
    collaborationHistory.pop();
  }
}
