import * as THREE from "three";
import { maskNickname } from "@/lib/store-widgets";
import { GlLayer } from "../gl/Layer";
import { crisp } from "../gl/pixels";
import { blend, pack, setOf, stand, v3, type Stand } from "../gl/set";
import { aim } from "../gl/world";
import { product, type ProductId } from "../parts/demo";
import { clamp01, decay, go, mix, SWING } from "../kit/ease";
import type { Scene, SceneProps } from "../kit/world";
import { useT } from "../scenes/common";
import type { Cue } from "../Sound";
import { EndCard, f, Ground, NIGHT, RISE, Tags, Title, type Tone, type Way } from "./kit";
import { Shop } from "./shop";

// The goal of the month is the experience bar of the game. Every purchase that comes into the list fills more of it; when it is full it sinks into the page and is the bar of the store.
const TARGET = 150;
const BUYS: readonly { at: number; who: string; id: ProductId }[] = [
  { at: 3, who: "Steve", id: "legend" },
  { at: 5, who: "Alex", id: "mvp" },
  { at: 7, who: "Zuri", id: "legend" },
  { at: 9, who: "Kai", id: "vip" },
  { at: 10.5, who: "Herobrine", id: "key_epic" },
  { at: 12, who: "Alex", id: "legend" },
  { at: 13.5, who: "Steve", id: "trail" },
  { at: 15, who: "Kai", id: "mvp" },
  { at: 17, who: "Zuri", id: "legend" },
];
const HITS = BUYS.map((b) => ({ ...b, at: f(b.at), price: product(b.id).price, name: product(b.id).name }));
const START = TARGET - HITS.reduce((v, b) => v + b.price, 0);
const T = { near: f(1), lay: f(18.25), bar: f(20.5), end: f(24) };
const FULL = HITS[8].at + 6;
const pictures = pack({}, () => ({ cell: { w: 1, h: 5, draw: (c) => ["#d6ff9e", "#8dff2e", "#7ae81f", "#55b812", "#3b850b"].forEach((colour, y) => ((c.fillStyle = colour), c.fillRect(0, y, 1, 1))) } }));

const settle = (x: number) => (x <= 0 ? 0 : 1 - Math.exp(-0.2 * x) * Math.cos(0.42 * x));
const levelAt = (t: number) => (START + HITS.reduce((v, b) => v + b.price * settle(t - b.at), 0)) / TARGET;
const sumAt = (t: number) => START + HITS.reduce((v, b) => v + b.price * go(t, b.at, 8, (x) => x), 0);

const CELLS = 18;
const DIST = 8;
const K = 1700 / DIST;
const MID = { x: 505, y: 960 };
const at = (x: number, y: number) => ({ x: (x - MID.x) / K, y: (MID.y - y) / K });
// The bar in px of the frame once it stands straight.
const XP = { w: 870, h: 74, y: 732 };
const [LONG, HIGH] = [XP.w / K, XP.h / K];
const EDGE = 0.045;
const PITCH = (LONG - 2 * EDGE) / CELLS;

