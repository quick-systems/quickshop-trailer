import * as THREE from "three";
import { FontLoader } from "three/addons/loaders/FontLoader.js";
import { mergeGeometries, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { rendererOf } from "../gl/engine";
import type { Orbit } from "../gl/orbit";
import { clamp01, go, SURGE } from "../kit/ease";
import type_ from "../gl/type.json";

// What every short is built from in 3D: panels that carry real pages of quickshop, solid words, light, and items made of pixels.
// One unit is 100 px of the frame at the distance the camera stands at home, so a place on the frame has a place in the room.
export const HOME = 17;
export const v3 = (x: number, y: number, z = 0) => new THREE.Vector3(x, y, z);
export const px = (x: number, y: number, z = 0) => v3((x - 540) / 100, (960 - y) / 100, z);
const once = <T>(make: () => T) => {
  let it: T | null = null;
  return () => (it ??= make());
};

export const VIOLET = "#a855f7";

// How a thing stands: its middle, its turns in degrees, its size. Turns are plain numbers, so a move can go around more than once.
export type Stand = { x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number; s?: number };
const KEYS = ["x", "y", "z", "rx", "ry", "rz"] as const;
export const blend = (a: Stand, b: Stand, p: number): Stand => ({ ...Object.fromEntries(KEYS.map((k) => [k, (a[k] ?? 0) + ((b[k] ?? 0) - (a[k] ?? 0)) * p])), s: (a.s ?? 1) + ((b.s ?? 1) - (a.s ?? 1)) * p });
export const stand = (o: THREE.Object3D, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1 }: Stand) => {
  o.position.set(x, y, z);
  o.rotation.set((rx * Math.PI) / 180, (ry * Math.PI) / 180, (rz * Math.PI) / 180, "YXZ");
  o.scale.setScalar(Math.max(1e-4, s));
};
export const mixOrbit = (a: Orbit, b: Orbit, p: number): Orbit => {
  const m = (x: number, y: number) => x + (y - x) * p;
  return { at: a.at.clone().lerp(b.at, p), dist: Math.exp(m(Math.log(a.dist), Math.log(b.dist))), yaw: m(a.yaw, b.yaw), pitch: m(a.pitch, b.pitch), roll: m(a.roll ?? 0, b.roll ?? 0), x: m(a.x, b.x), y: m(a.y, b.y) };
};

// A camera that is never at rest: at every stop it is thrown to its next place and from there goes on at a walk. `by` is that walk, per frame: px on the frame, degrees, and the share of the distance.
export type Leg = { at: number; to: Orbit; by?: { x?: number; y?: number; dist?: number; yaw?: number; pitch?: number; roll?: number; along?: readonly [number, number, number] }; long?: number; ease?: (x: number) => number };
export const flight = (t: number, legs: readonly Leg[]): Orbit => {
  const on = ({ at, to, by = {} }: Leg): Orbit => {
    const d = Math.max(0, t - at);
    return { at: by.along ? to.at.clone().add(v3(...by.along).multiplyScalar(d)) : to.at, dist: to.dist * Math.exp((by.dist ?? 0) * d), yaw: to.yaw + (by.yaw ?? 0) * d, pitch: to.pitch + (by.pitch ?? 0) * d, roll: (to.roll ?? 0) + (by.roll ?? 0) * d, x: to.x + (by.x ?? 0) * d, y: to.y + (by.y ?? 0) * d };
  };
  return legs.slice(1).reduce((o, leg) => {
    const p = go(t, leg.at, leg.long ?? 16, leg.ease ?? SURGE);
    return p <= 0 ? o : p >= 1 ? on(leg) : mixOrbit(o, on(leg), p);
  }, on(legs[0]));
};

// What metal and glass reflect: the same black room in every short, lit by long violet lamps and one white one overhead.
export const room = once(() => {
  const scene = new THREE.Scene();
  const lamp = (w: number, h: number, at: readonly [number, number, number], colour: string, power: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(colour).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(...at);
    m.lookAt(0, 0, 0);
    scene.add(m);
  };
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(30), new THREE.MeshBasicMaterial({ color: "#040308", side: THREE.BackSide })));
  lamp(12, 1.1, [0, 10, 1.5], "#f4e9ff", 13);
  lamp(0.9, 13, [-9.5, 0, 0.5], "#a855f7", 15);
  lamp(0.7, 13, [9.5, 1, -0.5], "#7c3aed", 13);
  lamp(8, 0.6, [0, -9, 3], "#6d28d9", 7);
  lamp(4, 1.6, [-3, 7, 8], "#ffffff", 0.9);
  return new THREE.PMREMGenerator(rendererOf()).fromScene(scene, 0.012, 0.1, 100, { size: 512 }).texture;
});

