# M4-001 — Vehicle physics and performance qualification

Status: authorized; qualification pending. Keep Sedan traffic unchanged until gates pass.

## Historical evidence
VEH-015 partitioned 20,702 source wheel triangles into four pivots (5059/5057/5294/5292). GEN-VEH-006 subsequently retired the BMW for wheel behaviour and mobile glitches. Full native geometry is 172,482 triangles. Historical extraction success is not runtime acceptance.

## Execution order
1. Inspect immutable GLB and generated wheel derivative; verify four independent assemblies, local axle and steering axes, fitted centers, radius and contact plane. Preserve source materials and base transforms. Reject missing or duplicate geometry.
2. Recover existing FirstDriveTrial and Rapier collision handoff in an isolated single-car test. Verify signed rolling in forward/reverse, front steering, braking, contact, boarding and exit; no ghost hull or stationary duplicate wheels.
3. Compare identical camera and route with Sedan and one M4, recording frame-time percentiles, draw calls, triangles, memory and stalls on desktop and target Android. Do not infer performance from compressed file size. If necessary, simplify geometry offline while retaining silhouette and independent wheels; requalify.
4. Only after qualification, replace ambient Sedan presentation and compatible vehicle dimensions without expanding Living Perimeter. Verify boundary transitions and occupied-car residency.
5. Run full regression, typecheck, build and preview; owner acceptance required. No production merge, story changes or unrelated physics changes.

## Evidence required
Record source/derivative hashes, measured wheel transforms, contact and collision tests, screenshots or video, device and build identity, comparative performance and remaining defects. Do not mark a gate passed without observed evidence.
