# FPV-AIM-003 — First-Person Weapon Presentation, Natural Touch Look, and Character-Camera Synchronization Plan

**Date:** 2026-11-29  
**Repository:** `kuzivakwashetembo8/AOB`  
**Working branch:** `feat/optional-first-person-shooting-view`  
**Inspected branch head:** `9348115af9258a1cbd883cd69ee86b30cf301938`  
**Related implementation plan:** [FPV-AIM-002](./FPV-AIM-002-First-Person-Camera-Weapon-Alignment-and-Unified-Aim-Guide-Plan-2026-11-29.md)  
**Status:** Corrective plan prepared for owner review. No runtime implementation is authorized by this document.

---

## 1. Owner assessment and release status

The owner has rejected the current implementation as unacceptable for merge. The branch must remain unmerged until the first-person control and weapon-presentation failures are corrected, tested and visually accepted.

The current work has three outstanding requirements:

1. Natural vertical touch-look: dragging upward must look upward; dragging downward must look downward. Horizontal drag must retain the natural left/right mapping.
2. A properly framed first-person weapon: most of the weapon's barrel and a useful portion of the weapon body must remain visible in the player's view, near/beside the aim guide. The weapon must follow the full camera aim direction, including upward and downward pitch.
3. A documented future default setting for character-facing camera synchronization. This is a design necessity for reliable camera-aligned aiming, but **must not be implemented as part of this corrective change**.

This is a corrective scope, not acceptance of FPV-AIM-002. The previous work's successful compilation or isolated unit tests do not override the owner's observed gameplay failures.

## 2. Repository inspection and diagnosis

### 2.1 Current touch-look path

Inspected file: `src/game/experiments/north-heights-city-8.ts`.

The current pointer handler calculates:

- `dy = event.clientY - lastY`
- `pitch = clamp(pitch + dy * gain * (settings.invertY ? -1 : 1))`

The first-person camera direction uses positive vertical pitch as positive world-space Y. Consequently, with the default `invertY: false`, a downward screen drag increases pitch and looks upward. This is the inverse of the requested natural convention.

**Required correction:** reverse the default vertical-drag-to-pitch sign while retaining the existing invert-Y preference as an explicit user override. Do not alter horizontal drag mapping or sensitivity calibration as a side effect.

Expected natural mapping with invert-Y disabled:

| Screen gesture | Camera response |
|---|---|
| Drag up | Look up |
| Drag down | Look down |
| Drag left | Look left |
| Drag right | Look right |

With invert-Y enabled, only the vertical mapping reverses. Horizontal look remains unchanged.

### 2.2 Current first-person weapon architecture

Inspected files:

- `src/game/character/reese-player-001.ts`
- `src/game/weapons/gun-runtime-001.ts`
- `src/game/experiments/north-heights-city-8.ts`

Current implementation findings:

- `setFirstPersonPresentation` hides selected head/facial meshes and selects a first-person ready animation.
- The weapon remains the existing mesh/root attached to Reese's right-hand bone through `weaponMount.attachToBone(rightHand, referenceMesh)`.
- The weapon is not moved to a camera-relative presentation anchor in first-person mode.
- The first-person camera is positioned near the character's eye line, while the weapon's presentation remains dependent on the world-space skeleton, animation pose, hand mount and character-to-camera relationship.
- The current first-person ready selection uses an authored rifle ready/walk-ready clip where available. The pistol currently falls back to its existing pistol-ready pose.
- The current automated FPV test verifies source contracts and a mathematical bore direction. It does not establish on-screen weapon occupancy, visible barrel length, weapon framing across pitch, or hand/grip quality.

This explains why the existing implementation can have a mathematically aligned weapon transform but still show only a tiny portion of the weapon in the camera. The presentation frame and weapon/hand rig have not been solved as a first-person viewmodel composition problem.

### 2.3 COD reference inspection

Inspected COD repository components:

- `src/weapons/defs.js`
- `src/weapons/index.js`
- `src/weapons/viewmodel.js`
- `src/weapons/hands.js`
- `src/weapons/clips.js`

Relevant architectural patterns:

- A camera-tracked viewmodel anchor follows the active camera's world transform.
- The weapon has deliberate camera-relative hip/ready position and rotation parameters.
- ADS positioning is solved from an authored sight landmark and eye-relief measurement, rather than by moving the reticle.
- Weapon-local grip landmarks drive the support-hand target.
- A two-bone hand/arm solver keeps the hand attached to the weapon while the weapon presentation changes.
- The weapon's muzzle and bore are queried from the final transformed weapon model.

