# FPV-HANDS-001 — Independent First-Person Arms and Weapon Grip Implementation Plan

**Date:** 2026-11-29  
**Status:** Proposed — awaiting implementation authorization  
**Repository:** `kuzivakwashetembo8/AOB`  
**Base:** `main` at the inspected source revision  
**Scope:** Reese first-person weapon presentation; visible hands and arms must convincingly hold the existing camera-relative weapon. Third-person weapon handling must remain unchanged.

---

## 1. Problem statement

In first person, the weapon root is reparented to a camera-relative `TransformNode` and positioned using `reeseFirstPersonWeaponPose001()`. Reese's existing skinned body and hand bones remain in world/character space. The camera-relative weapon therefore has no camera-space hand rig following its grips. The weapon can be visible while Reese's actual hands are elsewhere, outside the camera view.

Third person already attaches the weapon mount to Reese's right-hand bone. The left-hand bone is located and used for a support-grip distance diagnostic, but there is no live support-hand IK solver. The first-person solution must not regress this existing path or move the full-body character skeleton into camera space.

## 2. Verified repository context

Inspected on `main`:

| File | Inspected revision / finding |
|---|---|
| `src/game/character/reese-player-001.ts` | Blob `672cac276f61dc2927d0db3893aa89879b55704d`. Creates `reese001-first-person-viewmodel` parented to the active camera; reparents the existing weapon root between camera and character mounts. Reese's original body skeleton remains the third-person actor. |
| `src/game/weapons/gun-runtime-001.ts` | Blob `6a1614333d68ae531cd31a84e444adc503ad04ef`. Defines camera-relative ready/ADS poses for M4A1, MPX-9 and P-19. Weapon metadata exposes local `gripR`, optional `gripL`, and `muzzle`; weapon forward is local `-Z`. |
| `src/test/lms-fpv-001.test.ts` | Existing tests enforce one weapon instance, camera/character reparenting, camera-relative framing, synchronized aim, and animation/audio-only combat boundaries. It currently encodes the weapon-only first-person implementation and must be revised for arms/hands. |
| `src/test/char120a-sprint-arm-isolation.test.ts` | Existing synthetic Babylon skeleton tests demonstrate isolation of arm-chain changes from the rest of the rig. Reuse its test patterns where appropriate; do not couple the first-person runtime to the CHAR-120 sprint system. |
| `src/test/reese-player-001.test.ts` | Protects the Reese asset path, expected animation inventory and character stance behavior. Preserve these contracts unless the asset audit proves a specific adjustment is necessary. |
| `package.json` | Uses Vitest; `npm test` runs the suite. Build and dev scripts invoke numerous asset-generation and audit scripts, so validation should begin with focused tests and lint/type checks before a full build. |
| `public/GLBs/Characters/Reese.glb` | Separate character asset exists in the character asset directory. Runtime currently loads `/GLBs/Reese%20(1).glb`; do not silently substitute a different asset. Both assets must be compared before choosing the extraction source. |

### Existing documentation conflict

- `LMS-FPV-003-Independent-First-Person-Weapon-Presentation-and-Dual-Perspective-Synchronization-Plan-2026-11-29.md` supports an independent first-person arms/hands presentation.
- `FPV-AIM-004-First-Person-Weapon-and-Third-Person-Support-Grip-Correction-Plan-2026-11-29.md` explicitly scopes first person to a weapon-only composition and prohibits substitute hands.

This plan supersedes the weapon-only constraint in FPV-AIM-004 for the requested first-person presentation. Its third-person support-grip requirements and any unrelated accepted constraints remain in force. Do not rewrite historical plans merely to make them appear consistent; implementation documentation should record this supersession.

## 3. Proposed technical approach

### 3.1 Establish a genuinely independent camera-space arm rig

Create a dedicated first-person presentation rig, separate from Reese's world-space character rig. Prefer extracting the existing Reese arm/hand geometry, skin weights, bind transforms and authored animation data from the currently loaded GLB. The camera-space rig should contain only the visible arm/hand geometry and the minimum skeleton hierarchy required to animate it.

The asset audit is a hard gate before choosing the extraction method:

