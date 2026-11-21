export interface AndroidCliSkill {
  name: string;
  category: 'GenAI & On-Device' | 'Architecture & Navigation' | 'Compliance & Security' | 'Performance & Tools' | 'Multiplatform & Wear';
  description: string;
  recommendedAgent: 'Antigravity' | 'Claude Code' | 'Codex' | 'Any Coding Agent';
}

export const ANDROID_CLI_SKILLS: AndroidCliSkill[] = [
  {
    name: 'mlkit-agent-api',
    category: 'GenAI & On-Device',
    description: 'Builds autonomous on-device agentic workflows in Android apps using ML Kit GenAI Agent API powered by Gemini Nano and AICore. Orchestrates local reasoning loops, typed tool dispatch with @AppFunctionDeclaration, and session persistence on-device.',
    recommendedAgent: 'Antigravity'
  },
  {
    name: 'ml-kit-genai-prompt-api',
    category: 'GenAI & On-Device',
    description: 'Implements ML Kit GenAI Prompt API for sending natural language requests on-device to Gemini Nano with structured JSON output, prefix caching, and on-device privacy preservation.',
    recommendedAgent: 'Antigravity'
  },
  {
    name: 'litert-lm',
    category: 'GenAI & On-Device',
    description: 'Runs open text LLMs on Android devices (CPU or GPU) using the LiteRT-LM Kotlin API (Gemma, Qwen, Llama, Phi) with streamed multi-turn Conversation and Compose screen integration.',
    recommendedAgent: 'Any Coding Agent'
  },
  {
    name: 'litert-runtime',
    category: 'GenAI & On-Device',
    description: 'Configures and implements LiteRT (.tflite) on-device inference using CompiledModel API on CPU and GPU with TensorBuffer reuse and Play Services runtime.',
    recommendedAgent: 'Any Coding Agent'
  },
  {
    name: 'r8-analyzer',
    category: 'Performance & Tools',
    description: 'Analyzes Android build files and R8 keep rules to identify redundancies, eliminate overly broad package-wide rules, and optimize APK/AAB size and startup performance.',
    recommendedAgent: 'Claude Code'
  },
  {
    name: 'play-policy-insights',
    category: 'Compliance & Security',
    description: 'Automated auditor designed to verify Android applications against Google Play Policy domains, permissions hygiene, user identity, and data safety declarations.',
    recommendedAgent: 'Any Coding Agent'
  },
  {
    name: 'verified-email',
    category: 'Compliance & Security',
    description: 'Provides workflow for implementing verified email retrieval on Android Credential Manager API for secure, OTP-less zero-friction sign-ups using Google identity.',
    recommendedAgent: 'Any Coding Agent'
  },
  {
    name: 'restore-credentials',
    category: 'Compliance & Security',
    description: 'Implements Android Restore Credentials using androidx.credentials to enable silent user sign-in on new devices after backup restores.',
    recommendedAgent: 'Any Coding Agent'
  },
  {
    name: 'navigation-3',
    category: 'Architecture & Navigation',
    description: 'Jetpack Navigation 3 implementation patterns: deep links, multiple backstacks, adaptive two-pane layouts, and Hilt/ViewModel interoperability.',
    recommendedAgent: 'Codex'
  },
  {
    name: 'navigation-event',
    category: 'Architecture & Navigation',
    description: 'Intercepts back gestures and runs Predictive Back animations using androidx.navigationevent in Compose Android.',
    recommendedAgent: 'Any Coding Agent'
  },
  {
    name: 'migrate-xml-views-to-jetpack-compose',
    category: 'Architecture & Navigation',
    description: 'Provides structured migration workflow for converting legacy XML layouts into modern declarative Jetpack Compose components.',
    recommendedAgent: 'Any Coding Agent'
  },
  {
    name: 'testing-setup',
    category: 'Performance & Tools',
    description: 'Analyzes and creates testing strategy for Android apps: unit tests, UI Compose tests, screenshot testing, and end-to-end integration harnesses.',
    recommendedAgent: 'Any Coding Agent'
  },
  {
    name: 'media3-cast-integration',
    category: 'Performance & Tools',
    description: 'Implements Google Cast support in Android apps using Jetpack Media3 for both Compose and View-based UIs.',
    recommendedAgent: 'Any Coding Agent'
  },
  {
    name: 'play-billing-library-version-upgrade',
    category: 'Compliance & Security',
    description: 'Provides upgrade pathways for migrating to the latest stable Google Play Billing Library (PBL) specifications.',
    recommendedAgent: 'Any Coding Agent'
  },
  {
    name: 'projected-hardware',
    category: 'Multiplatform & Wear',
    description: 'Instructions and workflows for accessing hardware on Android XR projected devices like intelligent eyewear, audio glasses, and display glasses.',
    recommendedAgent: 'Any Coding Agent'
  },
  {
    name: 'wear-compose-m3',
    category: 'Multiplatform & Wear',
    description: 'Wear OS Compose Material 3 wearable app development using AppScaffold, ScreenScaffold, TransformingLazyColumn, and ambient mode.',
    recommendedAgent: 'Any Coding Agent'
  },
  {
    name: 'wear-widgets',
    category: 'Multiplatform & Wear',
    description: 'Builds Wear OS widgets using Glance Wear and Remote Compose primitives with interactive click actions and widget picker previews.',
    recommendedAgent: 'Any Coding Agent'
  }
];

export const ANDROID_CLI_METADATA = {
  version: '1.1.16717390',
  binaryPath: '/usr/local/bin/android',
  sdkPath: '/root/Android/Sdk',
  shortLink: 'http://goo.gle/download_cli',
  destinationUrl: 'https://developer.android.com/tools/agents',
  installed: true,
  lastVerified: new Date().toISOString()
};