// Lit by that room alone. `own` is how much of its own colour it gives off, so a page on it keeps the colours of the site.
export type Look = THREE.MeshPhysicalMaterial & { own: { value: number }; rim: { value: number }; tint: { value: THREE.Color } };
export const polished = (more: THREE.MeshPhysicalMaterialParameters, own = 0, rim = 0): Look => {
  const m = new THREE.MeshPhysicalMaterial({ envMap: room(), roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08, ...more });
  const u = { uOwn: { value: own }, uRim: { value: rim }, uTint: { value: new THREE.Color(VIOLET) } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uOwn; uniform float uRim; uniform vec3 uTint;")
      .replace("#include <lights_fragment_begin>", THREE.ShaderChunk.lights_fragment_begin.replace(/NUM_(DIR|POINT|SPOT|RECT_AREA|HEMI)_LIGHTS/g, "0"))
      .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += diffuseColor.rgb * uOwn; float turned = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition))); totalEmissiveRadiance += uTint * uRim * pow(turned, 2.6);");
  };
  return Object.assign(m, { own: u.uOwn, rim: u.uRim, tint: u.uTint });
};
export const steel = () => polished({ color: "#17131f", metalness: 1, roughness: 0.3, envMapIntensity: 1.15 }, 0.02, 0.35);

const roundRect = (w: number, h: number, r: number) => {
  const s = new THREE.Shape();
  const [x, y] = [w / 2, h / 2];
  s.moveTo(-x + r, -y).lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0, false).lineTo(x, y - r).absarc(x - r, y - r, r, 0, Math.PI / 2, false).lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false).lineTo(-x, -y + r).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
};
const faceOf = (w: number, h: number, r: number) => {
  const g = new THREE.ShapeGeometry(roundRect(w, h, r), 14);
  const p = g.attributes.position;
  g.setAttribute("uv", new THREE.Float32BufferAttribute(Array.from({ length: p.count }, (_, i) => [p.getX(i) / w + 0.5, p.getY(i) / h + 0.5]).flat(), 2));
  return g;
};
export const bodyOf = (w: number, h: number, d: number, r: number, bevel = Math.min(0.02, d * 0.3)) =>
  new THREE.ExtrudeGeometry(roundRect(w - 2 * bevel, h - 2 * bevel, Math.max(0.001, r - bevel)), { depth: d - 2 * bevel, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 12 }).translate(0, 0, -d / 2 + bevel);

// Tells the engine how large a thing is, so it can see how fast it moves.
export const mark = <T extends THREE.Object3D>(o: T, w: number, h: number): T => ((o.userData.mark = [w, h]), o);

