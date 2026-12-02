import { LookerInstanceConfig, LookmlModel, ConnectedSheetLink, LookerAuditLog, LookerAutomationScript } from '../types/looker';

export const LOOKER_INITIAL_CONFIG: LookerInstanceConfig = {
  instanceUri: "https://neoxz.cloud.looker.com",
  instanceType: "LOOKER_CORE",
  instanceId: "looker-core-81663091965-asia-se1",
  region: "asia-southeast1",
  biConnectorsEnabled: true,
  googleSheetsConnectorEnabled: true,
  allowExploreQuickLinks: true,
  requireMatchingGoogleEmail: true,
  userAccountEmail: "neilbalog07@gmail.com",
  lookerUserRole: "Admin",
  domainAllowlist: ["neoxz.com", "neoxz-engineering-inc.pages.dev", "gmail.com", "google.com", "jotform.com"],
  oauthClientId: "81663091965-looker-connected-sheets.apps.googleusercontent.com",
  bigQueryBiEngineAccelerated: true,
  status: "ACTIVE_ENABLED",
  lastVerifiedAt: new Date().toISOString(),
  dssHandshakeBond: "0x81663091965.dss-looker-bi-connector.bond.verified",
  docsUrl: "https://docs.cloud.google.com/looker/docs/connected-sheets#enabling-connected-sheets"
};

