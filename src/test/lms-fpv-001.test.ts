import {describe,it,expect} from "vitest";
import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {Matrix,Vector3} from "@babylonjs/core";
import {defaults} from "../ui/menus/settings-state";
import {reeseFirstPersonWeaponPose001,solveReeseWeaponMountRotation001} from "../game/weapons/gun-runtime-001";
import {northHeightsPointerPitchDelta} from "../game/input/north-heights-pointer-look";

const read=(path:string)=>readFileSync(resolve(process.cwd(),path),"utf8");

describe("LMS-FPV-002 unified first-/third-person aiming",()=>{
 it("keeps third person as the default and normalizes absent saved preferences off",()=>{
  expect(defaults.firstPersonShooting).toBe(false);
  const settings=read("src/ui/menus/settings-state.ts");
  expect(settings).toContain("firstPersonShooting: stored.firstPersonShooting === true");
 });
 it("retains the existing camera preference and camera toggle",()=>{
  const editor=read("src/ui/menus/settings-editor.tsx");
  const route=read("src/routes/north-heights-preview.tsx");
  expect(editor).toContain('toggle("firstPersonShooting", "First-person shooting view")');
  expect(route).toContain('data-testid="lms-first-person-toggle"');
  expect(route).toContain("setAimGuideActive(false);const next={...settings,firstPersonShooting:!settings.firstPersonShooting}");
 });
 it("seeds first-person from character heading and restores the saved orbit",()=>{
  const runtime=read("src/game/experiments/north-heights-city-8.ts");
  expect(runtime).toContain("savedFirstPersonOrbit={yaw,pitch}");
  expect(runtime).toContain("yaw=headingYaw");
  expect(runtime).toContain("headingYaw=yaw");
  expect(runtime).toContain("yaw=savedFirstPersonOrbit.yaw");
  expect(runtime).toContain("pitch=savedFirstPersonOrbit.pitch");
  expect(runtime).toContain("actor.updateControlled(last,(firstPersonCameraActive||reeseAiming)?yaw:headingYaw");
  expect(runtime).toContain("actor?.setAimDirection(yaw,pitch)");
 });
 it("keeps the Reese skeleton and hides the original pistol when its viewmodel is mounted",()=>{
  const player=read("src/game/character/reese-player-001.ts");
  const weapons=read("src/game/weapons/gun-runtime-001.ts");
  expect(player).toContain("firstPersonHiddenMeshes");
  expect(player).toContain("weaponMount.attachToBone(rightHand,referenceMesh)");
  expect(player).toContain('root?.setEnabled(handItem==="gun"&&selectedWeapon===id&&controlled&&!hiddenDriving&&!(id==="p19"&&p19Mounted))');
  expect(player).toContain("solveReeseWeaponGripOffset001");
  expect(player).not.toContain("MeshBuilder.CreateCapsule");
  expect(player).toContain("root.parent=firstPersonMount");
  expect(player).toContain("root.parent=weaponMount");
  expect(weapons).toContain("gripL: gripL ? [...gripL] : null");
 });
 it("frames the complete weapon as a camera-relative first-person viewmodel",()=>{
  const player=read("src/game/character/reese-player-001.ts");
  const weapons=read("src/game/weapons/gun-runtime-001.ts");
  expect(player).toContain("new TransformNode(\"reese001-first-person-viewmodel\",scene)");
  expect(player).toContain("firstPersonMount.parent=camera");
  expect(player).toContain("root.parent=firstPersonMount");
  expect(player).toContain("root.parent=weaponMount");
  expect(player).toContain("if(firstPersonActive||handItem!==\"gun\"");
  expect(player).toContain("const alpha=1-Math.exp(-Math.max(0,dt)*14)");
  expect(player).toContain(":firstPersonActive");
  expect(player).toContain(":lowCrouch");
  expect(player).toContain(":firstPersonReadyGroup()");
  expect(player).not.toContain("groups.rifleFirstPersonWalkReady)??groups.rifleFirstPersonReady??groups.rifleWalk");
  expect(player).toContain("groups.rifleReadyAim??groups.rifleFirstPersonReady??weaponAimGroup()");
  expect(weapons).toContain("reeseFirstPersonWeaponPose001");
  const ready=reeseFirstPersonWeaponPose001("m4a1",false);
  const ads=reeseFirstPersonWeaponPose001("m4a1",true);
  expect(ready.position[0]).toBeGreaterThan(0);
  expect(ready.position[1]).toBeLessThan(0);
  expect(ready.position[2]).toBeGreaterThan(ads.position[2]);
  expect(ads.position[0]).toBe(0);
  expect(ads.position[1]).toBeCloseTo(-.142);
  expect(ads.rotationY).toBeCloseTo(Math.PI);
  for(const id of ["m4a1","mpx9"] as const){
   const hip=reeseFirstPersonWeaponPose001(id,false);
   const aim=reeseFirstPersonWeaponPose001(id,true);
   expect(hip.position[0]).toBeGreaterThan(0);
   expect(aim.position[0]).toBe(0);
   expect(aim.rotationY).toBeCloseTo(Math.PI);
  }
 });
 it("uses one aim state and camera basis for both camera modes",()=>{
  const player=read("src/game/character/reese-player-001.ts");
  const runtime=read("src/game/experiments/north-heights-city-8.ts");
  const route=read("src/routes/north-heights-preview.tsx");
  expect(player).toContain("setAiming(enabled:boolean)");
  expect(player).toContain("setAimDirection(yaw:number,pitch:number)");
  expect(player).toContain("aimDirection.set(sy*cp,sp,cy*cp).normalize()");
  expect(player).toContain("aimUp.set(-sy*sp,cp,-cy*sp).normalize()");
  expect(player).toContain("weaponForward.copyFrom(aimDirection)");
  expect(player).toContain("weaponUp.copyFrom(aimUp)");
  expect(player).toContain("aiming&&!currentRunning");
  expect(runtime).toContain("setReeseAiming(active){");
  expect(route).toContain("aimGuideAvailable=settings.enableCharacter&&heldItem!==\"hand\"");
  expect(route).not.toContain("firstPersonAvailable=settings.firstPersonShooting");
  expect(route).toContain("onClick={()=>setAimGuideActive(!aiming)}");
  expect(route).toContain("aria-pressed={aiming}");
  expect(route).toContain("setReeseAiming(active)");
 });

 it("maps vertical pointer drags naturally and preserves invert-Y as a vertical-only override",()=>{
  const gain=.01;
  expect(northHeightsPointerPitchDelta(-10,gain,false)).toBeCloseTo(.1);
  expect(northHeightsPointerPitchDelta(10,gain,false)).toBeCloseTo(-.1);
  expect(northHeightsPointerPitchDelta(-10,gain,true)).toBeCloseTo(-.1);
  expect(northHeightsPointerPitchDelta(10,gain,true)).toBeCloseTo(.1);
  expect(northHeightsPointerPitchDelta(Number.NaN,gain,false)).toBe(0);
  expect(northHeightsPointerPitchDelta(10,Number.NaN,false)).toBe(0);
  const runtime=read("src/game/experiments/north-heights-city-8.ts");
  expect(runtime).toContain("yaw += dx*gain");
  expect(runtime).toContain("northHeightsPointerPitchDelta(dy,gain,settings.invertY)");
 });
 it("solves the authored local -Z muzzle bore to a near-vertical 3D aim direction",()=>{
  const yaw=.73,pitch=1.54;
  const cp=Math.cos(pitch),sp=Math.sin(pitch),sy=Math.sin(yaw),cy=Math.cos(yaw);
  const forward=new Vector3(sy*cp,sp,cy*cp).normalize();
  const up=new Vector3(-sy*sp,cp,-cy*sp).normalize();
  expect(Math.abs(Vector3.Dot(forward,up))).toBeLessThan(1e-6);
  const solved=solveReeseWeaponMountRotation001(Matrix.Identity(),forward,up);
  const matrix=Matrix.Identity();solved.toRotationMatrix(matrix);
  const bore=Vector3.TransformNormal(new Vector3(0,0,-1),matrix).normalize();
  expect(Vector3.Distance(bore,forward)).toBeLessThan(1e-5);
 });
 it("preserves the animation/audio-only combat boundary",()=>{
  const player=read("src/game/character/reese-player-001.ts");
  expect(player).toContain("Animation-and-audio-only: never performs damage, rays or projectile simulation.");
  expect(player).not.toContain("Raycast");
  expect(player).not.toContain("applyDamage(");
 });
});
