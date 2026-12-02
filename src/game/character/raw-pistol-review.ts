import {
  Color3, Color4, DirectionalLight, Engine, FreeCamera, HemisphericLight,
  PBRMaterial, Scene, Vector3, loadAssetContainerAsync,
} from "@babylonjs/core";
import "@babylonjs/loaders/glTF";

import { DEFAULT_P19_SKIN_TONE, type P19SkinTone } from "./p19-skin-tones";

const ASSET = "/GLBs/Characters/beretta_pistol_fps_animation.glb";

export async function mountRawPistolReview(canvas: HTMLCanvasElement, initialTone: P19SkinTone = DEFAULT_P19_SKIN_TONE) {
  const engine = new Engine(canvas, true);
  const scene = new Scene(engine);
  scene.useRightHandedSystem = true;
  scene.clearColor = new Color4(.19, .23, .27, 1);

  // The source has no camera. Frame its authored first-person idle range.
  const camera = new FreeCamera("Source asset review camera", new Vector3(0, .26, -.12), scene);
  camera.setTarget(new Vector3(0, .12, 1));
  camera.fov = .96;
  camera.minZ = .035;
  scene.activeCamera = camera;
  const fill = new HemisphericLight("Sky fill", new Vector3(0, 1, 0), scene);
  fill.intensity = .86;
  fill.groundColor = new Color3(.34, .38, .45);
  const key = new DirectionalLight("Key light", new Vector3(-.4, -.55, .8), scene);
  key.intensity = 1.15;

  try {
    const asset = await loadAssetContainerAsync(ASSET, scene);
    const clip = asset.animationGroups.find(group => group.name === "Scene");
    if (!clip) {
      asset.dispose();
      throw new Error("The source asset is missing its embedded Scene animation.");
    }
    asset.addAllToScene();
    const hands = asset.meshes.find(mesh => mesh.name === "Object_51");
    const source = hands?.material;
    if (!hands || !(source instanceof PBRMaterial) || source.name !== "TEXTURA") {
      throw new Error("The P-19 source asset is missing its expected hand material binding.");
    }
    const skin = source.clone("P-19 review skin");
    hands.material = skin;
    const applyTone = ({ tint: [red, green, blue] }: P19SkinTone) => {
      skin.albedoColor.set(red, green, blue);
    };
    applyTone(initialTone);
    clip.stop();
    clip.start(true);
    const size = new ResizeObserver(() => engine.resize());
    size.observe(canvas);
    engine.runRenderLoop(() => scene.render());
    return {
      applyTone,
      dispose() {
        size.disconnect();
        engine.dispose();
      },
    };
  } catch (error) {
    engine.dispose();
    throw error;
  }
}
