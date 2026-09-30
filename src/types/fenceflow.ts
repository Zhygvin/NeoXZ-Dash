export type FenceType = 
  | 'chain_link_commercial'
  | 'industrial_security_mesh'
  | 'barbed_razor_perimeter'
  | 'vinyl_privacy'
  | 'ornamental_steel'
  | 'automated_cantilever_gate';

export type SensorStatus = 'SECURE' | 'VIBRATION_ALERT' | 'BEAM_BREACH' | 'TAMPER_DETECTED' | 'MAINTENANCE';

export interface PerimeterSensorNode {
  id: string;
  name: string;
  zone: string;
  type: 'vibration_accel' | 'ir_beam_curtain' | 'gate_contact' | 'strain_gauge' | 'fiber_optic_mesh';
  status: SensorStatus;
  batteryPct: number;
  signalRssi: number; // dBm e.g. -62 dBm
  lastPing: string;
  coordinates: { x: number; y: number }; // percentage on boundary map (0-100)
  sensitivity: number; // 1-10
  trippedCount24h: number;
}

export interface FenceTakeoffProject {
  id: string;
  projectName: string;
  clientName: string;
  location: string;
  fenceType: FenceType;
  totalLinearFeet: number;
  heightFeet: number;
  postSpacingFeet: number;
  cornerPostsCount: number;
  gateCount: number;
  gateType: string;
  // Computed takeoff materials
  takeoff: {
    linePosts: number;
    terminalPosts: number;
    totalPosts: number;
    topRailFeet: number;
    fabricMeshRolls: number; // 50ft rolls
    tensionWireFeet: number;
    concreteBags60lb: number;
    tieWireCount: number;
    hardwareKits: number;
    totalMaterialCostPHP: number;
    totalLaborCostPHP: number;
    estimatedTotalPHP: number;
    estimatedTotalUSD: number;
  };
  status: 'ESTIMATE_DRAFT' | 'QUOTED' | 'MANUS_AI_REVIEWING' | 'APPROVED' | 'IN_CONSTRUCTION' | 'COMPLETED';
  synthIdWatermark: string;
  synthIdConfidence: number;
  manusCollabSession: string;
  createdAt: string;
  updatedAt: string;
}

export interface ManusSpaceDeployment {
  url: string;
  title: string;
  description: string;
  status: 'ONLINE' | 'STANDBY' | 'SYNCING';
  httpStatus: number;
  server: string;
  latencyMs: number;
  sslActive: boolean;
  lastPing: string;
}

export interface ManusCollabSession {
  appUrl: string;
  spaceAppUrl?: string;
  sessionId: string;
  creator: string;
  organization: string;
  status: 'CONNECTED' | 'SYNCHRONIZING' | 'OFFLINE';
  activeAgent: string;
  agentRole: string;
  autonomousTasksCompleted: number;
  lastHeartbeat: string;
  spaceDeployment?: ManusSpaceDeployment;
  recentTasks: {
    id: string;
    description: string;
    timestamp: string;
    status: 'COMPLETED' | 'IN_PROGRESS' | 'SCHEDULED';
    outputSnippet?: string;
  }[];
}

export interface FenceFlowOverview {
  platformName: string;
  creator: string;
  corporateEntity: string;
  manusCollabUrl: string;
  manusSpaceUrl?: string;
  manusSpaceTitle?: string;
  spaceStatus?: 'ONLINE' | 'STANDBY';
  manusCollabStatus: 'CONNECTED' | 'SYNCHRONIZING' | 'OFFLINE';
  activeProjectsCount: number;
  monitoredPerimeterFeet: number;
  activeSensorsCount: number;
  alertSensorsCount: number;
  systemIntegrityScore: number;
  synthIdVerificationStatus: string;
  recentTelemetryTimestamp: string;
}
