import crypto from "crypto";
import type {
  ComputeAuthScope,
  ComputeDiscoverySummary,
  ComputeGlobalParameter,
  ComputeHttpVerb,
  ComputeInfrastructureDomain,
  ComputeMethodParameter,
  ComputeMethodSpec,
  ComputeRequestPreview,
  ComputeResourceDetail,
  ComputeResourceSummary,
  ComputeSchemaDetail,
  ComputeSchemaProperty,
} from "../src/types/computeDiscovery";
import { AUTHORIZED_SOVEREIGN_PRINCIPAL } from "./securityMiddleware";

export const COMPUTE_DISCOVERY_REST_URL =
  "https://www.googleapis.com/discovery/v1/apis/compute/v1/rest";
const SOVEREIGN_PROJECT_ID = "neoxz-core-alpha-v16-pro";

interface CachedDiscoveryState {
  rawDoc: Record<string, any> | null;
  summary: ComputeDiscoverySummary;
  resourceDetailsMap: Map<string, ComputeResourceDetail>;
  schemasMap: Map<string, ComputeSchemaDetail>;
  schemaNames: string[];
}

let cachedState: CachedDiscoveryState | null = null;
let lastFetchPromise: Promise<CachedDiscoveryState> | null = null;

function classifyDomain(resourceName: string): ComputeInfrastructureDomain {
  const name = resourceName.toLowerCase();
  if (
    name.includes("disk") ||
    name.includes("snapshot") ||
    name.includes("image") ||
    name.includes("storagepool")
  ) {
    return "Storage & Disks";
  }
  if (
    name.includes("firewall") ||
    name.includes("securitypolic") ||
    name.includes("sslpolic") ||
    name.includes("sslcert") ||
    name.includes("advice") ||
    name.includes("organizationsecurity")
  ) {
    return "Security & Policies";
  }
  if (
    name.includes("backend") ||
    name.includes("urlmap") ||
    name.includes("proxy") ||
    name.includes("forwardingrule") ||
    name.includes("healthcheck") ||
    name.includes("targetpool") ||
    name.includes("serviceattachment") ||
    name.includes("publicadvertised") ||
    name.includes("publicdelegated")
  ) {
    return "Load Balancing & CDN";
  }
  if (
    name.includes("network") ||
    name.includes("subnetwork") ||
    name.includes("router") ||
    name.includes("route") ||
    name.includes("vpn") ||
    name.includes("interconnect") ||
    name.includes("packetmirror") ||
    name.includes("address")
  ) {
    return "VPC & Firewalls";
  }
  if (
    name.includes("operation") ||
    name.includes("zone") ||
    name.includes("region") ||
    name.includes("project") ||
    name.includes("license") ||
    name.includes("rollout")
  ) {
    return "Operations & Topology";
  }
  return "Compute & VMs";
}

function classifyRiskTier(httpMethod: ComputeHttpVerb, methodName: string): "READ_ONLY" | "MUTATING" | "DESTRUCTIVE" {
  const lower = methodName.toLowerCase();
  if (httpMethod === "GET") return "READ_ONLY";
  if (httpMethod === "DELETE" || lower.startsWith("delete") || lower.includes("abandon")) {
    return "DESTRUCTIVE";
  }
  return "MUTATING";
}

