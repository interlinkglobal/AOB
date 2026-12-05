# North Heights traffic pause

North Heights starts with both traffic systems paused. The player character is the only person visible, and no vehicles are rendered. This includes the previously retained player and mission sedans, Finch, Diane and the mission officers.

The two startup controls are defined in [north-heights-ambient-traffic.ts](../../src/game/experiments/north-heights-ambient-traffic.ts). Each traffic system can be restored on the next district load. A paused system creates no population, renderer, traffic collision bodies or deferred model loads. Finch loads only when pedestrians are enabled. The Diane mission is suspended until both systems are enabled, and existing saved mission progress is preserved.

## Acceptance

- With both systems paused, confirm that North Heights starts and only the player character is visible.
- Verify that zero vehicles and pedestrians are registered and that no Finch or pedestrian model is requested.
- Verify that each control independently restores its traffic system and that enabling both restores the existing driving and mission paths.
