import * as THREE from "three";
import SalesChart from "@/components/charts/SalesChart";
import * as Reports from "@/app/app/shop/[id]/reports/page";
import { Viewport } from "../core/viewport";
import { GlLayer } from "../gl/Layer";
import { mixOrbit, setOf, v3 } from "../gl/set";
import { glossy, lampsTo } from "../gl/studio";
import { aim } from "../gl/world";
import { decay, go, mix, SETTLE, SWING } from "../kit/ease";
import type { Scene, SceneProps } from "../kit/world";
import { product, type ProductId } from "../parts/demo";
import { useT } from "../scenes/common";
import { Film } from "../state";
import type { Cue } from "../Sound";
import { EndCard, f, Ground, NIGHT, Tags, Title, Veil, type Tone, type Way } from "./kit";

// Thirty days of a demo store. They are the lit row in a dark field of bars at first; the camera rises out of it until that row is the chart of the dashboard, with a real day under the pointer. Then the panel turns over to the revenue of every product.
const IDS: ProductId[] = ["legend", "mvp", "vip", "key_epic", "trail", "key_vote"];
const COUNTS = [
  [0, 2, 1, 0, 1, 2], [1, 1, 1, 1, 0, 1], [0, 1, 2, 0, 1, 0], [0, 0, 1, 1, 0, 2], [1, 1, 1, 0, 1, 1], [2, 1, 1, 1, 0, 1], [2, 2, 1, 1, 1, 2],
  [1, 1, 0, 1, 0, 1], [0, 1, 1, 0, 1, 1], [0, 2, 0, 1, 0, 1], [1, 0, 1, 0, 1, 2], [1, 1, 2, 1, 0, 1], [2, 2, 1, 0, 1, 2], [3, 2, 1, 2, 1, 1],
  [1, 2, 1, 0, 1, 1], [1, 0, 1, 1, 0, 1], [0, 2, 1, 1, 1, 0], [1, 1, 1, 0, 0, 2], [1, 2, 1, 1, 1, 1], [3, 1, 2, 1, 1, 2], [3, 3, 2, 1, 1, 3],
  [1, 2, 1, 1, 0, 1], [1, 1, 1, 0, 1, 1], [1, 1, 2, 1, 0, 0], [2, 1, 0, 1, 1, 1], [1, 2, 2, 0, 1, 2], [3, 2, 1, 1, 1, 1], [4, 3, 2, 2, 1, 3],
  [2, 2, 1, 1, 1, 1], [2, 1, 2, 1, 0, 2],
];
const cents = (v: number) => Math.round(v * 100) / 100;
const DAYS = COUNTS.map((row, i) => ({
  day: new Date(Date.UTC(2026, 10, 21 + i)).toISOString().slice(0, 10),
  total: cents(row.reduce((v, n, k) => v + n * product(IDS[k]).price, 0)),
  count: row.reduce((a, b) => a + b, 0),
}));
const ROWS = IDS.map((id, k) => ({ name: product(id).name, units: COUNTS.reduce((v, r) => v + r[k], 0), orders: COUNTS.reduce((v, r) => v + r[k], 0), currency: "USD", revenue: cents(COUNTS.reduce((v, r) => v + r[k], 0) * product(id).price) })).sort((a, b) => b.revenue - a.revenue);
const TOP = 4;
const BEST = DAYS.reduce((b, d, i) => (d.total > DAYS[b].total ? i : b), 0);

const T = { rise: f(5), chart: f(8), days: [9.5, 10.5, 11.5, 12.5].map(f), turn: f(14.5), end: f(20) };
const HOVER = [6, 10, 20, BEST];

// The chart's own measures at this width, see frame() in components/charts/SalesChart.js.
const Z = 2.9;
const CHART = { x: 12, y: 44, w: 276, h: 190, left: 50, top: 20, right: 10, bottom: 26 };
const SHEET = { x: 70, y: 574, w: 300, h: 316 };
const PLOT = { w: CHART.w - CHART.left - CHART.right, h: CHART.h - CHART.top - CHART.bottom };
const BAND = PLOT.w / DAYS.length;
const BAR = BAND * 0.62;
const STEP = (() => {
  const rough = DAYS[BEST].total / 4;
  const m = 10 ** Math.floor(Math.log10(rough));
  const s = rough / m;
  return (s <= 1 ? 1 : s <= 2 ? 2 : s <= 2.5 ? 2.5 : s <= 5 ? 5 : 10) * m;
})();
const MOST = Math.ceil(DAYS[BEST].total / STEP) * STEP;

