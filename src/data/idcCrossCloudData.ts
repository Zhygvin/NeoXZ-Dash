export interface CrossCloudFabricNode {
  id: string;
  name: string;
  layer: 'Interconnect' | 'Services Layer' | 'Global Front End' | 'Zero-Trust Security';
  providers: string[];
  capacity: string;
  sla: string;
  latencyDelta: string;
  status: 'ACTIVE' | 'READY';
  summary: string;
}

export interface IdcSurveyMetric {
  label: string;
  topUseCase?: number;
  secondUseCase?: number;
  combined?: number;
  percentage?: number;
  category?: string;
}

export interface CrossCloudCollaborationEntry {
  id: string;
  author: string;
  role: string;
  useCase: 'Distributed AI/ML Workloads' | 'Internet-Facing Applications & CDN' | 'Secure Hybrid Workforce (SSE)';
  targetClouds: string[];
  notes: string;
  aiSynthesis?: string;
  dssChecksum: string;
  timestamp: string;
}

export const IDC_CROSS_CLOUD_WHITEPAPER = {
  idcNumber: 'IDC #US51811624',
  title: 'Accelerating the Enterprise AI Journey with Cross-Cloud Network',
  subtitle: 'White Paper, sponsored by Google Cloud',
  publishedDate: 'March 2024',
  pageCount: 28,
  author: {
    name: 'Vijay Bhagavath',
    title: 'Research Vice President, Cloud and Datacenter Networks, IDC'
  },
  pdfPath: '/assets/aistudio/Accelerating_the_Enterprise_AI_Journey_with_Cross-Cloud_Network_3ad9fabc.pdf',
  sponsorOutcomes: [
    { metric: 'Up to 35%', label: 'Improved User Experience & Latency Reduction', detail: 'Lower hybrid workforce latency via native SSE integration on Google’s encrypted global backbone.' },
    { metric: '20x', label: 'Higher Security Efficacy', detail: 'Cloud NGFW threat protection (Palo Alto Networks) paired with ML-powered Cloud Armor WAF.' },
    { metric: 'Up to 40%', label: 'Reduction in Total Cost of Ownership (TCO)', detail: 'Managed Cross-Cloud Interconnect and edge DDoS filtering eliminate redundant overlay infrastructure.' },
    { metric: '99.99%', label: 'Cross-Cloud Interconnect SLA', detail: '10Gbps or 100Gbps direct multicloud links across all Google Cloud regions.' }
  ],
  keySurveyHeadlines: [
    { stat: '77%', summary: 'Cite application & business resiliency and improved cybersecurity posture as top multicloud outcomes (FERS Wave 11, n=881).' },
    { stat: '66%', summary: 'Identify Generative AI and AI/ML workloads as primary use cases for multicloud networking (FERS Wave 11, n=881).' },
    { stat: '55%', summary: 'Actively implementing multicloud networking today; another 33% plan deployment in 2024.' },
    { stat: '68%', summary: 'Rate multicloud or hybrid architectures as mission critical (21%) or important (47%) for GenAI strategy.' }
  ]
};

export const IDC_FIG_1A_USE_CASES: IdcSurveyMetric[] = [
  {
    label: 'Distributed Enterprise Apps (Resiliency & Security)',
    topUseCase: 40,
    secondUseCase: 37,
    combined: 77
  },
  {
    label: 'Generative AI & AI/ML Workloads Across Clouds',
    topUseCase: 32,
    secondUseCase: 34,
    combined: 66
  },
  {
    label: 'Global Internet-Facing Apps (Gaming, Video, E-Commerce)',
    topUseCase: 25,
    secondUseCase: 26,
    combined: 51
  },
  {
    label: 'Undecided / Exploratory',
    topUseCase: 3,
    secondUseCase: 3,
    combined: 6
  }
];

export const IDC_FIG_2A_GENAI_IMPORTANCE = [
  { name: 'Important', value: 47 },
  { name: 'Mission Critical', value: 21 },
  { name: 'Limited Importance', value: 21 },
  { name: 'Not Applicable', value: 6 },
  { name: 'Not Important', value: 4 },
  { name: 'Undecided', value: 2 }
];

