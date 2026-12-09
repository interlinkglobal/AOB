# North Heights Android debug build verification

- Build source: `b2c94c63fad52033a578c010cbbd4e3505fdfe41` on `perf/north-heights-player-streaming`.
- GitHub Actions push trigger was scoped to the streaming branch. GitHub did not register a workflow run; manual dispatch was unavailable without browser authentication. The same existing workflow stages were executed locally with Java 21, Gradle 8.14.3, SDK 36, and Capacitor 8.6.0. Existing installed web dependencies were reused. Gradle dependencies were retrieved from Google Maven and Maven Central through a temporary local cache; no repository URLs or generated Android project changes were committed. Final `assembleDebug` exited successfully (93 tasks, 27 executed, 66 up-to-date).
- The first packaged APK revealed AAPT stripped a `.gitkeep` placeholder incorrectly listed in the offline game manifest. The packaging-only source correction excludes this non-runtime sentinel, preserving every real game resource.
- Final archive: `AOB-North-Heights-streaming-debug-b2c94c6.apk`, 232275787 bytes.
- SHA-256: `b01481d6087a8ec69dc3f1e26fcc23a694075ef90411bad096526298b252f471`.
- `apksigner verify --verbose`: passed; APK Signature Scheme v2, one Android Debug signer.
- Package `com.interlinkglobal.poi`, version 1.0.0, versionCode 1, minSdk 24, targetSdk 36.
- Embedded release metadata and offline manifest exactly match build source commit; all 873 listed resources verified against archive bytes and SHA-256, with zero mismatches. Entry HTML matches offline shell.
- Physical Android testing remains outstanding. A local debug certificate may differ from an existing installed APK certificate. No main, production, or release signing changes.
