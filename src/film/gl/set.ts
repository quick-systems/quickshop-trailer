import * as THREE from "three";
import { fontsThere } from "../core/fonts";
import { FontLoader } from "three/addons/loaders/FontLoader.js";
import { mergeGeometries, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import type { Shot } from "./engine";
import { rendererOf } from "./engine";
import { pictureOf } from "./pictures";
import { glossy } from "./studio";
import type { Orbit } from "./world";
import type_ from "./type.json";

// What the sets of the shorts are built from: a camera with a lamp, slabs that carry a picture, solid words, and the pictures themselves.
export const once = <T,>(make: () => T) => {
  let it: T | null = null;
  return () => (it ??= make());
};

// The pictures of one set: files, and drawings made on the spot once the fonts are there.
export type Draw = { w: number; h: number; draw: (c: CanvasRenderingContext2D) => void };
export type Pack = { there: () => boolean; load: () => Promise<void>; of: (name: string) => THREE.Texture };
const FONTS = ['700 40px "Geist"', '600 40px "Geist"', '500 40px "Geist"', '600 40px "Geist Mono"', '700 40px "Geist Mono"', '400 40px "QS Pixelify Sans"'];
export const pack = (files: Record<string, string>, drawings: (image: (name: string) => HTMLImageElement) => Record<string, Draw> = () => ({})): Pack => {
  const all = new Map<string, THREE.Texture>();
  let on = false;
  let work: Promise<void> | null = null;
  const keep = (name: string, image: HTMLImageElement | HTMLCanvasElement) => {
    const t = new THREE.Texture(image);
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.anisotropy = 16;
    t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    all.set(name, t);
  };
  return {
    there: () => on,
    load: () =>
      (work ??= (async () => {
        await fontsThere();
        await Promise.all([...FONTS.map((f) => document.fonts.load(f)), ...Object.entries(files).map(async ([name, url]) => keep(name, await pictureOf(url)))]);
        for (const [name, { w, h, draw }] of Object.entries(drawings((name) => all.get(name)!.image as HTMLImageElement))) {
          const canvas = document.createElement("canvas");
          [canvas.width, canvas.height] = [w, h];
          draw(canvas.getContext("2d")!);
          keep(name, canvas);
        }
        on = true;
      })()),
    of: (name) => {
      const t = all.get(name);
      if (!t) throw new Error(`No picture ${name}`);
      return t;
    },
  };
};

// A room in broad light: a white dome with softer and brighter parts, for sets on a light ground.
export const daylight = once(() => {
  const scene = new THREE.Scene();
  const lamp = (w: number, h: number, at: readonly [number, number, number], colour: string, power: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(colour).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(...at);
    m.lookAt(0, 0, 0);
    scene.add(m);
  };
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(30), new THREE.MeshBasicMaterial({ color: "#8d8a99", side: THREE.BackSide })));
  lamp(14, 9, [0, 12, 2], "#ffffff", 2.6);
  lamp(3, 14, [-11, 2, 4], "#ffffff", 3.4);
  lamp(2, 14, [11, 2, 3], "#dfe6ff", 2.2);
  lamp(30, 30, [0, -14, 0], "#c9c4d6", 0.7);
  lamp(8, 2, [0, 1, 14], "#ffffff", 1.4);
  return new THREE.PMREMGenerator(rendererOf()).fromScene(scene, 0.03, 0.1, 100, { size: 512 }).texture;
});

// How a thing stands: its middle, its turns in degrees, its size. Turns are plain numbers, so a move can go around more than once.
export type Stand = { x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number; s?: number };
const KEYS = ["x", "y", "z", "rx", "ry", "rz"] as const;
export const blend = (a: Stand, b: Stand, p: number): Stand => ({ ...Object.fromEntries(KEYS.map((k) => [k, (a[k] ?? 0) + ((b[k] ?? 0) - (a[k] ?? 0)) * p])), s: (a.s ?? 1) + ((b.s ?? 1) - (a.s ?? 1)) * p });
export const stand = (o: THREE.Object3D, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1 }: Stand) => {
  o.position.set(x, y, z);
  o.rotation.set((rx * Math.PI) / 180, (ry * Math.PI) / 180, (rz * Math.PI) / 180, "YXZ");
  o.scale.setScalar(Math.max(1e-4, s));
};