const set = setOf((scene, lamp) => {
  scene.add(new THREE.HemisphereLight("#eaffdc", "#12301c", 1.3));
  lamp.position.set(-3, 6, 7);
  lamp.intensity = 2;
  const bar = new THREE.Group();
  const dull = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.85 });
  const box = (w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) => {
    const it = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    it.position.set(x, y, z);
    it.castShadow = it.receiveShadow = true;
    bar.add(it);
    return it;
  };
  // A black trough with a dark place for every cell.
  const [black, empty] = [dull("#0a0f08"), dull("#24361d")];
  box(LONG, HIGH, 0.1, black, 0, 0, -0.17);
  for (const y of [-1, 1]) box(LONG, EDGE, 0.3, black, 0, (y * (HIGH - EDGE)) / 2, 0);
  for (const x of [-1, 1]) box(EDGE, HIGH, 0.3, black, (x * (LONG - EDGE)) / 2, 0, 0);
  // Five rows of points from light to dark, like every bar of the game.
  const map = crisp(pictures.of("cell"));
  const cells = Array.from({ length: CELLS }, (_, i) => {
    const x = -LONG / 2 + EDGE + i * PITCH;
    box(PITCH - 0.03, HIGH - 2 * EDGE, 0.04, empty, x + PITCH / 2, 0, -0.1);
    const look = new THREE.MeshStandardMaterial({ map, roughness: 0.55, emissive: "#ffffff", emissiveMap: map, emissiveIntensity: 0.5 });
    const m = new THREE.Mesh(new THREE.BoxGeometry(PITCH - 0.03, HIGH - 2 * EDGE, 0.24).translate((PITCH - 0.03) / 2, 0, 0.12), look);
    m.position.set(x + 0.015, 0, -0.08);
    m.castShadow = true;
    bar.add(m);
    return { m, look };
  });
  scene.add(bar);
  return { bar, cells, marks: () => [-1, 0, 1].flatMap((x) => [-1, 1].map((y) => v3((x * LONG) / 2, (y * HIGH) / 2, 0).applyMatrix4(bar.matrixWorld))) };
});

// The page of the store: its goal and its recent purchases.
const THEME = "grove";
const W = 250;
const LARGE = 3.44;
const PAGE = { x: 75, y: 610 };
const ROW = 41;
const BAR = { x: 16, y: 47, w: W - 32, h: 14 };
const LISTED = 812;
const grow = (t: number) => go(t, T.lay, T.bar - T.lay - 4, SWING);
const barAt = () => at(PAGE.x + (BAR.x + BAR.w / 2) * LARGE, PAGE.y + (BAR.y + BAR.h / 2) * LARGE);

const poseAt = (now: number) => {
  const s = set();
  const near = go(now, T.near - 4, 24, SWING);
  const lay = go(now, T.lay, T.bar - T.lay, SWING);
  const level = clamp01(levelAt(now)) * CELLS;
  // Close to the last full cell first, then the whole of it.
  const [turn, size] = [-40 + 0.25 * now, 3.5];
  const edge = (START / TARGET + 0.03 - 0.5) * LONG * size;
  const a = (turn * Math.PI) / 180;
  const macro: Stand = { ...at(520, 1010), x: at(520, 0).x - edge * Math.cos(a), z: edge * Math.sin(a), ry: turn, rx: 10, rz: 5, s: size };
  const up: Stand = { ...at(505, XP.y), ry: 5 * Math.sin((now - 20) * 0.035), rx: 4 };
  const jolt = HITS.reduce((v, b) => v + decay(now, b.at, 10) * Math.sin((now - b.at) * 1.1), 0);
  const p = blend(blend(macro, up, near), { ...barAt() }, lay);
  stand(s.bar, { ...p, y: p.y! - 0.05 * jolt * (1 - lay), z: p.z! + 0.6 * Math.sin(Math.PI * lay), rz: p.rz! + 0.5 * jolt * (1 - lay) });
  s.bar.scale.set(p.s! * mix(1, (BAR.w * LARGE) / XP.w, lay), p.s! * mix(1, (BAR.h * LARGE) / XP.h, lay), p.s! * mix(1, 0.3, lay));
  const flash = HITS.reduce((v, b) => v + decay(now, b.at, 12), 0);
  const all = decay(now, FULL, 22);
  s.cells.forEach(({ m, look }, i) => {
    const full = clamp01(level - i);
    m.visible = full > 0.02;
    m.scale.x = Math.max(0.02, full);
    // What has just been filled stands out of the bar for a moment, and a wave runs over a full one.
    const fresh = Math.exp(-Math.abs(level - 0.5 - i) / 1.5) * flash;
    const wave = now > FULL - 6 ? Math.exp(-(((now - FULL + 6) * 1.3 - i) ** 2) / 5) : 0;
    m.scale.z = 1 + (1.5 * fresh + 1.4 * wave) * (1 - lay);
    look.emissiveIntensity = 0.5 + 0.8 * fresh + 0.9 * wave + 0.5 * all;
  });
  aim(s.camera, { at: v3(0, 0, 0), dist: DIST, yaw: 0, pitch: 0, x: MID.x - 540, y: 0 });
  return { focus: DIST - 0.2, aperture: mix(0.12, 0.03, near), x: MID.x - 540, y: 0, bloom: 0.16 };
};

