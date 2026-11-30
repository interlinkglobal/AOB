import {
  Color3, Color4, DirectionalLight, Engine, FreeCamera, HemisphericLight, Scene,
  TransformNode, Vector3, loadAssetContainerAsync,
} from "@babylonjs/core";
import "@babylonjs/loaders/glTF";
import { createReeseWeapon001 } from "../weapons/gun-runtime-001";

const ASSET_URL = "/GLBs/Characters/ReeseFirstPerson.glb";

export async function mountReeseFirstPersonReadyReview(canvas: HTMLCanvasElement) {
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
    const asset = await loadAssetContainerAsync(ASSET_URL, scene);
    const socket = asset.transformNodes.find(node => node.name === "WeaponSocket");
    const ready = asset.animationGroups.find(group => group.name === "M4A1_Ready");
    if (!socket || !ready || !asset.skeletons.length) {
      asset.dispose();
      throw new Error("Reese viewmodel requires WeaponSocket, M4A1_Ready, and a skin.");
    }

    asset.addAllToScene();
    const viewmodel = new TransformNode("Authored M4A1 ready placement", scene);
    viewmodel.parent = camera;
    viewmodel.position.set(.13, -.17, -.37);
    viewmodel.rotation.set(.038, .105, 0);
    for (const root of asset.rootNodes) root.parent = viewmodel;

    const weapon = createReeseWeapon001(scene, "m4a1");
    weapon.parent = socket;
    weapon.rotation.setAll(0);
    weapon.setEnabled(true);
    ready.start(true);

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
