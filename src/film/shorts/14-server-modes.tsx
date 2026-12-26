import * as THREE from "three";
import { staticFile } from "remotion";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { GlLayer } from "../gl/Layer";
import { bodyOf, daylight, faceOf, pack, setOf, stand, v3, wordsOf } from "../gl/set";
import { aim } from "../gl/world";
import { clamp01, decay, go, mix, SETTLE, SWING } from "../kit/ease";
import type { Scene, SceneProps } from "../kit/world";
import { product, type ProductId } from "../parts/demo";
import { useT } from "../scenes/common";
import type { Cue } from "../Sound";
import { DAY, EndCard, f, Ground, NIGHT, Tags, Title, type Tone, type Way } from "./kit";
import { Shop } from "./shop";

// Two small worlds in one sky. The store with both modes comes up under them, and every order flies in an arc to the world it was bought for, also after the two have changed places.
type Mode = 0 | 1;
const MODES = ["Survival", "Skyblock"] as const;
const COLOURS = ["#178a3c", "#0f62d0"] as const;
const ORDERS: readonly { at: number; mode: Mode; id: ProductId }[] = [
  { at: 6, mode: 0, id: "vip" },
  { at: 7, mode: 1, id: "key_epic" },
  { at: 8, mode: 0, id: "mvp" },
  { at: 9, mode: 1, id: "trail" },
  { at: 13, mode: 1, id: "legend" },
  { at: 14, mode: 0, id: "key_vote" },
  { at: 15, mode: 1, id: "vip" },
  { at: 16, mode: 0, id: "legend" },
];
const HITS = ORDERS.map((o) => ({ ...o, at: f(o.at) }));
const FLY = 19;
const T = { store: f(4), swap: f(10), swapped: f(12), end: f(20) };

