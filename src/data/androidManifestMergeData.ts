import {
  ManifestSource,
  MergedManifestNode,
  ManifestMergeConflict,
  ManifestMarkerDefinition
} from '../types/androidManifestMerge';

export const MANIFEST_SOURCES: ManifestSource[] = [
  {
    id: 'src-release',
    name: 'Build Variant (:app:release)',
    type: 'variant',
    priority: 1, // Highest
    filePath: 'android/app/src/release/AndroidManifest.xml',
    color: '#a855f7', // purple
    description: 'Variant-level configuration overriding main manifest. Strips sensitive tracking permissions and defines production node service.',
    elementCount: 4,
    content: `<?xml version="1.0" encoding="utf-8"?>
<!-- Priority 1 (Highest): Build Variant Manifest (:app:release) -->
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:tools="http://schemas.android.com/tools"
    package="com.neoxz.enterprise.dss">

    <!-- Explicitly remove legacy location/telemetry permissions injected by 3rd party libraries -->
    <uses-permission
        android:name="android.permission.ACCESS_FINE_LOCATION"
        tools:node="remove" />

    <uses-permission
        android:name="android.permission.READ_PHONE_STATE"
        tools:node="remove" />

    <application
        android:allowBackup="false"
        android:theme="@style/Theme.NeoxzDSS.Sovereign"
        android:isMonitoringToolType="security"
        tools:replace="android:allowBackup,android:theme">

        <!-- Sovereign DSS Production Node Service -->
        <service
            android:name=".service.DssBackgroundHandshakeService"
            android:exported="false"
            android:foregroundServiceType="dataSync"
            tools:node="replace">
            <meta-data
                android:name="dss.node.environment"
                android:value="PRODUCTION_SOVEREIGN_TIER" />
        </service>
    </application>
</manifest>`
  },
  {
    id: 'src-main',
    name: 'Main App Module (:app:main)',
    type: 'main',
    priority: 3,
    filePath: 'android/app/src/main/AndroidManifest.xml',
    color: '#06b6d4', // cyan
    description: 'Core baseline application manifest declaring activities, intent filters, core permissions, and placeholder variables.',
    elementCount: 8,
    content: `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:tools="http://schemas.android.com/tools">

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
    <uses-permission android:name="android.permission.USE_BIOMETRIC" />

    <application
        android:allowBackup="true"
        android:fullBackupContent="false"
        android:icon="@android:drawable/sym_def_app_icon"
        android:label="\${appLabel}"
        android:roundIcon="@android:drawable/sym_def_app_icon"
        android:supportsRtl="true"
        android:theme="@style/Theme.NeoxzDSS"
        tools:targetApi="35">

        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:label="\${appLabel}">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <service
            android:name=".service.DssBackgroundHandshakeService"
            android:exported="false"
            android:foregroundServiceType="dataSync" />
    </application>
</manifest>`
  },
  {
    id: 'src-core-dss',
    name: 'Library Module (:core-dss)',
    type: 'library',
    priority: 4, // Lowest
    filePath: 'android/core-dss/src/main/AndroidManifest.xml',
    color: '#10b981', // emerald
    description: 'Cryptographic core library declaring biometric permissions and ContentProvider for sovereign node IPC ledger sharing.',
    elementCount: 4,
    content: `<?xml version="1.0" encoding="utf-8"?>
<!-- Priority 4 (Library): Core DSS Cryptographic Module (:core-dss) -->
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="com.neoxz.dss.core">

    <uses-permission android:name="android.permission.USE_BIOMETRIC" />
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />

    <application>
        <!-- Sovereign Settlement Content Provider for Node IPC -->
        <provider
            android:name="com.neoxz.dss.core.provider.SovereignLedgerProvider"
            android:authorities="\${applicationId}.sovereign.provider"
            android:exported="false"
            android:grantUriPermissions="true" />
    </application>
</manifest>`
  },
  {
    id: 'src-mesh',
    name: 'Feature Library (:feature-sovereign-mesh)',
    type: 'library',
    priority: 4, // Lowest
    filePath: 'android/feature-sovereign-mesh/src/main/AndroidManifest.xml',
    color: '#34d399', // teal
    description: 'Background mesh service declaring notification privileges and dataSync foreground service types.',
    elementCount: 3,
    content: `<?xml version="1.0" encoding="utf-8"?>
<!-- Priority 4 (Library): Sovereign Mesh Handshake Feature (:feature-sovereign-mesh) -->
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="com.neoxz.dss.mesh">

    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_DATA_SYNC" />

    <application>
        <service
            android:name="com.neoxz.dss.mesh.service.MeshHandshakeWorker"
            android:exported="false"
            android:foregroundServiceType="dataSync" />
    </application>
</manifest>`
  }
];

