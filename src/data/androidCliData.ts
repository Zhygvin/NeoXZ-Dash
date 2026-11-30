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
    name: 'phone-number-verification',
    category: 'Compliance & Security',
    description: 'Verifies user phone numbers without SMS OTP using Android Credential Manager DigitalCredential API, OpenID4VP, and carrier-issued TS.43 tokens with dc-authorization+sd-jwt DCQL queries.',
    recommendedAgent: 'Any Coding Agent'
  },
  {
    name: 'wear-widgets',
    category: 'Multiplatform & Wear',
    description: 'Builds Wear OS widgets using Glance Wear and Remote Compose primitives with interactive click actions and widget picker previews.',
    recommendedAgent: 'Any Coding Agent'
  }
];

export interface AndroidCliCommandSpec {
  command: string;
  category: 'Project & Build' | 'Devices & UI' | 'Docs & Skills' | 'Diagnostics & IDE';
  syntax: string;
  summary: string;
}

export const ANDROID_CLI_PLUGIN_COMMANDS: AndroidCliCommandSpec[] = [
  { command: 'create', category: 'Project & Build', syntax: 'android create <template> --name="..." --output=...', summary: 'Create new Android projects from official templates with minSdk and namespace options.' },
  { command: 'build', category: 'Project & Build', syntax: 'android build [<reference>] [-- <build_args>]', summary: 'Build Android artifacts cleanly from declarative build references.' },
  { command: 'analyze', category: 'Project & Build', syntax: 'android analyze [--analysis=basic|optimization] [--format=json] <path>', summary: 'Inspect AAB, APK, JAR, and AAR artifacts for size, structure, and optimization.' },
  { command: 'describe', category: 'Project & Build', syntax: 'android describe [--project_dir=PARAM]', summary: 'Generate descriptive project metadata JSON locating build targets and APK outputs.' },
  { command: 'install', category: 'Devices & UI', syntax: 'android install [--apks=...] [--use-delta-install] [<ref>]', summary: 'Incremental delta APK installation onto devices or emulators without launch.' },
  { command: 'run', category: 'Devices & UI', syntax: 'android run [--activity=...] [--debug] [--type=ACTIVITY]', summary: 'Deploy and launch Android apps, tiles, complications, or widgets.' },
  { command: 'layout', category: 'Devices & UI', syntax: 'android layout [--flat] [--full] [-p]', summary: 'Dump the live UI hierarchy JSON tree including interactions, states, and bounds.' },
  { command: 'screen', category: 'Devices & UI', syntax: 'android screen capture --annotate -o <file.png> | resolve', summary: 'Capture device screenshots, draw numbered region annotations, and resolve coordinates.' },
  { command: 'input', category: 'Devices & UI', syntax: 'android input tap|text|swipe|scroll|key', summary: 'Perform UI gestures and text entry against matched UI selectors.' },
  { command: 'emulator', category: 'Devices & UI', syntax: 'android emulator create|list|start|stop|remove', summary: 'Manage Android Virtual Devices (AVDs) across create, start, and teardown.' },
  { command: 'device', category: 'Devices & UI', syntax: 'android device hub|remote', summary: 'Launch real-time device mirroring hub or manage remote physical device reservations.' },
  { command: 'preview', category: 'Devices & UI', syntax: 'android preview list|render', summary: 'Render Jetpack Compose @Preview functions to PNG and component trees without a device.' },
  { command: 'docs', category: 'Docs & Skills', syntax: 'android docs search "<keywords>" | fetch kb://...', summary: 'Search and fetch official developer guides from the Android Knowledge Base.' },
  { command: 'skills', category: 'Docs & Skills', syntax: 'android skills list|find|add|remove|update', summary: 'Discover, install, and update Android agent skills in the local workspace.' },
  { command: 'sdk', category: 'Diagnostics & IDE', syntax: 'android sdk list|install|update|remove', summary: 'Install, update, and manage Android SDK platforms and build-tools packages.' },
  { command: 'studio', category: 'Diagnostics & IDE', syntax: 'android studio check|analyze-file|find-usages|version-lookup', summary: 'Connect to a running Android Studio instance for PSI analysis and Maven version lookup.' },
  { command: 'profiler', category: 'Diagnostics & IDE', syntax: 'android profiler heapdump|systemtrace|session', summary: 'Capture JVM heap dumps and Perfetto CPU/GPU/Compose system traces.' },
  { command: 'signals', category: 'Diagnostics & IDE', syntax: 'android signals context|crashes|heaps', summary: 'Query Crashlytics field stability telemetry, crash clusters, and heap events.' },
  { command: 'info', category: 'Diagnostics & IDE', syntax: 'android info [sdk|version|launcher_version]', summary: 'Print active SDK home path, CLI version, and environment variables.' },
  { command: 'init', category: 'Diagnostics & IDE', syntax: 'android init', summary: 'Initialize Android CLI configuration directories and default embedded skills.' },
  { command: 'auth', category: 'Diagnostics & IDE', syntax: 'android auth login|status|logout', summary: 'Manage Google developer authentication state for Android CLI.' },
  { command: 'completion', category: 'Diagnostics & IDE', syntax: 'android completion [bash|zsh]', summary: 'Generate or install shell autocomplete configuration.' },
  { command: 'update', category: 'Diagnostics & IDE', syntax: 'android update [--url=PARAM]', summary: 'Self-update the local Android CLI binary to the latest channel release.' }
];

