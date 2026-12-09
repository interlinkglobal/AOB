/**
 * NH-REBUILD-005: Actual Rapier terrain/street/sidewalk + building collision.
 * Separate from South Ward's runtime; uses its accepted MeridianPhysics
 * controller and kinematic capsule, not Babylon mesh collision flags.
 */
import RAPIER from "@dimforge/rapier3d-compat";
import { Mesh, Scene, VertexBuffer } from "@babylonjs/core";
import { MeridianPhysics } from "@/game/physics/rapier-world";
import type { BuildingSpec } from "@/game/world-generation/schema";
import { northHeightsGround } from "./north-heights-reconstruction-001";
import {finchFloorRing004} from "./north-heights-finch-elevator-structure-004";
import {northHeightsBuildingShaft019} from "./north-heights-building-lift-plan-019";

export interface NorthHeightsWalk005 {
  readonly physics: MeridianPhysics;
  readonly buildingCount: number;
  readonly surfaceCount: number;
  step(input:{x:number;z:number;speed:number;dt:number;jump:boolean}):{
    position:{x:number;y:number;z:number};
    grounded:boolean;
    speed:number;
    verticalVelocity:number;
  };
  reset(x:number,z:number):void;
  setResidentBuildings(ids:ReadonlySet<string>):void;
  dispose():void;
}
export function northHeightsBuildingCollision005(lots:readonly BuildingSpec[]){
  return lots.map(lot=>{
    const w=lot.overrides?.width??12;
    const d=lot.overrides?.depth??12;
    const floors=lot.overrides?.floors??4;
    const floorHeight=lot.overrides?.floorHeight??3.1;
    const height=Math.max(2,floors*floorHeight);
    const x=lot.position.x,z=lot.position.z,y=northHeightsGround(x,z);
    return {id:lot.id,
      position:{x,y:y+height/2+.8,z},
      halfExtents:{x:Math.max(1,w/2),y:height/2,z:Math.max(1,d/2)},
      yaw:lot.yawRadians??0,
    };
  });
}

