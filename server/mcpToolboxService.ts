import crypto from "crypto";
import type {
  McpCollaborationRecord,
  McpCustomTool,
  McpDatabaseKind,
  McpDatabaseSource,
  McpToolboxRepoMetadata,
  McpToolboxStateResponse,
  McpToolExecutionResult,
} from "../src/types/mcpToolbox";
import { AUTHORIZED_SOVEREIGN_PRINCIPAL } from "./securityMiddleware";

export const GENAI_TOOLBOX_REQUESTED_URL = "https://github.com/googleapis/genai-toolbox/";
const GITHUB_REPO_API = "https://api.github.com/repos/googleapis/genai-toolbox";
const GITHUB_RELEASE_API = "https://api.github.com/repos/googleapis/genai-toolbox/releases/latest";

const DEFAULT_SOURCES: McpDatabaseSource[] = [
  {
    id: "src-firestore-sovereign",
    name: "neoxz-firestore-sovereign",
    kind: "firestore",
    provider: "Google Cloud",
    description:
      "Primary NeoXZ Sovereign Firestore Enterprise database storing DSS audit trails, billing receipts, and IAM snapshots.",
    prebuiltFlag: "--prebuilt=firestore",
    hostOrProject: "neoxz-core-alpha-v16-pro",
    databaseOrInstance: "ai-studio-remixneoxzadmind-6b23a1b1-2c34-4d9c-87e3-4d0de311039e",
    status: "CONNECTED",
    authMode: "Google OAuth2 / Firebase Verified Principal",
    defaultToolsets: ["firestore-data", "firestore-rules-audit"],
  },
  {
    id: "src-cloud-sql-pg",
    name: "neoxz-cloudsql-postgres",
    kind: "cloud-sql-postgres",
    provider: "Google Cloud",
    description:
      "Cloud SQL for PostgreSQL source with IAM database authentication and pooled agent connections.",
    prebuiltFlag: "--prebuilt=cloud-sql-postgres",
    hostOrProject: "neoxz-core-alpha-v16-pro:asia-southeast1",
    databaseOrInstance: "neoxz_sovereign_ledger",
    status: "READY",
    authMode: "Cloud SQL IAM Connector",
    defaultToolsets: ["postgres/data", "postgres/schema"],
  },
  {
    id: "src-bigquery-analytics",
    name: "neoxz-bigquery-telemetry",
    kind: "bigquery",
    provider: "Google Cloud",
    description:
      "Analytical BigQuery warehouse for infrastructure telemetry, EO 131 readiness audits, and settlement summaries.",
    prebuiltFlag: "--prebuilt=bigquery",
    hostOrProject: "neoxz-core-alpha-v16-pro",
    databaseOrInstance: "neoxz_telemetry_dataset",
    status: "READY",
    authMode: "ADC / OAuth2 BigQuery ReadOnly",
    defaultToolsets: ["bigquery/sql", "bigquery/datasets"],
  },
  {
    id: "src-spanner-mesh",
    name: "neoxz-spanner-global",
    kind: "spanner",
    provider: "Google Cloud",
    description:
      "Globally distributed Cloud Spanner source supporting read-only parameterized SQL and schema introspection.",
    prebuiltFlag: "--prebuilt=spanner",
    hostOrProject: "neoxz-core-alpha-v16-pro",
    databaseOrInstance: "neoxz-spanner-prod",
    status: "STANDBY",
    authMode: "GCP Service Principal IAM",
    defaultToolsets: ["spanner/data"],
  },
  {
    id: "src-postgres-local",
    name: "neoxz-postgres-std",
    kind: "postgres",
    provider: "Open Source",
    description:
      "Standard PostgreSQL connection pooler compatible with @toolbox-sdk/server prebuilt data & admin toolsets.",
    prebuiltFlag: "--prebuilt=postgres",
    hostOrProject: "127.0.0.1:5432",
    databaseOrInstance: "toolbox_db",
    status: "READY",
    authMode: "SCRAM-SHA-256 / Parameterized Env",
    defaultToolsets: ["postgres/data"],
  },
];

