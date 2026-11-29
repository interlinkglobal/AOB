# LMS-FPV-003 — Independent First-Person Weapon Presentation and Dual-Perspective Synchronization

**Project:** Age of Abundance (AOB)  
**Repository:** `kuzivakwashetembo8/AOB`  
**Planning baseline:** `main` at `5b8e141afd5c4f28f4ebfb1d69a66d185574f09f`  
**Date:** 2026-11-29  
**Status:** PLAN FOR OWNER REVIEW — implementation not authorized  
**Scope:** Separate first-person gun/arm presentation from the third-person character presentation while retaining one coherent weapon-handling state.

> **Authorization boundary:** This document authorizes documentation only. It does not authorize runtime code changes, asset changes, branch creation, preview deployment, merge or production deployment. Each of those actions requires the applicable explicit approval.

---

## 1. Objective

Separate **weapon handling state**, **first-person gun presentation**, and **third-person character presentation** into distinct responsibilities.

The player must be able to use the first-person camera with a dedicated camera-space weapon-and-arms viewmodel, while the third-person character continues to exist and perform the corresponding weapon actions as a complete world-space character. A third-person observer must see Reese holding and operating the weapon naturally even while the local player is looking through the first-person view.

Both presentations must describe the same weapon, the same action and the same moment in the action. They must not become two independently controlled weapons.

The required result is:

- **First-person camera:** sees a dedicated first-person arms/hands rig and a camera-relative weapon presentation. The weapon is not attached to Reese's world-space hand skeleton.
- **Third-person camera / observers:** see Reese's normal full-body character rig and a separate world-space weapon presentation that remains correctly held by the character.
- **Shared handling:** both representations are driven by one weapon/action state and one aim intent. They use different visual rigs and transforms to express that state.
- **Camera independence:** changing camera mode selects a presentation channel; it does not change weapon identity, action progress, firing state or aim intent.
- **No character-attached first-person weapon:** this is explicitly excluded. The previous approach failed and must not be proposed or reintroduced.

The phrase *gun perspective* in this plan means the weapon's local visual handling/presentation system. It is not synonymous with the camera mode. A camera chooses what it renders; the weapon state determines what the character is doing; a presentation adapter expresses that state in the selected view.

## 2. Comparative design synthesis

The COD, PUBG and GTA comparison is useful as an architectural reference, not as a mandate to reproduce one game's internal engine implementation. These games differ in camera model, animation authoring, player control and multiplayer presentation. Their relevant shared design lesson is the separation of the local player's first-person visual composition from the full-body world-character representation.

The plan adopts these transferable patterns:

1. **A dedicated first-person viewmodel.** The local view uses a camera-relative presentation rig with its own framing, arm pose, weapon transform and view-specific motion. It is not forced to inherit the world character's shoulder position, body proportions or third-person camera geometry.
2. **A persistent world-character representation.** The full character continues to animate and hold a world-space weapon. It remains the representation used by third-person views and observers.
3. **One action/state source, multiple render representations.** First-person and third-person rigs are not separate gameplay actors. They are visual consumers of the same weapon identity, action transitions, aim direction, locomotion state and event timing.
4. **View-specific animation and IK.** The two rigs may use different poses and IK solutions to achieve the same action. Exact bone transforms should not be copied between rigs because their coordinate spaces, proportions and camera requirements differ.
5. **Explicit weapon landmarks.** Authored firing grip, support grip, sight and muzzle landmarks provide stable references for hand contact and weapon alignment. Contact is solved from the final weapon transform, not approximated by eyeballing wrist offsets.
6. **Presentation-layer visibility.** First-person-only geometry must not leak into the world view. The world character and world weapon must not appear in the first-person view except where deliberately intended.
7. **Transitions preserve state.** Switching views changes which presentation is visible. It must not restart a reload, reset recoil, change the selected weapon or produce a one-frame weapon disappearance.