This is the reference architecture for first-person framing. It is not an instruction to port COD's Three.js renderer, projectile simulation, or entire weapon system into AOB.

AOB must continue to use Babylon.js for gameplay rendering and its existing weapon assets, character asset and gameplay combat boundary.

---

## 3. Required behaviour and acceptance contract

### 3.1 Natural touch-look

- Default vertical touch-look follows the natural drag direction.
- Drag-up produces upward camera pitch; drag-down produces downward camera pitch.
- Drag-left/right continues to rotate yaw naturally.
- The existing invert-Y preference remains functional and reverses only vertical look.
- Desktop pointer look and touch look must be tested independently because their sensitivity paths differ.
- Pitch clamping remains in force; the sign correction must not widen or narrow the permitted pitch range.
- No aim-state toggle, weapon switch or camera-mode transition may invert the input convention unexpectedly.

### 3.2 First-person weapon is part of the player's POV

When first-person mode is active and a firearm is equipped:

- A substantial, recognisable portion of the selected weapon must be visible at ordinary level aim.
- Most of the visible barrel, including a readable muzzle direction, must remain inside the frame; the receiver/handguard and enough of the weapon body must be visible to communicate the held weapon.
- The weapon should occupy a deliberate lower-right or adjacent-to-reticle composition, without obscuring the centre aim guide or target.
- The exact framing must be measured for each firearm, not assumed identical across the M4A1, MPX-9 and P-19.
- Weapon orientation must follow camera yaw and pitch in full 3D. Looking upward must visibly raise the weapon's bore and barrel with the aim direction; looking downward must lower it.
- The weapon must remain meaningfully visible across the supported pitch range, including high upward aim. It must not disappear, clip out of the frustum, or leave only a few pixels visible.
- Ready/hip-fire and ADS are distinct presentation states. ADS aligns the weapon's authored sight landmark with the fixed camera optical axis/aim guide. Switching between ready and ADS must not move the camera or reticle.
- The weapon and hands must read as a coherent held object. The firing hand must remain on the firing grip and the support hand must remain on its intended grip/handguard landmark.
- Walking, crouching, weapon switching, reload, firing, recoil and recovery must not leave the first-person weapon detached, frozen, incorrectly oriented or out of frame.
- Third-person presentation and other clients' character representation must not inherit local first-person-only camera offsets.

### 3.3 Rendering and asset constraints

- Keep Babylon.js as AOB's gameplay renderer.
- Reuse the existing M4A1, MPX-9 and P-19 procedural weapon assets and their authored muzzle, sight and grip landmarks.
- Do not import COD's Three.js viewmodel or introduce a second gameplay renderer.
- Do not create a second independent firing weapon, duplicate ammunition state, or visual-only muzzle that disagrees with the actual firing model.
- The same authoritative weapon transform must supply the visible muzzle/bore orientation and any supported shot presentation data.
- Prefer one selected weapon instance with a controlled first-person presentation parent/anchor, or another measured architecture that avoids two independently animated weapon copies.
- If the current Reese skeleton cannot produce a convincing camera-space grip while maintaining world-space character animation, explicitly document the least-complex viable local first-person arm/hand presentation strategy before implementation. Do not silently compromise grip contact or third-person animation.
- Preserve the existing firing/damage boundary. This corrective task must not invent projectile or hit authority; the earlier documented combat-foundation blocker remains separate.

---

## 4. Proposed implementation work packages

### WP-01 — Correct and test look-axis semantics

**Primary file:** `src/game/experiments/north-heights-city-8.ts`  
**Related files:** `src/game/input/touch-camera-sensitivity.ts`, relevant camera/input tests.

Tasks:

1. Correct the vertical pointer delta sign so the default mapping follows natural drag direction.
2. Preserve the `invertY` setting as a vertical-only inversion.
3. Keep horizontal yaw mapping and existing sensitivity calibration unchanged unless tests expose an independent defect.
4. Confirm the same intended semantics apply while armed and unarmed, in first-person and third-person.
5. Verify desktop pointer and mobile touch/pen paths separately.
6. Add deterministic unit tests for all four gesture directions, both invert-Y states, and pitch-boundary behaviour.