// A panel of the site with a body of dark metal or of glass. Sizes are in px of the frame.
export type Panel = THREE.Group & { front: Look; body: Look; back: THREE.Mesh | null; w: number; h: number; light: { uBand: { value: number }; uRun: { value: number } } };
export type PanelPlan = { w: number; h: number; r?: number; d?: number; map: THREE.Texture; back?: THREE.Texture; glass?: number };
export const panel = ({ w, h, r = 36, d = 0.14, map, back, glass }: PanelPlan): Panel => {
  const [W, H, R] = [w / 100, h / 100, r / 100];
  const g = new THREE.Group();
  const face = faceOf(W - 0.006, H - 0.006, R);
  const front = polished({ map, roughness: 0.34, clearcoat: 0.55, clearcoatRoughness: 0.16, envMapIntensity: 0.3, transparent: glass !== undefined, depthWrite: glass === undefined }, 0.94);
  // Light on its way over the face, from one corner to the other: where it is, from 0 to 1, and how strong.
  const light = { uBand: { value: -1 }, uRun: { value: 0 } };
  const base = front.onBeforeCompile;
  front.onBeforeCompile = (s, r) => {
    base(s, r);
    Object.assign(s.uniforms, light, { uWide: { value: W / H } });
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uBand; uniform float uRun; uniform float uWide;")
      .replace("#include <opaque_fragment>", `
        float across = (vMapUv.x * uWide + (1.0 - vMapUv.y) * 0.55) / (uWide + 0.55) - uBand;
        across *= uWide + 0.55;
        outgoingLight += diffuseColor.a * uRun * (vec3(0.74, 0.6, 1.0) * exp(-across * across * 30.0) * 0.13 + vec3(1.0) * exp(-across * across * 1400.0) * 0.1);
        #include <opaque_fragment>`);
  };
  const a = new THREE.Mesh(face, front);
  a.position.z = d / 2 + 0.003;
  const body = glass === undefined ? steel() : polished({ color: "#1b0f33", roughness: 0.12, envMapIntensity: 1.3, transparent: true, opacity: glass, depthWrite: false }, 0.25, 0.9);
  const b = new THREE.Mesh(bodyOf(W, H, d, R), body);
  b.renderOrder = glass === undefined ? 0 : 1;
  a.renderOrder = b.renderOrder * 2;
  g.add(b, a);
  let c: THREE.Mesh | null = null;
  if (back) {
    c = new THREE.Mesh(face, polished({ map: back, roughness: 0.34, clearcoat: 0.55, clearcoatRoughness: 0.16, envMapIntensity: 0.3 }, 0.94));
    c.position.z = -d / 2 - 0.003;
    c.rotation.y = Math.PI;
    g.add(c);
  }
  return mark(Object.assign(g, { front, body, back: c, w: W, h: H, light }), W, H);
};

// The same panel once more. It shares its body and its look, so hundreds of them cost little.
export const copyOf = (p: Panel): Panel => Object.assign(p.clone(), { front: p.front, body: p.body, back: p.back, w: p.w, h: p.h, light: p.light });
// Sends that light over a panel at each of these frames.
export const shine = (p: Panel, t: number, hits: readonly number[], long = 20, power = 1) => {
  const at = hits.reduce((v, h) => (t >= h ? h : v), -1e6);
  const k = clamp01((t - at) / long);
  p.light.uBand.value = -0.35 + 1.7 * go(k, 0, 1, (x) => 1 - (1 - x) ** 1.7);
  p.light.uRun.value = k < 1 ? power : 0;
};

// Words as solid letters, one unit from the foot of a capital to its top, standing on their foot around their middle.
const CAP = 0.71;
const font = once(() => new FontLoader().parse(type_ as never));
export const wordsOf = (text: string, { depth = 0.2, bevel = 0.02, tight = -0.05, segments = 12 }: { depth?: number; bevel?: number; tight?: number; segments?: number } = {}) => {
  const size = 1 / CAP;
  let x = 0;
  const parts: THREE.BufferGeometry[] = [];
  for (const c of text) {
    const glyph = (type_.glyphs as Record<string, { ha: number }>)[c];
    if (!glyph) throw new Error(`No letter ${c}`);
    if (c.trim()) {
      const g = new THREE.ExtrudeGeometry(font().generateShapes(c, size), { depth: Math.max(0.001, depth - 2 * bevel), bevelEnabled: bevel > 0, bevelSize: bevel, bevelOffset: -bevel * 0.8, bevelThickness: bevel, bevelSegments: 5, curveSegments: segments });
      g.translate(x, 0, -depth / 2 + bevel);
      parts.push(g.deleteAttribute("uv"));
    }
    x += (glyph.ha / type_.resolution + tight) * size;
  }
  const g = toCreasedNormals(mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p))), 0.6);
  // The faces themselves are flat up to their edge, and `lid` tells them from the rest.
  const [at, normal] = [g.attributes.position, g.attributes.normal];
  const lid = new Float32Array(at.count);
  const [a, b, c] = [v3(0, 0), v3(0, 0), v3(0, 0)];
  for (let i = 0; i < at.count; i += 3) {
    [a, b, c].forEach((v, k) => v.fromBufferAttribute(at, i + k));
    const n = b.sub(a).cross(c.sub(a)).normalize();
    if (Math.abs(n.z) < 0.9999) continue;
    for (let k = 0; k < 3; k++) {
      lid[i + k] = 1;
      normal.setXYZ(i + k, 0, 0, Math.sign(n.z));
    }
  }
  g.setAttribute("lid", new THREE.BufferAttribute(lid, 1));
  const width = x - tight * size;
  return Object.assign(g.translate(-width / 2, 0, 0), { width });
};