The implementation should borrow these architectural principles from the comparative study while remaining native to AOB's Babylon.js runtime and existing assets. It must not port another game's renderer, weapon framework or unrelated combat simulation.

## 3. Verified AOB baseline

Inspected repository state: `main` at `5b8e141afd5c4f28f4ebfb1d69a66d185574f09f`.

### 3.1 Current first-person implementation

File: `src/game/character/reese-player-001.ts`

- `setFirstPersonPresentation(camera, enabled)` creates `reese001-first-person-viewmodel` and parents it to the active camera.
- The selected weapon root is reparented from the character's weapon mount to that camera-relative mount.
- The first-person weapon is positioned using `reeseFirstPersonWeaponPose001()`, with fixed per-weapon ready and ADS offsets.
- `advance(dt)` interpolates the camera-parented weapon toward its ready/ADS transform.
- The current implementation hides Reese's head/facial meshes locally to avoid camera clipping.
- The current implementation explicitly uses one weapon instance and reparents it between the camera mount and the character's right-hand mount.
- No dedicated first-person arms-and-hands rig is currently created.
- The existing first-person animation selection still plays animation groups on Reese's existing character skeleton.

The camera-relative weapon framing is the accepted architectural direction and must be retained. The limitation is that the first-person weapon and the world-character weapon are currently the same root moved between two parents. That prevents both presentations from existing independently and prevents a clean separation of first-person arms from the world character.

### 3.2 Current third-person implementation

Files: `src/game/character/reese-player-001.ts`, `src/game/weapons/gun-runtime-001.ts`

- `weaponMount.attachToBone(rightHand, referenceMesh)` creates the existing third-person firing-hand mount.
- M4A1, MPX-9 and P-19 roots are prebuilt and parented to that mount.
- Weapon metadata includes `gripR`, optional `gripL` and `muzzle` landmarks.
- The firing-grip landmark is aligned to the right-hand mount using the existing weapon rotation and grip-offset solver.
- The support-hand diagnostic measures the left wrist against the transformed `gripL` point. It does not correct the support arm.
- The support-grip diagnostic is explicitly disabled while first-person is active.

The third-person right-hand attachment is the current world-character implementation. This plan preserves it as a third-person-only presentation path; it is not a candidate parent for the first-person weapon.

### 3.3 Existing animation material

The Reese animation map includes first-person-labelled rifle clips such as `rifleFirstPersonReady` and `rifleFirstPersonWalkReady`, but the current `firstPersonReadyGroup()` selects groups that target the existing Reese animation skeleton.

The names alone do not prove that these clips can drive an isolated first-person arm rig. Before reuse, implementation must inspect the clips' targeted bones, whether tracks include pelvis/torso/legs, whether the source contains independently renderable arm geometry, and whether the arm pose is valid in camera space. A full-body clip must not be assumed to be an arm-only viewmodel clip.

### 3.4 Camera and aim integration

File: `src/game/experiments/north-heights-city-8.ts`

- First-person mode is gated by the saved `firstPersonShooting` setting, character availability, on-foot mode and existing vehicle/machine/pause restrictions.
- The runtime stores and restores the third-person orbit when switching perspective.
- First-person yaw/pitch is sent to the actor through `setAimDirection()`.
- The actor update uses camera yaw while first-person or aiming is active.
- The camera is positioned at the player eye line and aimed from the shared yaw/pitch.

This camera/input path is already established and must not be rewritten as part of the presentation separation unless the new presentation coordinator requires a narrowly scoped integration.

### 3.5 Current test coverage and known limits

File: `src/test/lms-fpv-001.test.ts`

The current tests cover settings defaults, camera toggle contracts, orbit restoration, the camera-relative weapon mount, the existing character weapon mount, aim-basis math and the current combat boundary.