1. Inspect both candidate Reese GLBs and identify which one is actually loaded by runtime.
2. Record mesh names, skeletons, bone names/hierarchy, skin bindings, material assignments and animation targets.
3. Determine whether left/right arms and hands are separate mesh primitives or are embedded in a combined skinned mesh.
4. Confirm whether existing clips provide usable arm/hand tracks and whether their bind pose and weapon-ready pose are appropriate for a first-person camera.
5. Select the least destructive viable extraction path:
   - **Preferred:** reuse existing arm/hand mesh primitives with a cloned/independent skeleton and cloned arm animation tracks.
   - **Fallback:** extract arm/hand triangles from the existing skinned mesh while preserving skin attributes, joint indices, weights, materials and bind-space transforms; attach them to a dedicated cloned arm skeleton.
   - If neither extraction path can preserve correct deformation, stop and report the asset limitation rather than introducing primitive placeholder arms or changing the character asset without approval.

Do not parent the existing full-body skeleton to the camera. Do not use a second full Reese actor as a visible first-person body.

### 3.2 Keep the existing weapon instance and camera pose

Retain the existing single weapon root per weapon and existing camera-relative ready/ADS pose definitions. The viewmodel arm rig must be aligned around the weapon; do not solve the hand mismatch by arbitrarily moving the weapon away from its accepted framing.

Weapon roots must continue to reparent between the camera mount and the third-person right-hand mount. The arms rig is a separate presentation layer and must be enabled only while first-person presentation is active.

### 3.3 Solve both hands against weapon grip landmarks

Use the weapon's authored local `gripR` and `gripL` landmarks as the authoritative contact targets. The right hand is the firing grip; the left hand is the support grip when the weapon defines one.

Implement a bounded two-bone arm solver for each side (upper arm, forearm, wrist/hand). It should:

- Convert weapon grip targets from weapon-local space through the weapon root into camera/viewmodel space.
- Respect the arm's bind-pose segment lengths and bend plane.
- Clamp reach to prevent singularities and extreme elbow flips.
- Preserve a stable elbow pole direction and avoid frame-to-frame discontinuities.
- Produce a measurable wrist-to-grip residual for diagnostics/tests.
- Leave the weapon transform authoritative; IK moves the hands/arms to the weapon, not the weapon to the hands.
- Use a deliberate fallback for weapons without `gripL`: no fabricated support-hand target.

Do not introduce an external IK dependency. Keep the solver as a small pure/testable module if that yields clean separation from Babylon scene lifecycle.

### 3.4 Animation and mode lifecycle

The independent arm rig should consume compatible authored upper-limb animation tracks where possible, then apply grip IK as a final pose correction. First-person aiming, firing, ready/idle and locomotion states must remain synchronized with the existing shared aim and combat state.

Required lifecycle behavior:

- First-person enter: create/enable or activate the camera-space arm rig; attach it to the camera viewmodel mount; resolve current weapon and grip targets.
- Weapon switch: update grip metadata and solve both hands for the selected weapon without allocating duplicate weapon roots.
- Aim transition: preserve existing weapon ADS pose and solve hands against the updated grip transforms.
- First-person exit: disable/dispose only the camera-space rig and restore the existing weapon root to the character mount.
- Character disable, hidden-driving, weapon unequip and actor disposal: clean up observers, animation groups, cloned skeletons and meshes without leaks.
- Third person: retain the original Reese skeleton and current right-hand weapon mount behavior. First-person camera-space arms must not render or animate in third person.

Do not change damage, raycast, projectile or authoritative combat behavior. The existing animation/audio-only combat boundary remains intact.

## 4. Expected file changes

The final list may be narrowed after the asset audit. No code is changed by this plan.

| File | Planned change |
|---|---|
| `src/game/character/reese-first-person-arms-001.ts` | **New.** Camera-space arm rig construction, cloned/extracted arm assets, arm animation selection, grip-target conversion and lifecycle cleanup. |
| `src/game/character/reese-first-person-ik-001.ts` | **New, if solver separation is beneficial.** Pure two-bone IK math, reach clamping, bend-plane stability and residual reporting. |
| `src/game/character/reese-player-001.ts` | Integrate first-person arm rig with existing first-person mount, weapon selection, aiming, update and disposal paths. Keep original character skeleton and third-person mount behavior intact. |
| `src/game/weapons/gun-runtime-001.ts` | Expose or type the weapon grip landmarks through a stable typed contract if the current metadata shape is insufficient. Preserve existing pose values and weapon construction. |
| `src/test/lms-fpv-001.test.ts` | Replace weapon-only assertions with explicit independent-arm-rig lifecycle, single-weapon-instance, camera/character reparenting, mode isolation and unchanged aim/combat contracts. |
| `src/test/reese-first-person-ik-001.test.ts` | **New.** Pure solver tests for reachable/unreachable targets, both arm sides, elbow pole stability, segment-length preservation, finite outputs and grip residual tolerances. |
| `src/test/reese-first-person-arms-001.test.ts` | **New if the asset/scene integration warrants it.** NullEngine or fixture-based tests for arm rig creation, grip alignment, switching, mode transitions and disposal. |
| `src/test/reese-player-001.test.ts` | Update only if the asset audit or new integration changes a protected player contract. |
| `documentations/Development/FPV-HANDS-001-Independent-First-Person-Arms-and-Weapon-Grip-Implementation-Plan-2026-11-29.md` | This plan; update status and implementation notes only after authorization and work. |

