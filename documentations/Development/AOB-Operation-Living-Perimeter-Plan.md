# Operation Living Perimeter
## North Heights — player-centric civilian and vehicle activity

**Date:** 9 December 2026  
**Status:** Runtime implementation and dedicated branch preview authorized by owner, 10 December 2026. Device performance acceptance remains pending.
**Branch:** `perf/north-heights-player-streaming`  
**Baseline:** `aa06cd4efda5ca8a54d303e663620ea420377579` (verified Android debug build source `b2c94c63fad52033a578c010cbbd4e3505fdfe41`).  
**Related:** [Player-centric streaming plan](AOB-North-Heights-Player-Streaming-Plan.md), [streaming verification](AOB-North-Heights-Player-Streaming-Verification.md), [traffic pause plan](AOB-North-Heights-Traffic-Pause-Plan.md).

## 1. Objective and owner decision

Restore the living streets of North Heights without undoing the performance gains from player-centric city streaming. Civilian pedestrians and traffic must exist as active world actors only inside the accepted, fully detailed playable city surrounding Reese. The city is not required to run beyond this perimeter.

The owner agreed that the accepted visual field is **the local playable city around the character**, rather than the instantaneous camera frustum. A nearby car behind Reese remains physical and moving; turning the camera is not a spawn/despawn event. Detached Machine flight must never create or activate a distant population. Distant skyline massing, global roads, terrain and pavement remain available for the aerial view, but do not themselves authorize actors.

The initial actor-free streaming build is considerably smoother in owner testing, but this is provisional feedback, **not performance acceptance**. Protect that baseline and measure the difference introduced by restored populations.

## 2. Existing implementation and gap

| System | Current branch when enabled | Required change |
|---|---|---|
| Ambient feature flags | `north-heights-ambient-traffic.ts`: vehicles and pedestrians are both disabled | Restore only after locality controls and independent gates exist |
| Vehicle simulation | NH012: 62 accepted Sedan actors instantiated across district; global 20 Hz updates | Only resident street actors participate in active movement, junction arbitration, contact and collision |
| Sedan rendering | Player-centred 92 m enter / 112 m exit visual envelope, plus camera projected LOD and pins | Replace independent eligibility with authoritative live city activity coverage; retain visual LOD only as secondary optimization |
| Vehicle physics | All 62 hulls registered at startup and updated from simulator poses | Register/update hulls only for eligible active cars; remove on retirement |
| Pedestrian simulation | PED001: 60 logical agents, district-wide 20 Hz updates | Activate only local walking/crossing/guard routes; inactive records must not execute ordinary simulation |
| Pedestrian rendering | Mobile enter/exit 105/170 m; desktop 135/205 m; lazy GLB pool | Gate rig availability and animation by the same city activity coverage; retain bounded pooling |
| Story flags | Pedestrians imply Finch; both flags imply Diane | Decouple ambient switches from story activation; keep Finch and Diane story systems disabled |

Building residency is already player/occupied-vehicle centred, with a 64 m active radius, 96 m preparation radius and 128 m retention radius over 64 m owner cells. These are existing city parameters, not independent new actor radii. Actual residency differs from requested residency because optional preparation is budgeted. Do not infer a playable road merely from the presence of globally rendered road geometry or a distant pinned building.

## 3. Non-negotiable invariants

1. No active ambient car or pedestrian in a street/sidewalk area outside the player's accepted fully rendered playable city.
2. No active remote collision hull, rig animation, wheel update, positional audio emitter, horn interaction, avoidance scan, or ordinary traffic/pedestrian simulation outside that area.
3. A distant skyline proxy, global ground/road mesh, retained building cell or remote pinned landmark is not permission to activate ambient actors.
4. Player/occupied vehicle position is the sole activity anchor. Camera orientation, zoom, Machine flight and camera altitude never expand the population zone.
5. Spawn and retirement must be safe: no overlap, visible teleport, disappearing car beside the player, disappearing boardable vehicle, phantom collision, orphan reservations or actors stranded at an unready boundary.
6. Preserve accepted vehicle geometry, traffic rules, lane network, pedestrian appearance, walking paths, collision response and player interaction. No speculative model replacement.
7. Logical identity or bounded state may exist outside the perimeter; that is not a live actor and may not incur continuous full-rate simulation. No requirement to maintain a district-wide running population.
8. The occupied car is a hard safety exception to retirement: it remains physical and controllable, and its location becomes the activity anchor. It does not authorize remote actors. No storyline actor may bypass the city perimeter; storyline activation is out of scope.

## 4. One authoritative activity boundary

Extend the existing city streaming controller with a read-only activity coverage snapshot and revision. Distinguish (a) active spatial street/sidewalk coverage with required detail and collision ready; (b) prepared or retained resources; and (c) nonresident proxy-only territory. Building ownership and spatial activity coverage are different: a large building can be owned by an adjacent cell; an empty/road-only cell can be playable; a pinned landmark cannot activate an unrelated street. Use the canonical grid, required building-overlap coverage and actual committed render/physics readiness to establish which street positions are eligible.

