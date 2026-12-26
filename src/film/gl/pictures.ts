import * as THREE from "three";
import { asset } from "../core/asset";
import { built, MEADOW } from "../island/voxel";
import { staticFile } from "remotion";

// Every picture the 3D world is made of, loaded once per page.
const textures = new Map<string, THREE.Texture>();
const own = (name: string) => staticFile(`mc/isle_${name}.png`);
const BODY = ["arm_front", "arm_side", "arm_top", "body_back", "body_front", "head_back", "head_front", "head_side", "head_side_r", "head_top", "leg_front", "leg_side"];

export const pictureOf = async (url: string) => {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
};
// The rank's picture in the store, one entry per pixel of the art: its colour, or nothing.
export const GEM = { cols: 12, rows: 13 };
const ART = { url: asset("/demo/items/mvp-rank.png"), x: 292, y: 142, cell: 18 };
export const gem: (readonly [number, number, number] | null)[] = [];

let on = false;
let work: Promise<void> | null = null;
export const ready = () => on;
export const loaded = () =>
  (work ??= (async () => {
    await Promise.all(
      [...new Set([...built(MEADOW).textures, ...BODY.map(own)])].map(async (url) => {
        const t = new THREE.Texture(await pictureOf(url));
        t.magFilter = THREE.NearestFilter;
        t.minFilter = THREE.LinearMipmapLinearFilter;
        t.anisotropy = 16;
        t.colorSpace = THREE.SRGBColorSpace;
        t.needsUpdate = true;
        textures.set(url, t);
      }),
    );
    const art = await pictureOf(ART.url);
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = [art.naturalWidth, art.naturalHeight];
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    ctx.drawImage(art, 0, 0);
    for (let y = 0; y < GEM.rows; y++)
      for (let x = 0; x < GEM.cols; x++) {
        const [r, g, b, a] = ctx.getImageData(ART.x + (x + 0.5) * ART.cell, ART.y + (y + 0.5) * ART.cell, 1, 1).data;
        gem.push(a > 127 ? [r, g, b] : null);
      }
    on = true;
  })());
export const textureOf = (url: string) => textures.get(url)!;
export const bodyTexture = (name: string) => textureOf(own(name));
