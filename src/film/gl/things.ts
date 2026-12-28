import * as THREE from "three";
import { FontLoader } from "three/addons/loaders/FontLoader.js";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { dice, hit } from "../kit/ease";
import { smallest, type Ctx } from "../kit/paint";
import { rendererOf } from "./engine";
import type_ from "./type.json";

// One unit is 100 px of the frame at the distance the camera stands at home.
export const v3 = (x: number, y: number, z = 0) => new THREE.Vector3(x, y, z);
const rad = Math.PI / 180;
// Where a thing is, its turns in degrees, its size.
export type Stand = { x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number; s?: number };
export const stand = <T extends THREE.Object3D>(o: T, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1 }: Stand): T => {
  o.visible = s > 0.002;
  o.position.set(x, y, z);
  o.rotation.set(rx * rad, ry * rad, rz * rad, "YXZ");
  o.scale.setScalar(Math.max(1e-4, s));
  return o;
};
// Tells the engine how large a thing is, so it can see how fast it moves.
export const mark = <T extends THREE.Object3D>(o: T, w: number, h: number): T => ((o.userData.mark = [w, h]), o);

// What metal and glass reflect: a studio with long soft lamps in the colours of the film.
export type Studio = { wall: string; lamps: readonly [string, string, string]; power?: number };
export const studio = ({ wall, lamps, power = 1 }: Studio) => {
  const scene = new THREE.Scene();
  const lamp = (w: number, h: number, at: readonly [number, number, number], colour: string, k: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(colour).multiplyScalar(k * power), side: THREE.DoubleSide }));
    m.position.set(...at);
    m.lookAt(0, 0, 0);
    scene.add(m);
  };
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(30), new THREE.MeshBasicMaterial({ color: wall, side: THREE.BackSide })));
  lamp(13, 2.4, [0, 10, 2], lamps[0], 11);
  lamp(1.6, 13, [-9.5, 1, 1.5], lamps[1], 10);
  lamp(1.2, 13, [9.5, 1, 0], lamps[2], 9);
  lamp(9, 1, [0, -8, 5], lamps[1], 2);
  lamp(7, 2.4, [-2, 5, 10], lamps[0], 1.6);
  return new THREE.PMREMGenerator(rendererOf()).fromScene(scene, 0.012, 0.1, 100, { size: 512 }).texture;
};

const roundRect = (w: number, h: number, r: number) => {
  const s = new THREE.Shape();
  const [x, y] = [w / 2, h / 2];
  s.moveTo(-x + r, -y).lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0, false).lineTo(x, y - r).absarc(x - r, y - r, r, 0, Math.PI / 2, false).lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false).lineTo(-x, -y + r).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
};
const bodyOf = (w: number, h: number, d: number, r: number, bevel = Math.min(0.03, d * 0.3)) =>
  new THREE.ExtrudeGeometry(roundRect(w - 2 * bevel, h - 2 * bevel, Math.max(0.001, r - bevel)), { depth: d - 2 * bevel, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 14 }).translate(0, 0, -d / 2 + bevel);
const faceOf = (w: number, h: number, r: number) => {
  const g = new THREE.ShapeGeometry(roundRect(w, h, r), 16);
  const p = g.attributes.position;
  g.setAttribute("uv", new THREE.Float32BufferAttribute(Array.from({ length: p.count }, (_, i) => [p.getX(i) / w + 0.5, p.getY(i) / h + 0.5]).flat(), 2));
  return g;
};

