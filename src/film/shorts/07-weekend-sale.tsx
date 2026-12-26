import * as THREE from "three";
import { GlLayer } from "../gl/Layer";
import { bodyOf, mixOrbit, once, pack, setOf, shade, v3 } from "../gl/set";
import { glossy } from "../gl/studio";
import { aim, type Orbit } from "../gl/world";
import { clamp01, decay, go, mix, SWING } from "../kit/ease";
import type { Scene, SceneProps } from "../kit/world";
import type { Product } from "../core/store";
import { useT } from "../scenes/common";
import type { Cue } from "../Sound";
import { EndCard, f, Ground, NIGHT, Tags, Title, type Tone, type Way } from "./kit";
import { Card } from "./shop";

// A board of split flaps like in a station. On Friday at six every price on it turns by itself, the weekend runs through its clock, and on Monday the old prices are back.
const COLS = 12;
const ROWS = 5;
const CHARS = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:.%$";
const COLOURS = ["#fff6ef", "#ffc531"];
const [PW, PH] = [0.72, 1.24];
const [CW, CH] = [0.655, 1.1];
const CELL = 150;
const TALL = Math.round((CELL * CH) / CW);

const pictures = pack({}, () => ({
  flaps: {
    w: CHARS.length * CELL,
    h: COLOURS.length * TALL,
    draw: (c) => {
      COLOURS.forEach((ink, row) =>
        [...CHARS].forEach((char, i) => {
          const g = c.createLinearGradient(0, row * TALL, 0, (row + 1) * TALL);
          g.addColorStop(0, "#2b2024");
          g.addColorStop(0.5, "#1c1418");
          g.addColorStop(0.505, "#251b1f");
          g.addColorStop(1, "#191115");
          c.fillStyle = g;
          c.fillRect(i * CELL, row * TALL, CELL, TALL);
          c.fillStyle = ink;
          c.font = '700 172px "Geist Mono"';
          c.textAlign = "center";
          c.textBaseline = "middle";
          c.fillText(char, (i + 0.5) * CELL, (row + 0.5) * TALL + 8);
        }),
      );
    },
  },
}));

// Half a flap with the upper or the lower part of a letter on it, turning about its long side.
const halves = once(() => {
  const all = new Map<string, THREE.BufferGeometry>();
  COLOURS.forEach((_, row) =>
    [...CHARS].forEach((char, i) => {
      for (const up of [true, false]) {
        const [w, h, r] = [CW / 2, CH / 2 - 0.012, 0.06];
        const s = new THREE.Shape();
        s.moveTo(-w, 0).lineTo(w, 0).lineTo(w, h - r).absarc(w - r, h - r, r, 0, Math.PI / 2, false).lineTo(-w + r, h).absarc(-w + r, h - r, r, Math.PI / 2, Math.PI, false).lineTo(-w, 0);
        const g = new THREE.ShapeGeometry(s, 6);
        if (!up) g.rotateZ(Math.PI);
        g.translate(0, up ? 0.012 : -0.012, 0);
        const p = g.attributes.position;
        g.setAttribute("uv", new THREE.Float32BufferAttribute(Array.from({ length: p.count }, (__, k) => [(i + p.getX(k) / CW + 0.5) / CHARS.length, 1 - (row + 0.5 - p.getY(k) / CH) / COLOURS.length]).flat(), 2));
        all.set(`${char}${row}${up ? "u" : "d"}`, g);
      }
    }),
  );
  return all;
});

const B = { w: COLS * PW + 0.5, h: ROWS * PH + 0.5 };
const set = setOf((scene, lamp) => {
  scene.add(new THREE.HemisphereLight("#ffd9cf", "#7a0a12", 0.8), shade(0.5));
  lamp.position.set(-4, 10, 7);
  lamp.intensity = 2.4;
  const board = new THREE.Group();
  const body = new THREE.Mesh(bodyOf(B.w, B.h, 0.62, 0.16, 0.04), glossy({ color: "#120b0e", roughness: 0.32, envMapIntensity: 0.9 }, 0.35));
  body.position.z = -0.36;
  body.castShadow = true;
  board.add(body);
  const face = glossy({ map: pictures.of("flaps"), roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.35, envMapIntensity: 0.25, side: THREE.DoubleSide }, 0.95);
  const cells = Array.from({ length: ROWS * COLS }, (_, i) => {
    const g = new THREE.Group();
    g.position.set(((i % COLS) - (COLS - 1) / 2) * PW, ((ROWS - 1) / 2 - Math.floor(i / COLS)) * PH, 0);
    const mesh = (z: number) => {
      const m = new THREE.Mesh(halves().get(" 0u")!, face);
      m.position.z = z;
      g.add(m);
      return m;
    };
    const [up, low, flapUp, flapLow] = [mesh(0), mesh(0), mesh(0.004), mesh(0.004)];
    board.add(g);
    return { up, low, flapUp, flapLow };
  });
  scene.add(board);
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => v3((x * B.w) / 2, (y * B.h) / 2, 0));
  return { board, cells, face, marks: () => corners.map((c) => c.clone().applyMatrix4(board.matrixWorld)) };
});