They do not prove:
- simultaneous existence of first-person and third-person weapon render instances;
- first-person arm/hand contact with both weapon grips;
- visibility isolation between the first-person and world presentations;
- synchronized action phase across independent animation rigs;
- no state discontinuity during repeated perspective changes;
- correct third-person appearance while the local player is in first-person;
- visual correctness of ADS, recoil, reload or weapon switching on both rigs.

### 3.6 Existing boundaries to preserve

- Babylon.js remains the gameplay renderer.
- The Rapier player capsule and movement authority remain unchanged.
- The current combat contract is animation/audio presentation only. This task must not introduce damage, raycasts, projectile simulation, hit detection, ammo economy or multiplayer networking.
- Existing weapon models and authored landmarks are reused unless the rig/landmark audit proves a concrete asset defect.
- Existing third-person camera constraints, touch-look mapping, aim guide and settings persistence are not part of this redesign.

## 4. Target architecture

### 4.1 Three independent layers

The implementation must establish three separate layers with explicit ownership.

| Layer | Owns | Must not own |
|---|---|---|
| Weapon/action state | Selected weapon, action state, action phase/time, aim intent, locomotion context and presentation events | Camera-space offsets, mesh visibility, arm bone transforms |
| First-person presentation | Camera-relative viewmodel root, first-person weapon instance, first-person arm rig, FP grip IK, ADS alignment and view-specific motion | Weapon identity authority, world character pose, damage or projectile authority |
| Third-person presentation | Reese's world skeleton, world weapon instance, world-space hand contact/animation and observer-visible character pose | First-person camera offsets, FP-only arm meshes, FP camera recoil/framing |

A small presentation coordinator may connect these layers, but it must not become a second weapon gameplay system.

### 4.2 Single authoritative weapon-handling state

Create one typed state contract for the currently selected weapon and its handling action. Exact type and module names may be finalized during implementation, but the contract must represent at least:

- selected weapon ID: `m4a1`, `mpx9`, `p19` or unarmed;
- action: ready, aim/ADS, fire impulse, reload, equip/draw, holster, inspect if supported, or locomotion transition;
- action start time/normalized phase and stable action/event serial;
- aim yaw and pitch in world/gameplay space;
- locomotion context: idle, walk, run, crouch and airborne where supported;
- trigger/shot presentation event and recoil impulse where currently supported;
- a reset/generation token for weapon switches, respawn/reset and disposal.

Do not invent unsupported gameplay semantics. If reload or ammunition state does not exist in the current gameplay runtime, the state contract may reserve the presentation action but must not claim that a complete reload mechanic exists.

The state is updated once by the current actor/gameplay integration. Both presentation channels read the same snapshot/events. They must not maintain independent selected-weapon or firing truth.

### 4.3 Two independent weapon render instances

The first-person and third-person weapon roots must be separate render instances created from the same weapon definition and source geometry.

**First-person instance**
- Parent to a camera-relative first-person viewmodel mount.
- Owns first-person framing, ADS alignment, sway, bob, camera-turn lag and viewmodel recoil.
- Never attaches to Reese's world-space hand bone.
- Uses the same authored weapon landmarks as the world instance.

**Third-person instance**
- Remains in the world-character presentation path.
- Uses the existing right-hand `weaponMount` and `gripR` alignment.
- Is visible to third-person cameras/observers while the local player is in first-person.
- Does not inherit camera-relative transforms, ADS offsets or FP recoil offsets.

The two roots are visual replicas, not two weapons. They must share weapon definition and action events, but each owns its own transform hierarchy. Do not reparent one root between channels. Do not allow either visual instance to mutate the other's transform.

The first implementation should instantiate only the selected weapon in each channel, or retain the existing prebuild strategy with an explicit and measured memory budget. Do not multiply every weapon's geometry/material cost without checking the actual asset footprint.

### 4.4 Dedicated first-person arms and hands

The first-person viewmodel must include visible arms/hands that hold the camera-space weapon. They must be independent from Reese's world-space arm bones.

