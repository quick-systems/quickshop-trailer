import * as THREE from "three";

export const pictureOf = async (url: string) => {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
};
// Pictures made of pixels, drawn here: every point is one letter or one call.
export const sharp = (image: HTMLCanvasElement | HTMLImageElement) => {
  const t = new THREE.Texture(image);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = 16;
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
};
export const pixels = (w: number, h: number, at: (x: number, y: number) => string | null) => {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [w, h];
  const c = canvas.getContext("2d")!;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const ink = at(x, y);
      if (!ink) continue;
      c.fillStyle = ink;
      c.fillRect(x, y, 1, 1);
    }
  return canvas;
};
const parts = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export const shade = (hex: string, by: number) => `rgb(${parts(hex).map((v) => Math.round(Math.min(255, v * by))).join(",")})`;
export const blendInk = (a: string, b: string, p: number) => {
  const [u, v] = [parts(a), parts(b)];
  return `#${u.map((x, i) => Math.round(x + (v[i] - x) * p).toString(16).padStart(2, "0")).join("")}`;
};
