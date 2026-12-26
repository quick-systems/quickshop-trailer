import { random, staticFile } from "remotion";

// A floating block island as a list of faces: "your server" in the film. gl/isle.ts makes meshes of it and lights them.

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
export const clamp = (v: number, lo = 0, hi = 1) =>
  Math.min(hi, Math.max(lo, v));
export const rgba = (c: readonly number[], a: number) =>
  `rgba(${c[0]},${c[1]},${c[2]},${clamp(a).toFixed(3)})`;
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

const SHADOW = [12, 6, 26];

const AO_COLOR = rgba(SHADOW, 0);
const aoEdge = (edge: Edge, a: number, size = 46) =>
  `linear-gradient(${EDGE_TO[edge]}, ${rgba(SHADOW, a)} 0%, ${AO_COLOR} ${size}%)`;
const aoCorner = (x: number, y: number, a: number) =>
  `radial-gradient(circle at ${x * 100}% ${y * 100}%, ${rgba(SHADOW, a)} 0%, ${AO_COLOR} 48%)`;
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
  // Whether a block stands at i, level, j.
  solid: (i: number, l: number, j: number) => boolean;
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
    solid: S,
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