The rig audit must decide which of these asset strategies is actually viable:

1. Reuse an existing independently skinned arm/hand asset if one exists in the project.
2. Build a dedicated arm-only viewmodel instance from the Reese GLB if its mesh/skeleton structure permits reliable isolation and independent animation.
3. Extract or author arm/hand geometry and a minimal first-person skeleton if the GLB's single skinned mesh or bone structure prevents safe isolation.

Do not commit to strategy 2 merely because the source GLB contains first-person-labelled animation groups. Verify geometry partitions, bone hierarchy, animation target coverage and material/skin dependencies first. Do not render a second complete Reese body and rely on accidental clipping to hide it.

The first-person rig must support:
- right/firing hand contact with `gripR`;
- left/support hand contact with `gripL` for M4A1 and MPX-9;
- a valid pistol firing-hand pose for P-19 without inventing a two-handed long-gun support grip;
- arm/elbow articulation that remains plausible across ready, ADS, aim pitch and supported movement;
- blend-in/out and clean reset on weapon switch, disarm, POV transition and disposal.

### 4.5 First-person grip solving

The camera-space weapon is the stable presentation anchor. The first-person hands solve toward the weapon's transformed grip landmarks. Do not solve the weapon by moving it to the first-person character's hand.

The solver should:
- consume the final FP weapon world transform and weapon-local grip landmarks;
- transform `gripR` and `gripL` into the first-person rig's coordinate space;
- solve shoulder/elbow/wrist chains using measured segment lengths;
- orient the palm/fingers to the authored grip basis, not only the wrist centre;
- use a stable elbow pole/bend direction to prevent flipping;
- clamp unreachable targets and handle degenerate configurations without NaNs;
- blend from the appropriate authored base pose;
- calculate from the current animation base pose each frame, never from last frame's corrected output;
- run after the first-person base animation has been evaluated and before rendering.

The solver must not share or write into Reese's third-person bones.

### 4.6 Third-person world-character presentation

The third-person actor continues to use Reese's full-body skeleton and existing animation groups. The world weapon instance remains aligned to the existing right-hand mount.

The third-person support arm may continue to use authored animation until its own support-grip correction is separately implemented and approved. This plan's mandatory requirement is that the third-person representation remains visible and its current behaviour does not regress. If the support-grip correction is included in this implementation, it must be a distinct work package with its own rig audit and acceptance gate; it must not be conflated with first-person arm IK.

When the local player switches to first-person:
- the local FP camera renders the FP viewmodel;
- the local full-body character is hidden or selectively masked only as required to prevent self-occlusion;
- the world-character skeleton and world weapon presentation continue updating;
- other clients/observer cameras are not subject to the local camera's visibility changes and continue to render the full character and world weapon.

A local visibility change must never mutate shared actor state in a way that would hide Reese from remote observers.

### 4.7 Camera and render visibility

Use explicit presentation visibility channels. A suitable Babylon.js implementation may use camera/mesh `layerMask` values or an equivalent scoped visibility controller, but the exact mechanism must be verified against AOB's actual camera setup and any future observer/spectator cameras.

At minimum define:
- world-character/world-weapon visibility;
- first-person-only arms/weapon visibility;
- local self-body exclusion while the first-person camera is active.

The first-person camera must render the FP arms and FP weapon and must not render the world weapon duplicate. A third-person/observer camera must render Reese and the world weapon and must not render the FP viewmodel.

Do not globally disable the character meshes or shared weapon objects in a way that affects all cameras/clients. Avoid relying solely on mesh `isVisible` if it cannot express camera-specific visibility.

## 5. Synchronization contract

### 5.1 State synchronization, not bone-transform copying

The two rigs have different proportions and coordinate spaces. Synchronize semantic action state and timing, not raw bone transforms.