export const MERGED_MANIFEST_NODES: MergedManifestNode[] = [
  {
    id: 'node-manifest-root',
    tag: 'manifest',
    sourceId: 'src-main',
    sourceName: 'Main App Module',
    sourceFile: 'android/app/src/main/AndroidManifest.xml',
    sourceType: 'main',
    action: 'MERGED',
    attributes: {
      'xmlns:android': 'http://schemas.android.com/apk/res/android',
      'xmlns:tools': 'http://schemas.android.com/tools',
      'package': 'com.neoxz.enterprise.dss'
    }
  },
  {
    id: 'node-perm-internet',
    tag: 'uses-permission',
    name: 'android.permission.INTERNET',
    sourceId: 'src-main',
    sourceName: 'Main App Module',
    sourceFile: 'android/app/src/main/AndroidManifest.xml',
    sourceType: 'main',
    action: 'MERGED',
    attributes: {
      'android:name': 'android.permission.INTERNET'
    },
    conflictReason: 'Defined in :app:main and :core-dss. Duplicate merged seamlessly.'
  },
  {
    id: 'node-perm-network',
    tag: 'uses-permission',
    name: 'android.permission.ACCESS_NETWORK_STATE',
    sourceId: 'src-main',
    sourceName: 'Main App Module',
    sourceFile: 'android/app/src/main/AndroidManifest.xml',
    sourceType: 'main',
    action: 'MERGED',
    attributes: {
      'android:name': 'android.permission.ACCESS_NETWORK_STATE'
    }
  },
  {
    id: 'node-perm-notif',
    tag: 'uses-permission',
    name: 'android.permission.POST_NOTIFICATIONS',
    sourceId: 'src-main',
    sourceName: 'Main App Module',
    sourceFile: 'android/app/src/main/AndroidManifest.xml',
    sourceType: 'main',
    action: 'MERGED',
    attributes: {
      'android:name': 'android.permission.POST_NOTIFICATIONS'
    }
  },
  {
    id: 'node-perm-biometric',
    tag: 'uses-permission',
    name: 'android.permission.USE_BIOMETRIC',
    sourceId: 'src-main',
    sourceName: 'Main App Module',
    sourceFile: 'android/app/src/main/AndroidManifest.xml',
    sourceType: 'main',
    action: 'MERGED',
    attributes: {
      'android:name': 'android.permission.USE_BIOMETRIC'
    }
  },
  {
    id: 'node-perm-fg',
    tag: 'uses-permission',
    name: 'android.permission.FOREGROUND_SERVICE_DATA_SYNC',
    sourceId: 'src-mesh',
    sourceName: 'Feature Library (:feature-sovereign-mesh)',
    sourceFile: 'android/feature-sovereign-mesh/src/main/AndroidManifest.xml',
    sourceType: 'library',
    action: 'ADDED',
    attributes: {
      'android:name': 'android.permission.FOREGROUND_SERVICE_DATA_SYNC'
    }
  },
  {
    id: 'node-perm-location-remove',
    tag: 'uses-permission',
    name: 'android.permission.ACCESS_FINE_LOCATION',
    sourceId: 'src-release',
    sourceName: 'Build Variant (:app:release)',
    sourceFile: 'android/app/src/release/AndroidManifest.xml',
    sourceType: 'variant',
    action: 'REMOVED',
    attributes: {
      'android:name': 'android.permission.ACCESS_FINE_LOCATION',
      'tools:node': 'remove'
    },
    mergeMarker: 'tools:node="remove"',
    conflictReason: 'Injected by legacy dependencies. Explicitly removed by release variant security policy.'
  },
  {
    id: 'node-perm-phone-remove',
    tag: 'uses-permission',
    name: 'android.permission.READ_PHONE_STATE',
    sourceId: 'src-release',
    sourceName: 'Build Variant (:app:release)',
    sourceFile: 'android/app/src/release/AndroidManifest.xml',
    sourceType: 'variant',
    action: 'REMOVED',
    attributes: {
      'android:name': 'android.permission.READ_PHONE_STATE',
      'tools:node': 'remove'
    },
    mergeMarker: 'tools:node="remove"',
    conflictReason: 'Explicitly stripped to ensure zero-telemetry sovereign compliance.'
  },
  {
    id: 'node-application',
    tag: 'application',
    sourceId: 'src-release',
    sourceName: 'Build Variant (:app:release)',
    sourceFile: 'android/app/src/release/AndroidManifest.xml',
    sourceType: 'variant',
    action: 'MERGED',
    attributes: {
      'android:allowBackup': 'false',
      'android:theme': '@style/Theme.NeoxzDSS.Sovereign',
      'android:label': 'NEOXZ DSS Sovereign',
      'android:icon': '@android:drawable/sym_def_app_icon',
      'android:roundIcon': '@android:drawable/sym_def_app_icon',
      'android:supportsRtl': 'true',
      'tools:targetApi': '35',
      'tools:replace': 'android:allowBackup,android:theme'
    },
    mergeMarker: 'tools:replace="android:allowBackup,android:theme"',
    conflictReason: ':app:main declared allowBackup="true" and theme="@style/Theme.NeoxzDSS". Overridden by :app:release using tools:replace.'
  },
  {
    id: 'node-activity-main',
    tag: 'activity',
    name: '.MainActivity',
    sourceId: 'src-main',
    sourceName: 'Main App Module',
    sourceFile: 'android/app/src/main/AndroidManifest.xml',
    sourceType: 'main',
    action: 'ADDED',
    attributes: {
      'android:name': '.MainActivity',
      'android:exported': 'true',
      'android:label': 'NEOXZ DSS Sovereign'
    }
  },
  {
    id: 'node-service-handshake',
    tag: 'service',
    name: '.service.DssBackgroundHandshakeService',
    sourceId: 'src-release',
    sourceName: 'Build Variant (:app:release)',
    sourceFile: 'android/app/src/release/AndroidManifest.xml',
    sourceType: 'variant',
    action: 'REPLACED',
    attributes: {
      'android:name': '.service.DssBackgroundHandshakeService',
      'android:exported': 'false',
      'android:foregroundServiceType': 'dataSync',
      'tools:node': 'replace'
    },
    mergeMarker: 'tools:node="replace"',
    conflictReason: 'Replaces the baseline service definition from :app:main with release production metadata.'
  },
  {
    id: 'node-provider-ledger',
    tag: 'provider',
    name: 'com.neoxz.dss.core.provider.SovereignLedgerProvider',
    sourceId: 'src-core-dss',
    sourceName: 'Library Module (:core-dss)',
    sourceFile: 'android/core-dss/src/main/AndroidManifest.xml',
    sourceType: 'library',
    action: 'ADDED',
    attributes: {
      'android:name': 'com.neoxz.dss.core.provider.SovereignLedgerProvider',
      'android:authorities': 'com.neoxz.enterprise.dss.sovereign.provider',
      'android:exported': 'false',
      'android:grantUriPermissions': 'true'
    },
    conflictReason: 'Placeholder \${applicationId}.sovereign.provider successfully substituted with build namespace.'
  },
  {
    id: 'node-service-mesh',
    tag: 'service',
    name: 'com.neoxz.dss.mesh.service.MeshHandshakeWorker',
    sourceId: 'src-mesh',
    sourceName: 'Feature Library (:feature-sovereign-mesh)',
    sourceFile: 'android/feature-sovereign-mesh/src/main/AndroidManifest.xml',
    sourceType: 'library',
    action: 'ADDED',
    attributes: {
      'android:name': 'com.neoxz.dss.mesh.service.MeshHandshakeWorker',
      'android:exported': 'false',
      'android:foregroundServiceType': 'dataSync'
    }
  }
];