type Kind = "grass" | "dirt" | "stone" | "ore" | "log" | "leaves" | "plank" | "deep";
const FILES = ["grass_top", "grass_side", "dirt", "stone", "ore", "log", "log_top", "leaves", "deep"];
const pictures = pack({ ...Object.fromEntries(FILES.map((n) => [n, staticFile(`mc/isle_${n}.png`)])), ...Object.fromEntries(["vip", "mvp", "legend", "key_vote", "key_epic", "trail"].map((id) => [id, product(id as ProductId).icon])) });
const skinOf = (kind: Kind, y: number): string => {
  if (kind === "grass") return y > 0 ? "grass_top" : y < 0 ? "dirt" : "grass_side";
  if (kind === "log" || kind === "plank") return kind === "log" && y ? "log_top" : "log";
  return kind;
};
type Cell = readonly [x: number, y: number, z: number, kind: Kind];
const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const;
// Blocks as one mesh per picture: only sides that touch nothing, darker in corners.
const build = (cells: Cell[]) => {
  const at = new Map(cells.map((c) => [`${c[0]},${c[1]},${c[2]}`, c[3]]));
  const full = (p: readonly number[]) => at.has(p.join(","));
  const lists = new Map<string, THREE.BufferGeometry[]>();
  for (const [x, y, z, kind] of cells)
    for (const n of DIRS) {
      if (full([x + n[0], y + n[1], z + n[2]])) continue;
      const up = n[1] ? [0, 0, -n[1]] : [0, 1, 0];
      const side = [up[1] * n[2] - up[2] * n[1], up[2] * n[0] - up[0] * n[2], up[0] * n[1] - up[1] * n[0]];
      const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => {
        const [s, t] = [side.map((k) => k * u), up.map((k) => k * v)];
        const [a, b, c] = [s, t, s.map((k, i) => k + t[i])].map((d) => Number(full([x + n[0] + d[0], y + n[1] + d[1], z + n[2] + d[2]])));
        const open = a && b ? 0.5 : 1 - 0.17 * (a + b + c);
        return { p: [0, 1, 2].map((i) => [x, y, z][i] + (n[i] + s[i] + t[i]) / 2), uv: [(u + 1) / 2, (v + 1) / 2], c: open * (n[1] < 0 ? 0.62 : 1) };
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(corners.flatMap((q) => q.p), 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(corners.flatMap(() => [...n]), 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(corners.flatMap((q) => q.uv), 2));
      g.setAttribute("color", new THREE.Float32BufferAttribute(corners.flatMap((q) => [q.c, q.c, q.c]), 3));
      g.setIndex(corners[0].c + corners[2].c < corners[1].c + corners[3].c ? [0, 1, 3, 1, 2, 3] : [0, 1, 2, 0, 2, 3]);
      const key = skinOf(kind, n[1]);
      lists.set(key, [...(lists.get(key) ?? []), g]);
    }
  const world = new THREE.Group();
  for (const [name, list] of lists) {
    const map = pictures.of(name);
    map.magFilter = THREE.NearestFilter;
    map.needsUpdate = true;
    const m = new THREE.Mesh(mergeGeometries(list), new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.95 }));
    m.castShadow = m.receiveShadow = true;
    world.add(m);
  }
  return world;
};
const tree = (x: number, y: number, z: number, tall = 4): Cell[] => {
  const out: Cell[] = [];
  for (let i = 0; i < tall; i++) out.push([x, y + i, z, "log"]);
  for (const [h, r] of [[tall - 2, 2], [tall - 1, 2], [tall, 1], [tall + 1, 1]] as const)
    for (let i = -r; i <= r; i++) for (let k = -r; k <= r; k++) if (!(Math.abs(i) === r && Math.abs(k) === r) && !(i === 0 && k === 0 && h < tall)) out.push([x + i, y + h, z + k, "leaves"]);
  return out;
};
// A broad piece of land with a hut and a tree.
const survival = (): Cell[] => {
  const cells: Cell[] = [];
  for (let x = -4; x <= 4; x++)
    for (let z = -4; z <= 4; z++) {
      const d = Math.hypot(x, z) + 0.35 * Math.sin(x * 2.1 + z * 1.3);
      if (d > 4.5) continue;
      const deep = Math.max(1, Math.round(4.6 - d * 0.72));
      for (let i = 0; i < deep; i++) cells.push([x, -i, z, i === 0 ? "grass" : i === 1 ? "dirt" : (x * 7 + z * 3 + i) % 5 === 0 ? "ore" : "stone"]);
    }
  cells.push(...tree(-2, 1, -2));
  for (let x = 0; x <= 3; x++)
    for (let z = -1; z <= 2; z++)
      for (let y = 1; y <= 3; y++) {
        const wall = x === 0 || x === 3 || z === -1 || z === 2;
        const post = (x === 0 || x === 3) && (z === -1 || z === 2);
        const door = z === 2 && x === 1 && y < 3;
        if (wall && !door) cells.push([x, y, z, post ? "log" : "stone"]);
      }
  for (let x = -1; x <= 4; x++) for (let z = -2; z <= 3; z++) if (Math.hypot(x, z) < 5.2) cells.push([x, 4, z, "plank"]);
  for (let x = 0; x <= 3; x++) for (let z = -1; z <= 2; z++) cells.push([x, 5, z, "plank"]);
  return cells;
};
// The small corner of land every game of skyblock starts on, and a first bridge to the next.
const skyblock = (): Cell[] => {
  const cells: Cell[] = [];
  for (let x = -3; x <= 2; x++)
    for (let z = -3; z <= 2; z++) {
      if (x > -1 && z < 0) continue;
      for (let y = 0; y > -3; y--) if (!(y === -2 && (x === -3 || z === 2 || x === 2))) cells.push([x, y, z, y === 0 ? "grass" : "dirt"]);
    }
  cells.push(...tree(-2, 1, -2));
  for (let i = 3; i <= 4; i++) cells.push([i, 0, 1, "stone"]);
  for (let x = 3; x <= 4; x++) for (let z = -3; z <= -2; z++) for (let y = 0; y > -2; y--) cells.push([x, y + 1, z, y === 0 ? "deep" : "ore"]);
  return cells;
};

const DIST = 9.4;
const K = 1700 / DIST;
const MID = { x: 505, y: 930 };
const px = (x: number, y: number, z = 0) => v3(((x - MID.x) / K) * (1 - z / DIST), ((MID.y - y) / K) * (1 - z / DIST), z);

