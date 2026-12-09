import type {CameraBox} from "@/game/camera/third-person-camera-constraints";

type Point = {x:number;z:number};
type Point3 = Point & {y:number};
type Agent = Point3 & {id:string;kind:"pedestrian"|"vehicle";speedMps:number};
export type NorthHeightsMapTelemetry = {
  speedMps:number;
  location:string;
  vehicleName:string|null;
  view:(Point & {
    forwardX:number;forwardZ:number;maxRangeM:number;outline:readonly Point[];
  })|null;
  agents:readonly (Point & {id:string;kind:Agent["kind"];speedMps:number;visible:boolean})[];
  population:{pedestrians:number;vehicles:number};
};
const MAP_RANGE = 96;
const SAMPLES = 24;

/** Nearest hit along a segment. Uses the same conservative lot bounds as the camera. */
function clippedLength(from:Point3,direction:Point3,length:number,blockers:readonly CameraBox[]) {
  let result=length;
  for(const box of blockers){
    const min = {x:box.x-box.halfX,y:box.y-box.halfY,z:box.z-box.halfZ};
    const max = {x:box.x+box.halfX,y:box.y+box.halfY,z:box.z+box.halfZ};
    // Ignore the shell containing the camera (e.g. an elevator or balcony).
    // The map is an estimate, not a floor-specific interior visibility map.
    if(from.x>min.x&&from.x<max.x&&from.y>min.y&&from.y<max.y&&from.z>min.z&&from.z<max.z)continue;
    let enter=0,leave=result;
    for(const axis of ["x","y","z"] as const){
      const v=direction[axis],p=from[axis];
      if(Math.abs(v)<1e-8){
        if(p<min[axis]||p>max[axis]){enter=Infinity;break;}
        continue;
      }
      const a=(min[axis]-p)/v,b=(max[axis]-p)/v;
      enter=Math.max(enter,Math.min(a,b));leave=Math.min(leave,Math.max(a,b));
      if(enter>leave)break;
    }
    if(enter<=leave)result=enter;
  }
  return result;
}

export function northHeightsMapCoverage(
  player:Point,
  camera:Point3 & {direction:Point3;verticalFov:number;aspect:number},
  candidates:readonly Agent[],
  blockers:readonly CameraBox[],
): Pick<NorthHeightsMapTelemetry,"view"|"agents"> {
  const {direction}=camera;
  const nearbyBlockers=blockers.filter(box=>
    Math.abs(camera.x-box.x)<=MAP_RANGE+box.halfX&&Math.abs(camera.z-box.z)<=MAP_RANGE+box.halfZ);
  const horizontal=Math.hypot(direction.x,direction.z);
  const pitch=Math.atan2(direction.y,horizontal);
  const viewFov=Math.min(Math.PI-.02,Math.max(.02,camera.verticalFov));
  const halfHorizontal=Math.atan(Math.tan(viewFov/2)*Math.max(.05,camera.aspect));
  const yaw=Math.atan2(direction.x,direction.z);
  const points: Point[]=[{x:camera.x,z:camera.z}];
  // A nearly vertical view has no useful forward direction on a street map.
  if(horizontal>.02){
    for(let i=0;i<=SAMPLES;i++){
      const angle=yaw+(2*i/SAMPLES-1)*halfHorizontal;
      const ray={x:Math.sin(angle),y:Math.tan(pitch),z:Math.cos(angle)};
      const range=clippedLength(camera,ray,MAP_RANGE,nearbyBlockers);
      points.push({x:camera.x+ray.x*range,z:camera.z+ray.z*range});
    }
  }
  const agents:NorthHeightsMapTelemetry["agents"][number][]=[];
  for(const candidate of candidates){
    const dx=candidate.x-camera.x,dy=candidate.y-camera.y,dz=candidate.z-camera.z;
    const distance=Math.hypot(dx,dz);
    if(distance>MAP_RANGE&&Math.hypot(candidate.x-player.x,candidate.z-player.z)>MAP_RANGE)continue;
    // Camera basis gives perspective-frustum membership even when looking up/down.
    const forward=dx*direction.x+dy*direction.y+dz*direction.z;
    const right=dx*Math.cos(yaw)-dz*Math.sin(yaw);
    const up=dy*Math.cos(pitch)-(dx*Math.sin(yaw)+dz*Math.cos(yaw))*Math.sin(pitch);
    const inFrustum=forward>0&&Math.abs(right)<=forward*Math.tan(halfHorizontal)&&
      Math.abs(up)<=forward*Math.tan(viewFov/2);
    const visible=distance<=MAP_RANGE&&inFrustum&&
      clippedLength(camera,{x:dx,y:dy,z:dz},1,nearbyBlockers)>=1-.00001;
    const {id,x,z,speedMps,kind}=candidate;
    agents.push({id,x,z,speedMps,kind,visible});
  }
  return {
    view:horizontal>.02?{x:camera.x,z:camera.z,forwardX:direction.x/horizontal,
      forwardZ:direction.z/horizontal,maxRangeM:MAP_RANGE,outline:points}:null,
    agents,
  };
}
