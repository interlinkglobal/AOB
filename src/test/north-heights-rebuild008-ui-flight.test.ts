import {describe,it,expect} from "vitest";
import {readFileSync} from "node:fs";
import {resolve} from "node:path";
const read=(path:string)=>readFileSync(resolve(process.cwd(),path),"utf8");
describe("NH-008 district UI parity and third-person flight",()=>{
  it("keeps North Heights readouts in the map without changing the shared settings frame",()=>{
    const route=read("src/routes/north-heights-preview.tsx");
    const session=read("src/ui/game-session.tsx");
    const hud=read("src/ui/hud/game-hud.tsx");
    expect(route).not.toContain("<GameHud snapshot={snapshot}");
    expect(route).toContain("<NorthHeightsExpandedMap");
    expect(route).toContain("live={mapTelemetry} details={mapDetails}");
    expect(route).not.toContain('className="poi010-camera-status');
    expect(route).toContain("<GTDSettingsOverlay");
    expect(session).toContain("<GTDSettingsOverlay");
    expect(session).toContain("<GTDSessionPauseActions");
    expect(route).toContain("<GTDSessionPauseActions");
    expect(hud).toContain("Current Meridian location");
    expect(route).not.toContain("nh-top-button");
  });
  it("keeps Reese grounded while Machine POV moves only the first-person camera",()=>{
    const engine=read("src/game/experiments/north-heights-city-8.ts");
    const route=read("src/routes/north-heights-preview.tsx");
    expect(engine).toContain("machineView=!machineView");
    expect(engine).toContain("camera.position.set(bounded.x,");
    expect(engine).toContain("setCameraAt(walk.physics.playerPosition())");
    expect(engine).toContain("moveMachineCameraTo(x,z)");
    expect(engine).toContain("resolveNorthHeightsThirdPersonCamera(");
    expect(engine).not.toContain("walk.physics.movePlayer({x:desired.x,y:desired.y,z:desired.z})");
    expect(engine).not.toContain("actor.updateControlledFlight(position,headingYaw,animation)");
    expect(route).toContain('data-testid="poi-machine-camera"');
    expect(route).toContain("onMachineTarget={(x,z)");
  });
  it("uses real park/concrete land-cover and sidewalks without the old paving seams",()=>{
    const world=read("src/game/experiments/north-heights-reconstruction-001.ts");
    const roads=read("src/game/experiments/north-heights-roads-003.ts");
    expect(world).toContain("createNorthHeightsBlockSurfaces008");
    // INT-independent accepted pavement texture: same coarse aggregate as road,
    // but warm-grey stone colour. It must not add an extra geometry seam.
    expect(world).toContain('["pavement","sidewalk-paving"]');
    expect(world).toContain('textureKind:key==="pavement"?"asphalt"');
    expect(world).toContain('color:key==="pavement"?"#a8a198"');
    expect(roads).toContain("curb:material.pavement");
    // VIS-027-001: the pavement has a genuine underside and sidewalls.
    // The old "no curb strip" assertion prohibited solid curb volume.
    expect(roads).toContain("runStrip(batch.curb");
    expect(roads).toContain("solidSide(wall");
    expect(roads).toContain("roundedJunctionPavement");
    expect(roads).toContain("curbFace(batch.curb");
  });
});