const money = (v: number) => `$${v.toFixed(2)}`;
const AGO = ["1 minute ago", "3 minutes ago", "8 minutes ago", "12 minutes ago", "20 minutes ago", "31 minutes ago", "45 minutes ago"];
const FIRST = [{ who: "Kai", name: "VIP rank" }, { who: "Alex", name: "Vote key x5" }];
const Widgets: React.FC<{ t: number }> = ({ t }) => {
  const here = go(t, T.near + 2, 18, SWING);
  if (here <= 0) return null;
  const g = grow(t);
  const n = HITS.filter((b) => t >= b.at - 12).length;
  const rows = [...HITS.slice(0, n).reverse(), ...[...FIRST].map((x) => ({ ...x, at: -99 }))];
  const coming = n ? go(t, HITS[n - 1].at - 12, 12, SWING) : 1;
  const sum = Math.min(TARGET, sumAt(t));
  const percent = Math.floor((sum / TARGET) * 100 + 0.001);
  const shown = go(t, T.bar - 3, 4, (x) => x);
  const css = `
.qs-store{min-height:0!important;background:none!important}
.qs-store::before,.qs-store::after{display:none!important}
.qs-store>.qs-layer,.qs-header,.qs-net,.qs-section:not(.qs-section-goal):not(.qs-section-recent),.qs-index{display:none!important}
.qs-wrap,.qs-section{margin:0!important;padding:0!important;max-width:none!important}
.qs-goal,.qs-recent{margin:0 0 10px!important;padding:13px 16px 14px!important;box-sizing:border-box!important;overflow:hidden!important}
.qs-goal{height:75px!important;opacity:${go(t, T.lay + 3, 10, (x) => x)}!important;transform:translateY(${(-26 * (1 - g)).toFixed(2)}px)}
.qs-goal-head{margin:0 0 9px!important;flex-wrap:nowrap!important;height:25px;align-items:center!important}
.qs-goal h2{font-size:15.5px!important;line-height:1.3!important;white-space:nowrap}
.qs-goal{position:relative!important}
.qs-goal-value{position:absolute!important;right:16px;top:18px;font-size:11.8px!important;line-height:1.2!important;white-space:nowrap;font-variant-numeric:tabular-nums}
.qs-goal-bar{height:${BAR.h}px!important;opacity:${shown}!important}
.qs-goal-fill{transition:none!important;background:linear-gradient(180deg,#a5ff55,#63cc18)!important}
.qs-recent{height:${50 + 3 * ROW}px!important}
.qs-recent h2{font-size:19px!important;line-height:1.3!important;margin:0 0 9px!important}
.qs-recent-list{gap:0!important;transform:translateY(${(-(1 - coming) * ROW).toFixed(2)}px)}
.qs-recent-item{height:${ROW}px!important;flex:none!important;flex-direction:column!important;gap:1px!important;justify-content:flex-start!important;font-size:16.5px!important;font-weight:600!important;line-height:1.2!important;letter-spacing:-.01em;white-space:nowrap}
.qs-recent-item:first-child{transform:translateX(${(-(1 - coming) * 260).toFixed(1)}px)}
.qs-recent-ago{font-size:12.5px!important;font-weight:500!important}`;
  const hit = HITS.reduce((v, b) => v + decay(t, b.at, 9) * Math.sin((t - b.at) * 1.1), 0);
  return (
    <div data-card="widgets" style={{ position: "absolute", left: 0, top: 0, width: W * LARGE, transformOrigin: "0 0", zIndex: 1500, transform: `translate(${PAGE.x}px, ${(mix(LISTED - 85 * LARGE, PAGE.y, g) + (1 - here) * 1000 + 6 * hit * (1 - g)).toFixed(1)}px)` }}>
      <div style={{ width: W, zoom: LARGE }}>
        <Shop w={W} theme={THEME} css={css} widgets={{ goal: { title: null, mode: "amount", percent, bar: percent, raised: money(sum), target: money(TARGET) }, recent: rows.slice(0, 7).map((r, i) => ({ name: maskNickname(r.who) as string, product: r.name, ago: AGO[i] })) }} />
      </div>
    </div>
  );
};