// 60 px of the frame to a unit once the camera has come to rest.
const K = 60;
const FAR = 1700 / K;
const FOOT = { x: SHEET.x + (CHART.x + CHART.left + PLOT.w / 2) * Z, y: SHEET.y + (CHART.y + CHART.h - CHART.bottom) * Z };
const U = Z / K;
const DEPTH = 7;
const GAP = 1.25;
const rnd = (n: number) => ((v) => v - Math.floor(v))(Math.sin(n * 127.1 + 11.7) * 43758.5453);
const highOf = (r: number, i: number) => (r === 0 ? (DAYS[i].total / MOST) * PLOT.h * U : (0.14 + 0.86 * rnd(r * 31 + i) ** 1.5) * PLOT.h * U * 0.92);

const set = setOf((scene) => {
  const c = document.createElement("canvas");
  [c.width, c.height] = [4, 256];
  const pen = c.getContext("2d")!;
  const g = pen.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, "#c084fc");
  g.addColorStop(1, "#6d28d9");
  pen.fillStyle = g;
  pen.fillRect(0, 0, 4, 256);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const light = glossy({ map, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.35, envMapIntensity: 0.42 }, 0.5);
  const box = new THREE.BoxGeometry(BAR * U, 1, BAR * U).translate(0, 0.5, 0);
  // The top and the foot of a bar take one colour of the picture, not all of them.
  const uv = box.attributes.uv;
  const n = box.attributes.normal;
  for (let i = 0; i < uv.count; i++) if (Math.abs(n.getY(i)) > 0.5) uv.setXY(i, 0.5, n.getY(i) > 0 ? 0.99 : 0.01);
  const bars = new THREE.InstancedMesh(box, light, DEPTH * DAYS.length);
  bars.frustumCulled = false;
  // Only the first row has the light on; the others are plain dark metal around it.
  for (let i = 0; i < DEPTH * DAYS.length; i++) bars.setColorAt(i, new THREE.Color(i < DAYS.length ? "#ffffff" : "#5b5468").multiplyScalar(i < DAYS.length ? 1 : 0.55 + 0.35 * rnd(i)));
  scene.add(bars);
  return { bars, light, floor: 0, gloss: 0.55, marks: () => [-4, 0, 4].flatMap((x) => [0, 3].map((y) => v3(x, y, 0))) };
});

const grownAt = (t: number, r: number, i: number) => {
  // They are up from the first frame and grow in waves, one on every beat.
  const wave = [0, 1, 2, 3, 4, 5].reduce((v, b) => v + go(t, f(b + 0.5) + 0.28 * Math.abs(i - 12) + 1.2 * r, 11, SETTLE), 0) / 6;
  return mix(0.42 + 0.3 * rnd(i * 3 + r), 1, wave);
};
const M = new THREE.Matrix4();
const poseAt = (now: number) => {
  const s = set();
  const up = go(now, T.rise, T.chart - T.rise, SWING);
  for (let r = 0; r < DEPTH; r++)
    for (let i = 0; i < DAYS.length; i++) {
      const sink = r === 0 ? 1 : 1 - go(now, T.rise + 6 + (DEPTH - r) * 1.5, 13, SETTLE);
      const high = Math.max(1e-3, highOf(r, i) * grownAt(now, r, i) * sink);
      M.makeScale(1, high, 1).setPosition((i + 0.5 - DAYS.length / 2) * BAND * U, sink <= 0 ? -90 : 0, (-BAR * U) / 2 - r * GAP);
      s.bars.setMatrixAt(r * DAYS.length + i, M);
    }
  s.bars.instanceMatrix.needsUpdate = true;
  const low = { at: v3(-1.9 + 0.024 * now, 1.35, -0.9), dist: 7.4 - 0.018 * now, yaw: 38 - 0.2 * now, pitch: 9 + 0.05 * now, roll: -4 + 0.04 * now, x: 505 - 540, y: 1180 - 960 };
  const chart = { at: v3(0, 0, 0), dist: FAR, yaw: 0, pitch: 0, roll: 0, x: FOOT.x - 540, y: FOOT.y - 960 };
  const orbit = mixOrbit(low, chart, up);
  // On its way up the camera first sees the city from above.
  orbit.pitch += 34 * Math.sin(Math.PI * up);
  aim(s.camera, orbit);
  lampsTo(s.light, s.camera, 0, 0.012 * now, 0);
  s.light.own.value = mix(0.5, 0.86, up) + 0.16 * [0, 1, 2, 3, 4].reduce((v, b) => v + decay(now, f(b + 0.5) + 6, 12), 0);
  s.shot.gloss = 0.55 * (1 - up) ** 4;
  return { focus: orbit.dist - 0.4 * (1 - up), aperture: mix(0.12, 0.02, up), x: orbit.x, y: orbit.y, bloom: mix(0.1, 0.03, up) };
};