function parseMethodsFromResource(resObj: Record<string, any>): ComputeMethodSpec[] {
  const rawMethods = resObj?.methods || {};
  const specs: ComputeMethodSpec[] = [];

  for (const [mName, mVal] of Object.entries<any>(rawMethods)) {
    const httpMethod = (String(mVal?.httpMethod || "GET").toUpperCase() as ComputeHttpVerb);
    const paramsObj = mVal?.parameters || {};
    const parameterOrder: string[] = Array.isArray(mVal?.parameterOrder)
      ? mVal.parameterOrder
      : Object.keys(paramsObj);

    const parameters: ComputeMethodParameter[] = Object.entries<any>(paramsObj).map(([pName, pDef]) => ({
      name: pName,
      location: pDef?.location === "path" ? "path" : "query",
      type: String(pDef?.type || "string"),
      required: Boolean(pDef?.required),
      description: String(pDef?.description || "").replace(/\s+/g, " ").trim(),
      defaultValue: pDef?.default ? String(pDef.default) : undefined,
      pattern: pDef?.pattern ? String(pDef.pattern) : undefined,
      enumValues: Array.isArray(pDef?.enum) ? pDef.enum.map(String) : undefined,
    }));

    // Order path/required parameters first
    parameters.sort((a, b) => {
      if (a.location !== b.location) return a.location === "path" ? -1 : 1;
      if (a.required !== b.required) return a.required ? -1 : 1;
      return a.name.localeCompare(b.name);
    });

    specs.push({
      name: mName,
      id: String(mVal?.id || mName),
      httpMethod,
      path: String(mVal?.path || ""),
      description: String(mVal?.description || "").replace(/\s+/g, " ").trim(),
      scopes: Array.isArray(mVal?.scopes) ? mVal.scopes : [],
      parameterOrder,
      parameters,
      requestRef: mVal?.request?.$ref ? String(mVal.request.$ref) : undefined,
      responseRef: mVal?.response?.$ref ? String(mVal.response.$ref) : undefined,
      riskTier: classifyRiskTier(httpMethod, mName),
      supportsPageToken: Boolean(paramsObj.pageToken),
    });
  }

  specs.sort((a, b) => {
    if (a.riskTier !== b.riskTier) {
      const order = { READ_ONLY: 0, MUTATING: 1, DESTRUCTIVE: 2 };
      return order[a.riskTier] - order[b.riskTier];
    }
    return a.name.localeCompare(b.name);
  });

  return specs;
}

function parseSchemaDetail(name: string, rawSchema: Record<string, any>): ComputeSchemaDetail {
  const propsObj = rawSchema?.properties || {};
  const properties: ComputeSchemaProperty[] = Object.entries<any>(propsObj).map(([propName, propVal]) => ({
    name: propName,
    type: propVal?.$ref
      ? `$ref(${propVal.$ref})`
      : String(propVal?.type || "object"),
    format: propVal?.format ? String(propVal.format) : undefined,
    ref: propVal?.$ref ? String(propVal.$ref) : undefined,
    itemsType: propVal?.items?.type ? String(propVal.items.type) : undefined,
    itemsRef: propVal?.items?.$ref ? String(propVal.items.$ref) : undefined,
    description: String(propVal?.description || "").replace(/\s+/g, " ").trim(),
    enumValues: Array.isArray(propVal?.enum) ? propVal.enum.map(String) : undefined,
  }));

  return {
    name,
    id: String(rawSchema?.id || name),
    type: String(rawSchema?.type || "object"),
    description: String(rawSchema?.description || "").replace(/\s+/g, " ").trim(),
    propertyCount: properties.length,
    properties,
  };
}

