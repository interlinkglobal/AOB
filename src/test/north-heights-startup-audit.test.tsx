// @vitest-environment jsdom
import {afterEach,describe,expect,it,vi} from "vitest";
import {cleanup,fireEvent,render,screen} from "@testing-library/react";
import {NullEngine,Scene} from "@babylonjs/core";
import {createReesePlayer001} from "@/game/character/reese-player-001";
import {NorthHeightsExpandedMap} from "@/ui/hud/north-heights-map-010";
import {RealLoadingLedger} from "@/lib/real-loading-ledger";
import {createNorthHeightsStartupReport,northHeightsStartupAuditEnabled} from "@/lib/north-heights-startup-audit";

afterEach(cleanup);
describe("North Heights opt-in startup breakdown",()=>{
  it("requires the exact opt-in flag and includes the revision without fabricating readiness",()=>{
    expect(northHeightsStartupAuditEnabled("?startupPerf=1")).toBe(true);
    expect(northHeightsStartupAuditEnabled("?worldPerf=1")).toBe(false);
    expect(northHeightsStartupAuditEnabled("?startupPerf=0")).toBe(false);
    const ledger=new RealLoadingLedger();
    ledger.start("nh:bootstrap","North Heights startup");
    expect(createNorthHeightsStartupReport(ledger.snapshot(),"audit-revision").northHeightsProfile)
      .toEqual({revision:"audit-revision",fileFormat:"north-heights-startup.v1",complete:false});
    ledger.finish("nh:bootstrap");
    const report=createNorthHeightsStartupReport(ledger.snapshot(),"audit-revision");
    expect(report.northHeightsProfile.complete).toBe(true);
    expect(report.rows[0]?.id).toBe("nh:bootstrap");
    ledger.dispose();
  });

  it("records a real Reese loader failure in the injected route ledger without swallowing it",async()=>{
    const engine=new NullEngine(),scene=new Scene(engine);
    const audit=new RealLoadingLedger();
    const actor=createReesePlayer001(scene,async()=>{throw Error("Test rig unavailable");},audit);
    try{
      await expect(actor.ready).rejects.toThrow("Test rig unavailable");
      expect(audit.snapshot().rows).toMatchObject([{
        id:"asset:decode:reese-player-001",state:"failed",error:"Test rig unavailable",
      }]);
    } finally {actor.dispose();audit.dispose();scene.dispose();engine.dispose();}
  });

  it("keeps the export inside the map and absent without the option",()=>{
    const position={x:0,z:0},onClose=vi.fn(),onStartupReport=vi.fn();
    const view=render(<NorthHeightsExpandedMap position={position} onClose={onClose}/>);
    expect(screen.queryByRole("button",{name:"Export startup JSON"})).toBeNull();
    view.rerender(<NorthHeightsExpandedMap position={position} onClose={onClose} onStartupReport={onStartupReport}/>);
    fireEvent.click(screen.getByRole("button",{name:"Export startup JSON"}));
    expect(onStartupReport).toHaveBeenCalledOnce();
    expect(onClose).not.toHaveBeenCalled();
  });
});