const set = setOf((scene, lamp) => {
  scene.add(new THREE.HemisphereLight("#e9f5ff", "#8fb070", 1.9));
  lamp.position.set(-5, 8, 7);
  lamp.intensity = 3.1;
  const worlds = [build(survival()), build(skyblock())].map((w) => {
    const g = new THREE.Group();
    g.add(w);
    scene.add(g);
    return g;
  });
  const paint = (color: string) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.1, envMap: daylight(), envMapIntensity: 0.22 });
  const names = MODES.map((n, i) => {
    const m = new THREE.Mesh(wordsOf(n, { depth: 0.3, bevel: 0.03 }), paint(COLOURS[i]));
    m.castShadow = true;
    scene.add(m);
    return m;
  });
  // An order: a frame in the colour of its mode with what was bought in it.
  const body = bodyOf(0.92, 0.92, 0.16, 0.03, 0.015);
  const skin = faceOf(0.76, 0.76, 0.005);
  const orders = ORDERS.map((o) => {
    const g = new THREE.Group();
    const b = new THREE.Mesh(body, paint(COLOURS[o.mode]));
    b.castShadow = true;
    const plate = new THREE.Mesh(skin, new THREE.MeshStandardMaterial({ color: "#3a2c1f", roughness: 0.9 }));
    plate.position.z = 0.084;
    const art = new THREE.Mesh(skin, new THREE.MeshStandardMaterial({ map: pictures.of(o.id), transparent: true, roughness: 0.6, depthWrite: false }));
    art.position.z = 0.09;
    const back = plate.clone();
    back.position.z = -0.084;
    back.rotation.y = Math.PI;
    const art2 = art.clone();
    art2.position.z = -0.09;
    art2.rotation.y = Math.PI;
    g.add(b, plate, art, back, art2);
    scene.add(g);
    return g;
  });
  // Clouds of the same kind of blocks, far behind.
  const white = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1, transparent: true, opacity: 0.85 });
  const clouds = [[-9, 0.6, -16, 5, 2.2], [7.5, 3.2, -20, 7, 2.6], [-7, -4.5, -14, 4.5, 2], [8, -7.5, -17, 6, 2.4]].map(([x, y, z, w, d]) => {
    const g = new THREE.Group();
    const [a, b] = [new THREE.Mesh(new THREE.BoxGeometry(w, 0.7, d), white), new THREE.Mesh(new THREE.BoxGeometry(w * 0.55, 0.7, d * 0.8), white)];
    b.position.set(w * 0.12, 0.7, 0);
    g.add(a, b);
    g.position.set(x, y, z);
    scene.add(g);
    return g;
  });
  return { worlds, names, orders, clouds, marks: () => [...worlds, ...orders.filter((o) => o.visible)].flatMap((g) => [-1, 1].map((x) => v3(x * 0.45, 0, 0).applyMatrix4(g.matrixWorld))) };
});

// Where a world is: large and close at first, then up and side by side. Later they go around each other and stand the other way round.
const SPOT = [px(282, 862), px(738, 862)];
const placeOf = (t: number, mode: Mode) => {
  const near = 1 - go(t, T.store - 8, 22, SWING);
  const p = go(t, T.swap, T.swapped - T.swap, SWING);
  const [a, b] = [SPOT[mode], SPOT[1 - mode]];
  const c = Math.cos(Math.PI * p);
  const m = a.clone().add(b).multiplyScalar(0.5);
  const half = a.clone().sub(b).multiplyScalar(0.5);
  const at = m.addScaledVector(half, c).add(v3(0, (mode ? 0.35 : -0.35) * Math.sin(Math.PI * p), (mode ? -2.1 : 2.1) * Math.sin(Math.PI * p)));
  const first = mode ? px(746, 926, -0.6) : px(290, 1222, 0.7);
  const hit = HITS.reduce((v, h) => v + (h.mode === mode ? decay(t, h.at, 12) * Math.sin((t - h.at) * 0.8) : 0), 0);
  at.lerp(first, near);
  at.y += 0.06 * Math.sin(t * 0.06 + mode * 2) - 0.12 * hit;
  return { at, size: mix(mode ? 0.215 : 0.208, mode ? 0.27 : 0.262, near), hit, turn: 360 * p };
};
// The store, px of the frame, and where an order leaves it.
const STORE = { x: 70, y: 1096, w: 870, h: 392 };
const doorOf = (mode: Mode) => px(mode ? 735 : 285, 1185, 0);

