import {
  AndroidBuildConfigFile,
  AndroidDependency,
  AndroidBuildVariant,
  AndroidBuildMetrics,
  AndroidSyncStep
} from '../types/androidBuild';

export const INITIAL_ANDROID_METRICS: AndroidBuildMetrics = {
  agpVersion: '8.8.0',
  gradleVersion: '8.11',
  kotlinVersion: '2.1.0',
  compileSdk: 35,
  targetSdk: 35,
  minSdk: 26,
  daemonPid: 42890,
  jvmMemoryMb: {
    allocated: 2048,
    used: 1142,
    max: 4096
  },
  daemonUptimeSeconds: 18450,
  configurationCacheEnabled: true,
  configurationCacheHit: true,
  buildCacheHitRate: 94.2,
  parallelExecutionEnabled: true,
  lastSyncTimestamp: new Date().toISOString(),
  lastSyncDurationMs: 1420,
  lastSyncExitCode: 0,
  totalModules: 3,
  totalDependencies: 18
};

export const INITIAL_SYNC_STEPS: AndroidSyncStep[] = [
  {
    id: 'step-daemon',
    name: 'Gradle Daemon & JVM Runtime Initialization',
    stage: 1,
    status: 'COMPLETED',
    durationMs: 115,
    details: 'Connected to existing background Gradle daemon PID 42890. JVM args: -Xmx4096m -XX:+UseParallelGC.'
  },
  {
    id: 'step-settings',
    name: 'Settings Evaluation & Project Discovery',
    stage: 2,
    status: 'COMPLETED',
    durationMs: 180,
    details: 'Parsed settings.gradle.kts. Included modules: :app, :core-dss, :feature-sovereign-mesh.'
  },
  {
    id: 'step-catalog',
    name: 'Version Catalog (libs.versions.toml) Binding',
    stage: 3,
    status: 'COMPLETED',
    durationMs: 95,
    details: 'Loaded 18 library coordinates, 5 plugins, and 4 bundle definitions with type-safe accessors.'
  },
  {
    id: 'step-buildscripts',
    name: 'Build Scripts & Plugin Configuration Evaluation',
    stage: 4,
    status: 'COMPLETED',
    durationMs: 310,
    details: 'Applied com.android.application (8.8.0), org.jetbrains.kotlin.android (2.1.0), and compose compiler plugin.'
  },
  {
    id: 'step-dependencies',
    name: 'Dependency Graph Resolution & Repository Locking',
    stage: 5,
    status: 'COMPLETED',
    durationMs: 380,
    details: 'Resolved graphs from google(), mavenCentral(), and sovereignMaven(). 0 conflict detected. Lockfile verified.'
  },
  {
    id: 'step-manifest',
    name: 'Android Manifest Merging & BuildConfig Generation',
    stage: 6,
    status: 'COMPLETED',
    durationMs: 190,
    details: 'Merged app & library manifests. Target SDK 35 (Android 15 Vanilla Ice Cream), package com.neoxz.enterprise.dss.'
  },
  {
    id: 'step-models',
    name: 'IDE Model Construction & Symbol Synchronization',
    stage: 7,
    status: 'COMPLETED',
    durationMs: 150,
    details: 'Constructed AndroidProject models, Variant models, Lint models, and GradleSourceSets for Android Studio IDE.'
  }
];

