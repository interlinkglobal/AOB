# FPV-AIM-002 — First-Person Camera, Weapon Alignment and Unified Aim Guide
**Date:** 2026-11-29  
**Target branch:** `feat/optional-first-person-shooting-view`  
**Planning status:** Owner approved — 2026-11-29  
**Implementation status:** In progress — runtime implementation commit `d9e9e0a47e7a07d09892929e9d892fa42013c470`; visual/automated verification pending

## 1. Objective

Correct and complete the optional first-person shooting experience and make the existing aim guide usable in both first- and third-person armed play. Camera orientation, character facing, weapon bore, muzzle direction and the actual shot trajectory must share one coherent aiming solution.

The feature must preserve the existing third-person default, Reese character rig, Babylon.js scene, Rapier movement authority, procedural weapon models and combat input. It must not add a second aiming button, duplicate weapon, alternate renderer or parallel combat system.

## 2. Owner-approved behaviour

### 2.1 First-person camera and facing

- Enabling first-person from the existing top-right camera control enters first-person looking along the character's current world-facing direction, not the previous third-person orbit direction.
- The player cannot rotate the camera behind the character while the character remains facing forward. Horizontal look input turns the character and camera together; there is no independent unrestricted first-person camera yaw.
- Vertical look remains independent of horizontal facing and retains the existing natural pitch range, including looking almost vertically upward. Do not impose a restrictive upward pitch cap as a workaround for horizontal look-behind.
- Leaving first-person restores the existing third-person camera/orbit behaviour without a heading snap or accumulated yaw error.
- Existing mode/context gates remain authoritative: first-person is on-foot, character-enabled, not paused, not in a vehicle, Machine Camera, lift travel/cabin or another currently excluded context.

### 2.2 First-person weapon and firing alignment

- The armed weapon is framed naturally in the lower-right portion of the first-person view, with enough of the barrel visible while looking level. The player must not look down merely to see the weapon.
- The weapon remains in-frame when looking upward. Its presentation must not depend on camera pitch being artificially reduced.
- Weapon orientation follows the full aim direction, including vertical pitch. The barrel/bore direction and muzzle forward vector must be aligned with the camera's aim vector, including near-vertical sky aiming.
- The actual firing trajectory must originate at the weapon muzzle and follow the weapon's solved bore direction. A centre reticle or camera ray alone is not proof of weapon alignment and must not silently replace muzzle/bore-based firing.
- Keep the existing real weapon assets, authored grip landmarks and Reese hand/support-hand rig. Do not create a duplicate camera-space gun or substitute hands unless a separately reviewed technical constraint makes the existing rig demonstrably unsuitable.

### 2.3 Unified aim guide in both camera modes

- The existing on-screen aim guide is available whenever a firearm is equipped, in both first- and third-person.
- It remains a toggle: one activation enters aiming; the next returns to the resting/ready weapon posture.
- Aim state, character pose, weapon orientation and firing direction stay synchronised with the player's intended direction.
- In first-person, aiming transitions the weapon from the natural ready/hip-fire pose into an aligned sight/aim pose without moving the camera or reticle to meet the weapon.
- In third-person, aiming uses the existing character/weapon animation and facing system; it must not create a competing camera or weapon-control mechanism.
- Disarming, leaving an eligible context, pausing, character disablement, respawn/reset and other lifecycle interruptions clear aim state and restore the appropriate resting posture.
- Firing while aiming must preserve the aim state; recoil is a transient presentation layer and must not permanently alter the base aim transform.

## 3. Current branch audit

The following observations were verified against the target branch at the time this plan was prepared.

### 3.1 Camera and character heading

File: `src/game/experiments/north-heights-city-8.ts`