// Words as a height in px of the frame: a body of dark glass, a face that shines in the colours of the headlines, and a thin edge of violet light around it.
// `run` is light on its way over the faces and through the glass: where it is, from -1 to 1 for a word as wide as high, and how strong.
export type Word = THREE.Mesh & { look: Look; width: number; run: { uBand: { value: number }; uRun: { value: number } } };
export const solid = (text: string, high: number, { wash = ["#c084fc", "#f3e8ff"], own = 0.96, depth = 0.3, bevel = 0.015, tight }: { wash?: readonly [string, string]; own?: number; depth?: number; bevel?: number; tight?: number } = {}): Word => {
  const g = wordsOf(text, { depth, bevel, tight, segments: 20 });
  const k = high / 100;
  const width = g.width * k;
  const [from, to] = wash.map((c) => new THREE.Color(c));
  const p = g.attributes.position;
  const colours = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) c.lerpColors(from, to, Math.min(1, Math.max(0, p.getX(i) / g.width + 0.5))).toArray(colours, i * 3);
  g.setAttribute("color", new THREE.BufferAttribute(colours, 3));
  g.translate(0, -0.5, 0).scale(k, k, k);
  const run = { uBand: { value: -9 }, uRun: { value: 0 } };
  const look = polished({ vertexColors: true, roughness: 0.12, clearcoatRoughness: 0.04, envMapIntensity: 1 }, own);
  const base = look.onBeforeCompile;
  look.onBeforeCompile = (s, r) => {
    base(s, r);
    Object.assign(s.uniforms, run, { uSize: { value: k } });
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float lid; varying float vLid; varying vec3 vSpot; varying vec3 vCut;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvLid = lid; vSpot = position; vCut = normal;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vLid; varying vec3 vSpot; varying vec3 vCut; uniform float uBand; uniform float uRun; uniform float uSize;")
      .replace("#include <color_fragment>", "#include <color_fragment>\nvec3 ink = diffuseColor.rgb; vec3 spot = vSpot / uSize; diffuseColor.rgb = mix(vec3(0.010, 0.005, 0.022), ink * 0.05, vLid);")
      .replace("totalEmissiveRadiance += diffuseColor.rgb * uOwn;", "totalEmissiveRadiance += uOwn * vLid * mix(vec3(0.42, 0.21, 0.94), ink * 1.04, 0.3 + 0.7 * smoothstep(-0.6, 0.15, spot.y - 0.12 * spot.x));")
      .replace("#include <opaque_fragment>", `
        vec3 toEye = normalize(vViewPosition);
        vec3 way = normalize(refract(-toEye, normal, 0.64) + 0.5 * vec3(normal.xy, 0.0));
        vec3 through = textureLod(envMap, envMapRotation * transformDirectionByInverseViewMatrix(way, viewMatrix), roughnessToMip(0.2)).rgb;
        float slope = abs(normalize(vCut).z);
        float edge = (1.0 - vLid) * smoothstep(0.1, 0.5, slope);
        float d = spot.x * 0.86 + spot.y * 0.42 - spot.z * 0.9 - uBand;
        float core = exp(-d * d * 60.0);
        float wide = exp(-d * d * 7.0);
        outgoingLight *= mix(mix(0.85, 0.3, edge), 1.0, vLid);
        vec3 violet = vec3(0.27, 0.075, 0.95);
        outgoingLight += (1.0 - vLid) * (violet * 0.012 + 0.05 * min(through * through, vec3(4.0)));
        outgoingLight += edge * violet * 1.5;
        outgoingLight += uRun * mix(vec3(0.62, 0.34, 1.0) * wide * 0.5 + vec3(1.0, 0.93, 1.0) * core * 0.8, vec3(1.0) * (core * 0.32 + wide * 0.08), vLid);
        #include <opaque_fragment>`);
  };
  return mark(Object.assign(new THREE.Mesh(g, look), { look, width, run }), width, k);
};

