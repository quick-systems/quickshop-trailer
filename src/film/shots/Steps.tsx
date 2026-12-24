import { Img, staticFile, useCurrentFrame } from "remotion";
import { sans } from "../core/fonts";
import { pick, useLayout, type Layout } from "../core/layout";
import { PURPLE } from "../core/ui";
import { Camera, layer, see, useCamera } from "../kit/camera";
import { clamp01, come, decay, go, leave, mix, pop, RELEASE, SETTLE, SWING, track } from "../kit/ease";
import { Plane3D } from "../kit/plane";
import { Headline, type Shot, type ShotProps } from "../kit/reel";
import { Cursor3D, flip, pressed, Stage } from "../kit/stage";
import { KineticText, type Word } from "../kit/text";
import { beat, hit } from "../kit/time";
import { product, SALE, STORE } from "../parts/demo";
import { ConnectScreen, CreatePreview, CreateScreen, ProductCard, ProductScreen, SCREEN_W, ThemeControl, WalletScreen } from "../parts/Screens";
import type { Cue } from "../Sound";

// Nineteen beats, one camera move: four stations stand on one lit path that climbs away into the depth.
// The light runs ahead of the camera, stops at a number while its step is done, and leaves with a tick.

const AT = [4, 8, 12, 16];
const S = AT.map(hit);
const END = hit(19);
const COMMAND = SALE.command.replace(SALE.player, "{player}");
const MVP = product(SALE.product);
// The numbers appear one after the other; the first is there before the shot begins.
const COUNT = [-9, hit(0.5), hit(1), hit(1.5)];
// How many characters stand at `t` when they come `every` frames.
const chars = (text: string, t: number, at: number, every: number) => text.slice(0, Math.max(0, Math.floor((t - at) / every) + 1));

// Frames of every step, counted from its beat.
const CREATE = { type: 4, every: 1.4, next: 22, usd: 26, make: 32, done: 34 };
const LOOKS = ["grove", "neon", "sakura", "aurora"];
const THEME = [0, 1, 2, 3].map((k) => (k ? Math.round(beat(AT[1] + k * 0.85)) - S[1] : 0));
const PRODUCT = { name: 3, art: 13, price: 15, turn: 22, type: 25, add: 41 };
const LIVE = { rows: [1, 5, 9], turn: 14, on: 19 };

type P3 = { x: number; y: number; z: number };
const STEP = (L: Layout): P3 => pick(L, { x: 1100, y: -380, z: -1500 }, { x: 520, y: -640, z: -1500 });
const placeOf = (L: Layout, i: number): P3 => ((d) => ({ x: i * d.x, y: i * d.y, z: i * d.z }))(STEP(L));
const nodeOf = (L: Layout): P3 => pick(L, { x: -760, y: -300, z: 0 }, { x: -400, y: -622, z: 0 });

// A point of the path: whole numbers are the stations. It runs straight, so no part of it folds up in the distance.
const pathAt = (L: Layout, q: number): P3 => {
  const i = Math.floor(q);
  const s = q - i;
  const at = (k: number) => {
    const p = placeOf(L, Math.min(3, Math.max(0, k)));
    const n = nodeOf(L);
    const out = k < 0 ? k : k > 3 ? k - 3 : 0;
    const step = STEP(L);
    return { x: p.x + n.x + out * step.x, y: p.y + n.y + out * step.y, z: p.z + n.z + out * step.z };
  };
  const [a, b] = [at(i), at(i + 1)];
  return { x: mix(a.x, b.x, s), y: mix(a.y, b.y, s), z: mix(a.z, b.z, s) };
};

