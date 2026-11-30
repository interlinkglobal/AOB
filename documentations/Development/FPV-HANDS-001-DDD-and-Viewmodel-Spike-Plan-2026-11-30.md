# FPV-HANDS-001 decommission and viewmodel spike plan

## Disposition

**Decommissioned on 30 November 2026. Merging the retired branch is prohibited.** This applies to `feature/fpv-hands-001-independent-first-person-arms` at [de3fc56](../../../../commit/de3fc566069dc0d3cd79770e61951e39ed84f57c). Do not restore or promote the candidate as an implementation. Start any approved follow-up from `main`. This PR preserves the investigation and proposes a fresh implementation plan for review.

## Visual test 03

**Failed.** The owner inspected commit `de3fc566069dc0d3cd79770e61951e39ed84f57c` on Vercel preview `dpl_2rvcNMkVbNWWkGr9Lj8WNhyVB694`, which reported READY. The owner supplied `image(20261130-103341).png` alongside the Call of Duty Mobile reference. The AOB rifle still appears suspended. Dark shapes at the bottom do not visibly meet the rifle, the buttstock is fully exposed inside the frame, and a reddish shape floats above the reticle. The screenshot does not identify the source of that shape or establish ADS behavior. Failure count is three.

## Attempts and findings

1. The original candidate switched the runtime asset to the owner-supplied `public/GLBs/Characters/Reese.glb` on the feature branch, cloned its skinned rig, filtered arm-weighted triangles, reused authored clips, and solved both arms against weapon landmarks with CCD. The first build failed on arm-chain nullability. After that was corrected, test 01 showed no visible arms or hands.
2. The second candidate forced editable mesh clones, isolated geometry, enabled retained meshes, audited triangle counts, adjusted camera-space origin and yaw to improve reach, and moved the solve after animation evaluation. It added pre-render diagnostics and a Babylon NullEngine integration test. Test 02 showed some geometry at the bottom of the frame, with no visible grip contact.
3. The last candidate rotated the glTF-linked transform nodes so skeleton preparation would preserve the correction, converted world-space correction axes into parent-local space, and added a regression test for wrist movement through skeleton preparation. Test 03 still lacked visible contact. The test exercises joint movement in its fixture. The rendered geometry, skinning and grip contact in the game remain unverified. The root cause remains open.

## Proposed isolated browser spike

**Status: awaiting implementation approval.** Use one rifle and one static ready pose. Start by proving that the imported Reese forearm and hand render and meet the grip in the same browser frame.

| Proposed file | Work |
| --- | --- |
| `src/game/character/reese-viewmodel-spike.ts` | Build an isolated Babylon scene. Load the Reese asset, audit mesh primitives and joint/weight mappings, retain a verified arm primitive or controlled extraction, and place the arm and rifle in one camera-space hierarchy. Display wrist and grip markers and measure their separation. |
| `src/routes/dev.reese-viewmodel-spike.tsx` | Proposed development-only entry point. Reuse the repository's existing development route conventions and keep the spike outside the playable scene. |
| `src/test/reese-viewmodel-spike.test.ts` | Cover wrist/grip coordinate conversion and any triangle selection or binding assumptions that can be asserted in a fixture. |
| `documentations/Development/FPV-HANDS-001-DDD-and-Viewmodel-Spike-Plan-2026-11-30.md` | Record the actual asset audit, browser screenshots and diagnostic measurements after approved implementation. |

1. Confirm the unmodified imported mesh visibly deforms when the wrist moves. Repeat after extraction. Capture both states from the same camera.
2. Place wrist and grip markers in a shared frame. If markers meet while the hand stays behind, trace triangle ownership, skin indices, linked nodes and bind matrices. If markers miss, inspect camera-space transforms, shoulder reach and the static pose. Identify any unexpected geometry by mesh name.
3. Capture a marker-free browser frame showing a continuous support forearm from the lower viewport edge to the rifle, visible firing-hand contact where the framing exposes it, and no stray mesh or exaggerated gap around the stock. Capture a marked frame showing the corresponding joint and grip positions.
4. Use the accepted static frame as the baseline for a later integration plan covering ADS, animation, weapon switching and third-person regression checks. Keep this spike isolated until its visual result is established.

Vercel previews require separate owner authorization.

## Archived visual log for tests 01 and 02

### FPV-HANDS-001 — Visual acceptance log

## Test 01 — 2026-11-29

**Result: FAILED.** Tested commit `30401a505c833afae25fd1627517ecfdcf76365d`; Vercel preview `dpl_4fr1HwkfXxW9msqLPZbbRt99MtnQ`.

Evidence: owner-supplied screenshots `Screenshot (856).png` (AOB) and `Screenshot_20261127_223348_Call of Duty.jpg` (COD Mobile). These are conversation attachments, not repository files.

### Articulation of the visual discrepancy

| Criterion | AOB observed | COD reference observed |
|---|---|---|
| Character geometry | No visible hands, forearms or sleeves around the rifle | Visible supporting arm and sleeve extend toward the weapon |
| Grip | No visible anatomical contact with the weapon | Supporting limb visibly connects to the forward weapon area |
| Screen composition | Rifle occupies an isolated region in the lower-right, with visible space beneath and around its stock | Weapon and arm silhouette extend beyond the bottom edge, creating continuity with the implied player body |
| Weapon presentation | Appears suspended independently of the character | Appears held by the character |