const customTools: McpCustomTool[] = [
  {
    id: "tool-firestore-list-receipts",
    name: "list-sovereign-billing-receipts",
    kind: "firestore-query-collection",
    source: "neoxz-firestore-sovereign",
    toolset: "sovereign-finance",
    description:
      "Queries verified billing receipts from the NeoXZ Sovereign Firestore ledger filtered by compliance status.",
    parameters: [
      {
        name: "complianceStatus",
        type: "string",
        description: "Filter by compliance status (COMPLIANT, EXEMPT, PENDING)",
        required: true,
        defaultValue: "COMPLIANT",
      },
      {
        name: "limit",
        type: "integer",
        description: "Maximum receipts to return",
        required: false,
        defaultValue: "20",
      },
    ],
    statement:
      "collection('billingReceipts').where('complianceStatus', '==', @complianceStatus).limit(@limit)",
    authRequired: true,
    readOnly: true,
  },
  {
    id: "tool-pg-search-settlements",
    name: "search-dss-settlements-by-rail",
    kind: "postgres-sql",
    source: "neoxz-cloudsql-postgres",
    toolset: "sovereign-finance",
    description:
      "Retrieves parameterized Discrete Sovereign Settlement (DSS) transactions filtered by payment rail and currency.",
    parameters: [
      {
        name: "rail",
        type: "string",
        description: "Payment rail identifier (MAYA_PBM, WISE_73418856, HITPAY_QR)",
        required: true,
        defaultValue: "MAYA_PBM",
      },
      {
        name: "min_amount",
        type: "float",
        description: "Minimum settlement amount",
        required: false,
        defaultValue: "100.0",
      },
    ],
    statement:
      "SELECT settlement_id, rail, amount, currency, dss_hash, settled_at FROM dss_settlements WHERE rail = $1 AND amount >= $2 ORDER BY settled_at DESC LIMIT 50;",
    authRequired: true,
    readOnly: true,
  },
  {
    id: "tool-bq-telemetry-window",
    name: "analyze-infrastructure-telemetry-window",
    kind: "bigquery-sql",
    source: "neoxz-bigquery-telemetry",
    toolset: "sovereign-observability",
    description:
      "Aggregates compute load, latency, and packet telemetry over an hour-bounded BigQuery window.",
    parameters: [
      {
        name: "hours",
        type: "integer",
        description: "Lookback window in hours (1 to 168)",
        required: true,
        defaultValue: "24",
      },
    ],
    statement:
      "SELECT TIMESTAMP_TRUNC(recorded_at, HOUR) AS hour_bucket, AVG(compute_pct) AS avg_compute, MAX(latency_ms) AS p99_latency FROM `neoxz_telemetry_dataset.node_metrics` WHERE recorded_at >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL @hours HOUR) GROUP BY 1 ORDER BY 1 DESC;",
    authRequired: true,
    readOnly: true,
  },
];

const collaborationHistory: McpCollaborationRecord[] = [];

let cachedRepoMeta: McpToolboxRepoMetadata = {
  requestedUrl: GENAI_TOOLBOX_REQUESTED_URL,
  canonicalRepo: "googleapis/mcp-toolbox",
  title: "MCP Toolbox for Databases (formerly GenAI Toolbox)",
  description:
    "Open-source Model Context Protocol (MCP) server connecting AI agents, ADK workflows, and IDEs directly to enterprise databases with connection pooling, IAM auth, and OpenTelemetry.",
  version: "v1.17.0",
  publishedAt: "2026-11-13T02:14:06Z",
  stars: 16880,
  forks: 1799,
  license: "Apache-2.0",
  defaultBranch: "main",
  docsUrl: "https://mcp-toolbox.dev/",
  npmServerPkg: "@toolbox-sdk/server",
  npmSdkPkg: "@toolbox-sdk/core",
  pythonSdkPkg: "toolbox-core",
  goSdkPkg: "github.com/googleapis/mcp-toolbox-sdk-go",
  topics: [
    "mcp",
    "genai",
    "agents",
    "firestore",
    "bigquery",
    "postgresql",
    "spanner",
    "mongodb",
    "redis",
  ],
  sourceMode: "LOCAL_RESILIENT_CACHE",
  syncedAt: new Date().toISOString(),
  sovereignHash: "",
  enforcedBy: AUTHORIZED_SOVEREIGN_PRINCIPAL.email,
};