Publish readiness only after required detailed city resources and collision are synchronized. Actor admission consumes the same snapshot, not a second arbitrary distance radius. The authoritative controller must provide a spatial membership check suitable for lane segments, sidewalk points and movement sweeps; edge crossings must be checked before movement. Keep a bounded preparation/retirement corridor *inside* ready coverage and reserve the non-playable outer zone for data/preparation only. Exact buffer width and population limits are tuning values to be selected from the accepted city geometry, traversal speed, measured startup/transition cost and device tests rather than assumed here.

### Order of operations

- Resolve player/occupied vehicle position and predicted movement needs.
- Establish required city detail and collision before the actor can reach the street.
- Reconcile local traffic and pedestrian membership, admissions, departures and blockers.
- Advance active traffic, pedestrian and player simulation with safe collision ordering.
- Publish actor poses and update visible meshes/animations/LOD and local audio.
- Retire out-of-scope actors before retiring their supporting city detail. Retain cheap identity/route data where useful.

Normal camera movement cannot add actor work. Teleports/reset/boarding/disembarking require synchronous safety reconciliation before control resumes. An occupied car must not be bounded by the ambient transition policy; if necessary, prepare required city coverage ahead of the player's movement.

## 5. Vehicles — restore the accepted Sedans

Reuse NH012's deterministic 20 Hz lane simulation, traffic signals, turning, spacing, collision and manual/passenger control. Distinguish live actor membership from the district-wide lane graph and immutable fleet/appearance data.

- Construct a local candidate population from eligible lane segments. Density follows available playable road length and local capacity; do not place 62 cars in one block or invent a new fixed local count without measurement.
- Admit vehicles on legal, ready lane segments with verified space, heading and forward route. Prefer offscreen/boundary approaches; never spawn in the player, another car, a pedestrian, a junction already reserved, or unready city.
- Keep a live agent's stable identity, paint, pose, route state and vehicle interaction state. Reuse shared Sedan material/geometry buckets; do not create extra vehicle models or load legacy GLBs.
- At the perimeter, choose safe local routes or controlled boundary retirement. Avoid trapping traffic at a wall of stopped cars or deleting a currently visible/occupied vehicle. Never allow active movement into unready city; if residency changes unexpectedly, stop or reconcile safely and record the cause.
- Release lane/junction reservations, collision handles, impact/recovery state, render instances and audio on retirement. Protect the occupied vehicle, current boarding candidates and active interaction state.
- Maintain deterministic lane movement and safety rules for the live set. Remote route plans/dormant records may be retained but do not participate in per-tick lane sorting, contact/impulse work or physics.
- Replace the current renderer's startup all-fleet update and independent 92/112 m gates with the shared readiness membership. The camera remains a secondary visibility/LOD test for rendering a live car, not an admission trigger.

## 6. Pedestrians — restore local street life

Reuse existing pedestrian graph, sidewalk/doorway connections, crossings, GLB appearance policy, avoidance and animation pool.

- Admit only local pedestrians whose spawn and initial route are on ready walkable space. Keep actual terrain/curb/ground contact and collision clear.
- Preserve street density, destination variety and legal crossing behaviour without forcing the original 60-person district population into the perimeter.
- Run only active walking/waiting/crossing agents at the existing fixed cadence; avoid global per-tick avoidance, route planning and vehicle contact.
- Limit rig creation, animation and appearance loading/eviction to eligible agents and bounded preparation. No skeleton, collider or active footsteps/voice outside ready playable space. Reuse rigs and appearance cache within explicit caps.
- Retire through safe boundary transitions or appropriate occlusion; preserve logical record where required, and clear capsule, animation, assignments and interactions. Never remove a person while they are crossing in front of a local moving car without resolving the interaction.
- Preserve crossing, vehicle yielding, honking and player proximity behaviour for the same local live set. Decouple ambient civilian restoration from Finch and Diane storyline flags; do not activate or implement either story system.

The Caraspace soldiers and new combat/NPC behaviour are explicitly excluded. They may use this residency architecture later but are not part of civilian restoration.

## 7. Implementation sequence

1. **Boundary contract and tests.** Expose actual ready spatial coverage from the existing streaming controller, including empty/road-only cells and overlapping lot boundaries. Prove pure membership, movement ordering, camera independence, retention, reset and occupied-car safety before enabling actors.
2. **Vehicle lifecycle.** Refactor NH012 admission/removal and local active-set simulation, collision/audio/render synchronization and junction cleanup. Enable vehicles alone in an isolated preview/test configuration. Validate walking, boarding, driving, collision and traffic continuity.
3. **Pedestrian lifecycle.** Refactor PED001 local admission and simulation; bind renderer/capsules/appearance pool to readiness. Enable pedestrians separately and then together with vehicles; test avoidance, crossings and interactions.
4. **Integration and diagnostics.** Keep actor-free mode reproducible for A/B comparison. Provide independent vehicle/pedestrian switches, add counters and record deterministic soak/transition evidence.
5. **Verification, then preview.** Run focused tests, whole suite, typecheck and production-equivalent preview build. Deploy the dedicated branch to preview only after authorization and successful gates. Do not merge or promote production; do not declare performance acceptance on the owner's behalf.

