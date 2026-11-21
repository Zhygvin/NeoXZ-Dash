import { QoderConfig, QoderSession } from '../types/qoder';

export const INITIAL_QODER_CONFIG: QoderConfig = {
  skillName: "qoder-cloud-agents",
  scope: "global",
  installPath: "/skills/qoder-cloud-agents",
  loadStatus: "LOADED",
  mcpEndpoint: "https://mcp.qoder.com/api/v1/mcp/servers/qca",
  managedHttpBase: "https://api.qoder.com/api/v1/cloud",
  forwardHttpBase: "https://api.qoder.com/api/v1/forward",
  openapiBase: "https://openapi.qoder.sh",
  patSettingsUrl: "https://qoder.com/cloud/pat-keys",
  registeredUser: "neilbalog07@gmail.com",
  region: "Global",
  environment: "production",
  integrateAsyncActive: true,
  lastSyncAt: new Date().toISOString()
};

export const INITIAL_QODER_SESSIONS: QoderSession[] = [
  {
    id: "sess_qoder_async_001",
    title: "NEOXZ Sovereign Autonomous Deployment Orchestration",
    workflow: "IntegrateAsync",
    status: "COMPLETED",
    model: "claude-3-5-sonnet-20241022",
    identityId: "identity_neilbalog07",
    environmentId: "env_neoxz_sovereign_mesh",
    createdAt: new Date(Date.now() - 36 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 32 * 60 * 1000).toISOString(),
    stopReason: "end_turn",
    lastEventId: "evt_qca_98741",
    eventsCount: 18,
    outputMessage: "IntegrateAsync pipeline completed: Connected DSS background node, verified DeepMind SynthID provenance ledger, and synchronized Jotform AI endpoints.",
    dssHandshakeNode: "DSS-NODE-0x81663091965.asia-southeast1"
  },
  {
    id: "sess_qoder_async_002",
    title: "Looker Connected Sheets BI Engine Autonomous Refresher",
    workflow: "Managed",
    status: "IDLE",
    model: "gemini-4-hydrogen",
    identityId: "identity_neilbalog07",
    environmentId: "env_looker_bi_engine",
    createdAt: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
    stopReason: "end_turn",
    lastEventId: "evt_qca_99214",
    eventsCount: 12,
    outputMessage: "Batch update scheduled: Sub-50ms BigQuery in-memory cache validated for neoxz_sovereign_operations explore.",
    dssHandshakeNode: "DSS-NODE-0x81663091965.asia-southeast1"
  }
];