// Digits as the game writes them, five points by seven, one number to a row.
const DIGITS: Record<string, readonly number[]> = {
  0: [14, 17, 19, 21, 25, 17, 14], 1: [4, 12, 4, 4, 4, 4, 31], 2: [14, 17, 1, 6, 8, 17, 31], 3: [14, 17, 1, 6, 1, 17, 14], 4: [3, 5, 9, 17, 31, 1, 1], 5: [31, 16, 30, 1, 1, 17, 14], 6: [6, 8, 16, 30, 17, 17, 14], 7: [31, 17, 1, 2, 4, 4, 4], 8: [14, 17, 17, 14, 17, 17, 14], 9: [14, 17, 17, 15, 1, 2, 12],
  $: [4, 15, 16, 14, 1, 30, 4], ".": [0, 0, 0, 0, 0, 0, 1], "/": [1, 1, 2, 4, 8, 16, 16], " ": [0, 0, 0, 0, 0, 0, 0],
};
const wideOf = (c: string) => (c === "." ? 1 : c === " " ? 2 : 5);
// How far it is, over the bar where the game writes a level.
const Level: React.FC<{ t: number }> = ({ t }) => {
  const [here, out] = [go(t, T.near + 8, 10, (x) => x), go(t, T.lay - 2, 7, (x) => x)];
  if (here <= 0 || out >= 1) return null;
  const hit = HITS.reduce((v, b) => v + decay(t, b.at, 9), 0);
  const text = `${money(Math.min(TARGET, sumAt(t)))} / $${TARGET}`;
  let x = 1;
  const dots = [...text].flatMap((c) => {
    const w = wideOf(c);
    const list = DIGITS[c].flatMap((row, y) => Array.from({ length: w }, (_, i) => ((row >> (w - 1 - i)) & 1 ? [x + i, y + 1] : null)).filter((d) => d !== null));
    x += w + 1;
    return list;
  });
  const P = 9;
  return (
    <svg width={x * P} height={9 * P} viewBox={`0 0 ${x} 9`} shapeRendering="crispEdges" style={{ position: "absolute", left: 505 - (x * P) / 2, top: 592, zIndex: 8000, opacity: here * (1 - out), transform: `scale(${(1 + 0.07 * hit).toFixed(4)})` }}>
      {dots.map(([a, b]) => <path key={`o${a},${b}`} fill="#0a0f08" d={`M${a - 1} ${b}h3v1h-3zM${a} ${b - 1}h1v3h-1z`} />)}
      {dots.map(([a, b]) => <rect key={`${a},${b}`} x={a} y={b} width={1} height={1} fill="#80ff20" />)}
    </svg>
  );
};

const LEAF: Tone = { ...NIGHT, accent: ["#e6ffc4", "#80ff20"] };
// The words stand in the dark until the light from the bar runs over them.
const lit: Way = (row, t, i) => {
  const p = go(t, i * 1.5, 12, (x) => 1 - (1 - x) ** 2) * 118;
  const mask = p >= 118 ? undefined : `linear-gradient(90deg, #000 ${p - 16}%, transparent ${p}%)`;
  return { ...(row === "legal" ? RISE(row, t, i) : {}), opacity: t < i ? 0 : 1, WebkitMaskImage: mask, maskImage: mask };
};

