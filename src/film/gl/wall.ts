import * as THREE from "three";
import { staticFile } from "remotion";
import themes from "../generated/themes.json";
import { pictureOf } from "./pictures";
import type { Shot } from "./engine";

// Every theme as a whole screen, hung in rows that run past each other. One of them can fill the frame and change its look while it does.
export const THEMES = Object.keys(themes);
export const WORN = ["aurora", "blocky", "daylight", "neon"];
export const GAP = 0.075;
export const ROWS = 9;
const COLS = THEMES.length;
export const MID = (ROWS - 1) / 2;

export type Shape = "tall" | "wide";
const pictures = new Map<string, THREE.Texture>();
const on = new Set<Shape>();
const work = new Map<Shape, Promise<void>>();
export const wallReady = (shape: Shape) => on.has(shape);
export const loadWall = (shape: Shape) => {
  const known = work.get(shape);
  if (known) return known;
  const all = (async () => {
    const names = [...THEMES.map((t) => `${t}-${shape}-small`), ...WORN.map((t) => `${t}-${shape}`)];
    await Promise.all(
      names.map(async (name) => {
        const t = new THREE.Texture(await pictureOf(staticFile(`themes/${name}.jpg`)));
        t.minFilter = THREE.LinearMipmapLinearFilter;
        t.anisotropy = 16;
        t.colorSpace = THREE.SRGBColorSpace;
        t.needsUpdate = true;
        pictures.set(name, t);
      }),
    );
    on.add(shape);
  })();
  work.set(shape, all);
  return all;
};

const cellMaterial = (ratio: number) =>
  new THREE.ShaderMaterial({
    uniforms: { a: { value: null }, b: { value: null }, wipe: { value: 0 }, light: { value: 1 }, glow: { value: 0 }, round: { value: 0.045 }, high: { value: ratio } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    // The next look comes over the last one behind an edge of light.
    fragmentShader: `uniform sampler2D a; uniform sampler2D b; uniform float wipe; uniform float light; uniform float glow; uniform float round; uniform float high; varying vec2 vUv;
    void main(){
      vec2 p = (vUv - 0.5) * vec2(1.0, high); vec2 q = abs(p) - vec2(0.5, 0.5 * high) + round;
      float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - round;
      if (d > 0.0) discard;
      float s = vUv.x * 0.78 + (1.0 - vUv.y) * 0.22 + 0.02 * sin(vUv.y * 9.0);
      float at = mix(-0.06, 1.06, wipe) - s;
      vec3 c = mix(texture2D(a, vUv).rgb, texture2D(b, vUv).rgb, step(0.0, at));
      float edge = wipe > 0.001 && wipe < 0.999 ? exp(-abs(at) * 240.0) * 1.5 + exp(-abs(at) * 34.0) * 0.22 : 0.0;
      float rim = smoothstep(-0.012, -0.002, d) * 0.22 * clamp(round * 24.0, 0.0, 1.0);
      gl_FragColor = vec4(c * light + vec3(0.9, 0.95, 1.0) * edge + vec3(0.7, 0.72, 0.9) * (rim * light + glow), 1.0);
    }`,
    side: THREE.DoubleSide,
  });

type Cell = { mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; row: number; col: number; theme: string };
const make = (shape: Shape) => {
  const ratio = shape === "tall" ? 16 / 9 : 9 / 16;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 60);
  const plane = new THREE.PlaneGeometry(1, ratio);
  // Each row holds every theme once, so the same one never shows twice close to itself. The last look worn hangs in the middle, the first one a row above it.
  const [first, last] = [WORN[0], WORN[WORN.length - 1]];
  const order = THEMES.filter((t) => t !== first && t !== last);
  order.unshift(last);
  order.splice(8, 0, first);
  const cells: Cell[] = [];
  for (let row = 0; row < ROWS; row++)
    for (let col = 0; col < COLS; col++) {
      const c = col - (COLS - 1) / 2;
      const theme = order[(((c + 7 * (MID - row)) % COLS) + COLS) % COLS];
      const mesh = new THREE.Mesh(plane, cellMaterial(ratio));
      mesh.material.uniforms.a.value = mesh.material.uniforms.b.value = pictures.get(`${theme}-${shape}-small`);
      scene.add(mesh);
      cells.push({ mesh, row, col: c, theme });
    }
  const find = (theme: string, row: number, near: number) => cells.filter((c) => c.theme === theme && c.row === row).sort((a, b) => Math.abs(a.col - near) - Math.abs(b.col - near))[0];
  // Puts every row where it is after having run `run` units, each against the one above it.
  const lay = (run: number) => {
    for (const { mesh, row, col } of cells) mesh.position.set(col * (1 + GAP) + (row % 2 === MID % 2 ? 1 : -1) * run, (MID - row) * (ratio + GAP), 0);
  };
  const shot: Shot = {
    scene,
    camera,
    pose: () => ({ focus: 1, aperture: 0 }),
    marks: () => [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].flatMap(([x, y]) => [middle, ...cells.filter((c) => Math.abs(c.row - MID) === 1 && Math.abs(c.col) < 2)].map(({ mesh }) => new THREE.Vector3(x, y * ratio, 0).add(mesh.position))),
  };
  const middle = find(last, MID, 0);
  const home = find(first, MID - 1, 1);
  return { shape, ratio, scene, camera, cells, lay, shot, middle, home, picture: (theme: string) => pictures.get(`${theme}-${shape}`)! };
};
const walls = new Map<Shape, ReturnType<typeof make>>();
export const wall = (shape: Shape) => {
  if (!walls.has(shape)) walls.set(shape, make(shape));
  return walls.get(shape)!;
};