- The scene owns `yaw` and `pitch`; pointer movement changes yaw freely and pitch through `clampNorthHeightsPitch`.
- `setCameraAt` activates first-person when the saved setting and current on-foot/context gates permit it. It places the camera at the calibrated eye position and targets a vector derived from yaw and pitch.
- The initial third-person orbit yaw is `Math.PI`; the character's initial heading is also `Math.PI`.
- In the fixed-step walk update, the actor receives camera yaw while first-person is active, otherwise the movement-derived `headingYaw`. This is a useful existing coupling, but the first-person transition currently retains the orbit yaw rather than explicitly seeding it from the character's current heading.
- Third-person orbit yaw and character heading are separate state concepts. Entering first-person must explicitly reconcile them; exiting must preserve/reconstruct the third-person orbit without a discontinuity.
- Pitch is currently clamped through the shared camera constraint helper. The plan is to retain the existing valid upward range and verify near-vertical aiming rather than introduce a new low cap.

### 3.2 Character and weapon presentation

File: `src/game/character/reese-player-001.ts`

- Reese is the existing 70-animation GLB rig. The same actor, skeleton, hand mount and weapon roots serve both camera modes.
- The first-person path hides local head/facial meshes and keeps the real weapon mounted to the animated hand.
- Existing animation groups include rifle/pistol ready and aim clips. First-person rifle ready and walking-ready clips are already composed from the low-ready source animation; rifle/pistol aim clips exist.
- `setFirstPersonAiming` currently refuses changes unless first-person is active and a gun is equipped. The aim-guide state is therefore explicitly first-person-only at the actor boundary.
- `setFirstPersonPresentation` clears the aiming flag on every camera-mode transition.
- `alignWeaponMountToCharacterForward` solves the weapon mount against a horizontal character-forward vector. It does not include camera pitch, so it cannot satisfy vertical barrel alignment by itself.
- The weapon root is attached to the right-hand mount. The authored `gripR`, optional `gripL`, and `muzzle` landmarks are retained in weapon metadata.
- `muzzleWorld()` resolves the world-space muzzle point from the selected weapon root. Firing presentation emits muzzle FX from this point.
- Combat presentation currently calls the registered shot handler with the weapon ID. The North Heights registration shown below routes that callback to automatic-fire or shoot audio. This path does not itself pass a direction vector or demonstrate a projectile/raycast trajectory.

### 3.3 Aim-guide UI and input

File: `src/routes/north-heights-preview.tsx`

- The existing guide is the `gtd-first-person-reticle` button, with a centred reticle, `aria-pressed` state and click-to-toggle semantics.
- It is currently rendered only when `firstPersonAvailable` is true. That predicate requires first-person shooting to be enabled, a character and weapon to be active, and eligible on-foot context.
- Its state is named `firstPersonAiming`; its setter calls `controller.setReeseFirstPersonAiming`.
- The UI already implements toggle semantics, so no new aim button or hold-to-aim conversion is needed.
- The guide needs to become an armed-state aim control independent of camera mode. Its visual treatment and accessible label should describe aiming rather than imply first-person-only availability.

File: `src/ui/hud/touch-controls.tsx`

- Existing touch actions include combat/fire and crouch; no separate aim action is defined there.
- Do not add a second touch aim action. The existing central aim-guide control is the interaction to extend across camera modes.

### 3.4 Weapon runtime and firing authority
### 3.5 WP-01 result — authoritative firing-path audit

**Finding: no authoritative weapon hit/projectile path exists in this branch.**

The current accepted shot path is presentation-only:

- `src/game/character/reese-player-001.ts` resolves the authored muzzle point, selects the firing animation/overlay and emits muzzle light. `triggerCombat()` is explicitly documented as animation-and-audio-only.
- The character shot handler accepts a weapon ID only. It does not carry a muzzle origin or bore direction.
- `src/game/experiments/north-heights-city-8.ts` registers the callback to start/stop automatic-fire audio or play the pistol shoot cue.
- The existing combat regression tests and prior combat decisions explicitly exclude raycasts, hit detection, damage, ammunition and projectiles. No authoritative hit resolver or projectile owner was found in the branch tree/code search.

**Scope decision:** this implementation does not add damage, hit detection, ammo or projectiles and does not create a parallel combat authority. The new weapon solver aligns the authored local -Z bore to the shared 3D aim basis, but the live shot remains animation/audio/muzzle presentation only. Therefore the acceptance item requiring a real shot trajectory is **blocked**, not passed.