const SAMPLES = 22;
// It shows from `from` to `draw` and is lit up to `head`; `tip` lights the end that is being drawn.
const Path: React.FC<{ head: number; from: number; draw: number; tip: boolean; colour: string }> = ({ head, from, draw, tip, colour }) => {
  const L = useLayout();
  const { m, W, H } = useCamera();
  const spots = [...(head > -0.98 && head < 3.98 ? [head] : []), ...(tip ? [draw] : [])].map((q) => pathAt(L, q)).map((p) => see(m, p.x, p.y, p.z));
  return (
    <>
      {[-1, 0, 1, 2, 3].map((g) => {
        const end = pathAt(L, g + 1);
        const far = see(m, end.x, end.y, end.z);
        const parts = Array.from({ length: SAMPLES }, (_, k) => {
          const q = g + k / SAMPLES;
          if (q >= draw || q < from) return null;
          const [a, b] = [q, Math.min(draw, q + 1 / SAMPLES)].map((v) => pathAt(L, v)).map((p) => see(m, p.x, p.y, p.z));
          if (a.w < 0.16 || b.w < 0.16) return null;
          const lit = q < head;
          const edge = clamp01((Math.min(a.w, b.w) - 0.16) * 6);
          return (
            <g key={k} opacity={edge}>
              {lit ? <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={colour} strokeOpacity={0.28} strokeWidth={34 * a.k} strokeLinecap="butt" /> : null}
              <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={lit ? "#efe2ff" : "#4a3c68"} strokeWidth={(lit ? 10 : 7) * a.k} strokeLinecap="round" />
            </g>
          );
        });
        return (
          <svg key={g} width={W} height={H} style={{ position: "absolute", inset: 0, zIndex: far.w > 1.25 || far.w < 0.7 ? layer(Math.max(far.w, 1.25)) - 8 : 3300 }} fill="none">
            {parts}
          </svg>
        );
      })}
      {spots.map((d, i) => (d.w > 0.2 ? <div key={i} style={{ position: "absolute", left: d.x - 70 * d.k, top: d.y - 70 * d.k, width: 140 * d.k, height: 140 * d.k, zIndex: layer(d.w) - 4, background: `radial-gradient(closest-side, #fff, ${colour} 30%, transparent)` }} /> : null))}
    </>
  );
};

const NODE = 108;
// A number that fills its ring while its step is worked on, then turns into a tick.
const Node: React.FC<{ i: number; on: number; work: number; done: number; colour: string }> = ({ i, on, work, done, colour }) => {
  const r = NODE / 2 - 5;
  return (
    <div style={{ width: NODE, height: NODE, position: "relative", borderRadius: "50%", background: `color-mix(in srgb, ${colour} ${mix(16, 100, done)}%, #0b0910)`, boxShadow: `0 0 ${60 * on}px color-mix(in srgb, ${colour} ${70 * on}%, transparent)` }}>
      <svg width={NODE} height={NODE} style={{ position: "absolute", inset: 0, transform: "rotate(-90deg)" }} fill="none">
        <circle cx={NODE / 2} cy={NODE / 2} r={r} stroke="rgba(255,255,255,0.2)" strokeWidth={6} />
        <circle cx={NODE / 2} cy={NODE / 2} r={r} pathLength={1} stroke="#efe2ff" strokeWidth={8} strokeDasharray="1 1" strokeDashoffset={1 - work} strokeLinecap="round" />
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: sans, fontSize: 60, fontWeight: 700, letterSpacing: "-0.04em", color: "#fff", opacity: 1 - done, transform: `scale(${1 - 0.5 * done})` }}>{i + 1}</div>
      <svg viewBox="0 0 24 24" width={64} height={64} style={{ position: "absolute", left: (NODE - 64) / 2, top: (NODE - 64) / 2 + 2 }} fill="none">
        <path d="M4.5 12.5 L10 18 L19.5 7" pathLength={1} stroke="#fff" strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 1.5" strokeDashoffset={1.02 * (1 - done)} />
      </svg>
    </div>
  );
};

const LABELS: Word[][][] = [
  [[["Create", 0]], [["a", 3, "accent"], ["shop.", 4, "accent"]]],
  [[["Pick", 0]], [["a", 3, "accent"], ["theme.", 4, "accent"]]],
  [[["Add", 0]], [["products.", 4, "accent"]]],
  [[["Go", 0]], [["live.", 4, "accent"]]],
];

const Card: React.FC<{ children: React.ReactNode; h: number }> = ({ children, h }) => <div style={{ width: SCREEN_W, height: h, borderRadius: 20, position: "relative" }}>{children}</div>;

