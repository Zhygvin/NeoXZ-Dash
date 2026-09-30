/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * IBM Bob AI IDE Integration Types
 * Based on IBM Bob V2.2.0 GA Changelog (https://bob.ibm.com/docs/ide/changelog)
 * Account: neilbalog07@gmail.com | NEOXZ Engineering Inc.
 */

export type BobMode = 'agent' | 'plan' | 'ask';

export type SubagentRole = 
  | 'code-generator' 
  | 'test-runner' 
  | 'security-auditor' 
  | 'doc-generator' 
  | 'performance-profiler'
  | 'review-agent';

export interface BobSubagent {
  id: string;
  name: string;
  role: SubagentRole;
  description: string;
  status: 'idle' | 'running' | 'completed' | 'failed';
  requiresApproval: boolean;
  assignedTask?: string;
  progressPercent: number;
  lastResultSummary?: string;
  tokensProcessed: number;
  runtimeMs: number;
  createdAt: string;
}

export interface BobWorkflow {
  id: string;
  name: string;
  category: 'code-review' | 'modernization' | 'documentation' | 'nested-pipeline' | 'office-sync';
  description: string;
  subworkflows?: string[];
  steps: string[];
  status: 'ready' | 'executing' | 'passed' | 'paused';
  lastRun?: string;
}

export interface BobMcpServer {
  id: string;
  name: string;
  endpoint: string;
  protocol: 'mcp-v1' | 'sse' | 'stdio';
  status: 'connected' | 'reconnecting' | 'disconnected';
  toolsProvided: string[];
  resourcesCount: number;
}

export interface BobTask {
  id: string;
  mode: BobMode;
  prompt: string;
  targetFile?: string;
  status: 'queued' | 'executing' | 'approval_required' | 'completed' | 'cancelled';
  model: string;
  spawnedSubagents: string[];
  logs: string[];
  codeDiff?: {
    file: string;
    original: string;
    modified: string;
  };
  createdAt: string;
  completedAt?: string;
}

export interface BobalyticsMetrics {
  totalTasksCompleted: number;
  linesGenerated: number;
  linesRefactored: number;
  subagentsSpawned: number;
  hoursSaved: number;
  agenticAdoptionPercent: number;
  averageLatencyMs: number;
  tokenVelocity: number; // tokens/sec
  securityChecksPassed: number;
  commandVulnerabilitiesBlocked: number;
}

export interface IbmBobAccountConfig {
  email: string;
  username: string;
  version: string;
  licenseTier: 'Enterprise V2.2.0 GA' | 'Pro' | 'Community';
  status: 'connected' | 'collaborating' | 'synchronizing';
  workspacePath: string;
  activeModel: string;
  activeMode: BobMode;
  approvalPolicy: 'explicit' | 'auto_safe' | 'strict';
  chatPanelWidth: number;
  connectedClients: Array<{
    type: 'VS Code Fork' | 'Bob Shell' | 'IntelliJ' | 'Neovim' | 'Zed';
    status: 'online' | 'idle';
    lastSync: string;
  }>;
  hooks: {
    preTask?: string;
    postTask?: string;
    onSave?: string;
  };
  officeIntegration: {
    enabled: boolean;
    supportedFormats: string[];
    syncedDocumentsCount: number;
  };
  lastSyncedAt: string;
}