**Smallest owner-reviewable follow-up:** approve a separate combat-foundation work package defining one authoritative hitscan contract backed by the existing Rapier world and a target/damage interface. Its shot input should be a single immutable solution containing weapon ID, transformed muzzle origin and transformed bore direction; the resolver should own range/filtering and apply at most one hit/damage result per accepted shot. Do not implement that resolver as part of this FPV presentation patch without its own approved scope.


File: `src/game/weapons/gun-runtime-001.ts`

- The three procedural weapons are `m4a1`, `mpx9` and `p19`.
- Source weapon space documents +Y as up, -Z as muzzle/forward and +Z as stock/back. The mount solver currently maps the horizontal character-forward vector into the attached mount's local basis.
- Weapon metadata retains grip and muzzle landmarks, which can support a measured bore/muzzle alignment solution.

Files: `src/game/experiments/north-heights-city-8.ts`, `src/game/character/reese-player-001.ts`

- The North Heights shot-handler registration currently invokes audio only (`startAutomaticFire`, `playCombatCue`, `stopAutomaticFire`).
- The character combat implementation tracks shot cadence, animation and muzzle FX; its public shot callback receives a weapon ID only.
- Before implementation changes firing direction, trace the repository's authoritative damage/hit/projectile path and establish whether one exists for these weapons. The inspected character callback is not that authority. If no authoritative shot simulation exists, document that as a concrete integration gap and propose the smallest owner-reviewable extension; do not claim a real trajectory is fixed by rotating a mesh or reticle.

### 3.6 Relevant existing documentation

- `documentations/Combat-Issues/COMBAT-003-First-Person-Weapon-Viewmodel-and-Aiming.md`
- `documentations/Development/GTD-LMS-FPV-001-Optional-First-Person-Shooting-View-Comprehensive-Technical-Implementation-Plan-2026-11-21.md`

The existing FPV plan/addendum already establishes ready versus ADS poses, use of the existing aim-guide control, fixed reticle, sight-to-optical-axis alignment, camera as first-person look authority and preservation of third-person behaviour. This plan narrows those principles to the current branch and adds explicit horizontal facing, vertical bore alignment and real firing-trajectory requirements.

## 4. Engineering constraints and invariants

1. **One look authority per mode.** First-person camera yaw/pitch is the aim direction; horizontal yaw also owns character facing. Third-person aim must resolve a stable intended direction from the existing gameplay camera/aim state without creating an independent controller.
2. **Separate horizontal facing from vertical aim.** Character body yaw follows the horizontal projection of aim direction. Weapon pitch follows the full 3D aim vector. Looking upward must not tilt the whole character or force the camera to look down.
3. **Single transform contract.** Preserve the documented weapon local axes (muzzle -Z, top +Y) and solve the transform from measured landmarks/basis vectors. Avoid scattered Euler offsets and hard-coded per-frame corrections.
4. **Muzzle-based trajectory.** The shot simulation must receive a world-space muzzle origin and a normalized world-space bore/aim direction derived from the solved weapon transform. Any target ray or projectile must be consistent with that direction; do not substitute a reticle ray without reconciling the muzzle-to-target geometry.
5. **No duplicated systems.** Keep Babylon.js as the gameplay renderer, the existing Rapier capsule as movement authority, existing Reese animations and the current combat/fire input as the source of shot events.
6. **Aim state is camera-mode agnostic.** UI and actor state must represent one armed aim-guide toggle. Camera mode determines the appropriate presentation/transform, not whether the aim state exists.
7. **Lifecycle safety.** Clear or restore state deterministically on weapon change, disarm, pause, mode/context change, first-person exit, character disable, reset/respawn and disposal.
8. **Third-person regression protection.** Preserve the current default camera, weapon mount, animation selection, firing cadence, recoil, muzzle FX and movement when aim is inactive.
9. **No unverified claims.** Compilation, unit tests and automated DOM checks do not replace visual/manual validation of framing, grip, sight alignment and sky aiming.

## 5. Proposed implementation work packages

### WP-01 — Complete runtime audit and establish measurement baselines

**Files to inspect further before editing**
- `src/game/experiments/north-heights-city-8.ts`
- `src/game/character/reese-player-001.ts`
- `src/game/weapons/gun-runtime-001.ts`
- The concrete damage/hit/projectile implementation discovered by repository search
- Existing camera constraint helpers and relevant tests