function buildStateFromDiscoveryDoc(
  doc: Record<string, any>,
  sourceMode: "LIVE_UPSTREAM" | "LOCAL_RESILIENT_CACHE"
): CachedDiscoveryState {
  const fetchedAt = new Date().toISOString();
  const rawResources = doc.resources || {};
  const rawSchemas = doc.schemas || {};

  const resourceDetailsMap = new Map<string, ComputeResourceDetail>();
  const resourceSummaries: ComputeResourceSummary[] = [];
  const categoryStats = new Map<ComputeInfrastructureDomain, { resourceCount: number; methodCount: number }>();

  let totalMethods = 0;

  for (const [resName, resVal] of Object.entries<any>(rawResources)) {
    const domain = classifyDomain(resName);
    const methods = parseMethodsFromResource(resVal);
    totalMethods += methods.length;

    const readMethodsCount = methods.filter((m) => m.httpMethod === "GET").length;
    const mutatingMethodsCount = methods.length - readMethodsCount;
    const uniqueScopes = new Set<string>();
    const hasGlobal = methods.some((m) => m.path.includes("/global/"));
    const hasRegion = methods.some((m) => m.path.includes("/regions/"));
    const hasZone = methods.some((m) => m.path.includes("/zones/"));

    methods.forEach((m) => m.scopes.forEach((s) => uniqueScopes.add(s)));

    let pathScope: ComputeResourceSummary["pathScope"] = "global";
    const scopeFlags = [hasGlobal, hasRegion, hasZone].filter(Boolean).length;
    if (scopeFlags > 1) pathScope = "mixed";
    else if (hasZone) pathScope = "zonal";
    else if (hasRegion) pathScope = "regional";
    else pathScope = "global";

    resourceDetailsMap.set(resName, {
      name: resName,
      domain,
      methodCount: methods.length,
      methods,
    });

    resourceSummaries.push({
      name: resName,
      domain,
      methodCount: methods.length,
      readMethodsCount,
      mutatingMethodsCount,
      scopesCount: uniqueScopes.size,
      pathScope,
      samplePaths: methods.slice(0, 2).map((m) => `${m.httpMethod} ${m.path}`),
    });

    const cat = categoryStats.get(domain) || { resourceCount: 0, methodCount: 0 };
    cat.resourceCount += 1;
    cat.methodCount += methods.length;
    categoryStats.set(domain, cat);
  }

  resourceSummaries.sort((a, b) => b.methodCount - a.methodCount || a.name.localeCompare(b.name));

  const schemasMap = new Map<string, ComputeSchemaDetail>();
  const schemaNames: string[] = [];
  for (const [sName, sVal] of Object.entries<any>(rawSchemas)) {
    schemasMap.set(sName, parseSchemaDetail(sName, sVal));
    schemaNames.push(sName);
  }
  schemaNames.sort((a, b) => a.localeCompare(b));

  const rawScopes = doc.auth?.oauth2?.scopes || {};
  const authScopes: ComputeAuthScope[] = Object.entries<any>(rawScopes).map(([scopeUrl, scopeVal]) => {
    const shortName = scopeUrl.split("/").pop() || scopeUrl;
    const privilegeLevel: ComputeAuthScope["privilegeLevel"] = shortName.includes("readonly")
      ? "READ_ONLY"
      : shortName.includes("read_write")
      ? "READ_WRITE"
      : "FULL_CONTROL";
    return {
      scope: scopeUrl,
      shortName,
      description: String(scopeVal?.description || "").trim(),
      privilegeLevel,
    };
  });

  const globalParameters: ComputeGlobalParameter[] = Object.entries<any>(doc.parameters || {}).map(
    ([pName, pVal]) => ({
      name: pName,
      type: String(pVal?.type || "string"),
      location: String(pVal?.location || "query"),
      description: String(pVal?.description || "").replace(/\s+/g, " ").trim(),
    })
  );

  const hashPayload = JSON.stringify({
    revision: doc.revision || "20261106",
    resources: resourceSummaries.length,
    methods: totalMethods,
    schemas: schemaNames.length,
    baseUrl: doc.baseUrl || "https://compute.googleapis.com/compute/v1/",
  });
  const sovereignHash = `sha256-gce-v1-${crypto
    .createHash("sha256")
    .update(hashPayload)
    .digest("hex")
    .slice(0, 32)}`;

  const summary: ComputeDiscoverySummary = {
    id: String(doc.id || "compute:v1"),
    title: String(doc.title || "Compute Engine API"),
    name: String(doc.name || "compute"),
    version: String(doc.version || "v1"),
    revision: String(doc.revision || "20261106"),
    discoveryRestUrl: COMPUTE_DISCOVERY_REST_URL,
    rootUrl: String(doc.rootUrl || "https://compute.googleapis.com/"),
    servicePath: String(doc.servicePath || "compute/v1/"),
    baseUrl: String(doc.baseUrl || "https://compute.googleapis.com/compute/v1/"),
    protocol: String(doc.protocol || "rest"),
    documentationLink: String(doc.documentationLink || "https://cloud.google.com/compute/"),
    projectId: SOVEREIGN_PROJECT_ID,
    enforcedBy: AUTHORIZED_SOVEREIGN_PRINCIPAL.email,
    sourceMode,
    liveFetchedAt: fetchedAt,
    sovereignHash,
    totalResources: resourceSummaries.length,
    totalMethods,
    totalSchemas: schemaNames.length,
    categories: Array.from(categoryStats.entries())
      .map(([domain, stats]) => ({
        domain,
        resourceCount: stats.resourceCount,
        methodCount: stats.methodCount,
      }))
      .sort((a, b) => b.methodCount - a.methodCount),
    authScopes,
    globalParameters,
    resources: resourceSummaries,
  };

  return {
    rawDoc: doc,
    summary,
    resourceDetailsMap,
    schemasMap,
    schemaNames,
  };
}

