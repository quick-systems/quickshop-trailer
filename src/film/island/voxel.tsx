import { Img, random, staticFile, useCurrentFrame } from "remotion";
import type { Tint } from "../core/ui";

// A floating block island built from real CSS 3D faces: "your server" in the film.
// Shading is computed per face, so every face is one div whose background layers do all of it.

type V3 = readonly [number, number, number];
type Dir = "top" | "pz" | "nz" | "px" | "nx";
type Edge = "top" | "bottom" | "left" | "right";
type Part = "head" | "armL" | "armR";
type Group = "isle" | "tree" | "player" | "deco";

type Face = {
  key: string;
  w: number;
  h: number;
  rot: string;
  tex: string;
  kind: "top" | "side" | "deco";
  n: V3;
  c: V3;
  ux: V3;
  uy: V3;
  group: Group;
  part?: Part;
  ao: string[];
  rims: { edge: Edge; out: V3 }[];
  sky: readonly [number, number];
  fog: readonly [number, number];
  glint?: boolean;
};

const ROT: Record<Dir, string> = {
  top: "rotateX(90deg)",
  pz: "",
  nz: "rotateY(180deg)",
  px: "rotateY(90deg)",
  nx: "rotateY(-90deg)",
};
const NORMAL: Record<Dir, V3> = {
  top: [0, -1, 0],
  pz: [0, 0, 1],
  nz: [0, 0, -1],
  px: [1, 0, 0],
  nx: [-1, 0, 0],
};
// Where the face's own +x and +y point in island space.
const UX: Record<Dir, V3> = {
  top: [1, 0, 0],
  pz: [1, 0, 0],
  nz: [-1, 0, 0],
  px: [0, 0, -1],
  nx: [0, 0, 1],
};
const UY: Record<Dir, V3> = {
  top: [0, 0, 1],
  pz: [0, 1, 0],
  nz: [0, 1, 0],
  px: [0, 1, 0],
  nx: [0, 1, 0],
};
const SIDES = [
  ["px", 1, 0],
  ["nx", -1, 0],
  ["pz", 0, 1],
  ["nz", 0, -1],
] as const;

const tex = (name: string) => staticFile(`mc/isle_${name}.png`);

const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (x: number, y: number, z: number): V3 => {
  const l = Math.hypot(x, y, z);
  return [x / l, y / l, z / l];
};
export const clamp = (v: number, lo = 0, hi = 1) =>
  Math.min(hi, Math.max(lo, v));
export const rgba = (c: readonly number[], a: number) =>
  `rgba(${c[0]},${c[1]},${c[2]},${clamp(a).toFixed(3)})`;
const rgb = (c: readonly number[]) =>
  `rgb(${c.map((v) => Math.round(clamp(v) * 255)).join(",")})`;
const EDGE_TO: Record<Edge, string> = {
  top: "to bottom",
  bottom: "to top",
  left: "to right",
  right: "to left",
};
const edgeOf = (f: { ux: V3; uy: V3 }, d: V3): Edge | null => {
  const x = dot(d, f.ux);
  const y = dot(d, f.uy);
  if (x > 0.5) return "right";
  if (x < -0.5) return "left";
  if (y > 0.5) return "bottom";
  if (y < -0.5) return "top";
  return null;
};

// Light rig in camera space before pitch (x right, y down, z toward the lens), used for the player.
const KEY = norm(-0.45, -0.8, 0.4);
const FILL = norm(0.9, -0.2, 0.3);
// The same rig fixed to the island (as seen from a yaw of 25 degrees), so terrain shading never changes while it orbits
// and its faces never need repainting.
const toWorld = (v: V3, deg: number): V3 => {
  const a = (deg * Math.PI) / 180;
  return [
    v[0] * Math.cos(a) - v[2] * Math.sin(a),
    v[1],
    v[0] * Math.sin(a) + v[2] * Math.cos(a),
  ];
};
const KEY_W = toWorld(KEY, 25);
const FILL_W = toWorld(FILL, 25);
const KEY_H = norm(KEY_W[0], 0, KEY_W[2]);
// A warm-neutral key from the upper left against a cool violet fill and rim.
const KEY_COOL = [1.02, 0.97, 0.9];
const KEY_WARM = [1.06, 0.95, 0.9];
const AMBIENT = [0.74, 0.72, 0.92];
const FILL_C = [0.62, 0.52, 0.94];
const SHADOW = [12, 6, 26];
const FOG = [5, 3, 16];
const RIM = [224, 204, 255];
// Rim edges facing away from the key catch the violet backlight instead.
const RIM_BACK = [168, 118, 255];
const PLAYER_GRADE = [1.06, 1.08, 1.02];
const NO_GRADE = [1, 1, 1];
export const HOT = [255, 244, 255];

