export type AndroidCliPlatform = 'linux-x86_64' | 'macos-arm64' | 'windows-x64';

export type AndroidCliAgentTarget =
  | 'gemini-cli'
  | 'antigravity'
  | 'claude-code'
  | 'cursor'
  | 'neoxz-agent';

export type AndroidCliCollabFocus =
  | 'agent_skills_wiring'
  | 'emulator_avd_automation'
  | 'sdk_ci_pipeline'
  | 'zero_trust_supply_chain';

export type AndroidCliCommandGroup =
  | 'install'
  | 'skills'
  | 'sdk'
  | 'emulator'
  | 'project'
  | 'device'
  | 'docs';

export interface AndroidCliCommandEntry {
  commandId: string;
  group: AndroidCliCommandGroup;
  command: string;
  description: string;
  requiredTools: string[];
  safeReadOnly: boolean;
  sampleOutput: string;
}

export interface AndroidCliSkillEntry {
  skillId: string;
  name: string;
  category: 'compose' | 'architecture' | 'build' | 'testing' | 'security';
  summary: string;
  commandSnippet: string;
  enabled: boolean;
}

export interface AndroidCliConfig {
  downloadUrl: string;
  canonicalShortUrl: string;
  targetPlatform: AndroidCliPlatform;
  targetAgent: AndroidCliAgentTarget;
  minSdk: number;
  verifyInstallerChecksum: boolean;
  allowMutatingSdkWrites: boolean;
  updatedAt: string;
}

export interface AndroidCliEfficiencyPoint {
  workflow: string;
  cliSeconds: number;
  manualGuiSeconds: number;
}

export interface AndroidCliRunResult {
  runId: string;
  commandId: string;
  commandText: string;
  executionMode: 'SANDBOX_BINARY_DETECTED' | 'CANONICAL_COMMAND_PREVIEW';
  exitCode: number;
  blockedByGuardrail: boolean;
  stdout: string;
  latencyMs: number;
  sovereignChecksum: string;
  ranAt: string;
}

export interface AndroidCliCollaborationRecord {
  collabId: string;
  focusArea: AndroidCliCollabFocus;
  prompt: string;
  summary: string;
  cliWorkflowSteps: string[];
  agentSkillBindings: string[];
  supplyChainSafeguards: string[];
  recommendedNextAction: string;
  model: string;
  sovereignChecksum: string;
  enforcedBy: string;
  createdAt: string;
}

export interface AndroidCliStateResponse {
  sourceUrl: string;
  resolvedDocsUrl: string;
  sourceMode: 'LIVE_LINK_REACHABLE' | 'CANONICAL_CACHE';
  cliBinaryDetected: boolean;
  cliVersion: string;
  adbDetected: boolean;
  docDigest: string;
  ingestedAt: string;
  config: AndroidCliConfig;
  commands: AndroidCliCommandEntry[];
  skills: AndroidCliSkillEntry[];
  efficiencySeries: AndroidCliEfficiencyPoint[];
  lastRun: AndroidCliRunResult | null;
  collaborations: AndroidCliCollaborationRecord[];
  metrics: {
    commandsCount: number;
    totalSkillsCount: number;
    enabledSkillsCount: number;
    verifyChecksumEnabled: boolean;
    minSdk: number;
  };
}
