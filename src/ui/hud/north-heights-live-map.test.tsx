import {act,cleanup,fireEvent,render,screen,within} from "@testing-library/react";
import {afterEach,describe,expect,it,vi} from "vitest";
import type {NorthHeightsMapTelemetry} from "@/game/experiments/north-heights-map-telemetry";
import {NorthHeightsExpandedMap,NorthHeightsMiniMap} from "./north-heights-map-010";

const position={x:-8,z:20};
const live:NorthHeightsMapTelemetry={
  speedMps:-5,location:"Glass Exchange",vehicleName:"Sedan",
  view:{x:10,z:30,forwardX:1,forwardZ:0,maxRangeM:90,
    outline:[{x:10,z:30},{x:70,z:65},{x:60,z:2}]},
  agents:[
    {id:"a",kind:"pedestrian",x:30,z:35,speedMps:1,visible:true},
    {id:"b",kind:"vehicle",x:5,z:40,speedMps:3,visible:false},
  ],
  population:{pedestrians:60,vehicles:62},
};

afterEach(()=>{cleanup();vi.useRealTimers();});

describe("North Heights live map",()=>{
  it("keeps the camera estimate, character marker, and contact shapes distinct",()=>{
    const {container}=render(<NorthHeightsExpandedMap position={position} onClose={()=>{}} live={live}/>);
    const ring=screen.getByTestId("nh-map-view-perimeter");
    expect([ring.getAttribute("cx"),ring.getAttribute("cy"),ring.getAttribute("r")]).toEqual(["330","290","90"]);
    expect(screen.getByTestId("nh-map-view-outline").getAttribute("points")).toBe("330,290 390,255 380,318");
    expect(container.querySelector('circle[cx="312"][cy="300"][fill="#ffffff"]')).not.toBeNull();
    expect(container.querySelector('[data-map-agent="pedestrian"][data-in-view="true"] circle')).not.toBeNull();
    expect(container.querySelector('[data-map-agent="vehicle"][data-in-view="false"] rect')).not.toBeNull();
  });

  it("puts readable telemetry and optional controls in the expanded map, not the minimap button",()=>{
    const onExpand=vi.fn();
    render(<>
      <NorthHeightsMiniMap position={position} onExpand={onExpand} live={live}/>
      <NorthHeightsExpandedMap position={position} onClose={()=>{}} live={live}
        details={<button type="button">Map options</button>}/>
    </>);
    const mini=screen.getByRole("button",{name:"Expand North Heights map"});
    const map=screen.getByRole("dialog",{name:"North Heights 2D map"});
    expect(within(mini).queryByText(/Glass Exchange/i)).toBeNull();
    expect(within(map).getByText("Glass Exchange",{exact:true,selector:"span"})).toBeTruthy();
    expect(within(map).getByText("km/h").parentElement?.textContent).toBe("18 km/h");
    expect(within(map).getByText(/Pedestrians: 1 in view \(est\.\) · 1 nearby · 60 district/)).toBeTruthy();
    expect(within(map).getByText(/Cars: 0 in view \(est\.\) · 1 nearby · 62 district/)).toBeTruthy();
    expect(within(map).getByRole("button",{name:"Map options"})).toBeTruthy();
    fireEvent.click(mini);
    expect(onExpand).toHaveBeenCalledOnce();
  });

  it("keeps Finch navigation actionable and preserves the delayed close",()=>{
    vi.useFakeTimers();
    const onClose=vi.fn(),onMapCloseStart=vi.fn(),onFinchHQSelect=vi.fn(()=>true);
    render(<NorthHeightsExpandedMap position={position} onClose={onClose} live={live} vehicleOccupied
      onMapCloseStart={onMapCloseStart} onFinchHQSelect={onFinchHQSelect}/>);
    fireEvent.keyDown(screen.getByLabelText("Finch headquarters location"),{key:"Enter"});
    expect(onFinchHQSelect).toHaveBeenCalledOnce();
    expect(onMapCloseStart).toHaveBeenCalledOnce();
    expect(onClose).not.toHaveBeenCalled();
    act(()=>{vi.advanceTimersByTime(190);});
    expect(onClose).toHaveBeenCalledOnce();
  });
});