// A face without a body: the page itself, standing in the room.
export const decal = (w: number, h: number, map: THREE.Texture): THREE.Mesh & { look: Look } => {
  const look = polished({ map, transparent: true, depthWrite: false, envMapIntensity: 0, clearcoat: 0, roughness: 1, side: THREE.DoubleSide }, 1);
  return mark(Object.assign(new THREE.Mesh(new THREE.PlaneGeometry(w / 100, h / 100), look), { look }), w / 100, h / 100);
};

// A picture taken apart into blocks, one for every pixel, each of which can be put where it is wanted. The whole is one unit high.
type Block = { at: THREE.Vector3; colour: THREE.Color; i: number; j: number };
export type Cells = THREE.InstancedMesh & { homes: Block[]; put: (of: (n: number, home: THREE.Vector3) => Stand | null) => void; look: Look; size: number };
type BlockLook = { thick?: number; own?: number; gap?: number };
export const blocksOf = (homes: Block[], size: number, wide: number, { thick = 1, own = 0.8, gap = 0 }: BlockLook = {}): Cells => {
  const look = polished({ roughness: 0.42, clearcoat: 0.25, envMapIntensity: 0.5 }, own, 0.1);
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(size * (1 - gap), size * (1 - gap), size * thick), look, homes.length);
  mesh.frustumCulled = false;
  homes.forEach(({ colour }, n) => mesh.setColorAt(n, colour));
  const one = new THREE.Object3D();
  const put: Cells["put"] = (of) => {
    homes.forEach(({ at }, n) => {
      const p = of(n, at);
      stand(one, p ?? { s: 0 });
      if (!p) one.scale.setScalar(0);
      one.updateMatrix();
      mesh.setMatrixAt(n, one.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  put((_, at) => ({ x: at.x, y: at.y, z: at.z }));
  return mark(Object.assign(mesh, { homes, put, look, size }), wide, 1);
};
type Pixels = { data: Uint8ClampedArray; cols: number; rows: number };
const inkOf = ({ data, cols }: Pixels, i: number, j: number) => {
  const o = (j * cols + i) * 4;
  return data[o + 3] < 128 ? null : new THREE.Color().setRGB(data[o] / 255, data[o + 1] / 255, data[o + 2] / 255, THREE.SRGBColorSpace);
};
export const cellsOf = (from: Pixels, more?: BlockLook): Cells => {
  const { cols, rows } = from;
  const homes: Block[] = [];
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const colour = inkOf(from, i, j);
      if (colour) homes.push({ at: v3((i - (cols - 1) / 2) / rows, ((rows - 1) / 2 - j) / rows, 0), colour, i, j });
    }
  return blocksOf(homes, 1 / rows, cols / rows, more);
};
// The head of a player: a cube of eight blocks a side with its face, its sides and its hair.
export const headOf = ([front, back, right, left, top]: Pixels[], more?: BlockLook): Cells => {
  const homes: Block[] = [];
  const E = 7;
  for (let k = 0; k <= E; k++)
    for (let j = 0; j <= E; j++)
      for (let i = 0; i <= E; i++) {
        const colour = k === E ? inkOf(front, i, j) : j === 0 ? inkOf(top, i, k) : i === 0 ? inkOf(left, k, j) : i === E ? inkOf(right, E - k, j) : k === 0 ? inkOf(back, E - i, j) : null;
        if (colour) homes.push({ at: v3((i - 3.5) / 8, (3.5 - j) / 8, (k - 3.5) / 8), colour, i: i + 8 * k, j });
      }
  return blocksOf(homes, 1 / 8, 1, more);
};
// The pixels of a picture whose points are `cell` px large, or of a small drawing.
export const pixelsOf = (image: HTMLImageElement, x: number, y: number, w: number, h: number, cell: number) => {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [image.naturalWidth, image.naturalHeight];
  const c = canvas.getContext("2d", { willReadFrequently: true })!;
  c.drawImage(image, 0, 0);
  const [cols, rows] = [Math.round(w / cell), Math.round(h / cell)];
  const data = new Uint8ClampedArray(cols * rows * 4);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) data.set(c.getImageData(Math.floor(x + (i + 0.5) * cell), Math.floor(y + (j + 0.5) * cell), 1, 1).data, (j * cols + i) * 4);
  return { data, cols, rows };
};
export const drawnPixels = (cols: number, rows: number, draw: (c: CanvasRenderingContext2D) => void) => {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [cols, rows];
  const c = canvas.getContext("2d", { willReadFrequently: true })!;
  draw(c);
  return { data: c.getImageData(0, 0, cols, rows).data, cols, rows };
};

// Holds a thing in front of the lens as part of the page: its middle in px of the frame, at that depth, at the size it is drawn in.
export const pin = (o: THREE.Object3D, camera: THREE.PerspectiveCamera, lens: { x: number; y: number }, { x, y, depth = 8, k = 1, rx = 0, ry = 0, rz = 0 }: { x: number; y: number; depth?: number; k?: number; rx?: number; ry?: number; rz?: number }) => {
  o.position.set(((x - 540 - lens.x) * depth) / 1700, (-(y - 960 - lens.y) * depth) / 1700, -depth).applyMatrix4(camera.matrixWorld);
  o.quaternion.copy(camera.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler((rx * Math.PI) / 180, (ry * Math.PI) / 180, (rz * Math.PI) / 180, "YXZ")));
  o.scale.setScalar((k * 100 * depth) / 1700);
};