function computeRepoHash(meta: McpToolboxRepoMetadata, toolsCount: number): string {
  const digest = crypto
    .createHash("sha256")
    .update(
      `${meta.canonicalRepo}|${meta.version}|${meta.stars}|${toolsCount}|${meta.enforcedBy}`
    )
    .digest("hex")
    .slice(0, 32);
  return `sha256-mcp-tbx-${digest}`;
}

cachedRepoMeta.sovereignHash = computeRepoHash(cachedRepoMeta, customTools.length);

export async function syncGenAiToolboxRepo(forceRefresh = false): Promise<McpToolboxRepoMetadata> {
  if (!forceRefresh && cachedRepoMeta.sourceMode === "LIVE_UPSTREAM") {
    return cachedRepoMeta;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const headers = {
      Accept: "application/vnd.github+json",
      "User-Agent": "NEOXZ-Sovereign-Admin/1.0",
    };

    const [repoRes, releaseRes] = await Promise.all([
      fetch(GITHUB_REPO_API, { signal: controller.signal, headers }),
      fetch(GITHUB_RELEASE_API, { signal: controller.signal, headers }),
    ]);
    clearTimeout(timer);

    if (!repoRes.ok) {
      throw new Error(`GitHub API HTTP ${repoRes.status}`);
    }

    const repoJson: any = await repoRes.json();
    const relJson: any = releaseRes.ok ? await releaseRes.json() : {};

    const updated: McpToolboxRepoMetadata = {
      requestedUrl: GENAI_TOOLBOX_REQUESTED_URL,
      canonicalRepo: String(repoJson.full_name || "googleapis/mcp-toolbox"),
      title: "MCP Toolbox for Databases (formerly GenAI Toolbox)",
      description: String(repoJson.description || cachedRepoMeta.description),
      version: String(relJson.tag_name || cachedRepoMeta.version),
      publishedAt: String(relJson.published_at || cachedRepoMeta.publishedAt),
      stars: Number(repoJson.stargazers_count || cachedRepoMeta.stars),
      forks: Number(repoJson.forks_count || cachedRepoMeta.forks),
      license: String(repoJson.license?.spdx_id || "Apache-2.0"),
      defaultBranch: String(repoJson.default_branch || "main"),
      docsUrl: "https://mcp-toolbox.dev/",
      npmServerPkg: "@toolbox-sdk/server",
      npmSdkPkg: "@toolbox-sdk/core",
      pythonSdkPkg: "toolbox-core",
      goSdkPkg: "github.com/googleapis/mcp-toolbox-sdk-go",
      topics: Array.isArray(repoJson.topics) ? repoJson.topics.slice(0, 16) : cachedRepoMeta.topics,
      sourceMode: "LIVE_UPSTREAM",
      syncedAt: new Date().toISOString(),
      sovereignHash: "",
      enforcedBy: AUTHORIZED_SOVEREIGN_PRINCIPAL.email,
    };
    updated.sovereignHash = computeRepoHash(updated, customTools.length);
    cachedRepoMeta = updated;
    return cachedRepoMeta;
  } catch {
    cachedRepoMeta = {
      ...cachedRepoMeta,
      syncedAt: new Date().toISOString(),
      sovereignHash: computeRepoHash(cachedRepoMeta, customTools.length),
    };
    return cachedRepoMeta;
  }
}

