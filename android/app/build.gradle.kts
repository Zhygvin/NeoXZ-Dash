plugins {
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

        buildConfigField("String", "DSS_NODE_ENDPOINT", "\"https://ais-dev-hhszw7y564yezqh3b4n3i7-81663091965.asia-southeast1.run.app\"")
        buildConfigField("String", "PRIMARY_ADMIN_EMAIL", "\"neilbalog07@gmail.com\"")
        buildConfigField("String", "ORGANIZATION_NAME", "\"NEOXZ Engineering Inc.\"")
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

    // Reown WalletKit & WalletConnect Pay
    implementation(platform(libs.reown.android.bom))
    implementation(libs.reown.walletkit)

    // For EIP-712 signing
    implementation(libs.web3j.core)
    
    // Testing
    testImplementation(libs.junit)
    androidTestImplementation(libs.androidx.junit)
    androidTestImplementation(libs.androidx.espresso.core)
    androidTestImplementation(platform(libs.androidx.compose.bom))
    androidTestImplementation(libs.androidx.compose.ui.test.junit4)
    debugImplementation(libs.androidx.compose.ui.tooling)
    debugImplementation(libs.androidx.compose.ui.test.manifest)
}