// A card with a drawing on it. It is drawn again only when `state` says something new. Sizes are in px of the frame.
export type Draw = (c: Ctx, b: number) => void;
export type CardPlan = { r?: number; d?: number; dense?: number; edge?: string; state?: (b: number) => string | number; back?: Draw; metal?: number; gloss?: number; shadow?: boolean };
export type Card = THREE.Group & { w: number; h: number; lit: (v: number) => void; paint: (b: number) => void; story: number };
export const cardOf = (w: number, h: number, draw: Draw, { r = 40, d = 0.16, dense = 1.6, edge = "#17131f", state, back, metal = 0.6, gloss = 0.45, shadow = true }: CardPlan = {}): Card => {
  const g = new THREE.Group();
  const sheet = (own: Draw) => {
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = [Math.round(w * dense), Math.round(h * dense)];
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 16;
    map.minFilter = THREE.LinearMipmapLinearFilter;
    const look = new THREE.MeshPhysicalMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.96, roughness: gloss ? 0.4 : 1, clearcoat: gloss, clearcoatRoughness: 0.2, envMapIntensity: 0.35 });
    const c = canvas.getContext("2d")!;
    const paint = (b: number) => {
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, canvas.width, canvas.height);
      c.setTransform(dense, 0, 0, dense, 0, 0);
      own(c, b);
      map.needsUpdate = true;
    };
    return { look, paint };
  };
  const [W, H, R] = [w / 100, h / 100, Math.min(r, w / 2, h / 2) / 100];
  const front = sheet(draw);
  const plate = faceOf(W - 0.01, H - 0.01, R);
  const a = new THREE.Mesh(plate, front.look);
  a.position.z = d / 2 + 0.004;
  const body = new THREE.Mesh(bodyOf(W, H, d, R), new THREE.MeshPhysicalMaterial({ color: edge, metalness: metal, roughness: 0.32, clearcoat: 0.6, envMapIntensity: 0.9 }));
  body.castShadow = shadow;
  g.add(body, a);
  const other = back ? sheet(back) : null;
  if (other) {
    const m = new THREE.Mesh(plate, other.look);
    m.position.z = -d / 2 - 0.004;
    m.rotation.y = Math.PI;
    g.add(m);
  }
  let last: string | number | null = null;
  const it: Card = Object.assign(g, {
    w: W,
    h: H,
    story: Infinity,
    lit: (v: number) => {
      front.look.emissiveIntensity = 0.96 * v;
      if (other) other.look.emissiveIntensity = 0.96 * v;
    },
    paint: (b: number) => {
      const now = state ? state(b) : "";
      if (now === last) return;
      last = now;
      smallest.px = Infinity;
      front.paint(b);
      it.story = smallest.px;
      other?.paint(b);
    },
  });
  return mark(it, W, H);
};

const CAP = 0.71;
let font: ReturnType<FontLoader["parse"]> | null = null;
const glyphs = new Map<string, THREE.BufferGeometry>();
const glyphOf = (c: string, depth: number, bevel: number) => {
  const key = `${c}|${depth}|${bevel}`;
  const known = glyphs.get(key);
  if (known) return known;
  font ??= new FontLoader().parse(type_ as never);
  const g = new THREE.ExtrudeGeometry(font.generateShapes(c, 1 / CAP), { depth: Math.max(0.001, depth - 2 * bevel), bevelEnabled: true, bevelSize: bevel, bevelOffset: -bevel * 0.6, bevelThickness: bevel, bevelSegments: 4, curveSegments: 16 });
  g.deleteAttribute("uv");
  const made = toCreasedNormals(g.translate(0, 0, -depth / 2 + bevel), 0.55);
  glyphs.set(key, made);
  return made;
};
// Words as solid letters, `high` px from the foot of a capital to its top, around their own middle. Every letter is a thing of its own, turning around its middle.
export type Finish = { ink: string; metal?: number; rough?: number; glow?: number; env?: number; coat?: number };
export const finish = ({ ink, metal = 0, rough = 0.3, glow = 0, env = 1, coat = 0.7 }: Finish) => new THREE.MeshPhysicalMaterial({ color: ink, metalness: metal, roughness: rough, clearcoat: coat, clearcoatRoughness: 0.12, envMapIntensity: env, emissive: ink, emissiveIntensity: glow });
export type Letters = THREE.Group & { each: THREE.Group[]; homes: number[]; wide: number; high: number; look: THREE.MeshPhysicalMaterial };
export const lettersOf = (words: string, high: number, look: Finish | THREE.MeshPhysicalMaterial, { depth = 0.26, bevel = 0.022, tight = -0.045 }: { depth?: number; bevel?: number; tight?: number } = {}): Letters => {
  const g = new THREE.Group();
  const k = high / 100;
  const skin = look instanceof THREE.Material ? look : finish(look);
  let x = 0;
  const each: THREE.Group[] = [];
  const mids: number[] = [];
  for (const c of words) {
    const glyph = (type_.glyphs as Record<string, { ha: number }>)[c];
    if (!glyph) throw new Error(`No letter ${c}`);
    const wide = glyph.ha / type_.resolution / CAP;
    if (c.trim()) {
      const one = new THREE.Group();
      const m = new THREE.Mesh(glyphOf(c, depth, bevel), skin);
      m.castShadow = m.receiveShadow = true;
      m.position.set(-wide / 2, -0.5, 0);
      one.add(m);
      mids.push(x + wide / 2);
      each.push(one);
      g.add(one);
    }
    x += wide + tight / CAP;
  }
  const all = x - tight / CAP;
  each.forEach((o, i) => o.position.set((mids[i] -= all / 2) * k, 0, 0));
  each.forEach((o) => o.scale.setScalar(k));
  each.forEach((o) => mark(o, 0.6, 1));
  return Object.assign(mark(g, all * k, k), { each, homes: mids.map((m) => m * k), wide: all * k, high: k, look: skin });
};

