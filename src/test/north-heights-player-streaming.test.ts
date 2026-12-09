import {expect,it,vi} from "vitest";
import {Mesh,NullEngine,Scene} from "@babylonjs/core";
import {buildNorthHeightsReconstruction} from "../game/experiments/north-heights-reconstruction-001";
import {createNorthHeightsWalk005} from "../game/experiments/north-heights-physics-005";
import {createNorthHeightsPlayerStreaming,northHeightsStreamingIndex,northHeightsStreamingBounds,NORTH_HEIGHTS_STREAM_POLICY} from "../game/streaming/north-heights-player-streaming";
import {planNorthHeightsBuildings} from "../game/experiments/north-heights-building-plan";
import {planNorthHeightsResidency} from "../game/streaming/north-heights-residency";
import {FINCH_START_005} from "../game/experiments/north-heights-finch-intro-005";

it("loads every required owner before movement, limits optional work and does not thrash at a stationary player",()=>{
  const {lots}=planNorthHeightsBuildings(),index=northHeightsStreamingIndex(lots);
  let resident=new Set<string>();
  const apply=vi.fn((list:readonly (typeof lots)[number][])=>{
    resident=new Set(list.map(lot=>lot.id));
    expect(resident.size).toBe(list.length);
  });
  const runtime=createNorthHeightsPlayerStreaming(index,apply);
  const start=FINCH_START_005.spawn;
  runtime.update(start,true);
  const active=planNorthHeightsResidency(index,start,NORTH_HEIGHTS_STREAM_POLICY);
  const required=[...active].filter(([,tier])=>tier==="active").map(([id])=>id);
  expect(runtime.stats.cells).toBeLessThanOrEqual(required.length+1);
  for(const owner of required)for(const lot of index.cells.get(owner)!.owned)expect(resident.has(lot.id)).toBe(true);
  for(let i=0;i<8;i++)runtime.update(start);
  const calls=apply.mock.calls.length;
  for(let i=0;i<100;i++)runtime.update(start);
  expect(apply).toHaveBeenCalledTimes(calls);
  const old=[...resident];
  const destination={x:-280,z:270};
  runtime.update(destination,true);
  expect(old.some(id=>!resident.has(id))).toBe(true);
  const requiredAtDestination=planNorthHeightsResidency(index,destination,NORTH_HEIGHTS_STREAM_POLICY);
  for(const [id,tier] of requiredAtDestination)if(tier==="active")
    for(const lot of index.cells.get(id)!.owned)expect(resident.has(lot.id)).toBe(true);
});