/** A single Rapier trimesh per independently owned visible ground layer. */
export async function createNorthHeightsWalk005(
  scene:Scene,lots:readonly BuildingSpec[],spawn:{x:number;z:number},
  options:{groupedBuildingBodies?:boolean;streamBuildings?:boolean}={},
):Promise<NorthHeightsWalk005>{
  const physics=await MeridianPhysics.create();
  const handles:{dispose:()=>void}[]=[];
  let surfaceCount=0;
  const resident=new Map<string,{dispose:()=>void}[]>();
  const specs=new Map(lots.map(lot=>[lot.id,lot]));
  const clearBuildings=()=>{for(const resources of resident.values())for(const h of resources.reverse())h.dispose();resident.clear();};
  let verticalVelocity=0, grounded=false, jumpHeld=false, disposed=false;
  const addSurface=(name:string)=>{
    const mesh=scene.getMeshByName(name);
    if(!(mesh instanceof Mesh))throw Error("NH-005 physical surface missing: "+name);
    // These generated meshes are already in world coordinates with unit
    // transforms. Collision exactly matches the triangles visible on screen.
    const coords=mesh.getVerticesData(VertexBuffer.PositionKind);
    const inds=mesh.getIndices();
    if(!coords?.length||!inds?.length)throw Error("NH-005 surface empty: "+name);
    const vertices=new Float32Array(coords);
    const triangles=new Uint32Array(inds);
    const body=physics.world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
    try {
      physics.world.createCollider(RAPIER.ColliderDesc.trimesh(vertices,triangles),body);
    } catch(error){physics.world.removeRigidBody(body);throw error;}
    handles.push({dispose:()=>physics.world.removeRigidBody(body)});
    surfaceCount++;
  };
  try {
    addSurface("nh-ridge-terrain");
    addSurface("nh003-road:asphalt");
    addSurface("nh003-road:pavement");
    // New park lawns and building-lot concrete become real walkable surfaces.
    // Legacy NH-005 isolated tests omit them; they are optional at that level.
    for(const block of ["nh008-block:grass","nh008-block:concrete"]){
      if(scene.getMeshByName(block))addSurface(block);
    }
    // Painted crossings have no independent collision surface. Curbs are
    // <=0.205m and covered by the existing Rapier 0.28m autostep.
    // NH-010: the original one-solid-box collider blocked the door AND every
    // room. Use physical wall segments with a +Z opening plus pure-white
    // supporting floor slabs. Keep complete building footprints vehicle-only.
    const loadBuilding=(lot:BuildingSpec)=>{
      const owned:{dispose:()=>void}[]=[];
      try {
      const w=lot.overrides?.width??12,d=lot.overrides?.depth??12;
      const floors=lot.overrides?.floors??4,fh=lot.overrides?.floorHeight??3.1;
      const h=Math.max(2,floors*fh);
      const x=lot.position.x,z=lot.position.z,y=northHeightsGround(x,z)+.8;
      // Visual facades start 0.8m above terrain, but the walkable ground
      // floor is only 0.27m above terrain. Extend the closed physical shell
      // down so a person cannot walk beneath the window glazing.
      const shellBase=y-.62,shellH=h+.62;
      const t=.22;
      // One disposable fixed body owns this lot's existing shapes. The body
      // stays at the origin, so each collider still uses its exact world pose.
      const yaw=lot.yawRadians??0;
      const rotation={x:0,y:Math.sin(yaw/2),z:0,w:Math.cos(yaw/2)};
      const buildingBody=options.groupedBuildingBodies!==false
        ?physics.world.createRigidBody(RAPIER.RigidBodyDesc.fixed()):null;
      if(buildingBody)owned.push({dispose:()=>physics.world.removeRigidBody(buildingBody)});
      const wall=(px:number,py:number,pz:number,hw:number,hh:number,hd:number)=>{
        if(hw<=0||hh<=0||hd<=0)return;
        if(buildingBody)physics.world.createCollider(
          RAPIER.ColliderDesc.cuboid(hw,hh,hd).setTranslation(px,py,pz).setRotation(rotation),
          buildingBody,
        );
        else owned.push(physics.addStaticBox({x:px,y:py,z:pz},{x:hw,y:hh,z:hd},yaw));
      };
      // Four continuous walls. The +Z facade is physically closed to match
      // the uninterrupted window glazing; no pedestrian opening is retained.
      wall(x,shellBase+shellH/2,z-d/2,w/2,shellH/2,t/2);
      wall(x-w/2,shellBase+shellH/2,z,t/2,shellH/2,d/2);
      wall(x+w/2,shellBase+shellH/2,z,t/2,shellH/2,d/2);
      wall(x,shellBase+shellH/2,z+d/2,w/2,shellH/2,t/2);
      // The 0.27m-high white floor can be reached via Rapier 0.28m step.
      wall(x,y-.58,z,(w-.6)/2,.05,(d-.6)/2);
      const shaft=northHeightsBuildingShaft019(lot);
      if(shaft&&!shaft.finch){
       const h=shaft.topFloorOffset-shaft.bottomFloorOffset+fh-.12;
       const cy=northHeightsGround(x,z)+shaft.bottomFloorOffset+h/2;
       // Side/back Rapier walls match the visible glass enclosure.
       wall(shaft.x-shaft.halfX,cy,shaft.z,.055,h/2,shaft.halfZ);
       wall(shaft.x+shaft.halfX,cy,shaft.z,.055,h/2,shaft.halfZ);
       wall(shaft.x,cy,shaft.z-shaft.halfZ,shaft.halfX,h/2,.055);
      }
      for(let f=1;f<floors;f++){
        if(shaft){
          for(const part of finchFloorRing004(x,z,w-.6,d-.6,shaft))
            wall(part.x,y+f*fh,part.z,part.width/2,.07,part.depth/2);
        }else wall(x,y+f*fh,z,(w-.6)/2,.07,(d-.6)/2);
      }
      wall(x,y+h-.12,z,(w-.6)/2,.12,(d-.6)/2);
      resident.set(lot.id,owned);
      } catch(error){for(const h of owned.reverse())h.dispose();throw error;}
    };
    // Vehicle footprint metadata is immutable and cheap; keep it global so
    // remote logical cars retain identical routing and swept obstacle tests.
    for(const lot of lots)handles.push(physics.addVehiclePlanarBarrier({
      x:lot.position.x,z:lot.position.z,halfX:(lot.overrides?.width??12)/2+.25,
      halfZ:(lot.overrides?.depth??12)/2+.25,yaw:lot.yawRadians??0,
    }));
    const setResidentBuildings=(ids:ReadonlySet<string>)=>{
      if(disposed)throw Error("NH-005: residency after disposal");
      for(const id of ids)if(!specs.has(id))throw Error("Unknown North Heights building "+id);
      let changed=false;
      const added:string[]=[];
      try {
        for(const id of ids)if(!resident.has(id)){loadBuilding(specs.get(id)!);added.push(id);changed=true;}
      }catch(error){
        for(const id of added){for(const h of resident.get(id)!.reverse())h.dispose();resident.delete(id);}
        throw error;
      }
      for(const [id,owned] of resident)if(!ids.has(id)){
        for(const h of owned.reverse())h.dispose();resident.delete(id);changed=true;
      }
      // Newly inserted shapes must enter the broad phase BEFORE character
      // queries, not only at the end of the movement step.
      if(changed)physics.commitSolidTrafficPositions();
    };
    if(!options.streamBuildings)for(const lot of lots)loadBuilding(lot);
    const reset=(x:number,z:number)=>{
      verticalVelocity=0;grounded=false;jumpHeld=false;
      // The shared capsule uses a centre 0.92 m above foot position.
      physics.setPlayerPosition({x,y:northHeightsGround(x,z)+.075+.92+.18,z});
    };
    reset(spawn.x,spawn.z);
    return {
      physics,get buildingCount(){return resident.size;},surfaceCount,setResidentBuildings,
      reset,
      step(input){
        if(disposed)throw Error("NH-005: physics stepped after disposal");
        const dt=Math.min(1/30,Math.max(0,input.dt));
        const planar=Math.hypot(input.x,input.z);
        const speed=input.speed;
        const factor=planar>1?1/planar:1;
        if(input.jump && !jumpHeld && grounded){
          verticalVelocity=5.2;
          grounded=false;
        }
        jumpHeld=input.jump;
        verticalVelocity=Math.max(-30,verticalVelocity-9.81*dt);
        const result=physics.movePlayer({
          x:input.x*factor*speed*dt,
          y:verticalVelocity*dt,
          z:input.z*factor*speed*dt,
        });
        grounded=result.grounded;
        if(grounded&&verticalVelocity<0)verticalVelocity=0;
        const actual=Math.hypot(result.movement.x,result.movement.z)/Math.max(.001,dt);
        return {position:physics.playerPosition(),grounded,speed:actual,verticalVelocity};
      },
      dispose(){
        if(disposed)return;
        disposed=true;
        clearBuildings();
        for(const handle of handles.reverse())handle.dispose();
        physics.destroy();
      },
    };
  } catch(error){
    clearBuildings();
    for(const handle of handles.reverse())handle.dispose();
    physics.destroy();
    throw error;
  }
}