const roundRect = (w: number, h: number, r: number) => {
  const s = new THREE.Shape();
  const [x, y] = [w / 2, h / 2];
  s.moveTo(-x + r, -y).lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0, false).lineTo(x, y - r).absarc(x - r, y - r, r, 0, Math.PI / 2, false).lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false).lineTo(-x, -y + r).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
};
// The front of a slab, with the picture from edge to edge.
export const faceOf = (w: number, h: number, r: number) => {
  const g = new THREE.ShapeGeometry(roundRect(w, h, r), 14);
  const p = g.attributes.position;
  g.setAttribute("uv", new THREE.Float32BufferAttribute(Array.from({ length: p.count }, (_, i) => [p.getX(i) / w + 0.5, p.getY(i) / h + 0.5]).flat(), 2));
  return g;
};
export const bodyOf = (w: number, h: number, d: number, r: number, bevel = Math.min(0.02, d * 0.3)) =>
  new THREE.ExtrudeGeometry(roundRect(w - 2 * bevel, h - 2 * bevel, Math.max(0.001, r - bevel)), { depth: d - 2 * bevel, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 12 }).translate(0, 0, -d / 2 + bevel);

// A picture that gives off its own light, like a screen, under a thin coat that catches the lamps.
export const screen = (map: THREE.Texture, { own = 0.82, coat = 0.5, rough = 0.42 }: { own?: number; coat?: number; rough?: number } = {}) => glossy({ map, roughness: rough, clearcoat: coat, clearcoatRoughness: 0.12, envMapIntensity: 0.32 }, own);

export type Slab = THREE.Group & { front: THREE.Mesh; back: THREE.Mesh | null; body: THREE.Mesh; w: number; h: number; corners: () => THREE.Vector3[] };
type SlabPlan = { w: number; h: number; d?: number; r?: number; front: THREE.Material; back?: THREE.Material; body: THREE.Material };
export const slab = ({ w, h, d = 0.08, r = 0.1, front, back, body }: SlabPlan): Slab => {
  const g = new THREE.Group();
  const face = faceOf(w - 0.004, h - 0.004, r);
  const a = new THREE.Mesh(face, front);
  a.position.z = d / 2 + 0.002;
  const b = new THREE.Mesh(bodyOf(w, h, d, r), body);
  b.castShadow = b.receiveShadow = true;
  g.add(b, a);
  let c: THREE.Mesh | null = null;
  if (back) {
    c = new THREE.Mesh(face, back);
    c.position.z = -d / 2 - 0.002;
    c.rotation.y = Math.PI;
    g.add(c);
  }
  const corners = () => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => new THREE.Vector3((x * w) / 2, (y * h) / 2, 0).applyMatrix4(g.matrixWorld));
  return Object.assign(g, { front: a, back: c, body: b, w, h, corners });
};

// Words as solid letters, one unit from the foot of a capital to its top, standing on their foot around their middle.
const CAP = 0.71;
const font = once(() => new FontLoader().parse(type_ as never));
export const wordsOf = (text: string, { depth = 0.2, bevel = 0.02, tight = -0.035, segments = 10 }: { depth?: number; bevel?: number; tight?: number; segments?: number } = {}) => {
  const size = 1 / CAP;
  let x = 0;
  const parts: THREE.BufferGeometry[] = [];
  for (const c of text) {
    const glyph = (type_.glyphs as Record<string, { ha: number }>)[c];
    if (!glyph) throw new Error(`No letter ${c}`);
    if (c.trim()) {
      const g = new THREE.ExtrudeGeometry(font().generateShapes(c, size), { depth: Math.max(0.001, depth - 2 * bevel), bevelEnabled: bevel > 0, bevelSize: bevel, bevelOffset: -bevel * 0.8, bevelThickness: bevel, bevelSegments: 4, curveSegments: segments });
      g.translate(x, 0, -depth / 2 + bevel);
      parts.push(g.deleteAttribute("uv"));
    }
    x += (glyph.ha / type_.resolution + tight) * size;
  }
  const g = toCreasedNormals(mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p))), 0.6);
  const width = x - tight * size;
  return Object.assign(g.translate(-width / 2, 0, 0), { width });
};