type Rows = { title: string; rows: typeof ROWS; more: number; label: (row: (typeof ROWS)[number]) => string; empty: string };
const BarTable = (Reports as unknown as { BarTable: React.FC<Rows> }).BarTable;

const CSS = `
.sheet>div{position:absolute!important;left:${CHART.x}px;width:${CHART.w}px}
.sheet .mb-4{position:absolute!important;left:0;right:0;top:15px;margin:0!important;gap:3px 14px!important}
.sheet .mb-4 span{font-size:11px!important;letter-spacing:.02em!important;color:rgba(255,255,255,.78)!important}
.sheet .relative{position:absolute!important;left:0;top:${CHART.y}px;width:${CHART.w}px}
.sheet svg text{fill:#a9a6b8;font-size:10.5px}
.sheet svg>text:nth-last-of-type(2){display:none}
.sheet .mt-5{position:absolute!important;left:0;right:0;top:${CHART.y + CHART.h + 6}px;margin:0!important;grid-template-columns:1fr 1fr!important}
.sheet .mt-5>*{padding:9px 13px 10px!important}
.sheet .mt-5>*:nth-child(2),.sheet .mt-5>*:nth-child(4){display:none!important}
.sheet .mt-5 p{font-size:11px!important;letter-spacing:.02em!important;margin:0!important;color:rgba(255,255,255,.72)!important}
.sheet .mt-5 p:nth-child(2){font-size:21px!important;line-height:1.3!important;letter-spacing:-.03em!important;color:#fff!important}
.sheet .w-44{width:136px!important;padding:9px 11px!important;border-radius:11px!important}
.sheet .w-44 p{font-size:12.5px!important;letter-spacing:0!important;color:rgba(255,255,255,.85)!important;margin-top:2px!important}
.sheet .w-44 p:nth-child(2){font-size:23px!important;letter-spacing:-.03em!important;color:#fff!important}
.sheet .w-44 p:nth-child(4),.sheet .w-44 p>span.text-white\\/25{display:none!important}
.goods section{border:0!important;background:none!important;padding:13px 16px 0!important;box-shadow:none!important}
.goods section>div p{font-size:14px!important;letter-spacing:.02em!important;color:rgba(255,255,255,.8)!important}
.goods ul{gap:9px!important;margin-top:10px!important}
.goods li>div:first-child{font-size:19px!important;line-height:1.25!important;letter-spacing:-.02em}
.goods li>div:nth-child(2){height:9px!important;margin-top:5px!important}
.goods li>div:nth-child(2)>div{transition:none!important;background:linear-gradient(90deg,#6d28d9,#c084fc)!important;transform-origin:0 50%}
.goods li>p{font-size:13.5px!important;margin-top:3px!important;color:rgba(255,255,255,.7)!important}
.goods section>p{font-size:13.5px!important;margin-top:9px!important;color:rgba(255,255,255,.7)!important}`;

const Sheet: React.FC<{ t: number }> = ({ t }) => {
  const here = go(t, T.chart - 7, 9, (x) => x);
  if (here <= 0 || t >= T.end) return null;
  const over = T.days.filter((d) => t >= d - 1).length;
  const turn = go(t, T.turn - 9, 18, SWING);
  const out = go(t, T.end - 9, 9, (x) => x * x);
  const back = turn > 0.5;
  const drawn = ROWS.map((_, i) => `.goods li:nth-child(${i + 1})>div:nth-child(2)>div{transform:scaleX(${go(t, T.turn + 2 + i * 4, 16, SETTLE).toFixed(4)})}`).join("");
  return (
    <div data-card="sheet" style={{ position: "absolute", left: SHEET.x, top: SHEET.y, width: SHEET.w * Z, height: SHEET.h * Z, zIndex: 3000, opacity: here, transformOrigin: `50% ${LINE - SHEET.y}px`, transform: `perspective(2400px) rotateY(${((back ? turn - 1 : turn) * 180).toFixed(2)}deg) scale(${(1 - 0.05 * Math.sin(Math.PI * turn)).toFixed(4)}) scaleY(${mix(1, 0.004, out).toFixed(4)})` }}>
      <div style={{ position: "absolute", inset: 0, borderRadius: 44, background: "linear-gradient(180deg, #17121f, #0f0c16)", boxShadow: "inset 0 0 0 2.5px rgba(255,255,255,.13), 0 60px 120px -30px rgba(109,40,217,.5)", zIndex: -1 }} />
      <div style={{ zoom: Z, width: SHEET.w, height: SHEET.h }}>
        <Viewport width={SHEET.w} height={SHEET.h}>
          <style>{CSS + drawn}</style>
          {back ? (
            <div className="goods"><BarTable title="REVENUE BY PRODUCT" rows={ROWS.slice(0, TOP)} more={ROWS.length - TOP} label={(row) => row.name} empty="" /></div>
          ) : (
            <Film state={{ "SalesChart.width": CHART.w, "SalesChart.hover": over ? HOVER[over - 1] : null }}>
              <div className="sheet" style={{ position: "relative", height: SHEET.h }}><SalesChart series={DAYS} currency="USD" /></div>
            </Film>
          )}
        </Viewport>
      </div>
    </div>
  );
};