**Tasks**
- Trace the complete aim-guide click path and all state resets.
- Trace the combat event from HUD to `action("combat")`, actor shot event, registered callback and authoritative damage/hit system.
- Identify whether current shots are audio/presentation-only or reach an actual hit/damage authority; record the exact files and API.
- Measure each weapon's local muzzle point, forward/bore axis, top axis and sight landmark in model space. Verify axis signs against the existing -Z forward contract.
- Record camera forward, character horizontal forward and current third-person orbit/heading relationship.
- Establish baseline third-person screenshots and automated test results before changes.

**Exit criteria:** an explicit, source-backed data flow and coordinate-space diagram; no assumed projectile API or guessed weapon offsets.

### WP-02 — First-person entry, yaw and facing synchronisation

**Primary file:** `src/game/experiments/north-heights-city-8.ts`

**Tasks**
- Add an explicit first-person entry transition that seeds camera yaw from the character's current world heading (`headingYaw` / actor root yaw), not the third-person orbit yaw.
- Keep a saved third-person orbit state separate from the active first-person heading so returning to third person does not snap or lose the user's orbit.
- While first-person is active, apply horizontal look input to the shared character/camera yaw. The actor root must face the same horizontal direction as the camera's aim projection.
- Ensure camera update and fixed-step actor update consume the same authoritative yaw state, avoiding one-frame lag or competing heading writes.
- Preserve pitch as a separate degree of freedom using the accepted pitch constraint. Confirm high-angle/near-vertical upward look remains available.
- On context transitions, restore state consistently and avoid resetting to stale orbit values.

**Tests**
- Enter first-person while third-person orbit is behind/offset from the actor; first-person starts along actor forward.
- Sweep yaw through 360 degrees; character facing follows camera continuously and no camera-only look-behind occurs.
- Sweep pitch from level to the maximum accepted upward angle; yaw/facing remain stable.
- Exit/re-enter first-person repeatedly while moving and stationary; no heading/orbit discontinuity.

### WP-03 — Full 3D weapon orientation and stable first-person framing

**Primary files:** `src/game/character/reese-player-001.ts`, `src/game/weapons/gun-runtime-001.ts`

**Tasks**
- Replace the horizontal-only weapon orientation assumption with a full 3D aim-basis solver that maps weapon local -Z bore to the authoritative world aim direction and preserves a stable up/roll basis.
- For first-person, derive the weapon's aim direction from the same camera yaw/pitch used to construct the camera view. Character yaw remains the horizontal projection only.
- Keep the actual weapon and hand rig alive. Determine whether the current hand-bone mount can support camera-pitch tracking while retaining authored grip contacts. If animation constraints prevent that, isolate the minimum required first-person presentation transform while retaining the same weapon asset and avoiding duplicate renderers.
- Establish per-weapon ready/hip-fire framing transforms so the weapon occupies the lower-right frame at level pitch with a visible barrel.
- Ensure the weapon remains visible during upward pitch. Prefer camera-relative presentation offsets for framing, but keep its world bore aligned to the aim vector; do not rotate the camera or reticle to compensate.
- Establish distinct ready and ADS pose targets. In ADS, measure and align the authored sight landmark to the camera optical axis/centre reticle. In ready mode, retain natural lower-right placement.
- Preserve right-hand and support-hand contact with `gripR`/`gripL`; report measured grip error for each weapon.

**Tests**
- Level view: lower-right weapon framing, visible barrel, clear centre target region.
- High upward pitch and near-vertical sky aim: weapon remains in-frame and bore follows the camera aim.
- Yaw sweep: weapon tracks without roll flips or discontinuities.
- Ready-to-ADS-to-ready: camera and reticle remain fixed; sight landmark alignment is measured.
- M4A1, MPX-9 and P-19: separate alignment and grip measurements.

### WP-04 — Unified first- and third-person aim-guide state

**Primary files:** `src/routes/north-heights-preview.tsx`, `src/game/experiments/north-heights-city-8.ts`, `src/game/character/reese-player-001.ts`

