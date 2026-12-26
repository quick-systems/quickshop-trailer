import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { GEM, gem } from "./pictures";
import { glossy } from "./studio";

// The MVP rank as a solid thing: its picture from the store, every pixel a polished block, thicker towards the middle like a cut stone.
// It is one unit high; from the front it is the picture itself.
export const gemMesh = () => {
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= GEM.cols || y >= GEM.rows ? null : gem[y * GEM.cols + x]);
  const depth = (x: number, y: number) => {
    for (let r = 1; ; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (Math.abs(i) + Math.abs(j) <= r && !at(x + i, y + j)) return r;
  };
  const parts: THREE.BufferGeometry[] = [];
  const colour = new THREE.Color();
  for (let y = 0; y < GEM.rows; y++)
    for (let x = 0; x < GEM.cols; x++) {
      const c = at(x, y);
      if (!c) continue;
      const g = new RoundedBoxGeometry(1, 1, 1.1 + 0.95 * (depth(x, y) - 1), 4, 0.13);
      g.translate(x - (GEM.cols - 1) / 2, (GEM.rows - 1) / 2 - y, 0);
      colour.setRGB(c[0] / 255, c[1] / 255, c[2] / 255, THREE.SRGBColorSpace);
      const n = g.attributes.position.count;
      g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => [colour.r, colour.g, colour.b][i % 3]), 3));
      parts.push(g);
    }
  const geometry = mergeGeometries(parts).scale(1 / GEM.rows, 1 / GEM.rows, 1 / GEM.rows);
  const material = glossy({ vertexColors: true, roughness: 0.2, envMapIntensity: 0.8, ior: 1.8 }, 0.4);
  // Light that runs along the edges of the blocks: `uBand` is where it is, from one side of the stone to the other.
  const edge = { uBand: { value: -2 }, uEdge: { value: 0.3 }, uRun: { value: 0 } };
  const base = material.onBeforeCompile;
  material.onBeforeCompile = (s, r) => {
    base(s, r);
    Object.assign(s.uniforms, edge);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vOwn; varying vec3 vCut;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvOwn = position; vCut = normal;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vOwn; varying vec3 vCut; uniform float uBand; uniform float uEdge; uniform float uRun;")
      .replace("#include <opaque_fragment>", `vec3 nn = abs(normalize(vCut));
        float rim = smoothstep(0.015, 0.2, 1.0 - max(nn.x, max(nn.y, nn.z)));
        float d = vOwn.x * 0.8 + vOwn.y * 0.6 + vOwn.z * 0.5 - uBand;
        float run = exp(-d * d * 70.0);
        outgoingLight += (rim * (uEdge * (diffuseColor.rgb + 0.12) + uRun * run * vec3(2.2, 2.9, 2.8)) + uRun * run * 0.35 * diffuseColor.rgb);
        #include <opaque_fragment>`);
  };
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  return Object.assign(mesh, { look: material, edge });
};
export type Gem = ReturnType<typeof gemMesh>;