export const ANDROID_CLI_PLUGIN_MANIFEST = {
  marketplace: 'android/android-cli-plugin',
  pluginIdentifier: 'android-cli@android-cli-plugin',
  name: 'android-cli',
  displayName: 'Android CLI',
  version: '1.1.16919734',
  license: 'Apache-2.0',
  owner: 'Google / Android',
  author: 'Android Developer Tools Team',
  repository: 'https://github.com/android/android-cli-plugin',
  homepage: 'https://developer.android.com/tools/agents/android-cli',
  commitSha: 'b11f9c13414db53cc328530d14968e2fad726fb7',
  skillName: 'android-cli',
  skillPath: '.agents/skills/android-cli/SKILL.md',
  licensePath: '.agents/skills/android-cli/LICENSE.txt',
  skillSha256: 'd53f24079877c8fc69b7a6115a77a76c8c7f40716ba089fd738c10514bf11d4c',
  marketplaceManifests: [
    '.agents/plugins/marketplace.json',
    '.claude-plugin/marketplace.json',
    '.agents/plugins/android-cli/.codex-plugin/plugin.json',
    '.agents/plugins/android-cli/.claude-plugin/plugin.json'
  ],
  installCommands: {
    marketplaceAdd: '/plugin marketplace add android/android-cli-plugin',
    pluginInstall: '/plugin install android-cli@android-cli-plugin',
    cliBinaryLinuxX64: 'curl -fsSL https://dl.google.com/android/cli/latest/linux_x86_64/install.sh | bash'
  },
  commands: ANDROID_CLI_PLUGIN_COMMANDS
};

export const ANDROID_CLI_SDK_SPEC = {
  usage: 'android sdk [-h] [--ignore-outdated-xmls] [--platform=PARAM] [COMMAND]',
  description:
    'Manages the Android SDK installation. Includes commands to install, update, remove, and list available and installed SDK packages.',
  platforms: [
    { value: '', label: 'Host Default' },
    { value: 'linux_x86_64', label: 'linux_x86_64' },
    { value: 'linux_arm64', label: 'linux_arm64' },
    { value: 'mac_arm64', label: 'mac_arm64' },
    { value: 'mac_x86_64', label: 'mac_x86_64' },
    { value: 'windows_x86', label: 'windows_x86' }
  ] as const,
  subcommands: [
    { name: 'list', description: 'Lists installed and available SDK packages' },
    { name: 'install', description: 'Installs SDK packages (<package>[@<version>]...)' },
    { name: 'update', description: 'Updates one or all packages to the latest version' },
    { name: 'remove', description: 'Removes packages from the SDK' }
  ] as const,
  commonPackages: [
    'platform-tools',
    'platforms/android-35',
    'platforms/android-34',
    'build-tools/35.0.0',
    'cmdline-tools/latest',
    'emulator'
  ],
  helpText: `Usage: android sdk [-h] [--ignore-outdated-xmls] [--platform=PARAM] [COMMAND]
Manages the Android SDK installation. Includes commands to install, update,
remove, and list available and installed SDK packages

Options:
      --ignore-outdated-xmls  When installing or updating packages, do
                              not update other packages' XML files
      --platform=PARAM        Target platform <os>_<arch> (for example,
                              linux_x86_64, mac_arm64, or windows_x86);
                              defaults to the current host
  -h, --help                  Show this help message and exit

Commands:
  install  Installs SDK packages
  list     Lists installed and available SDK packages
  remove   Removes packages from the SDK
  update   Updates one or all packages to the latest version

Examples:
  android sdk list --all
  android sdk install platforms/android-30@2 platforms/android-34
  android sdk --platform=linux_x86_64 --ignore-outdated-xmls update`
};

export const ANDROID_CLI_METADATA = {
  version: '1.1.16919734',
  binaryPath: '/usr/local/bin/android',
  localBinPath: '/root/.local/bin/android',
  sdkPath: '/root/Android/Sdk',
  shortLink: 'http://goo.gle/download_cli',
  destinationUrl: 'https://developer.android.com/tools/agents',
  installed: true,
  pluginInstalled: true,
  pluginIdentifier: ANDROID_CLI_PLUGIN_MANIFEST.pluginIdentifier,
  marketplace: ANDROID_CLI_PLUGIN_MANIFEST.marketplace,
  lastVerified: new Date().toISOString()
};

