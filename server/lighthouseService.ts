import crypto from 'crypto';
import net from 'net';
import { AUTHORIZED_SOVEREIGN_PRINCIPAL } from './securityMiddleware';
import type {
  LighthouseAuditReport,
  LighthouseCategoryKey,
  LighthouseCategoryScore,
  LighthouseCheckItem,
  LighthouseCollaborationRecord,
  LighthouseExtensionMetadata,
  LighthouseHttpTelemetry,
  LighthousePresetTarget,
  LighthouseStateResponse,
  LighthouseStrategy,
} from '../src/types/lighthouse';

export const LIGHTHOUSE_EXTENSION_ID = 'blipmdconlkpinefehnmjammfjpmpbjk';
export const LIGHTHOUSE_WEBSTORE_URL =
  'https://chromewebstore.google.com/detail/blipmdconlkpinefehnmjammfjpmpbjk?utm_source=item-share-cb';

const PRESET_TARGETS: LighthousePresetTarget[] = [
  { label: 'Local Dev Runtime (Port 3000)', url: 'http://127.0.0.1:3000/' },
  {
    label: 'Cloudflare Alternate (neoxz-engineering-inc.pages.dev)',
    url: 'https://neoxz-engineering-inc.pages.dev/',
  },
  {
    label: 'NEOXZ Primary Domain (neoxz.com — Going Live)',
    url: 'https://neoxz.com/',
  },
  {
    label: 'Sovereign Dev App URL',
    url: 'https://ais-dev-hhszw7y564yezqh3b4n3i7-81663091965.asia-southeast1.run.app/',
  },
  {
    label: 'Sovereign Shared App URL',
    url: 'https://ais-pre-hhszw7y564yezqh3b4n3i7-81663091965.asia-southeast1.run.app/',
  },
];

function computeChecksum(payload: string): string {
  return crypto.createHash('sha256').update(payload).digest('hex').slice(0, 32);
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

let cachedExtensionMetadata: LighthouseExtensionMetadata = {
  extensionId: LIGHTHOUSE_EXTENSION_ID,
  name: 'Lighthouse',
  publisher: 'Google Chrome',
  chromeWebStoreUrl: LIGHTHOUSE_WEBSTORE_URL,
  version: '100.0.0.2',
  category: 'Developer Tools',
  description:
    'Lighthouse is an open-source, automated tool for improving the performance, quality, and correctness of your web apps.',
  sourceMode: 'CACHED_REGISTRY',
  httpStatus: 0,
  ingestedAt: new Date().toISOString(),
  enforcedBy: AUTHORIZED_SOVEREIGN_PRINCIPAL.email,
  sovereignChecksum: computeChecksum(`${LIGHTHOUSE_EXTENSION_ID}|${AUTHORIZED_SOVEREIGN_PRINCIPAL.email}`),
};

const auditHistory: LighthouseAuditReport[] = [];
const collaborationHistory: LighthouseCollaborationRecord[] = [];

export async function ingestLighthouseExtension(
  forceRefresh = false
): Promise<LighthouseExtensionMetadata> {
  if (!forceRefresh && cachedExtensionMetadata.sourceMode === 'LIVE_WEB_STORE') {
    return cachedExtensionMetadata;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6500);
  const nowIso = new Date().toISOString();

  try {
    const res = await fetch(LIGHTHOUSE_WEBSTORE_URL, {
      method: 'GET',
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml',
      },
    });
    const html = await res.text();
    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const descMatch =
      html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i) ||
      html.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i);
    const versionMatch = html.match(/"version"\s*:\s*"([0-9]+(?:\.[0-9]+){1,3})"/i);

    const parsedTitle = titleMatch ? decodeHtmlEntities(titleMatch[1]) : 'Lighthouse - Chrome Web Store';
    const parsedDesc = descMatch
      ? decodeHtmlEntities(descMatch[1])
      : cachedExtensionMetadata.description;
    const isLiveLighthousePage = res.ok && parsedTitle.toLowerCase().includes('lighthouse');

    cachedExtensionMetadata = {
      extensionId: LIGHTHOUSE_EXTENSION_ID,
      name: parsedTitle.replace(/\s*-\s*Chrome Web Store$/i, '').trim() || 'Lighthouse',
      publisher: 'Google Chrome',
      chromeWebStoreUrl: LIGHTHOUSE_WEBSTORE_URL,
      version: versionMatch ? versionMatch[1] : cachedExtensionMetadata.version,
      category: 'Developer Tools',
      description: parsedDesc.slice(0, 512),
      sourceMode: isLiveLighthousePage ? 'LIVE_WEB_STORE' : 'CACHED_REGISTRY',
      httpStatus: res.status,
      ingestedAt: nowIso,
      enforcedBy: AUTHORIZED_SOVEREIGN_PRINCIPAL.email,
      sovereignChecksum: computeChecksum(
        `${LIGHTHOUSE_EXTENSION_ID}|${res.status}|${parsedTitle}|${nowIso}`
      ),
    };
  } catch {
    cachedExtensionMetadata = {
      ...cachedExtensionMetadata,
      sourceMode: 'CACHED_REGISTRY',
      ingestedAt: nowIso,
      sovereignChecksum: computeChecksum(`${LIGHTHOUSE_EXTENSION_ID}|CACHED|${nowIso}`),
    };
  } finally {
    clearTimeout(timeout);
  }

  return cachedExtensionMetadata;
}

