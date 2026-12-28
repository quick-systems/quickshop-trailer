import * as THREE from "three";
import { dice } from "../kit/ease";
import { pixels, shade, sharp } from "./pictures";

// The blocks of the films, drawn here.
type Paint = (x: number, y: number, r: () => number) => string;
const speck = (ink: string, by = 0.09): Paint => (_, __, r) => shade(ink, 1 - by + 2 * by * r());
const over = (top: Paint, low: Paint, edge: readonly number[]): Paint => (x, y, r) => (y < edge[x % edge.length] ? top : low)(x, y, r);
const DRIP = [4, 5, 3, 4, 6, 4, 3, 5, 5, 4, 3, 4, 5, 6, 4, 3];
const planks = (ink: string): Paint => (x, y, r) => shade(ink, y % 4 === 3 ? 0.7 : (x + (y >> 2) * 7) % 16 === 0 ? 0.76 : 0.94 + 0.1 * r());
const bricks = (ink: string, joint: string): Paint => (x, y, r) => (y % 4 === 3 || (x + (y >> 2) % 2 * 4) % 8 === 7 ? shade(joint, 0.95 + 0.1 * r()) : shade(ink, 0.92 + 0.14 * r()));
const frame = (ink: string, edge: number): Paint => (x, y, r) => shade(ink, x === 0 || y === 0 ? edge : x === 15 || y === 15 ? 0.8 : 0.96 + 0.07 * r());
const GRASS = speck("#6fc24c", 0.1);
const DIRT = speck("#93653f", 0.13);
const SNOW = speck("#f3f8ff", 0.025);
const SAND = speck("#e8d29b", 0.05);
type Kind = { side: Paint; top?: Paint; low?: Paint; glow?: number; metal?: number };
const KINDS = {
  grass: { side: over(GRASS, DIRT, DRIP), top: GRASS, low: DIRT },
  dirt: { side: DIRT },
  snow: { side: over(SNOW, DIRT, DRIP), top: SNOW, low: DIRT },
  ice: { side: speck("#a9d8f5", 0.05) },
  white: { side: SNOW },
  stone: { side: speck("#8f95a3", 0.09) },
  dark: { side: speck("#3a3d4d", 0.12) },
  brick: { side: bricks("#a7adbb", "#6f7584") },
  plank: { side: planks("#c08a52") },
  pale: { side: planks("#e5cfa4") },
  log: { side: (x, _, r) => shade("#6d4b30", x % 4 === 0 ? 0.76 : 0.94 + 0.12 * r()), top: (x, y, r) => shade("#c69a63", Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)) % 3 < 1 ? 0.8 : 0.96 + 0.06 * r()) },
  leaf: { side: speck("#4a9a45", 0.2) },
  fir: { side: over(SNOW, speck("#3a7457", 0.18), [5, 3, 6, 4, 3, 5, 2, 4]), top: SNOW },
  sand: { side: SAND },
  cut: { side: over(SAND, bricks("#dcc288", "#c2a56c"), [3]), top: SAND },
  cactus: { side: (x, y, r) => shade("#5da04e", x % 5 === 2 ? 1.25 : 0.9 + 0.14 * r()) },
  lamp: { side: frame("#ffd98a", 0.9), glow: 1.6 },
  violet: { side: frame("#8b3fe8", 1.25), glow: 0.35 },
  gold: { side: frame("#ffc53a", 1.2), metal: 0.35 },
  red: { side: frame("#e2453f", 1.2) },
  blue: { side: frame("#3f7de2", 1.2) },
  green: { side: frame("#3fbf74", 1.2) },
  roof: { side: planks("#8a3f3a") },
  screen: { side: frame("#12141d", 1.6) },
} satisfies Record<string, Kind>;
export type BlockName = keyof typeof KINDS;

const looks = new Map<string, THREE.MeshStandardMaterial[]>();
const looksOf = (name: BlockName) => {
  const known = looks.get(name);
  if (known) return known;
  const { side, top = side, low = side, glow = 0, metal = 0 } = KINDS[name] as Kind;
  const skin = (paint: Paint, k: number) => {
    const r = dice(name.length * 31 + name.charCodeAt(0) + k);
    const map = sharp(pixels(16, 16, (x, y) => paint(x, y, r)));
    return new THREE.MeshStandardMaterial({ map, roughness: metal ? 0.35 : 0.9, metalness: metal, envMapIntensity: 0.5, ...(glow ? { emissive: 0xffffff, emissiveMap: map, emissiveIntensity: glow } : {}) });
  };
  const s = skin(side, 0);
  const made = [s, s, skin(top, 1), skin(low, 2), s, s];
  looks.set(name, made);
  return made;
};
export const lookOf = (name: BlockName) => looksOf(name);

