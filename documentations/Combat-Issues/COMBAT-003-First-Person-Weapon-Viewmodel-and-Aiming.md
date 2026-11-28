# COMBAT-003 — First-Person Weapon Viewmodel and Aiming Presentation

**Status:** Documented; implementation not yet assessed  
**Area:** Player combat presentation — first person  
**Target release:** 1 December 2026  
**Related direction:** [AOB Combat-First Direction Addendum (26 November 2026)](../AOB-Combat-First-Direction-Addendum-2026-11-26.md)

## Problem statement

The current first-person presentation requires the player to look downward to see the weapon. This compromises target visibility and makes weapon aiming feel disconnected from the camera's view direction.

The required solution is a camera-relative weapon/viewmodel presentation. The camera should remain oriented toward the play space and target; the weapon should be positioned relative to the camera.

## Required behaviour

1. **Idle/normal view:** the weapon rests naturally within the first-person frame without requiring the camera to tilt down to inspect it.
2. **Aiming:** the weapon raises into a visible, side-offset aiming position while the camera remains oriented toward the target.
3. **Aim indicator:** the reticle/aim guide remains at the centre of the screen.
4. **Firing:** weapon animation and recoil remain visible in the first-person frame while the player continues looking toward the target.
5. **Camera independence:** do not tilt the camera downward merely to expose the weapon. Change weapon/viewmodel presentation relative to the camera instead.
6. **Transitions:** idle, aiming, firing and release transitions should be stable and should not introduce unintended camera movement.

## Acceptance criteria

- [ ] In normal first-person view, the weapon is visible in a natural resting position while the camera looks level into the play space.
- [ ] Entering aim raises/repositions the weapon into a clear, side-offset aiming presentation.
- [ ] The reticle/aim indicator remains centred on screen.
- [ ] Camera target-facing orientation is not forced downward to expose the weapon.
- [ ] Firing animation and recoil are visible without requiring the player to look away from the target.
- [ ] Idle, aim, fire and release transitions avoid abrupt viewmodel pops and unintended camera movement.
- [ ] Weapon framing preserves central target visibility and does not unnecessarily obscure the reticle/target area.
- [ ] Weapon aim/muzzle alignment remains consistent with the authoritative aim direction and hit-resolution path.

## Scope

**Included:** first-person camera-relative weapon/viewmodel placement, aiming presentation, and visibility of first-person firing/recoil animation.

**Excluded:** third-person shooting posture and locomotion (COMBAT-001); underlying automatic-fire cadence and per-shot effect synchronisation (COMBAT-002); unrelated HUD or camera redesign.

## Visual reference

Use the COD-style reference screenshots supplied/discussed for this task as visual direction. Translate the reference into in-game framing and transition checks. Do not expand scope to unrelated HUD, weapon, or gameplay features from the reference title.

## Dependencies and sequencing

- Coordinate firing/recoil visibility with COMBAT-002, but keep viewmodel framing independently testable.
- Preserve the shared combat architecture and runtime authority described in the Combat-First Direction Addendum.
- Do not solve weapon visibility by changing the camera's aim direction or by shifting the centre reticle off-centre.

## Verification required

Validate idle, aim enter/hold/release, firing, recoil, target tracking and weapon alignment in the actual first-person runtime. Confirm that the camera remains target-facing and the reticle remains centred. Record build/runtime and observed results; manual visual evaluation is required. Mark unrun tests as not run.

## Release constraint

The 1 December 2026 release deadline is fixed. Prioritise correct framing, target visibility and stable transitions over additional first-person features. This document records requirements; it does not claim implementation or test completion.

---

## Addendum — COD-style first-person ready pose and aim-guide transition (28 November 2026)

**Source of change:** Project-owner clarification and the two supplied gameplay screenshots. This addendum sharpens the required first-person interaction; it does not authorize runtime implementation.

### Required distinction: camera direction versus weapon presentation

The first-person camera remains the player's view and look-direction authority. The weapon is a camera-relative presentation object that must follow that direction; it must not force the camera to look down merely so the player can see the weapon.