export function generateToolsYamlDocument(): string {
  const lines: string[] = [
    "# MCP Toolbox for Databases (googleapis/mcp-toolbox) Configuration",
    `# Principal Enforced: ${AUTHORIZED_SOVEREIGN_PRINCIPAL.displayName} (${AUTHORIZED_SOVEREIGN_PRINCIPAL.email})`,
    "",
    "sources:",
  ];

  for (const src of DEFAULT_SOURCES) {
    lines.push(`  ${src.name}:`);
    lines.push(`    kind: ${src.kind}`);
    if (src.kind === "firestore" || src.kind === "bigquery" || src.kind === "spanner") {
      lines.push(`    project: ${src.hostOrProject}`);
      lines.push(`    database: ${src.databaseOrInstance}`);
    } else if (src.kind === "cloud-sql-postgres") {
      lines.push(`    project: neoxz-core-alpha-v16-pro`);
      lines.push(`    region: asia-southeast1`);
      lines.push(`    instance: ${src.databaseOrInstance}`);
      lines.push(`    database: ${src.databaseOrInstance}`);
    } else {
      lines.push(`    host: 127.0.0.1`);
      lines.push(`    port: 5432`);
      lines.push(`    database: ${src.databaseOrInstance}`);
    }
  }

  lines.push("");
  lines.push("tools:");
  for (const tool of customTools) {
    lines.push(`  ${tool.name}:`);
    lines.push(`    kind: ${tool.kind}`);
    lines.push(`    source: ${tool.source}`);
    lines.push(`    description: ${JSON.stringify(tool.description)}`);
    if (tool.parameters.length > 0) {
      lines.push(`    parameters:`);
      for (const p of tool.parameters) {
        lines.push(`      - name: ${p.name}`);
        lines.push(`        type: ${p.type}`);
        lines.push(`        description: ${JSON.stringify(p.description)}`);
      }
    }
    lines.push(`    statement: |`);
    lines.push(`      ${tool.statement}`);
  }

  const toolsets = buildToolsetsSummary();
  lines.push("");
  lines.push("toolsets:");
  for (const ts of toolsets) {
    lines.push(`  ${ts.name}:`);
    for (const tName of ts.tools) {
      lines.push(`    - ${tName}`);
    }
  }

  return lines.join("\n");
}

function buildToolsetsSummary(): Array<{ name: string; tools: string[] }> {
  const map = new Map<string, string[]>();
  for (const tool of customTools) {
    const arr = map.get(tool.toolset) || [];
    arr.push(tool.name);
    map.set(tool.toolset, arr);
  }
  return Array.from(map.entries()).map(([name, tools]) => ({ name, tools }));
}

export async function getMcpToolboxState(forceRefresh = false): Promise<McpToolboxStateResponse> {
  const repo = await syncGenAiToolboxRepo(forceRefresh);
  return {
    repo,
    sources: DEFAULT_SOURCES,
    tools: [...customTools],
    toolsets: buildToolsetsSummary(),
    toolsYaml: generateToolsYamlDocument(),
    collaborations: [...collaborationHistory],
  };
}

export function registerCustomMcpTool(input: {
  name: string;
  kind: string;
  source: string;
  toolset?: string;
  description: string;
  statement: string;
  parameters?: McpCustomTool["parameters"];
  readOnly?: boolean;
}): McpCustomTool {
  const cleanName = input.name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "-")
    .replace(/^-+|-+$/g, "");

  if (!cleanName) {
    throw new Error("Tool name must contain alphanumeric characters.");
  }

  const newTool: McpCustomTool = {
    id: `tool-custom-${Date.now().toString().slice(-6)}`,
    name: cleanName,
    kind: input.kind.trim() || "postgres-sql",
    source: input.source.trim() || DEFAULT_SOURCES[0].name,
    toolset: (input.toolset || "sovereign-custom").trim(),
    description: input.description.trim() || "Custom MCP Toolbox database query tool.",
    parameters: Array.isArray(input.parameters) ? input.parameters : [],
    statement: input.statement.trim(),
    authRequired: true,
    readOnly: input.readOnly !== false,
  };

  customTools.unshift(newTool);
  cachedRepoMeta = {
    ...cachedRepoMeta,
    sovereignHash: computeRepoHash(cachedRepoMeta, customTools.length),
  };
  return newTool;
}