The COD screenshot does not clearly expose both hands; it establishes the desired visible anatomical continuity, not proof of every grip detail. The AOB screenshot does not establish whether geometry is absent, hidden, clipped, incorrectly skinned or positioned outside the camera. The discrepancy is not merely weapon scale or translation. Moving the rifle alone cannot satisfy the requirement.

### Required acceptance criteria

- Reese's actual skinned arms and hands visibly connect to the equipped weapon, with anatomically plausible right-hand grip and left-hand support where appropriate.
- Forearm/sleeve silhouettes enter naturally from the lower viewport boundary; no floating weapon, detached limbs, exposed cut seams or obvious grip gaps.
- Preserve weapon visibility, aiming alignment, weapon switching and third-person behavior; verify ready and ADS states separately.
- Capture actual browser-rendered evidence before requesting another owner visual check.

### Validation gap and investigation scope

The tested deployment compiled, passed its four dedicated FPV tests, completed packaging and returned HTTP 200. Server runtime scans reported no errors. These checks did not establish browser-side GPU rendering or visible hand contact. The implementation therefore failed its primary visual acceptance criterion despite passing automated checks.

Root cause remains unverified. Investigate arm mesh creation and retained triangles, skeleton binding and transforms, enabled/visibility state, camera layers/frustum and clipping, IK target and residual measurements, and actual draw submission. Distinguish observations from hypotheses; do not declare a fix based on compilation alone.

### Disposition

Visual failure count for this feature: 1. Documentation only at this checkpoint. No corrective runtime changes, manual preview request, merge, production deployment or DDD decommission authorized by this log. Retain the branch for investigation. Await owner direction before corrective work.


## Corrective engineering candidate — 2026-11-29 (not a visual test)

**Owner authorization:** Correction approved after the first failed visual acceptance. The recorded failure count remains **1** until a newly rendered candidate is actually inspected.

### Verified problems and changes

1. The extraction logic assumed an editable `Mesh` and previously supplied no mesh-level retained-triangle audit. It now explicitly requests real cloned geometry (`doNotInstantiate:true`), logs per-mesh triangle retention and requires both skinned arm chains. Merely creating an `AssetContainer` clone was not proof of arm rendering.
2. A retained mesh can inherit hidden/inactive flags. The extracted skinned meshes are explicitly enabled, visible and selected for rendering; non-arm geometry is still disabled, and cloned geometry is isolated from the world actor.
3. The old camera-space rig origin `(0,-1.58,-.18)` puts the source-model arm/shoulder joints behind the forward-positioned weapon grip targets. The supplied `Reese.glb` has a mesh height of approximately 2.19 source units, scaled to 1.78 game metres. Arm bone translations place upper-arm joints at approximately ±0.233 source X, Y=1.788; forearm and hand offsets yield about 0.636 source units total reach (roughly 0.52 game metres). The previous relative placement makes some ready/ADS wrist targets unreachable. The candidate uses 180° yaw and origin `(0.175,-1.75,0.50)` to bring the shoulder anchors within the target envelope without moving the weapon, while preserving offscreen shoulder entry.
4. The authored GLB animation groups can overwrite arm IK if IK executes before the engine evaluates animation for that frame. Target alignment has been moved to a Babylon pre-render observer so wrist solving happens after the animation update and before drawing.
5. Added a Babylon NullEngine integration test that constructs a genuine indexed skinned mesh and bone chains, asserts triangle filtering and camera-space activation, exercises `gripR`/`gripL` through the render observer, and checks detach/dispose. This is stronger than source-string assertions, but is not equivalent to browser/GPU visual acceptance.
6. On-screen witness logging now includes the extracted triangle count, active mesh count, wrist/grip positions and residuals after animation/render staging. A residual above 0.15m after 30 active frames is logged as an error. Browser-side diagnostics are needed to validate that these witnesses reflect an actual draw.

### Remaining gates

- Confirm TypeScript compilation and the new NullEngine test in CI/preview build.
- Capture actual client-side render and verify arm silhouettes enter from the bottom of the screen, both visible hands contact the weapon, and no torso/arm extraction seams are visible.
- Verify M4A1, MPX-9 and P-19 at ready and ADS, weapon changes and third-person return.
- Never count a passed build or server HTTP response as a visual pass. The branch remains unmerged.


## Visual test 02 — FAILED

Owner evidence: Screenshot (857).png, supplied in conversation. Corrective preview candidate 343ad417. Partial dark limb-like geometry and a small skin-colored region now enter the lower viewport, but no visible hand-to-rifle contact exists. Rifle remains suspended. Geometry visibility has improved, anatomical continuity has not. Exact skeletal cause remains unverified. Failure count: 2. Owner authorizes one final corrective attempt; if visual test 03 fails, document all attempted solutions, prohibit merging and delete the branch under DDD. No merge or production deployment authorized.

