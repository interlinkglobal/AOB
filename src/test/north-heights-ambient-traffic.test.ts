import { describe, expect, it } from "vitest";
import {
  NORTH_HEIGHTS_AMBIENT_TRAFFIC,
  NORTH_HEIGHTS_DIANE_SEDAN,
  NORTH_HEIGHTS_PLAYER_SEDAN,
  registerNorthHeightsRetainedVehicles,
} from "@/game/experiments/north-heights-ambient-traffic";
import {
  DIANE_AGENT_ID_001,
  DIANE_OFFICERS_001,
  DianeLevel001,
  parseDianeProgress001,
  readDianeProgress001,
} from "@/game/experiments/level001-diane-007";
import { FINCH_START_005 } from "@/game/experiments/north-heights-finch-intro-005";
import { NorthHeightsPedestrianSimulator001 } from "@/game/experiments/north-heights-pedestrian-simulator-001";
import { NH012TrafficSimulator } from "@/game/traffic/nh012-traffic-simulator";
import type { BuildingSpec } from "@/game/world-generation/schema";

const buildings = [-294, -286, -278, -270].map((x, i): BuildingSpec => ({
  id: String(i), seed: String(i), archetype: "residential", yawRadians: 0,
  position: { x, y: 0, z: -288 },
  overrides: { width: 10, depth: 12, floors: 3, floorHeight: 3.1 },
}));
const missionIds = new Set([DIANE_AGENT_ID_001, ...DIANE_OFFICERS_001]);

function createActors(vehicles: boolean, pedestrians: boolean) {
  const traffic = new NH012TrafficSimulator(vehicles ? 62 : 2, 120125);
  registerNorthHeightsRetainedVehicles(traffic, vehicles, FINCH_START_005.spawn);
  const people = new NorthHeightsPedestrianSimulator001(
    buildings, [], pedestrians ? undefined : missionIds,
  );
  return { traffic, people };
}

describe("North Heights ambient traffic pause", () => {
  it("defaults to both populations paused", () => {
    expect(NORTH_HEIGHTS_AMBIENT_TRAFFIC).toEqual({ vehicles: false, pedestrians: false });
  });

  it.each([[false, false], [false, true], [true, false], [true, true]])(
    "registers only the configured populations (ambient cars %s, ambient people %s)",
    (vehicles, pedestrians) => {
      const { traffic, people } = createActors(vehicles, pedestrians);
      expect(traffic.population).toBe(vehicles ? 62 : 2);
      expect(people.population).toBe(pedestrians ? 60 : 4);
      expect(traffic.agents.some(a => a.id === NORTH_HEIGHTS_DIANE_SEDAN)).toBe(true);
      expect(people.agents.filter(a => missionIds.has(a.id))).toHaveLength(4);
      expect(traffic.agents.some(a => a.id === NORTH_HEIGHTS_PLAYER_SEDAN)).toBe(!vehicles);
    },
  );

  it("keeps the dedicated sedan parked until driven and lets Diane route without a crowd", () => {
    const { traffic, people } = createActors(false, false);
    const progress = parseDianeProgress001(null);
    const mission = new DianeLevel001(people, traffic, NORTH_HEIGHTS_DIANE_SEDAN, progress, () => {}, false);
    const sedan = traffic.agents.find(a => a.id === NORTH_HEIGHTS_PLAYER_SEDAN)!;

    expect(mission.target.state).toBe("inside");
    expect(mission.officers.every(a => a.state === "inside")).toBe(true);
    const parkedAt = { x: sedan.x, z: sedan.z };
    traffic.step();
    expect(sedan).toMatchObject({ ...parkedAt, speed: 0 });

    traffic.configureStage6FreeDriving(() => true);
    traffic.beginManualDriving(sedan.id);
    traffic.setManualPedals(sedan.id, 1, 0);
    for (let i = 0; i < 20; i++) traffic.step();
    expect(traffic.manualSignedSpeed(sedan.id)).toBeGreaterThan(0);
    traffic.parkManualOffRoad(sedan.id);
    expect(traffic.isStage6FreeParked(sedan.id)).toBe(true);

    expect(mission.assign()).toBe(true);
    const ground = () => 0;
    const walking = { ...mission.start, y: .92, speed: 0, inCar: false };
    for (let i = 0; i < 80; i++) mission.tick(.05, walking, 0, ground);
    expect(mission.stage).toBe("follow");
    expect(mission.target.state).toBe("inside");
    for (let i = 0; i < 6000 && mission.stage === "follow"; i++) {
      traffic.step();
      const car = mission.car;
      mission.tick(.05, { x: car.x + 30, z: car.z, y: .92, inCar: true, speed: 0 }, 0, ground);
    }
    expect(mission.stage).toBe("observe");
    expect(mission.officers.every(a => a.state === "wait")).toBe(true);
    const reloadedActors = createActors(false, false);
    const reloaded = new DianeLevel001(reloadedActors.people, reloadedActors.traffic,
      NORTH_HEIGHTS_DIANE_SEDAN, readDianeProgress001(), () => {}, false);
    expect(reloaded.stage).toBe("observe");
    const observer = { x: reloaded.meeting.x - 10, z: reloaded.meeting.z, y: .92, inCar: false, speed: 0 };
    for (let i = 0; i < 1000 && reloaded.stage === "observe"; i++) {
      reloaded.tick(.05, observer, Math.PI / 2, ground);
    }
    expect(reloaded.stage).toBe("return");
    expect(reloaded.report()).toBe(true);
    expect(reloaded.stage).toBe("complete");
    expect(reloadedActors.people.agents.every(a => a.state === "inside")).toBe(true);
  });
});