const AO_COLOR = rgba(SHADOW, 0);
const aoEdge = (edge: Edge, a: number, size = 46) =>
  `linear-gradient(${EDGE_TO[edge]}, ${rgba(SHADOW, a)} 0%, ${AO_COLOR} ${size}%)`;
const aoCorner = (x: number, y: number, a: number) =>
  `radial-gradient(circle at ${x * 100}% ${y * 100}%, ${rgba(SHADOW, a)} 0%, ${AO_COLOR} 48%)`;
// The film's accent as light: the colour itself and a pale version of it.
export type Glow = { v: readonly number[]; l: readonly number[]; id: string };
export const glowOf = (tint: Tint): Glow => {
  const v = [1, 3, 5].map((i) => parseInt(tint.b.slice(i, i + 2), 16));
  return { v, l: v.map((c) => Math.round(c + (255 - c) * 0.45)), id: tint.b };
};

export type IslandSpec = {
  seed: string;
  radius: number;
  bs: number;
  depth: number;
  tree: boolean;
  // One more stone hanging under the middle.
  tip: boolean;
};
export const HOME: IslandSpec = {
  seed: "home",
  bs: 46,
  radius: 4.6,
  depth: 4,
  tree: true,
  tip: true,
};
// Without the tree, which would reach into the name over the player, and with a shorter foot, so it stands clear of the frame and of a message in front of it.
export const MEADOW: IslandSpec = { ...HOME, depth: 3, tree: false, tip: false };

type Built = {
  faces: Face[];
  standY: number;
  axis: V3;
  bottom: number;
  pivots: Record<Part, V3>;
  textures: string[];
  shadows: Blot[];
};

// A soft shadow on the ground under a prop; "drop" ones are cast along the key light (the tree canopy).
type Blot = { p: V3; rx: number; rz: number; a: number; drop?: boolean };

const makeFace = (
  key: string,
  dir: Dir,
  c: V3,
  w: number,
  h: number,
  texName: string,
  group: Group,
): Face => ({
  key,
  w,
  h,
  rot: ROT[dir],
  tex: tex(texName),
  kind: dir === "top" ? "top" : "side",
  n: NORMAL[dir],
  c,
  ux: UX[dir],
  uy: UY[dir],
  group,
  ao: [],
  rims: [],
  sky: [1, 1],
  fog: [0, 0],
});

type Mat = "grass" | "dirt" | "stone" | "deep" | "ore" | "log" | "leaves";
const TEX_OF: Record<Mat, { top: string; side: string }> = {
  grass: { top: "grass_top", side: "grass_side" },
  dirt: { top: "dirt", side: "dirt" },
  stone: { top: "stone", side: "stone" },
  deep: { top: "deep", side: "deep" },
  ore: { top: "ore", side: "ore" },
  log: { top: "log_top", side: "log" },
  leaves: { top: "leaves", side: "leaves" },
};