For example, when the player enters ADS:
- the authoritative state changes once to aim/ADS;
- the first-person adapter aligns its weapon sight landmark to the camera optical axis and blends its own arms to the FP ADS pose;
- the third-person adapter drives Reese's upper-body aim pose and world weapon direction from the same aim intent;
- both adapters record the same action generation/start time so they cannot drift into different action phases.

### 5.2 Aim direction

Maintain one world-space aim intent from the active camera/controller. The FP weapon bore and sight alignment consume this intent. The third-person character consumes the same yaw/pitch intent through its existing aim-direction path and animation constraints.

The third-person rig may express vertical aim through its available upper-body pose limits; it must not be forced to match FP arm transforms. If the world skeleton cannot reach an extreme camera pitch, preserve the correct gameplay aim intent and define a visually bounded third-person pose rather than corrupting the first-person weapon direction.

### 5.3 Action timing and events

Use deterministic action timestamps/phase values or equivalent event serials so both render paths can enter the same action on the same update. Do not restart an action simply because the camera changed.

- A shot event increments/dispatches once. Both views may display their own recoil and muzzle presentation from that event, but must not dispatch two shots.
- Recoil is split into a shared impulse/event and view-specific visual response. FP camera/viewmodel recoil and TP body/weapon recoil may have different amplitudes and curves.
- Reload/draw/holster/inspect actions, when supported, use one action start/phase and two presentation-specific animation mappings.
- Locomotion bob and camera sway are first-person-only presentation effects. Third-person locomotion remains owned by Reese's world animation.
- Camera transitions must not reset action phase, fire cadence, shot serial or selected weapon.

### 5.4 ADS and weapon landmarks

First-person ADS must align the weapon's authored sight landmark to the camera optical axis using measured weapon-local coordinates. It must not move the camera or reticle to compensate for a bad weapon offset.

The world weapon must orient from the shared aim direction through the existing third-person mount solver. The two roots may have different transforms but must express the same bore intent.

Audit the current weapon metadata before extending it. The current runtime stores `gripR`, `gripL` and `muzzle`; it does not currently expose a verified sight landmark in the shown metadata contract. Add a sight landmark only if the source weapon model actually defines one, or record a measured per-weapon calibration with its provenance. Do not fabricate a sight point.

## 6. Implementation work packages

### WP-00 — Active runtime and asset audit

Before coding:
1. Trace the actual production route and confirm whether `north-heights-city-8.ts` is the active runtime or an experiment/preview entry point.
2. Inspect all current first-person/third-person settings and camera lifecycle entry points.
3. Inspect Reese GLB mesh partitions, skeleton hierarchy, skin weights, materials and animation-group targets.
4. Inspect the exact `rifleFirstPersonReady` and `rifleFirstPersonWalkReady` target lists and determine whether any are reusable on an isolated arm rig.
5. Inspect M4A1, MPX-9 and P-19 source node metadata for grip, sight and muzzle landmarks.
6. Record current weapon instance counts, geometry/material memory cost and update/render lifecycle.
7. Verify the intended local/observer camera visibility model in the current Babylon scene.

**Exit gate:** select and document the viable FP arm asset strategy; identify all exact source files and runtime entry points. No guessed skeleton structure, landmark or production route.

### WP-01 — Shared weapon presentation state

Define a typed, minimal state/event contract for selected weapon, handling action, aim intent, locomotion context, action phase and shot/recoil events.

Requirements:
- one owner and one update point;
- immutable/read-only snapshots for presentation consumers where practical;
- stable event serials or timestamps;
- explicit reset on weapon switch, disarm, actor reset and disposal;
- no duplicated gameplay/combat authority;
- no presentation adapter may silently change selected weapon or action state.

**Exit gate:** tests prove one state transition is consumed consistently by both adapters and is not replayed as a second gameplay event.

### WP-02 — Independent weapon presentation instances

Refactor weapon creation/ownership so the selected weapon can have independent FP and TP roots created from the same source definition.

