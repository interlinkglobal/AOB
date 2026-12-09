# North Heights player streaming verification

## Implementation
- Canonical seed 503021 and all 142 lot specifications preserved. 64m ownership cells; precise runtime envelopes include actual visible boxes and fixed colliders. Active/preload/retention radii 64/96/128m; up to four optional owner cells; at most one newly optional cell per update. Required cells are never capped. Replan after 2m movement or explicit reset.
- Runtime anchor is Reese's Rapier capsule or the occupied Sedan, never the detached Machine camera. The same desired lots feed building visuals and static collision before movement. Current detailed matrices are cached only while resident, batched globally by material to keep draw calls low, and removed on eviction. Distant lots have one opaque mass and roof silhouette plus limited rooftop elements; proxies carry no physics.
- Five district-wide surface bodies and cheap immutable vehicle envelopes remain global. Finch HQ's owner cell remains pinned because the independently authored lobby/elevator/interior is not yet a streaming resource; the generic lift deck is evicted after departure and logical floor retained. Existing tree and lamp distance gates now follow the actor. Ambient traffic and NPCs remain disabled by default. No change to canonical lot geometry, mission behavior or production.
- City stats report cell/building counts, instance counts, physics colliders, last and peak transition cost, and transition count.

## Reproducible resource census
Run `npx vitest run src/test/north-heights-player-streaming.test.ts src/test/north-heights-collision-cell-coverage.test.ts --reporter=verbose --silent=false`. Babylon NullEngine + actual Rapier WASM, settled at Finch spawn (47.4, -73.2), both desktop and mobile geometry modes. Baseline is the full district with grouped building bodies.

| Metric | Full district | Streamed | Reduction |
| --- | ---: | ---: | ---: |
| Detailed buildings | 142 | 13 | 90.8% |
| Rapier bodies (including player and surfaces) | 148 | 19 | 87.2% |
| Rapier colliders (including player and surfaces) | 6049 | 1560 | 74.2% |
| Desktop static instances | 20001 | 4308 | 78.5% |
| Mobile static instances | 19109 | 3776 | 80.2% |
| Desktop/mobile meshes | 30 | 35 | +5 |
| Distant proxy instances | 0 | 281 | n/a |

These counts exclude separately mounted Finch interior/lobby, GLB trees/lamps, character and atmosphere. Total planned lot count is unchanged. Counts vary with actual player location. The final envelope is directional, rather than the earlier blanket safety margin; the final census supersedes the earlier 14-building experiment.

## Correctness checks
- All 6,043 fixed building cuboids measured against the runtime envelope; all 142 lots' actual visual box bounds checked individually, including estate frontage and podiums.
- Each nonresident lot has exactly one full-height primary mass at its canonical position; resident lots have no primary proxy. No duplicate lot IDs, stationary churn, or unneeded full-city initialization.
- 1,440 fixed simulation steps per device geometry mode across four routes with boundary crossing, jumping and distant teleports. Compare player position and grounding to the full-city baseline to 0.001m. Revisit Finch after distant travel and compare exact resident resource counts.
- Required cell coverage, optional work budget, deterministic placement and camera-query parity are covered by focused tests.

## Hardware acceptance route (not inferred from the census)
Use the same device, browser, graphics settings, frame limit, time/weather and actor-free settings for baseline and candidate. Wait for first playable and stable assets. Measure FPS, frame-time p50/p95/p99, CPU/GPU time if available and the city's last/peak transition milliseconds. Walk and sprint north/south/east/west over cell seams for 60s, return to spawn, then activate Machine camera and fly to the opposite city edge at high altitude and return. Verify building counts stay anchored to Reese, skyline remains continuous, no persistent detail/proxy duplicates, no falling or traversal stutters; then reset at spawn. Test Finch lobby/elevator and upper floors separately. Verify same journey on Android. Frame-time and visible transition quality remain device acceptance gates; NullEngine counts are not GPU/phone measurements.

## Execution evidence
- Full local Vitest suite on the streaming implementation: 868 passing tests across 207 files. TypeScript passed. The PWA fixture requires an immutable release SHA; the test run used the local commit as `GITHUB_SHA`, as a normal CI run does.
- Final browser smoke in Chromium WebGL2 using software rendering at 1024×640 reached first playable and rendered Reese at Finch HQ. A development-only React effect replay crash in the original radio-controller lifecycle was identified and fixed narrowly; the final route passed typecheck and the smoke.
- In actual game UI, the district diagnostics before camera activation and after moving the Machine independently both reported 11 cells, 13 buildings, 3,991 near detail boxes, 281 proxy boxes, 1,613 total colliders (including special Finch resources), and four residency changes. Camera position moved from (47.4, 14.6, -68.7) to (47.4, 19.9, -74.0). The return-to-Reese control worked. Remote radio telemetry was unavailable from the test environment; it does not affect city rendering. Software-rendered frame times are not representative desktop/Android performance results.
- Preview candidate commit: `e7da0d98f9ba4dc241d207ae36b9605015becc8b`. Preview deployment: https://aob-nqgww5cno-interlinkglobaltech.vercel.app/north-heights-preview. Production was neither merged nor promoted.
- An isolated real WebGL2 render using the same runtime builders at camera (390, 310, -480), looking at the district center, showed the full skyline, local detailed facades and all background massing. It retained exactly 11 cells, 13 detailed buildings, 281 proxy instances and 1,560 base colliders. The screenshot is an isolated verification scene (no character, trees, lamps or atmosphere), not an in-game screenshot.

![Real WebGL skyline verification](evidence/north-heights-streaming-aerial.jpg)
