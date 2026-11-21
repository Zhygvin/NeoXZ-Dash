export interface MetaMuseSkill {
  id: string;
  name: string;
  scope: 'bundled' | 'plugin' | 'project' | 'user';
  description: string;
  activation?: string;
  path?: string;
  startupTokens?: number;
}

export interface MetaMuseConfig {
  name: string;
  commandName: string;
  version: string;
  releaseTag: string;
  channel: string;
  installCommands: {
    powershell: string;
    bash: string;
  };
  endpoints: {
    web: string;
    launcherPs1: string;
    launcherSh: string;
    channelUrl: string;
    authUrl: string;
    clientId: string;
  };
  binaryPath: string;
  installed: boolean;
  userEmail: string;
  organization: string;
  reasoningTiers: string[];
  defaultModel: string;
  providers: string[];
  presets: string[];
  lastVerified: string;
}

export const META_MUSE_CONFIG: MetaMuseConfig = {
  name: 'Meta Muse AI (Interactive Terminal Coding Agent)',
  commandName: 'muse',
  version: '1.4.15',
  releaseTag: '1.4.15-R8339.1',
  channel: 'muse-stable',
  installCommands: {
    powershell: 'irm https://dev.meta.ai/install.ps1 | iex',
    bash: 'curl -fsSL https://dev.meta.ai/install.sh | bash'
  },
  endpoints: {
    web: 'https://dev.meta.ai/',
    launcherPs1: 'https://api.meta.ai/muse-launcher.ps1',
    launcherSh: 'https://api.meta.ai/muse-launcher.sh',
    channelUrl: 'https://api.meta.ai/muse-code/channels/muse-stable',
    authUrl: 'https://auth.meta.com',
    clientId: '1031625952748946'
  },
  binaryPath: '/usr/local/bin/muse',
  installed: true,
  userEmail: 'neilbalog07@gmail.com',
  organization: 'NEOXZ Engineering Inc.',
  reasoningTiers: ['none', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max', 'ultra'],
  defaultModel: 'muse-spark-1.3',
  providers: ['meta', 'echo', 'local'],
  presets: ['native-basic', 'miniswe', 'empty', 'ac_orch', 'openai-apply-patch'],
  lastVerified: new Date().toISOString()
};

export const META_MUSE_SKILLS: MetaMuseSkill[] = [
  {
    id: 'bundled:blender',
    name: 'blender',
    scope: 'bundled',
    description: 'Build, edit, animate and render 3D content in Blender with Python (bpy), usually headless. Covers modeling objects and assemblies from a description or reference image, recreating scenes, animation, physics, lighting, and renders.',
    startupTokens: 238
  },
  {
    id: 'bundled:browser-app-delivery',
    name: 'browser-app-delivery',
    scope: 'bundled',
    description: 'Deliver a runnable local browser app so the user can operate it on the first handoff. Resolves user-blocking product choices and verifies local execution, startup URLs, and interactive browser verification.',
    startupTokens: 471
  },
  {
    id: 'bundled:browser-game',
    name: 'browser-game',
    scope: 'bundled',
    description: 'Spawn an art director subagent and run three critic rounds for every playable browser game (2D, 2.5D or 3D) built from a brief or design document.',
    startupTokens: 310
  },
  {
    id: 'bundled:create-plugin',
    name: 'create-plugin',
    scope: 'bundled',
    description: 'Create and validate a new native Muse plugin package in the current workspace with JSON schema manifests and tool harnesses.',
    startupTokens: 290
  },
  {
    id: 'bundled:create-skill',
    name: 'create-skill',
    scope: 'bundled',
    description: 'Create and validate a new Muse skill — project-local in the current workspace by default, or personal skill staged for muse skills install.',
    startupTokens: 260
  },
  {
    id: 'bundled:doctor',
    name: 'doctor',
    scope: 'bundled',
    description: 'Diagnose Muse Code product and runtime issues from installed binary evidence, sandbox configs, and environment PATH.',
    startupTokens: 180
  },
  {
    id: 'bundled:durable-test-collateral',
    name: 'durable-test-collateral',
    scope: 'bundled',
    description: 'Create and maintain durable test collateral before implementation edits for bug fixes, regression prevention, and behavioral verification.',
    startupTokens: 340
  },
  {
    id: 'bundled:game-3d-visuals',
    name: 'game-3d-visuals',
    scope: 'bundled',
    description: 'Use for 3D work where the user wants a polished, art-directed look: recreating objects from reference images, modeling and rendering in Blender, and WebGL asset generation.',
    startupTokens: 420
  },
  {
    id: 'bundled:git',
    name: 'git',
    scope: 'bundled',
    description: 'Source-control safety for Git in autonomous runs. Enforces non-destructive worktree branching, clean staging, and atomic commit integrity.',
    startupTokens: 280
  },
  {
    id: 'bundled:greenfield-project-scaffolding',
    name: 'greenfield-project-scaffolding',
    scope: 'bundled',
    description: 'Scaffold brand-new projects with appropriate directory structures, dependency manifests, build tooling, and dev server presets.',
    startupTokens: 390
  },
  {
    id: 'bundled:grill',
    name: 'grill',
    scope: 'bundled',
    description: 'Run an explicitly requested decision interview and record each settled decision in durable project documentation.',
    startupTokens: 210
  },
  {
    id: 'bundled:import',
    name: 'import',
    scope: 'bundled',
    description: 'Handle explicit /import requests for read-only transcript recovery, checkpoint restoration, or continuation from other coding agents.',
    startupTokens: 310
  },
  {
    id: 'bundled:manage-settings',
    name: 'manage-settings',
    scope: 'bundled',
    description: 'Manage Muse Code configuration: model selection, reasoning effort tiers, API keys, sandbox parameters, and telemetry toggles.',
    startupTokens: 250
  },
  {
    id: 'bundled:migrate',
    name: 'migrate',
    scope: 'bundled',
    description: 'Bring what Claude Code or Codex already remembers into Muse Code — memory notes, custom rules, and configured MCP servers.',
    startupTokens: 380
  },
  {
    id: 'bundled:plan',
    name: 'plan',
    scope: 'bundled',
    description: 'Research first, then return concise inline architectural plans; handles user decision branches and structured implementation handoffs.',
    startupTokens: 460
  },
  {
    id: 'bundled:python-env',
    name: 'python-env',
    scope: 'bundled',
    description: 'Set up and manage isolated Python virtual environments (.venv), uv integration, and package dependencies.',
    startupTokens: 290
  },
  {
    id: 'bundled:read-session',
    name: 'read-session',
    scope: 'bundled',
    description: 'Locate and read Muse Code session logs to continue, summarize, or recover state from previous runs.',
    startupTokens: 240
  },
  {
    id: 'bundled:requirements-clarification',
    name: 'requirements-clarification',
    scope: 'bundled',
    description: 'Clarify material user-owned product decisions with structured options before committing to substantive implementation code.',
    startupTokens: 320
  },
  {
    id: 'bundled:resume-claude',
    name: 'resume-claude',
    scope: 'bundled',
    description: 'Continue work from a local Claude Code session in Muse Code with session ID transcripts and context hydration.',
    startupTokens: 280
  },
  {
    id: 'bundled:resume-codex',
    name: 'resume-codex',
    scope: 'bundled',
    description: 'Continue work from a local Codex session in Muse Code with state restoration and memory preservation.',
    startupTokens: 270
  },
  {
    id: 'bundled:table-fit',
    name: 'table-fit',
    scope: 'bundled',
    description: 'Format and optimize Markdown tables for terminal readability (~100 column constraints) without ragged line wrapping.',
    startupTokens: 190
  },
  {
    id: 'bundled:taste',
    name: 'taste',
    scope: 'bundled',
    description: 'Mandatory preflight for web frontend visual design: enforce typography, color theory, viewport presence, and anti-slop guidelines.',
    startupTokens: 450
  },
  {
    id: 'bundled:visual-coding',
    name: 'visual-coding',
    scope: 'bundled',
    description: 'Guidance for 3D web pages, interactive scenes, model viewers, browser games, or rendered video/GIF from code.',
    startupTokens: 380
  },
  {
    id: 'bundled:web3d',
    name: 'web3d',
    scope: 'bundled',
    description: 'Three.js, WebGL, WebGPU, and WGSL single-file and framework scene creation, lighting, materials, and canvas lifecycle.',
    startupTokens: 510
  },
  {
    id: 'bundled:workflow-authoring',
    name: 'workflow-authoring',
    scope: 'bundled',
    description: 'Author multi-agent research, review, migration, or synthesis workflows using the Muse Execution Protocol (MXP).',
    startupTokens: 410
  },
  {
    id: 'plugin:threejs:threejs',
    name: 'plugin:threejs:threejs',
    scope: 'plugin',
    description: 'Official Three.js 3D reference hub: camera setups, renderers, shader passes, post-processing, and 3D asset loaders.',
    startupTokens: 620
  }
];