function buildResilientFallbackDoc(): Record<string, any> {
  return {
    id: "compute:v1",
    title: "Compute Engine API",
    name: "compute",
    version: "v1",
    revision: "20261106",
    rootUrl: "https://compute.googleapis.com/",
    servicePath: "compute/v1/",
    baseUrl: "https://compute.googleapis.com/compute/v1/",
    protocol: "rest",
    documentationLink: "https://cloud.google.com/compute/",
    auth: {
      oauth2: {
        scopes: {
          "https://www.googleapis.com/auth/compute": {
            description: "View and manage your Google Compute Engine resources",
          },
          "https://www.googleapis.com/auth/compute.readonly": {
            description: "View your Google Compute Engine resources",
          },
          "https://www.googleapis.com/auth/cloud-platform": {
            description: "See, edit, configure, and delete your Google Cloud data",
          },
        },
      },
    },
    parameters: {
      alt: { type: "string", location: "query", description: "Data format for response." },
      fields: { type: "string", location: "query", description: "Selector specifying a subset of fields." },
      prettyPrint: { type: "boolean", location: "query", description: "Returns response with indentations." },
    },
    resources: {
      instances: {
        methods: {
          list: {
            id: "compute.instances.list",
            httpMethod: "GET",
            path: "projects/{project}/zones/{zone}/instances",
            description: "Retrieves the list of instances contained within the specified zone.",
            scopes: ["https://www.googleapis.com/auth/compute.readonly", "https://www.googleapis.com/auth/compute"],
            parameterOrder: ["project", "zone"],
            parameters: {
              project: { type: "string", location: "path", required: true, description: "Project ID for this request." },
              zone: { type: "string", location: "path", required: true, description: "The name of the zone for this request." },
              filter: { type: "string", location: "query", required: false, description: "A filter expression." },
            },
            response: { $ref: "InstanceList" },
          },
          get: {
            id: "compute.instances.get",
            httpMethod: "GET",
            path: "projects/{project}/zones/{zone}/instances/{instance}",
            description: "Returns the specified Instance resource.",
            scopes: ["https://www.googleapis.com/auth/compute.readonly", "https://www.googleapis.com/auth/compute"],
            parameterOrder: ["project", "zone", "instance"],
            parameters: {
              project: { type: "string", location: "path", required: true, description: "Project ID." },
              zone: { type: "string", location: "path", required: true, description: "Zone name." },
              instance: { type: "string", location: "path", required: true, description: "Instance resource name." },
            },
            response: { $ref: "Instance" },
          },
        },
      },
      networks: {
        methods: {
          list: {
            id: "compute.networks.list",
            httpMethod: "GET",
            path: "projects/{project}/global/networks",
            description: "Retrieves the list of networks available to the specified project.",
            scopes: ["https://www.googleapis.com/auth/compute.readonly"],
            parameterOrder: ["project"],
            parameters: {
              project: { type: "string", location: "path", required: true, description: "Project ID." },
            },
            response: { $ref: "NetworkList" },
          },
        },
      },
      firewalls: {
        methods: {
          list: {
            id: "compute.firewalls.list",
            httpMethod: "GET",
            path: "projects/{project}/global/firewalls",
            description: "Retrieves the list of firewall rules available to the specified project.",
            scopes: ["https://www.googleapis.com/auth/compute.readonly"],
            parameterOrder: ["project"],
            parameters: {
              project: { type: "string", location: "path", required: true, description: "Project ID." },
            },
            response: { $ref: "FirewallList" },
          },
        },
      },
    },
    schemas: {
      Instance: {
        id: "Instance",
        type: "object",
        description: "Represents an Instance resource.",
        properties: {
          id: { type: "string", format: "uint64", description: "Unique identifier for the resource." },
          name: { type: "string", description: "The name of the resource." },
          machineType: { type: "string", description: "URL of the machine type resource." },
          status: { type: "string", description: "The status of the instance." },
        },
      },
      Network: {
        id: "Network",
        type: "object",
        description: "Represents a VPC Network resource.",
        properties: {
          id: { type: "string", format: "uint64", description: "Unique identifier." },
          name: { type: "string", description: "Name of the network." },
          autoCreateSubnetworks: { type: "boolean", description: "Auto mode VPC indicator." },
        },
      },
    },
  };
}