Requirements:
- no root reparenting between first-person and third-person parents;
- separate transform hierarchies and presentation ownership;
- shared immutable weapon metadata/definition;
- consistent geometry, moving parts and landmark values;
- lifecycle-safe creation, weapon switching and disposal;
- no duplicate firing, muzzle or combat event authority.

Preserve the current third-person right-hand mount and gripR solution. Keep the FP root camera-parented.

**Exit gate:** both roots exist simultaneously; moving either root does not alter the other; switching camera visibility does not reparent either root.

### WP-03 — First-person arms asset and rig

Implement the asset strategy selected in WP-00.

Requirements:
- separate arm/hand skeleton or isolated skinned rig;
- first-person geometry only, with no full-body duplicate visible;
- correct materials, skinning and animation lifecycle;
- a stable camera-relative root independent of Reese's world skeleton;
- right and left grip targets supported for long guns;
- P-19-specific one-hand handling;
- no changes to the third-person Reese skeleton.

If the existing GLB cannot provide a reliable isolated arm rig, stop and document the precise missing asset/rig requirement before inventing a substitute or changing the asset pipeline.

**Exit gate:** FP arms can be independently transformed and animated while the Reese world skeleton remains unchanged.

### WP-04 — First-person weapon/arm pose and IK

Implement the FP viewmodel pose stack:
1. base ready pose;
2. weapon-specific hip/ready framing;
3. ADS sight alignment;
4. arm base pose;
5. gripR/gripL hand IK;
6. locomotion bob/sway where supported;
7. camera-turn lag;
8. recoil impulse and recovery;
9. action animation overlays where verified clips exist.

Keep these layers separately tunable. Do not collapse them into one untraceable transform offset.

**Exit gate:** visible firing/support hand contact, stable elbow bend, measured sight alignment and no pose discontinuity across supported states.

### WP-05 — Third-person continuity and observer visibility

Keep the world character and TP weapon presentation alive while FP is active. Introduce scoped visibility so the local FP camera sees only the intended FP arms/weapon and an observer/TP camera sees only the full-body world representation.

Requirements:
- local self-body exclusion is camera-scoped;
- world actor animation continues while local FP is active;
- TP weapon remains aligned to the right-hand mount;
- no FP transforms leak into world transforms;
- no world weapon duplicate appears in the FP view;
- no FP arms or FP weapon appear in observer/TP views.

If the current runtime has no second camera/observer path, implement and test the visibility contract at the mesh/camera layer and add a deterministic test harness that renders the two presentation channels independently. Do not claim a multiplayer system exists or add networking in this task.

**Exit gate:** a third-person observer render of the local actor in FP mode shows a complete Reese character with the world weapon; the FP render shows the isolated FP viewmodel only.

### WP-06 — Shared action and aim synchronization

Connect both presentation adapters to the shared state from WP-01.

Requirements:
- same selected weapon and action state;
- same aim intent and action start/phase;
- one shot event produces one shared event serial;
- independent FP/TP recoil response curves;
- ADS and weapon-switch transitions do not reset the other presentation;
- camera switching never restarts reload/fire/draw or changes action phase;
- third-person pose limits do not alter FP aim geometry.

**Exit gate:** automated tests prove state/phase agreement and visual tests show both representations expressing the same action at the same time.

### WP-07 — Lifecycle, failure and performance handling

Cover:
- entering/exiting FP repeatedly;
- weapon switch while FP is active;
- disarm/unarmed;
- aim press/release;
- fire press/release and automatic-fire cadence where currently supported;
- pause/resume;
- entering/exiting vehicles;
- machine camera and other existing camera modes;
- character disabled/unavailable;
- actor reset/respawn if supported;
- asynchronous asset load completion after actor disposal;
- renderer/scene disposal.

No stale viewmodel, stale arm rig, duplicate event listener, invisible weapon, or orphaned animation group may remain.