for(const mobile of [false,true])it("allocates only local detailed geometry and colliders, preserves skyline and safely revisits: mobile="+mobile,async()=>{
  const context={fillRect(){},createLinearGradient(){return {addColorStop(){}}}};
  const canvas=vi.spyOn(HTMLCanvasElement.prototype,"getContext")
    .mockImplementation(()=>context as unknown as CanvasRenderingContext2D);
  const engine=new NullEngine(),scene=new Scene(engine),baselineScene=new Scene(engine);
  let walk:Awaited<ReturnType<typeof createNorthHeightsWalk005>>|undefined;
  let baseline:Awaited<ReturnType<typeof createNorthHeightsWalk005>>|undefined;
  try{
    const spawn=FINCH_START_005.spawn;
    const legacy=buildNorthHeightsReconstruction(baselineScene,mobile);
    const city=buildNorthHeightsReconstruction(scene,mobile,true);
    baseline=await createNorthHeightsWalk005(baselineScene,legacy.lotSpecs,spawn);
    walk=await createNorthHeightsWalk005(scene,city.lotSpecs,spawn,{streamBuildings:true});
    const index=northHeightsStreamingIndex(city.buildingLots);
    let residentIds=new Set<string>();
    const runtime=createNorthHeightsPlayerStreaming(index,lots=>{
      residentIds=new Set(lots.map(lot=>lot.id));
      walk!.setResidentBuildings(new Set(lots.map(lot=>lot.id)));
      city.setResidentBuildings(lots);
    },[FINCH_START_005.buildingId]);
    const settle=(p:{x:number;z:number})=>{runtime.update(p,true);for(let i=0;i<8;i++)runtime.update(p);};
    const counts=()=>({
      buildings:walk!.buildingCount,bodies:walk!.physics.world.bodies.len(),colliders:walk!.physics.world.colliders.len(),
      instances:city.instanceCount,meshes:scene.meshes.length,...city.buildingRenderStats,
    });
    settle(spawn);
    const initial=counts();
    const all={buildings:baseline.buildingCount,bodies:baseline.physics.world.bodies.len(),colliders:baseline.physics.world.colliders.len(),instances:legacy.instanceCount,meshes:baselineScene.meshes.length};
    expect(initial.buildings).toBeLessThan(all.buildings/2);
    expect(initial.instances).toBeLessThan(all.instances/2);
    expect(initial.colliders).toBeLessThan(all.colliders/2);
    expect(initial.proxyInstances).toBeGreaterThan(100);
    expect(initial.bodies).toBe(1+walk.surfaceCount+initial.buildings);
    const proxies=scene.meshes.filter((m):m is Mesh=>m instanceof Mesh&&m.name.startsWith("nh-proxy:"));
    expect(proxies.every(m=>m.thinInstanceCount>0)).toBe(true);
    const matrices=proxies.flatMap(mesh=>mesh.thinInstanceGetWorldMatrices());
    for(const lot of city.buildingLots){
      // Every nonresident lot has exactly one full-height mass at its
      // canonical position; no resident lot has a competing proxy mass.
      const matches=matrices.filter(m=>Math.abs(m.m[12]!-lot.x)<.001&&Math.abs(m.m[14]!-lot.z)<.001&&
        Math.abs(m.m[5]!-(lot.floors*lot.floorHeight+.8))<.001&&Math.abs(m.m[0]!-lot.width)<.001);
      expect(matches.length).toBe(residentIds.has(lot.id)?0:1);
    }
    // Exact character-controller parity on identical input/pose routes, including
    // a seam and teleports to a distant portion of the same district.
    for(const route of [
      {start:{x:0,z:-128},dir:{x:1,z:0}},
      {start:{x:-64,z:-130},dir:{x:0,z:1}},
      {start:{x:256,z:256},dir:{x:0,z:-1}},
      {start:{x:-256,z:-256},dir:{x:1,z:0}},
    ]){
      settle(route.start);walk.reset(route.start.x,route.start.z);baseline.reset(route.start.x,route.start.z);
      // Explicitly synchronize both broad phases after reset.
      walk.physics.commitSolidTrafficPositions();baseline.physics.commitSolidTrafficPositions();
      for(let step=0;step<360;step++){
        runtime.update(walk.physics.playerPosition());
        const input={...route.dir,speed:7.5,dt:1/60,jump:step===60};
        const a=walk.step(input),b=baseline.step(input);
        expect(a.grounded).toBe(b.grounded);
        expect(a.position.x).toBeCloseTo(b.position.x,3);
        expect(a.position.y).toBeCloseTo(b.position.y,3);
        expect(a.position.z).toBeCloseTo(b.position.z,3);
      }
    }
    // Identical settled footprint after far-away visits, no ghost bodies or meshes.
    settle({x:-290,z:290});settle(spawn);
    expect(counts()).toEqual(initial);
    console.info("NH-STREAMING-CENSUS",JSON.stringify({mobile,baseline:all,streamed:initial,transitions:runtime.stats.transitions}));
  }finally{walk?.dispose();baseline?.dispose();scene.dispose();baselineScene.dispose();engine.dispose();canvas.mockRestore();}
},60000);

it("contains actual visible geometry including podium and estate overhangs",()=>{
  const context={fillRect(){},createLinearGradient(){return {addColorStop(){}}}};
  const canvas=vi.spyOn(HTMLCanvasElement.prototype,"getContext")
    .mockImplementation(()=>context as unknown as CanvasRenderingContext2D);
  const engine=new NullEngine(),scene=new Scene(engine);
  try{
    const city=buildNorthHeightsReconstruction(scene,false,true);
    for(const lot of city.buildingLots){
      city.setResidentBuildings([lot]);
      const envelope=northHeightsStreamingBounds(lot);
      for(const mesh of scene.meshes){
        if(!(mesh instanceof Mesh)||!mesh.name.startsWith("nh-detail:"))continue;
        for(const matrix of mesh.thinInstanceGetWorldMatrices()){
          const m=matrix.m,dx=(Math.abs(m[0]!)+Math.abs(m[4]!)+Math.abs(m[8]!))/2,
            dz=(Math.abs(m[2]!)+Math.abs(m[6]!)+Math.abs(m[10]!))/2;
          expect(m[12]!-dx).toBeGreaterThanOrEqual(envelope.minX-.001);
          expect(m[12]!+dx).toBeLessThanOrEqual(envelope.maxX+.001);
          expect(m[14]!-dz).toBeGreaterThanOrEqual(envelope.minZ-.001);
          expect(m[14]!+dz).toBeLessThanOrEqual(envelope.maxZ+.001);
        }
      }
    }
  }finally{scene.dispose();engine.dispose();canvas.mockRestore();}
},30000);