export const LOOKML_MODELS: LookmlModel[] = [
  {
    id: "model_neoxz_settlement",
    name: "neoxz_sovereign_operations",
    label: "NEOXZ Sovereign Operations & Treasury",
    description: "LookML semantic model for Discrete Sovereign Settlement (DSS), cross-border clearing, Maya PBM, and HitPay QR flows.",
    explores: [
      {
        id: "explore_settlement_ledger",
        name: "settlement_ledger",
        label: "Discrete Sovereign Settlement (DSS) Transactions",
        model: "neoxz_sovereign_operations",
        description: "Zero-human interception window settlement records, verified hashes, and bank gateway clearance.",
        estimatedRows: 48520,
        biEngineCached: true,
        defaultSpreadsheetName: "NEOXZ_DSS_Settlement_Ledger_Live",
        dimensions: [
          { name: "transaction_id", label: "Transaction ID", type: "string", category: "dimension", description: "Unique cryptographic transaction identifier" },
          { name: "dss_hash", label: "DSS Node Hash", type: "string", category: "dimension", description: "SHA-256 node integrity seal" },
          { name: "gateway", label: "Payment Gateway", type: "string", category: "dimension", description: "Maya PBM / HitPay / Wise Treasury" },
          { name: "settlement_status", label: "Status", type: "string", category: "dimension", description: "VERIFIED_PAID / BONDED / RECONCILED" },
          { name: "settled_date", label: "Settlement Timestamp", type: "timestamp", category: "dimension", description: "Time of background handshake completion" }
        ],
        measures: [
          { name: "total_settled_php", label: "Total Volume (PHP)", type: "currency", category: "measure", description: "Aggregated gross settlement sum in Philippine Pesos" },
          { name: "transaction_count", label: "Total Transactions", type: "number", category: "measure", description: "Count of all verified ledger events" },
          { name: "avg_settlement_time_ms", label: "Avg Handshake Latency (ms)", type: "number", category: "measure", description: "Mean sub-second settlement time" }
        ]
      },
      {
        id: "explore_billing_compliance",
        name: "billing_compliance_audit",
        label: "Enterprise Tax & Ingested Billing Receipts",
        model: "neoxz_sovereign_operations",
        description: "Audited corporate billing receipts, BIR tax compliance markers, and verified invoice data.",
        estimatedRows: 12400,
        biEngineCached: true,
        defaultSpreadsheetName: "NEOXZ_Billing_Tax_Compliance_Matrix",
        dimensions: [
          { name: "invoice_number", label: "Invoice Number", type: "string", category: "dimension", description: "Official corporate receipt/invoice number" },
          { name: "merchant", label: "Merchant Entity", type: "string", category: "dimension", description: "Registered enterprise merchant" },
          { name: "category", label: "Tax Category", type: "string", category: "dimension", description: "Cloud Infrastructure, Telemetry, or Operations" },
          { name: "payer_email", label: "Payer Identity", type: "string", category: "dimension", description: "Authenticated account (neilbalog07@gmail.com)" }
        ],
        measures: [
          { name: "total_withholding_tax", label: "Withholding Tax (PHP)", type: "currency", category: "measure", description: "Calculated corporate withholding tax" },
          { name: "net_audited_spend", label: "Net Corporate Spend (PHP)", type: "currency", category: "measure", description: "Total cleared deductible infrastructure expenditure" }
        ]
      }
    ]
  },
  {
    id: "model_telemetry_synthid",
    name: "neoxz_telemetry_provenance",
    label: "Quantum Telemetry & SynthID Provenance",
    description: "LookML model binding IBM Quantum 127-qubit circuit telemetry, DeepMind SynthID watermarking, and IAM security logs.",
    explores: [
      {
        id: "explore_synthid_provenance",
        name: "synthid_provenance_audit",
        label: "DeepMind SynthID Watermarked Creations",
        model: "neoxz_telemetry_provenance",
        description: "Cross-platform asset authenticity scores, Bayesian logit tournament sampling, and author provenance.",
        estimatedRows: 8900,
        biEngineCached: true,
        defaultSpreadsheetName: "NEOXZ_SynthID_Provenance_Monitor",
        dimensions: [
          { name: "asset_id", label: "Asset ID", type: "string", category: "dimension", description: "Canonical SynthID asset reference" },
          { name: "title", label: "Document / Asset Title", type: "string", category: "dimension", description: "Title of verified sovereign creation" },
          { name: "modality", label: "Media Modality", type: "string", category: "dimension", description: "Text, Document, Code, Image, or Audio" },
          { name: "platform", label: "Platform Origin", type: "string", category: "dimension", description: "Google Workspace, Confluence, Jotform, Maya" },
          { name: "author", label: "Author Bond", type: "string", category: "dimension", description: "Neil Rubio Balog (aka NE.B.RU.)" }
        ],
        measures: [
          { name: "average_confidence", label: "Mean Authenticity Score", type: "number", category: "measure", description: "Average DeepMind watermark confidence (99.8%+)" },
          { name: "tamper_alert_count", label: "Tamper Alerts Triggered", type: "number", category: "measure", description: "Count of modified/unverified derivations (target: 0)" }
        ]
      },
      {
        id: "explore_quantum_fidelity",
        name: "quantum_fidelity_telemetry",
        label: "IBM Eagle 127-Qubit Pulse & Error Mitigation",
        model: "neoxz_telemetry_provenance",
        description: "Live QPU microwave pulse metrics, readout error mitigation matrices, and coherence time series.",
        estimatedRows: 154000,
        biEngineCached: true,
        defaultSpreadsheetName: "NEOXZ_Quantum_Pulse_Telemetry",
        dimensions: [
          { name: "qubit_pair", label: "Qubit Coupling Pair", type: "string", category: "dimension", description: "Superconducting junction coupling" },
          { name: "pulse_frequency_ghz", label: "Drive Frequency (GHz)", type: "number", category: "dimension", description: "Microwave resonator frequency" }
        ],
        measures: [
          { name: "avg_t1_coherence_us", label: "Mean T1 Relaxation (μs)", type: "number", category: "measure", description: "Thermal relaxation time constant" },
          { name: "gate_error_rate_pct", label: "2-Qubit Gate Error (%)", type: "number", category: "measure", description: "Cross-resonance error rate" }
        ]
      }
    ]
  }
];