export const MANIFEST_CONFLICTS: ManifestMergeConflict[] = [
  {
    id: 'conflict-allow-backup',
    tag: 'application',
    componentName: 'application',
    attributeName: 'android:allowBackup',
    sources: [
      { sourceName: 'Main App Module (:app:main)', value: 'true', priority: 3 },
      { sourceName: 'Build Variant (:app:release)', value: 'false', priority: 1 }
    ],
    resolvedValue: 'false',
    resolutionStrategy: 'TOOLS_REPLACE',
    markerApplied: 'tools:replace="android:allowBackup"',
    status: 'RESOLVED'
  },
  {
    id: 'conflict-theme',
    tag: 'application',
    componentName: 'application',
    attributeName: 'android:theme',
    sources: [
      { sourceName: 'Main App Module (:app:main)', value: '@style/Theme.NeoxzDSS', priority: 3 },
      { sourceName: 'Build Variant (:app:release)', value: '@style/Theme.NeoxzDSS.Sovereign', priority: 1 }
    ],
    resolvedValue: '@style/Theme.NeoxzDSS.Sovereign',
    resolutionStrategy: 'TOOLS_REPLACE',
    markerApplied: 'tools:replace="android:theme"',
    status: 'RESOLVED'
  },
  {
    id: 'conflict-handshake-service',
    tag: 'service',
    componentName: '.service.DssBackgroundHandshakeService',
    attributeName: 'tools:node',
    sources: [
      { sourceName: 'Main App Module (:app:main)', value: '<service android:name="..." /> (no meta-data)', priority: 3 },
      { sourceName: 'Build Variant (:app:release)', value: '<service ...><meta-data .../></service>', priority: 1 }
    ],
    resolvedValue: 'Overwritten completely with production release definition',
    resolutionStrategy: 'PRIORITY_OVERRIDE',
    markerApplied: 'tools:node="replace"',
    status: 'RESOLVED'
  },
  {
    id: 'conflict-fine-location',
    tag: 'uses-permission',
    componentName: 'android.permission.ACCESS_FINE_LOCATION',
    attributeName: 'tools:node',
    sources: [
      { sourceName: '3rd Party Dependency AAR', value: 'Demanded by SDK', priority: 4 },
      { sourceName: 'Build Variant (:app:release)', value: 'Stripped via tools:node="remove"', priority: 1 }
    ],
    resolvedValue: 'Omitted from final APK/AAB bundle',
    resolutionStrategy: 'TOOLS_REMOVE',
    markerApplied: 'tools:node="remove"',
    status: 'RESOLVED'
  }
];