**Exit criteria:** the input-to-camera mapping tests pass and the actual preview gesture behaviour matches the mapping table in §3.1.

### WP-02 — Establish a camera-relative first-person weapon presentation

**Primary files:**
- `src/game/character/reese-player-001.ts`
- `src/game/weapons/gun-runtime-001.ts`
- `src/game/experiments/north-heights-city-8.ts`

Tasks:

1. Audit the existing Reese right-hand bone mount, animation-group transforms, local muzzle/sight/grip landmarks and weapon root hierarchy.
2. Define one explicit first-person presentation coordinate space relative to the active camera. It must have measured position, orientation, near-plane and field-of-view constraints.
3. Select an architecture that keeps one authoritative weapon instance. Evaluate whether the existing root can switch between the skeletal third-person mount and a camera-relative first-person mount without duplicate meshes or stale parent transforms.
4. Ensure camera-relative positioning does not cause the weapon to drift with the character's world position or disappear when character heading changes.
5. Establish separate measured ready/hip-fire framing targets for M4A1, MPX-9 and P-19.
6. Define a consistent barrel/muzzle visibility envelope at level pitch, representative upward pitch, representative downward pitch and near-vertical aim.
7. Keep the reticle/aim guide fixed at the camera's intended aim point. Never move the reticle to disguise a weapon alignment error.
8. Ensure first-person camera pitch and weapon bore direction use the same authoritative aim basis.
9. Retain a stable camera-up/weapon-up basis and explicitly test near-vertical basis degeneracy and roll flips.
10. Define a first-person hand solution: preserve the existing authored firing grip and support-hand landmarks. If the world-space Reese arm skeleton cannot reach a camera-relative weapon naturally, design a local first-person hand/arm pose using the existing character/weapon assets and clearly isolate it from third-person/world representations.
11. Preserve the existing animation lifecycle and cleanly restore the skeletal weapon mount on first-person exit, character disable, disarm, weapon switch, reset and disposal.
12. Ensure weapon visibility and transform ownership are deterministic during first-person entry/exit; no one-frame jump or stale parent matrix.

**Exit criteria:** all three weapons remain clearly visible and coherently held across the required camera directions, while only one authoritative weapon instance and one firing state exist.

### WP-03 — Solve ADS, bore alignment and animation integration

**Primary files:** `src/game/character/reese-player-001.ts`, `src/game/weapons/gun-runtime-001.ts`.

Tasks:

1. Measure the authored sight landmark and muzzle/bore axis for every weapon.
2. Align the ADS sight picture to the fixed camera optical axis/reticle using the weapon's actual sight landmark.
3. Keep the visible bore direction consistent with the full camera aim vector.
4. Preserve the ready-to-ADS camera and reticle position exactly.
5. Define animation priority for ready, ADS, walk, crouch, reload, fire and recoil.
6. Ensure first-person camera-relative presentation does not leak into third-person or remote character rendering.
7. Verify muzzle FX are emitted at the actual transformed muzzle point and follow the same bore orientation to the extent supported by the existing combat event contract.
8. Keep the known missing authoritative projectile/hit integration documented as a separate blocker; do not expand this task into an unapproved combat-system rewrite.

**Exit criteria:** measured sight error, muzzle/bore error and grip-contact error are recorded for each weapon and stay within owner-approved tolerances.

### WP-04 — Regression tests and visual verification

**Likely files:**
- `src/test/lms-fpv-001.test.ts`
- `src/test/lms-gun-hand-equip-001.test.ts`
- Relevant North Heights camera/input and settings tests.

Automated coverage:

- Natural drag direction and invert-Y semantics.
- Desktop pointer and touch/pen input paths.
- First-person entry/exit and weapon-parent restoration.
- Weapon framing transform for each weapon.
- Full 3D bore alignment at level, upward, downward and near-vertical pitch.
- Stable camera-up basis without roll flips.
- Sight-to-reticle alignment in ADS.
- Firing-hand and support-hand grip landmark preservation.
- Weapon visibility during walk, crouch, reload, fire and recoil.
- No duplicate weapon instance or renderer.
- No third-person transform/animation regression.
- Cleanup on disarm, pause, weapon switch, character disable, reset and disposal.

Manual visual matrix (all three weapons):