const buildIsland = ({ seed, radius, bs, depth, tree, tip }: IslandSpec): Built => {
  const faces: Face[] = [];
  const n = Math.ceil(radius) + 1;
  const height = new Map<string, number>();
  const wobble = (i: number, j: number) =>
    (random(`${seed}w${i},${j}`) - 0.5) * 0.9;
  for (let i = -n; i <= n; i++)
    for (let j = -n; j <= n; j++) {
      const r = Math.hypot(i, j);
      if (!(r < radius + wobble(i, j))) continue;
      const hNoise =
        Math.sin(i * 0.9 + random(seed) * 6) *
        Math.cos(j * 0.7 + random(`${seed}b`) * 6);
      height.set(
        `${i},${j}`,
        Math.max(
          1,
          Math.min(3, Math.round(1.2 + (1 - r / radius) * 1.4 + hNoise * 0.7)),
        ),
      );
    }
  const H = (i: number, j: number) => height.get(`${i},${j}`) ?? 0;

  // Voxels: level l spans y in [-(l + 1) bs, -l bs]; negative levels hang below the grass line.
  const solid = new Map<string, Mat>();
  const K = (i: number, l: number, j: number) => `${i},${l},${j}`;
  const S = (i: number, l: number, j: number) => solid.has(K(i, l, j));
  const step = radius / (depth + 0.6);
  let deepest = 1;
  for (const [k, h] of height) {
    const [i, j] = k.split(",").map(Number);
    for (let l = 0; l < h; l++)
      solid.set(K(i, l, j), l === h - 1 ? "grass" : "dirt");
    // Underside: a lumpy cone from smooth noise, so it never splits into separate pillars, plus a hanging tip.
    const lump =
      Math.sin(i * 0.8 + random(`${seed}u`) * 6) *
      Math.cos(j * 0.9 + random(`${seed}v`) * 6);
    const x = (radius - Math.hypot(i, j) + 0.55 * lump) / step;
    let under = x > 0 ? Math.min(depth, Math.ceil(x) - 1) : 0;
    if (
      tip &&
      under >= depth - 1 &&
      Math.abs(i) + Math.abs(j) <= 1 &&
      random(`${seed}k${k}`) < 0.55
    )
      under += 1;
    if (under === 1 && random(`${seed}s${k}`) < 0.14) under += 1;
    deepest = Math.max(deepest, under);
    for (let m = 1; m <= under; m++) {
      const r = random(`${seed}m${k}${m}`);
      const mat: Mat =
        m === 1
          ? "dirt"
          : m === 2
            ? r < 0.5
              ? "dirt"
              : "stone"
            : m < depth && m < under
              ? "stone"
              : r < 0.16
                ? "ore"
                : "deep";
      solid.set(K(i, -m, j), mat);
    }
  }
  const shadows: Blot[] = [];
  const treeAt = { i: -2, j: -1 };
  const base = H(treeAt.i, treeAt.j);
  const put = (a: number, l: number, c: number, mat: Mat) => {
    if (!S(treeAt.i + a, base + l, treeAt.j + c))
      solid.set(K(treeAt.i + a, base + l, treeAt.j + c), mat);
  };
  if (tree) {
    for (let l = 0; l < 3; l++) put(0, l, 0, "log");
    for (let a = -1; a <= 1; a++)
      for (let c = -1; c <= 1; c++) put(a, 3, c, "leaves");
    for (const [a, c] of [
      [2, 0],
      [-2, 0],
      [0, 2],
      [0, -2],
    ])
      if (random(`${seed}x${a}${c}`) < 0.5) put(a, 3, c, "leaves");
    for (let a = -1; a <= 1; a++)
      for (let c = -1; c <= 1; c++)
        if (Math.abs(a) + Math.abs(c) < 2 || random(`${seed}y${a}${c}`) < 0.3)
          put(a, 4, c, "leaves");
    // Contact shadow round the foot of the trunk, then the canopy's soft shadow cast along the key light.
    shadows.push({
      p: [treeAt.i * bs, -base * bs, treeAt.j * bs],
      rx: 0.85 * bs,
      rz: 0.85 * bs,
      a: 0.4,
    });
    shadows.push({
      p: [treeAt.i * bs, -(base + 3.6) * bs, treeAt.j * bs],
      rx: 1.8 * bs,
      rz: 1.8 * bs,
      a: 0.5,
      drop: true,
    });
  }

  const fogAt = (y: number) =>
    0.55 * Math.pow(clamp(y / ((deepest + 0.4) * bs)), 0.9);
  for (const [k, mat] of solid) {
    const [i, l, j] = k.split(",").map(Number);
    const cx = i * bs;
    const cy = -(l + 0.5) * bs;
    const cz = j * bs;
    const group: Group = mat === "log" || mat === "leaves" ? "tree" : "isle";
    const colTop = group === "tree" || l >= H(i, j) ? l : H(i, j) - 1;
    const sky = 1 - 0.07 * (colTop - l);
    if (!S(i, l + 1, j)) {
      const f = makeFace(
        `t${k}`,
        "top",
        [cx, -(l + 1) * bs, cz],
        bs,
        bs,
        TEX_OF[mat].top,
        group,
      );
      for (const [, di, dj] of SIDES) {
        const d: V3 = [di, 0, dj];
        const e = edgeOf(f, d)!;
        if (S(i + di, l + 1, j + dj))
          f.ao.push(aoEdge(e, group === "tree" ? 0.38 : 0.6));
        else if (!S(i + di, l, j + dj)) f.rims.push({ edge: e, out: d });
      }
      for (const [di, dj] of [
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1],
      ])
        if (
          S(i + di, l + 1, j + dj) &&
          !S(i + di, l + 1, j) &&
          !S(i, l + 1, j + dj)
        )
          f.ao.push(aoCorner(di > 0 ? 1 : 0, dj > 0 ? 1 : 0, 0.52));
      faces.push(f);
    }
    for (const [dir, di, dj] of SIDES) {
      if (S(i + di, l, j + dj)) continue;
      const fi = i + di;
      const fj = j + dj;
      const f = makeFace(
        `s${k}${dir}`,
        dir,
        [cx + (di * bs) / 2, cy, cz + (dj * bs) / 2],
        bs,
        bs,
        TEX_OF[mat].side,
        group,
      );
      for (const [lx, lz] of [
        [dj, di],
        [-dj, -di],
      ])
        if (S(fi + lx, l, fj + lz))
          f.ao.push(aoEdge(edgeOf(f, [lx, 0, lz])!, 0.44, 40));
      if (S(fi, l - 1, fj))
        f.ao.push(aoEdge("bottom", l < 0 ? 0.36 : 0.62, 44));
      if (S(fi, l + 1, fj)) f.ao.push(aoEdge("top", 0.5, 40));
      if (!S(i, l + 1, j) && !S(fi, l + 1, fj))
        f.rims.push({ edge: "top", out: [0, -1, 0] });
      if (l >= 0) f.sky = [sky, sky - 0.09];
      if (l < 0) {
        f.fog = [fogAt((-l - 1) * bs), fogAt(-l * bs)];
        f.sky = [0.8 - 0.36 * f.fog[0], 0.8 - 0.36 * f.fog[1]];
      }
      f.glint = mat === "ore";
      faces.push(f);
    }
  }

  // One box per prop or limb; faces hidden against the ground or each other are left out.
  const box = (
    key: string,
    c: V3,
    w: number,
    h: number,
    d: number,
    t: Partial<Record<Dir, string>>,
    group: Group,
    part?: Part,
  ) => {
    const at: Record<Dir, V3> = {
      top: [c[0], c[1] - h / 2, c[2]],
      pz: [c[0], c[1], c[2] + d / 2],
      nz: [c[0], c[1], c[2] - d / 2],
      px: [c[0] + w / 2, c[1], c[2]],
      nx: [c[0] - w / 2, c[1], c[2]],
    };
    for (const dir of Object.keys(t) as Dir[]) {
      const fw = dir === "px" || dir === "nx" ? d : w;
      const fh = dir === "top" ? d : h;
      const f = makeFace(`${key}${dir}`, dir, at[dir], fw, fh, t[dir]!, group);
      f.part = part;
      if (group === "isle" && dir !== "top")
        f.ao.push(aoEdge("bottom", 0.42, 30));
      faces.push(f);
    }
  };

  // Grass tufts and flowers: two crossed planes each.
  const blocked = new Set([`${treeAt.i},${treeAt.j}`, "0,1", "0,0"]);
  for (const [k, h] of height) {
    const [i, j] = k.split(",").map(Number);
    if (blocked.has(k) || S(i, h, j)) continue;
    const r = random(`${seed}deco${k}`);
    if (r > 0.2) continue;
    const kind =
      r < 0.11 ? "tuft" : r < 0.16 ? "flower_violet" : "flower_white";
    const sz = bs * (kind === "tuft" ? 0.78 : 0.7);
    const ox = (random(`${seed}dx${k}`) - 0.5) * bs * 0.3;
    const oz = (random(`${seed}dz${k}`) - 0.5) * bs * 0.3;
    const c: V3 = [i * bs + ox, -h * bs - sz / 2, j * bs + oz];
    for (const [q, rot] of [
      ["a", 45],
      ["b", -45],
    ] as const) {
      faces.push({
        ...makeFace(`d${k}${q}`, "pz", c, sz, sz, kind, "deco"),
        rot: `rotateY(${rot}deg)`,
        kind: "deco",
      });
    }
  }

  const standY = -H(0, 1) * bs;
  const p = bs / 16;
  const px = 0;
  const pz = bs;
  const pivots: Record<Part, V3> = {
    head: [px, standY - 24 * p, pz],
    armL: [px - 6 * p, standY - 22 * p, pz],
    armR: [px + 6 * p, standY - 22 * p, pz],
  };
  const leg = { pz: "leg_front", nz: "leg_front" };
  box(
    "legL",
    [px - 2 * p, standY - 6 * p, pz],
    4 * p,
    12 * p,
    4 * p,
    { ...leg, nx: "leg_side" },
    "player",
  );
  box(
    "legR",
    [px + 2 * p, standY - 6 * p, pz],
    4 * p,
    12 * p,
    4 * p,
    { ...leg, px: "leg_side" },
    "player",
  );
  box(
    "body",
    [px, standY - 18 * p, pz],
    8 * p,
    12 * p,
    4 * p,
    { pz: "body_front", nz: "body_back" },
    "player",
  );
  const arm = { top: "arm_top", pz: "arm_front", nz: "arm_front" };
  box(
    "armL",
    [px - 6 * p, standY - 18 * p, pz],
    4 * p,
    12 * p,
    4 * p,
    { ...arm, nx: "arm_side" },
    "player",
    "armL",
  );
  box(
    "armR",
    [px + 6 * p, standY - 18 * p, pz],
    4 * p,
    12 * p,
    4 * p,
    { ...arm, px: "arm_side" },
    "player",
    "armR",
  );
  box(
    "head",
    [px, standY - 28 * p, pz],
    8 * p,
    8 * p,
    8 * p,
    {
      top: "head_top",
      pz: "head_front",
      nz: "head_back",
      px: "head_side_r",
      nx: "head_side",
    },
    "player",
    "head",
  );
  // The beam leaves the ground at the player's feet.
  const axis: V3 = [px, standY, pz];
  const textures = [...new Set(faces.map((f) => f.tex))];
  return {
    faces,
    standY,
    axis,
    bottom: (deepest + 0.5) * bs,
    pivots,
    textures,
    shadows,
  };
};