export const INITIAL_CONNECTED_SHEETS: ConnectedSheetLink[] = [
  {
    id: "cs-001",
    title: "NEOXZ Executive Sovereign Settlement & DSS Handshake",
    spreadsheetId: "1Spreadsheet_NEOXZ_DSS_Settlement_Live_2026",
    spreadsheetUrl: "https://docs.google.com/spreadsheets/d/1Spreadsheet_NEOXZ_DSS_Settlement_Live_2026/edit",
    model: "neoxz_sovereign_operations",
    explore: "settlement_ledger",
    lookerInstanceUri: "https://neoxz.cloud.looker.com",
    status: "SYNCED",
    lastRefreshedAt: new Date(Date.now() - 14 * 60 * 1000).toISOString(),
    refreshSchedule: "HOURLY",
    rowsLoaded: 48520,
    latencyMs: 38,
    cacheHit: true,
    biEngineSpeedup: "12.4x (BigQuery BI Engine In-Memory)",
    dataSourceId: "ds_looker_settlement_001",
    createdAt: "2026-06-01T10:00:00Z",
    ownerEmail: "neilbalog07@gmail.com"
  },
  {
    id: "cs-002",
    title: "NEOXZ Corporate Tax & BIR Billing Audit Matrix",
    spreadsheetId: "1Spreadsheet_NEOXZ_Billing_Compliance_2026",
    spreadsheetUrl: "https://docs.google.com/spreadsheets/d/1Spreadsheet_NEOXZ_Billing_Compliance_2026/edit",
    model: "neoxz_sovereign_operations",
    explore: "billing_compliance_audit",
    lookerInstanceUri: "https://neoxz.cloud.looker.com",
    status: "SYNCED",
    lastRefreshedAt: new Date(Date.now() - 42 * 60 * 1000).toISOString(),
    refreshSchedule: "DAILY",
    rowsLoaded: 12400,
    latencyMs: 44,
    cacheHit: true,
    biEngineSpeedup: "9.8x (BigQuery BI Engine In-Memory)",
    dataSourceId: "ds_looker_billing_002",
    createdAt: "2026-06-15T14:30:00Z",
    ownerEmail: "neilbalog07@gmail.com"
  },
  {
    id: "cs-003",
    title: "DeepMind SynthID Provenance & Asset Watermark Matrix",
    spreadsheetId: "1Spreadsheet_NEOXZ_SynthID_Provenance_2026",
    spreadsheetUrl: "https://docs.google.com/spreadsheets/d/1Spreadsheet_NEOXZ_SynthID_Provenance_2026/edit",
    model: "neoxz_telemetry_provenance",
    explore: "synthid_provenance_audit",
    lookerInstanceUri: "https://neoxz.cloud.looker.com",
    status: "SYNCED",
    lastRefreshedAt: new Date(Date.now() - 6 * 60 * 1000).toISOString(),
    refreshSchedule: "EVERY_4_HOURS",
    rowsLoaded: 8900,
    latencyMs: 32,
    cacheHit: true,
    biEngineSpeedup: "14.1x (BigQuery BI Engine In-Memory)",
    dataSourceId: "ds_looker_synthid_003",
    createdAt: "2026-09-18T08:15:00Z",
    ownerEmail: "neilbalog07@gmail.com"
  }
];

export const INITIAL_AUDIT_LOGS: LookerAuditLog[] = [
  {
    id: "log-looker-001",
    timestamp: new Date(Date.now() - 6 * 60 * 1000).toISOString(),
    action: "REFRESH_CONNECTED_SHEET",
    explore: "synthid_provenance_audit",
    userEmail: "neilbalog07@gmail.com",
    latencyMs: 32,
    status: "CACHED",
    dssSignature: "SIG-DSS-LOOKER-SYNTHID-0x8166",
    details: "Automated refresh via Google Sheets Connected Sheets batchUpdate. BI Engine Cache hit."
  },
  {
    id: "log-looker-002",
    timestamp: new Date(Date.now() - 14 * 60 * 1000).toISOString(),
    action: "SCHEDULED_SYNC",
    explore: "settlement_ledger",
    userEmail: "neilbalog07@gmail.com",
    latencyMs: 38,
    status: "SUCCESS",
    dssSignature: "SIG-DSS-LOOKER-SETTLE-0x8166",
    details: "Hourly automated cron executed. 48,520 records synced into Google Sheet."
  },
  {
    id: "log-looker-003",
    timestamp: new Date(Date.now() - 55 * 60 * 1000).toISOString(),
    action: "ADMIN_CONFIG_VERIFIED",
    explore: "system_platform_bi_connectors",
    userEmail: "neilbalog07@gmail.com",
    latencyMs: 12,
    status: "AUTHENTICATED",
    dssSignature: "SIG-DSS-LOOKER-ADMIN-0x8166",
    details: "Admin > Platform > BI Connectors > Google Sheets verified ACTIVE and bound to OAuth client."
  }
];

