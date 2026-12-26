plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// The version comes from version.txt (one line, e.g. 0.1.0): the release workflow tags and publishes it
val appVersion = rootProject.file("version.txt").readText().trim()
val (vMajor, vMinor, vPatch) = appVersion.split(".").map { it.toInt() }
// 0.1.80: each part has room for 999 (it was 99: 0.1.100 would have been 200, the same as 0.2.0, and from then on a new
// version could be lower than the installed one, which Android refuses to install). 0.1.80 is 1080, above 0.1.79's 179
check(vMinor < 1000 && vPatch < 1000) { "version.txt: minor and patch go up to 999" }
// 0.1.83: Deck 90 Beta, built with -Pbeta (the beta branch, .github/workflows/beta.yml): its own app beside Deck 90
// (com.djkollmax.deck90.beta, its own memories and settings), "Deck 90 Beta" with an amber mark, for what's tried
// before it reaches Deck 90. Its versionCode is its own count (-PbetaCode, the beta workflow's run number)
val beta = project.hasProperty("beta")
val betaCode = (project.findProperty("betaCode") as String?)?.toIntOrNull() ?: 1

android {
    namespace = "com.djkollmax.deck90"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.djkollmax.deck90"
        minSdk = 26
        targetSdk = 35
        versionCode = if (beta) betaCode else vMajor * 1_000_000 + vMinor * 1000 + vPatch
        versionName = appVersion
        if (beta) { applicationIdSuffix = ".beta"; versionNameSuffix = "-beta.$betaCode" }
        manifestPlaceholders["appLabel"] = if (beta) "Deck 90 Beta" else "Deck 90"
        resValue("color", "deck90_mark", if (beta) "#FFFFB547" else "#FF7FF6E6")   // the icon's mark: aqua, amber for the Beta
    }
    buildFeatures { buildConfig = true }   // 0.1.83: BuildConfig.APPLICATION_ID (the car's pictures' address, per app)

    // Release builds are signed with the key in the repository's secrets (see .github/workflows/release.yml);
    // without it (a local build) the release falls back to the debug key, so it still installs for a try
    signingConfigs {
        create("release") {
            val store = System.getenv("DECK90_KEYSTORE")
            if (store != null && file(store).exists()) {
                storeFile = file(store)
                storePassword = System.getenv("DECK90_KEYSTORE_PASSWORD")
                keyAlias = System.getenv("DECK90_KEY_ALIAS")
                keyPassword = System.getenv("DECK90_KEY_PASSWORD")
            }
        }
    }
    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = if (System.getenv("DECK90_KEYSTORE") != null) signingConfigs.getByName("release") else signingConfigs.getByName("debug")
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
    // only the 64-bit phones and cars: no native code, so this is just a statement of what's tried
    testOptions {
        unitTests.isReturnDefaultValues = true; unitTests.isIncludeAndroidResources = true
        // PlaybackTest's Android (Robolectric's android-all): from a folder when one's given (-ProbolectricJars, offline),
        // else Robolectric downloads it
        unitTests.all { t -> (project.findProperty("robolectricJars") as String?)?.let { t.systemProperty("robolectric.offline", "true"); t.systemProperty("robolectric.dependency.dir", it) } }
    }
}

dependencies {
    val media3 = "1.11.2"   // 0.1.83: back to 1.11 (0.1.81 was silent: RadioService.Library.onConnect says why)
    implementation("androidx.media3:media3-exoplayer:$media3")
    implementation("androidx.media3:media3-exoplayer-hls:$media3")   // 0.1.26: HLS stations (Delta, Urbana)
    implementation("androidx.media3:media3-session:$media3")
    implementation("androidx.media3:media3-datasource:$media3")
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.webkit:webkit:1.12.1")
    implementation("com.google.guava:guava:33.3.1-android")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.9.0")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-guava:1.9.0")
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.json:json:20240303")
    // the player as the app builds it, played on the JVM (PlaybackTest): Robolectric and media3's helpers for it
    testImplementation("org.robolectric:robolectric:4.16")
    testImplementation("androidx.media3:media3-test-utils-robolectric:$media3")
    testImplementation("androidx.media3:media3-test-utils:$media3")
    testImplementation("androidx.test:core:1.6.1")
    testImplementation("androidx.test.ext:junit:1.2.1")
}
