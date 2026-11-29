# FPV-AIM-004 — First-Person Weapon/Hand Presentation and Third-Person Support-Grip Correction Plan

**Date:** 2026-11-29  
**Repository:** `kuzivakwashetembo8/AOB`  
**Baseline branch:** `main`  
**Baseline commit:** `075bd400e81adaf1460b86062c82fac7d67d1b4a`  
**Planning status:** Awaiting owner review  
**Implementation status:** Not authorized

## 1. Objective

Correct the remaining visual disconnect between Reese and the equipped long gun without regressing accepted first-person weapon framing or the existing third-person right-hand weapon attachment.

The two camera modes have deliberately different requirements:

- **First person:** preserve the accepted camera-relative, weapon-only viewmodel. The user has confirmed that hands are not currently visible in this view and does not require them to be added. Do not create substitute hands/arms or force the third-person skeleton into camera space.
- **Third person:** retain the existing right-hand firing-grip attachment and correct the left/support arm so its palm physically contacts the weapon's authored `gripL` landmark. The current support hand is close to the gun but does not touch it.

The target is a coherent held weapon in third person and an unchanged weapon-only first-person composition.

## 2. Verified baseline

Rechecked against `main` at commit `075bd400e81adaf1460b86062c82fac7d67d1b4a`.

### 2.1 First-person presentation

File: `src/game/character/reese-player-001.ts`

- `setFirstPersonPresentation(camera, enabled)` creates `reese001-first-person-viewmodel` and parents it to the active camera.
- The selected weapon root is reparented to this camera-relative mount and positioned using `reeseFirstPersonWeaponPose001(selectedWeapon, aiming)`.
- `advance(dt)` interpolates the weapon root toward the selected ready/aim pose.
- On first-person exit, weapon roots are reparented to the existing skeletal `weaponMount`.
- Head/facial meshes are hidden locally to prevent camera clipping; the real Reese rig and weapon mount remain alive.
- The implementation explicitly uses one weapon instance and does not create substitute first-person hands.

**Protected baseline:** camera-relative position, rotation, visibility, ready/ADS framing, weapon identity and current weapon-only composition must remain unchanged. The absence of visible first-person hands is intentional for this task.

### 2.2 Third-person firing-hand attachment

Files: `src/game/character/reese-player-001.ts`, `src/game/weapons/gun-runtime-001.ts`

- `weaponMount.attachToBone(rightHand, referenceMesh)` attaches the weapon mount to Reese's right-hand bone.
- Weapon metadata retains authored `gripR`, optional `gripL` and `muzzle` landmarks.
- The existing solver aligns the weapon's firing grip to the right-hand mount.
- Weapon source coordinates are documented as +Y up, -Z muzzle/forward and +Z stock/back.

**Constraint:** preserve the existing firing-hand mount and `gripR` solution. Do not move the weapon away from the right hand to compensate for the support-arm defect.

### 2.3 Support-hand diagnostic limitation

In `reese-player-001.ts`, `reportSupportGripAlignment(dt)`:
- skips first-person, non-gun, non-long-gun and missing-bone states;
- transforms the selected weapon's authored `gripL` landmark into world space;
- measures distance from that target to the support wrist;
- warns when the distance exceeds 0.04 metres.

This is measurement only. It does not solve the wrist, elbow or palm pose. A wrist that is merely near the target is not physical contact.

### 2.4 Existing test coverage

`src/test/lms-fpv-001.test.ts` verifies source contracts for camera-relative mounting, weapon reparenting, one weapon instance and first-person diagnostic gating. It does not prove third-person palm contact, plausible elbow articulation or stability across animation states. New mathematical and integration coverage is required; string-presence assertions alone are insufficient.

## 3. Required behaviour

### 3.1 First person — preserve current state

- Keep the selected weapon visible in its accepted lower-right camera-relative framing.
- Do not add visible hands or arms to the first-person composition.
- Preserve ready/aim presentation, camera look behaviour, weapon visibility and weapon identity.
- Preserve the single weapon instance.
- Repeated POV transitions must restore the correct parent without accumulated transform drift.

### 3.2 Third person — support-hand contact

- Keep the weapon attached to Reese's right/firing hand through the existing `weaponMount`.
- The left/support palm must physically contact the selected long gun's authored `gripL` landmark, not merely approach it.
- Wrist/palm orientation must be plausible for grasping the handguard/support point.
- The elbow must bend naturally; no snapping, hyperextension, flipping or torso penetration.
- Contact must remain coherent through supported idle, walk, crouch, aim and fire states.
- Contact must follow the live weapon transform as aim direction and character heading change.
- Apply only to supported long guns with valid `gripL` data. Do not affect the P-19 pistol or unarmed state.
- Restore the authored arm pose cleanly on disarm, weapon switch to an unsupported item, actor reset/disposal or any ineligible state.
- Third-person contact must remain plausible from front, rear, left, right and oblique views.

