export interface JetBrainsSkillEntry {
  slug: string;
  name: string;
  category:
    | 'Recommended at Launch'
    | 'NEOXZ Stack Aligned'
    | 'Google Workspace (gws-*)'
    | 'Kotlin, Android & Spring'
    | 'Security & Operations'
    | 'Skills Meta-Tooling';
  description: string;
  repoPath: string;
  githubUrl: string;
  highlightedInBlog?: boolean;
  installedLocallyInWorkspace?: boolean;
}

export interface JetBrainsSkillsSourceSnapshot {
  articleTitle: string;
  articleUrl: string;
  publishedAt: string;
  sourceHttpStatus: number;
  repositoryFullName: string;
  repositoryUrl: string;
  defaultBranch: string;
  stars: number;
  forks: number;
  lastPushedAt: string;
  totalSkillDirectories: number;
  gwsSkillCount: number;
  kotlinSpringSkillCount: number;
  licenseSpdx: string | null;
  lastVerifiedAt: string;
  securityScreening: string[];
  installScopes: Array<{
    scope: string;
    location: string;
    purpose: string;
  }>;
  limitations: string[];
  featuredSkills: JetBrainsSkillEntry[];
  allSkillSlugs: string[];
}

export const JETBRAINS_SKILLS_SNAPSHOT: JetBrainsSkillsSourceSnapshot = {
  articleTitle: 'Introducing the Skill Manager and Skill Repository',
  articleUrl: 'https://blog.jetbrains.com/ai/2026/04/skill-manager-and-skill-repository/',
  publishedAt: '2026-04-28T07:47:33+00:00',
  sourceHttpStatus: 200,
  repositoryFullName: 'JetBrains/skills',
  repositoryUrl: 'https://github.com/JetBrains/skills',
  defaultBranch: 'main',
  stars: 412,
  forks: 40,
  lastPushedAt: '2026-10-21T19:05:26Z',
  totalSkillDirectories: 130,
  gwsSkillCount: 18,
  kotlinSpringSkillCount: 15,
  licenseSpdx: null,
  lastVerifiedAt: '2026-12-23T12:05:07-08:00',
  securityScreening: [
    'Prompt injection detection on new repository additions',
    'Data exfiltration pattern screening',
    'Malicious code pattern scanning',
    'Attribution preservation (skill author metadata or upstream maintainer/org)',
  ],
  installScopes: [
    {
      scope: 'IDE-Wide Layer',
      location: 'JetBrains AI Assistant → Chat (+) → Skills',
      purpose: 'Install once and reuse across all projects opened in the IDE for supported agents (Codex & Claude Agent at launch).',
    },
    {
      scope: 'Project Level',
      location: '.agents/skills/ (or .claude/ for Claude Agent)',
      purpose: 'Version-controlled with the repository so teams share identical instructions; matches CLI workflows.',
    },
    {
      scope: 'Agent-Specific',
      location: 'Agent harness folder (e.g., .claude/)',
      purpose: 'Isolated skills tailored to focused workflows such as CI triage, frontend engineering, or PR review.',
    },
  ],
  limitations: [
    'IDE-wide skill storage is supported at launch in AI Assistant Chat for Codex and Claude Agent; Junie and other ACP agents are planned.',
    'CLI agents cannot consume IDE-installed skills and still require project-level or agent-specific installation.',
    'Due to harness configuration, Claude Agent cannot read .agents/ directly and uses its own .claude/ folder instead of the shared project location.',
    'GitHub repository reports no SPDX license file at root level — review individual upstream skill attribution before redistribution.',
  ],
  featuredSkills: [
    {
      slug: 'react-best-practices',
      name: 'React Best Practices',
      category: 'Recommended at Launch',
      description: 'Reusable React and Next.js guidance for writing, reviewing, and refactoring frontend code.',
      repoPath: 'react-best-practices/',
      githubUrl: 'https://github.com/JetBrains/skills/tree/main/react-best-practices',
      highlightedInBlog: true,
    },
    {
      slug: 'postgres-best-practices',
      name: 'Postgres Best Practices',
      category: 'Recommended at Launch',
      description: 'Practical guidance for Postgres queries, schema design, performance, and security.',
      repoPath: 'postgres-best-practices/',
      githubUrl: 'https://github.com/JetBrains/skills/tree/main/postgres-best-practices',
      highlightedInBlog: true,
    },
    {
      slug: 'playwright',
      name: 'Playwright',
      category: 'Recommended at Launch',
      description: 'Structured browser automation and debugging for real end-to-end user flows.',
      repoPath: 'playwright/',
      githubUrl: 'https://github.com/JetBrains/skills/tree/main/playwright',
      highlightedInBlog: true,
    },
    {
      slug: 'pnpm',
      name: 'pnpm',
      category: 'Recommended at Launch',
      description: 'Support for pnpm-based JavaScript projects, workspaces, and CI workflows.',
      repoPath: 'pnpm/',
      githubUrl: 'https://github.com/JetBrains/skills/tree/main/pnpm',
      highlightedInBlog: true,
    },
    {
      slug: 'kotlin-tooling-java-to-kotlin',
      name: 'Java to Kotlin Migration',
      category: 'Recommended at Launch',
      description: 'Disciplined migration guidance from Java to idiomatic Kotlin.',
      repoPath: 'kotlin-tooling-java-to-kotlin/',
      githubUrl: 'https://github.com/JetBrains/skills/tree/main/kotlin-tooling-java-to-kotlin',
      highlightedInBlog: true,
    },
    {
      slug: 'modern-web-guidance',
      name: 'Modern Web Guidance',
      category: 'NEOXZ Stack Aligned',
      description: 'Baseline-aware HTML/CSS/JS best practices — already installed locally in this workspace (.agents/skills/modern-web-guidance/).',
      repoPath: 'modern-web-guidance/',
      githubUrl: 'https://github.com/JetBrains/skills/tree/main/modern-web-guidance',
      installedLocallyInWorkspace: true,
    },
    {
      slug: 'cloudflare-deploy',
      name: 'Cloudflare Deploy',
      category: 'NEOXZ Stack Aligned',
      description: 'Deployment guidance aligned with NEOXZ alternate edge at neoxz-engineering-inc.pages.dev.',
      repoPath: 'cloudflare-deploy/',
      githubUrl: 'https://github.com/JetBrains/skills/tree/main/cloudflare-deploy',
    },
    {
      slug: 'gemini-api-dev',
      name: 'Gemini API Dev',
      category: 'NEOXZ Stack Aligned',
      description: 'Google Gemini API development patterns matching NEOXZ backend and AI integrations.',
      repoPath: 'gemini-api-dev/',
      githubUrl: 'https://github.com/JetBrains/skills/tree/main/gemini-api-dev',
    },
    {
      slug: 'gemini-interactions-api',
      name: 'Gemini Interactions API',
      category: 'NEOXZ Stack Aligned',
      description: 'Guidance for Gemini Interactions API workflows and multi-turn orchestration.',
      repoPath: 'gemini-interactions-api/',
      githubUrl: 'https://github.com/JetBrains/skills/tree/main/gemini-interactions-api',
    },
    {
      slug: 'vertex-ai-api-dev',
      name: 'Vertex AI API Dev',
      category: 'NEOXZ Stack Aligned',
      description: 'Vertex AI integration guidance aligned with roles/aiplatform.user.',
      repoPath: 'vertex-ai-api-dev/',
      githubUrl: 'https://github.com/JetBrains/skills/tree/main/vertex-ai-api-dev',
    },
    {
      slug: 'security-best-practices',
      name: 'Security Best Practices',
      category: 'Security & Operations',
      description: 'Secure coding and defensive review guidance across application layers.',
      repoPath: 'security-best-practices/',
      githubUrl: 'https://github.com/JetBrains/skills/tree/main/security-best-practices',
    },
    {
      slug: 'security-threat-model',
      name: 'Security Threat Model',
      category: 'Security & Operations',
      description: 'Structured threat modeling for architecture, trust boundaries, and mitigation tracking.',
      repoPath: 'security-threat-model/',
      githubUrl: 'https://github.com/JetBrains/skills/tree/main/security-threat-model',
    },
    {
      slug: 'kotlin-tooling-agp9-migration',
      name: 'AGP 9 Migration (Kotlin)',
      category: 'Kotlin, Android & Spring',
      description: 'Upgrade guidance for Android Gradle Plugin 9 projects using Kotlin DSL.',
      repoPath: 'kotlin-tooling-agp9-migration/',
      githubUrl: 'https://github.com/JetBrains/skills/tree/main/kotlin-tooling-agp9-migration',
    },
    {
      slug: 'gws-drive',
      name: 'Google Workspace Suite (18 gws-* skills)',
      category: 'Google Workspace (gws-*)',
      description: 'Verified automation skills covering Drive, Docs, Sheets, Slides, Forms, Gmail, Calendar, Chat, Meet, Keep, Tasks, People, Classroom, Events, Model Armor, Reports, Shared, and Workflow.',
      repoPath: 'gws-drive/',
      githubUrl: 'https://github.com/JetBrains/skills/tree/main/gws-drive',
    },
    {
      slug: 'skill-installer',
      name: 'Skill Creator / Installer / Skillshare',
      category: 'Skills Meta-Tooling',
      description: 'Meta-skills (skill-creator, skill-installer, skillshare) for authoring, installing, and distributing reusable skills.',
      repoPath: 'skill-installer/',
      githubUrl: 'https://github.com/JetBrains/skills/tree/main/skill-installer',
    },
  ],
  allSkillSlugs: [
    'algorithmic-art', 'antfu-web-design-guidelines', 'antfu', 'brand-guidelines', 'canvas-design',
    'changelog', 'ci-cd-containerization-advisor', 'cli-e2e-test', 'cloudflare-deploy', 'codebase-audit',
    'compose-ui-test-server', 'composition-patterns', 'configuration-properties-profiles-kotlin-safe',
    'dataverse', 'debugging-code', 'dependency-conflict-resolver', 'devcontainer', 'doc-coauthoring', 'doc',
    'domain-decomposition-api-design-advisor', 'error-model-validation-architect', 'figma', 'frontend-design',
    'gemini-api-dev', 'gemini-interactions-api', 'gemini-live-api-dev', 'gh-address-comments', 'gh-fix-ci',
    'gradle-kotlin-dsl-doctor', 'gws-admin-reports', 'gws-calendar', 'gws-chat', 'gws-classroom', 'gws-docs',
    'gws-drive', 'gws-events', 'gws-forms', 'gws-gmail', 'gws-keep', 'gws-meet', 'gws-modelarmor', 'gws-people',
    'gws-shared', 'gws-sheets', 'gws-slides', 'gws-tasks', 'gws-workflow', 'imagegen', 'implement-feature',
    'integration-resilience-engineer', 'internal-comms', 'jackson-kotlin-serialization-specialist',
    'java-kotlin-migration-assistant', 'jpa-spring-data-kotlin-mapper', 'jupyter-notebook',
    'kotlin-backend-jpa-entity-mapping', 'kotlin-idiomatic-refactorer-spring-aware',
    'kotlin-spring-proxy-compatibility', 'kotlin-tooling-agp9-migration',
    'kotlin-tooling-cocoapods-spm-migration', 'kotlin-tooling-java-to-kotlin', 'linear', 'managing-youtrack',
    'mcp-builder', 'modern-web-guidance', 'netlify-deploy', 'notion-knowledge-capture',
    'notion-meeting-intelligence', 'notion-research-documentation', 'notion-spec-to-implementation', 'nuxt',
    'observability-integrator', 'openai-docs', 'openai-pdf', 'performance-concurrency-advisor', 'pinia',
    'playwright', 'pnpm', 'postgres-best-practices', 'production-incident-responder',
    'project-context-ingestion', 'react-best-practices', 'react-native-skills', 'refactoring-code',
    'render-deploy', 'schema-migration-planner', 'screenshot', 'security-best-practices',
    'security-threat-model', 'sentry', 'skill-creator', 'skill-installer', 'skillshare', 'slack-gif-creator',
    'slides', 'slidev', 'sora', 'speech', 'spreadsheet', 'spring-context-di-reasoning',
    'spring-kotlin-code-review', 'spring-mvc-webflux-api-builder', 'spring-security-configurator-auditor',
    'stacktrace-log-triage', 'teamcity-cli', 'test-suite-builder', 'theme-factory',
    'transaction-consistency-designer', 'transcribe', 'tsdown', 'turborepo', 'ui-website-style', 'unocss',
    'update-docs', 'upgrade-breaking-change-navigator', 'vercel-deploy-claimable', 'vercel-deploy',
    'vercel-labs-web-design-guidelines', 'vertex-ai-api-dev', 'vite', 'vitepress', 'vitest',
    'vue-best-practices', 'vue-router-best-practices', 'vue-testing-best-practices', 'vue',
    'vueuse-functions', 'webapp-testing', 'webgpu-threejs-tsl', 'yeet',
  ],
};
