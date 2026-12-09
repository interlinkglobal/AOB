import {describe,expect,it} from "vitest";
import {northHeightsMapCoverage} from "./north-heights-map-telemetry";

const camera={x:0,y:2,z:0,direction:{x:0,y:0,z:1},verticalFov:Math.PI/3,aspect:1};
const actor=(id:string,x:number,z:number,kind:"pedestrian"|"vehicle"="pedestrian")=>
  ({id,x,y:1,z,kind,speedMps:1.5});
const blocker={x:0,y:5,z:20,halfX:3,halfY:5,halfZ:2};

describe("North Heights live map coverage",()=>{
  it("shows in-frustum actors but does not label actors behind buildings as visible",()=>{
    const result=northHeightsMapCoverage(camera,camera,[
      actor("front",0,10),actor("blocked",0,35,"vehicle"),
      actor("through-gap",13,35,"vehicle"),actor("behind",0,-10),
    ],[blocker]);
    expect(result.agents.map(a=>[a.id,a.visible])).toEqual([
      ["front",true],["blocked",false],["through-gap",true],["behind",false],
    ]);
    expect(result.view?.outline[0]).toEqual({x:0,z:0});
    expect(result.view?.outline.some(p=>Math.abs(p.x)<.001&&Math.abs(p.z-18)<.001)).toBe(true);
  });

  it("uses the active camera, not player heading, and keeps the two locations independent",()=>{
    const player={x:-200,z:0};
    const east={...camera,x:10,direction:{x:1,y:0,z:0}};
    const result=northHeightsMapCoverage(player,east,[
      actor("near-player",-199,0),actor("ahead-of-camera",30,0),actor("far",190,200),
    ],[]);
    expect(result.view).toMatchObject({x:10,z:0,forwardX:1,forwardZ:0,maxRangeM:96});
    expect(result.agents.map(a=>[a.id,a.visible])).toEqual([["near-player",false],["ahead-of-camera",true]]);
    expect(player).toEqual({x:-200,z:0});
  });

  it("uses viewport aspect and pitch rather than guessing that any nearby actor is in view",()=>{
    const side=actor("side",16,20);
    const level=northHeightsMapCoverage(camera,camera,[side],[]);
    const wide=northHeightsMapCoverage(camera,{...camera,aspect:2},[side],[]);
    expect(level.agents[0]?.visible).toBe(false);
    expect(wide.agents[0]?.visible).toBe(true);
    const sky=northHeightsMapCoverage(camera,{...camera,direction:{x:0,y:1,z:0}},[side],[]);
    expect(sky.view).toBeNull();
    expect(sky.agents[0]?.visible).toBe(false);
  });
});