export function executeMcpToolSimulation(
  toolName: string,
  suppliedParams: Record<string, string>
): McpToolExecutionResult {
  const tool = customTools.find((t) => t.name === toolName);
  if (!tool) {
    throw new Error(`MCP tool '${toolName}' not found in tools.yaml registry.`);
  }

  const boundParameters: Record<string, string | number | boolean> = {};
  for (const p of tool.parameters) {
    const raw = (suppliedParams?.[p.name] ?? p.defaultValue ?? "").trim();
    if (p.required && !raw) {
      throw new Error(`Missing required parameter '${p.name}' for tool '${tool.name}'.`);
    }
    if (p.type === "integer") {
      const parsed = Number.parseInt(raw || "0", 10);
      boundParameters[p.name] = Number.isFinite(parsed) ? parsed : 0;
    } else if (p.type === "float") {
      const parsed = Number.parseFloat(raw || "0");
      boundParameters[p.name] = Number.isFinite(parsed) ? parsed : 0;
    } else if (p.type === "boolean") {
      boundParameters[p.name] = raw === "true";
    } else {
      boundParameters[p.name] = raw;
    }
  }

  let evaluatedStatement = tool.statement;
  tool.parameters.forEach((p, idx) => {
    const val = boundParameters[p.name];
    const formatted = typeof val === "string" ? `'${val}'` : String(val);
    evaluatedStatement = evaluatedStatement
      .replace(new RegExp(`@${p.name}\\b`, "g"), formatted)
      .replace(new RegExp(`\\$${idx + 1}\\b`, "g"), formatted);
  });

  const sampleRows: Array<Record<string, unknown>> = [
    {
      source: tool.source,
      toolset: tool.toolset,
      principal: AUTHORIZED_SOVEREIGN_PRINCIPAL.email,
      status: "VERIFIED_NOMINAL",
      parameters: boundParameters,
      evaluatedAt: new Date().toISOString(),
    },
  ];

  return {
    executionId: `EXEC-MCP-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
    toolName: tool.name,
    source: tool.source,
    status: "SUCCESS",
    latencyMs: 14 + Math.floor(Math.random() * 19),
    otelTraceId: crypto.randomBytes(16).toString("hex"),
    otelSpanId: crypto.randomBytes(8).toString("hex"),
    evaluatedStatement,
    boundParameters,
    sampleRows,
    timestamp: new Date().toISOString(),
  };
}

export function buildPrebuiltMcpJson(kind: McpDatabaseKind): string {
  const envMap: Record<McpDatabaseKind, Record<string, string>> = {
    firestore: {
      FIRESTORE_PROJECT: "neoxz-core-alpha-v16-pro",
      FIRESTORE_DATABASE: "ai-studio-remixneoxzadmind-6b23a1b1-2c34-4d9c-87e3-4d0de311039e",
    },
    bigquery: {
      BIGQUERY_PROJECT: "neoxz-core-alpha-v16-pro",
    },
    "cloud-sql-postgres": {
      CLOUD_SQL_POSTGRES_PROJECT: "neoxz-core-alpha-v16-pro",
      CLOUD_SQL_POSTGRES_REGION: "asia-southeast1",
      CLOUD_SQL_POSTGRES_INSTANCE: "neoxz-sovereign-pg",
      CLOUD_SQL_POSTGRES_DATABASE: "neoxz_sovereign_ledger",
    },
    postgres: {
      POSTGRES_HOST: "127.0.0.1",
      POSTGRES_PORT: "5432",
      POSTGRES_DATABASE: "toolbox_db",
    },
    spanner: {
      SPANNER_PROJECT: "neoxz-core-alpha-v16-pro",
      SPANNER_INSTANCE: "neoxz-spanner-prod",
      SPANNER_DATABASE: "sovereign_db",
    },
    "alloydb-postgres": {
      ALLOYDB_POSTGRES_PROJECT: "neoxz-core-alpha-v16-pro",
      ALLOYDB_POSTGRES_REGION: "asia-southeast1",
      ALLOYDB_POSTGRES_CLUSTER: "neoxz-alloydb",
    },
    mysql: {
      MYSQL_HOST: "127.0.0.1",
      MYSQL_PORT: "3306",
      MYSQL_DATABASE: "toolbox_db",
    },
    redis: {
      REDIS_ADDRESSES: "127.0.0.1:6379",
    },
    mongodb: {
      MONGODB_URI: "mongodb://127.0.0.1:27017",
    },
    neo4j: {
      NEO4J_URI: "bolt://127.0.0.1:7687",
    },
  };

  const configObj = {
    mcpServers: {
      [`toolbox-${kind}`]: {
        command: "npx",
        args: ["-y", "@toolbox-sdk/server", `--prebuilt=${kind}`, "--stdio"],
        env: envMap[kind] || {},
      },
    },
  };
  return JSON.stringify(configObj, null, 2);
}

export function buildCollaborationFallback(
  prompt: string,
  targetDatabase: McpDatabaseKind
): McpCollaborationRecord {
  const slug =
    prompt
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 32) || "sovereign-query";

  const sourceName =
    DEFAULT_SOURCES.find((s) => s.kind === targetDatabase)?.name || `neoxz-${targetDatabase}`;
  const toolKind =
    targetDatabase === "firestore"
      ? "firestore-query-collection"
      : targetDatabase === "bigquery"
      ? "bigquery-sql"
      : "postgres-sql";

  const generatedYaml = [
    `kind: tool`,
    `name: ${slug}`,
    `type: ${toolKind}`,
    `source: ${sourceName}`,
    `description: ${JSON.stringify(prompt.trim())}`,
    `parameters:`,
    `  - name: principal_email`,
    `    type: string`,
    `    description: "Authorized Sovereign Principal identifier"`,
    `statement: |`,
    toolKind === "firestore-query-collection"
      ? `  collection('events').where('user', '==', @principal_email).limit(25)`
      : `  SELECT id, event_type, status, recorded_at FROM sovereign_audit_logs WHERE actor_email = $1 ORDER BY recorded_at DESC LIMIT 25;`,
  ].join("\n");

  const sdkSnippetTs = [
    `import { ToolboxClient } from "@toolbox-sdk/core";`,
    ``,
    `const client = new ToolboxClient("http://127.0.0.1:5000");`,
    `const tools = await client.loadToolset("sovereign-finance");`,
    `// Pass \`tools\` directly into Google ADK / Gemini 4 Hydrogen agent runtime`,
  ].join("\n");

  const record: McpCollaborationRecord = {
    id: `mcp-collab-${Date.now().toString().slice(-6)}`,
    prompt: prompt.trim(),
    targetDatabase,
    generatedYaml,
    sdkSnippetTs,
    securityNotes:
      "Parameterized inputs enforce zero raw-SQL string concatenation and require verified neilbalog07@gmail.com IAM identity.",
    model: "gemini-4-hydrogen (synthesized specification)",
    dssChecksum: crypto
      .createHash("sha256")
      .update(`${prompt}|${targetDatabase}|${Date.now()}`)
      .digest("hex")
      .slice(0, 32),
    timestamp: new Date().toISOString(),
  };

  collaborationHistory.unshift(record);
  if (collaborationHistory.length > 20) collaborationHistory.pop();
  return record;
}

export function recordCollaborationEntry(entry: McpCollaborationRecord): void {
  collaborationHistory.unshift(entry);
  if (collaborationHistory.length > 20) collaborationHistory.pop();
}