const View: React.FC<ShotProps> = ({ tint = PURPLE }) => {
  const t = useCurrentFrame();
  const L = useLayout();
  const P = [0, 1, 2, 3].map((i) => placeOf(L, i));
  const over: P3 & { zoom: number; yaw: number; pitch: number } = pick(L, { x: -660, y: -470, z: 0, zoom: 0.6, yaw: -4, pitch: 4 }, { x: 30, y: -590, z: 0, zoom: 0.73, yaw: -5, pitch: -4 });
  const ride = (from: number, of: (p: P3) => number) => track(t, from, S.map((s, i) => [s - 9, of(P[i]), 17, SWING] as const));
  const arrive = S.map((s) => decay(t, s + 4, 14)).reduce((a, b) => a + b, 0);
  const lens = {
    x: ride(over.x, (p) => p.x) + 14 * Math.sin(t * 0.045),
    y: ride(over.y, (p) => p.y),
    z: ride(over.z, (p) => p.z),
    zoom: track(t, over.zoom * 0.9, [[-6, over.zoom, 60, SETTLE], [S[0] - 9, 0.97, 17, SWING], ...S.slice(1).flatMap((s) => [[s - 24, 1.05, 18, SETTLE], [s - 9, 0.97, 17, SWING]] as const), [S[3] + LIVE.turn, 1.07, 30, SETTLE]]),
    yaw: track(t, over.yaw + 13, [[-6, over.yaw, 66, SETTLE], [S[0] - 9, 9, 19, SWING], [S[0] + 10, 2, 40, SETTLE], [S[1] - 9, -10, 19, SWING], [S[1] + 10, -2, 40, SETTLE], [S[2] - 9, 9, 19, SWING], [S[2] + 10, 1, 40, SETTLE], [S[3] - 9, -10, 19, SWING], [S[3] + 10, 3, 44, SETTLE]]),
    pitch: track(t, over.pitch + 6, [[-6, over.pitch, 40, SETTLE], [S[0] - 9, 4, 18, SWING], [S[1] - 9, -3, 18, SWING], [S[2] - 9, 4, 18, SWING], [S[3] - 9, -2, 18, SWING]]),
    roll: track(t, -3, [[-6, 0, 40, SETTLE], ...S.map((s, i) => [s - 9, i % 2 ? 1.2 : -1.2, 18, SWING] as const)]),
  };
  const s = pick(L, 2.42, L.w / SCREEN_W);
  const px = pick(L, 430, -35);
  // Where a panel of height h hangs in a station: under the label in 9:16, beside it in 16:9.
  const panel = (i: number, h: number) => ({ x: P[i].x + px, y: P[i].y + pick(L, 0, -520 + (h * s) / 2), z: P[i].z, scale: s });
  // From afar the first panel stands closer to its number and larger.
  const near = (p: Pose): Pose => (L.tall ? p : { ...p, x: p.x - 270 * afar, scale: p.scale * (1 + 0.25 * afar) });
  const tilt = (i: number) => (i % 2 ? 9 : -9);
  // A station's panels: the first stand from the start, the others open when the camera comes. From afar only the numbers show.
  const show = (i: number) => (i ? go(t, S[i] - 8, 7) : 1) * (i < 3 ? 1 - leave(t, S[i + 1] - 8, 6) : 1);
  const afar = 1 - go(t, S[0] - 9, 17, SWING);
  const number = (i: number) => clamp01((t - COUNT[i]) / 3) * mix(show(i), 1, 1 - go(t, S[0] - 8, 8));
  const stay = (i: number) => (t > S[i] + 9 || i === 0 ? false : true) || (i < 3 && t > S[i + 1] - 10) || t < S[0] + 8;

  const head = track(t, 0, [...S.slice(1).map((at, i) => [at - 12, i + 1, 15, SWING] as const), [END - pick(L, 10, 6), 3.9, 18, SWING]]);
  // The way ahead shows from afar. In 9:16 it would run through a step's words, so there the light draws it as it goes.
  const ahead = go(t, -6, 34, SETTLE) * pick(L, 1, 1 - go(t, S[0] - 9, 8));
  const ends = [CREATE.done, THEME[3] + 3, PRODUCT.add + 1, LIVE.on];

  return (
    <Camera lens={lens}>
      <Stage tint={tint} glow={1 + 0.25 * arrive + 0.7 * decay(t, S[3] + LIVE.on, 24)}>
        <Path head={head} from={-go(t, S[0] - 3, 9, SWING)} draw={Math.max(head, 3.96 * ahead)} tip={t < S[0] - 9 && ahead < 0.99} colour={tint.b} />
        {P.map((p, i) => {
          const o = number(i);
          if (o <= 0.002) return null;
          const n = nodeOf(L);
          const u = t - S[i];
          const done = come(t, S[i] + ends[i], 9);
          const words = LABELS[i].map((line) => line.map(([text, at, tone]) => [text, S[i] - 3 + at, tone] as const));
          return (
            <div key={i}>
              <Plane3D x={p.x + n.x} y={p.y + n.y} z={p.z + n.z} w={NODE} h={NODE} crisp={2} scale={mix(1, pick(L, 2.3, 1.7) * (1 + pick(L, 0.2, 0.14) * i), afar) * (0.4 + 0.6 * pop(t, COUNT[i], 16)) * (1 + 0.22 * decay(t, S[i] + ends[i], 9))} opacity={o} over={30}>
                <Node i={i} on={Math.max(u > -2 ? 1 : 0, afar * decay(t, COUNT[i], 30))} work={clamp01(u / ends[i])} done={done} colour={tint.b} />
              </Plane3D>
              {u > -9 ? (
                <Plane3D x={p.x + pick(L, -435, 46)} y={p.y + pick(L, -66, -622)} z={p.z} w={pick(L, 760, 740)} h={pick(L, 270, 130)} opacity={o} crisp={1.1}>
                  <KineticText lines={L.tall ? [words.flat()] : words} size={pick(L, 128, 100)} leading={L.tall ? 1.25 : 1.02} out={L.tall ? (i < 3 ? S[i + 1] - 12 : END - 7) : undefined} tint={tint} />
                </Plane3D>
              ) : null}
            </div>
          );
        })}

        {show(0) > 0 ? <Create pose={(h) => near(panel(0, h))} tilt={tilt(0)} opacity={show(0)} u={t - S[0]} moving={stay(0)} /> : null}
        {show(1) > 0 ? <Theme P={P[1]} s={s} tilt={tilt(1)} opacity={show(1)} u={t - S[1]} moving={stay(1)} /> : null}
        {show(2) > 0 ? <Product pose={(h) => panel(2, h)} tilt={tilt(2)} opacity={show(2)} u={t - S[2]} moving={stay(2)} /> : null}
        {show(3) > 0 ? <Live pose={(h) => panel(3, h)} tilt={tilt(3)} opacity={show(3)} u={t - S[3]} moving={stay(3)} colour={tint.b} /> : null}

        <Headline lines={[[["Four", -3], ["steps.", -1]], [["Live", hit(1)], ["tonight.", hit(1) + 3, "accent"]]]} out={S[0] - 10} tint={tint} />
      </Stage>
    </Camera>
  );
};