**Tasks**
- Replace the first-person-only availability/state naming with armed aim-guide availability/state. Show the existing guide whenever a weapon is equipped in eligible on-foot play, regardless of first-/third-person setting.
- Preserve the current click-to-toggle semantics and accessible pressed state. Do not add a separate aim button to touch controls.
- Extend the controller/actor aim API so it accepts the single shared aim state in either camera mode.
- In first-person, toggle the viewmodel/weapon between ready and ADS, using camera forward as the aim authority.
- In third-person, toggle the existing authored weapon aim pose and align character facing/weapon orientation with the current intended aim direction using existing camera/character control. Do not route through first-person-only guards.
- Define explicit precedence for locomotion, sprint, crouch, firing animation and ADS. Running restrictions already present in combat must remain intact; do not leave aim stuck after sprint or animation interruption.
- Clear aim state when disarmed or when the guide is no longer available. Keep UI and runtime state synchronised after pause, mode changes, weapon switches and character changes.

**Tests**
- Armed in third person: guide visible; toggle enters aim pose; second toggle returns to ready.
- Armed in first person: same guide and toggle semantics; sight alignment verified.
- Unarmed: guide hidden and aim state false.
- Switch weapon, disable character, pause/resume and leave eligible context while aiming: no stale pressed state or stuck pose.
- Fire during aim: aim state persists and recoil returns to the correct base pose.

### WP-05 — Weapon bore, muzzle origin and authoritative shot trajectory

**Primary files:** `src/game/character/reese-player-001.ts`, `src/game/experiments/north-heights-city-8.ts`, `src/game/weapons/gun-runtime-001.ts`, plus the authoritative combat/hit file identified in WP-01.

**Tasks**
- Expose a weapon firing solution containing selected weapon ID, world-space muzzle origin, normalized world-space bore direction and (if needed by the existing simulation) a target/impact query derived consistently from that bore.
- Update the shot event contract so the authoritative firing system receives the firing solution at the instant each shot is emitted. Preserve existing automatic-fire cadence and release/stop lifecycle.
- Ensure the bore vector is taken from the transformed weapon local -Z axis, not inferred from the reticle location or a stale actor yaw.
- Route single-fire and each automatic-fire cadence tick through the same firing-solution path.
- Preserve muzzle FX at the real muzzle point and orient any directional FX from the bore vector rather than horizontal actor yaw alone.
- If the current branch has no actual damage/projectile/hit authority for these firearms, stop at the documented integration boundary and return a precise blocker/proposal for owner review rather than fabricating damage or declaring trajectory complete.

**Tests**
- Compare the computed bore vector to the transformed weapon -Z vector for all three weapons.
- Compare shot direction to camera forward in first-person at level, elevated and near-vertical pitch.
- Verify muzzle origin is the authored muzzle landmark in world space.
- Verify third-person shot direction follows the established intended aim direction.
- Verify automatic fire uses a fresh firing solution for every cadence tick.
- Confirm firing, recoil and muzzle FX do not drift the weapon's base aim transform.

### WP-06 — Automated regression and visual QA

**Likely test areas (confirm exact test paths during implementation)**
- Reese player/weapon transform unit tests
- North Heights camera and controller tests
- Aim-guide route/HUD interaction tests
- Existing COMBAT-001/002/003 and LMS-FPV-001 regression suites

**Required automated coverage**
- Entry/exit yaw state and character-facing synchronisation.
- Full 3D weapon-basis math, degenerate-basis handling and normalized bore direction.
- Per-weapon muzzle/sight/grip landmark calculations.
- Aim-guide visibility and toggle state in both camera modes.
- State cleanup on disarm, pause, character disable, reset, mode/context transition and disposal.
- Shot event carries current muzzle origin and bore direction for single and automatic fire.
- Existing movement, firing cadence, animation, third-person camera and weapon mounting regressions.

**Required manual visual matrix**
- Desktop and Android touch; portrait and landscape.
- First-person entry from different third-person orbit angles.
- Level view and near-vertical upward view, with each weapon.
- Horizontal yaw sweep while confirming body follows view.
- Ready/aim toggle in both camera modes.
- Sight/reticle alignment and target visibility.
- Single and automatic fire while level and while aiming upward.
- Weapon switching, disarm, pause/resume and camera-mode transitions.
- Existing third-person baseline with aim inactive.