| Test | Required result |
|---|---|
| Level ready view | Substantial weapon body and most of barrel visible; reticle unobstructed |
| Level ADS | Sight landmark aligned to fixed reticle; camera does not move |
| Upward look | Weapon bore/barrel visibly follows upward aim and remains in frame |
| Downward look | Weapon bore/barrel follows downward aim and remains in frame |
| Near-vertical look | No disappearance, roll flip or invalid weapon basis |
| Horizontal yaw sweep | Weapon remains camera-relative and correctly held |
| Walking/crouching | No detached hands, clipping or weapon pop |
| Reload/fire/recoil | Animation remains coherent; weapon returns to correct ready/ADS pose |
| Exit to third person | World-space skeletal mount and ordinary character presentation restore cleanly |

Test desktop and Android touch in portrait and landscape. Record device/browser, branch commit, preview URL, screenshots/video, and pass/fail/not-run for each case. Automated test success is not visual acceptance.

### WP-05 — Documentation-only future camera setting (explicitly excluded from implementation)

**Documentation target:** this plan and the camera/settings architecture documentation when a separate camera-settings implementation is planned.

**Proposed setting:**

- Display label: **Synchronize camera with character**
- Proposed settings key: `characterCameraSync`
- Proposed default: `true`
- Control: user-toggleable boolean in the existing camera/settings category.

**Required semantics when enabled:**

1. In third-person on-foot play, camera yaw follows the character's horizontal facing direction.
2. The camera remains behind the character, keeping the character's back as the default third-person view.
3. When the character turns left or right, the camera rotates with that turn rather than allowing the character to rotate independently to face the camera.
4. Camera and character facing remain synchronized so a camera-centred aim guide and the character's weapon-facing direction do not silently diverge.
5. The player can still choose first-person or third-person. This setting does not force either POV.
6. Vertical camera pitch remains independently controllable; the setting synchronizes horizontal facing/yaw, not the camera's vertical pitch to the character body.
7. Vehicle, machine-camera, interior/lift and other dedicated camera contexts retain their own ownership rules unless a later design explicitly includes them.

**Required semantics when disabled:**

- Restore the existing free third-person orbit behaviour, including the ability to orbit around and view the character from the front.
- Camera orbit and character facing may diverge by design; the UI/aim system must not imply that camera-centred aim and character-facing direction are synchronized in this mode.

**Why this setting is necessary:**

The aim guide is camera-relative. If the camera remains facing forward while the character rotates toward the camera, the player can see the character's front while the camera reticle still points in a different direction from the character's facing/weapon alignment. That creates an avoidable aiming discrepancy. A default camera-follow mode keeps third-person camera yaw, character facing and camera-aligned aim intent coherent. The opt-out preserves player freedom and avoids forcing first-person.

**Explicit exclusion:** WP-05 is documentation only in this corrective implementation. Do not add `characterCameraSync` to `Settings`, defaults, settings hydration, settings UI, runtime camera logic, or tests as part of FPV-AIM-003. Its implementation requires a separate owner-approved scope and review.

---

## 5. Candidate file inventory

| File | Responsibility |
|---|---|
| `src/game/experiments/north-heights-city-8.ts` | Correct vertical drag sign; first-person camera-relative weapon presentation coordination and mode transitions |
| `src/game/character/reese-player-001.ts` | One weapon instance across world/camera presentation; first-person hand/grip integration; animation and lifecycle ownership |
| `src/game/weapons/gun-runtime-001.ts` | Weapon basis, grip/muzzle/sight landmark transforms and first-person presentation helpers |
| `src/test/lms-fpv-001.test.ts` | Natural look direction, first-person presentation, bore/sight and transition contracts |
| `src/test/lms-gun-hand-equip-001.test.ts` | Existing weapon coordinate and grip contract regression coverage |
| Relevant camera/input test files | Desktop/touch mapping and pitch constraint coverage |
| `src/ui/menus/settings-state.ts` | **Not in this corrective implementation.** Candidate future file for the separately approved `characterCameraSync` setting |
| `src/ui/menus/settings-editor.tsx` | **Not in this corrective implementation.** Candidate future UI for the separately approved camera-sync toggle |
| Future camera runtime and tests | **Not in this corrective implementation.** Candidate future implementation of camera/character yaw synchronization |

Exact additions and modifications must be confirmed after the implementation authorization and a focused reinspection of current branch code.