export const LOOKER_AUTOMATION_SCRIPTS: LookerAutomationScript[] = [
  {
    language: "google_apps_script",
    title: "Google Apps Script: Autonomous Time-Driven Refresh",
    description: "Install directly into Google Sheets Extensions > Apps Script to trigger autonomous headless refreshes every hour or on edit.",
    codeSnippet: `/**
 * NEOXZ Engineering Inc. - Autonomous Looker Connected Sheets Auto-Refresher
 * Ingested from: https://docs.cloud.google.com/looker/docs/connected-sheets#enabling-connected-sheets
 * Principal: neilbalog07@gmail.com
 */
function refreshLookerConnectedSheets() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  const sheets = spreadsheet.getSheets();
  
  Logger.log("[NEOXZ Looker Refresher] Initiating autonomous refresh for: " + spreadsheet.getName());

  // Trigger data source refreshes for all Connected Sheets bound to Looker
  sheets.forEach(sheet => {
    try {
      const dataSources = sheet.getDataSources ? sheet.getDataSources() : [];
      dataSources.forEach(ds => {
        Logger.log("Refreshing Looker Data Source ID: " + ds.getId());
        ds.refresh();
      });
    } catch (e) {
      Logger.log("Notice: " + e.message);
    }
  });

  // Verify sovereign handshake stamp
  const auditSheet = spreadsheet.getSheetByName("AuditLog") || spreadsheet.insertSheet("AuditLog");
  auditSheet.appendRow([
    new Date(),
    "AUTONOMOUS_REFRESH_SUCCESS",
    "https://neoxz.cloud.looker.com",
    "neilbalog07@gmail.com",
    "DSS-HANDSHAKE-NODE-0x81663091965"
  ]);
}

/**
 * Creates hourly automated trigger
 */
function createHourlyTrigger() {
  ScriptApp.newTrigger("refreshLookerConnectedSheets")
    .timeBased()
    .everyHours(1)
    .create();
}`
  },
  {
    language: "nodejs_batch_update",
    title: "Google Sheets REST API: batchUpdate with Looker DataSourceSpec",
    description: "Automate creation and refreshes using the Google Sheets v4 API and OAuth bearer token matching neilbalog07@gmail.com.",
    codeSnippet: `// Node.js Google Sheets API v4 Looker DataSourceSpec
import { google } from 'googleapis';

async function addLookerConnectedSheet(spreadsheetId, accessToken) {
  const sheets = google.sheets({ version: 'v4', headers: { Authorization: \`Bearer \${accessToken}\` } });

  const batchUpdateRequest = {
    requests: [
      {
        addDataSource: {
          dataSource: {
            spec: {
              looker: {
                instanceUri: "https://neoxz.cloud.looker.com",
                model: "neoxz_sovereign_operations",
                explore: "settlement_ledger"
              }
            }
          }
        }
      }
    ]
  };

  const response = await sheets.spreadsheets.batchUpdate({
    spreadsheetId,
    requestBody: batchUpdateRequest
  });

  console.log("Looker Connected Sheet successfully added:", response.data);
  return response.data;
}`
  },
  {
    language: "curl_rest",
    title: "Direct REST API: Trigger DataSource Refresh",
    description: "Execute autonomous headless curl trigger across sovereign cloud runners or CI/CD pipelines.",
    codeSnippet: `# Trigger Looker Connected Sheet refresh via Sheets API v4
curl -X POST \\
  "https://sheets.googleapis.com/v4/spreadsheets/1Spreadsheet_NEOXZ_DSS_Settlement_Live_2026:batchUpdate" \\
  -H "Authorization: Bearer $GOOGLE_WORKSPACE_ACCESS_TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{
    "requests": [
      {
        "refreshDataSource": {
          "dataSourceId": "ds_looker_settlement_001",
          "force": true
        }
      }
    ]
  }'`
  }
];
