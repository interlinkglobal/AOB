import {describe,expect,it} from "vitest";
import {
  indexNorthHeightsCameraBlockers,resolveNorthHeightsThirdPersonCamera,
  type CameraBox,
} from "./third-person-camera-constraints";

describe("North Heights camera blocker index",()=>{
  const boxes:CameraBox[]=Array.from({length:169},(_,i)=>({
    x:(i%13-6)*43,y:9,z:(Math.floor(i/13)-6)*43,
    halfX:i%4===0?21:5,halfY:10,halfZ:i%7===0?30:6,
  }));
  const query=indexNorthHeightsCameraBlockers(boxes);
  const terrain=(x:number,z:number)=>Math.cos(x/31)+Math.sin(z/19);
  it("preserves full-scan camera results at negative coordinates and bucket seams",()=>{
    for(const x of [-241,-48.001,-48,-24,-.001,0,23.999,24,48,241]){
      for(const z of [-215,-24,0,24,86]){
        for(const distance of [3,4.5,8,99]){
          const actor={x,y:2,z};
          for(const yaw of [0,Math.PI/2,Math.PI,3*Math.PI/2]){
            const pitch=.15;
            expect(resolveNorthHeightsThirdPersonCamera(actor,yaw,pitch,distance,terrain,query(actor)))
              .toEqual(resolveNorthHeightsThirdPersonCamera(actor,yaw,pitch,distance,terrain,boxes));
          }
        }
      }
    }
  });
  it("keeps edge-touching wide blockers but excludes distant ones",()=>{
    const actor={x:24,z:-24};
    const wide:CameraBox={x:60,y:2,z:-24,halfX:27,halfY:5,halfZ:1};
    const far:CameraBox={...wide,x:1000};
    expect(indexNorthHeightsCameraBlockers([wide,far])(actor)).toEqual([wide]);
    expect(query(actor).length).toBeLessThan(boxes.length);
  });
});