const poseAt = (now: number) => {
  const s = set();
  const near = 1 - go(now, T.store - 8, 22, SWING);
  s.worlds.forEach((w, i) => {
    const p = placeOf(now, i as Mode);
    stand(w, { x: p.at.x, y: p.at.y, z: p.at.z, rx: 24, ry: (i ? 28 : -32) + 9 * Math.sin(now * 0.035 + i) + p.turn * (i ? 1 : -1), s: p.size * (1 + 0.05 * Math.max(0, p.hit)) });
    const foot = p.at.clone().add(v3(0, -mix(1.12, i ? 1.28 : 1.42, near), 0.55));
    stand(s.names[i], { x: foot.x, y: foot.y, z: foot.z, rx: -4, ry: 3 * Math.sin(now * 0.04 + i), s: mix(0.26, 0.34, near) });
  });
  s.orders.forEach((g, i) => {
    const h = HITS[i];
    const p = clamp01((now - h.at + FLY) / FLY);
    g.visible = p > 0 && p < 1;
    if (!g.visible) return;
    const [a, b] = [doorOf(h.mode), placeOf(h.at, h.mode).at];
    const q = p * p * (3 - 2 * p);
    const at = a.lerp(b, q);
    at.y += 0.9 * Math.sin(Math.PI * p);
    at.z += 1.9 * Math.sin(Math.PI * Math.min(1, p * 1.15));
    stand(g, { x: at.x, y: at.y, z: at.z, ry: 360 * q, rx: -14 * Math.sin(Math.PI * p), rz: (h.mode ? -1 : 1) * 16 * Math.sin(Math.PI * p), s: 0.82 * Math.min(1, p * 5) * (1 - 0.55 * p ** 5) });
  });
  s.clouds.forEach((c, i) => (c.position.x += [-9, 7.5, -7, 8][i] + 0.012 * now * (i % 2 ? -1 : 1) - c.position.x));
  aim(s.camera, { at: v3(0, 0, 0), dist: DIST, yaw: 0, pitch: 0, x: MID.x - 540, y: MID.y - 960 });
  return { focus: DIST - 0.2, aperture: 0.05, x: MID.x - 540, y: MID.y - 960, bloom: 0.02 };
};

// The store itself: its page with one card per game mode.
const ZOOM = 2.4;
const [W, H] = [STORE.w / ZOOM, STORE.h / ZOOM];
const CSS = `
.qs-store{min-height:${H}px!important;box-sizing:border-box!important}
.qs-store>.qs-layer,.qs-net,.qs-sub,.qs-toolbar,.qs-tabs,.qs-redeem,.qs-index,.qs-featured,.qs-section:not(.qs-section-products),.qs-mode-card:last-child{display:none!important}
.qs-store::before,.qs-store::after,.qs-header::before,.qs-header::after{display:none!important}
.qs-wrap,.qs-section{max-width:none!important;margin:0!important;padding:0!important}
.qs-wrap{padding:0 12px!important}
.qs-header{height:46px!important;min-height:0!important;margin:0!important;padding:0!important;display:flex!important;align-items:center!important;justify-content:flex-start!important;border:0!important;background:none!important}
.qs-brand{display:flex!important;flex-direction:row!important;align-items:center!important;gap:8px!important;padding:0!important;margin:0!important}
.qs-logo{width:30px!important;height:30px!important;margin:0!important}
.qs-title{font-size:22px!important;line-height:1!important;margin:0!important}
.qs-modes{display:grid!important;grid-template-columns:1fr 1fr!important;gap:10px!important;padding:0!important;margin:0!important}
.qs-mode-card{height:104px!important;min-height:0!important;max-height:104px!important;aspect-ratio:auto!important;padding:12px!important;display:flex!important;flex-direction:column!important;justify-content:center!important;gap:1px!important;box-sizing:border-box!important;animation:none!important;transition:none!important}
.qs-mode-icon{width:34px!important;height:34px!important;margin:0 0 2px!important;flex:none!important}
.qs-mode-icon .qs-ph{font-size:19px!important}
.qs-mode-name{font-size:21px!important;line-height:1.1!important}
.qs-mode-count{font-size:14px!important;line-height:1.2!important}`;
const Desk: React.FC<{ t: number }> = ({ t }) => {
  const here = go(t, T.store - 4, 20, SETTLE);
  const out = go(t, T.end - 11, 11, (x) => x * x);
  if (here <= 0 || out >= 1) return null;
  const press = [0, 1].map((m) => HITS.reduce((v, h) => v + (h.mode === m ? decay(t, h.at - FLY, 8) : 0), 0));
  const glow = press.map((p, i) => `.qs-mode-card:nth-child(${i + 1}){transform:scale(${(1 - 0.05 * p).toFixed(4)})!important;box-shadow:inset 0 0 0 ${(1.5 + 2 * p).toFixed(2)}px ${COLOURS[i]}!important}`).join("");
  return (
    <div data-card="store" style={{ position: "absolute", left: STORE.x, top: STORE.y, width: STORE.w, height: STORE.h, zIndex: 2500, borderRadius: 44, overflow: "hidden", boxShadow: "0 50px 80px -30px rgba(9,50,90,.5), 0 0 0 2px rgba(9,50,90,.08)", transform: `perspective(2200px) translateY(${((1 - here) * 900 + out * 900).toFixed(1)}px) rotateX(${((1 - here) * 40 + 5).toFixed(2)}deg)` }}>
      <div style={{ width: W, height: H, zoom: ZOOM }}>
        <Shop w={W} h={H} theme="kingdom" css={CSS + glow} categories={MODES.map((name, i) => ({ id: `mode_${i}`, name, icon: null }))} products={(list) => list.map((p, i) => ({ ...p, categoryId: `mode_${i % 2}` }))} state={{ mode: null }} />
      </div>
    </div>
  );
};

