/** Headless workload counts only; never use this test as a rendering benchmark. */
import {expect,it,vi} from "vitest";
import {Mesh,NullEngine,Scene} from "@babylonjs/core";
import {buildNorthHeightsReconstruction} from "../game/experiments/north-heights-reconstruction-001";
import {createNorthHeightsWalk005} from "../game/experiments/north-heights-physics-005";

for (const mobile of [false,true]) {
  it("counts the initial district resources without GPU timings: mobile="+mobile,async()=>{
    const context={fillRect(){},createLinearGradient(){return {addColorStop(){}}}};
    const canvas=vi.spyOn(HTMLCanvasElement.prototype,"getContext")
      .mockImplementation(()=>context as unknown as CanvasRenderingContext2D);
    const engine=new NullEngine(),scene=new Scene(engine);
    let walk:Awaited<ReturnType<typeof createNorthHeightsWalk005>>|undefined;
    try {
      const plan=buildNorthHeightsReconstruction(scene,mobile);
      walk=await createNorthHeightsWalk005(scene,plan.lotSpecs,{x:-30,z:-35});
      const counts={
        mobile,buildings:plan.count,meshes:scene.meshes.length,plannedTrees:plan.treeLocations.length,
        staticThinInstances:scene.meshes.reduce((sum,mesh)=>sum+(mesh instanceof Mesh?mesh.thinInstanceCount:0),0),
        physicsBodies:walk.physics.world.bodies.len(),colliders:walk.physics.world.colliders.len(),
        walkableSurfaces:walk.surfaceCount,
      };
      expect(counts.buildings).toBe(142);
      expect(counts.walkableSurfaces).toBe(5);
      expect(counts.staticThinInstances).toBe(plan.instanceCount);
      console.info("NH-RESOURCE-CENSUS",JSON.stringify(counts));
    } finally {walk?.dispose();scene.dispose();engine.dispose();canvas.mockRestore();}
  },20000);
}

it("groups the static building bodies without moving the colliders or changing sampled walking",async()=>{
  const context={fillRect(){},createLinearGradient(){return {addColorStop(){}}}};
  const canvas=vi.spyOn(HTMLCanvasElement.prototype,"getContext")
    .mockImplementation(()=>context as unknown as CanvasRenderingContext2D);
  const engine=new NullEngine(),scene=new Scene(engine);
  let legacy:Awaited<ReturnType<typeof createNorthHeightsWalk005>>|undefined;
  let grouped:Awaited<ReturnType<typeof createNorthHeightsWalk005>>|undefined;
  try {
    const plan=buildNorthHeightsReconstruction(scene,false);
    const spawn={x:-30,z:-35};
    legacy=await createNorthHeightsWalk005(scene,plan.lotSpecs,spawn,{groupedBuildingBodies:false});
    grouped=await createNorthHeightsWalk005(scene,plan.lotSpecs,spawn);
    const colliderRecords=(walk:NonNullable<typeof grouped>)=>{
      const out:unknown[]=[];
      walk.physics.world.forEachCollider(collider=>{
        const shape=collider.shape;
        out.push({
          type:collider.shapeType(),position:collider.translation(),rotation:collider.rotation(),
          geometry:"halfExtents" in shape?shape.halfExtents:undefined,
          friction:collider.friction(),sensor:collider.isSensor(),
          collisionGroups:collider.collisionGroups(),
        });
      });
      return out;
    };
    expect(grouped.physics.world.bodies.len()).toBe(1+grouped.surfaceCount+plan.count);
    expect(grouped.physics.world.bodies.len()).toBeLessThan(legacy.physics.world.bodies.len());
    expect(colliderRecords(grouped)).toEqual(colliderRecords(legacy));

    const routes=[
      {start:{x:-30,z:-35},direction:{x:1,z:0}},
      {start:{x:0,z:-94},direction:{x:1,z:0}},
      {start:{x:46,z:-128},direction:{x:0,z:1}},
      {start:{x:3,z:90},direction:{x:0,z:1}},
    ];
    for(const route of routes){
      grouped.reset(route.start.x,route.start.z);
      legacy.reset(route.start.x,route.start.z);
      for(let step=0;step<120;step++){
        const input={...route.direction,speed:5,dt:1/60,jump:step===60};
        expect(grouped.step(input)).toEqual(legacy.step(input));
      }
    }
  } finally {grouped?.dispose();legacy?.dispose();scene.dispose();engine.dispose();canvas.mockRestore();}
},20000);