export const MANIFEST_MARKERS_CATALOG: ManifestMarkerDefinition[] = [
  {
    marker: 'tools:node="merge"',
    attribute: 'tools:node',
    description: 'Merge this element and all child elements with matching lower-priority elements (Default behavior).',
    exampleSnippet: '<activity android:name=".MainActivity" tools:node="merge" />',
    commonUseCases: 'Combining activities or permissions across flavors without overwriting existing intent-filters.'
  },
  {
    marker: 'tools:node="replace"',
    attribute: 'tools:node',
    description: 'Replace lower-priority element entirely with this element, including all attributes and children.',
    exampleSnippet: '<service android:name=".DssService" tools:node="replace" />',
    commonUseCases: 'Injecting specialized meta-data or replacing placeholder services in release variants.'
  },
  {
    marker: 'tools:node="remove"',
    attribute: 'tools:node',
    description: 'Remove this element completely from the merged manifest output.',
    exampleSnippet: '<uses-permission android:name="android.permission.READ_PHONE_STATE" tools:node="remove" />',
    commonUseCases: 'Stripping invasive or unused permissions added by third-party transitive dependencies.'
  },
  {
    marker: 'tools:node="removeAll"',
    attribute: 'tools:node',
    description: 'Remove all elements of this type from the merged manifest.',
    exampleSnippet: '<property android:name="android.adservices.AD_SERVICES_CONFIG" tools:node="removeAll" />',
    commonUseCases: 'Eliminating entire categories of tracking properties or intent-filters.'
  },
  {
    marker: 'tools:replace="attribute1,attribute2"',
    attribute: 'tools:replace',
    description: 'Explicitly declares which specific conflicting attributes from a higher-priority manifest override lower-priority values.',
    exampleSnippet: '<application android:allowBackup="false" android:theme="@style/AppTheme" tools:replace="android:allowBackup,android:theme" />',
    commonUseCases: 'Resolving manifest merger conflict errors when a library defines a different theme, icon, or allowBackup flag.'
  },
  {
    marker: 'tools:node="strict"',
    attribute: 'tools:node',
    description: 'Fails the build if the lower-priority element attributes do not match the higher-priority element attributes exactly.',
    exampleSnippet: '<activity android:name=".AuthActivity" tools:node="strict" />',
    commonUseCases: 'Security audits ensuring downstream libraries cannot silently alter component configurations.'
  }
];

