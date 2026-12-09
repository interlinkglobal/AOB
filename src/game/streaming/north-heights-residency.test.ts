import {describe, expect, it} from "vitest";
import {indexNorthHeightsBuildingCells, planNorthHeightsBuildings} from "../experiments/north-heights-building-plan";
import {planNorthHeightsResidency} from "./north-heights-residency";

const {lots} = planNorthHeightsBuildings();
const lot = (i: number, x: number, z = -32, width = 2) =>
  ({...lots[i]!, x, z, width, depth: 2});
const policy = {activeRadius: 8, preloadRadius: 20, retentionRadius: 36, maxOptionalCells: 12};

describe("North Heights desired building residency", () => {
  it("uses the custom index grid and keeps a seam-crossing lot's only owner", () => {
    const index = indexNorthHeightsBuildingCells([lot(0, -1, -16, 8)], 32);
    const only = planNorthHeightsResidency(index, {x: 16, z: -16}, {...policy, maxOptionalCells: 0});
    expect([...only]).toEqual([["9:9", "active"]]);
  });

  it("prepares nearby cells, retains previous cells past preload, then drops them", () => {
    const index = indexNorthHeightsBuildingCells([lot(0, -32)]);
    const initial = planNorthHeightsResidency(index, {x: 8, z: -32}, policy);
    expect([...initial]).toEqual([["4:4", "active"]]);
    const preloaded = planNorthHeightsResidency(index, {x: 20, z: -32}, policy, initial);
    expect([...preloaded]).toEqual([["4:4", "preload"]]);
    const retained = planNorthHeightsResidency(index, {x: 36, z: -32}, policy, preloaded);
    expect([...retained]).toEqual([["4:4", "retained"]]);
    expect(planNorthHeightsResidency(index, {x: 36, z: -32}, policy).size).toBe(0);
    expect(planNorthHeightsResidency(index, {x: 36.01, z: -32}, policy, retained).size).toBe(0);
    expect([...preloaded]).toEqual([["4:4", "preload"]]);
  });

  it("keeps required cells above the optional budget and breaks equal-distance ties deterministically", () => {
    const sample = [lot(0, -32, -32), lot(1, 32, -32), lot(2, -32, 32), lot(3, 32, 32)];
    const forward = indexNorthHeightsBuildingCells(sample);
    const reverse = indexNorthHeightsBuildingCells([...sample].reverse());
    const budget = {...policy, maxOptionalCells: 1};
    const position = {x: -10, z: -10};
    const expected = [["4:4", "active"], ["4:5", "preload"]];
    expect([...planNorthHeightsResidency(forward, position, budget)]).toEqual(expected);
    expect([...planNorthHeightsResidency(reverse, position, budget)]).toEqual(expected);
    expect([...planNorthHeightsResidency(forward, {x: 0, z: 0}, {...budget, maxOptionalCells: 0})]).toHaveLength(4);
  });

  it("never includes detached camera position and recomputes after a distant player move", () => {
    const index = indexNorthHeightsBuildingCells(lots);
    const settings = {activeRadius: 85, preloadRadius: 115, retentionRadius: 145, maxOptionalCells: 8};
    const playerA = {x: -280, z: -280};
    const a = planNorthHeightsResidency(index, playerA, settings);
    const playerAndCamera = {...playerA, camera: {x: 260, z: 260}};
    expect([...planNorthHeightsResidency(index, playerAndCamera, settings, a)]).toEqual([...a]);
    const b = planNorthHeightsResidency(index, {x: 280, z: 280}, settings, a);
    expect(a.size).toBeGreaterThan(0);
    expect(b.size).toBeGreaterThan(0);
    expect([...b.keys()].some(id => a.has(id))).toBe(false);
    expect([...b.values()].filter(tier => tier !== "active").length).toBeLessThanOrEqual(8);
  });

  it("rejects invalid positions and radii without mutating the last valid plan", () => {
    const index = indexNorthHeightsBuildingCells([lot(0, -32)]);
    const stable = planNorthHeightsResidency(index, {x: -32, z: -32}, policy);
    expect(() => planNorthHeightsResidency(index, {x: NaN, z: 0}, policy, stable)).toThrow("player position");
    for (const invalid of [{...policy, activeRadius: 20}, {...policy, retentionRadius: Infinity}, {...policy, maxOptionalCells: -1}]) {
      expect(() => planNorthHeightsResidency(index, {x: 0, z: 0}, invalid, stable)).toThrow("policy");
    }
    expect([...stable]).toEqual([["4:4", "active"]]);
  });
});
