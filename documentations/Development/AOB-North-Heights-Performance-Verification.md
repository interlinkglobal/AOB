# North Heights performance verification

## Candidate 1: Local camera blockers

The third-person camera now looks up nearby static building blockers in a 24 m grid built at district startup. Large buildings can appear in more than one bucket so they still block the camera across bucket boundaries. The camera still uses the existing intersection, terrain clearance and distance rules, including the Finch HQ exception. This grid serves only the camera. It does not change movement, Rapier collision registration, rendering detail, or ambient traffic and pedestrian settings.

| Build | Revision | Diagnostics |
| --- | --- | --- |
| Production baseline | `b89326c71f0c27a11c6de4bc044b58f815462359` | [Open North Heights](https://aob-blush.vercel.app/north-heights-preview?worldPerf=1) |
| Vercel preview | `6fe71cc3803a61a1360f1d3aff6352b4089480ce` | [Open North Heights preview](https://aob-fryqq08mu-interlinkglobaltech.vercel.app/north-heights-preview?worldPerf=1) (Vercel team sign-in may be required) |

## Automated checks

Vercel ran the camera revision through TypeScript and the full suite: **844 tests passed across 201 files**, including both camera-index tests.

From the repository root, run:

```sh
npx vitest run src/game/camera/third-person-camera-blocker-index.test.ts
npx tsc --noEmit
npm test
```

The focused tests compare indexed and full-scan camera positions and targets around grid seams, including negative coordinates, and check that a wide blocker at the edge of camera reach is retained. In a separate deterministic synthetic run, 20,000 queries produced identical outputs. The average candidate set was 2.189 boxes out of 169 synthetic blockers. This is a count of camera candidates, not an in-game FPS or startup measurement.

Cloud browser smoke check: the production route and diagnostics panel opened, but North Heights reported `WebGL not supported` and did not become playable in that environment. Do not use the frame samples visible on that failure screen as gameplay measurements. Live desktop/Android timing is still pending.

## Play the same route on both builds

1. Use the same device, browser, viewport, refresh rate, quality and FPS cap. Record those settings. Use the same spawn/save and camera distance. Keep the game in the foreground. Run the two builds separately, not at the same time.
2. For cold startup, use a fresh browser profile with no cached AOB assets or service worker state for each run. On builds with **Export startup JSON** in the performance panel, export once controls respond. Read the `nh:bootstrap` row’s `durationMs` in `gtd-north-heights-loading.json`, only when its state is `loaded`. It measures game bootstrap to the first playable render, not navigation-to-play. The production and original camera preview only expose the startup export on the loading overlay, so use a matched diagnostic-only baseline build for that internal measurement. Keep warm-load runs separate.
3. For frame pacing, start from a fresh page load per scenario. Capture up to 3,600 intervals per run (about 30 seconds at 120 Hz or 60 seconds at 60 Hz) of standing at spawn, walking and sprinting on a repeatable route across multiple blocks, and a detached-camera sweep with the player stationary. Use the same landmarks, duration and camera movements. Repeat each comparison at least three times. Note any first-load stalls rather than silently dropping them.
4. In the diagnostics panel, choose **Export JSON** after each run. Rename each file with the build, device, scenario, cache state and run number. Compare p50, p95, p99 and the fraction of samples above 50 ms. The panel reports browser frame intervals from a rolling sample, not Babylon GPU time or Rapier body counts. It excludes individual intervals over 1 second; document those separately from a browser trace. Its `loading.elapsedMs` is the live age of the startup ledger, and `game.ready` indicates controller presence. Neither is a measure of time to the first playable frame.
5. Check camera clearance against walls, on slopes and near Finch HQ with short and long camera distances. Check that the camera returns to the player and that cars and pedestrians remain at zero. Repeat on an Android target device before making a mobile-performance claim.

## Release gate and next change

Build and test success is not evidence of faster gameplay. Keep the candidate off production until the gameplay comparisons and camera checks are recorded. Do not report FPS or loading gains from the synthetic candidate count.

For player-centric world streaming, first separate deterministic building and road data from mesh creation. Existing roads and pavement are district-wide render batches used as sources for Rapier triangle meshes; do not remove them during the first building-cell experiment. Establish cell ownership and verify that every original world coordinate is preserved before placing any detailed meshes or colliders under cell control. Revisit road collision paging only after local replacements are verified at seams. Detached camera movement must never activate gameplay cells.

## Candidate 2: Building spatial groundwork

The existing seeded lot planner and terrain-height function now live in a module that can run without creating a Babylon scene. Existing geometry, map, and physics builders still receive the same ordered inputs. A direct comparison against the previous planner matched all 142 lot records and their building specifications.

The building index uses the existing 64 m block grid as its default. It assigns each lot to exactly one owner by center and stores references from neighboring cells that touch its nominal footprint. TypeScript and **45 focused North Heights tests across 16 files** passed on the building-cell revision. It does not yet drive the renderer, Rapier residency, or proxy rendering. Before activating cells, account for facade projections, lift structures, and other geometry that extends beyond the authored lot footprint.

```sh
npx vitest run src/game/experiments/north-heights-building-plan.test.ts
```


## Candidate 3: Overlap visual tree setup with Rapier startup

Tree loading does not supply collision geometry. The independent loads now start together, but the game still waits for both before continuing with gameplay setup. A missing tree GLB remains nonfatal. Failure to start physics or leaving the district during startup discards both completed and late-arriving handles.

For the startup comparison, use the [diagnostics-only baseline](https://vercel.com/interlinkglobaltech/aob/BNssJexZs3eCr3UEDEh7Jzyt9T4x) at `99429f9` and the [parallel-startup preview](https://vercel.com/interlinkglobaltech/aob/82EJP37UAWq1NfH9thNRPryJ5DrR) at `7bc98a2`. Both have the post-ready export. Wait until both builds show Ready, then open `/north-heights-preview?worldPerf=1` on each build. Use these two builds to isolate the startup scheduling change, not the grouped-body candidate below.

The performance panel can now export the finalized startup ledger on the playable screen. The tests verify startup ordering and cleanup. This is not a measured improvement until paired WebGL runs show faster first-playable times.

## Headless resource inventory

Run `npx vitest run --disableConsoleIntercept src/test/north-heights-resource-census.test.ts` and look for `NH-RESOURCE-CENSUS`. The fixture runs district reconstruction with Babylon's NullEngine and instantiates the existing Rapier walking world. It stubs the 2D canvas used for the glass reflection texture. It does not render frames or load asynchronous actors, lights, or tree meshes. The counts are a starting point for bounding streamed resources, not a speed benchmark.

Production `b89326c` and corrected startup candidate `7bc98a2` produced identical counts when run with the same fixture:

| Settings preset | Building lots | Scene meshes | Static thin instances | Planned tree locations | Rapier bodies | Rapier colliders | Walkable surface layers |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Desktop | 142 | 30 | 20,001 | 725 | 6,049 | 6,049 | 5 |
| Mobile | 142 | 30 | 19,109 | 466 | 6,049 | 6,049 | 5 |

The 30 mesh objects do not reflect the number of submitted instances. Track both figures separately when splitting local detail and distant proxies. The startup candidate changes scheduling, not which scene or physics resources are created.

## Candidate 4: One static collision body per building

Building walls, floors, roofs, and lift surrounds keep their existing individual collider shapes, world positions, rotations, and filters. Rapier now owns a building's colliders through one fixed body per lot. The vehicle-only footprint, walkable triangle meshes, and player movement settings are unchanged. The per-building owner can later be disposed of with its cell; this commit does not activate or evict cells.

In the same headless fixture, fixed-body grouping reduced the total from **6,049 to 148 bodies** in both graphics presets, with **6,049 colliders** and all **5 walkable layers** retained. The regression test compares collider records from both paths and matches position, grounding, and speed at each of 480 walking and jumping steps across four sample routes. The existing single-building wall-blocking test also passes. This is a measured resource reduction, not a measured FPS or first-playable improvement.

## Candidate 5: Dry-run building residency

The residency planner separates *desired* active, preload, and retained building owners using horizontal distance from the authoritative player to known cells. It uses neighboring references for lots crossing a seam and returns each owner once, nearest first. The optional-cell limit never removes active coverage. Previously desired owners can stay in the retention buffer when budget permits; the buffer does not admit new owners. This count limit is not a byte budget.

Run `npx vitest run src/game/streaming/north-heights-residency.test.ts src/game/experiments/north-heights-building-plan.test.ts`. Checks cover negative coordinates, non-default grid sizing, boundary jitter, deterministic priority, optional limits, and a cross-district player jump. The planner has no camera or engine input and is not wired into runtime. Before switching on residency, verify rendered and collision bounds beyond authored lots (including lifts), budget actual prepared resources, and ensure new collision is ready before retiring old coverage. Keep roads, pavement, and ground resident for the first experiment.

## Fixed building collision coverage at cell seams

Run `npx vitest run --disableConsoleIntercept src/test/north-heights-collision-cell-coverage.test.ts` and look for `NH-COLLISION-CELL-COVERAGE`. The headless desktop fixture reads world poses and half-extents from all **6,043 fixed building colliders** across **142 lots**. On a 64 m or 32 m grid, authored footprints already referenced every touched cell for those shapes. On a finer 16 m grid, authored footprints missed four building-to-cell references. Unioning the measured bounds with nominal footprints covered all cells at all three scales with unchanged building owners. The test distinguishes building colliders from the five ground layers and player capsule in the 6,049-collider total.

This covers fixed building collision only, including the shaft walls created with those bodies. It is not a check of visible facade projections, separately constructed Finch interiors, moving lift cars, vehicle-only barriers, or the player crossing an active streaming seam. Those resources must be audited separately or kept resident. The bounds input is optional; no live runtime loads or evicts cells on this branch.