Every result must be recorded as **passed**, **failed** or **not run**, with preview URL, commit SHA, device/browser, evidence and reproduction notes. A successful build is not visual verification.

## 6. Candidate file change inventory

| File | Planned responsibility |
|---|---|
| `src/game/experiments/north-heights-city-8.ts` | First-person entry yaw seeding, saved third-person orbit restoration, shared yaw/facing and unified aim controller API |
| `src/game/character/reese-player-001.ts` | Camera-mode-agnostic aim state, full 3D weapon orientation and ready/ADS presentation on the existing Reese rig |
| `src/game/weapons/gun-runtime-001.ts` | Full 3D weapon basis solver using the authored local -Z muzzle axis and camera-up vector |
| `src/routes/north-heights-preview.tsx` | Armed aim-guide visibility and unified toggle state in first-/third-person, independent of the FP camera preference |
| `src/game/core/types.ts` | Only if the established command/controller contract needs a typed aim or firing-solution event; avoid adding redundant input actions |
| Authoritative combat/hit/projectile source (TBD by WP-01) | Consume muzzle origin and bore direction using existing damage/impact authority |
| Existing relevant test files (TBD by repository audit) | Unit, integration and regression coverage |

Implementation approval was received on 2026-11-29. The branch audit confirmed the test path `src/test/lms-fpv-001.test.ts`; the authoritative hit-system path does not exist and is recorded in WP-01 above.

## 7. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Third-person orbit yaw is mistaken for actor heading on first-person entry | Explicitly seed FP yaw from actor world heading and maintain separate saved orbit state |
| Character yaw and camera yaw update on different ticks | Establish one authoritative yaw value and test frame/fixed-step ordering |
| Existing hand-bone animation cannot support full pitch without grip distortion | Measure grip error; use the smallest isolated FP transform solution while retaining real asset and rig |
| Weapon local axes or model pivots differ across guns | Measure muzzle/sight/grip landmarks independently per weapon; no shared guessed offsets |
| Reticle alignment is mistaken for real firing alignment | Validate transformed weapon -Z bore and pass muzzle+bore into authoritative shot simulation |
| Current shot callback is presentation/audio-only | Trace and document actual damage authority before changing the callback; treat missing authority as a blocker |
| ADS pose conflicts with locomotion/fire overlays | Define animation priority and interruption/recovery rules; add transition regression tests |
| Camera-mode changes leave stale aim state | Centralise state and explicitly clear/restore on all context/lifecycle transitions |
| Third-person behaviour regresses | Capture baseline and run existing third-person camera, weapon and combat suites |

## 8. Acceptance criteria

- [ ] First-person entry faces the character's actual current heading, independent of third-person orbit angle.
- [ ] Horizontal first-person look rotates the character; camera cannot look behind a still-forward-facing character.
- [ ] Vertical look-up freedom is preserved through the existing accepted pitch range, including near-vertical sky aim.
- [ ] First-person weapon is naturally visible lower-right at level pitch, with a visible barrel and no need to look down.
- [ ] Weapon stays in-frame when looking upward.
- [ ] Weapon bore follows the full 3D camera aim direction for M4A1, MPX-9 and P-19.
- [ ] Actual shots use the transformed muzzle origin and bore direction through the authoritative firing system.
- [ ] The existing aim guide appears when armed in both first- and third-person.
- [ ] Aim-guide activation toggles into aim; a second activation returns to ready/rest.
- [ ] First-person sight alignment is measured against the fixed camera optical axis/reticle.
- [ ] Third-person aim synchronises character facing, weapon pose and firing direction without a second aiming system.
- [ ] Aim persists through firing/recoil and clears safely on relevant state/context changes.
- [ ] Third-person default behaviour, movement, firing cadence, weapon grip, audio and existing renderer remain intact.
- [ ] Automated tests pass and manual visual QA is recorded for desktop and Android.

## 9. Delivery and authorisation boundaries