When armed and not actively aiming, the weapon must already be held naturally in the first-person frame, in a forward-facing ready/hip-fire pose. Its bore/forward axis must agree with the character's facing and first-person camera look direction. It must not hang vertically, point away from the play direction, or sit outside the visible frame such that the player has to drag the camera downward to inspect it. This is the normal armed first-person baseline, not the ADS pose.

### Aim-guide interaction contract

The existing on-screen aim guide/control is the entry point for the aiming presentation in first-person mode:

1. **Aim inactive:** keep the weapon in its natural forward-facing ready/hip-fire pose. Keep the camera looking into the play space and the reticle at screen centre.
2. **Aim guide activated:** transition the viewmodel from ready/hip-fire into the weapon's ADS/aiming pose. Raise and reposition/rotate the weapon relative to the camera so the sight picture aligns with the centre reticle and camera optical axis. Do not move the camera downward or offset the reticle to make the weapon appear aligned.
3. **Aim held/active:** keep the weapon and sights aligned with the current camera look direction as the player tracks targets. Camera look continues to control where the player looks; the weapon pose follows that direction without independent drift.
4. **Aim guide released/deactivated:** smoothly return the weapon to its ready/hip-fire pose without a camera snap, reticle displacement or unintended player rotation.
5. **Firing while ready or aiming:** preserve the selected pose/state and layer the firing animation/recoil onto the viewmodel. Firing must not cause the camera to look down or detach the weapon from the camera-relative aim basis.

The aim guide's exact tap/hold/toggle semantics must be audited in the active gameplay runtime and preserved. Do not invent a second aim button or change the existing control contract. If the current control is hold-to-aim, release returns to ready; if it is a toggle, the next activation/deactivation changes the state accordingly. The first-person mode must respond to the same control that the player already uses to aim.

### Technical and visual constraints

- Maintain distinct, explicit **ready/hip-fire** and **ADS** viewmodel poses for each supported weapon; do not treat the resting pose as an incorrectly lowered ADS pose.
- Keep the camera's yaw/pitch and centre reticle authoritative. Weapon animation changes the viewmodel transform only.
- Align the weapon's sight axis to camera forward in ADS and verify the bore/muzzle forward axis remains consistent with the authoritative aim direction. Use the weapon's authored sight/muzzle landmarks; do not eyeball alignment from the screenshot alone.
- The weapon must remain visible in the lower/side portion of the frame in ready mode while preserving a clear central target area. ADS may bring the sights toward the centre, but must not obscure the target/reticle with the receiver.
- Use smooth, bounded interpolation for ready-to-ADS and ADS-to-ready transitions. Repeated rapid activation, deactivation, camera movement and firing must not cause pose snapping, oscillation or state races.
- This is first-person-only presentation. Do not change third-person weapon resting/aiming poses or third-person camera behaviour.

### Additional acceptance checks

- [ ] With first-person enabled and a weapon equipped, a level forward camera view shows the weapon naturally held forward without looking down.
- [ ] The weapon's ready/hip-fire forward axis follows the character/camera facing direction during yaw and pitch changes.
- [ ] Activating the existing aim guide raises/transitions the weapon into ADS while the camera orientation and centre reticle remain stable.
- [ ] During ADS, the sight picture aligns with the centre reticle/camera optical axis and target tracking remains camera-driven.
- [ ] Releasing/deactivating the aim guide returns smoothly to ready/hip-fire without changing camera direction.
- [ ] Firing in ready and ADS states preserves weapon visibility, aim alignment and coherent viewmodel recoil.
- [ ] Rapid aim activation/deactivation and aim-plus-fire input do not produce pose pops or conflicting states.
- [ ] The existing third-person aiming and weapon presentation remain unchanged.

### Sequencing note

During implementation, verify the active runtime's aim-guide event and its actual input semantics in the same audit that identifies the production camera/runtime entry point. Wire that existing event into the first-person viewmodel state machine. This addendum supersedes any ambiguity in the earlier wording that suggested ADS could be deferred solely because an aim input had not yet been identified; the supplied gameplay reference establishes that the intended player interaction is the existing aim-guide control, while code-level wiring still requires runtime verification.
