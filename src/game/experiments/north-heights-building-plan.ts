/** North Heights geography, available before a scene or physics world exists. */
import type {BuildingArchetype, BuildingSpec} from "@/game/world-generation/schema";

export type NorthHeightsBuildingFamily = "glass" | "office" | "loft" | "residential" | "estate" | "civic";
type LotDraft = { id: string; x: number; z: number; width: number; depth: number;
  floors: number; floorHeight: number; family: NorthHeightsBuildingFamily; accent: number; block: string; };
export type NorthHeightsLot = Readonly<LotDraft>;

export const NORTH_HEIGHTS_EXTENT = 320;
export const NORTH_HEIGHTS_BLOCK_SIZE = 64;
export const NORTH_HEIGHTS_STREETS: readonly number[] = Array.from({length: 11}, (_, i) => -NORTH_HEIGHTS_EXTENT + i * NORTH_HEIGHTS_BLOCK_SIZE);
export const NORTH_HEIGHTS_BLOCK_MIDPOINTS: readonly number[] = Array.from({length: 10}, (_, i) =>
  -NORTH_HEIGHTS_EXTENT + (i + .5) * NORTH_HEIGHTS_BLOCK_SIZE);

const random = (seed: number) => {
  let value = seed >>> 0;
  return () => {
    value += 0x6D2B79F5;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const snap = (n: number) => Math.round(n * 1000) / 1000;
export function northHeightsGround(x: number, z: number) {
  // Lower urban terraces fall toward Meridian Central; northern ridge rises 44m.
  const rise = Math.max(0, (z + 120) / 440);
  return 3.5 + 44 * rise * rise + 0.018 * (x + NORTH_HEIGHTS_EXTENT) +
    1.1 * Math.sin(x / 84) + 0.9 * Math.cos(z / 91);
}
function familyAt(ix: number, iz: number, rand: number): NorthHeightsBuildingFamily {
  const x = NORTH_HEIGHTS_BLOCK_MIDPOINTS[ix]!, z = NORTH_HEIGHTS_BLOCK_MIDPOINTS[iz]!;
  const core = Math.abs(x - 12) / 210 + Math.abs(z + 95) / 270;
  if (z > 145) return rand > 0.25 ? "estate" : "residential";
  if (core < 0.80) return rand < 0.40 ? "glass" : rand < 0.74 ? "office" : "civic";
  if (z < 78 && core < 1.45) return rand < 0.50 ? "loft" : rand < 0.83 ? "office" : "residential";
  return rand < 0.30 ? "loft" : rand < 0.85 ? "residential" : "estate";
}
function floorsFor(family: NorthHeightsBuildingFamily, x: number, z: number, r: number) {
  const landmark = Math.max(0, 1 - (Math.abs(x) + Math.abs(z + 95)) / 310);
  if (family === "glass") return Math.round(15 + r * 19 + landmark * 15);
  if (family === "office") return Math.round(10 + r * 13 + landmark * 7);
  if (family === "civic") return Math.round(7 + r * 9);
  if (family === "loft") return Math.round(4 + r * 7);
  if (family === "residential") return Math.round(4 + r * 7);
  return 2 + Math.floor(r * 3);
}
function planLots(rnd: () => number): NorthHeightsLot[] {
  const planned: LotDraft[] = [];
  for (let iz = 0; iz < NORTH_HEIGHTS_BLOCK_MIDPOINTS.length; iz++) {
    for (let ix = 0; ix < NORTH_HEIGHTS_BLOCK_MIDPOINTS.length; ix++) {
      const x = NORTH_HEIGHTS_BLOCK_MIDPOINTS[ix]!, z = NORTH_HEIGHTS_BLOCK_MIDPOINTS[iz]!;
      const block = "NH-" + String(iz + 1).padStart(2,"0") + "-" + String(ix + 1).padStart(2,"0");
      // Intentionally leave overlooks and parks: blocks are not a uniform wall.
      if ((ix * 5 + iz * 7) % 17 === 0 || (iz === 7 && ix === 4)) continue;
      const family = familyAt(ix, iz, rnd());
      const two = family === "estate" || (family !== "glass" && rnd() < 0.45);
      for (let n = 0; n < (two ? 2 : 1); n++) {
        const row = n === 0 ? -1 : 1;
        const footprint = family === "glass" ? 38 : family === "estate" ? 22 : 35;
        const w = (two ? 20 : footprint) + rnd() * (two ? 4 : 6);
        const d = (two ? 31 : footprint) + rnd() * 6;
        const bx = x + (two ? row * 13.5 : 0) + (rnd() - 0.5) * 3.6;
        const bz = z + (rnd() - 0.5) * 4.5;
        const actualFamily = two && family === "office" && rnd() < 0.3 ? "loft" : family;
        planned.push({
          id: block + "-L" + (n + 1), block, x: snap(bx), z: snap(bz),
          width: snap(w), depth: snap(d),
          floors: floorsFor(actualFamily, bx, bz, rnd()),
          floorHeight: actualFamily === "glass" || actualFamily === "office" ? 3.35 : 3.10,
          family: actualFamily, accent: Math.floor(rnd() * 3),
        });
      }
    }
  }
  // Distinct skyline anchors intentionally occupy three civic/core lots.
  for (const lot of planned) {
    if (lot.block === "NH-04-06") { lot.family = "glass"; lot.floors = 53; }
    if (lot.block === "NH-05-05") { lot.family = "office"; lot.floors = 43; }
    if (lot.block === "NH-03-08") { lot.family = "glass"; lot.floors = 39; }
  }
  return planned;
}
function toBuildingSpec(lot: NorthHeightsLot): BuildingSpec {
  const archetype: BuildingArchetype =
      lot.family==="glass" ? "podium-tower" :
      lot.family==="office" || lot.family==="civic" ? "office" :
      lot.family==="loft" ? "mixed-use" : "residential";
  return {
      id:lot.id, seed:lot.id, archetype, yawRadians:0,
      position:{x:lot.x,y:northHeightsGround(lot.x,lot.z),z:lot.z},
      overrides:{width:lot.width,depth:lot.depth,
        floors:lot.floors,floorHeight:lot.floorHeight,
        lodProfile:lot.family==="glass"?"skyline":"standard"},
  };
}

export function planNorthHeightsBuildings() {
  const lots = planLots(random(503021));
  return {lots, lotSpecs: lots.map(toBuildingSpec)};
}

export type NorthHeightsBuildingBounds = Readonly<{minX: number; maxX: number; minZ: number; maxZ: number}>;

/** Building ownership by center; intersecting cells hold references, never copies. */
export function indexNorthHeightsBuildingCells(
  lots: readonly NorthHeightsLot[],
  cellSize = NORTH_HEIGHTS_BLOCK_SIZE,
  extraBoundsById?: ReadonlyMap<string, NorthHeightsBuildingBounds>,
) {
  if (!Number.isFinite(cellSize) || cellSize < 1) throw new Error("Invalid North Heights cell size");
  type Bucket = {owned: NorthHeightsLot[]; overlaps: NorthHeightsLot[]};
  const cells = new Map<string, Bucket>();
  const ownerById = new Map<string, string>();
  const coordinate = (value: number) => Math.floor((value + NORTH_HEIGHTS_EXTENT) / cellSize);
  const cellId = (x: number, z: number) => `${x}:${z}`;
  const bucket = (key: string) => {
    let value = cells.get(key);
    if (!value) {
      value = {owned: [], overlaps: []};
      cells.set(key, value);
    }
    return value;
  };
  for (const lot of lots) {
    if (![lot.x, lot.z, lot.width, lot.depth].every(Number.isFinite) || lot.width <= 0 || lot.depth <= 0)
      throw new Error("Invalid North Heights lot footprint: " + lot.id);
    const owner = cellId(coordinate(lot.x), coordinate(lot.z));
    if (ownerById.has(lot.id)) throw new Error("Duplicate North Heights lot: " + lot.id);
    ownerById.set(lot.id, owner);
    bucket(owner).owned.push(lot);
    // Keep nominal bounds and extend references to any measured collision or
    // visual bounds. An expanded footprint never moves the lot's owner.
    const extra = extraBoundsById?.get(lot.id);
    if (extra && (![extra.minX, extra.maxX, extra.minZ, extra.maxZ].every(Number.isFinite) ||
        extra.minX > extra.maxX || extra.minZ > extra.maxZ)) {
      throw new Error("Invalid North Heights extra bounds: " + lot.id);
    }
    const minX = coordinate(Math.min(lot.x - lot.width / 2, extra?.minX ?? Infinity));
    const maxX = coordinate(Math.max(lot.x + lot.width / 2, extra?.maxX ?? -Infinity));
    const minZ = coordinate(Math.min(lot.z - lot.depth / 2, extra?.minZ ?? Infinity));
    const maxZ = coordinate(Math.max(lot.z + lot.depth / 2, extra?.maxZ ?? -Infinity));
    for (let z = minZ; z <= maxZ; z++) {
      for (let x = minX; x <= maxX; x++) {
        const key = cellId(x, z);
        if (key !== owner) bucket(key).overlaps.push(lot);
      }
    }
  }
  return {
    cellSize,
    cells: cells as ReadonlyMap<string, Readonly<{owned: readonly NorthHeightsLot[]; overlaps: readonly NorthHeightsLot[]}>>,
    ownerById: ownerById as ReadonlyMap<string, string>,
  };
}
