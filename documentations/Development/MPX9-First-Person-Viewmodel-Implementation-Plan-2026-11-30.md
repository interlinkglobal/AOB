# Reese MPX-9 first-person viewmodel

**Status:** Isolated pose accepted. North Heights integration ready for visual review.  
**Baseline:** `main` at `e9a35be`, the accepted North Heights M4A1 release.

Reuse the released M4A1 hands, sleeves, cuff shape, materials and finger detail. Author an MPX-9 pose variant against the actual in-game model. The positions will differ because the MPX-9 has a shorter front assembly and its own grip geometry. Preserve the accepted M4A1 asset and use its local first-person body-visibility handling.

## Files

| File | Change |
| --- | --- |
| `scripts/author_reese_m4a1.py` | Reuse the shared mesh and rig authoring for an MPX-9 export while retaining the existing M4A1 export. Author MPX-9 wrist and finger placement against the game model. |
| `public/GLBs/Characters/ReeseFirstPersonMpx9.glb` | Export the posed Reese variant with `WeaponSocket` and `MPX9_Ready`. |
| `src/game/character/reese-first-person-viewmodel.ts` | Select asset and clip by weapon ID and consume the corresponding ready and ADS placement. Support direct isolated MPX-9 review through the existing review scene. |
| `src/game/character/reese-player-001.ts` | Select the appropriate authored viewmodel, track loading per weapon and handle reparenting, mode exit and actor disposal. |
| `src/routes/guns.tsx`, `src/ui/menus/reese-ready-review.tsx` | Add a direct MPX-9 review entry alongside the existing M4A1 review. |
| `src/test/lms-fpv-001.test.ts` | Update weapon-switch and presentation coverage where affected. |

## Implementation and review

1. Load the existing MPX-9 geometry from `src/game/weapons/source/models/smg.js` in the authoring reference scene. Use its existing grip landmarks as starting points and judge actual surface contact in the rendered mesh. Adapt only the pose and local contours needed to fit the MPX-9.
2. Render the isolated ready pose from first person and the side at desktop and mobile landscape sizes. Check that the support palm and digits read around the front grip area, the rear hand wraps the handle behind the magazine, and both cuffs lead cleanly into the hands. The same Reese hand proportions and materials should read across both weapons.
3. Integrate the accepted pose in North Heights. Move the existing MPX-9 instance to the authored socket, move the arms and weapon together during ready/ADS, and restore the world mount on exit. Guard asynchronous completion across rapid M4A1/MPX-9/P-19 switching, camera changes, unequip, driving and disposal. Use the existing presentation until the corresponding asset is ready.
4. Verify local body clipping stays absent, all camera and equipment transitions retain a single visible weapon, and third-person appearance and the released M4A1 pose are preserved. Run focused checks, TypeScript, the full suite and build. Request Vercel preview authorization separately before a hosted visual review.

## Acceptance checkpoint

The owner approved the revised isolated support-hand placement in `f9bcdc6` and authorized North Heights integration. M4A1 and MPX-9 now load separate authored assets through the shared first-person presentation. The gameplay actor reuses one weapon instance per weapon and restores the previous viewmodel before attaching the next one. P-19 retains its existing presentation. Hosted North Heights review is pending preview authorization.