## 8. Verification and acceptance gates

| Test | Required evidence |
|---|---|
| Actor-free parity | Current streaming baseline can still be selected; city layout, camera and collisions unchanged |
| Cold start | Initial ready coverage established before active actors; no citywide hull or rig allocation |
| Stationary camera rotation | No actor residency change caused solely by looking behind/around or changing zoom |
| Machine aerial flight | Full skyline remains visible; remote traffic/pedestrian active counts stay zero; player-local actors do not migrate with camera |
| Walk across multiple blocks | Actors enter/retire safely; no unsupported actors, invisible blockers or resource growth upon repeat visits |
| Vehicle journey | Occupied car remains resident and anchors readiness at speed, including turns, stops, boarding, disembarking and reset |
| Traffic rules | Local lane spacing, junction reservation, signal, braking/contact and impact cleanup remain valid |
| Pedestrian rules | Local paths, grounding, avoidance, doorway/crossing behaviour and car interaction remain valid |
| Boundary safety | No actor is admitted or advances into not-ready territory; no duplicate IDs, orphan colliders/sounds/rigs or visible boundary popping |
| Story isolation | Ambient traffic and pedestrians resume without enabling Finch/Diane storyline systems |
| Performance | Same device/build/settings/route comparison against actor-free streaming baseline; measured frame-time p50/p95/p99, stalls, FPS, start time and memory as available, not claims inferred from counts |

Diagnostics must report city coverage revision and ready cells, active/pending/dormant vehicle and pedestrian records, rendered instances, active hulls/capsules/rigs, local audio emitters, admissions/retirements and denial reasons, out-of-coverage violations (target zero), simulation/render/transition time, peak counts and repeated-visit resource stability. Record sample route, hardware, settings, build commit and measurement method. Do not conflate logical population with live simulation or rendered population.

Acceptance is not a single FPS target guessed in advance. Demonstrate that local street life is continuous, the distant city performs no active ambient work, resource usage is bounded by the playable perimeter and the owner can inspect a comparable preview. Final approval remains with the owner.

## 9. Non-goals and authorization record

- Do not change the city layout, accepted streaming dimensions, skyline appearance, character mechanics, vehicle art or unrelated gameplay to restore street life.
- Do not enable a citywide simulation disguised as render culling.
- Storyline work, including Finch and Diane, is deferred until all required physics are ready. Preserve existing code and non-story structural city/lift functionality; do not implement, reactivate or test story progression as a deliverable of this operation.
- No production deployment, merge, combat/soldier implementation or new APK is authorized by this document.
- This record confirms the direction discussed on 9 December 2026. The owner subsequently authorized implementation and preview deployment on 10 December 2026; production promotion and APK generation remain outside scope.


## 10. Implementation parameters and reproducible preview modes

- One read-only ready spatial-cell snapshot, independent of camera and owner-only optional/pinned cells. All intersecting owner detail and physics must be committed before publication. Retirement runs before the streaming apply callback.
- The original 62 Sedan and 60 pedestrian identity records are retained as dormant data, not simulated actors. Admission scales to ready lane length and local doorway count; lane candidates and scoped pedestrian graph are cached by readiness revision. Admission is capped at two per half-second reconciliation (four on explicit anchor transitions).
- Sedans admit at least 20 m from Reese, prefer approximately 65 m, use a conservative 10 m ready margin and measured hull clearance; boundary retirement uses the hull radius plus 7 m away from the player. Pedestrians use 0.7 m ready movement margin, bounded local routes and safe doorway origins (at least 10 m away). These are first-pass tuning parameters, not device-accepted constants.
- Occupied Sedans are exempt from ambient retirement, with readiness moving with the occupied vehicle. Other cars leave the simulator, junction state, hull set, renderer and engine audio together. Pedestrian rigs release immediately on retirement; only realized rigs enter vehicle contacts and the character-controller capsule set.
- For A/B comparison, append `?vehicles=0&pedestrians=0` to the preview route. `?pedestrians=0` isolates vehicles and `?vehicles=0` isolates pedestrians. Neither switch activates story systems.
- The diagnostics expose ready coverage revision/cell count, active and dormant populations, admission/retirement counts, denied and forced-out events, hulls/capsules, rigs, audio, out-of-coverage violations and timing. GPU/frame-time percentiles, visually imperceptible retirement, and physical Android performance require separate real-device observation. Headless counts do not establish device performance acceptance.

### Local test evidence

The first full regression run after integration completed with **208 test files and 872 tests passing**. The focused rerun after density/cache adjustments passed all 10 tests, including the 1,600-step (80 simulated seconds) repeated relocation test, active/dormant identity conservation, out-of-coverage checks, lane spacing, reservation validity, independent story-off switches and occupied-car retention. The full CI/preview build remains the final source-commit gate.