### 3.3 Rig and ownership constraints

- Preserve the Reese GLB skeleton, existing animation groups and Babylon.js renderer.
- Preserve one authoritative weapon instance and the existing right-hand attachment.
- Do not alter combat authority, shot cadence, muzzle origin, damage, projectile or hit-detection behaviour.
- Do not alter touch-look, camera yaw/pitch, aim-guide UI or camera-sync settings.
- Avoid permanent mutation of source animation keys as a runtime side effect.
- Procedural correction must have deterministic update order and restoration; it must not compound on its own previous frame output.
- Third-person support-arm correction must not leak into first-person.

## 4. Proposed implementation work packages

### WP-01 — Rig and coordinate audit

1. Identify exact support upper-arm, forearm, hand/wrist and shoulder bones and confirm their hierarchy.
2. Verify the reference mesh and coordinate space used by `getAbsolutePosition` and the current diagnostic.
3. Inspect M4A1 and MPX-9 `gripL` landmarks; establish whether each represents palm centre, wrist pivot or another contact point.
4. Measure bind-pose segment lengths and inspect animation-driven shoulder, elbow and wrist transforms.
5. Confirm whether the rig supports two-bone IK without modifying the right/firing arm.
6. Record current wrist-to-grip error during idle, walk, crouch, aim and fire before implementation.

**Exit gate:** exact bone names, hierarchy, segment lengths, coordinate spaces and grip-target semantics are documented. No guessed bone names or handedness assumptions.

### WP-02 — Deterministic support-arm solver

Implement a pure, testable solver with explicit inputs: shoulder position, upper-arm and forearm lengths, world-space `gripL` target, desired palm basis, stable elbow pole/bend direction, and blend weight.

Requirements:
- Solve a two-bone shoulder-to-wrist chain.
- Clamp target distance to the reachable interval derived from segment lengths.
- Use a stable pole vector to prevent elbow flips as the weapon crosses character/camera axes.
- Handle degenerate vectors and near-fully-extended poses without NaNs or abrupt quaternion changes.
- Convert solved world-space rotations into correct parent-local bone rotations.
- Orient the palm plausibly against the weapon grip; wrist position alone is insufficient.
- Support blend-in/blend-out from the authored animation pose.

The implementation must determine when Babylon animation groups update bone transforms. Apply the correction after the current animation pose is evaluated and before final world matrices/rendering. Recompute from the animation pose each frame; never layer a correction on top of last frame's corrected rotations.

### WP-03 — Third-person integration

1. Enable correction only for a controlled actor, supported long gun, third-person mode, valid `gripL`, and a weapon root parented to the world-space `weaponMount`.
2. Transform the selected weapon's `gripL` landmark to world space each update.
3. Derive palm orientation from the weapon-local grip basis. If current assets lack a complete basis, add documented per-weapon orientation metadata rather than one global hardcoded rotation.
4. Blend into the solved pose across ready/aim transitions and preserve contact through supported firing overlays.
5. Own only the support-arm chain and minimum shoulder contribution necessary; do not rewrite torso, head, firing arm or lower-body animation.
6. Keep `reportSupportGripAlignment` as a post-solve residual diagnostic, not the mechanism that moves the hand.

### WP-04 — Lifecycle and POV safety

- First-person entry disables/resets third-person support-arm correction; do not reveal hands in the viewmodel.
- First-person exit restores the weapon to the skeletal mount and re-enables correction after the skeleton pose is available.
- Weapon switches reset target and bend-plane history.
- Disarm and unsupported weapon states blend back to authored animation.
- Crouch, walk, aim and fire update the target from the current weapon transform.
- Reset/disposal removes per-frame state/callbacks and restores modified bone state.
- The support-arm solver must not affect first-person weapon position or rotation.

### WP-05 — Automated tests and diagnostics

Pure solver tests:
- reachable/unreachable targets and reach clamping;
- stable elbow bend under small target movement;
- degenerate pole vectors and near-collinear configurations;
- world-to-local rotation conversion;
- palm basis handling;
- blend and reset behaviour.

