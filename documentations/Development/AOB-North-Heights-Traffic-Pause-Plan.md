# North Heights ambient traffic pause

**Status:** Awaiting owner approval before implementation.

## Scope

Pause ambient car and pedestrian traffic in North Heights, Meridia’s playable district, to reduce startup and frame processing ahead of first-person combat work. Retain both traffic systems and keep them independently reversible. Paused ambient agents are absent from the scene. Camera and combat behavior are outside this change.

## Implementation

1. Add two independent North Heights runtime settings, both paused by default. Read them before district initialization. Apply changes on the next district load. Keep these as runtime configuration without adding a player-facing control.
2. When car traffic is paused, skip ambient population creation, model and view setup, collision hull registration, lane and route processing, render snapshots, collision updates, and vehicle audio work. Retain one dedicated player-drivable sedan with its existing input, physics, camera, and audio. Keep Diane’s scripted mission car and give it a stable identity independent of the current `traffic.agents[61]` lookup.
3. When pedestrian traffic is paused, skip ambient population creation, path and crossing updates, nearby colliders, vehicle interactions, deferred model loading, animation, residency, and render pool updates. Register Diane and the three mission officers explicitly and activate their required models and scripted behavior when the mission needs them. Keep Finch’s existing interaction available.
4. Reuse existing simulation, rendering, and mission logic for the retained actors. Report ambient and retained actor counts separately. Derive diagnostic counts from active runtime state. Keep shared player and mission work independent of the ambient populations.

The Diane mission is the main integration dependency. It currently retrieves its car and people from the ambient simulator collections. The paused configuration must continue to provide those mission identities without initializing the ambient populations. [North Heights setup](../../src/game/experiments/north-heights-city-8.ts#L1179) · [Diane mission setup](../../src/game/experiments/level001-diane-007.ts#L106)

## Acceptance criteria

- [ ] Confirm zero ambient agents, colliders, render updates, asset requests, and audio work during startup and play with both populations paused.
- [ ] Test all four pause configurations. Confirm each population can resume independently on the next district load.
- [ ] Verify entering, driving, and exiting the dedicated sedan. Verify Finch dialogue and the Diane mission from assignment through report, including save and reload with both populations paused.
- [ ] Compare against the reviewed `main` baseline on the same device and route with matching graphics settings and cache conditions. Record first playable frame, median and 95th-percentile frame time, and traffic-related asset requests. Report measured changes.
- [ ] Run type checking, targeted traffic and mission regressions, the full test suite, and the production build. Smoke-test desktop, mobile, and an offline cold launch.

Owner approval should confirm the proposed behavior with ambient actors absent, one dedicated drivable sedan retained, and mission actors active as needed.
