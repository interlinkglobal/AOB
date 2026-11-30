import {
  Color3, Color4, DirectionalLight, Engine, FreeCamera, HemisphericLight, Scene,
  Quaternion, TransformNode, Vector3, loadAssetContainerAsync,
  type Camera, type Node,
} from "@babylonjs/core";
import "@babylonjs/loaders/glTF";
import { createReeseWeapon001, reeseFirstPersonWeaponPose001 } from "../weapons/gun-runtime-001";

export type ReeseReadyWeapon = "m4a1" | "mpx9";

const READY_ASSETS = {
  m4a1: { file: "ReeseFirstPerson.glb", clip: "M4A1_Ready", depth: .37 },
  mpx9: { file: "ReeseFirstPersonMpx9.glb", clip: "MPX9_Ready", depth: .33 },
} as const;

export async function loadReeseFirstPersonViewmodel(scene: Scene, id: ReeseReadyWeapon = "m4a1") {
  const { file, clip, depth } = READY_ASSETS[id];
  const asset = await loadAssetContainerAsync(`/GLBs/Characters/${file}`, scene);
  const socket = asset.transformNodes.find(node => node.name === "WeaponSocket");
  const ready = asset.animationGroups.find(group => group.name === clip);
  if (!socket || !ready || !asset.skeletons.length) {
    asset.dispose();
    throw new Error(`Reese ${id} viewmodel requires WeaponSocket, ${clip}, and a skin.`);
  }
  const placement = new TransformNode(`Authored ${id} viewmodel`, scene);
  placement.setEnabled(false);
  const loaded = asset.rootNodes.slice();
  asset.addAllToScene();
  for (const root of loaded) root.parent = placement;
  ready.start(true);

  const rightHanded = scene.useRightHandedSystem;
  const hipPosition = new Vector3(.13, -.17, rightHanded ? -depth : depth);
  const hipRotation = rightHanded
    ? Quaternion.FromEulerAngles(.038, .105, 0)
    // Babylon's left-handed glTF import reflects X. Rotate the placement so
    // the authored socket faces forward and the review silhouette is preserved.
    : Quaternion.FromEulerAngles(-.038, -.105, 0).multiply(
      Quaternion.FromEulerAngles(0, Math.PI, 0),
    );
  const [x, y, z] = reeseFirstPersonWeaponPose001(id, true).position;
  const adsPosition = new Vector3(x, y, rightHanded ? -z : z);
  const adsRotation = Quaternion.FromEulerAngles(0, rightHanded ? 0 : Math.PI, 0);
  placement.rotationQuaternion = hipRotation.clone();

  const update = (aiming: boolean, alpha: number) => {
    Vector3.LerpToRef(placement.position, aiming ? adsPosition : hipPosition, alpha, placement.position);
    Quaternion.SlerpToRef(
      placement.rotationQuaternion!, aiming ? adsRotation : hipRotation, alpha, placement.rotationQuaternion!,
    );
  };

  let cameraWithNearPlane: { camera: Camera; original: number } | null = null;
  const restoreNearPlane = () => {
    if (!cameraWithNearPlane) return;
    cameraWithNearPlane.camera.minZ = cameraWithNearPlane.original;
    cameraWithNearPlane = null;
  };

  return {
    socket,
    attach(parent: Node, aiming: boolean, camera?: Camera) {
      restoreNearPlane();
      if (camera && camera.minZ > .035) {
        cameraWithNearPlane = { camera, original: camera.minZ };
        camera.minZ = .035;
      }
      placement.parent = parent;
      update(aiming, 1);
      placement.setEnabled(true);
    },
    hide() {
      restoreNearPlane();
      placement.setEnabled(false);
      placement.parent = null;
    },
    update,
    dispose() {
      restoreNearPlane();
      ready.stop();
      asset.dispose();
      placement.dispose();
    },
  };
}

export async function mountReeseFirstPersonReadyReview(canvas: HTMLCanvasElement, id: ReeseReadyWeapon = "m4a1") {
  const engine = new Engine(canvas, true);
  const scene = new Scene(engine);
  // The authored socket and LMS gun geometry share a right-handed source basis.
  scene.useRightHandedSystem = true;
  scene.clearColor = new Color4(.19, .23, .27, 1);

  const camera = new FreeCamera("Review camera", Vector3.Zero(), scene);
  camera.setTarget(new Vector3(0, 0, -1));
  camera.fov = .96;
  camera.minZ = .035;
  const fill = new HemisphericLight("Sky fill", new Vector3(0, 1, 0), scene);
  fill.intensity = .86;
  fill.groundColor = new Color3(.34, .38, .45);
  const key = new DirectionalLight("Key light", new Vector3(-.4, -.55, -.8), scene);
  key.intensity = 1.15;

  try {
    const viewmodel = await loadReeseFirstPersonViewmodel(scene, id);
    viewmodel.attach(camera, false);
    const weapon = createReeseWeapon001(scene, id);
    weapon.parent = viewmodel.socket;
    weapon.rotation.setAll(0);
    weapon.setEnabled(true);

    const size = new ResizeObserver(() => engine.resize());
    size.observe(canvas);
    engine.runRenderLoop(() => scene.render());
    return () => {
      size.disconnect();
      engine.dispose();
    };
  } catch (error) {
    engine.dispose();
    throw error;
  }
}