const cache = new Map<string, Built>();
export const built = (spec: IslandSpec) => {
  const key = JSON.stringify(spec);
  let b = cache.get(key);
  if (!b) {
    b = buildIsland(spec);
    cache.set(key, b);
  }
  return b;
};

type Env = {
  sa: number;
  ca: number;
  light: number;
  beacon: number;
  axis: V3;
  bs: number;
  s: number;
  rad: number;
  sh: Blot[];
  g: Glow;
};

const view = (v: V3, e: Env): V3 => [
  v[0] * e.ca + v[2] * e.sa,
  v[1],
  -v[0] * e.sa + v[2] * e.ca,
];

// Terrain styles only change with light, raster scale and (near the beam) beacon power, so they are reused between frames.
const memo = new Map<string, { sig: string; style: React.CSSProperties }>();
const styleOf = (id: string, f: Face, e: Env) => {
  if (f.group === "player") return faceStyle(f, e);
  const nearBeam =
    Math.hypot(e.axis[0] - f.c[0], e.axis[2] - f.c[2]) < 3.6 * e.bs;
  const sig = `${e.g.id}|${e.light.toFixed(3)}|${e.s}|${nearBeam || f.kind === "deco" ? e.beacon.toFixed(3) : ""}`;
  const hit = memo.get(id);
  if (hit && hit.sig === sig) return hit.style;
  const style = faceStyle(f, e);
  memo.set(id, { sig, style });
  return style;
};