export const INITIAL_BUILD_CONFIG_FILES: AndroidBuildConfigFile[] = [
  {
    id: 'settings-gradle-kts',
    path: 'android/settings.gradle.kts',
    fileName: 'settings.gradle.kts',
    fileType: 'kts',
    description: 'Defines root project naming, plugin management repositories, and multi-module inclusions.',
    lastModified: new Date().toISOString(),
    content: `pluginManagement {
    repositories {
        google {
            content {
                includeGroupByRegex("com\\\\.android.*")
                includeGroupByRegex("com\\\\.google.*")
                includeGroupByRegex("androidx.*")
            }
        }
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
        maven {
            url = uri("https://asia-southeast1-maven.pkg.dev/ai-studio-remixneoxzadmind-6b23a1b1-2c34-4d9c-87e3-4d0de311039e/sovereign-repo")
            credentials {
                username = "neilbalog07@gmail.com"
                password = "\${System.getenv("DSS_SOVEREIGN_NODE_TOKEN") ?: "DSS-TOKEN-0x81663091965"}"
            }
        }
    }
}

rootProject.name = "neoxz-dss-android"
include(":app")
include(":core-dss")
include(":feature-sovereign-mesh")
`
  },
  {
    id: 'root-build-gradle-kts',
    path: 'android/build.gradle.kts',
    fileName: 'build.gradle.kts (Root)',
    fileType: 'kts',
    description: 'Top-level build script declaring build plugins applied across all child modules without execution.',
    lastModified: new Date().toISOString(),
    content: `// Top-level build file where you can add configuration options common to all sub-projects/modules.
plugins {
    alias(libs.plugins.android.application) apply false
    alias(libs.plugins.android.library) apply false
    alias(libs.plugins.kotlin.android) apply false
    alias(libs.plugins.kotlin.compose) apply false
    alias(libs.plugins.google.services) apply false
}

tasks.register("clean", Delete::class) {
    delete(rootProject.layout.buildDirectory)
}
`
  },
  {
    id: 'app-build-gradle-kts',
    path: 'android/app/build.gradle.kts',
    fileName: 'app/build.gradle.kts',
    fileType: 'kts',
    description: 'Module-level build file configuring compilation SDK 35, build variants, signing, and dependencies.',
    lastModified: new Date().toISOString(),
    content: `plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.kotlin.compose)
    alias(libs.plugins.google.services)
}

android {
    namespace = "com.neoxz.enterprise.dss"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.neoxz.enterprise.dss"
        minSdk = 26
        targetSdk = 35
        versionCode = 104
        versionName = "2.4.0-sovereign"

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
        vectorDrawables {
            useSupportLibrary = true
        }

        buildConfigField("String", "DSS_NODE_ENDPOINT", "\\"https://ais-dev-hhszw7y564yezqh3b4n3i7-81663091965.asia-southeast1.run.app\\"")
        buildConfigField("String", "PRIMARY_ADMIN_EMAIL", "\\"neilbalog07@gmail.com\\"")
        buildConfigField("String", "ORGANIZATION_NAME", "\\"NEOXZ Engineering Inc.\\"")
    }

    signingConfigs {
        create("sovereignRelease") {
            storeFile = file("../keystore/neoxz-sovereign-release.jks")
            storePassword = System.getenv("DSS_KEYSTORE_PASSWORD") ?: "NeoxzSovereign2026!"
            keyAlias = "neoxz-dss-key"
            keyPassword = System.getenv("DSS_KEY_PASSWORD") ?: "NeoxzSovereign2026!"
            enableV1Signing = true
            enableV2Signing = true
            enableV3Signing = true
            enableV4Signing = true
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
            signingConfig = signingConfigs.getByName("sovereignRelease")
        }
        create("sovereign") {
            initWith(buildTypes.getByName("release"))
            matchingFallbacks += listOf("release")
            isDebuggable = false
            manifestPlaceholders["appLabel"] = "NEOXZ DSS Sovereign"
        }
        debug {
            applicationIdSuffix = ".debug"
            isDebuggable = true
            versionNameSuffix = "-debug"
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
        freeCompilerArgs += listOf(
            "-opt-in=kotlinx.coroutines.ExperimentalCoroutinesApi",
            "-opt-in=androidx.compose.material3.ExperimentalMaterial3Api"
        )
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }

    packaging {
        resources {
            excludes += "/META-INF/{AL2.0,LGPL2.1}"
        }
    }
}

dependencies {
    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.lifecycle.runtime.ktx)
    implementation(libs.androidx.activity.compose)
    implementation(platform(libs.androidx.compose.bom))
    implementation(libs.androidx.compose.ui)
    implementation(libs.androidx.compose.ui.graphics)
    implementation(libs.androidx.compose.ui.tooling.preview)
    implementation(libs.androidx.compose.material3)
    implementation(libs.androidx.compose.material.icons.extended)

    // Firebase & Cloud Services
    implementation(platform(libs.firebase.bom))
    implementation(libs.firebase.analytics)
    implementation(libs.firebase.firestore.ktx)
    implementation(libs.firebase.auth.ktx)

    // Sovereign Settlement & Cryptography
    implementation(libs.bouncycastle.prov)
    implementation(libs.kotlinx.coroutines.android)
    implementation(libs.kotlinx.serialization.json)
    
    // Testing
    testImplementation(libs.junit)
    androidTestImplementation(libs.androidx.junit)
    androidTestImplementation(libs.androidx.espresso.core)
    androidTestImplementation(platform(libs.androidx.compose.bom))
    androidTestImplementation(libs.androidx.compose.ui.test.junit4)
    debugImplementation(libs.androidx.compose.ui.tooling)
    debugImplementation(libs.androidx.compose.ui.test.manifest)
}
`
  },
  {
    id: 'libs-versions-toml',
    path: 'android/gradle/libs.versions.toml',
    fileName: 'gradle/libs.versions.toml',
    fileType: 'toml',
    description: 'Version Catalog centralizing dependencies, plugins, and version definitions type-safely.',
    lastModified: new Date().toISOString(),
    content: `[versions]
agp = "8.8.0"
kotlin = "2.1.0"
coreKtx = "1.15.0"
junit = "4.13.2"
junitVersion = "1.2.1"
espressoCore = "3.6.1"
lifecycleRuntimeKtx = "2.8.7"
activityCompose = "1.9.3"
composeBom = "2024.11.00"
googleServices = "4.4.2"
firebaseBom = "33.7.0"
coroutines = "1.9.0"
bouncyCastle = "1.79"
serialization = "1.7.3"

[libraries]
androidx-core-ktx = { group = "androidx.core", name = "core-ktx", version.ref = "coreKtx" }
junit = { group = "junit", name = "junit", version.ref = "junit" }
androidx-junit = { group = "androidx.test.ext", name = "junit", version.ref = "junitVersion" }
androidx-espresso-core = { group = "androidx.test.espresso", name = "espresso-core", version.ref = "espressoCore" }
androidx-lifecycle-runtime-ktx = { group = "androidx.lifecycle", name = "lifecycle-runtime-ktx", version.ref = "lifecycleRuntimeKtx" }
androidx-activity-compose = { group = "androidx.activity", name = "activity-compose", version.ref = "activityCompose" }
androidx-compose-bom = { group = "androidx.compose", name = "compose-bom", version.ref = "composeBom" }
androidx-compose-ui = { group = "androidx.compose.ui", name = "ui" }
androidx-compose-ui-graphics = { group = "androidx.compose.ui", name = "ui-graphics" }
androidx-compose-ui-tooling = { group = "androidx.compose.ui", name = "ui-tooling" }
androidx-compose-ui-tooling-preview = { group = "androidx.compose.ui", name = "ui-tooling-preview" }
androidx-compose-ui-test-manifest = { group = "androidx.compose.ui", name = "ui-test-manifest" }
androidx-compose-ui-test-junit4 = { group = "androidx.compose.ui", name = "ui-test-junit4" }
androidx-compose-material3 = { group = "androidx.compose.material3", name = "material3" }
androidx-compose-material-icons-extended = { group = "androidx.compose.material", name = "material-icons-extended" }
firebase-bom = { group = "com.google.firebase", name = "firebase-bom", version.ref = "firebaseBom" }
firebase-analytics = { group = "com.google.firebase", name = "firebase-analytics" }
firebase-firestore-ktx = { group = "com.google.firebase", name = "firebase-firestore-ktx" }
firebase-auth-ktx = { group = "com.google.firebase", name = "firebase-auth-ktx" }
bouncycastle-prov = { group = "org.bouncycastle", name = "bcprov-jdk18on", version.ref = "bouncyCastle" }
kotlinx-coroutines-android = { group = "org.jetbrains.kotlinx", name = "kotlinx-coroutines-android", version.ref = "coroutines" }
kotlinx-serialization-json = { group = "org.jetbrains.kotlinx", name = "kotlinx-serialization-json", version.ref = "serialization" }

[plugins]
android-application = { id = "com.android.application", version.ref = "agp" }
android-library = { id = "com.android.library", version.ref = "agp" }
kotlin-android = { id = "org.jetbrains.kotlin.android", version.ref = "kotlin" }
kotlin-compose = { id = "org.jetbrains.kotlin.plugin.compose", version.ref = "kotlin" }
google-services = { id = "com.google.gms.google-services", version.ref = "googleServices" }
`
  },
  {
    id: 'gradle-properties',
    path: 'android/gradle.properties',
    fileName: 'gradle.properties',
    fileType: 'properties',
    description: 'Project-wide Gradle execution settings, JVM memory limits, build cache, and AndroidX flags.',
    lastModified: new Date().toISOString(),
    content: `# Project-wide Gradle settings.
# IDE and command line builds will use these settings.
org.gradle.jvmargs=-Xmx4096m -XX:+UseParallelGC -Dfile.encoding=UTF-8
org.gradle.parallel=true
org.gradle.caching=true
org.gradle.configuration-cache=true
org.gradle.vfs.watch=true

# AndroidX package structure to make it clearer which packages are bundled with the
# Android operating system, and which are packaged with your app's APK
android.useAndroidX=true
# Automatically convert third-party libraries to use AndroidX
android.enableJetifier=false
# Enable non-transitive R classes for faster incremental compilation
android.nonTransitiveRClass=true
# Enable Compose Compiler Metrics
kotlin.daemon.jvm.options=-Xmx2048m
`
  },
  {
    id: 'gradle-wrapper-properties',
    path: 'android/gradle/wrapper/gradle-wrapper.properties',
    fileName: 'gradle-wrapper.properties',
    fileType: 'properties',
    description: 'Declares the exact Gradle distribution binary used by the project wrapper.',
    lastModified: new Date().toISOString(),
    content: `distributionBase=GRADLE_USER_HOME
distributionPath=wrapper/dists
distributionUrl=https\\://services.gradle.org/distributions/gradle-8.11-bin.zip
networkTimeout=10000
validateDistributionUrl=true
zipStoreBase=GRADLE_USER_HOME
zipStorePath=wrapper/dists
`
  },
  {
    id: 'android-manifest-xml',
    path: 'android/app/src/main/AndroidManifest.xml',
    fileName: 'AndroidManifest.xml',
    fileType: 'xml',
    description: 'Primary application manifest declaring permissions, hardware features, and sovereign components.',
    lastModified: new Date().toISOString(),
    content: `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:tools="http://schemas.android.com/tools">

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
    <uses-permission android:name="android.permission.USE_BIOMETRIC" />

    <application
        android:allowBackup="false"
        android:dataExtractionRules="@xml/data_extraction_rules"
        android:fullBackupContent="false"
        android:icon="@mipmap/ic_launcher"
        android:label="\${appLabel}"
        android:roundIcon="@mipmap/ic_launcher_round"
        android:supportsRtl="true"
        android:theme="@style/Theme.NeoxzDSS"
        tools:targetApi="35">

        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:label="\${appLabel}"
            android:theme="@style/Theme.NeoxzDSS">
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
</manifest>
`
  }
];

