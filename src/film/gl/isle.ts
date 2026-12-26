import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { built, MEADOW } from "../island/voxel";
import { bodyTexture, textureOf } from "./pictures";

// The island and its player as real geometry, one unit per block, y up. The player looks towards +z.
const spec = MEADOW;
const b = built(spec);
export const FEET = new THREE.Vector3(b.axis[0] / spec.bs, -b.standY / spec.bs, b.axis[2] / spec.bs);
// It stands in still, black water, which gives it back.
export const FLOOR = -0.92;
const shore = new THREE.Plane(new THREE.Vector3(0, 1, 0), -FLOOR);
const dry = [shore];
// The island with its water, that much lower.
export const sinkTo = (root: THREE.Object3D, by: number) => {
  root.position.y = -by;
  shore.constant = by - FLOOR;
  return FLOOR - by;
};
const SHADE = [0.4, 0.62, 0.82, 1];

const terrain = () => {
  const lists = new Map<string, THREE.BufferGeometry[]>();
  for (const f of b.faces) {
    if (f.group === "player") continue;
    const deco = f.kind === "deco";
    const turn = deco ? ((f.rot.includes("-") ? -45 : 45) * Math.PI) / 180 : 0;
    const ux = deco ? ([Math.cos(turn), 0, -Math.sin(turn)] as const) : f.ux;
    const cell = [0, 1, 2].map((i) => f.c[i] / spec.bs + (deco ? 0 : f.n[i] * 0.5));
    const block = (d: readonly number[]) => b.solid(Math.round(cell[0] + d[0]), Math.round(-(cell[1] + d[1]) - 0.5), Math.round(cell[2] + d[2]));
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => {
      const p = [0, 1, 2].map((i) => (f.c[i] + (ux[i] * u * f.w) / 2 + (f.uy[i] * v * f.h) / 2) / spec.bs);
      const [s, t] = [f.ux.map((x) => x * u), f.uy.map((x) => x * v)];
      const [a, c, d] = [block(s), block(t), block([0, 1, 2].map((i) => s[i] + t[i]))].map(Number);
      const open = deco ? 1 : SHADE[a && c ? 0 : 3 - a - c - d];
      const deep = p[1] > 0 ? Math.max(0.12, 1 - p[1] * 0.26) : 1;
      return { p: [p[0], -p[1], p[2]], uv: [(u + 1) / 2, (1 - v) / 2], c: open * deep };
    });
    const flip = corners[0].c + corners[2].c < corners[1].c + corners[3].c;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(corners.flatMap((q) => q.p), 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(corners.flatMap(() => (deco ? [0, 1, 0] : [f.n[0], -f.n[1], f.n[2]])), 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(corners.flatMap((q) => q.uv), 2));
    g.setAttribute("color", new THREE.Float32BufferAttribute(corners.flatMap((q) => [q.c, q.c, q.c]), 3));
    g.setIndex(flip ? [0, 3, 1, 1, 3, 2] : [0, 3, 2, 0, 2, 1]);
    const key = `${deco}|${f.tex}`;
    lists.set(key, [...(lists.get(key) ?? []), g]);
  }
  return lists;
};

// Limbs are boxes with a picture per side; they hang from their joint.
type Sides = { front: string; back: string; left: string; right: string; top: string; bottom: string };
const limb = (w: number, h: number, d: number, sides: Sides, look: (map: THREE.Texture) => THREE.Material) => {
  const m = [sides.right, sides.left, sides.top, sides.bottom, sides.front, sides.back].map((name) => look(bodyTexture(name)));
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w / 16, h / 16, d / 16), m);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
};