export const GENERATED_MERGED_MANIFEST_XML = `<?xml version="1.0" encoding="utf-8"?>
<!-- Generated by Android Manifest Merger Engine (AGP 8.8.0 / Android 15 Target SDK 35) -->
<!-- Specification: developer.android.com/studio/build/manage-manifests#merge-manifests -->
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="com.neoxz.enterprise.dss">

    <!-- Permissions merged from [:app:main] and [:core-dss] -->
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
    <uses-permission android:name="android.permission.USE_BIOMETRIC" />

    <!-- Ingested from [:feature-sovereign-mesh] -->
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_DATA_SYNC" />

    <!-- ACCESS_FINE_LOCATION and READ_PHONE_STATE stripped via tools:node="remove" -->

    <application
        android:allowBackup="false"
        android:fullBackupContent="false"
        android:icon="@android:drawable/sym_def_app_icon"
        android:label="NEOXZ DSS Sovereign"
        android:roundIcon="@android:drawable/sym_def_app_icon"
        android:supportsRtl="true"
        android:theme="@style/Theme.NeoxzDSS.Sovereign"
        android:isMonitoringToolType="security">

        <!-- Baseline activity from [:app:main] -->
        <activity
            android:name="com.neoxz.enterprise.dss.MainActivity"
            android:exported="true"
            android:label="NEOXZ DSS Sovereign">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <!-- Replaced by [:app:release] via tools:node="replace" -->
        <service
            android:name="com.neoxz.enterprise.dss.service.DssBackgroundHandshakeService"
            android:exported="false"
            android:foregroundServiceType="dataSync">
            <meta-data
                android:name="dss.node.environment"
                android:value="PRODUCTION_SOVEREIGN_TIER" />
        </service>

        <!-- Sovereign Ledger ContentProvider from [:core-dss] -->
        <provider
            android:name="com.neoxz.dss.core.provider.SovereignLedgerProvider"
            android:authorities="com.neoxz.enterprise.dss.sovereign.provider"
            android:exported="false"
            android:grantUriPermissions="true" />

        <!-- Mesh Handshake Worker from [:feature-sovereign-mesh] -->
        <service
            android:name="com.neoxz.dss.mesh.service.MeshHandshakeWorker"
            android:exported="false"
            android:foregroundServiceType="dataSync" />

    </application>

</manifest>`;
