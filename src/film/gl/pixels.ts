import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Draw } from "./set";

// Pixel art as things: every pixel of a drawing is a block. A drawing is a list of rows, one sign per pixel; a dot is nothing.
export type Pixels = { rows: readonly string[]; colours: Record<string, string> };

export const itemOf = ({ rows, colours }: Pixels, thick = 1.6) => {
  const colour = new THREE.Color();
  const parts = rows.flatMap((row, y) =>
    [...row].flatMap((sign, x) => {
      if (sign === ".") return [];
      const g = new THREE.BoxGeometry(1, 1, thick).translate(x - (row.length - 1) / 2, (rows.length - 1) / 2 - y, 0);
      colour.set(colours[sign]);
      g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).map((_, i) => [colour.r, colour.g, colour.b][i % 3]), 3));
      return [g.deleteAttribute("uv")];
    }),
  );
  const m = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }));
  m.castShadow = m.receiveShadow = true;
  return m;
};

// The same drawing as a picture, one point to a pixel.
export const pictureOfPixels = ({ rows, colours }: Pixels): Draw => ({
  w: rows[0].length,
  h: rows.length,
  draw: (c) =>
    rows.forEach((row, y) =>
      [...row].forEach((sign, x) => {
        if (sign === ".") return;
        c.fillStyle = colours[sign];
        c.fillRect(x, y, 1, 1);
      }),
    ),
});
export const crisp = (map: THREE.Texture) => {
  map.magFilter = THREE.NearestFilter;
  map.needsUpdate = true;
  return map;
};