export const INITIAL_DEPENDENCIES: AndroidDependency[] = [
  {
    id: 'dep-androidx-core',
    group: 'androidx.core',
    name: 'core-ktx',
    version: '1.15.0',
    scope: 'implementation',
    repository: 'google()',
    resolvedVersion: '1.15.0',
    description: 'Kotlin extensions for core Android system frameworks and compat helpers.',
    isUpToDate: true
  },
  {
    id: 'dep-compose-ui',
    group: 'androidx.compose.ui',
    name: 'ui',
    version: '2024.11.00 (BOM)',
    scope: 'implementation',
    repository: 'google()',
    resolvedVersion: '1.7.5',
    description: 'Jetpack Compose fundamental UI primitives and layout system.',
    isUpToDate: true
  },
  {
    id: 'dep-compose-material3',
    group: 'androidx.compose.material3',
    name: 'material3',
    version: '2024.11.00 (BOM)',
    scope: 'implementation',
    repository: 'google()',
    resolvedVersion: '1.3.1',
    description: 'Material Design 3 components, expressive color tokens, and elevation shaders.',
    isUpToDate: true
  },
  {
    id: 'dep-firebase-firestore',
    group: 'com.google.firebase',
    name: 'firebase-firestore-ktx',
    version: '33.7.0 (BOM)',
    scope: 'implementation',
    repository: 'google()',
    resolvedVersion: '25.1.1',
    description: 'Cloud Firestore client SDK with offline persistence and real-time listeners.',
    isUpToDate: true
  },
  {
    id: 'dep-firebase-auth',
    group: 'com.google.firebase',
    name: 'firebase-auth-ktx',
    version: '33.7.0 (BOM)',
    scope: 'implementation',
    repository: 'google()',
    resolvedVersion: '23.1.0',
    description: 'Firebase Authentication SDK with Google Sign-In and biometric passkey support.',
    isUpToDate: true
  },
  {
    id: 'dep-bouncycastle',
    group: 'org.bouncycastle',
    name: 'bcprov-jdk18on',
    version: '1.79',
    scope: 'implementation',
    repository: 'mavenCentral()',
    resolvedVersion: '1.79',
    description: 'Cryptographic provider for Discrete Sovereign Settlement (DSS) SHA-256 node bonding.',
    isUpToDate: true
  },
  {
    id: 'dep-coroutines-android',
    group: 'org.jetbrains.kotlinx',
    name: 'kotlinx-coroutines-android',
    version: '1.9.0',
    scope: 'implementation',
    repository: 'mavenCentral()',
    resolvedVersion: '1.9.0',
    description: 'Asynchronous coroutines dispatchers for Android Main and IO threads.',
    isUpToDate: true
  },
  {
    id: 'dep-kotlin-serialization',
    group: 'org.jetbrains.kotlinx',
    name: 'kotlinx-serialization-json',
    version: '1.7.3',
    scope: 'implementation',
    repository: 'mavenCentral()',
    resolvedVersion: '1.7.3',
    description: 'Type-safe JSON serialization engine for node-to-node background handshakes.',
    isUpToDate: true
  }
];