const T = { on: f(3), card: f(8), run: f(11), over: f(15), end: f(20) };
// What the board says, and from when. A star turns the letters after it yellow until the end of the row.
const SAYS: readonly { at: number; quick?: boolean; rows: readonly (string | null)[] }[] = [
  { at: -99, rows: ["FRI 17:59:57", "VIP     4.99", "MVP     9.99", "LEGEND 19.99", "FULL PRICE  "] },
  { at: f(1), quick: true, rows: ["FRI 17:59:58", null, null, null, null] },
  { at: f(2), quick: true, rows: ["FRI 17:59:59", null, null, null, null] },
  { at: T.on, rows: ["FRI 18:00:00", "VIP     *3.99", "MVP     *7.99", "LEGEND *15.99", "*20% OFF     "] },
  { at: T.run, rows: ["SAT 06:00:00", null, null, null, null] },
  { at: T.run + f(1), rows: ["SAT 18:00:00", null, null, null, null] },
  { at: T.run + f(2), rows: ["SUN 06:00:00", null, null, null, null] },
  { at: T.run + f(3), rows: ["SUN 18:00:00", null, null, null, null] },
  { at: T.over, rows: ["MON 00:00:00", "VIP     4.99", "MVP     9.99", "LEGEND 19.99", "FULL PRICE  "] },
];
const FLIP = 4.6;
const hash = (n: number) => ((x) => x - Math.floor(x))(Math.sin(n * 127.1) * 43758.5);
type Turn = { at: number; to: string };
const cellsOf = (row: string) => {
  const out: string[] = [];
  let hot = 0;
  for (const c of row) {
    if (c === "*") hot = 1;
    else out.push(`${c}${hot}`);
  }
  return out;
};
// Every letter that changes turns through a few others first, like the real thing.
const TURNS: Turn[][] = Array.from({ length: ROWS * COLS }, (_, i) => {
  const [row, col] = [Math.floor(i / COLS), i % COLS];
  const list: Turn[] = [];
  let now = "";
  for (const { at, quick, rows } of SAYS) {
    const line = rows[row];
    if (line === null) continue;
    const to = cellsOf(line)[col];
    if (to === now) continue;
    if (at < 0) list.push({ at: -999, to });
    else {
      const steps = quick || row === 0 ? 1 : 3 + Math.floor(hash(i + at) * 3);
      const start = at + (quick || row === 0 ? 0 : row * 1.2 + col * 0.45);
      for (let k = 0; k < steps; k++) list.push({ at: start + k * FLIP, to: k === steps - 1 ? to : `${CHARS[1 + Math.floor(hash(i * 7 + k + at) * 36)]}${to[1]}` });
    }
    now = to;
  }
  return list;
});

const poseAt = (now: number) => {
  const s = set();
  const parts = halves();
  s.cells.forEach(({ up, low, flapUp, flapLow }, i) => {
    const turns = TURNS[i];
    let k = turns.length - 1;
    while (k > 0 && turns[k].at > now) k--;
    const to = turns[k].to;
    const from = turns[Math.max(0, k - 1)].to;
    const p = clamp01((now - turns[k].at) / FLIP) ** 1.5;
    up.geometry = parts.get(`${to}u`)!;
    low.geometry = parts.get(`${p < 1 ? from : to}d`)!;
    flapUp.visible = p < 0.5;
    flapLow.visible = p >= 0.5 && p < 1;
    flapUp.geometry = parts.get(`${from}u`)!;
    flapLow.geometry = parts.get(`${to}d`)!;
    flapUp.rotation.x = p * Math.PI;
    flapLow.rotation.x = (p - 1) * Math.PI;
  });
  const hit = decay(now, T.on + 12, 16) * Math.sin((now - T.on - 12) * 0.7) + decay(now, T.over + 12, 16) * Math.sin((now - T.over - 12) * 0.7);
  s.board.position.set(0, B.h / 2 + 0.35, 0);
  s.board.rotation.set(0, 0, 0);
  s.board.rotation.x = 0.006 * hit;
  const Y = B.h / 2 + 0.35;
  const first: Orbit = { at: v3(0, Y, 0), dist: mix(18.2, 17.1, go(now, -10, T.card, (x) => x)), yaw: mix(-15, 12, go(now, -6, T.card + 6, (x) => x)), pitch: mix(5, 2, go(now, 0, T.card, (x) => x)), x: -35, y: 90 };
  const back: Orbit = { at: v3(0, Y, 0), dist: 17.4, yaw: mix(16, 8, go(now, T.card, f(7), (x) => x)), pitch: 2, x: -35, y: -14 };
  const last: Orbit = { ...first, dist: mix(17.4, 16.9, go(now, T.over - 6, f(5), (x) => x)), yaw: mix(-8, 7, go(now, T.over - 6, f(6), (x) => x)), pitch: 2 };
  const orbit = mixOrbit(mixOrbit(first, back, go(now, T.card - 8, 20, SWING)), last, go(now, T.over - 6, 18, SWING));
  aim(s.camera, orbit);
  s.camera.updateMatrixWorld();
  return { focus: orbit.dist, aperture: 0.06, x: orbit.x, y: orbit.y, bloom: 0.05 };
};

