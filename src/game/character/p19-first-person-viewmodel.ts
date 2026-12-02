import { PBRMaterial, TransformNode, loadAssetContainerAsync, type Scene } from "@babylonjs/core";
import "@babylonjs/loaders/glTF";
import { DEFAULT_P19_SKIN_TONE, type P19SkinTone } from "./p19-skin-tones";

const ASSET = "/GLBs/Characters/beretta_pistol_fps_animation.glb";
const READY = 7.5;
const FIRE = 7.5;
const RELOAD = 8.4;
export const P19_SHOT_SECONDS = 0.3;
export const P19_RELOAD_SECONDS = 1.8;

export async function loadP19FirstPersonViewmodel(scene: Scene, tone: P19SkinTone = DEFAULT_P19_SKIN_TONE) {
  const asset = await loadAssetContainerAsync(ASSET, scene);
  const clip = asset.animationGroups.find(group => group.name === "Scene");
  const hands = asset.meshes.find(mesh => mesh.name === "Object_51");
  const source = hands?.material;
  const fps = clip?.targetedAnimations[0]?.animation.framePerSecond;
  if (!clip || !fps || !hands || !(source instanceof PBRMaterial) || source.name !== "TEXTURA") {
    asset.dispose();
    throw new Error("The P-19 GLB is missing its animation or hand material.");
  }

  const pivot = new TransformNode("p19-first-person-placement", scene);
  // Recreate the isolated review's camera-relative placement.
  pivot.rotation.x = -Math.atan2(0.14, 1.12);
  const origin = new TransformNode("p19-source-origin", scene);
  origin.parent = pivot;
  origin.position.set(0, -0.26, 0.12);
  pivot.setEnabled(false);
  asset.addAllToScene();
  for (const root of asset.rootNodes) root.parent = origin;
  for (const mesh of asset.meshes) {
    mesh.isPickable = false;
    mesh.checkCollisions = false;
  }
  const skin = source.clone("P-19 first-person skin");
  const [red, green, blue] = tone.tint;
  skin.albedoColor.set(red, green, blue);
  hands.material = skin;
  clip.stop();
  clip.start(true);
  clip.pause();

  return {
    attach(parent: TransformNode) {
      pivot.parent = parent;
      pivot.setEnabled(true);
    },
    sample(phase: "ready" | "fire" | "reload", elapsed: number) {
      const seconds = phase === "fire" ? FIRE + elapsed : phase === "reload" ? RELOAD + elapsed : READY;
      clip.goToFrame(seconds * fps);
    },
    hide() {
      pivot.setEnabled(false);
      pivot.parent = null;
    },
    dispose() {
      asset.dispose();
      pivot.dispose();
      skin.dispose(false, true);
    },
  };
}