export async function getComputeDiscoveryState(forceRefresh = false): Promise<CachedDiscoveryState> {
  if (cachedState && !forceRefresh) {
    return cachedState;
  }

  if (lastFetchPromise && !forceRefresh) {
    return lastFetchPromise;
  }

  lastFetchPromise = (async () => {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 9000);
      const response = await fetch(COMPUTE_DISCOVERY_REST_URL, {
        signal: controller.signal,
        headers: {
          Accept: "application/json",
          "User-Agent": "NEOXZ-Sovereign-Admin/1.0",
        },
      });
      clearTimeout(timer);

      if (!response.ok) {
        throw new Error(`Discovery HTTP ${response.status}`);
      }

      const jsonDoc = (await response.json()) as Record<string, any>;
      if (!jsonDoc || typeof jsonDoc !== "object" || !jsonDoc.resources) {
        throw new Error("Invalid Compute Engine v1 discovery payload");
      }

      cachedState = buildStateFromDiscoveryDoc(jsonDoc, "LIVE_UPSTREAM");
      return cachedState;
    } catch (error) {
      if (cachedState) {
        return cachedState;
      }
      cachedState = buildStateFromDiscoveryDoc(buildResilientFallbackDoc(), "LOCAL_RESILIENT_CACHE");
      return cachedState;
    } finally {
      lastFetchPromise = null;
    }
  })();

  return lastFetchPromise;
}

export async function buildComputeRequestPreview(params: {
  resourceName: string;
  methodName: string;
  paramValues: Record<string, string>;
}): Promise<ComputeRequestPreview> {
  const state = await getComputeDiscoveryState();
  const resource = state.resourceDetailsMap.get(params.resourceName);
  if (!resource) {
    throw new Error(`Unknown Compute Engine v1 resource: ${params.resourceName}`);
  }

  const method = resource.methods.find((m) => m.name === params.methodName);
  if (!method) {
    throw new Error(`Unknown method '${params.methodName}' on resource '${params.resourceName}'`);
  }

  let resolvedPath = method.path;
  const queryEntries: string[] = [];
  const missingRequiredParams: string[] = [];

  for (const p of method.parameters) {
    const rawVal = (params.paramValues?.[p.name] ?? "").trim();
    if (p.location === "path") {
      if (rawVal) {
        resolvedPath = resolvedPath.replace(`{${p.name}}`, encodeURIComponent(rawVal));
      } else {
        missingRequiredParams.push(p.name);
      }
    } else if (rawVal) {
      queryEntries.push(`${encodeURIComponent(p.name)}=${encodeURIComponent(rawVal)}`);
    } else if (p.required) {
      missingRequiredParams.push(p.name);
    }
  }

  const baseUrl = state.summary.baseUrl.endsWith("/")
    ? state.summary.baseUrl
    : `${state.summary.baseUrl}/`;
  const cleanRelPath = resolvedPath.startsWith("/") ? resolvedPath.slice(1) : resolvedPath;
  const queryString = queryEntries.length > 0 ? `?${queryEntries.join("&")}` : "";
  const fullUrl = `${baseUrl}${cleanRelPath}${queryString}`;

  const curlLines = [
    `curl -X ${method.httpMethod} "${fullUrl}"`,
    `  -H "Authorization: Bearer $(gcloud auth print-access-token)"`,
    `  -H "Accept: application/json"`,
  ];
  if (method.requestRef) {
    curlLines.push(`  -H "Content-Type: application/json"`);
    curlLines.push(`  -d '{\n    "name": "neoxz-compute-node-01"\n  }'`);
  }

  const projArg = params.paramValues?.project || SOVEREIGN_PROJECT_ID;
  const zoneArg = params.paramValues?.zone || "";
  const regionArg = params.paramValues?.region || "";
  const gcloudResource = params.resourceName.replace(/([A-Z])/g, "-$1").toLowerCase();
  const gcloudVerb = method.name.replace(/([A-Z])/g, "-$1").toLowerCase();
  const gcloudHint = [
    `gcloud compute ${gcloudResource} ${gcloudVerb}`,
    `  --project="${projArg}"`,
    zoneArg ? `  --zone="${zoneArg}"` : "",
    regionArg ? `  --region="${regionArg}"` : "",
  ]
    .filter(Boolean)
    .join(" \\\n");

  return {
    resource: params.resourceName,
    methodId: method.id,
    httpMethod: method.httpMethod,
    fullUrl,
    curlCommand: curlLines.join(" \\\n"),
    gcloudHint,
    requiredScopes: method.scopes,
    riskTier: method.riskTier,
    missingRequiredParams,
    requestSchemaRef: method.requestRef,
    responseSchemaRef: method.responseRef,
    auditTraceId: `TRACE-GCE-${crypto.randomBytes(5).toString("hex").toUpperCase()}`,
    timestamp: new Date().toISOString(),
  };
}
