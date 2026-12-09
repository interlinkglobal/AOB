import {
  NORTH_HEIGHTS_BLOCK_SIZE,
  NORTH_HEIGHTS_EXTENT,
  type indexNorthHeightsBuildingCells,
} from "../experiments/north-heights-building-plan";

type BuildingIndex = ReturnType<typeof indexNorthHeightsBuildingCells>;
export type NorthHeightsResidencyTier = "active" | "preload" | "retained";
export type NorthHeightsResidency = ReadonlyMap<string, NorthHeightsResidencyTier>;

export interface NorthHeightsResidencyPolicy {
  readonly activeRadius: number;
  readonly preloadRadius: number;
  readonly retentionRadius: number;
  /** Count of optional owner cells. Active collision coverage is never budgeted away. */
  readonly maxOptionalCells: number;
}

/**
 * Builds desired ownership only. Never allocates, enables, or evicts engine resources.
 * Distances use the horizontal cell bounds, not cell centers or camera position.
 */
export function planNorthHeightsResidency(
  index: BuildingIndex,
  player: Readonly<{x: number; z: number}>,
  policy: NorthHeightsResidencyPolicy,
  previous: NorthHeightsResidency = new Map(),
): NorthHeightsResidency {
  const {activeRadius, preloadRadius, retentionRadius, maxOptionalCells} = policy;
  if (!Number.isFinite(retentionRadius) || !(0 < activeRadius && activeRadius < preloadRadius && preloadRadius < retentionRadius) ||
      !Number.isSafeInteger(maxOptionalCells) || maxOptionalCells < 0) {
    throw new Error("Invalid North Heights residency policy");
  }
  if (!Number.isFinite(player.x) || !Number.isFinite(player.z)) {
    throw new Error("Invalid North Heights player position");
  }
  const distanceByOwner = new Map<string, number>();
  const {cellSize} = index;
  for (const [cellId, {owned, overlaps}] of index.cells) {
    const separator = cellId.indexOf(":");
    const minX = Number(cellId.slice(0, separator)) * cellSize - NORTH_HEIGHTS_EXTENT;
    const minZ = Number(cellId.slice(separator + 1)) * cellSize - NORTH_HEIGHTS_EXTENT;
    const distance = Math.hypot(
      Math.max(0, minX - player.x, player.x - (minX + cellSize)),
      Math.max(0, minZ - player.z, player.z - (minZ + cellSize)),
    );
    if (distance > retentionRadius) continue;
    const include = (owner: string) => {
      const best = distanceByOwner.get(owner);
      if (best === undefined || distance < best) distanceByOwner.set(owner, distance);
    };
    if (owned.length > 0) include(cellId);
    for (const lot of overlaps) {
      const owner = index.ownerById.get(lot.id);
      if (owner !== undefined) include(owner);
    }
  }

  const next = new Map<string, NorthHeightsResidencyTier>();
  let optional = 0;
  // Nearest first; ties use the stable cell ID so input iteration order cannot
  // choose a different optional set or alter the preparation queue.
  for (const [owner, distance] of [...distanceByOwner].sort(
    ([a, da], [b, db]) => da - db || (a < b ? -1 : a > b ? 1 : 0),
  )) {
    if (distance <= activeRadius) next.set(owner, "active");
    else if (optional < maxOptionalCells) {
      if (distance <= preloadRadius) next.set(owner, "preload");
      else if (previous.has(owner)) next.set(owner, "retained");
      else continue;
      optional++;
    }
  }
  return next;
}