1. Implementation was explicitly approved on 2026-11-29 and is in progress on the existing feature branch.
2. This approval does not authorize a Vercel preview. Preview must be separately requested or explicitly included in a later instruction.
3. Do not merge, promote or production-deploy without explicit owner approval.
4. Do not claim visual verification until the required manual checks have actually been run and recorded.
5. WP-01 confirmed that the authoritative hit/projectile path is absent. The live shot-trajectory portion remains blocked; do not invent a parallel combat authority.
6. Do not mark the feature complete until automated verification and the required visual QA are recorded, and the shot-authority scope decision is resolved.

## 10. Implementation checkpoint — 2026-11-29

**Implementation commit:** `d9e9e0a47e7a07d09892929e9d892fa42013c470`

**Runtime files changed**
- `src/game/experiments/north-heights-city-8.ts`: first-person entry now seeds yaw from Reese's current heading; exit restores the saved third-person orbit while retaining the last first-person character heading. First-person and third-person aiming share the same yaw authority while aiming.
- `src/game/weapons/gun-runtime-001.ts`: weapon orientation solver now accepts a full 3D muzzle-forward vector and a stable up vector; it accounts for the authored local -Z bore axis.
- `src/game/character/reese-player-001.ts`: replaced first-person-only ADS state with one camera-mode-independent aiming state; added full 3D camera aim basis; applies ADS/ready clips in both camera modes while retaining the existing hand-mounted weapon and Reese rig.
- `src/routes/north-heights-preview.tsx`: existing aim guide is now available whenever armed in eligible on-foot play, regardless of selected camera mode. POV changes clear ADS; no new aim button or touch action was added.
- `src/test/lms-fpv-001.test.ts`: replaced FP-only assertions with shared-aim/camera-transition contracts and a numerical near-vertical local -Z bore-alignment test.

**Verification state**
- GitHub confirms the implementation commit is on the target feature branch and all five changed files were fetched back successfully.
- GitHub reported no commit status checks and no associated workflow runs. Automated tests/build have **not been run**.
- Manual visual QA has **not been run**. First-person framing, support-hand contact at high pitch, and third-person ADS appearance remain unverified.
- No Vercel preview was created or opened. Implementation approval did not include preview authorization.
- No merge or production deployment was performed.

**Remaining gates**
1. Run the automated test suite and production build after preview/build authorization or in an approved non-deploying CI environment.
2. Perform the documented desktop/touch visual matrix in a preview after explicit preview authorization.
3. Keep actual muzzle-origin/bore-direction hit resolution blocked pending a separate approved combat-foundation scope, as described in WP-01.




## 11. Failed preview diagnosis and corrective patch — 2026-11-29

**Failed preview:** `dpl_gGRJv3MZW2F6bmGHhpfJGBwudF6c`  
**Failed commit:** `c9ee626755223db2a25eb794e8dfa914b24a8215`  
**Failure stage:** Vitest; the production build command did not run because the test command exited non-zero.

The preview reported 829 passing tests and 4 failing tests across 2 files. Three failures were in `src/test/lms-gun-hand-equip-001.test.ts` and one was in `src/test/lms-fpv-001.test.ts`. All four exposed the same sign error: the weapon mount solver negated the requested bore direction before passing it to Babylon's `Quaternion.FromLookDirectionLH`. The resulting transformed local -Z bore pointed opposite the expected character/camera forward vector, including at near-vertical pitch.

**Correction committed:** `488e2da7fa47f42cfab3f4c0a7a95145ffb5d069` (`fix(weapons): correct LH weapon bore direction`). The solver now transforms the requested muzzle-forward vector into mount-local space without negating it, then builds the orthogonal up basis against that same forward vector. Existing coordinate-contract and near-vertical tests remain unchanged so they continue to enforce the intended axis mapping rather than weakening the assertions.

**Verification state after correction:** source was fetched back from the feature branch to verify the updated solver. The focused tests and full suite have not yet been rerun. A new preview deployment is authorized by the owner and will be used to execute the repository's deployment test/build pipeline. Manual visual QA remains pending until the preview reaches READY. No merge or production deployment is authorized.
