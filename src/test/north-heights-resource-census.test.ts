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
