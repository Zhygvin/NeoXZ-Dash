export type ManifestSourceType = 'variant' | 'flavor' | 'main' | 'library';

export interface ManifestSource {
  id: string;
  name: string;
  type: ManifestSourceType;
  priority: number; // 1 = highest (variant), 4 = lowest (library)
  filePath: string;
  color: string;
  content: string;
  description: string;
  elementCount: number;
}

export interface MergedManifestNode {
  id: string;
  tag: string;
  name?: string;
  sourceId: string;
  sourceName: string;
  sourceFile: string;
  sourceType: ManifestSourceType;
  action: 'ADDED' | 'MERGED' | 'REPLACED' | 'REMOVED';
  attributes: Record<string, string>;
  mergeMarker?: string; // e.g. tools:node="remove", tools:replace="android:allowBackup"
  conflictReason?: string;
  children?: MergedManifestNode[];
}

export interface ManifestMergeConflict {
  id: string;
  tag: string;
  componentName: string;
  attributeName: string;
  sources: {
    sourceName: string;
    value: string;
    priority: number;
  }[];
  resolvedValue: string;
  resolutionStrategy: 'PRIORITY_OVERRIDE' | 'TOOLS_REPLACE' | 'TOOLS_REMOVE' | 'MERGE_DEFAULT';
  markerApplied?: string;
  status: 'RESOLVED' | 'WARNING' | 'ERROR';
}

export interface ManifestMergeReport {
  timestamp: string;
  targetVariant: string;
  totalSources: number;
  totalElements: number;
  conflictsCount: number;
  durationMs: number;
  logs: string[];
  dssChecksum: string;
  specificationUrl: string;
}

export interface ManifestMarkerDefinition {
  marker: string;
  attribute: string;
  description: string;
  exampleSnippet: string;
  commonUseCases: string;
}