const NEON: Tone = { ...NIGHT, accent: ["#ecd6ff", "#b46bff"] };
// A line draws itself and the rows of the last card grow out of it.
const LINE = 946;
const grow: Way = (row, t, i) => {
  const p = go(t, 3 + i * 1.6, 11);
  const down = row === "url" || row === "legal";
  return { opacity: p > 0 ? 1 : 0, transform: `translateY(${((1 - p) * (down ? -70 : 120)).toFixed(1)}px)`, clipPath: down ? `inset(${((1 - p) * 100).toFixed(1)}% -40px -20% -40px)` : `inset(-10% -40px ${((1 - p) * 90).toFixed(1)}% -40px)` };
};

const View: React.FC<SceneProps> = () => {
  const t = useT();
  const line = go(t, T.end - 7, 9, SETTLE);
  const gone = go(t, T.chart - 1, 6, (x) => x);
  return (
    <>
      <Ground colour="radial-gradient(ellipse 100% 45% at 47% 58%, #21113d 0%, #100819 60%, #08040f 100%)" />
      {t < T.chart + 6 ? <GlLayer z={2000} opacity={1 - gone} shot={() => set().shot} aim={(shot) => (shot.pose = poseAt)} there={() => true} load={async () => undefined} /> : null}
      <Veil colour="#08040f" to={620} on={1 - gone} soft={210} />
      <Sheet t={t} />
      <Title rows={["See what *sells.*"]} size={122} out={T.rise} tone={NEON} />
      <Title rows={["Every day,", "*every order.*"]} size={116} at={T.rise + 10} out={T.turn - 10} tone={NEON} />
      <Title rows={["And every", "*product.*"]} size={116} at={T.turn - 2} out={T.end - 9} tone={NEON} />
      <Tags y={394} out={T.rise} tone={NEON}>Demo store</Tags>
      <Tags y={502} at={T.chart} out={T.turn - 10} tone={NEON}>{["Demo store", "Free keeps 30 days"]}</Tags>
      <Tags y={502} at={T.turn + 4} out={T.end - 9} tone={NEON}>{["Pro plan", "Demo store"]}</Tags>
      {line > 0 ? <div style={{ position: "absolute", left: 505 - 435 * line, top: LINE, width: 870 * line, height: 6, borderRadius: 6, zIndex: 9450, background: "linear-gradient(90deg, #6d28d9, #c084fc)", boxShadow: "0 0 34px rgba(192,132,252,.7)" }} /> : null}
      <EndCard at={T.end - 7} way={grow} tone={NEON} />
    </>
  );
};

export const salesCharts: Scene[] = [
  {
    id: "sales-charts",
    at: 0,
    View,
    cues: (): Cue[] => [
      ...[0, 1, 2, 3, 4].flatMap((b): Cue[] => [
        { at: f(b + 0.5), to: f(b + 0.5) + 12, sound: "sweep", event: "a wave of growth", gain: -9, pan: b % 2 ? 0.3 : -0.3 },
        { at: f(b + 0.5) + 5, sound: "tick", event: "a wave of growth", gain: -3 },
      ]),
      { at: T.rise, to: T.chart, sound: "whoosh", event: "the camera rises out of the city", gain: -1 },
      { at: T.chart, sound: "thud", event: "it is the chart", gain: -1 },
      { at: T.chart, sound: "chime", event: "it is the chart", gain: -7 },
      ...T.days.map((d, i): Cue => ({ at: d, sound: i === 3 ? "rankup" : "click", event: i === 3 ? "the best day" : "one day", gain: i === 3 ? -7 : -2, pan: [-0.3, -0.1, 0.1, 0.3][i] })),
      { at: T.turn - 9, to: T.turn + 9, sound: "whoosh", event: "the panel turns over", gain: -2 },
      ...[0, 1, 2, 3].map((i): Cue => ({ at: T.turn + 6 + i * 4, sound: "tick", event: `${ROWS[i].name} draws its bar`, gain: -1 })),
      { at: T.end - 6, to: T.end + 6, sound: "sweep", event: "a line", gain: -4 },
      { at: T.end + 1, sound: "logo", event: "the name", gain: -3, duck: 2 },
    ],
  },
];
