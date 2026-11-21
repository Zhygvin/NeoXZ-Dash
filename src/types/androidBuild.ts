export type AndroidSyncStatus = 'SYNCED' | 'SYNCING' | 'NEEDS_SYNC' | 'FAILED';

export interface AndroidSyncStep {
  id: string;
  name: string;
  stage: number;
  status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED';
  durationMs: number;
  details: string;
}

export interface AndroidBuildConfigFile {
  id: string;
  path: string;
  fileName: string;
  fileType: 'kts' | 'toml' | 'properties' | 'xml';
  content: string;
  lastModified: string;
  description: string;
  isModifiedByUser?: boolean;
}

export interface AndroidDependency {
  id: string;
  group: string;
  name: string;
  version: string;
  scope: 'implementation' | 'api' | 'ksp' | 'testImplementation' | 'androidTestImplementation';
  repository: 'google()' | 'mavenCentral()' | 'gradlePluginPortal()' | 'sovereignMaven()';
  resolvedVersion: string;
  description: string;
  isUpToDate: boolean;
}

export interface AndroidBuildVariant {
  name: string;
  buildType: 'debug' | 'release' | 'sovereign';
  flavor?: string;
  applicationId: string;
  versionCode: number;
  versionName: string;
  minSdk: number;
  targetSdk: number;
  compileSdk: number;
  isMinifyEnabled: boolean;
  isShrinkResources: boolean;
  signingConfig: 'debug' | 'release-sovereign' | 'dss-keystore';
  artifactName: string;
}

export interface AndroidBuildMetrics {
  agpVersion: string;
  gradleVersion: string;
  kotlinVersion: string;
  compileSdk: number;
  targetSdk: number;
  minSdk: number;
  daemonPid: number;
  jvmMemoryMb: {
    allocated: number;
    used: number;
    max: number;
  };
  daemonUptimeSeconds: number;
  configurationCacheEnabled: boolean;
  configurationCacheHit: boolean;
  buildCacheHitRate: number;
  parallelExecutionEnabled: boolean;
  lastSyncTimestamp: string;
  lastSyncDurationMs: number;
  lastSyncExitCode: number;
  totalModules: number;
  totalDependencies: number;
}

export interface AndroidSyncExecutionResult {
  success: boolean;
  timestamp: string;
  durationMs: number;
  exitCode: number;
  steps: AndroidSyncStep[];
  logs: string[];
  metrics: AndroidBuildMetrics;
  dssSignature: string;
}