Integration tests:
- first-person continues to use the camera-relative weapon mount;
- no substitute first-person hands are created or revealed;
- third-person weapon remains attached to the right-hand mount;
- support correction is gated to third-person long-gun states;
- target comes from the selected weapon's transformed `gripL`;
- P-19 and unarmed states do not run long-gun support IK;
- POV and weapon switching leave no stale target or transform.

Retain the wrist-to-grip residual diagnostic. Log at a throttled cadence or on threshold/state changes; avoid per-frame console spam. Include enough state to diagnose elbow flips and palm orientation.

### WP-06 — Visual QA

Validate:
- M4A1 and MPX-9; confirm P-19 remains unaffected.
- idle ready, walk ready, aim/ADS, firing/recoil, crouch aim and crouch movement where supported.
- third-person front, rear, both sides and oblique views.
- first-person ready and ADS before/after POV transitions.
- repeated POV transitions and weapon switches.

Acceptance requires visible palm-to-grip contact, plausible elbow articulation, no arm/weapon penetration, no pose snapping, no first-person regression and no right-hand detachment. A low wrist-distance metric alone is not visual acceptance.

## 5. Candidate file inventory

| File | Planned responsibility |
|---|---|
| `src/game/character/reese-player-001.ts` | Integrate and lifecycle-gate support-arm IK after animation evaluation; preserve first-person mount and right-hand attachment |
| `src/game/weapons/gun-runtime-001.ts` | Expose/validate per-weapon support-grip landmark and, if required, grip orientation basis |
| New `src/game/character/` support-arm solver module (exact name after rig audit) | Pure two-bone IK math, bend stability, reach clamping and transform conversion |
| `src/test/lms-fpv-001.test.ts` | POV transition and first-person non-regression contracts |
| New focused support-arm solver test file | Mathematical and edge-case tests |
| `src/test/lms-gun-hand-equip-001.test.ts` | Weapon hand-mount and support-grip integration regressions |

This inventory is provisional. Confirm exact additions/modifications after the rig audit. Do not modify camera/input/UI/settings files unless a demonstrated dependency requires owner review.

## 6. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Incorrect bone hierarchy or transform space | Audit skeleton and reference mesh before coding; test world/local conversions |
| Elbow flips during aim rotation | Stable pole vector, temporal continuity and deterministic fallback |
| Wrist reaches grip but palm is twisted | Per-weapon grip orientation basis and multi-angle visual inspection |
| IK fights authored animation | Apply after animation evaluation; own only support-arm chain; blend and restore |
| Target is unreachable | Clamp to segment reach and report residual error |
| First-person framing regresses | Keep camera-relative weapon-only path unchanged; add explicit regression tests |
| Right-hand attachment breaks | Preserve existing `attachToBone` and `gripR` solution; test independently |
| Procedural state compounds | Rebuild from current animation pose each frame |
| Pistol/unarmed pose is corrupted | Gate to valid long-gun `gripL`; restore authored animation |
| Diagnostic gives false confidence | Combine residual metrics with mandatory visual inspection |

## 7. Acceptance gates

Not merge-ready until all are satisfied:

- [ ] Right hand remains attached to the firing grip in third person.
- [ ] Left/support palm visibly contacts the selected long gun's authored `gripL`.
- [ ] Wrist-to-target residual is within 0.04 m after correction, with no visible gap.
- [ ] Elbow bend is stable and plausible, without flips or hyperextension.
- [ ] Contact persists through supported idle, walk, crouch, aim and fire poses.
- [ ] M4A1 and MPX-9 are validated; P-19 and unarmed states are unaffected.
- [ ] First-person remains the accepted weapon-only viewmodel; no hands are introduced.
- [ ] First-person framing and ready/ADS pose remain unchanged.
- [ ] POV transitions restore correct parentage without transform drift.
- [ ] No duplicate weapon, renderer or combat authority is introduced.
- [ ] Automated tests and production build pass.
- [ ] Desktop and Android preview QA pass from multiple third-person angles.
- [ ] Owner visually accepts the result before merge consideration.

A passing build or wrist-distance metric does not substitute for visual acceptance.

## 8. Explicit exclusions

No first-person visible hands or separate arms rig; no duplicate camera-space weapon; no changes to accepted first-person framing/ADS, camera/input/aim-guide UI, combat authority, projectiles, damage, ammunition, or unrelated cleanup.

## 9. Authorization boundary

This document is the technical plan only. It does not authorize runtime code changes, preview deployment, merge or production deployment.

**Repository state:** no runtime files have been changed for FPV-AIM-004. Implementation waits for explicit owner approval. Preview, merge and production deployment each require their own explicit approval.