Measure the incremental memory and frame cost of the second weapon representation and FP arm rig. Reuse geometry/materials where Babylon permits safe sharing; do not share mutable transform nodes or skeleton pose state.

**Exit gate:** no leaks, duplicate event dispatch, transform accumulation or material/geometry explosion under repeated transitions.

### WP-08 — Automated tests and visual QA

Add focused tests for:
- one authoritative weapon state feeding both presentation adapters;
- independent FP and TP weapon roots;
- no reparenting between FP and TP mounts;
- independent root transforms;
- correct camera/mesh visibility masks;
- first-person arm rig independence from Reese's skeleton;
- grip target transforms and IK reach/degenerate cases;
- stable elbow pole and palm orientation;
- sight landmark alignment for every weapon with verified sight metadata;
- one shot event and one shared event serial;
- shared action phase across both adapters;
- camera transition preserving weapon/action state;
- P-19 not receiving long-gun support-hand IK;
- cleanup on weapon switch, disarm, reset and disposal;
- preservation of the current touch-look, orbit restoration, aim and combat boundaries.

Visual test matrix:

| Weapon | FP ready | FP ADS | FP fire/recoil | TP ready/aim | TP fire/recoil |
|---|---:|---:|---:|---:|---:|
| M4A1 | Required | Required | Required | Required | Required |
| MPX-9 | Required | Required | Required | Required | Required |
| P-19 | Required | Required | Required | Required | Required |

For long guns, inspect both firing and support-hand contact. For P-19, inspect the one-handed firing grip.

Camera/view matrix:
- first-person local camera;
- third-person local camera;
- third-person observer view while local player is in first-person;
- front, rear, left, right and oblique observer angles;
- repeated FP/TP transitions;
- idle, walk, aim, fire and all supported weapon actions.

Acceptance requires:
- no floating weapon;
- both FP hands visibly contact their intended weapon grips;
- no elbow inversion, snapping, severe arm/weapon penetration or camera clipping;
- weapon remains correctly framed and bore intent follows aim;
- ADS sight alignment is measured, not eyeballed;
- third-person observer sees a coherent full-body Reese holding the weapon while local FP is active;
- first-person-only arms/weapon never leak into the third-person observer view;
- no change to the current combat authority boundary;
- no regression in camera input, aim guide, settings or third-person controls.

Source-string assertions alone are not sufficient. Use mathematical tests for solvers/state and actual visual confirmation for presentation acceptance.

## 7. Candidate file inventory

Exact additions and edits must be confirmed during WP-00. Expected candidates:

| File | Planned responsibility |
|---|---|
| `src/game/character/reese-player-001.ts` | Retain world-character lifecycle and TP weapon mount; integrate shared state and presentation coordinator without making the world skeleton own the FP weapon |
| `src/game/weapons/gun-runtime-001.ts` | Support independent render-root creation from shared weapon definitions; expose validated landmarks and immutable metadata |
| New `src/game/weapons/weapon-presentation-state-001.ts` | Typed weapon action/aim/event state contract |
| New `src/game/character/reese-first-person-viewmodel-001.ts` | Camera-space FP root, arm rig lifecycle, weapon instance, pose layers and FP IK |
| New focused FP arm IK module under `src/game/character/` | Pure two-bone solver, pole stability, palm orientation and coordinate conversion |
| New presentation coordinator module, only if required by the audit | Route one shared state snapshot/events to FP and TP presentation adapters |
| `src/game/experiments/north-heights-city-8.ts` | Preserve camera/input lifecycle and pass perspective/aim state into the presentation layer at the verified active runtime boundary |
| `src/test/lms-fpv-001.test.ts` or new `src/test/lms-fpv-003.test.ts` | State, visibility, dual-instance and lifecycle regressions |
| New FP IK solver test file | Pure mathematical and edge-case coverage |
| New visual/integration test harness if needed | Independent FP and TP camera presentation validation |