type Pose = { x: number; y: number; z: number; scale: number };
type StationProps = { tilt: number; opacity: number; u: number; moving: boolean };

const Create: React.FC<StationProps & { pose: (h: number) => Pose }> = ({ pose, tilt, opacity, u, moving }) => {
  const c = CREATE;
  const made = u >= c.done;
  const L = useLayout();
  const turn = decay(u, c.next + 1, 9) + decay(u, c.done, 9);
  const name = u < c.type ? "" : chars(STORE, u, c.type, c.every);
  const t = useCurrentFrame();
  const h = made ? 258 : u < c.next + 1 ? 236 : 373;
  const hang = pose(h);
  const at = (x: number, y: number, tall: number) => ({ x: hang.x + (x - SCREEN_W / 2) * hang.scale, y: pose(tall).y + (y - tall / 2) * hang.scale, z: hang.z + 40 });
  return (
    <>
      <Plane3D x={hang.x + pick(L, -668, 0)} y={pose(0).y + pick(L, 262, 868) + 420 * go(u, c.next, 12, RELEASE)} z={hang.z + pick(L, 60, -120)} ry={tilt * 0.6 - 0.1 * u} rx={3} scale={pick(L, 1.45, 2.3)} w={SCREEN_W} h={190} crisp={3} radius={18} opacity={opacity * come(u, -4, 12) * (1 - go(u, c.next, 5))} over={-60} track="preview" card fast={moving}>
        <CreatePreview name={name} currency="USD" page={u < c.next + 1 ? "name" : "currency"} />
      </Plane3D>
      <Plane3D {...hang} z={hang.z - 70 * turn} ry={tilt + 0.12 * u + 10 * turn} rx={4} w={SCREEN_W} h={h} crisp={3} radius={20} opacity={opacity} track="create" card fast={moving} sweep={go(u, c.done, 24, SETTLE)}>
        <Card h={h}>
          <CreateScreen name={name || ""} page={u < c.next + 1 ? "name" : "currency"} currency={u < c.usd ? "EUR" : "USD"} creating={u >= c.make && !made} created={made ? go(u, c.done + 2, 10) : undefined} press={Math.max(pressed(u, c.next), pressed(u, c.make))} />
        </Card>
      </Plane3D>
      <Cursor3D from={t - u + 8} to={t - u + c.done + 1} travel={6} clicks={[c.next, c.usd, c.make].map((f) => t - u + f)} stops={[{ at: 0, ...at(330, 420, 236) }, { at: t - u + c.next - 2, ...at(214, 216, 236) }, { at: t - u + c.usd - 1, ...at(228, 212, 373) }, { at: t - u + c.make - 1, ...at(214, 350, 373) }]} />
    </>
  );
};

