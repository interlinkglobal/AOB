import type {AuditSnapshot,RealLoadingLedger} from "./real-loading-ledger";

export type NorthHeightsStartupAudit=Pick<RealLoadingLedger,"start"|"finish"|"fail"|"measureAsync">;

export function northHeightsStartupAuditEnabled(search:string):boolean{
  return new URLSearchParams(search).get("startupPerf")==="1";
}

export function createNorthHeightsStartupReport(snapshot:AuditSnapshot,release:string){
  return {
    ...snapshot,
    northHeightsProfile:{
      revision:release,
      fileFormat:"north-heights-startup.v1",
      complete:snapshot.rows.some(row=>row.id==="nh:bootstrap"&&row.state==="loaded"),
    },
  };
}