const RED: Tone = { ...NIGHT, soft: "rgba(255,255,255,.92)", accent: ["#ffe08a", "#ffc531"] };
const pinned = (on: boolean) => (list: Product[]) => {
  const p = list.find((q) => q.id === "prod_mvp")!;
  return [{ ...p, description: "", ...(on ? { percentOff: 20, priceLabel: "$7.99", compareAtLabel: "$9.99", sale: { percent: 20, price: null, endsAt: "2027-01-04T00:00:00.000Z", countdown: true } } : { priceLabel: "$9.99", compareAtLabel: null, sale: null }) }] as Product[];
};
const SALE = pinned(true);
const END = Date.parse("2027-01-04T00:00:00.000Z");
const [WIDE, HIGH, BIG] = [290, 318, 2.38];
const CSS = `
.qs-card{background:#f5f2ec!important;border-radius:12px!important;overflow:hidden!important}
.qs-card-media{flex:none!important;height:106px!important}
.qs-card-body{padding:10px 14px 14px!important;display:block!important;text-align:left!important}
.qs-badges{position:absolute!important;left:12px;top:12px;margin:0!important;z-index:3}
.qs-badge{font-size:16px!important;padding:5px 11px!important;font-weight:700!important;letter-spacing:-.01em!important}
.qs-card-name{font-size:24px!important;margin:0!important;line-height:1.15!important}
.qs-card-price{font-size:28px!important;margin:2px 0 0!important;line-height:1.15!important;font-weight:700!important}
.qs-card-was{font-size:21px!important;margin-right:9px!important}
.qs-countdown{display:block!important;font-size:18.5px!important;font-weight:650!important;line-height:1.2!important;margin:8px 0 10px!important;white-space:nowrap!important;font-variant-numeric:tabular-nums}
.qs-buy{margin:0!important}
.qs-buy .qs-btn{height:42px!important;font-size:18px!important;width:100%!important;margin:0!important}`;
// The product as a player sees it, with the clock of the sale running: first by the second, then the whole weekend in four beats.
const Product3D: React.FC<{ t: number }> = ({ t }) => {
  const here = go(t, T.card - 8, 20, SWING);
  const gone = go(t, T.over - 8, 14, (x) => x * x);
  if (here <= 0 || gone >= 1) return null;
  const DAY = 86400000;
  const start = END - 2 * DAY - 6 * 3600000 + 1000;
  // The clock of the sale says what the clock on the board leaves.
  const half = [0, 1, 2, 3].reduce((v, i) => v + go(t, T.run + f(i), 7, (x) => x), 0);
  const now = t < T.run ? start + Math.floor(Math.max(0, t - T.card) / 15) * 1000 : END - (2 * DAY + 6 * 3600000) + (half * DAY) / 2;
  return (
    <div data-card="product" style={{ position: "absolute", left: 470 + 35 - (WIDE * BIG) / 2, top: 742, width: WIDE * BIG, height: HIGH * BIG, zIndex: 8000, transform: `perspective(2000px) translateY(${((1 - here) * 1300 + gone * 1400).toFixed(1)}px) rotateX(${((1 - here) * -30 + 4).toFixed(2)}deg) rotateY(${mix(-9, 6, go(t, T.card - 8, T.over - T.card, (x) => x)).toFixed(2)}deg)`, borderRadius: 28, boxShadow: "0 70px 110px -30px rgba(40,0,4,.75)" }}>
      <div style={{ width: WIDE, height: HIGH, zoom: BIG }}>
        <Card w={WIDE} h={HIGH} theme="raster" products={SALE} state={{ now, seconds: true }} css={CSS} />
      </div>
    </div>
  );
};