export const INITIAL_BUILD_VARIANTS: AndroidBuildVariant[] = [
  {
    name: 'debug',
    buildType: 'debug',
    applicationId: 'com.neoxz.enterprise.dss.debug',
    versionCode: 104,
    versionName: '2.4.0-sovereign-debug',
    minSdk: 26,
    targetSdk: 35,
    compileSdk: 35,
    isMinifyEnabled: false,
    isShrinkResources: false,
    signingConfig: 'debug',
    artifactName: 'app-debug.apk'
  },
  {
    name: 'release',
    buildType: 'release',
    applicationId: 'com.neoxz.enterprise.dss',
    versionCode: 104,
    versionName: '2.4.0-sovereign',
    minSdk: 26,
    targetSdk: 35,
    compileSdk: 35,
    isMinifyEnabled: true,
    isShrinkResources: true,
    signingConfig: 'release-sovereign',
    artifactName: 'app-release.aab'
  },
  {
    name: 'sovereign',
    buildType: 'sovereign',
    applicationId: 'com.neoxz.enterprise.dss',
    versionCode: 104,
    versionName: '2.4.0-sovereign-node',
    minSdk: 26,
    targetSdk: 35,
    compileSdk: 35,
    isMinifyEnabled: true,
    isShrinkResources: true,
    signingConfig: 'dss-keystore',
    artifactName: 'neoxz-dss-sovereign-node.apk'
  }
];