const Theme: React.FC<StationProps & { P: P3; s: number }> = ({ P, s, tilt, opacity, u, moving }) => {
  const L = useLayout();
  const n = THEME.filter((f, k) => k && u >= f).length;
  const punch = THEME.reduce((v, f, k) => v + (k ? decay(u, f + 2, 8) : 0), 0);
  const store = pick(L, { x: 400, y: -70, w: 900, h: 560, kind: "wide" }, { x: -35, y: -100, w: 870, h: 840, kind: "phone" });
  const control = pick(L, { x: 470, y: 296, s: 1.85 }, { x: -35, y: 392, s: (s * 298) / 324 });
  return (
    <>
      <Plane3D x={P.x + store.x} y={P.y + store.y} z={P.z - 90 + 60 * punch} ry={tilt - 0.12 * u} rx={3} w={store.w} h={store.h} radius={30} shadow opacity={opacity} track="store" card fast={moving}>
        <div style={{ position: "absolute", inset: 0, borderRadius: 30, overflow: "hidden" }}>
          {LOOKS.map((id, k) => {
            return <Img key={id} src={staticFile(`plates/${id}-${store.kind}.jpg`)} style={{ position: "absolute", left: 0, top: 0, width: "100%", visibility: k === n ? "visible" : "hidden" }} />;
          })}
        </div>
      </Plane3D>
      <Plane3D x={P.x + control.x} y={P.y + control.y} z={P.z + 110} ry={tilt * 0.5 - 0.06 * u} scale={control.s * (1 + 0.02 * punch)} w={324} h={147} crisp={3} radius={20} shadow opacity={opacity} track="control" card fast={moving}>
        <ThemeControl theme={LOOKS[n]} lit={0.35 + 0.65 * Math.min(1, punch)} />
      </Plane3D>
      {(() => {
        const at0 = beat(AT[1]);
        const f0 = Math.round(at0) - 2;
        const at = { x: P.x + control.x + 96 * control.s, y: P.y + control.y + 8 * control.s, z: P.z + 130 };
        return <Cursor3D from={f0 + 3} to={f0 + THEME[3] + 9} travel={8} clicks={THEME.slice(1).map((f) => f0 + f - 1)} stops={[{ at: 0, x: at.x + 240, y: at.y + 380, z: at.z }, { at: f0 + THEME[1] - 2, ...at }]} />;
      })()}
    </>
  );
};

