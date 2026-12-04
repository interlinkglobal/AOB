import type {NH012TrafficSimulator} from "@/game/traffic/nh012-traffic-simulator";
import {dianeRoadStop008} from "./level001-diane-road-008";

export interface NorthHeightsAmbientTraffic {
  vehicles: boolean;
  pedestrians: boolean;
}

/** Read at district startup. Each ambient population can be restored independently. */
export const NORTH_HEIGHTS_AMBIENT_TRAFFIC: Readonly<NorthHeightsAmbientTraffic> = {
  vehicles: false,
  pedestrians: false,
};

export const NORTH_HEIGHTS_PLAYER_SEDAN = "NH:PLAYER-SEDAN";
export const NORTH_HEIGHTS_DIANE_SEDAN = "NH:DIANE-SEDAN";

/** Attach stable gameplay identities before the renderer and physics register the fleet. */
export function registerNorthHeightsRetainedVehicles(
  traffic:NH012TrafficSimulator,ambientVehicles:boolean,spawn:{x:number;z:number},
):void {
  const missionIndex=traffic.agents.length-1;
  const missionCar=traffic.agents[missionIndex];
  if(!missionCar)throw Error("North Heights requires a mission sedan");
  traffic.agents[missionIndex]={...missionCar,id:NORTH_HEIGHTS_DIANE_SEDAN};
  if(ambientVehicles)return;

  const playerCar=traffic.agents[0];
  if(!playerCar||missionIndex===0)throw Error("North Heights requires a separate player sedan");
  traffic.agents[0]={...playerCar,id:NORTH_HEIGHTS_PLAYER_SEDAN};
  traffic.parkDianeVehicle001(NORTH_HEIGHTS_PLAYER_SEDAN,dianeRoadStop008(traffic.graph,spawn));
}