// Words built of small cubes, so they can fall apart. `rows` cubes are as high as a capital.
export type Crumbs = THREE.InstancedMesh & { homes: { x: number; y: number; z: number; r: number; u: number }[]; put: (of: (h: { x: number; y: number; z: number; r: number; u: number }, n: number) => (Stand & { q?: number }) | null) => void };
export const crumbsOf = (words: string, high: number, look: Finish, { rows = 26, deep = 3, weight = 700 }: { rows?: number; deep?: number; weight?: number } = {}): Crumbs => {
  const size = Math.round(rows / CAP);
  const canvas = document.createElement("canvas");
  const c = canvas.getContext("2d", { willReadFrequently: true })!;
  const type = `${weight} ${size * 4}px "Geist Flex"`;
  c.font = type;
  c.letterSpacing = `${-0.03 * size * 4}px`;
  const cols = Math.ceil(c.measureText(words).width / 4) + 2;
  [canvas.width, canvas.height] = [cols * 4, (rows + 8) * 4];
  c.font = type;
  c.letterSpacing = `${-0.03 * size * 4}px`;
  c.fillText(words, 4, (rows + 4) * 4);
  const data = c.getImageData(0, 0, canvas.width, canvas.height).data;
  const unit = high / 100 / rows;
  const r = dice(words.length * 7 + rows);
  const homes: Crumbs["homes"] = [];
  for (let j = 0; j < rows + 8; j++) for (let i = 0; i < cols; i++) {
    let sum = 0;
    for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) sum += data[((j * 4 + b) * canvas.width + i * 4 + a) * 4 + 3];
    if (sum < 16 * 120) continue;
    for (let k = 0; k < deep; k++) homes.push({ x: (i - cols / 2 + 0.5) * unit, y: (rows / 2 + 4 - j - 0.5) * unit, z: (k - (deep - 1) / 2) * unit, r: r(), u: i / cols });
  }
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(unit * 0.97, unit * 0.97, unit * 0.97), finish(look), homes.length);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  const one = new THREE.Object3D();
  const put: Crumbs["put"] = (of) => {
    homes.forEach((h, n) => {
      const p = of(h, n);
      if (p) stand(one, { x: h.x, y: h.y, z: h.z, ...p });
      else one.scale.setScalar(0);
      one.updateMatrix();
      mesh.setMatrixAt(n, one.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  put(() => ({}));
  return mark(Object.assign(mesh, { homes, put }), cols * unit, high / 100);
};

// The gem of the films: eight sides, a flat crown and a long point, cut here.
export const gemOf = (size: number, ink = "#8b3fe8", inside = "#d9b8ff"): THREE.Group => {
  const ring = (r: number, y: number, n: number, off = 0) => Array.from({ length: n }, (_, i) => v3(r * Math.cos(((i + off) / n) * 2 * Math.PI), y, r * Math.sin(((i + off) / n) * 2 * Math.PI)));
  const [table, girdle, low] = [ring(0.62, 0.46, 8, 0.5), ring(1, 0.14, 8), ring(0.62, -0.38, 8, 0.5)];
  const tip = v3(0, -1, 0);
  const top = v3(0, 0.46, 0);
  const faces: THREE.Vector3[] = [];
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    faces.push(top, table[j], table[i], table[i], girdle[j], girdle[i], table[i], table[j], girdle[j], girdle[i], girdle[j], low[i], girdle[j], low[j], low[i], low[i], low[j], tip);
  }
  const g = new THREE.BufferGeometry().setFromPoints(faces);
  g.computeVertexNormals();
  const [a, b] = [new THREE.Color(ink), new THREE.Color(inside)];
  const r = dice(9);
  const colours: number[] = [];
  for (let i = 0; i < faces.length; i += 3) {
    const c = a.clone().lerp(b, r() ** 1.7);
    for (let k = 0; k < 3; k++) colours.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(colours, 3));
  const m = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.08, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.5, side: THREE.DoubleSide, emissive: ink, emissiveIntensity: 0.22 }));
  m.castShadow = true;
  m.scale.setScalar(size / 200);
  return mark(new THREE.Group().add(m) as THREE.Group, size / 100, size / 100);
};