const View: React.FC<SceneProps> = () => {
  const t = useT();
  const near = go(t, T.near - 4, 24, SWING);
  const lay = go(t, T.lay, T.bar - T.lay, SWING);
  const flash = HITS.reduce((v, b) => v + decay(t, b.at, 16), 0) + 1.4 * decay(t, FULL, 26);
  const out = go(t, T.end - 9, 11, (x) => x * x);
  const run = go(t, T.end - 7, 20, (x) => 1 - (1 - x) ** 2);
  const level = clamp01(levelAt(t));
  return (
    <>
      <Ground colour="linear-gradient(180deg, #0a2413 0%, #12391f 50%, #071a0e 100%)">
        <div style={{ position: "absolute", left: mix(505, 70 + 870 * level, near * (1 - lay)) - 700, top: mix(1010, 740, near) - 600, width: 1400, height: 1200, background: "radial-gradient(ellipse at 50% 50%, rgba(128,255,32,.4), transparent 62%)", opacity: (0.4 + 0.3 * flash) * (1 - 0.45 * lay) * (1 - out) }} />
      </Ground>
      <div style={{ position: "absolute", inset: 0, zIndex: 1000, transform: `translateY(${(out * 1500).toFixed(1)}px)` }}>
        <Widgets t={t} />
        <Level t={t} />
        {t < T.bar + 1 ? <GlLayer z={2000} shot={() => set().shot} aim={(shot) => (shot.pose = poseAt)} there={pictures.there} load={pictures.load} /> : null}
      </div>
      <Title rows={["Show them", "*the goal.*"]} size={150} out={HITS[3].at - 7} tone={LEAF} />
      <Title rows={["Every sale", "*moves it.*"]} size={150} at={HITS[3].at} out={T.lay - 2} tone={LEAF} />
      <Title rows={["Right there", "*on your store.*"]} size={124} at={T.lay + 6} out={T.end - 9} tone={LEAF} />
      <Tags y={1424} at={T.near + 14} out={T.lay - 4} tone={LEAF}>{["Pro plan", "Demo store"]}</Tags>
      <Tags y={528} at={T.lay + 10} out={T.end - 9} tone={LEAF}>{["Pro plan", "Demo store"]}</Tags>
      {run > 0 && run < 1 ? <div style={{ position: "absolute", left: -300 + 1500 * run, top: 700, width: 420, height: 7, borderRadius: 9, zIndex: 9450, background: "linear-gradient(90deg, transparent, #b8ff7a 80%, #fff)", boxShadow: "0 0 40px 8px rgba(128,255,32,.6)", opacity: Math.sin(Math.PI * run) ** 0.5 }} /> : null}
      <EndCard at={T.end - 1} way={lit} tone={LEAF} />
    </>
  );
};

export const salesGoal: Scene[] = [
  {
    id: "sales-goal",
    at: 0,
    View,
    cues: (): Cue[] => [
      { at: T.near - 4, to: T.near + 20, sound: "whoosh", event: "back from the bar", gain: -4 },
      ...HITS.flatMap((b, i): Cue[] => [
        { at: b.at - 12, to: b.at, sound: "whoosh", event: `${b.name} comes into the list`, gain: -10, pan: -0.4 },
        { at: b.at, sound: "pop", event: "more of the bar is full", gain: -2, pan: 0.3 },
        { at: b.at + 1, sound: "chime", event: "more of the bar is full", gain: -12 + i * 0.6, pan: 0.3 },
      ]),
      { at: FULL, sound: "rankup", event: "the bar is full", gain: -4, duck: 1.5 },
      { at: T.lay, to: T.bar, sound: "sweep", event: "the bar sinks into the page", gain: -3 },
      { at: T.bar, sound: "click", event: "it is the bar of the page", gain: 0 },
      { at: T.end - 9, to: T.end + 2, sound: "whoosh", event: "the page leaves", gain: -5 },
      { at: T.end - 6, to: T.end + 13, sound: "beam", event: "light runs over the name", gain: -5 },
      { at: T.end, sound: "logo", event: "the name", gain: -3, duck: 2 },
    ],
  },
];