// A key of a keyboard, standing on the ground: walls that lean in, a round edge and a hollow top. The picture lies over it from above, so its edges give the walls their colour.
export const capOf = (w: number, d: number, high = 0.62, r = 0.15) => {
  const profile: [number, number][] = [[0, 0], [0.015, high * 0.3], [0.075, high * 0.86], [0.1, high * 0.95], [0.14, high * 0.99], [0.19, high]];
  const around = 9;
  const ring = (inset: number): [number, number][] => {
    const [x, z, q] = [w / 2 - inset, d / 2 - inset, Math.max(0.02, r - inset * 0.35)];
    return [[x - q, z - q, 0], [-x + q, z - q, 1], [-x + q, -z + q, 2], [x - q, -z + q, 3]].flatMap(([cx, cz, k]) => Array.from({ length: around }, (_, i): [number, number] => ((a) => [cx + q * Math.cos(a), cz + q * Math.sin(a)])(((k + i / (around - 1)) * Math.PI) / 2)));
  };
  const rings: { p: [number, number][]; y: number }[] = profile.map(([inset, y]) => ({ p: ring(inset), y }));
  const top = ring(0.19);
  for (let i = 1; i <= 10; i++) {
    const k = 1 - i / 10;
    rings.push({ p: top.map(([x, z]) => [x * k, z * k]), y: high - 0.05 * (1 - k * k) });
  }
  const n = around * 4;
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(rings.flatMap(({ p, y }) => p.flatMap(([x, z]) => [x, y, z])), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(rings.flatMap(({ p }) => p.flatMap(([x, z]) => [x / w + 0.5, 0.5 - z / d])), 2));
  g.setIndex(Array.from({ length: rings.length - 1 }, (_, j) => Array.from({ length: n }, (_, i) => ((a, b, c, e) => [a, c, b, b, c, e])(j * n + i, j * n + ((i + 1) % n), (j + 1) * n + i, (j + 1) * n + ((i + 1) % n))).flat()).flat());
  g.computeVertexNormals();
  return g;
};

// The camera, one lamp with soft shadows, and what the engine needs to know.
export type SetPlan = { floor?: number; gloss?: number; marks: () => THREE.Vector3[] };
export const setOf = <T extends object>(build: (scene: THREE.Scene, lamp: THREE.DirectionalLight) => T & SetPlan) =>
  once(() => {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 120);
    const lamp = new THREE.DirectionalLight("#ffffff", 3);
    lamp.position.set(-5, 9, 7);
    lamp.castShadow = true;
    lamp.shadow.mapSize.set(2048, 2048);
    Object.assign(lamp.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 34 });
    lamp.shadow.bias = -0.0005;
    lamp.shadow.normalBias = 0.015;
    scene.add(lamp, lamp.target);
    const it = build(scene, lamp);
    const shot: Shot = { scene, camera, lamp, floor: it.floor, gloss: it.gloss, pose: () => ({ focus: 1, aperture: 0 }), marks: it.marks };
    return { ...it, scene, camera, lamp, shot };
  });

// Ground that shows nothing but the shadow on it, so the colour behind the picture is the ground.
export const shade = (power = 0.35, size = 60) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: power, color: "#1b1030" }));
  m.receiveShadow = true;
  return m;
};

// A picture's corners as marks for the engine.
export const ends = (...list: (THREE.Object3D & { corners: () => THREE.Vector3[] })[]) => list.flatMap((s) => (s.visible ? s.corners() : []));
export const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const mixOrbit = (a: Orbit, b: Orbit, p: number): Orbit => {
  const m = (x: number, y: number) => x + (y - x) * p;
  return { at: a.at.clone().lerp(b.at, p), dist: Math.exp(m(Math.log(a.dist), Math.log(b.dist))), yaw: m(a.yaw, b.yaw), pitch: m(a.pitch, b.pitch), roll: m(a.roll ?? 0, b.roll ?? 0), x: m(a.x, b.x), y: m(a.y, b.y) };
};
