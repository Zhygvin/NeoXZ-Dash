pluginManagement {
    repositories {
        google {
            content {
                includeGroupByRegex("com\\.android.*")
                includeGroupByRegex("com\\.google.*")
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
                password = "${System.getenv("DSS_SOVEREIGN_NODE_TOKEN") ?: "DSS-TOKEN-0x81663091965"}"
            }
        }
    }
}

rootProject.name = "neoxz-dss-android"
include(":app")
include(":core-dss")
include(":feature-sovereign-mesh")
