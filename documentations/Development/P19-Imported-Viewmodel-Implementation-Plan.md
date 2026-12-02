# P-19 imported viewmodel implementation plan

Status — Isolated skin-tone implementation approved. Gameplay integration approved for separate-branch preview.

## Scope and baseline

The isolated P-19 review loads `public/GLBs/Characters/beretta_pistol_fps_animation.glb` through `src/game/character/raw-pistol-review.ts`. It plays the imported 16.8-second `Scene` animation on a review camera. Use that build as the comparison baseline. Keep the source GLB, geometry, pose, animation curves, and review framing intact for this pass. The only visual adjustment is Reese's skin tone.

## Files and implementation sequence

1. Update `src/game/character/raw-pistol-review.ts` to accept the active character's hand appearance. Find the imported skin material by mesh and material binding. Apply a scene-local material instance that matches Reese's complexion and preserves the source texture detail and shading. Leave the pistol material untouched.
2. Update `src/ui/menus/reese-ready-review.tsx` to pass Reese's appearance to the P-19 loader. Reuse the character appearance definition where available. If it lacks a first-person skin binding, add that binding to the character asset definition and document its location and how to add another skin in this file. Apply the same binding when a different supported character skin is loaded. Keep appearance selection out of player settings.
3. Inspect the authored clip and record the frame ranges for idle, fire, reload, and return to idle. Count the visible shot cycles before each authored reload and record the timestamps. The source clip's shot count describes the asset and may differ from the game's magazine capacity.
4. For gameplay integration, trace the P-19's ammo and reload ownership from `src/game/weapons/gun-runtime-001.ts` through the caller before selecting the integration file. The current raw review loops one clip and has no ammo state. Record any existing P-19 magazine capacity and reload rules. If the P-19 has no approved shot count, leave it open for review. Once agreed, drive each fire segment from one accepted in-game shot and start the reload segment from the game's reload transition. Keep ammo changes in the gameplay state. Define when ammo is credited, how fire is gated during reload, and what happens if the player switches weapons or interrupts a reload. Keep this gameplay work separate from the isolated color review.

## Acceptance

- Compare Reese against the raw baseline under the same lighting and camera. Verify that only the hands' appearance changes and that both hands match Reese.
- Exercise a second appearance in development. Confirm the same asset and animation load with the alternate tone and that switching back restores Reese's appearance.
- Record the authored shot count, frame ranges, and the approved in-game magazine count when available. For the gameplay pass, verify one fire animation per accepted shot, the final shot, the empty state, one reload animation per accepted reload, ammo credit once, and interruption recovery.
- Request preview authorization after implementation. Review the isolated P-19 pass before North Heights integration.

## Review selector and appearance binding

Open `/guns?review=reese-p19` on the review deployment. Use **Hand skin tone** to switch among Reese · Fair (default), Reese · Light, Light medium, Medium, Source, and Deep while the animation runs. Source uses the original base-color factor for comparison. The selection is scoped to the review and is reset on page reload.

The current presets live in `src/game/character/p19-skin-tones.ts`. The loader accepts a tone and applies its linear RGB multiplier to a scene-local copy of the `Object_51` mesh's `TEXTURA` material. To add an appearance, provide its ID, display label, and RGB multiplier. When integrating playable character skins, pass the active appearance through that same binding. The review presets are visual samples and do not define playable skins or magazine behavior.

## North Heights preview

Equip the P-19 using the weapon cycle and enter first person. The viewmodel uses Reese · Fair. An accepted P-19 shot consumes one round. The 31st shot finishes its fire segment, then the reload segment starts automatically. Firing is blocked during both segments. A completed reload restores all 31 rounds in the North Heights trial, which has no reserve-ammo model. The magazine lives on the player actor, so changing camera or switching weapons does not create a new magazine.

The source `Scene` animation has no named subclips. The gameplay viewmodel holds the ready sample at 7.50 s, plays the 7.50–7.80 s fire cycle per accepted shot, and plays the 8.40–10.20 s reload range once per empty magazine. These ranges come from the authored slide and magazine motion and are independent of the gameplay shot count. The isolated source review remains available for the full animation.