function validateAuditTargetUrl(rawUrl: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error('Invalid target URL format. Provide a full http:// or https:// URL.');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http:// and https:// URLs are supported for Lighthouse auditing.');
  }

  const host = parsed.hostname.toLowerCase();
  if (
    host === 'metadata.google.internal' ||
    host === 'metadata' ||
    host === '0.0.0.0' ||
    host === '::'
  ) {
    throw new Error('Blocked restricted infrastructure host.');
  }

  if (net.isIP(host)) {
    // Allow explicit loopback self-audit (127.0.0.1 / ::1), block link-local & private RFC1918 ranges
    const isLoopback = host === '127.0.0.1' || host === '::1';
    if (!isLoopback) {
      if (
        host.startsWith('169.254.') ||
        host.startsWith('10.') ||
        host.startsWith('192.168.') ||
        /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
        host.startsWith('fe80:') ||
        host.startsWith('fc') ||
        host.startsWith('fd')
      ) {
        throw new Error('Private or link-local IP targets are blocked by Sovereign SSRF policy.');
      }
    }
  }

  return parsed;
}

function isLocalHostname(hostname: string): boolean {
  const h = hostname.toLowerCase();
  return h === '127.0.0.1' || h === 'localhost' || h === '::1';
}

function computeCategoryScore(
  key: LighthouseCategoryKey,
  label: string,
  checks: LighthouseCheckItem[]
): LighthouseCategoryScore {
  const relevant = checks.filter((c) => c.category === key);
  if (relevant.length === 0) {
    return { key, label, score: 100, passedChecks: 0, totalChecks: 0 };
  }
  const weightSum = relevant.reduce((sum, item) => {
    if (item.status === 'pass') return sum + 1;
    if (item.status === 'warn') return sum + 0.5;
    return sum;
  }, 0);
  const score = Math.round((weightSum / relevant.length) * 100);
  const passedChecks = relevant.filter((c) => c.status === 'pass').length;
  return {
    key,
    label,
    score: Math.max(0, Math.min(100, score)),
    passedChecks,
    totalChecks: relevant.length,
  };
}