No new GLB asset, generated asset, dependency or animation bake is assumed at this stage. If a new asset is proven necessary, report the exact requirement and obtain approval before adding it.

## 5. Test and acceptance criteria

### 5.1 Automated tests

1. **Solver mathematics**
   - Both hands converge to their weapon grip targets within a documented tolerance in representative ready and ADS poses.
   - Segment lengths remain constant within numerical tolerance.
   - Unreachable targets clamp safely; all outputs remain finite.
   - Elbow bend direction remains stable across small target movements and mode transitions.
   - Missing `gripL` does not create an invalid support-hand target.

2. **Presentation integration**
   - First-person arms are camera-parented and independent of the world-space Reese skeleton.
   - Arms and hands are visible in first person and absent in third person.
   - Weapon remains one instance and continues to reparent between camera and character mounts.
   - Switching M4A1, MPX-9 and P-19 updates the correct grip targets.
   - Ready-to-ADS transitions preserve grip alignment.
   - Enter/exit, unequip, hidden-driving and disposal restore the correct state and do not leak scene nodes or observers.

3. **Regression**
   - Existing first-/third-person aim synchronization remains unchanged.
   - Third-person right-hand attachment and support-grip diagnostics remain functional.
   - Existing Reese animation, grounding, movement and weapon stance tests pass.
   - Animation/audio-only combat boundary remains unchanged.
   - No damage, raycast or projectile simulation is added.

### 5.2 Manual visual acceptance

Use the North Heights preview only after implementation is complete and preview authorization is explicitly granted. Inspect:

- M4A1 and MPX-9 two-handed grip at hip/ready and ADS.
- P-19 firing-hand grip and the absence of an invented support-hand grip.
- Weapon switching while already in first person.
- Aim enter/exit and camera look movement.
- Walking/standing and firing transitions.
- First-to-third-person and third-to-first-person transitions.
- Third-person character appearance and weapon handling for regressions.
- Camera clipping, arm clipping, elbow popping, wrist sliding, visible mesh seams and lighting/material mismatch.

A visual failure must be recorded with reproduction steps and a screenshot. Do not make repeated speculative pose offsets without first identifying whether the error is in asset bind pose, grip landmark transform, camera basis or IK target conversion.

## 6. Implementation sequence and gates

1. **Asset audit:** inspect the runtime GLB and alternate Reese GLB; produce a mesh/skeleton/animation-target inventory. No implementation until the extraction path is proven.
2. **Rig extraction prototype:** construct an isolated arm/hand rig and prove it can animate independently without affecting Reese's world-space skeleton.
3. **IK unit:** implement and test the two-bone grip solver against representative weapon landmarks.
4. **Weapon integration:** connect camera-space arm rig and grip solver to existing weapon root and ready/ADS poses.
5. **Lifecycle integration:** cover weapon switching, camera mode transitions, unequip, hidden-driving and disposal.
6. **Regression validation:** run focused tests, then the complete Vitest suite, lint and TypeScript/build checks as practical.
7. **Visual validation:** only after a separately authorized Vercel preview or other approved preview environment is available.
8. **Review handoff:** report changed files, test commands/results, known limitations and exact manual checks for the owner.

Stop and report if the asset audit reveals that preserving the existing arm geometry/skin weights is not feasible within the current asset. Do not silently substitute placeholder geometry or change the character source asset.

## 7. Non-goals and invariants

- No changes to third-person weapon attachment behavior unless a separately demonstrated defect requires approval.
- No moving the original full-body Reese rig into camera space.
- No duplicate weapon instances.
- No primitive capsule/box placeholder arms or hands.
- No changes to weapon camera framing merely to hide the missing hands.
- No changes to authoritative combat, damage, hit detection, ammunition or projectile behavior.
- No new package dependency without explicit justification and approval.
- No merge, production deployment or Vercel preview as part of this plan.

## 8. Authorization record

- **Plan prepared:** 2026-11-29.
- **Implementation authorization:** Pending explicit approval of this plan.
- **Feature branch:** Not created.
- **Runtime code:** Unchanged.
- **Preview/deployment:** Not authorized.
