export type HydrogenThinkingLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'XHIGH';

export interface HydrogenThinkingTier {
  level: HydrogenThinkingLevel;
  label: string;
  description: string;
  targetUseCase: string;
  exclusiveToHydrogen?: boolean;
}

export interface HydrogenAutomationPlaybook {
  id: string;
  name: string;
  category: 'Telemetry & SRE' | 'Agentic Coding' | 'Sovereign Synthesis' | 'Structured Routing';
  thinkingLevel: HydrogenThinkingLevel;
  description: string;
  systemInstruction: string;
  defaultPrompt: string;
  cadence: string;
}

export interface HydrogenExecutionRecord {
  id: string;
  mode: 'interactive' | 'automated-playbook';
  playbookId?: string;
  model: 'gemini-4-hydrogen';
  thinkingLevel: HydrogenThinkingLevel;
  structuredJson: boolean;
  promptPreview: string;
  outputText: string;
  parsedJson?: Record<string, unknown> | null;
  durationMs: number;
  dssChecksum: string;
  status: 'SUCCESS' | 'ERROR';
  errorMessage?: string;
  timestamp: string;
}

export const GEMINI_4_HYDROGEN_SPEC = {
  modelId: 'gemini-4-hydrogen',
  displayName: 'Gemini 4 Hydrogen',
  announcementUrl:
    'https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-hydrogen/',
  sdkRequirement: '@google/genai >= 3.3.0',
  pricing: {
    inputPerMillionUsd: 1.5,
    outputPerMillionUsd: 7.5
  },
  defaultThinkingLevel: 'HIGH' as HydrogenThinkingLevel,
  highlights: [
    'Fast, cost-efficient Gemini 4 series model built for everyday tasks, rapid iteration, and agentic workflows',
    'Supports ThinkingLevel.LOW, MEDIUM, HIGH (default), and XHIGH for multi-step agentic orchestration and multi-document synthesis',
    'Tighter instruction following and structured JSON compliance via responseSchema without deprecated sampling parameters',
    'Server-side execution bound to NEOXZ Engineering Inc. sovereign cluster (neilbalog07@gmail.com)'
  ],
  userEmail: 'neilbalog07@gmail.com',
  organization: 'NEOXZ Engineering Inc.'
};

export const HYDROGEN_THINKING_TIERS: HydrogenThinkingTier[] = [
  {
    level: 'LOW',
    label: 'Low Thinking',
    description: 'Minimizes inference latency and token overhead for direct transformations and high-frequency routing.',
    targetUseCase: 'High-throughput triage, extraction, and sub-second responses'
  },
  {
    level: 'MEDIUM',
    label: 'Medium Thinking',
    description: 'Balances deliberate reasoning depth with speed and predictable token budgets.',
    targetUseCase: 'Standard summarization, structured JSON formatting, and Q&A'
  },
  {
    level: 'HIGH',
    label: 'High Thinking (Default)',
    description: 'Default reasoning tier for Gemini 4 Hydrogen, delivering balanced intelligence across coding and tool pipelines.',
    targetUseCase: 'Repository debugging, code review, and API orchestration'
  },
  {
    level: 'XHIGH',
    label: 'Extra-High (XHIGH)',
    description: 'Maximum reasoning depth exclusive to gemini-4-hydrogen for open-ended research and complex multi-step workflows.',
    targetUseCase: 'Multi-document Gemina synthesis, architecture planning, and deep audit',
    exclusiveToHydrogen: true
  }
];

export const HYDROGEN_AUTOMATION_PLAYBOOKS: HydrogenAutomationPlaybook[] = [
  {
    id: 'dss-telemetry-triage',
    name: 'Autonomous Node Latency & DSS Triage',
    category: 'Telemetry & SRE',
    thinkingLevel: 'LOW',
    cadence: 'On-Demand / Threshold >150ms',
    description:
      'Evaluates node telemetry and latency breaches (>150ms threshold) and emits an actionable remediation plan.',
    systemInstruction:
      'You are the NEOXZ Sovereign SRE triage engine. Produce concise, technically grounded operational diagnostics without filler.',
    defaultPrompt:
      'Assess a cluster telemetry snapshot where Asia-Southeast1 Node latency reached 168ms (exceeding the 150ms warning threshold) while memory utilization is at 61.4% and 384 requests/min are active. Identify root-cause candidates and stabilization steps.'
  },
  {
    id: 'agentic-code-audit',
    name: 'Repository Agentic Code & Security Audit',
    category: 'Agentic Coding',
    thinkingLevel: 'HIGH',
    cadence: 'Pre-Deployment Gate',
    description:
      'Executes structured debugging and TypeScript/API boundary verification using default HIGH reasoning.',
    systemInstruction:
      'You are a senior TypeScript and Node.js systems engineer auditing Express API boundaries and React state management.',
    defaultPrompt:
      'Review our full-stack Express + React architecture for server-side @google/genai orchestration: verify zero client-side key exposure, exponential backoff readiness, and TypeScript schema validation for decision endpoints.'
  },
  {
    id: 'multi-doc-synthesis',
    name: 'Sovereign Evidence Multi-Document Synthesis',
    category: 'Sovereign Synthesis',
    thinkingLevel: 'XHIGH',
    cadence: 'Scheduled Executive Digest',
    description:
      'Uses exclusive ThinkingLevel.XHIGH on gemini-4-hydrogen to synthesize governance, IAM, and quantization specs.',
    systemInstruction:
      'You are an executive principal architect at NEOXZ Engineering Inc. Synthesize cross-domain infrastructure systems clearly and concisely.',
    defaultPrompt:
      'Synthesize how Gemini 4 Hydrogen (XHIGH reasoning), Google Qwix JAX quantization, OpenXLA Tokamax kernels, and the DSS zero-human-interception handshake reinforce a unified sovereign production architecture.'
  },
  {
    id: 'structured-json-router',
    name: 'Structured Decision & Action Router',
    category: 'Structured Routing',
    thinkingLevel: 'MEDIUM',
    cadence: 'Continuous Pipeline',
    description:
      'Converts incoming operational incidents or partner webhooks into deterministic typed JSON dispatches.',
    systemInstruction:
      'You are an automated dispatch router. Always prioritize concrete engineering actions with clear ownership and verification checks.',
    defaultPrompt:
      'Route an incoming integration webhook reporting a spike in inference batch queue depth on TPU v5e worker nodes for NEOXZ Engineering Inc.'
  }
];
