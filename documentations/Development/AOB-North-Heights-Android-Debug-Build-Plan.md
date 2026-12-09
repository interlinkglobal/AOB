# North Heights streaming Android debug build

## Objective
Produce an installable debug APK of the player-centric streaming branch, without merging or changing production.

## Execution
1. Confirm the branch contains the verified streaming implementation and radio lifecycle fix (baseline `95e741f9bfee4524855f81ce88851147af28f74b`).
2. Run the existing `Build P.O.I Android APK` workflow against `perf/north-heights-player-streaming`; use its normal offline web preparation, Capacitor sync and Gradle `assembleDebug` steps. If manual dispatch is unavailable, allow this branch to trigger the workflow on push, scoped to the development branch only.
3. Monitor the workflow; investigate any failures and only change what is necessary for the Android debug build.
4. Verify the succeeded run matches the requested branch/commit and retrieve its `poi-android-debug-<sha>` artifact. Deliver the APK or authenticated artifact download link.
5. Leave main, production and release signing untouched. Device-side responsiveness remains a separate validation.
