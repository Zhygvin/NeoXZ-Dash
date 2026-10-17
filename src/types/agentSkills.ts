export type SkillCategory =
  | 'Solution Architecture & Multi-Agent'
  | 'AI/ML & Agent Platform'
  | 'Infrastructure & GKE'
  | 'Databases & Analytics'
  | 'Security & SecOps'
  | 'Management & Observability'
  | 'Well-Architected Framework'
  | 'Developer Tools & CLI';

export interface GoogleAgentSkill {
  id: string;
  name: string;
  category: SkillCategory;
  description: string;
  repoPath: string; // e.g. './skills/cloud/google-cloud-solution-multi-agent-security'
  installCommand: string; // e.g. 'npx skills add google/skills --skill google-cloud-solution-multi-agent-security'
  documentationUrl: string;
  status: 'INGESTED' | 'ACTIVE_COLLABORATION' | 'READY_TO_DEPLOY';
  tags: string[];
  executionSample: {
    input: string;
    outputSummary: string;
  };
}

export interface AgentPluginRegistryStatus {
  sourceUrl: string; // 'https://g.dev/cloud/agent-plugins'
  redirectUrl: string; // 'https://github.com/google/skills/tree/main'
  canonicalRepo: string; // 'https://github.com/google/skills'
  ecosystemRegistryUrl: string; // 'https://skills.sh/google/skills'
  specificationUrl: string; // 'https://agentskills.io/home'
  installCli: string; // 'npx skills add google/skills'
  status: 'ONLINE' | 'SYNCHRONIZED';
  httpStatus: number;
  totalSkillsCount: number;
  activeCategories: string[];
  lastSyncedAt: string;
  collaboratingAgents: {
    name: string;
    role: string;
    protocol: string;
  }[];
}

export interface SkillInvocationResult {
  id: string;
  skillId: string;
  skillName: string;
  timestamp: string;
  prompt: string;
  status: 'SUCCESS' | 'EXECUTING' | 'FAILED';
  agentOutput: string;
  telemetryLogs: string[];
  executionTimeMs: number;
}