// The rows turn down like flaps.
const flap: Way = (_, t, i) => {
  const p = clamp01((t - i * 1.6) / 8);
  const e = 1 - (1 - p) ** 2;
  return { opacity: p > 0 ? 1 : 0, transform: `perspective(900px) rotateX(${((1 - e) * 92 - (p >= 1 ? 9 * decay(t, i * 1.6 + 8, 6) * Math.sin((t - i * 1.6 - 8) * 0.9) : 0)).toFixed(2)}deg)`, transformOrigin: "50% 0%" };
};

const View: React.FC<SceneProps> = () => {
  const t = useT();
  const bye = go(t, T.end - 10, 12, (x) => x * x);
  return (
    <>
      <Ground colour="radial-gradient(ellipse 100% 60% at 47% 40%, #e8202f 0%, #c50f22 55%, #8f0716 100%)" />
      {t < T.end + 2 ? (
        <div style={{ position: "absolute", inset: 0, zIndex: 2, transform: `perspective(1600px) translateY(${(bye * 260).toFixed(1)}px) rotateX(${(-100 * bye).toFixed(2)}deg)`, transformOrigin: "50% 72%" }}>
          <GlLayer z={2} shot={() => set().shot} aim={(shot) => (shot.pose = poseAt)} there={pictures.there} load={pictures.load} />
        </div>
      ) : null}
      <Product3D t={t} />
      <Title rows={["Weekend sale?", "*Set it once.*"]} size={122} out={T.card - 8} tone={RED} />
      <Title rows={["Every buyer sees", "*the clock.*"]} size={112} at={T.card} out={T.over - 9} tone={RED} />
      <Title rows={["It ends", "*by itself.*"]} size={140} at={T.over} out={T.end - 10} tone={RED} />
      <Tags y={545} out={T.end - 10} tone={RED} fill="rgba(60,0,8,.45)">{["Pro plan", "Demo store"]}</Tags>
      <EndCard at={T.end - 2} way={flap} tone={RED} />
    </>
  );
};

export const weekendSale: Scene[] = [
  {
    id: "weekend-sale",
    at: 0,
    View,
    cues: (): Cue[] => [
      { at: f(1), sound: "tick", event: "17:59:58", gain: 0 },
      { at: f(2), sound: "tick", event: "17:59:59", gain: 0 },
      { at: T.on, sound: "impact", event: "six o'clock", gain: -3, duck: 1 },
      ...Array.from({ length: 12 }, (_, i): Cue => ({ at: T.on + i * 2, sound: i % 2 ? "key" : "tick", event: "the flaps turn", gain: -3 - i * 0.3, pan: (i / 11) * 0.6 - 0.3 })),
      { at: T.on + 24, sound: "chime", event: "the sale is on", gain: -6 },
      { at: T.card - 8, to: T.card + 12, sound: "whoosh", event: "the product comes up", gain: -3 },
      ...[0, 1, 2, 3].map((i): Cue => ({ at: T.card + 15 + i * 15, sound: "tick", event: "the clock of the sale", gain: -5 })).filter((c) => c.at < T.run),
      { at: T.run, to: T.over - 8, sound: "riser", event: "the weekend runs through", gain: -6 },
      ...[0, 1, 2, 3].map((i): Cue => ({ at: T.run + f(i), sound: "tick", event: "half a day", gain: -2 })),
      { at: T.over - 8, to: T.over + 6, sound: "whoosh", event: "the product drops away", gain: -5 },
      { at: T.over, sound: "impact", event: "Monday", gain: -5, duck: 1 },
      ...Array.from({ length: 12 }, (_, i): Cue => ({ at: T.over + i * 2, sound: i % 2 ? "key" : "tick", event: "the old prices turn back", gain: -3 - i * 0.3, pan: 0.3 - (i / 11) * 0.6 })),
      { at: T.end - 10, to: T.end + 2, sound: "whoosh", event: "the board folds away", gain: -4 },
      ...[0, 1, 2, 3, 4].map((i): Cue => ({ at: T.end + 5 + Math.round(i * 1.6), sound: "key", event: "a row of the last card turns down", gain: -3 })),
      { at: T.end + 1, sound: "logo", event: "the name", gain: -3, duck: 2 },
    ],
  },
];
