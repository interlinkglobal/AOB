# LP-007 — Directional Awareness

Parent: Operation Living Perimeter. Owner approval: granted before implementation. Baseline: 8011dc4 (runtime 31203a9). Merge requires separate owner approval.

## Objective
Make the default third-person camera rear-biased and use predictable attention to prepare the city without sacrificing surrounding physics. The actor-free comparison sets the smoothness benchmark; the populated preview is a valid functional baseline.

## Camera contract
- Follow Reese's position continuously. Maintain separate camera and character headings.
- Forward movement aligns the camera behind Reese's current heading, including after sideways movement; it must not turn Reese back to the old camera heading.
- Left/right input turns Reese and uses natural forward locomotion in that direction while retaining camera heading. Side profile is permitted; no default frontal view.
- Backward input turns Reese and camera together to the opposite direction. Coordinate transitions to prevent frontal exposure; smooth motion without independent yaw lag that violates this rule.
- Explicit camera rotation turns Reese with it in default mode; pitch does not tilt the body. Preserve camera collision constraints and existing input sensitivity.
- Provide a persisted setting: Adaptive third person (default) or Free orbit (existing independent look-around including front view). Existing users without a setting receive adaptive mode. Switching modes must not teleport or interrupt movement. Machine camera and vehicle cameras remain independent and unchanged.
- Keyboard and touch must obey the same rules. Holding a directional control must not repeatedly rotate the character; resolve input transitions and diagonal input consistently. Test idle, release, rapid reversal and wraparound.

## Directional preparation
Position determines necessity; direction determines priority; movement determines preparation. Keep current active/preload/retention distances and actor caps. Use Reese or occupied vehicle position for physical residency. Camera heading identifies immediate visual demand; character heading, movement and input indicate likely next demand. Prioritize optional preparation ahead of likely movement; never delay mandatory city readiness or collision. Retain surrounding city, traffic, pedestrians and collision behind Reese. No camera-driven actor admission, despawn or physical simulation reduction. Free orbit uses conservative omnidirectional preparation; Machine camera cannot activate remote gameplay. Avoid per-frame allocations, repeated reprioritization and unbounded queues. Do not introduce speculative assets or change city geometry.

## Delivery sequence
1. Inspect existing input, camera, settings and streaming contracts; isolate changes from storyline and vehicle systems.
2. Implement and test heading transitions and persistent mode selection. Preserve collision, movement, animation and camera constraints.
3. Integrate directional priority into optional streaming preparation only; preserve required readiness and existing budgets. Record priority and transition timing in existing diagnostics, not new screen overlays.
4. Run focused tests, full regression, typecheck and build. Compare actor-free, vehicles-only, pedestrians-only and full population on identical routes and camera actions. Record frame-time percentiles, stalls, active actor counts and readiness violations; no invented hardware results.
5. Produce isolated preview with exact commit and evidence. Owner tests and security review precede merge. If performance or correctness regresses, revise within scope; do not promote or merge without approval.

## Acceptance gates
Default rear view; natural left/right side running with stable camera heading; forward after side movement realigns behind current Reese heading; coordinated reversal never exposes frontal view; free orbit restores independent viewing and persists; keyboard/touch parity; no camera clipping regression; no changes to Machine/vehicle cameras; required physics and actor coverage unchanged including behind player; no remote activation; no increase in residency caps; no storyline activation. Demonstrate measurable preparation benefit or explicitly report no benefit. Real-device smoothness remains owner-verified.

## Exclusions
M4-001, storyline, combat, new assets, population reduction, production promotion and merge. Do not claim tests or preview completed without evidence.
