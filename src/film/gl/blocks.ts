import { random } from "remotion";

// The floating block island as a list of faces: "your server" in the films. One unit per block, y down. isle.ts makes meshes of it and lights them.
type V3 = readonly [number, number, number];
type Face = {
  tex: string;
  size: number;
  // Its middle, the way it looks, and where its own right and down point.
  c: V3;
  n: V3;
  ux: V3;
  uy: V3;
  // A plant: two planes that cross, turned by this many degrees.
  turn?: number;
};

const RADIUS = 4.6;
const DEPTH = 3;
const SEED = "home";

const SIDES: readonly { n: V3; ux: V3 }[] = [
  { n: [1, 0, 0], ux: [0, 0, -1] },
  { n: [-1, 0, 0], ux: [0, 0, 1] },
  { n: [0, 0, 1], ux: [1, 0, 0] },
  { n: [0, 0, -1], ux: [-1, 0, 0] },
];
const DOWN: V3 = [0, 1, 0];

type Block = "grass" | "dirt" | "stone" | "deep";

const build = () => {
  // How many blocks stand over the grass line at every place.
  const height = new Map<string, number>();
  const n = Math.ceil(RADIUS) + 1;
  for (let i = -n; i <= n; i++)
    for (let j = -n; j <= n; j++) {
      const r = Math.hypot(i, j);
      if (!(r < RADIUS + (random(`${SEED}w${i},${j}`) - 0.5) * 0.9)) continue;
      const wave = Math.sin(i * 0.9 + random(SEED) * 6) * Math.cos(j * 0.7 + random(`${SEED}b`) * 6);
      height.set(`${i},${j}`, Math.max(1, Math.min(3, Math.round(1.2 + (1 - r / RADIUS) * 1.4 + wave * 0.7))));
    }

  // Level l spans y from -(l + 1) to -l; negative levels hang below the grass line.
  const blocks = new Map<string, Block>();
  const solid = (i: number, l: number, j: number) => blocks.has(`${i},${l},${j}`);
  for (const [k, h] of height) {
    const [i, j] = k.split(",").map(Number);
    for (let l = 0; l < h; l++) blocks.set(`${i},${l},${j}`, l === h - 1 ? "grass" : "dirt");
    // The underside is a lumpy cone from smooth noise, so it never splits into separate pillars.
    const lump = Math.sin(i * 0.8 + random(`${SEED}u`) * 6) * Math.cos(j * 0.9 + random(`${SEED}v`) * 6);
    const x = (RADIUS - Math.hypot(i, j) + 0.55 * lump) / (RADIUS / (DEPTH + 0.6));
    let under = x > 0 ? Math.min(DEPTH, Math.ceil(x) - 1) : 0;
    if (under === 1 && random(`${SEED}s${k}`) < 0.14) under += 1;
    for (let m = 1; m <= under; m++) blocks.set(`${i},${-m},${j}`, m === 1 || (m === 2 && random(`${SEED}m${k}${m}`) < 0.5) ? "dirt" : m === 2 ? "stone" : "deep");
  }

  const faces: Face[] = [];
  for (const [k, block] of blocks) {
    const [i, l, j] = k.split(",").map(Number);
    if (!solid(i, l + 1, j)) faces.push({ tex: block === "grass" ? "grass_top" : block, size: 1, c: [i, -(l + 1), j], n: [0, -1, 0], ux: [1, 0, 0], uy: [0, 0, 1] });
    for (const { n: d, ux } of SIDES)
      if (!solid(i + d[0], l, j + d[2])) faces.push({ tex: block === "grass" ? "grass_side" : block, size: 1, c: [i + d[0] / 2, -(l + 0.5), j + d[2] / 2], n: d, ux, uy: DOWN });
  }

  // Grass and flowers, but not where the player stands and not where a tree could be.
  const bare = ["-2,-1", "0,1", "0,0"];
  for (const [k, h] of height) {
    const r = random(`${SEED}deco${k}`);
    if (bare.includes(k) || r > 0.2) continue;
    const [i, j] = k.split(",").map(Number);
    const kind = r < 0.11 ? "tuft" : r < 0.16 ? "flower_violet" : "flower_white";
    const size = kind === "tuft" ? 0.78 : 0.7;
    const c: V3 = [i + (random(`${SEED}dx${k}`) - 0.5) * 0.3, -h - size / 2, j + (random(`${SEED}dz${k}`) - 0.5) * 0.3];
    for (const turn of [45, -45]) faces.push({ tex: kind, size, c, n: [0, 0, 1], ux: [1, 0, 0], uy: DOWN, turn });
  }
  return { faces, solid, feet: [0, height.get("0,1") ?? 0, 1] as const };
};

export const island = build();
