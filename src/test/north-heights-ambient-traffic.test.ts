import {describe,expect,it} from "vitest";
import {readFileSync} from "node:fs";
import {northHeightsTrafficFeatures} from "@/game/experiments/north-heights-ambient-traffic";

describe("North Heights Living Perimeter",()=>{
  it("restores ambient vehicles and pedestrians but never story systems",()=>{
    expect(northHeightsTrafficFeatures()).toEqual({
      vehicles:true,pedestrians:true,finch:false,dianeMission:false,
    });
  });

  it.each([[false,false],[true,false],[false,true],[true,true]])(
    "restores vehicles (%s) and pedestrians (%s) independently",
    (vehicles,pedestrians)=>{
      expect(northHeightsTrafficFeatures({vehicles,pedestrians})).toEqual({
        vehicles,pedestrians,finch:false,dianeMission:false,
      });
    },
  );

  it("gates vehicle creation, pedestrian rendering and scripted human asset loads at startup",()=>{
    const city=readFileSync("src/game/experiments/north-heights-city-8.ts","utf8");
    expect(city).toMatch(/if\(trafficFeatures\.vehicles\)\{[\s\S]*?new NH012TrafficSimulator/);
    expect(city).toMatch(/if\(trafficFeatures\.pedestrians\)\{[\s\S]*?new NorthHeightsPedestrianSimulator001/);
    expect(city).toContain("if(!trafficFeatures.pedestrians||pedestrianLoading||pedestrianCharacters)return");
    expect(city).toContain("if(trafficFeatures.finch)void finchSuite?.loadFinch()");
    expect(city).toContain("if(trafficFeatures.dianeMission&&traffic&&pedestrians)");
  });
});
