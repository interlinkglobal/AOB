# FPV-HANDS-001 decommission and authored viewmodel implementation plan

## Disposition

**Decommissioned on 30 November 2026. Merging the retired branch is prohibited.** This applies to `feature/fpv-hands-001-independent-first-person-arms` at [de3fc56](https://github.com/kuzivakwashetembo8/AOB/commit/de3fc566069dc0d3cd79770e61951e39ed84f57c). Do not restore or promote the candidate as an implementation. Start any approved follow-up from `main`. This PR preserves the investigation and proposes a fresh implementation plan for review.

## Visual test 03

**Failed.** The owner inspected commit `de3fc566069dc0d3cd79770e61951e39ed84f57c` on Vercel preview `dpl_2rvcNMkVbNWWkGr9Lj8WNhyVB694`, which reported READY. The owner supplied `image(20261130-103341).png` alongside the Call of Duty Mobile reference. The AOB rifle still appears suspended. Dark shapes at the bottom do not visibly meet the rifle, the buttstock is fully exposed inside the frame, and a reddish shape floats above the reticle. The screenshot does not identify the source of that shape or establish ADS behavior. Failure count is three.

## Attempts and findings

1. The original candidate switched the runtime asset to the owner-supplied `public/GLBs/Characters/Reese.glb` on the feature branch, cloned its skinned rig, filtered arm-weighted triangles, reused authored clips, and solved both arms against weapon landmarks with CCD. The first build failed on arm-chain nullability. After that was corrected, test 01 showed no visible arms or hands.
2. The second candidate forced editable mesh clones, isolated geometry, enabled retained meshes, audited triangle counts, adjusted camera-space origin and yaw to improve reach, and moved the solve after animation evaluation. It added pre-render diagnostics and a Babylon NullEngine integration test. Test 02 showed some geometry at the bottom of the frame, with no visible grip contact.
3. The last candidate rotated the glTF-linked transform nodes so skeleton preparation would preserve the correction, converted world-space correction axes into parent-local space, and added a regression test for wrist movement through skeleton preparation. Test 03 still lacked visible contact. The test exercises joint movement in its fixture. The rendered geometry, skinning and grip contact in the game remain unverified. The root cause remains open.

## Proposed implementation — authored first-person viewmodel

**Implementation approved on 30 November 2026.** Build an original first-person asset for Reese from source art using a dedicated camera-space skeleton, purpose-built sleeve and hand meshes, and a weapon socket. Author the grip pose with the rifle present in the DCC scene. Bake the pose and animation into the export. The runtime plays the authored pose and attaches the existing weapon instance to the animated socket. The retired approach cloned and filtered the full-body rig, then tried to move the hands to a separately placed weapon using live IK. This implementation has no full-body extraction or runtime grip solver.

### Implementation sequence

1. **Author and prove the M4A1 ready pose.** Use the actual game model at runtime scale as a DCC alignment reference. Match Reese's sleeve, glove or skin appearance to the approved character art. Author the firing hand around the grip and the support hand around the fore-end. Export only the arm mesh, dedicated skeleton, socket and baked clip. Keep the rifle reference out of the shipped asset. In a local Babylon browser harness, attach the actual weapon and capture an unmarked screenshot at desktop and touch aspect ratios. The support sleeve must enter from the bottom and connect visibly to the rifle, the stock should continue off-frame, and the reticle area must remain clear. Review that frame before expanding the asset set.
2. **Author the remaining poses.** Add grip poses for MPX-9 and P-19 using their actual runtime geometry. Define ready and ADS placement per weapon. Move the camera-relative rig and mounted weapon together during ADS so grip contact survives the transition. Bake weapon-specific recoil with the socket and hands animated together. Review sight alignment against the centered guide. Compose any subtle sway on the whole viewmodel to preserve grip contact.
3. **Integrate through the current Reese presentation lifecycle.** Load the GLB through a first-person presentation module and parent its root to the active camera. On first-person equip, transfer the existing weapon root to the authored socket with a verified local transform. On exit, restore the existing third-person mount and visibility. Cover switching, unequip, driving, camera changes, disposal, and asset-load failure. Preserve gameplay aim authority and existing firing behavior. Verify Babylon's imported socket basis against the weapon's local forward direction and preserve the muzzle/world transform consumers.
4. **Validate before requesting visual acceptance.** Add focused asset and lifecycle tests, then run the repository's type check, test suite and production build. Verify the browser-rendered contacts for all three weapons in ready and ADS, including transitions, recoil, view changes and return to third person. Compare both desktop and touch framing. Request a Vercel preview only after separate authorization.

### Expected files

| File | Planned change |
| --- | --- |
| `public/GLBs/Characters/ReeseFirstPerson.glb` | New original skinned viewmodel asset with authored grips, clips and a named weapon socket. |
| `src/game/character/reese-first-person-viewmodel.ts` | Load and validate the asset, resolve clips and socket, control camera-space presentation, and clean up the rig. |
| `src/game/character/reese-player-001.ts` | Connect the viewmodel to existing equipment, camera, firing presentation and disposal entry points. |
| `src/game/weapons/gun-runtime-001.ts` | Define per-weapon socket alignment and ready/ADS placement where the authored asset contract requires it. |
| `src/test/reese-first-person-viewmodel.test.ts`, `src/test/lms-fpv-001.test.ts` | Verify asset names and clips, socket basis, one weapon instance, ready/ADS transitions, and third-person restoration. |

The new asset is a dependency of the implementation. Retain the editable DCC source for future pose revisions. The first browser review is the go/no-go gate for production integration.

## Authored viewmodel review 01 — 30 November 2026

The first candidate ships an original skinned Reese forearm and hand asset, the reproducible Blender source under `scripts/author_reese_m4a1.py`, and a ready-pose review scene at `/guns?review=reese-m4a1`. The scene mounts the existing M4A1 geometry to the authored socket. The North Heights runtime still uses the existing gameplay path while this gate is in review.

Local Chromium/WebGL frames at 1366 × 768 and 844 × 390 show the support sleeve reaching the handguard, the firing hand at the rear grip and the stock continuing off-frame. The first local render exposed overlapping cuff geometry, which was removed by making the cuff a material region of the sleeve mesh. Final acceptance is pending the owner review. The plan allows a maximum of three visual attempts and directs the successor to run DDD on this branch if sessions are exhausted before acceptance.

### Owner review — accepted stage, attempt 1

The owner accepted the direction shown by Vercel commit `7890980` and kept the visual attempt count at **1 of 3**. The weapon now reads as held. For the next adjustment, the annotated frames call for a distinct support palm and fingers, a rear hand that reads directly on the grip near the magazine, a sleeve that enters from below and follows the wrist into that grip, and a clean upper stock silhouette. The front of the rifle should come slightly up and right in the ready frame. The owner authorized these adjustments to proceed after recording the checkpoint.

### Owner review — hand anatomy stage accepted

The owner accepted the stage shown in Vercel preview [`0b26c4d`](https://age-of-abundance-nrx78hha1-kuzivakwashetembo8s-projects.vercel.app/guns?review=reese-m4a1) as close to the intended outcome. The accompanying review frame and pose reference are `image(20261130-120744).png` and `image(20261130-120822).png`.

The rear hand is the remaining pose defect before finger refinement. From the first-person camera, an upright digit reads against the magazine, the bottom crop hides much of the hand, and the cuff obscures the wrist transition. The side render places the hand at the grip behind the magazine. In the next pass, keep the front hand, camera and weapon socket fixed. Rework the rear wrist, cuff and back-of-hand silhouette around the existing grip position. A reviewer should be able to trace sleeve to wrist to hand and identify the grip contact in first person before judging finger detail. Recheck the side angle for contact and clipping.

### Owner review — rear-hand silhouette accepted

The owner accepted the rear hand’s shape in preview `f321c0f`. The marked frame `image(20261130-123337).png` shows the two remaining pose changes: turn the hand around the handle behind the magazine so it reads as wrapping the handle, and give the front sleeve a squared, continuous cuff hem. Preserve the front hand, camera and socket. Review contact and clipping before finger detailing, then return the accepted pose to North Heights.

### Owner review — grip and cuff shape accepted

The owner accepted preview `e633ac4` with one clothing correction before finger detailing. The support cuff should overlap the heel of the palm to hide the isolated skin edge marked in `image(20261130-125212).png`. Preserve the accepted grasp and review the cuff with the same first-person framing. Then refine the visible fingers before North Heights integration.

### Owner acceptance and North Heights integration

The owner accepted `813c75e` and authorized North Heights integration and preview. The live M4A1 uses the accepted asset and existing weapon instance. The hands and rifle transition as a unit with ADS. The original camera-mounted presentation remains available while the asset loads and for MPX-9 and P-19. This integration uses the existing ready clip; authored recoil and additional weapon assets are later milestones.

### North Heights integration review — local body clipping

The owner confirmed the M4A1 and hands render properly in `2013178` and reported intermittent interior face geometry in first person. This integration defect is excluded from the DDD attempt tally. The eye camera is within the animated world rig. Mesh-name matching can miss skin that shares a primitive with the body, and the shorter near plane exposes geometry close to the eye. Exclude all local world Reese render meshes during first person and restore their saved visibility on exit. Keep the camera pose, collider, skeleton and separate camera-space weapon and hands independent of that visibility change.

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