## 6. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Camera-relative weapon breaks the world-space Reese rig | Use an explicit, reversible parent/presentation transition and test third-person restoration |
| A second weapon instance is introduced accidentally | Require one authoritative weapon instance and audit object identity/lifecycle |
| Arms cannot reach camera-space weapon grips | Measure arm reach and grip error first; design a minimal local first-person arm solution instead of hiding the defect |
| Weapon is visible but points away from reticle | Measure muzzle bore and sight landmarks against the camera basis; keep reticle fixed |
| Pitch near vertical creates roll flips | Use a stable orthogonal camera-up basis with degenerate-vector handling |
| Weapon framing differs across models | Calibrate each weapon from its own muzzle, sight and grip landmarks |
| Natural touch fix breaks invert-Y | Test both settings states and preserve horizontal input |
| First-person offsets leak to third-person | Isolate presentation state and assert restoration on every exit path |
| Camera-sync setting is accidentally implemented with this work | Keep WP-05 explicitly documentation-only and exclude its runtime/settings files from the corrective change |
| Missing authoritative shot resolver is mistaken for a visual fix | Preserve the existing documented combat boundary and report it separately |

## 7. Acceptance gates and merge decision

The branch is **not merge-ready** until all implementation requirements in §3.1 and §3.2 pass automated tests and manual visual QA.

Merge remains prohibited until:

- [ ] Natural touch-look works in all four directions with invert-Y both off and on.
- [ ] M4A1, MPX-9 and P-19 are substantially visible in first-person at level aim.
- [ ] Most of each barrel remains visible in the intended framing.
- [ ] Weapon bore follows camera yaw and pitch across the supported pitch range.
- [ ] Weapon remains in frame when looking up and down.
- [ ] Reticle remains fixed while ready/ADS transitions occur.
- [ ] Firing and support hands maintain coherent contact with their authored grip landmarks.
- [ ] No duplicate gameplay weapon, renderer, ammo state or firing authority is introduced.
- [ ] Third-person baseline, character animation and weapon mounting remain intact.
- [ ] Lifecycle transitions restore the correct parent, pose and visibility.
- [ ] Full automated test suite and production build pass.
- [ ] Desktop and Android visual QA evidence is recorded and owner-reviewed.
- [ ] The camera-sync setting is documented as future work only and has not been implemented in this scope.

A passing build alone is insufficient. No merge, production deployment, or claim of feature completion is authorized by this plan.

## 8. Authorization boundary

This document is the technical plan for owner review. It authorizes documentation of the requested requirements and future camera-sync setting only.

**No runtime files have been changed for FPV-AIM-003.** Implementation, preview deployment and merge require their respective explicit approvals. The existing branch remains unmerged and unacceptable for merge until the owner reviews the corrective work and accepts its visual results.


---

## 8. Corrective execution checkpoint — 2026-11-29

**Owner authorization:** Patch the rejected vertical-look behaviour and create a new Vercel preview. This authorization is limited to the vertical pointer-look defect; it does not authorize the camera-relative weapon presentation work package or the future character-camera synchronization setting.

### WP-01 implementation

- Root cause confirmed in `src/game/experiments/north-heights-city-8.ts`: screen-space `clientY` increases downward, while positive camera pitch points upward. The previous expression added the downward delta to pitch, reversing the natural mapping.
- Added `src/game/input/north-heights-pointer-look.ts` with a finite-safe `northHeightsPointerPitchDelta` mapping. Default drag-up now produces positive pitch and drag-down produces negative pitch. `invertY` reverses only the vertical mapping.
- Routed the existing desktop/touch pointer handler through the helper. Horizontal yaw accumulation and both sensitivity paths are unchanged; existing pitch clamping remains unchanged.
- Added deterministic coverage for both vertical directions, both invert-Y states, non-finite input handling, and preservation of horizontal yaw mapping.

### Verification and release boundary

- Automated verification: pending preview build/test output.
- Manual preview verification: pending; specifically test drag-up/down and left/right with invert-Y disabled and enabled, on desktop pointer and touch input.
- WP-02 first-person camera-relative weapon presentation remains outstanding and is not addressed by this patch.
- WP-05 character-camera synchronization remains documentation-only.
- Branch remains **unaccepted for merge** until all applicable FPV-AIM-003 acceptance criteria pass and the owner visually accepts the result.