export const isleModel = () => {
  // Light that runs over the ground: a ring around the player and what it leaves behind.
  // `uDrain` 0 to 1 takes the colour and most of the light out of everything further from him than `uBack`.
  const ring = { uAt: { value: FEET.clone() }, uRing: { value: 0 }, uPower: { value: 0 }, uTrail: { value: 0 }, uTint: { value: new THREE.Color("#6ff5dc") }, uDrain: { value: 0 }, uBack: { value: -10 } };
  const lit = <T extends THREE.Material>(m: T, share = 1) => {
    m.clippingPlanes = dry;
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, ring);
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vGround;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvGround = (modelMatrix * vec4(position, 1.0)).xyz;");
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vGround; uniform vec3 uAt; uniform float uRing; uniform float uPower; uniform float uTrail; uniform vec3 uTint; uniform float uDrain; uniform float uBack;")
        .replace("#include <map_fragment>", "#include <map_fragment>\nfloat far0 = length(vGround.xz - uAt.xz) + max(0.0, uAt.y - vGround.y) * 0.35; float dry0 = uDrain * smoothstep(-0.5, 0.3, far0 - uBack);\nfloat grey = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)); diffuseColor.rgb = max(vec3(0.0), mix(vec3(grey), diffuseColor.rgb, mix(1.32, 0.0, dry0))) * mix(1.0, 0.3, dry0);")
        .replace("#include <emissivemap_fragment>", `
          float away = length(vGround.xz - uAt.xz) + max(0.0, uAt.y - vGround.y) * 0.35;
          float d = away - uRing;
          float line = exp(-d * d * 9.0) + 0.35 * exp(-d * d * 1.1);
          float wake = d < 0.0 ? exp(d * 0.55) : 0.0;
          totalEmissiveRadiance += ${share.toFixed(2)} * uTint * (diffuseColor.rgb * 2.2 + 0.16) * (line * uPower + wake * uTrail);
          totalEmissiveRadiance += vec3(1.0) * exp(-d * d * 60.0) * uPower * ${(0.55 * share).toFixed(3)};`);
    };
    return m;
  };
  const root = new THREE.Group();
  for (const [key, list] of terrain()) {
    const [deco, tex] = key.split("|");
    const mesh = new THREE.Mesh(mergeGeometries(list), lit(new THREE.MeshStandardMaterial({ map: textureOf(tex), vertexColors: true, roughness: 0.92, alphaTest: deco === "true" ? 0.5 : 0, side: deco === "true" ? THREE.DoubleSide : THREE.FrontSide })));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);
  }

  const steve = new THREE.Group();
  steve.position.copy(FEET);
  const skin: THREE.MeshStandardMaterial[] = [];
  const look = (map: THREE.Texture) => {
    const m = lit(new THREE.MeshStandardMaterial({ map, roughness: 0.8, emissive: new THREE.Color("#8ff7e4"), emissiveIntensity: 0 }), 0.12);
    skin.push(m);
    return m;
  };
  const arm: Sides = { front: "arm_front", back: "arm_front", left: "arm_side", right: "arm_side", top: "arm_top", bottom: "arm_top" };
  const leg: Sides = { front: "leg_front", back: "leg_front", left: "leg_side", right: "leg_side", top: "leg_side", bottom: "leg_side" };
  const joint = (x: number, y: number, mesh: THREE.Mesh, down: number) => {
    const g = new THREE.Group();
    g.position.set(x / 16, y / 16, 0);
    mesh.position.y = down / 16;
    g.add(mesh);
    steve.add(g);
    return g;
  };
  const armL = joint(-6, 22, limb(4, 12, 4, arm, look), -4);
  const armR = joint(6, 22, limb(4, 12, 4, arm, look), -4);
  joint(-2, 12, limb(4, 12, 4, leg, look), -6);
  joint(2, 12, limb(4, 12, 4, leg, look), -6);
  joint(0, 24, limb(8, 12, 4, { front: "body_front", back: "body_back", left: "arm_top", right: "arm_top", top: "body_back", bottom: "leg_side" }, look), -6);
  const head = joint(0, 24, limb(8, 8, 8, { front: "head_front", back: "head_back", left: "head_side", right: "head_side_r", top: "head_top", bottom: "arm_top" }, look), 4);
  root.add(steve);

  const lamp = new THREE.DirectionalLight("#fff0dc", 4.2);
  lamp.position.set(-9, 12, 5.5);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(2048, 2048);
  Object.assign(lamp.shadow.camera, { left: -7.5, right: 7.5, top: 7.5, bottom: -7.5, near: 1, far: 34 });
  lamp.shadow.bias = -0.0006;
  lamp.shadow.normalBias = 0.02;
  // Two lamps behind it draw its edges against the dark.
  const back = new THREE.DirectionalLight("#9d86ff", 5);
  back.position.set(10, 4, -7);
  const cold = new THREE.DirectionalLight("#7ab8ff", 1.6);
  cold.position.set(-11, 3, -6);
  const sky = new THREE.HemisphereLight("#8f8ac0", "#2a1246", 0.7);
  const flash = new THREE.PointLight("#8ff7e4", 0, 12, 1.4);
  flash.position.copy(FEET).add(new THREE.Vector3(0, 1.3, 0.6));
  return { root, steve, head, armL, armR, skin, ring, lamp, back, cold, sky, flash };
};
export type Isle = ReturnType<typeof isleModel>;
