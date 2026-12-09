import {indexNorthHeightsBuildingCells, type NorthHeightsLot} from "../experiments/north-heights-building-plan";
import {planNorthHeightsResidency, type NorthHeightsResidency} from "./north-heights-residency";

export const NORTH_HEIGHTS_STREAM_POLICY = {
  activeRadius: 64, preloadRadius: 96, retentionRadius: 128, maxOptionalCells: 4,
} as const;

// Conservative envelope covers podium piers, estate frontage and foundations,
// as well as the already audited fixed cuboids and non-Finch shaft walls.
export function northHeightsStreamingBounds(lot: NorthHeightsLot) {
  // Podium corner piers extend 1.25m; foundations 0.9m. Estate yard
  // frontage extends farther only toward +Z. Include a small numeric margin.
  const front=lot.family==="estate"?Math.max(1.5,.17*lot.depth+2.6):1.5;
  return {
    minX:lot.x-lot.width/2-1.5,maxX:lot.x+lot.width/2+1.5,
    minZ:lot.z-lot.depth/2-1.5,maxZ:lot.z+lot.depth/2+front,
  };
}
export function northHeightsStreamingIndex(lots: readonly NorthHeightsLot[]) {
  return indexNorthHeightsBuildingCells(lots,64,new Map(lots.map(lot=>[lot.id,northHeightsStreamingBounds(lot)])));
}

type Point = Readonly<{x:number;z:number}>;
type Index = ReturnType<typeof northHeightsStreamingIndex>;

/** Actual residency, distinct from desired residency. Owner cells are loaded
 * once, required cells bypass the optional-work budget, and the previous
 * actual set supplies hysteresis. No camera input exists. */
export function createNorthHeightsPlayerStreaming(
  index: Index,
  apply: (lots: readonly NorthHeightsLot[]) => void,
  pinnedIds: readonly string[] = [],
) {
  const pinned = new Set(pinnedIds.map(id => index.ownerById.get(id)).filter((id): id is string => id !== undefined));
  let resident = new Set<string>();
  let desired: NorthHeightsResidency = new Map();
  let anchor: Point | null = null;
  let transitions = 0, lastUpdateMs = 0, peakUpdateMs = 0, pending = false;
  const update = (point: Point, immediate = false) => {
    if (!Number.isFinite(point.x) || !Number.isFinite(point.z)) throw Error("Invalid streaming anchor");
    if (!anchor || immediate || Math.hypot(point.x-anchor.x, point.z-anchor.z)>=2) {
      anchor = {...point};
      desired = planNorthHeightsResidency(index, point, NORTH_HEIGHTS_STREAM_POLICY,
        new Map([...resident].map(id => [id, "retained"] as const)));
      pending = true;
    }
    if (!pending) return false;
    const start = performance.now();
    const next = new Set<string>(pinned);
    for (const [id,tier] of desired) if(tier==="active" || resident.has(id)) next.add(id);
    let budget = 1;
    for (const id of desired.keys()) {
      if(next.has(id)) continue;
      if(budget--<=0) break;
      next.add(id);
    }
    const changed = next.size!==resident.size || [...next].some(id=>!resident.has(id));
    if(changed) {
      apply([...next].flatMap(id=>index.cells.get(id)?.owned??[]));
      resident = next;
      transitions++;
      lastUpdateMs = performance.now()-start;
      peakUpdateMs = Math.max(peakUpdateMs,lastUpdateMs);
    }
    pending = [...desired.keys()].some(id=>!resident.has(id));
    return changed;
  };
  return {
    update,
    get stats() { return {cells:resident.size, buildings:[...resident].reduce((n,id)=>n+(index.cells.get(id)?.owned.length??0),0),
      transitions,lastUpdateMs,peakUpdateMs,pending}; },
  };
}
