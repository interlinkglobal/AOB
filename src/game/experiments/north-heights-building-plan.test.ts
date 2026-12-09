import {describe, expect, it} from "vitest";
import {
  indexNorthHeightsBuildingCells, NORTH_HEIGHTS_BLOCK_MIDPOINTS, NORTH_HEIGHTS_STREETS,
  northHeightsGround, planNorthHeightsBuildings,
} from "./north-heights-building-plan";

describe("North Heights building plan", () => {
  it("keeps the existing grid and seeded locations", () => {
    const plan = planNorthHeightsBuildings();
    expect(plan).toEqual(planNorthHeightsBuildings());
    expect(plan.lots).toHaveLength(142);
    expect(NORTH_HEIGHTS_STREETS).toEqual([-320,-256,-192,-128,-64,0,64,128,192,256,320]);
    expect(NORTH_HEIGHTS_BLOCK_MIDPOINTS).toEqual([-288,-224,-160,-96,-32,32,96,160,224,288]);
    const finch = plan.lotSpecs.find(lot => lot.id === "NH-04-06-L2");
    expect(finch?.position).toEqual({x:46.002,y:northHeightsGround(46.002,-94.18),z:-94.18});
    expect(finch?.overrides?.floors).toBe(53);
  });

  it("assigns each actual lot to exactly one owner without transforming it", () => {
    const {lots} = planNorthHeightsBuildings();
    const index = indexNorthHeightsBuildingCells(lots);
    const owned = [...index.cells.values()].flatMap(cell => cell.owned);
    expect(owned.length).toBe(lots.length);
    expect(new Set(owned).size).toBe(lots.length);
    for (const lot of lots) {
      const [,row,column] = lot.block.split("-");
      const key = (Number(column)-1) + ":" + (Number(row)-1);
      expect(index.ownerById.get(lot.id)).toBe(key);
      expect(index.cells.get(key)?.owned.some(value => value === lot)).toBe(true);
    }
  });

  it("references a footprint crossing a seam from its neighbor without duplicating ownership", () => {
    const lot = {...planNorthHeightsBuildings().lots[0]!, x:-1, z:-32, width:8, depth:8};
    const index = indexNorthHeightsBuildingCells([lot]);
    expect(index.ownerById.get(lot.id)).toBe("4:4");
    expect(index.cells.get("4:4")).toEqual({owned:[lot], overlaps:[]});
    expect(index.cells.get("5:4")).toEqual({owned:[], overlaps:[lot]});
    expect(index.cells.get("5:4")?.overlaps[0]).toBe(lot);
    expect(() => indexNorthHeightsBuildingCells([lot,lot])).toThrow("Duplicate");
  });

  it("adds measured overhang references without replacing nominal bounds or changing owners", () => {
    const lot = {...planNorthHeightsBuildings().lots[0]!, x:-5, z:-32, width:8, depth:8};
    const extensions = new Map([[lot.id,{minX:-6,maxX:2,minZ:-34,maxZ:-28}]]);
    const index = indexNorthHeightsBuildingCells([lot],64,extensions);
    expect(index.ownerById.get(lot.id)).toBe("4:4");
    expect(index.cells.get("5:4")?.overlaps).toEqual([lot]);
    expect(() => indexNorthHeightsBuildingCells([lot],64,
      new Map([[lot.id,{minX:NaN,maxX:2,minZ:-34,maxZ:-28}]]))).toThrow("extra bounds");
  });
});