// A coin, facing the lens, with a word on it.
export const coinOf = (size: number, word: string, ink = "#ffc53a"): THREE.Group => {
  const k = size / 100;
  const g = new THREE.Group();
  const gold = finish({ ink, metal: 0.85, rough: 0.25, glow: 0.12 });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(k / 2, k / 2, k * 0.12, 64).rotateX(Math.PI / 2), gold);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(k * 0.47, k * 0.035, 16, 72), gold);
  const back = rim.clone();
  rim.position.z = k * 0.06;
  back.position.z = -k * 0.06;
  disc.castShadow = rim.castShadow = true;
  g.add(disc, rim, back);
  for (const way of [1, -1]) {
    const t = lettersOf(word, size * (word.length > 2 ? 0.27 : 0.46), finish({ ink: "#8a4f00", metal: 0.3, rough: 0.4 }), { depth: 0.12 });
    t.position.z = way * k * 0.07;
    if (way < 0) t.rotation.y = Math.PI;
    g.add(t);
  }
  return mark(g, k, k);
};

// Blocks thrown out by a hit. They fly on their own after it.
export type Burst = THREE.InstancedMesh & { run: (b: number) => boolean };
export type BurstPlan = { at: number; n?: number; inks: readonly string[]; from?: readonly [number, number, number]; power?: number; up?: number; size?: number; life?: number; flat?: number; fall?: number; wide?: number; glow?: number; seed?: number };
export const burstOf = ({ at, n = 46, inks, from = [0, 0, 0], power = 7, up = 3, size = 0.22, life = 2.4, flat = 1, fall = 7, wide = 0.4, glow = 0.15, seed = 1 }: BurstPlan): Burst => {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.45, emissive: 0xffffff, emissiveIntensity: 0, envMapIntensity: 0.8 }), n);
  void glow;
  mesh.frustumCulled = false;
  mesh.castShadow = true;
  const r = dice(seed * 97 + n);
  const bits = Array.from({ length: n }, (_, i) => {
    const a = r() * 2 * Math.PI;
    const e = Math.acos(2 * r() - 1);
    const k = power * (0.35 + 0.75 * r());
    mesh.setColorAt(i, new THREE.Color(inks[i % inks.length]));
    return { o: [Math.cos(a) * wide * r(), Math.sin(a) * wide * r(), 0], v: [Math.sin(e) * Math.cos(a) * k, Math.abs(Math.cos(e)) * k * 0.7 + up * r(), Math.sin(e) * Math.sin(a) * k * flat], s: size * (0.4 + 0.9 * r()), w: [r() * 9 - 4.5, r() * 9 - 4.5], l: life * (0.55 + 0.45 * r()) };
  });
  const one = new THREE.Object3D();
  const run = (b: number) => {
    const t = b - at;
    mesh.visible = t > 0 && t < life;
    if (!mesh.visible) return false;
    // The air takes the first speed away quickly.
    const d = (1 - Math.exp(-1.7 * t)) / 1.7;
    bits.forEach(({ o, v, s, w, l }, i) => {
      one.position.set(from[0] + o[0] + v[0] * d, from[1] + o[1] + v[1] * d - 0.5 * fall * t * t * 0.45, from[2] + o[2] + v[2] * d);
      one.rotation.set(w[0] * t, w[1] * t, 0);
      one.scale.setScalar(Math.max(1e-4, s * Math.max(0, 1 - (t / l) ** 3)));
      one.updateMatrix();
      mesh.setMatrixAt(i, one.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    return t < 1.2;
  };
  return Object.assign(mesh, { run });
};

// A soft pool of light without a body.
export type Glow = THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> & { power: { value: number }; tint: { value: THREE.Color } };
export const glowOf = (w: number, h: number, colour: string, power = 0.5, soft = 2): Glow => {
  const u = { power: { value: power }, tint: { value: new THREE.Color(colour) } };
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: u, vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: `uniform float power; uniform vec3 tint; varying vec2 vUv; void main(){ float d = clamp(1.0 - length(vUv * 2.0 - 1.0), 0.0, 1.0); gl_FragColor = vec4(tint * power * pow(d, ${soft.toFixed(2)}), 0.0); }` }),
  );
  return Object.assign(m, u);
};
// A sharp ring that runs over the ground after a hit.
export const ringOf = (at: number, colour: string, { reach = 7, long = 1.3, power = 1.2 }: { reach?: number; long?: number; power?: number } = {}) => {
  const u = { p: { value: 0 }, k: { value: 0 }, tint: { value: new THREE.Color(colour) } };
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(2 * reach, 2 * reach).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: u, vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "uniform float p; uniform float k; uniform vec3 tint; varying vec2 vUv; void main(){ float r = length(vUv * 2.0 - 1.0); float d = (r - p) / 0.06; gl_FragColor = vec4(tint * k * exp(-d * d) * step(r, 1.0), 0.0); }" }),
  );
  return Object.assign(m, {
    run: (b: number) => {
      m.visible = b > at && b < at + long;
      u.p.value = 1 - (1 - (b - at) / long) ** 3;
      u.k.value = power * hit(b, at, long * 1.6);
    },
  });
};