const SKY: Tone = { ...DAY, ink: "#062038", soft: "rgba(6,32,56,.86)", accent: ["#0b6a3a", "#0a57b8"] };
const LAST: Tone = { ...NIGHT, soft: "rgba(255,255,255,.95)", accent: ["#eafff0", "#e2f1ff"] };
// The last card is two halves that meet, one from each world.
const met: Way = (_, t, i) => ({ transform: `translateX(${((1 - go(t, 2 + i, 13, SETTLE)) * (i % 2 ? 1 : -1) * 1000).toFixed(1)}px)` });

const View: React.FC<SceneProps> = () => {
  const t = useT();
  const shut = go(t, T.end - 7, 11, SETTLE);
  const half = (side: 0 | 1): React.CSSProperties => ({ position: "absolute", top: 0, bottom: 0, left: side ? 540 : 0, width: 540, zIndex: 9300, background: side ? "linear-gradient(180deg, #1767c4, #0c3f86)" : "linear-gradient(180deg, #1c8a44, #0c5528)", transform: `translateX(${((1 - shut) * (side ? 545 : -545)).toFixed(1)}px)` });
  return (
    <>
      <Ground colour="linear-gradient(180deg, #7cc4ff 0%, #b5dfff 45%, #e9f6ff 100%)" />
      <GlLayer z={2000} shot={() => set().shot} aim={(shot) => (shot.pose = poseAt)} there={pictures.there} load={pictures.load} />
      <Desk t={t} />
      <Title rows={["Survival", "and Skyblock.", "*One store.*"]} size={112} out={T.store - 10} tone={SKY} />
      <Title rows={["Every order finds", "*its server.*"]} size={106} at={T.store + 6} out={T.end - 10} tone={SKY} />
      <Tags y={492} at={T.store + 12} out={T.end - 10} tone={SKY}>{["2+ servers: Pro plan", "Demo store"]}</Tags>
      {shut > 0 ? (
        <>
          <div style={half(0)} />
          <div style={half(1)} />
        </>
      ) : null}
      <EndCard at={T.end - 4} way={met} tone={LAST} />
    </>
  );
};

export const serverModes: Scene[] = [
  {
    id: "server-modes",
    at: 0,
    View,
    cues: (): Cue[] => [
      { at: T.store - 8, to: T.store + 14, sound: "whoosh", event: "the store comes up", gain: -3 },
      { at: T.store + 14, sound: "thud", event: "the store is there", gain: -4 },
      ...HITS.flatMap((h, i): Cue[] => {
        const side = (h.mode === 0) !== i > 3 ? -0.35 : 0.35;
        return [
          { at: h.at - FLY, sound: "click", event: `bought for ${MODES[h.mode]}`, gain: -2, pan: h.mode ? 0.35 : -0.35 },
          { at: h.at - FLY + 1, to: h.at, sound: "whoosh", event: "the order flies", gain: -8, pan: side },
          { at: h.at, sound: "pop", event: `it is on ${MODES[h.mode]}`, gain: 0, pan: side },
          { at: h.at + 1, sound: "chime", event: `it is on ${MODES[h.mode]}`, gain: -10 + i, pan: side },
        ];
      }),
      { at: T.swap, to: T.swapped, sound: "sweep", event: "the worlds change places", gain: -2 },
      { at: T.end - 7, to: T.end + 3, sound: "whoosh", event: "two halves come together", gain: -2 },
      { at: T.end + 1, sound: "impact", event: "two halves meet", gain: -5 },
      { at: T.end + 3, sound: "logo", event: "the name", gain: -3, duck: 2 },
    ],
  },
];