Do not create all candidate modules automatically. WP-00 determines whether the current actor API can host the coordinator cleanly and whether the production runtime is the North Heights file.

## 8. Explicit non-goals and prohibited regressions

- **Prohibited:** moving the first-person weapon back onto Reese's world-space hand/bone mount.
- **Prohibited:** using one weapon root and reparenting it between first-person and third-person.
- **Prohibited:** making the first-person arms a second gameplay actor or giving them independent weapon/ammo/fire authority.
- **Prohibited:** hiding/disabling the world character globally when the local player enters FP.
- **Prohibited:** allowing FP camera offsets, recoil or IK to modify the third-person weapon or Reese skeleton.
- **Prohibited:** copying FP bone transforms into the third-person rig or vice versa.
- No new weapon assets or full character replacement unless WP-00 demonstrates that no existing asset can satisfy the arm-rig requirement and the owner separately approves the asset work.
- No damage, hit detection, raycast, projectile, ammunition or multiplayer implementation.
- No camera-control rewrite or unrelated locomotion/vehicle/world changes.
- No preview, merge or deployment without separate explicit authorization.

## 9. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Reese GLB is a monolithic skinned mesh and cannot isolate arms cleanly | Resolve in WP-00; stop and document the exact asset limitation rather than faking a rig |
| Existing FP-labelled clips animate the full skeleton | Inspect target tracks; retarget only if technically valid; otherwise author a minimal FP pose layer |
| Two weapon roots drift visually | Generate both from one immutable weapon definition and test landmark equivalence |
| FP and TP action phases diverge | One state owner, stable action serial/start time and deterministic adapter updates |
| Duplicate shot/muzzle events | Dispatch gameplay event once; adapters subscribe to the same serial without invoking combat authority |
| Visibility flags affect all views | Use camera-scoped visibility/layer masks and test separate camera channels |
| Support-hand IK flips at high pitch | Stable pole basis, reach clamping, degeneracy handling and tests over the full supported aim range |
| Added meshes/materials raise frame cost | Share immutable geometry/material resources safely; profile both representations and dispose deterministically |
| Current runtime is only an experiment | Trace the production route before selecting integration files |

## 10. Delivery sequence and authorization gates

1. **Plan review:** owner reviews and approves or amends this document.
2. **Implementation authorization:** only after approval, create a dedicated feature branch from the then-current `main` and perform WP-00 first.
3. **Rig decision gate:** present the verified arm asset strategy and exact integration inventory before implementing the viewmodel rig if WP-00 reveals an asset or skeleton limitation.
4. **Implementation:** complete WP-01 through WP-07 in bounded commits with tests.
5. **Preview authorization:** implementation approval does not authorize a Vercel preview. Request preview approval separately after the implementation is complete and ready for visual confirmation.
6. **Visual acceptance:** owner verifies the first-person view and the third-person observer view against the acceptance matrix.
7. **Merge/deploy:** require separate explicit owner authorization. No automatic merge or production promotion.

## 11. Definition of done

The feature is complete only when all of the following are true:

- First-person gun presentation is independent of Reese's world-space skeleton and hand mount.
- Dedicated FP arms/hands visibly hold the camera-relative weapon at the correct grip landmarks.
- A separate world weapon instance remains correctly held by Reese in third-person.
- Both representations consume one weapon/action/aim state and remain temporally synchronized.
- Local FP visibility does not hide or corrupt the world-character representation seen by third-person observers.
- Camera changes switch presentation visibility without changing weapon/action state or restarting animations.
- ADS, fire/recoil, locomotion and supported weapon transitions work in both presentation channels.
- Automated state, IK, transform, visibility and lifecycle tests pass.
- Visual QA passes for M4A1, MPX-9 and P-19 in the required camera/action matrix.
- Existing camera controls, settings, third-person handling and combat boundaries remain intact.

**Current decision requested:** approve or amend this plan. No implementation has been started by this document.