const Product: React.FC<StationProps & { pose: (h: number) => Pose }> = ({ pose, tilt, opacity, u, moving }) => {
  const c = PRODUCT;
  const L = useLayout();
  const name = u < c.name ? "" : chars(MVP.name, u, c.name, 1.1);
  const price = u < c.price ? "" : chars("9.99", u, c.price, 1.3);
  const command = u < c.type ? "" : chars(COMMAND, u, c.type, 0.42);
  const swap = go(u, c.turn - 5, 13, SWING);
  const [a, b] = [pose(236), pose(262)];
  const t0 = useCurrentFrame() - u;
  return (
    <>
      <Plane3D x={a.x + pick(L, -628, 110)} y={pose(0).y + pick(L, 290, mix(852, 906, swap))} z={a.z + pick(L, 90, mix(100, -70, swap))} ry={-tilt * 0.7 - 0.1 * u} rx={3} scale={pick(L, 1.08, 1.62) * (1 + 0.05 * decay(u, c.art, 9))} w={SCREEN_W} h={296} crisp={3} radius={16} opacity={opacity} over={pick(L, 0, -80 * swap)} track="card" card fast={moving}>
        <ProductCard name={name} price={price} art={u < c.art ? "" : "/demo/items/mvp-rank.png"} flat />
      </Plane3D>
      <Plane3D {...a} z={a.z - 420 * swap} x={a.x - 60 * swap} ry={tilt + 0.12 * u + 22 * swap} rx={4} w={SCREEN_W} h={236} crisp={3} radius={20} opacity={opacity * (1 - clamp01(swap * 4 - 3))} track="product" card fast={moving || swap > 0}>
        <Card h={236}>
          <ProductScreen part="fields" name={name} price={price} art={u < c.art ? "" : "/demo/items/mvp-rank.png"} lit={u < c.art ? "name" : "price"} image={false} />
        </Card>
      </Plane3D>
      {swap > 0 ? (
        <Plane3D {...b} z={b.z + 60 - 260 * (1 - swap)} x={b.x + 1080 * (1 - swap)} ry={tilt - 34 * (1 - swap) + 0.12 * u} rx={3} w={SCREEN_W} h={262} crisp={3} radius={20} opacity={opacity} track="command" card fast={moving || swap < 0.99} sweep={go(u, c.add, 20, SETTLE)}>
          <Card h={262}>
            <ProductScreen part="command" name={MVP.name} price="9.99" command={command} saving={u >= c.add + 1} press={pressed(u, c.add)} />
          </Card>
        </Plane3D>
      ) : null}
      <Cursor3D from={t0 + c.add - 14} to={t0 + c.add + 8} travel={10} clicks={[t0 + c.add]} stops={[{ at: 0, x: b.x + 420, y: b.y + 560, z: b.z + 40 }, { at: t0 + c.add - 2, x: b.x + 60 * b.scale, y: b.y + 102 * b.scale, z: b.z + 40 }]} />
    </>
  );
};

const Live: React.FC<StationProps & { pose: (h: number) => Pose; colour: string }> = ({ pose, tilt, opacity, u, moving, colour }) => {
  const c = LIVE;
  const L = useLayout();
  const f = flip(u, c.turn + 1, 13);
  const [a, b] = [pose(310), pose(300)];
  const on = u >= c.on;
  const burst = decay(u, c.on, 20);
  return (
    <>
      {burst > 0.02 ? (
        <Plane3D x={b.x} y={b.y - 60} z={b.z - 30} w={1500} h={1300} opacity={0.6 * burst}>
          <div style={{ width: "100%", height: "100%", background: `radial-gradient(closest-side, #d8ffe9, color-mix(in srgb, #34d399 60%, ${colour}) 34%, transparent)` }} />
        </Plane3D>
      ) : null}
      <Plane3D x={b.x + pick(L, -590, 0)} y={b.y + pick(L, 300, 640)} z={b.z + pick(L, 60, -110)} ry={tilt * 0.6 + 0.1 * u} rx={3} scale={pick(L, 1.5, 2.36)} w={SCREEN_W} h={122} crisp={3} radius={14} opacity={opacity * clamp01(come(u, c.turn - 3, 10) * 1.6)} track="console" card fast={moving}>
        <ConnectScreen part="console" connected={on} from={3} lines={on ? 4 : 3} />
      </Plane3D>
      {f.first ? (
        <Plane3D {...a} z={a.z - 330 * Math.sin(Math.PI * f.p)} ry={tilt - 0.12 * u + f.out} rx={4} w={SCREEN_W} h={310} crisp={3} radius={20} opacity={opacity} track="wallet" card fast={moving || f.p > 0}>
          <Card h={310}>
            <WalletScreen ready rows={c.rows.map((at) => come(u, at, 9))} />
          </Card>
        </Plane3D>
      ) : (
        <Plane3D {...b} z={b.z - 330 * Math.sin(Math.PI * f.p)} ry={tilt - 0.12 * u + f.back} rx={3} scale={b.scale * (1 + 0.05 * decay(u, c.on, 10))} w={SCREEN_W} h={300} crisp={3} radius={20} opacity={opacity} track="status" card fast={moving || f.p < 1} sweep={go(u, c.on + 2, 26, SETTLE)}>
          <Card h={300}>
            <ConnectScreen part="status" connected={on} />
          </Card>
        </Plane3D>
      )}
    </>
  );
};