// All shading for one face, as background layers over its texture.
const faceStyle = (f: Face, e: Env): React.CSSProperties => {
  const L = e.light;
  const P = e.beacon;
  const viewLit = f.group === "player";
  const nv = viewLit ? view(f.n, e) : f.n;
  const key = Math.max(0, dot(nv, viewLit ? KEY : KEY_W));
  const fill = Math.max(0, dot(nv, viewLit ? FILL : FILL_W));
  // Stage-light falloff: the middle of the island is lit hardest, the rim of it drops away.
  const edge =
    f.group === "isle"
      ? Math.pow(clamp(Math.hypot(f.c[0], f.c[2]) / e.rad), 2)
      : 0.3;
  const kI = (0.95 + 0.5 * L) * (1 - (0.24 - 0.1 * L) * edge);
  const keyC = KEY_COOL.map((m, i) => m + (KEY_WARM[i] - m) * L);
  const amb =
    0.5 +
    (f.group === "player" ? 0.12 + 0.16 * P : f.group === "tree" ? 0.14 : 0);
  // The player gets a slight grade toward the island's cool light, so he sits in the same air.
  const grade = f.group === "player" ? PLAYER_GRADE : NO_GRADE;
  const col = [0, 1, 2].map(
    (i) =>
      (AMBIENT[i] * amb +
        keyC[i] * kI * key +
        FILL_C[i] * (0.46 + 0.1 * L) * fill) *
      grade[i],
  );
  const over = Math.max(0, (col[0] + col[1] + col[2]) / 3 - 1);
  const top: string[] = [];
  const modes: string[] = [];
  const add = (layer: string, mode: string) => {
    top.push(layer);
    modes.push(mode);
  };

  if (f.kind === "deco") {
    const lum = clamp(
      0.3 +
        0.62 * kI +
        0.5 *
          P *
          Math.max(
            0,
            1 -
              Math.hypot(e.axis[0] - f.c[0], e.axis[2] - f.c[2]) / (2.6 * e.bs),
          ),
      0,
      1.6,
    );
    add(`url("${f.tex}")`, "normal");
    return {
      backgroundImage: top.join(","),
      backgroundSize: "100% 100%",
      filter: `brightness(${lum.toFixed(3)})`,
    };
  }

  // Rim: bevel highlights on outer edges, brighter where they face the key or turn away into the backlight.
  const rimBase =
    f.group === "player" ? 0.08 + 0.3 * L + 0.42 * P : 0.14 + 0.28 * L;
  if (f.group === "player") {
    // The beam behind him rims his silhouette in violet.
    const rimC = RIM.map((v, i) =>
      Math.round(v + (e.g.l[i] - v) * clamp(P * 1.2)),
    );
    for (const [edge, sgn] of [
      ["left", -1],
      ["right", 1],
    ] as const) {
      const o = view([f.ux[0] * sgn, f.ux[1] * sgn, f.ux[2] * sgn], e);
      const a = rimBase * clamp(0.25 - o[2] * 1.4);
      if (a > 0.01)
        add(
          `linear-gradient(${EDGE_TO[edge]}, ${rgba(rimC, a * 1.15)} 0%, ${rgba(rimC, a * 0.35)} 9%, ${rgba(rimC, 0)} 22%)`,
          "screen",
        );
    }
    if (f.kind === "top")
      add(
        `linear-gradient(${rgba(rimC, rimBase * 0.35)}, ${rgba(rimC, rimBase * 0.35)})`,
        "screen",
      );
    // The beam he stands in lights him from the feet up, falling off toward his head.
    if (P > 0.01 && f.kind !== "top") {
      const up = Math.max(0, (e.axis[1] - f.c[1]) / e.bs);
      const a = Math.sqrt(P) * 0.34 * Math.exp(-up / 0.9);
      if (a > 0.01)
        add(
          `linear-gradient(to top, ${rgba(e.g.l, a)} 0%, ${rgba(e.g.v, a * 0.45)} 50%, ${rgba(e.g.v, a * 0.15)} 100%)`,
          "screen",
        );
    }
    // Feet sit in the grass: the lowest pixels darken into the ground.
    if (
      f.kind === "side" &&
      (f.key.startsWith("legL") || f.key.startsWith("legR"))
    )
      add(
        `linear-gradient(to top, ${rgba(SHADOW, 0.45)} 0%, ${rgba(SHADOW, 0)} 20%)`,
        "normal",
      );
  } else {
    for (const r of f.rims) {
      const toKey = dot(r.out, KEY_H);
      const facing =
        r.out[1] < 0
          ? 0.35 + key
          : 0.3 + 0.8 * Math.max(0, toKey) + 0.45 * Math.max(0, -toKey);
      const a = rimBase * facing;
      const c = r.out[1] >= 0 && toKey < 0 ? RIM_BACK : RIM;
      if (a > 0.012)
        add(
          `linear-gradient(${EDGE_TO[r.edge]}, ${rgba(c, a)} 0%, ${rgba(c, 0)} ${r.out[1] < 0 ? 9 : 7}%)`,
          "screen",
        );
    }
  }

  // Light from the beam: a pool on the ground and a wash on walls facing it.
  if (P > 0.01 && f.group !== "player") {
    const dx = e.axis[0] - f.c[0];
    const dz = e.axis[2] - f.c[2];
    const dist = Math.hypot(dx, dz);
    const R = 2.6 * e.bs;
    const k = e.s;
    if (dist < R + e.bs) {
      const above = Math.max(0, (e.axis[1] - f.c[1]) / e.bs);
      if (f.kind === "top") {
        const a = (Math.sqrt(P) * 0.5) / (1 + above * 0.5);
        const lx = (dx + f.w / 2) * k;
        const ly = (dz + f.h / 2) * k;
        // A glow pool on the ground round the beam: white-lilac where it lands, violet further out.
        add(
          `radial-gradient(circle ${(R * k).toFixed(1)}px at ${lx.toFixed(1)}px ${ly.toFixed(1)}px, ${rgba(HOT, a * 0.8)} 0%, ${rgba(e.g.l, a * 0.62)} 7%, ${rgba(e.g.v, a * 0.44)} 20%, ${rgba(e.g.v, a * 0.16)} 48%, ${rgba(e.g.v, 0)} 100%)`,
          "screen",
        );
      } else {
        const facing =
          dist < 1 ? 1 : Math.max(0, (f.n[0] * dx + f.n[2] * dz) / dist);
        if (facing > 0.02) {
          const a = P * (f.group === "tree" ? 0.18 : 0.36) * facing;
          const lx = (dx * f.ux[0] + dz * f.ux[2] + f.w / 2) * k;
          const ly = (e.axis[1] - e.bs * 0.7 - f.c[1] + f.h / 2) * k;
          add(
            `radial-gradient(${(R * 0.75 * k).toFixed(1)}px ${(R * 1.3 * k).toFixed(1)}px at ${lx.toFixed(1)}px ${ly.toFixed(1)}px, ${rgba(e.g.v, a)} 0%, ${rgba(e.g.v, a * 0.4)} 40%, ${rgba(e.g.v, 0)} 100%)`,
            "screen",
          );
        }
      }
    }
  }

  // Contact shadow where the player stands, washed out once the beam lights the ground.
  if (
    f.kind === "top" &&
    f.group === "isle" &&
    Math.abs(f.c[1] - e.axis[1]) < 1 &&
    Math.abs(f.c[0] - e.axis[0]) <= e.bs &&
    Math.abs(f.c[2] - e.axis[2]) <= e.bs
  ) {
    const k = e.s;
    const sx = (e.axis[0] - f.c[0] + f.w / 2) * k;
    const sy = (e.axis[2] - f.c[2] + f.h / 2) * k;
    const v = 1 - 0.45 * P;
    add(
      `radial-gradient(${(e.bs * 0.36 * k).toFixed(1)}px ${(e.bs * 0.22 * k).toFixed(1)}px at ${sx.toFixed(1)}px ${sy.toFixed(1)}px, ${rgba(SHADOW, 0.5 * v)} 0%, ${rgba(SHADOW, 0.22 * v)} 50%, ${rgba(SHADOW, 0)} 100%)`,
      "normal",
    );
    add(
      `radial-gradient(${(e.bs * 0.62 * k).toFixed(1)}px ${(e.bs * 0.44 * k).toFixed(1)}px at ${sx.toFixed(1)}px ${sy.toFixed(1)}px, ${rgba(SHADOW, 0.26 * v)} 0%, ${rgba(SHADOW, 0.1 * v)} 55%, ${rgba(SHADOW, 0)} 100%)`,
      "normal",
    );
  }
  // Props and the tree canopy shade the ground under them.
  if (f.kind === "top" && f.group === "isle")
    for (const b of e.sh) {
      let cx = b.p[0];
      let cz = b.p[2];
      let grow = 0;
      if (b.drop) {
        if (f.c[1] <= b.p[1]) continue;
        const t = (b.p[1] - f.c[1]) / KEY_W[1];
        cx -= KEY_W[0] * t;
        cz -= KEY_W[2] * t;
        grow = 0.12 * t;
      } else if (Math.abs(f.c[1] - b.p[1]) > 1) continue;
      const rx = b.rx + grow;
      const rz = b.rz + grow;
      if (
        Math.abs(cx - f.c[0]) > rx + f.w / 2 ||
        Math.abs(cz - f.c[2]) > rz + f.h / 2
      )
        continue;
      const k = e.s;
      const sx = (cx - f.c[0] + f.w / 2) * k;
      const sy = (cz - f.c[2] + f.h / 2) * k;
      add(
        `radial-gradient(${(rx * k).toFixed(1)}px ${(rz * k).toFixed(1)}px at ${sx.toFixed(1)}px ${sy.toFixed(1)}px, ${rgba(SHADOW, b.a)} 0%, ${rgba(SHADOW, b.a * 0.55)} 45%, ${rgba(SHADOW, 0)} 100%)`,
        "normal",
      );
    }
  // Walls catch the violet stage light from below; it fades out toward their top edge.
  if (f.kind === "side" && f.group === "isle" && f.fog[1] <= 0.01) {
    const b = 0.07 + 0.06 * L;
    add(
      `linear-gradient(to top, ${rgba(e.g.v, b)} 0%, ${rgba(e.g.v, b * 0.3)} 45%, ${rgba(e.g.v, 0)} 80%)`,
      "screen",
    );
  }
  // The underside sinks into violet haze, with a little bounce from the stage glow below.
  if (f.fog[1] > 0.01) {
    add(
      `linear-gradient(to bottom, ${rgba(e.g.v, f.fog[0] * 0.04)}, ${rgba(e.g.v, f.fog[1] * 0.1)})`,
      "screen",
    );
    add(
      `linear-gradient(to bottom, ${rgba(FOG, f.fog[0])}, ${rgba(FOG, f.fog[1])})`,
      "normal",
    );
  }
  if (f.glint)
    add(
      `linear-gradient(${rgba(e.g.v, 0.1 + 0.08 * L)}, ${rgba(e.g.v, 0.1 + 0.08 * L)})`,
      "screen",
    );
  for (const a of f.ao) add(a, "normal");
  if (L > 0.01 && key > 0.05)
    add(
      `linear-gradient(${rgba(e.g.l, 0.08 * L * key)}, ${rgba(e.g.v, 0.05 * L * key)})`,
      "screen",
    );
  if (over > 0.01)
    add(
      `linear-gradient(${rgba(HOT, over * 0.5)}, ${rgba(HOT, over * 0.5)})`,
      "screen",
    );
  const c0 = col.map((v) => v * f.sky[0]);
  const c1 = col.map((v) => v * f.sky[1]);
  add(`linear-gradient(to bottom, ${rgb(c0)}, ${rgb(c1)})`, "multiply");
  add(`url("${f.tex}")`, "normal");
  return {
    backgroundImage: top.join(","),
    backgroundBlendMode: modes.join(","),
    backgroundSize: "100% 100%",
  };
};