// Brings a thing from where it stands to such a place in front of the lens, `p` of the way.
export const hold = (o: THREE.Object3D, camera: THREE.PerspectiveCamera, lens: { x: number; y: number }, to: Parameters<typeof pin>[3], p: number) => {
  const [at, turn, size] = [o.position.clone(), o.quaternion.clone(), o.scale.x];
  pin(o, camera, lens, to);
  o.position.lerpVectors(at, o.position.clone(), p);
  o.quaternion.slerpQuaternions(turn, o.quaternion.clone(), p);
  o.scale.setScalar(size + (o.scale.x - size) * p);
};

// Light without a body: a soft pool of it behind things, and a thread that carries a pulse.
const additive = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } as const;
export type Glow = THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> & { power: { value: number } };
export const glow = (w: number, h: number, colour = VIOLET, power = 0.5, sharp = 2): Glow => {
  const u = { power: { value: power }, tint: { value: new THREE.Color(colour) } };
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.ShaderMaterial({ ...additive, uniforms: u, vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: `uniform float power; uniform vec3 tint; varying vec2 vUv; void main(){ float d = clamp(1.0 - length(vUv * 2.0 - 1.0), 0.0, 1.0); gl_FragColor = vec4(tint * power * pow(d, ${sharp.toFixed(2)}), 0.0); }` }),
  );
  return Object.assign(m, { power: u.power });
};
// `drawn` 0 to 1 is how much of it is there; the pulse sits at `at` (0 to 1, outside of that there is none).
export type Wire = THREE.Mesh & { drawn: { value: number }; at: { value: number }; power: { value: number }; rest: { value: number }; curve: THREE.Curve<THREE.Vector3> };
export const wire = (curve: THREE.Curve<THREE.Vector3>, { r = 0.022, colour = VIOLET, long = 0.12 }: { r?: number; colour?: string; long?: number } = {}): Wire => {
  const u = { drawn: { value: 1 }, at: { value: -1 }, power: { value: 1 }, rest: { value: 0.8 }, tint: { value: new THREE.Color(colour) }, tail: { value: long } };
  const m = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 240, r, 10),
    new THREE.ShaderMaterial({
      uniforms: u,
      transparent: true,
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: "uniform float drawn; uniform float at; uniform float power; uniform float rest; uniform float tail; uniform vec3 tint; varying vec2 vUv; void main(){ if (vUv.x > drawn) discard; float d = vUv.x - at; float p = d > 0.0 ? exp(-d * d * 60000.0) : exp(d / tail * 3.0); if (at < 0.0 || at > 1.0) p = 0.0; vec3 c = tint * rest + (mix(tint, vec3(1.0), 0.75 * p) * 3.4 * p) * power; gl_FragColor = vec4(c, 1.0); }",
    }),
  );
  return Object.assign(m, { drawn: u.drawn, at: u.at, power: u.power, rest: u.rest, curve });
};

// The art of an item as a thing: every pixel of the picture is a block, the way a dropped item looks in the game.
export type Art = { x: number; y: number; w: number; h: number; cell: number };
export const itemOf = (image: HTMLImageElement, { x, y, w, h, cell }: Art, thick = 1) => cellsOf(pixelsOf(image, x, y, w, h, cell), { thick, own: 0.72 });
