# North Heights player-centric streaming — implementation plan

Date: 2026-12-09. Base: main feb583a. Delivery branch: perf/north-heights-player-streaming.
Production remains untouched; preview only.

## Contract
Keep the deterministic district, roads, terrain, pavement and skyline intact. The player owns detailed building and static collision residency; the camera must not activate gameplay resources. Distant buildings are represented by inexpensive deterministic massing, including from the aerial camera. Use the existing 64 m layout and begin with a 64 m active radius, 96 m preparation radius and 128 m retention radius; inspect actual footprints and tune based on evidence. A building is owned once, with bounds including collision overhangs. Near buildings must be present before movement can reach them; transitions must never leave a collision gap. Retention prevents edge thrash. The initial actor-free mode is preserved.

## Work sequence
1. Integrate the camera index, deterministic building plan, pure residency planner and collider coverage foundation from the existing collision-bounds branch, preserving the merged grouped-body baseline. Review isolated startup changes separately.
2. Extract detailed building creation and ownership from the single district-wide render batch. Keep shared material/geometry resources under the district lifetime. Create/destroy cell detail from the canonical lot plan, with a cheap global skyline proxy for nonresident lots. Avoid per-frame rebuilds and duplicate proxy/detail draw.
3. Make the same residency drive Rapier building body creation/removal. Keep district-wide surface bodies and non-streamable special geometry intact until their lifecycle can be verified. Maintain camera blocker and vehicle queries as data rather than activating remote simulation. Establish initial residency before control, update on the simulation path before movement, and handle jumps/teleports synchronously.
4. Prioritize required cells and bound optional preparation and unloading per update; do not cap safety-critical work. Make the ownership/disposal contract explicit and add counters for current detail, proxies, bodies, colliders, transitions and update cost.
5. Verify exact layout parity, seam/overlap ownership, resident collision parity, no gaps during crossings or teleports, camera independence, proxy replacement, resource disposal/reentry, special-case geometry and actor-free startup. Run focused tests, whole suite, typecheck and build. Record counts and actual timing evidence separately; never infer FPS from object counts.
6. Review changes, push the dedicated branch, and deploy a preview only after build gates. Document limitations, measured evidence and reproducible desktop/Android test route. Do not merge or promote production.

## Acceptance
Detailed buildings and their fixed colliders follow the player instead of staying district-wide; far silhouettes remain visible from above. Movement safety takes precedence over optional work budgets. No unexplained layout drift, duplicate buildings or accumulated resources on revisits. Global immutable district surfaces are an explicit first-pass exception. Finch interiors/lifts and other special systems require explicit ownership or an explicitly documented safe exception. Report unverified hardware performance honestly.
