import {describe,it,expect} from "vitest";
import {planNorthHeightsBuildings} from "@/game/experiments/north-heights-building-plan";
import {createNorthHeightsPlayerStreaming,northHeightsStreamingIndex,northHeightsActivityCoverage} from "@/game/streaming/north-heights-player-streaming";
import {NH012TrafficSimulator} from "@/game/traffic/nh012-traffic-simulator";
import {NorthHeightsPedestrianSimulator001} from "@/game/experiments/north-heights-pedestrian-simulator-001";
import {FINCH_START_005} from "@/game/experiments/north-heights-finch-intro-005";
import {sedanFleetAudit009} from "@/game/traffic/nh009-sedan-only-policy";

describe("Operation Living Perimeter",()=>{
 const {lots,lotSpecs}=planNorthHeightsBuildings(),index=northHeightsStreamingIndex(lots);
 it("distinguishes spatial readiness, overlap ownership, and distant pins",()=>{
   const point={x:0,z:0};
   const empty=northHeightsActivityCoverage(index,new Set(),point,1);
   const full=northHeightsActivityCoverage(index,new Set(index.cells.keys()),point,2);
   expect(empty.cells.length).toBeLessThan(full.cells.length);
   expect(full.contains(point)).toBe(true);
   expect(full.contains({x:290,z:290})).toBe(false);
   expect(full.contains({x:320,z:0})).toBe(false);
   const roads=northHeightsActivityCoverage(northHeightsStreamingIndex([]),new Set(),point,1);
   expect(roads.contains(point,3)).toBe(true);
 });
 it("publishes readiness after geometry and retires before replacement",()=>{
   let phase="";
   const runtime=createNorthHeightsPlayerStreaming(index,()=>{expect(phase).toBe("retire");phase="apply";},[FINCH_START_005.buildingId],()=>{
     phase="retire";
   });
   runtime.update({x:0,z:0},true);
   expect(phase).toBe("apply");
   const first=runtime.coverage!;
   expect(first.contains({x:0,z:0})).toBe(true);
   runtime.update({x:250,z:250},true);
   expect(runtime.coverage!.revision).toBeGreaterThan(first.revision);
   expect(runtime.coverage!.contains({x:0,z:0})).toBe(false);
   expect(runtime.coverage!.contains({x:250,z:250},3)).toBe(true);
 });
 it("maintains bounded populations and no remote poses through a repeated multi-block route",()=>{
   const traffic=new NH012TrafficSimulator(62),people=new NorthHeightsPedestrianSimulator001(lotSpecs);
   traffic.enableLocalPopulation();people.enableLocalPopulation();
   let anchor:{x:number;z:number}={x:FINCH_START_005.spawn.x,z:FINCH_START_005.spawn.z};
   const stream=createNorthHeightsPlayerStreaming(index,()=>{},[FINCH_START_005.buildingId],next=>{
     traffic.retireOutside(next,anchor,null);people.retireOutside(next,anchor);
   });
   traffic.configureSolidTraffic((a,p)=>traffic.allowsAmbientPose(a,p,null));
   let maxCars=0,maxPeople=0,walked=0;
   for(let i=0;i<1600;i++){
     if(i===400)anchor={x:0,z:-128};
     if(i===800)anchor={x:-192,z:128};
     if(i===1200)anchor={x:FINCH_START_005.spawn.x,z:FINCH_START_005.spawn.z};
     stream.update(anchor);
     const ready=stream.coverage!;
     if(i%10===0){traffic.reconcileLocalPopulation(ready,anchor,null);people.reconcileLocalPopulation(ready,anchor);}
     traffic.step();people.step(.05);
     for(const a of traffic.agents)expect(ready.contains(a,Math.hypot(a.length,a.width)/2)).toBe(true);
     for(const a of people.agents)expect(ready.contains(a,.7)).toBe(true);
     expect(traffic.population+traffic.dormantCount).toBe(62);
     expect(people.population+people.dormantCount).toBe(60);
     sedanFleetAudit009(traffic.snapshot(),true);
     if(i%10===0)expect(traffic.validate()).toEqual([]);
     maxCars=Math.max(maxCars,traffic.population);maxPeople=Math.max(maxPeople,people.population);
     walked=Math.max(walked,people.agents.reduce((n,a)=>n+a.distanceTraveled,0));
   }
   expect(maxCars).toBeGreaterThan(0);expect(maxCars).toBeLessThan(31);
   expect(maxPeople).toBeGreaterThan(0);expect(maxPeople).toBeLessThan(30);
   expect(walked).toBeGreaterThan(0);
   expect(traffic.retirements).toBeGreaterThan(0);expect(people.retirements).toBeGreaterThan(0);
   console.info("LIVING-PERIMETER", {maxCars,maxPeople,walked,carAdmissions:traffic.admissions,carRetirements:traffic.retirements,pedAdmissions:people.admissions,pedRetirements:people.retirements});
 },30000);
 it("never retires the occupied Sedan and preserves stable IDs",()=>{
   const traffic=new NH012TrafficSimulator(62);traffic.enableLocalPopulation();
   const stream=createNorthHeightsPlayerStreaming(index,()=>{});
   stream.update({x:0,z:0},true);
   traffic.reconcileLocalPopulation(stream.coverage!,{x:0,z:0},null,62);
   const occupied=traffic.agents[0]!;
   expect(occupied).toBeDefined();
   stream.update({x:250,z:250},true);
   traffic.retireOutside(stream.coverage!,{x:250,z:250},occupied.id);
   expect(traffic.agents).toContain(occupied);
   expect(traffic.agents.filter(a=>a.id!==occupied.id).every(a=>stream.coverage!.contains(a))).toBe(true);
 });
});
