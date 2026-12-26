import * as THREE from "three";
import { staticFile } from "remotion";
import { island } from "./blocks";

// The pictures of the island and its player, loaded once per page.
const textures = new Map<string, THREE.Texture>();
const BODY = ["arm_front", "arm_side", "arm_top", "body_back", "body_front", "head_back", "head_front", "head_side", "head_side_r", "head_top", "leg_front", "leg_side"];

export const pictureOf = async (url: string) => {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
};
let work: Promise<void> | null = null;
export const loaded = () =>
  (work ??= (async () => {
    await Promise.all(
      [...new Set([...island.faces.map((f) => f.tex), ...BODY])].map(async (name) => {
        const t = new THREE.Texture(await pictureOf(staticFile(`mc/isle_${name}.png`)));
        t.magFilter = THREE.NearestFilter;
        t.minFilter = THREE.LinearMipmapLinearFilter;
        t.anisotropy = 16;
        t.colorSpace = THREE.SRGBColorSpace;
        t.needsUpdate = true;
        textures.set(name, t);
      }),
    );
  })());
export const textureOf = (name: string) => textures.get(name)!;