export async function runLighthouseAudit(
  rawUrl: string,
  strategy: LighthouseStrategy = 'mobile'
): Promise<LighthouseAuditReport> {
  const target = validateAuditTargetUrl(rawUrl);
  const startedAt = performance.now();

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);

  let statusCode = 0;
  let finalUrl = target.toString();
  let ttfbMs = 0;
  let totalLoadMs = 0;
  let html = '';
  let headerMap = new Headers();

  try {
    const res = await fetch(target.toString(), {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent':
          strategy === 'mobile'
            ? 'Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 Chrome-Lighthouse'
            : 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Chrome-Lighthouse',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Encoding': 'gzip, deflate, br',
      },
    });
    ttfbMs = Math.max(1, Math.round(performance.now() - startedAt));
    statusCode = res.status;
    finalUrl = res.url || target.toString();
    headerMap = res.headers;
    html = await res.text();
    totalLoadMs = Math.max(ttfbMs, Math.round(performance.now() - startedAt));
  } catch (err: any) {
    throw new Error(
      `Target unreachable (${target.hostname}): ${err?.message || 'HTTP request failed'}`
    );
  } finally {
    clearTimeout(timeout);
  }

  const payloadBytes = Buffer.byteLength(html, 'utf8');
  const contentEncoding = headerMap.get('content-encoding') || 'identity';
  const cacheControl = headerMap.get('cache-control') || 'not-set';
  const cspHeader = headerMap.get('content-security-policy') || '';
  const hstsHeader = headerMap.get('strict-transport-security') || '';
  const xContentTypeHeader = headerMap.get('x-content-type-options') || '';
  const xFrameOptionsHeader = headerMap.get('x-frame-options') || '';

  const htmlTagMatch = html.match(/<html\b[^>]*>/i);
  const langMatch = htmlTagMatch?.[0]?.match(/\blang=["']([^"']+)["']/i);
  const htmlLang = langMatch ? langMatch[1].trim() : '';

  const titleMatch = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  const titleText = titleMatch ? decodeHtmlEntities(titleMatch[1]) : '';
  const titleLength = titleText.length;

  const metaDescMatch =
    html.match(/<meta\b[^>]+name=["']description["'][^>]+content=["']([^"']*)["'][^>]*>/i) ||
    html.match(/<meta\b[^>]+content=["']([^"']*)["'][^>]+name=["']description["'][^>]*>/i);
  const metaDescription = metaDescMatch ? decodeHtmlEntities(metaDescMatch[1]) : '';
  const metaDescriptionLength = metaDescription.length;

  const viewportMatch =
    html.match(/<meta\b[^>]+name=["']viewport["'][^>]*>/i) ||
    html.match(/<meta\b[^>]+content=["'][^"']*width=device-width[^"']*["'][^>]+name=["']viewport["'][^>]*>/i);
  const viewportPresent = Boolean(viewportMatch);

  const canonicalPresent = /<link\b[^>]+rel=["']canonical["'][^>]+href=["'][^"']+["']/i.test(html);
  const h1Matches = html.match(/<h1\b[^>]*>/gi) || [];
  const h1Count = h1Matches.length;

  const imgTags = html.match(/<img\b[^>]*>/gi) || [];
  const imgCount = imgTags.length;
  const imgMissingAltCount = imgTags.filter((tag) => !/\balt\s*=/i.test(tag)).length;

  const headMatch = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i);
  const headHtml = headMatch ? headMatch[1] : '';
  const headScripts = headHtml.match(/<script\b[^>]*>/gi) || [];
  const renderBlockingHeadScripts = headScripts.filter((tag) => {
    const isAsyncOrDefer = /\b(async|defer)\b/i.test(tag);
    const isModule = /\btype=["']module["']/i.test(tag);
    const isJsonLd = /\btype=["']application\/ld\+json["']/i.test(tag);
    return !isAsyncOrDefer && !isModule && !isJsonLd;
  }).length;

  const jsonLdCount = (html.match(/<script\b[^>]+type=["']application\/ld\+json["'][^>]*>/gi) || [])
    .length;
  const openGraphCount = (html.match(/<meta\b[^>]+property=["']og:[^"']+["'][^>]*>/gi) || [])
    .length;

  const ttfbTargetMs = strategy === 'mobile' ? 350 : 200;
  const isHttps = finalUrl.startsWith('https://');
  const isLocal = isLocalHostname(new URL(finalUrl).hostname);

  const checks: LighthouseCheckItem[] = [
    // Performance
    {
      id: 'server-response-time',
      category: 'performance',
      title: 'Initial document TTFB',
      status: ttfbMs <= ttfbTargetMs ? 'pass' : ttfbMs <= ttfbTargetMs * 2 ? 'warn' : 'fail',
      displayValue: `${ttfbMs} ms`,
      impact: ttfbMs > ttfbTargetMs * 2 ? 'critical' : ttfbMs > ttfbTargetMs ? 'moderate' : 'info',
      description: `Root document time-to-first-byte measured under ${strategy} request profile (target <= ${ttfbTargetMs} ms).`,
    },
    {
      id: 'total-byte-weight',
      category: 'performance',
      title: 'Document HTML payload weight',
      status: payloadBytes <= 51200 ? 'pass' : payloadBytes <= 153600 ? 'warn' : 'fail',
      displayValue: `${(payloadBytes / 1024).toFixed(1)} KB`,
      impact: payloadBytes > 153600 ? 'serious' : 'info',
      description: 'Initial HTML shell weight before bundle hydration.',
    },
    {
      id: 'render-blocking-resources',
      category: 'performance',
      title: 'Eliminate render-blocking head scripts',
      status: renderBlockingHeadScripts === 0 ? 'pass' : renderBlockingHeadScripts <= 2 ? 'warn' : 'fail',
      displayValue:
        renderBlockingHeadScripts === 0
          ? '0 blocking scripts'
          : `${renderBlockingHeadScripts} blocking script(s)`,
      impact: renderBlockingHeadScripts > 0 ? 'serious' : 'info',
      description:
        'Classic <script> elements in <head> without async, defer, or type="module" block first paint.',
    },
    {
      id: 'uses-text-compression',
      category: 'performance',
      title: 'Enable text compression / transfer encoding',
      status: /gzip|br|deflate/i.test(contentEncoding) ? 'pass' : isLocal ? 'warn' : 'fail',
      displayValue: contentEncoding,
      impact: 'moderate',
      description: 'Brotli or gzip compression reduces HTML transfer bytes.',
    },
    {
      id: 'uses-long-cache-ttl',
      category: 'performance',
      title: 'Cache-Control policy header',
      status: cacheControl !== 'not-set' ? 'pass' : 'warn',
      displayValue: cacheControl,
      impact: 'minor',
      description: 'Explicit Cache-Control directives govern edge & browser revalidation.',
    },

    // Accessibility
    {
      id: 'html-has-lang',
      category: 'accessibility',
      title: '<html> element has a [lang] attribute',
      status: htmlLang.length > 0 ? 'pass' : 'fail',
      displayValue: htmlLang ? `lang="${htmlLang}"` : 'Missing [lang]',
      impact: htmlLang ? 'info' : 'serious',
      description: 'Screen readers rely on the document language tag for speech synthesis.',
    },
    {
      id: 'document-title',
      category: 'accessibility',
      title: 'Document has a <title> element',
      status: titleLength > 0 ? 'pass' : 'fail',
      displayValue: titleLength > 0 ? `${titleLength} chars` : 'Missing <title>',
      impact: titleLength > 0 ? 'info' : 'serious',
      description: 'Descriptive page titles orient assistive technology users.',
    },
    {
      id: 'meta-viewport',
      category: 'accessibility',
      title: 'Responsive <meta name="viewport"> configured',
      status: viewportPresent ? 'pass' : 'fail',
      displayValue: viewportPresent ? 'width=device-width present' : 'Missing viewport meta',
      impact: viewportPresent ? 'info' : 'critical',
      description: 'Ensures mobile zoom & layout scaling without horizontal overflow.',
    },
    {
      id: 'image-alt',
      category: 'accessibility',
      title: 'Image elements have [alt] attributes',
      status: imgMissingAltCount === 0 ? 'pass' : 'fail',
      displayValue:
        imgCount === 0
          ? '0 static <img> tags in SSR shell'
          : `${imgCount - imgMissingAltCount}/${imgCount} with [alt]`,
      impact: imgMissingAltCount > 0 ? 'serious' : 'info',
      description: 'Non-decorative images must expose informative alt text.',
    },

    // Best Practices
    {
      id: 'is-on-https',
      category: 'best-practices',
      title: 'Uses HTTPS transport',
      status: isHttps ? 'pass' : isLocal ? 'warn' : 'fail',
      displayValue: isHttps ? 'HTTPS TLS verified' : isLocal ? 'Local HTTP loopback' : 'Insecure HTTP',
      impact: !isHttps && !isLocal ? 'critical' : 'info',
      description: 'All production origins must enforce HTTPS encryption.',
    },
    {
      id: 'csp-xss',
      category: 'best-practices',
      title: 'Content-Security-Policy (CSP) header',
      status: cspHeader ? 'pass' : 'warn',
      displayValue: cspHeader ? 'CSP active' : 'No CSP header',
      impact: cspHeader ? 'info' : 'moderate',
      description: 'Strong CSP headers mitigate XSS and unauthorized script execution.',
    },
    {
      id: 'hsts-header',
      category: 'best-practices',
      title: 'Strict-Transport-Security (HSTS) header',
      status: hstsHeader ? 'pass' : isLocal ? 'warn' : 'warn',
      displayValue: hstsHeader ? hstsHeader.slice(0, 48) : 'Not returned on current hop',
      impact: 'moderate',
      description: 'HSTS prevents protocol downgrade attacks over HTTPS.',
    },
    {
      id: 'x-content-type-options',
      category: 'best-practices',
      title: 'X-Content-Type-Options: nosniff & frame protection',
      status:
        xContentTypeHeader.toLowerCase().includes('nosniff') &&
        (xFrameOptionsHeader || /frame-ancestors/i.test(cspHeader))
          ? 'pass'
          : xContentTypeHeader || xFrameOptionsHeader
          ? 'warn'
          : 'fail',
      displayValue: `nosniff=${Boolean(xContentTypeHeader)}, frame=${xFrameOptionsHeader || (/frame-ancestors/i.test(cspHeader) ? 'CSP' : 'unset')}`,
      impact: 'moderate',
      description: 'Protects against MIME sniffing and clickjacking.',
    },
    {
      id: 'http-status-code',
      category: 'best-practices',
      title: 'Page has successful HTTP status code',
      status: statusCode >= 200 && statusCode < 400 ? 'pass' : 'fail',
      displayValue: `HTTP ${statusCode}`,
      impact: statusCode >= 400 ? 'critical' : 'info',
      description: 'Pages returning 4xx/5xx statuses fail search & user reliability checks.',
    },

    // SEO
    {
      id: 'meta-description',
      category: 'seo',
      title: 'Document has a meta description',
      status:
        metaDescriptionLength >= 50 && metaDescriptionLength <= 180
          ? 'pass'
          : metaDescriptionLength > 0
          ? 'warn'
          : 'fail',
      displayValue:
        metaDescriptionLength > 0
          ? `${metaDescriptionLength} chars`
          : 'Missing meta description',
      impact: metaDescriptionLength === 0 ? 'serious' : 'info',
      description: 'Search engines display meta descriptions in snippets (ideal 50-165 chars).',
    },
    {
      id: 'seo-title-quality',
      category: 'seo',
      title: 'SEO title length optimization',
      status: titleLength >= 10 && titleLength <= 70 ? 'pass' : titleLength > 0 ? 'warn' : 'fail',
      displayValue: titleText ? `"${titleText.slice(0, 42)}" (${titleLength} chars)` : 'Missing title',
      impact: 'moderate',
      description: 'Concise 10-70 character titles avoid truncation in search results.',
    },
    {
      id: 'canonical',
      category: 'seo',
      title: 'Document has a valid rel=canonical',
      status: canonicalPresent ? 'pass' : 'warn',
      displayValue: canonicalPresent ? 'Canonical link present' : 'No <link rel="canonical">',
      impact: 'moderate',
      description: 'Canonical URLs consolidate duplicate or multi-domain indexing signals.',
    },
    {
      id: 'structured-data-og',
      category: 'seo',
      title: 'OpenGraph & Schema.org JSON-LD metadata',
      status:
        openGraphCount >= 2 && jsonLdCount >= 1
          ? 'pass'
          : openGraphCount >= 1 || jsonLdCount >= 1
          ? 'warn'
          : 'fail',
      displayValue: `${openGraphCount} OG tag(s) · ${jsonLdCount} JSON-LD block(s)`,
      impact: 'minor',
      description: 'Structured data & OpenGraph cards improve rich search snippets and social previews.',
    },
  ];

  // Attempt live Google PageSpeed Insights v5 calibration ONLY if public HTTPS target
  let psiStatus: 'live_psi' | 'http_dom_engine' = 'http_dom_engine';
  let categories: Record<LighthouseCategoryKey, LighthouseCategoryScore> = {
    performance: computeCategoryScore('performance', 'Performance', checks),
    accessibility: computeCategoryScore('accessibility', 'Accessibility', checks),
    'best-practices': computeCategoryScore('best-practices', 'Best Practices', checks),
    seo: computeCategoryScore('seo', 'SEO', checks),
  };

  if (isHttps && !isLocal) {
    const psiController = new AbortController();
    const psiTimeout = setTimeout(() => psiController.abort(), 9000);
    try {
      const psiEndpoint =
        `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=${encodeURIComponent(finalUrl)}` +
        `&strategy=${strategy}&category=performance&category=accessibility&category=best-practices&category=seo`;
      const psiRes = await fetch(psiEndpoint, { signal: psiController.signal });
      if (psiRes.ok) {
        const psiJson: any = await psiRes.json();
        const cats = psiJson?.lighthouseResult?.categories;
        if (cats?.performance && cats?.accessibility && cats?.['best-practices'] && cats?.seo) {
          psiStatus = 'live_psi';
          const toScore = (val: unknown) =>
            typeof val === 'number' ? Math.max(0, Math.min(100, Math.round(val * 100))) : 0;
          categories = {
            performance: {
              ...categories.performance,
              score: toScore(cats.performance.score),
            },
            accessibility: {
              ...categories.accessibility,
              score: toScore(cats.accessibility.score),
            },
            'best-practices': {
              ...categories['best-practices'],
              score: toScore(cats['best-practices'].score),
            },
            seo: {
              ...categories.seo,
              score: toScore(cats.seo.score),
            },
          };
        }
      }
    } catch {
      // Retain deterministic HTTP/DOM telemetry scores cleanly without failing
    } finally {
      clearTimeout(psiTimeout);
    }
  }

  const telemetry: LighthouseHttpTelemetry = {
    finalUrl,
    statusCode,
    ttfbMs,
    totalLoadMs,
    payloadBytes,
    contentEncoding,
    cacheControl,
    contentSecurityPolicyPresent: Boolean(cspHeader),
    hstsPresent: Boolean(hstsHeader),
    xContentTypeOptionsPresent: Boolean(xContentTypeHeader),
    xFrameOptionsPresent: Boolean(xFrameOptionsHeader) || /frame-ancestors/i.test(cspHeader),
    titleText,
    titleLength,
    metaDescriptionLength,
    viewportPresent,
    canonicalPresent,
    htmlLang,
    h1Count,
    imgCount,
    imgMissingAltCount,
    renderBlockingHeadScripts,
    jsonLdCount,
    openGraphCount,
    psiStatus,
  };

  const overallScore = Math.round(
    (categories.performance.score +
      categories.accessibility.score +
      categories['best-practices'].score +
      categories.seo.score) /
      4
  );

  const auditedAt = new Date().toISOString();
  const auditId = `lhr-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
  const report: LighthouseAuditReport = {
    auditId,
    targetUrl: finalUrl,
    strategy,
    overallScore,
    categories,
    telemetry,
    checks,
    auditedAt,
    enforcedBy: AUTHORIZED_SOVEREIGN_PRINCIPAL.email,
    sovereignChecksum: computeChecksum(
      `${auditId}|${finalUrl}|${overallScore}|${auditedAt}|${AUTHORIZED_SOVEREIGN_PRINCIPAL.email}`
    ),
  };

  auditHistory.unshift(report);
  if (auditHistory.length > 25) {
    auditHistory.length = 25;
  }

  return report;
}

export function getAuditById(auditId: string): LighthouseAuditReport | undefined {
  return auditHistory.find((a) => a.auditId === auditId) || auditHistory[0];
}

export function recordLighthouseCollaboration(
  entry: LighthouseCollaborationRecord
): void {
  collaborationHistory.unshift(entry);
  if (collaborationHistory.length > 25) {
    collaborationHistory.length = 25;
  }
}

export async function getLighthouseState(
  forceExtensionRefresh = false
): Promise<LighthouseStateResponse> {
  const extension = await ingestLighthouseExtension(forceExtensionRefresh);
  return {
    extension,
    presetTargets: PRESET_TARGETS,
    audits: [...auditHistory],
    collaborations: [...collaborationHistory],
  };
}