export type Spot = readonly [x: number, y: number, z: number, kind: BlockName];
export type Put = { x?: number; y?: number; z?: number; s?: number; rx?: number; ry?: number; rz?: number } | null;
export type Home = { x: number; y: number; z: number; r: number; far: number };
export type World = THREE.Group & { put: (key: string | number, of?: (home: Home, n: number) => Put) => void; count: number };
// A piece of land as a list of blocks. `put` moves every block; the same key twice does nothing, so land at rest costs nothing.
export const worldOf = (spots: readonly Spot[], { size = 1 }: { size?: number } = {}): World => {
  const g = new THREE.Group();
  const kinds = [...new Set(spots.map((s) => s[3]))];
  const cube = new THREE.BoxGeometry(size, size, size);
  const taken = new Set(spots.map(([x, y, z]) => `${x},${y},${z}`));
  const r = dice(spots.length + 5);
  const meshes = kinds.map((k) => {
    // What is closed in on all sides is never seen while the land is whole, but it is when it falls apart; every third stays.
    const own = spots.filter(([x, y, z, kind]) => kind === k && (![[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1]].every(([a, b, c]) => taken.has(`${x + a},${y + b},${z + c}`)) || r() < 0.3));
    const mesh = new THREE.InstancedMesh(cube, looksOf(k), own.length);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    g.add(mesh);
    return { mesh, homes: own.map(([x, y, z]): Home => ({ x, y, z, r: r(), far: Math.hypot(x, z) })) };
  });
  const one = new THREE.Object3D();
  let last: string | number | null = null;
  const put: World["put"] = (key, of) => {
    if (key === last) return;
    last = key;
    let n = 0;
    for (const { mesh, homes } of meshes) {
      homes.forEach((home, i) => {
        const p: Put = of ? of(home, n) : home;
        n++;
        if (!p || p.s === 0) one.scale.setScalar(0);
        else {
          one.position.set(p.x ?? home.x, p.y ?? home.y, p.z ?? home.z);
          one.rotation.set(p.rx ?? 0, p.ry ?? 0, p.rz ?? 0);
          one.scale.setScalar(p.s ?? 1);
        }
        one.updateMatrix();
        mesh.setMatrixAt(i, one.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
  put("home");
  return Object.assign(g, { put, count: spots.length });
};
// A box of blocks from one corner to the other. `hollow` leaves its inside out.
export const fill = ([x0, y0, z0]: readonly [number, number, number], [x1, y1, z1]: readonly [number, number, number], kind: BlockName | ((x: number, y: number, z: number) => BlockName | null)): Spot[] => {
  const out: Spot[] = [];
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) {
    const k = typeof kind === "string" ? kind : kind(x, y, z);
    if (k) out.push([x, y, z, k]);
  }
  return out;
};
// The last block named for a place is the one that stands there.
export const merge = (...lists: readonly (readonly Spot[])[]): Spot[] => [...new Map(lists.flat().map((s) => [`${s[0]},${s[1]},${s[2]}`, s])).values()];
// Round land that grows thinner to the ground, with its top at 0.
export const isle = (r: number, deep: number, top: BlockName, under: BlockName, seed = 3): Spot[] => {
  const d = dice(seed);
  const edge = Array.from({ length: 24 }, () => 0.86 + 0.2 * d());
  return fill([-r - 1, -deep, -r - 1], [r + 1, 0, r + 1], (x, y, z) => {
    const a = ((Math.atan2(z, x) / Math.PI + 1) * 12) % 24;
    const wide = r * edge[Math.floor(a)] * (1 + (y / (deep + 1)) ** 1 * 0.8);
    return Math.hypot(x, z) <= wide ? (y === 0 ? top : y > -2 ? "dirt" : under) : null;
  });
};
export const tree = (x: number, z: number, high = 4, crown: BlockName = "leaf"): Spot[] => [
  ...fill([x - 1, high - 1, z - 1], [x + 1, high, z + 1], crown),
  ...fill([x, high + 1, z], [x, high + 1, z], crown),
  ...fill([x, 1, z], [x, high - 1, z], "log"),
];
