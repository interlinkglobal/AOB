import {expect,it,vi} from "vitest";
import {NullEngine,Scene} from "@babylonjs/core";
import {indexNorthHeightsBuildingCells, NORTH_HEIGHTS_EXTENT, planNorthHeightsBuildings,
  type NorthHeightsBuildingBounds} from "../game/experiments/north-heights-building-plan";
import {buildNorthHeightsReconstruction} from "../game/experiments/north-heights-reconstruction-001";
import {northHeightsStreamingBounds} from "../game/streaming/north-heights-player-streaming";
import {createNorthHeightsWalk005} from "../game/experiments/north-heights-physics-005";

it("indexes every fixed building collider across cell seams without moving ownership",async()=>{
  const context={fillRect(){},createLinearGradient(){return {addColorStop(){}}}};
  const canvas=vi.spyOn(HTMLCanvasElement.prototype,"getContext")
    .mockImplementation(()=>context as unknown as CanvasRenderingContext2D);
  const engine=new NullEngine(),scene=new Scene(engine);
  let walk:Awaited<ReturnType<typeof createNorthHeightsWalk005>>|undefined;
  try {
    const {lotSpecs}=buildNorthHeightsReconstruction(scene,false);
    const {lots}=planNorthHeightsBuildings();
    walk=await createNorthHeightsWalk005(scene,lotSpecs,{x:-30,z:-35});
    const firstWallKey=(x:number,z:number)=>Math.fround(x)+":"+Math.fround(z);
    const lotByFirstWall=new Map(lotSpecs.map(lot=>[
      firstWallKey(lot.position.x,lot.position.z-(lot.overrides?.depth??12)/2),lot.id,
    ]));
    expect(lotByFirstWall.size).toBe(lots.length);
    const footprints=new Map<string,NorthHeightsBuildingBounds>();
    let shapes=0;
    walk.physics.world.forEachRigidBody(body=>{
      // Every district building has multiple fixed cuboids. The capsule and
      // five independently owned ground meshes are not building resources.
      if(!body.isFixed()||body.numColliders()<2)return;
      const first=body.collider(0).translation();
      const id=lotByFirstWall.get(firstWallKey(first.x,first.z));
      if(!id||footprints.has(id))throw Error("Unmatched North Heights building body");
      const bounds={minX:Infinity,maxX:-Infinity,minZ:Infinity,maxZ:-Infinity};
      for(let i=0;i<body.numColliders();i++){
        const collider=body.collider(i);
        const p=collider.translation(),q=collider.rotation(),half=collider.halfExtents();
        if(!half)throw Error("Non-cuboid building collider: "+id);
        // This district's boxes only rotate around the vertical axis.
        expect([q.x,q.z]).toEqual([0,0]);
        const c=Math.abs(1-2*q.y*q.y),s=Math.abs(2*q.y*q.w);
        const dx=c*half.x+s*half.z,dz=s*half.x+c*half.z;
        bounds.minX=Math.min(bounds.minX,p.x-dx);bounds.maxX=Math.max(bounds.maxX,p.x+dx);
        bounds.minZ=Math.min(bounds.minZ,p.z-dz);bounds.maxZ=Math.max(bounds.maxZ,p.z+dz);
        shapes++;
      }
      footprints.set(id,bounds);
    });
    expect(footprints.size).toBe(lots.length);
    // The actual runtime envelope must contain every measured cuboid, not
    // merely the nominal authored footprint.
    for(const lot of lots){
      const envelope=northHeightsStreamingBounds(lot), measured=footprints.get(lot.id)!;
      expect(envelope.minX).toBeLessThanOrEqual(measured.minX);
      expect(envelope.maxX).toBeGreaterThanOrEqual(measured.maxX);
      expect(envelope.minZ).toBeLessThanOrEqual(measured.minZ);
      expect(envelope.maxZ).toBeGreaterThanOrEqual(measured.maxZ);
    }
    expect(shapes).toBe(walk.physics.world.colliders.len()-walk.surfaceCount-1);
    const census=[];
    for(const cellSize of [64,32,16]){
      const nominal=indexNorthHeightsBuildingCells(lots,cellSize);
      const expanded=indexNorthHeightsBuildingCells(lots,cellSize,footprints);
      expect(expanded.ownerById).toEqual(nominal.ownerById);
      let missed=0;
      for(const [id,b] of footprints){
        const cell=(p:number)=>Math.floor((p+NORTH_HEIGHTS_EXTENT)/cellSize);
        for(let z=cell(b.minZ);z<=cell(b.maxZ);z++){
          for(let x=cell(b.minX);x<=cell(b.maxX);x++){
            const key=x+":"+z;
            const has=(index:typeof expanded)=>{
              const bucket=index.cells.get(key);
              return !!bucket&&(bucket.owned.some(l=>l.id===id)||bucket.overlaps.some(l=>l.id===id));
            };
            if(!has(nominal))missed++;
            if(!has(expanded))throw Error("Unindexed North Heights collision: "+id+" @ "+key);
          }
        }
      }
      census.push({cellSize,authoredFootprintMisses:missed});
    }
    console.info("NH-COLLISION-CELL-COVERAGE",JSON.stringify({lots:lots.length,shapes,census}));
  } finally {walk?.dispose();scene.dispose();engine.dispose();canvas.mockRestore();}
},20000);