const PARTS: Part[] = ["head", "armL", "armR"];

// Texture loader: Img holds the render until every texture is decoded and cached for the CSS backgrounds.
const Preload: React.FC<{ textures: string[] }> = ({ textures }) => (
  <div
    style={{
      position: "absolute",
      width: 1,
      height: 1,
      overflow: "hidden",
      opacity: 0,
      pointerEvents: "none",
    }}
  >
    {textures.map((src) => (
      <Img key={src} src={src} style={{ width: 1, height: 1 }} />
    ))}
  </div>
);

export const Island: React.FC<{
  spec: IslandSpec;
  yaw: number;
  pitch: number;
  // "far" and "near" render the faces behind and in front of the beam axis, so a beam can sit between them.
  part?: "all" | "far" | "near";
  light?: number;
  beacon?: number;
  scale?: number;
  glow: Glow;
  // How far the player is off the ground, in blocks.
  lift?: number;
}> = ({
  spec,
  yaw,
  pitch,
  part = "all",
  light = 0,
  beacon = 0,
  scale = 1,
  glow,
  lift = 0,
}) => {
  const t = useCurrentFrame();
  const up = lift * spec.bs * scale;
  const b = built(spec);
  const a = (yaw * Math.PI) / 180;
  const env: Env = {
    sa: Math.sin(a),
    ca: Math.cos(a),
    light: clamp(light),
    beacon: clamp(beacon),
    axis: b.axis,
    bs: spec.bs,
    s: scale,
    rad: spec.radius * spec.bs,
    sh: b.shadows,
    g: glow,
  };
  const cp = Math.cos((pitch * Math.PI) / 180);
  const axisDepth = -b.axis[0] * env.sa + b.axis[2] * env.ca;
  const shown = b.faces.filter((f) => {
    if (
      f.kind === "side" &&
      f.group !== "player" &&
      (-f.n[0] * env.sa + f.n[2] * env.ca) * cp < -0.22
    )
      return false;
    if (part === "all") return true;
    const near =
      f.group === "player" ||
      -f.c[0] * env.sa + f.c[2] * env.ca > axisDepth + spec.bs * 0.02;
    return part === "near" ? near : !near;
  });
  const look = Math.max(env.beacon, env.light * 0.6);
  const poseOf: Record<Part, string> = {
    head: `rotateY(${(8 * Math.sin(t * 0.021 + 0.7)).toFixed(2)}deg) rotateX(${(3 + 15 * look).toFixed(2)}deg)`,
    armL: `rotateX(${(3.5 * Math.sin(t * 0.06)).toFixed(2)}deg)`,
    armR: `rotateX(${(-3.5 * Math.sin(t * 0.06)).toFixed(2)}deg)`,
  };
  // Scale is baked into the geometry so every face rasterises at its real screen size and texels stay crisp.
  const faceDiv = (f: Face) => {
    const style: React.CSSProperties = {
      position: "absolute",
      left: 0,
      top: 0,
      width: f.w * scale + 0.6,
      height: f.h * scale + 0.6,
      transform: `translate3d(${(f.c[0] * scale - (f.w * scale) / 2).toFixed(2)}px, ${(f.c[1] * scale - (f.h * scale) / 2 - (f.group === "player" && !f.part ? up : 0)).toFixed(2)}px, ${(f.c[2] * scale).toFixed(2)}px) ${f.rot}`,
      transformOrigin: "50% 50%",
      backfaceVisibility: f.kind === "deco" ? "visible" : "hidden",
      imageRendering: "pixelated",
      ...styleOf(`${spec.seed}${spec.tree}|${spec.bs}|${f.key}`, f, env),
    };
    // Depth haze: blocks on the far side of the island sink into the dark air, so the near ones pop.
    if (
      f.group !== "player" &&
      (f.kind === "top" || f.kind === "side") &&
      style.backgroundBlendMode
    ) {
      const d = (f.c[0] * env.sa - f.c[2] * env.ca) / env.rad;
      const h = Math.round(24 * smooth(0.1, 1.05, d)) / 100;
      if (h > 0) {
        const c = rgba(
          glow.v.map((x) => Math.round(x * 0.3)),
          h,
        );
        style.backgroundImage = `linear-gradient(${c}, ${c}),${style.backgroundImage}`;
        style.backgroundBlendMode = `normal,${style.backgroundBlendMode}`;
      }
    }
    return <div key={f.key} style={style} />;
  };
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: 0,
        height: 0,
        transformStyle: "preserve-3d",
        transform: `rotateX(${-pitch}deg) rotateY(${yaw}deg)`,
      }}
    >
      {part !== "near" ? <Preload textures={b.textures} /> : null}
      {shown.filter((f) => !f.part).map(faceDiv)}
      {PARTS.map((pt) => {
        const fs = shown.filter((f) => f.part === pt);
        if (fs.length === 0) return null;
        const o = b.pivots[pt];
        return (
          <div
            key={pt}
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              transformStyle: "preserve-3d",
              transformOrigin: `${o[0] * scale}px ${o[1] * scale}px ${o[2] * scale}px`,
              transform: `translateY(${(-up).toFixed(2)}px) ${poseOf[pt]}`,
            }}
          >
            {fs.map(faceDiv)}
          </div>
        );
      })}
    </div>
  );
};

// Screen offset of an island-space point under the island's own rotation, scale and perspective.
export const project = (
  pt: { x: number; y: number; z: number },
  yaw: number,
  pitch: number,
  s: number,
  perspective: number,
) => {
  const a = (yaw * Math.PI) / 180;
  const b = (-pitch * Math.PI) / 180;
  const x1 = pt.x * Math.cos(a) + pt.z * Math.sin(a);
  const z1 = -pt.x * Math.sin(a) + pt.z * Math.cos(a);
  const y2 = pt.y * Math.cos(b) - z1 * Math.sin(b);
  const z2 = pt.y * Math.sin(b) + z1 * Math.cos(b);
  const k = perspective / (perspective - z2 * s);
  return { x: x1 * s * k, y: y2 * s * k, k };
};

export const smooth = (a: number, b: number, v: number) => {
  const x = clamp((v - a) / (b - a));
  return x * x * (3 - 2 * x);
};