const cues: Cue[] = [
  { at: hit(0), to: hit(0) + 30, sound: "sweep", event: "path lights up", gain: 3 },
  ...[0, 1, 2, 3].map((i): Cue => ({ at: Math.max(0, COUNT[i]) + 1, sound: "pop", event: `number ${i + 1} appears`, gain: -5 - i, pan: -0.1 + i * 0.12 })),
  ...S.map((at, i): Cue => ({ at: at - 9, to: at + 8, sound: "whoosh", event: `camera rides to step ${i + 1}`, pan: "camera", gain: i ? 0 : 2 })),
  ...S.map((at, i): Cue => ({ at: Math.round(beat(AT[i])), sound: "thud", event: `step ${i + 1} in place`, gain: -5 })),
  ...[CREATE.done, THEME[3] + 3, PRODUCT.add + 1, LIVE.on].map((at, i): Cue => ({ at: S[i] + at, sound: i === 3 ? "chime" : "tick", event: `step ${i + 1} is ticked off`, gain: i === 3 ? 0 : 6, duck: i === 3 ? 2.5 : undefined, pan: -0.3 })),
  // Create.
  ...[0, 3, 6].map((k): Cue => ({ at: Math.round(S[0] + CREATE.type + k * CREATE.every), sound: "key", event: "types the name", gain: -5, pan: 0.1 * (k - 3) })),
  { at: S[0] + CREATE.next, sound: "click", event: "Continue", gain: -2, pan: 0.15 },
  { at: S[0] + CREATE.usd, sound: "click", event: "picks USD", gain: -4, pan: 0.2 },
  { at: S[0] + CREATE.make, sound: "click", event: "opens the store", gain: -2, pan: 0.15 },
  { at: S[0] + CREATE.done, sound: "pop", event: "\"Blockhaven is ready\"", gain: 0 },
  // Theme.
  ...THEME.slice(1).flatMap((at, k): Cue[] => [
    { at: S[1] + at - 1, sound: "click", event: `picks ${LOOKS[k + 1]}`, gain: -4, pan: 0.2 },
    { at: S[1] + at + 1, sound: "pop", event: `store turns into ${LOOKS[k + 1]}`, gain: -3, pan: k % 2 ? -0.2 : 0.2 },
  ]),
  // Product.
  ...[0, 4].map((k): Cue => ({ at: Math.round(S[2] + PRODUCT.name + k * 1.1), sound: "key", event: "types the product name", gain: -5, pan: -0.1 })),
  { at: S[2] + PRODUCT.price, sound: "key", event: "types the price", gain: -5, pan: 0.1 },
  { at: S[2] + PRODUCT.turn - 5, to: S[2] + PRODUCT.turn + 8, sound: "whoosh", event: "command field swings in", pan: "command", gain: -5 },
  ...[0, 3, 12, 19, 23].map((k): Cue => ({ at: Math.round(S[2] + PRODUCT.type + k * 0.42), sound: "key", event: "types the command", gain: -5, pan: 0.02 * (k - 12) })),
  { at: S[2] + PRODUCT.add, sound: "click", event: "Add product", gain: -1, pan: 0.15 },
  // Live.
  ...LIVE.rows.map((at, k): Cue => ({ at: S[3] + at + 2, sound: "tick", event: `Stripe check ${k + 1}`, gain: 5, pan: 0.15 })),
  { at: S[3] + LIVE.turn - 6, to: S[3] + LIVE.turn + 8, sound: "whoosh", event: "panel turns over", gain: -4, pan: 0.1 },
  { at: S[3] + LIVE.on, sound: "sub", event: "\"Your server is connected\"", gain: -5 },
];

export const STEPS: Shot[] = [{ id: "steps", at: 0, join: "up", View, cues }];