export const IDC_FIG_3_GENAI_CHALLENGES: IdcSurveyMetric[] = [
  { label: 'Security concerns', percentage: 48 },
  { label: 'Cost', percentage: 39 },
  { label: 'Questionable ROI', percentage: 34 },
  { label: 'Skills gap', percentage: 33 },
  { label: 'Internal data readiness', percentage: 30 },
  { label: 'Accuracy of outputs', percentage: 27 },
  { label: 'Lack of knowledge', percentage: 26 },
  { label: 'Limited third-party data sources', percentage: 25 },
  { label: 'IP leakage', percentage: 21 }
];

export const IDC_FIG_5_CDN_PRIORITIES: IdcSurveyMetric[] = [
  { label: 'Security', percentage: 67 },
  { label: 'Performance', percentage: 59 },
  { label: 'Network capacity / scalability', percentage: 57 },
  { label: 'Global footprint', percentage: 46 },
  { label: 'Cost', percentage: 44 },
  { label: 'Latency', percentage: 35 }
];

export const CROSS_CLOUD_FABRIC_NODES: CrossCloudFabricNode[] = [
  {
    id: 'cc-interconnect',
    name: 'Cross-Cloud Interconnect',
    layer: 'Interconnect',
    providers: ['Google Cloud', 'AWS', 'Microsoft Azure', 'Oracle Cloud (OCI)', 'Alibaba Cloud'],
    capacity: '10Gbps / 100Gbps',
    sla: '99.99% SLA',
    latencyDelta: '-35% backbone RTT',
    status: 'ACTIVE',
    summary: 'High-bandwidth, encrypted dedicated interconnection across all Google Cloud regions linking major external clouds without third-party overlay hops.'
  },
  {
    id: 'cc-psc',
    name: 'Private Service Connect (PSC)',
    layer: 'Services Layer',
    providers: ['Vertex AI', 'Spanner', 'Looker', 'Cloud SQL', 'MongoDB', 'Databricks', 'DataStax', 'Redis'],
    capacity: 'Line-Rate Service Mesh',
    sla: 'Zero NAT / Zero Peering',
    latencyDelta: 'Sub-2ms service hop',
    status: 'ACTIVE',
    summary: 'Fine-grained service-oriented connectivity linking consumer VPCs and on-premises clusters directly to managed AI, analytics, and SaaS producers.'
  },
  {
    id: 'cc-global-frontend',
    name: 'Programmable Global Front End',
    layer: 'Global Front End',
    providers: ['Cloud Load Balancing', 'Cloud Armor (ML WAF)', 'Cloud CDN', 'Service Extensions'],
    capacity: 'Anycast Edge Global',
    sla: 'L7 DDoS Mitigation',
    latencyDelta: 'Edge Compute Hook',
    status: 'ACTIVE',
    summary: 'Unified anycast edge delivery with programmable Service Extensions for traffic steering, edge authentication, bot management, and DDoS rate limiting.'
  },
  {
    id: 'cc-ngfw-sse',
    name: 'Cloud NGFW, DLP & Native SSE',
    layer: 'Zero-Trust Security',
    providers: ['Cloud NGFW (Palo Alto Networks)', 'Network DLP (Broadcom)', 'Prisma Access', 'Broadcom SWG'],
    capacity: 'Inline Wire-Speed Inspection',
    sla: '20x Security Efficacy',
    latencyDelta: 'Tunnel-Free Inspection',
    status: 'ACTIVE',
    summary: 'Cloud-native firewalling, Broadcom network DLP, and native SASE/SSE hosting in Google Cloud eliminating encrypted VPN hairpins for hybrid teams.'
  }
];

export const INITIAL_CROSS_CLOUD_COLLABORATIONS: CrossCloudCollaborationEntry[] = [
  {
    id: 'cc-collab-001',
    author: 'neilbalog07@gmail.com',
    role: 'Principal Sovereign Architect · NEOXZ Engineering Inc.',
    useCase: 'Distributed AI/ML Workloads',
    targetClouds: ['Google Cloud (asia-southeast1)', 'AWS', 'On-Premises Vault'],
    notes: 'Aligned IDC #US51811624 PSC + Cross-Cloud Interconnect topology with NEOXZ DSS node telemetry and Gemini 4 Hydrogen inference routing across Vertex AI and external datasets.',
    dssChecksum: '7c2e41d9a08f53b16f49e2107c4b3d8f92e1a5063b74c18d9f02a61e3c8b4712',
    timestamp: '2026-11-13T01:30:00.000Z'
  }
];
