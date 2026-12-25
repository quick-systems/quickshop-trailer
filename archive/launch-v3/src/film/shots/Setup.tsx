import { Img, staticFile, useCurrentFrame } from "remotion";
import { sans } from "../core/fonts";
import type { Tint } from "../core/ui";
import { anchorsOf } from "../island/view";
import { HOME } from "../island/voxel";
import { Camera } from "../kit/camera";
import { clamp01, come, decay, go, mix, pop, RELEASE, SETTLE, SWING, track } from "../kit/ease";
import { Plane3D } from "../kit/plane";
import { Headline, type Shot, type ShotProps } from "../kit/reel";
import { Cursor3D, Flyer, flip, Impact, Island3D, pressed, shake, Stage, useIslandPose, type IslandPose } from "../kit/stage";
import { NumberRoll, type Word } from "../kit/text";
import { beat, hit } from "../kit/time";
import { product, SALE, STORE } from "../parts/demo";
import { Giant } from "../parts/Giant";
import { ConnectScreen, CreatePreview, CreateScreen, FirstOrder, ORDER_W, ProductCard, ProductScreen, SCREEN_W, ThemeControl, WalletScreen } from "../parts/Screens";
import type { Cue } from "../Sound";

// The setup short, 9:16. Four solid numbers stand in a row; the camera flies through each of them into the screens of that step.
export const BLUE: Tint = { a: "#143a8a", b: "#60a5fa" };
type Part = Pick<Shot, "View" | "cues">;
type Lines = readonly (readonly Word[])[];
const X = -35;
const S = 870 / SCREEN_W;
const MVP = product(SALE.product);
const PRICE = SALE.price.toFixed(2);
const ART = "/demo/items/mvp-rank.png";
const COMMAND = SALE.command.replace(SALE.player, "{player}");
// World height of a panel whose upper edge stands at `top` on the frame.
const under = (top: number, h: number, s = S) => top - 960 + (h * s) / 2;
// A point of a panel that hangs under `top`.
const spot = (top: number, x: number, y: number, s = S, z = 50) => ({ x: X + (x - SCREEN_W / 2) * s, y: top - 960 + y * s, z });
const typed = (text: string, t: number, at: number, every: number) => text.slice(0, Math.max(0, Math.floor((t - at) / every) + 1));
const keys = (at: number, every: number, picks: number[], what: string, pan = 0): Cue[] => picks.map((k) => ({ at: Math.round(at + k * every), sound: "key", event: what, gain: -5, pan: pan + 0.03 * (k - 4) }));

const Panel: React.FC<{ h: number; top: number; track: string; scale?: number; x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number; opacity?: number; sweep?: number; fast?: boolean; over?: number; w?: number; children: React.ReactNode }> = ({ h, top, x = 0, y = 0, scale = S, children, ...rest }) => (
  <Plane3D w={SCREEN_W} h={h} crisp={3} radius={20} card {...rest} x={X + x} y={under(top, h, scale) + y} scale={scale}>
    {children}
  </Plane3D>
);
const Burst: React.FC<{ at: number; x?: number; y: number; z?: number; tint: Tint; size?: number; strength?: number }> = ({ at, x = X, y, z = -60, tint, size = 1500, strength = 0.7 }) => {
  const t = useCurrentFrame();
  const b = decay(t, at, 22);
  return b > 0.02 ? (
    <Plane3D x={x} y={y} z={z} w={size} h={size} opacity={strength * b}>
      <div style={{ width: "100%", height: "100%", background: `radial-gradient(closest-side, #ffffff, ${tint.b} 20%, color-mix(in srgb, ${tint.b} 34%, transparent) 48%, color-mix(in srgb, ${tint.b} 9%, transparent) 74%, transparent)` }} />
    </Plane3D>
  ) : null;
};

// ---------- "First sale. Four steps." ----------

const FLOOR = 290;
const ROW = [{ x: -345, z: 0 }, { x: -85, z: -1050 }, { x: 375, z: -2200 }, { x: 955, z: -3500 }];
const Hook: React.FC<ShotProps> = ({ len, tint = BLUE }) => {
  const t = useCurrentFrame();
  const dive = go(t, len - 14, 20, SWING);
  const lens = {
    x: mix(track(t, 60, [[-10, -6, 66, SETTLE]]), ROW[0].x, dive),
    y: mix(0, FLOOR, dive),
    zoom: track(t, 0.9, [[-10, 1, 60, SETTLE]]) * (1 + 0.45 * dive),
    yaw: track(t, 9, [[-14, 0, 52, SETTLE]]) * (1 - dive),
    pitch: track(t, 7, [[-12, 2, 50, SETTLE]]) * (1 - dive),
  };
  return (
    <Camera lens={lens}>
      <Stage tint={tint} glow={1.1 + 0.4 * decay(t, hit(3), 24)}>
        {ROW.map((p, i) => {
          const at = hit(i);
          const on = i ? go(t, at - 1, 5) : 1;
          return <Giant key={i} text={String(i + 1)} x={p.x} y={FLOOR - 90 * decay(t, at, 10) * (i ? 1 : 0.4)} z={p.z + 120 * decay(t, at, 12)} ry={mix(-24, 5, go(t, at - 6, 34, SETTLE))} size={i ? 650 : 780} depth={170} lit={on} tint={tint} track={`n${i + 1}`} />;
        })}
        <Headline lines={[[["First", -1], ["sale.", -1]], [["Four", -1], ["steps.", -1, "accent"]]]} size={156} out={len - 13} tint={tint} />
      </Stage>
    </Camera>
  );
};
const hookCues = (len: number): Cue[] => [
  { at: 0, sound: "impact", event: "number 1 stands", gain: -5, duck: 1.5, pan: -0.25 },
  ...[1, 2, 3].map((n): Cue => ({ at: Math.round(beat(n)), sound: "thud", event: `number ${n + 1} lights up`, gain: -1 - n, pan: -0.15 + n * 0.12 })),
  { at: len - 14, to: len + 3, sound: "whoosh", event: "camera flies at number 1", pan: "camera" },
];

// ---------- A step's number: it arrives its own way, then the lens goes through it ----------

type Entry = "stand" | "fall" | "door" | "stack";
const STAND = 6;
const numberShot = (n: number, entry: Entry, lines: Lines, size?: number): Part => ({
  View: ({ len, tint = BLUE }) => {
    const t = useCurrentFrame();
    const p = entry === "fall" ? go(t, STAND - 14, 14, RELEASE) : go(t, STAND - 14, 16, entry === "door" ? SWING : undefined);
    const thru = go(t, len - 11, 19, SWING);
    const hop = decay(t, STAND, 11);
    const y = 215;
    const q = 1 - p;
    const from = {
      stand: { z: -2600 * q, ry: -40 * q },
      fall: { y: -1500 * q, rx: -50 * q, rz: 9 * q },
      door: { ry: 88 * q, x: 240 * q },
      stack: { z: -300 * q, ry: 34 * q, rx: 10 * q },
    }[entry] as { x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number };
    const s = shake(t, STAND, entry === "fall" ? 26 : 10);
    const side = n % 2 ? 1 : -1;
    const lens = {
      x: s.x,
      y: s.y + mix(0, y - 40, thru),
      z: -1250 * thru,
      zoom: 1 + 0.05 * go(t, STAND, 26, SETTLE),
      yaw: track(t, 14 * side, [[-6, 9 * side, 14], [STAND, -9 * side, 26, SETTLE]]) * (1 - thru),
      pitch: mix(5, 0, thru),
      roll: 7 * side * thru,
    };
    return (
      <Camera lens={lens}>
        <Stage tint={tint} glow={1.1 + 0.8 * decay(t, STAND, 20)}>
          <Giant text={String(n)} size={1040} depth={210} layers={12} spread={entry === "stack" ? q : 0} x={X + (from.x ?? 0)} y={y + (from.y ?? 0) - 26 * hop} z={(from.z ?? 0) + 80 * hop} rx={from.rx} ry={from.ry} rz={from.rz} tint={tint} track="number" sweep={go(t, STAND, 18, SETTLE)} />
          <Impact at={STAND} x={X} y={y + 400} z={0} size={430} tint={tint} over={-1} />
          <Headline lines={lines} size={size ?? 150} out={len - 7} tint={tint} />
        </Stage>
      </Camera>
    );
  },
  cues: (len): Cue[] => [
    { at: STAND, sound: "impact", event: `number ${n} stands`, gain: -4, duck: 1.5 },
    { at: len - 9, to: len + 6, sound: "whoosh", event: `camera flies through number ${n}`, pan: 0, gain: 1 },
  ],
});

// ---------- 1. The shop ----------

const TOP = 474;
const NAME = { type: 3, every: 1.5, go: hit(2.4) };
const Name: React.FC<ShotProps> = ({ tint = BLUE }) => {
  const t = useCurrentFrame();
  const name = t < NAME.type ? "" : typed(STORE, t, NAME.type, NAME.every);
  const lens = {
    zoom: track(t, 1.12, [[-6, 1, 24], [NAME.go - 6, 1.05, 24, SETTLE]]),
    yaw: track(t, -15, [[-6, 6, 44, SETTLE]]) - 0.05 * t,
    pitch: track(t, 8, [[-6, 2, 40, SETTLE]]),
  };
  return (
    <Camera lens={lens}>
      <Stage tint={tint}>
        <Panel h={236} top={TOP} track="form" ry={5} rx={3} fast={t < 8}>
          <CreateScreen name={name} page="name" press={pressed(t, NAME.go)} />
        </Panel>
        <Panel h={190} top={1158} scale={2.3} z={-40 + 30 * decay(t, NAME.type + 15, 10)} ry={-7} rx={3} track="preview" opacity={go(t, -2, 8)} y={260 * (1 - come(t, -2, 16))} fast={t < 14}>
          <CreatePreview name={name} currency="USD" page="name" />
        </Panel>
        <Cursor3D from={10} to={50} travel={13} clicks={[NAME.go]} stops={[{ at: 0, ...spot(TOP, 330, 420) }, { at: NAME.go - 2, ...spot(TOP, 214, 214) }]} />
        <Headline lines={[[["Name", 0], ["it.", 3, "accent"]]]} size={168} tint={tint} y={236} />
      </Stage>
    </Camera>
  );
};
const nameCues: Cue[] = [
  ...keys(NAME.type, NAME.every, [0, 2, 4, 6, 8], "types the shop's name"),
  { at: NAME.type + 15, sound: "tick", event: "the preview carries the name", gain: 5 },
  { at: NAME.go, sound: "click", event: "Continue", gain: -1, pan: 0.15 },
];

const MONEY_AT = [hit(1), hit(1.75)];
const MAKE = hit(2.6);
const Currency: React.FC<ShotProps> = ({ tint = BLUE }) => {
  const t = useCurrentFrame();
  const k = MONEY_AT.filter((at) => t >= at).length;
  const bump = MONEY_AT.reduce((v, at) => v + decay(t, at, 8), 0);
  const lens = {
    zoom: track(t, 0.95, [[-6, 1, 24], [MONEY_AT[0] - 4, 1.05, 34, SETTLE]]) + 0.012 * bump,
    yaw: track(t, 12, [[-6, -5, 40, SETTLE]]) + 0.06 * t,
    pitch: track(t, -5, [[-6, 3, 40, SETTLE]]),
  };
  const at = (y: number, x = 226) => spot(540, x, y);
  return (
    <Camera lens={lens}>
      <Stage tint={tint}>
        <Panel h={373} top={540} track="form" ry={-5} rx={2} z={24 * bump} fast={t < 8}>
          <CreateScreen name={STORE} page="currency" currency={["EUR", "GBP", "USD"][k]} press={pressed(t, MAKE)} />
        </Panel>
        <Cursor3D from={0} to={MAKE + 14} travel={8} clicks={[...MONEY_AT, MAKE]} stops={[{ at: 0, ...at(420, 300) }, { at: MONEY_AT[0] - 1, ...at(264) }, { at: MONEY_AT[1] - 1, ...at(212) }, { at: MAKE - 1, ...at(350) }]} />
        <Headline lines={[[["13", 0], ["currencies.", 2, "accent"]]]} size={128} sub={[["And", -4], ["19", -3], ["store", -2], ["languages.", -1]]} tint={tint} />
      </Stage>
    </Camera>
  );
};
const currencyCues: Cue[] = [
  ...MONEY_AT.map((at, i): Cue => ({ at, sound: "click", event: `picks ${["GBP", "USD"][i]}`, gain: -3, pan: 0.2 })),
  { at: MAKE, sound: "click", event: "Continue", gain: -1, pan: 0.15 },
];

const Ready: React.FC<ShotProps> = ({ tint = BLUE }) => {
  const t = useCurrentFrame();
  const at = 3;
  const p = come(t, -5, 16);
  const lens = { zoom: track(t, 1.1, [[-6, 1, 14], [at, 1.09, 36, SETTLE]]), yaw: track(t, -14, [[-6, 6, 40, SETTLE]]), pitch: track(t, 8, [[-6, -2, 40, SETTLE]]) };
  return (
    <Camera lens={lens}>
      <Stage tint={tint} glow={1.1 + 1.1 * decay(t, at, 22)}>
        <Burst at={at} y={under(560, 200)} tint={tint} />
        <Panel h={258} top={560} track="ready" ry={-6 + 30 * (1 - p)} rx={4} z={-500 * (1 - p) + 70 * decay(t, at, 12)} sweep={go(t, at + 2, 22, SETTLE)} fast={p < 0.98}>
          <CreateScreen name={STORE} page="review" created={go(t, at, 9)} />
        </Panel>
        <Headline lines={[[["One", 1], ["down.", 4, "accent"]]]} size={156} tint={tint} />
      </Stage>
    </Camera>
  );
};
const readyCues: Cue[] = [
  { at: 3, sound: "chime", event: "\"Blockhaven is ready\"", gain: -1, duck: 2 },
  { at: 3, sound: "sub", event: "the shop opens", gain: -6 },
];

// ---------- 2. The look ----------

const LOOKS = ["kingdom", "neon", "deco", "holo"];
const LOOK_AT = [0, 1, 2, 3].map(hit);
const DECK = { w: 780, h: 670, y: 272 };
const Looks: React.FC<ShotProps> = ({ tint = BLUE }) => {
  const t = useCurrentFrame();
  const n = LOOK_AT.filter((at, k) => k && t >= at).length;
  const punch = LOOK_AT.reduce((v, at, k) => v + (k ? decay(t, at, 9) : 0), 0);
  const c = { s: S * 0.985, y: under(478, 147) };
  const lens = {
    zoom: track(t, 1.1, [[-6, 1, 24], [hit(3), 1.05, 34, SETTLE]]) + 0.014 * punch,
    yaw: track(t, -14, [[-6, 6, 30, SETTLE], [hit(2) - 4, -6, 40, SETTLE]]),
    pitch: track(t, 7, [[-6, 3, 40, SETTLE]]),
  };
  const at = { x: X + 96 * c.s, y: c.y + 8 * c.s, z: 150 };
  return (
    <Camera lens={lens}>
      <Stage tint={tint}>
        {LOOKS.map((id, k) => {
          // The deck: every pick throws the front store aside and the next one comes forward.
          const off = k < 3 ? go(t, LOOK_AT[k + 1] - 3, 15, SWING) : 0;
          const depth = Math.max(0, LOOK_AT.slice(1, k + 1).reduce((v, f) => v - come(t, f - 2, 12), k));
          if (off >= 1 || depth > 2.4) return null;
          const dir = k % 2 ? 1 : -1;
          return (
            <Plane3D key={id} x={X + dir * 1250 * off} y={DECK.y + 26 * depth + 120 * off} z={-210 * depth + 160 * off} ry={(k % 2 ? 5 : -5) + dir * 46 * off} rz={dir * 12 * off} rx={4} w={DECK.w} h={DECK.h} radius={30} shadow opacity={clamp01(2.4 - depth)} track={depth < 0.5 ? "store" : undefined} card={depth < 0.5 && off < 0.02} fast={off > 0 || depth > 0.02 || t < 8} over={off > 0 ? 40 : 0}>
              <div style={{ position: "absolute", inset: 0, borderRadius: 30, overflow: "hidden" }}>
                <Img src={staticFile(`plates/${id}-phone.jpg`)} style={{ position: "absolute", left: 0, top: 0, width: "100%", filter: depth > 0.02 ? `brightness(${1 - 0.3 * Math.min(1.5, depth)})` : undefined }} />
              </div>
            </Plane3D>
          );
        })}
        <Plane3D x={X} y={c.y} z={120} ry={3} rx={2} scale={c.s * (1 + 0.02 * punch)} w={324} h={147} crisp={3} radius={20} shadow track="control" card fast={t < 8}>
          <ThemeControl theme={LOOKS[n]} lit={0.35 + 0.65 * Math.min(1, punch)} />
        </Plane3D>
        <Cursor3D from={2} to={60} travel={9} clicks={LOOK_AT.slice(1).map((f) => f - 1)} stops={[{ at: 0, x: at.x + 240, y: at.y + 420, z: at.z }, { at: hit(1) - 2, ...at }]} />
        <Headline lines={[[["Try", 0], ["a", 1], ["few", 2], ["on.", 4, "accent"]]]} size={136} tint={tint} />
      </Stage>
    </Camera>
  );
};
const looksCues: Cue[] = LOOK_AT.slice(1).flatMap((at, k): Cue[] => [
  { at: at - 1, sound: "click", event: `picks ${LOOKS[k + 1]}`, gain: -3, pan: 0.2 },
  { at: at - 2, to: at + 11, sound: "whoosh", event: `${LOOKS[k]} is thrown aside`, gain: -3, pan: k % 2 ? 0.4 : -0.4 },
  { at: at + 2, sound: "thud", event: `${LOOKS[k + 1]} in front`, gain: -7 },
]);

const PALETTES = [
  { id: "confetti@pastel", name: "pastel", c: ["#f9b4d8", "#a5d8ff"], page: "#f2f0ff" },
  { id: "confetti@primary", name: "primary", c: ["#ef4444", "#2563eb"], page: "#fbfaf5" },
  { id: "confetti@night-club", name: "night-club", c: ["#7c3aed", "#22d3ee"], page: "#151028" },
];
// Shapes the theme cuts at the edge of its header, as left, top, width and height on the picture: painted over with the page's own colour.
const LOOSE = [[48, 8, 122, 146], [696, 0, 126, 128], [846, 868, 24, 40]];
const DIP = [0, 1, 2].map(hit);
const Palettes: React.FC<ShotProps> = ({ tint = BLUE }) => {
  const t = useCurrentFrame();
  const n = DIP.filter((at, k) => k && t >= at).length;
  // The store ends above its first product group, and the palettes stand below it.
  const s = { w: 870, h: 600, y: -90 };
  const lens = {
    y: track(t, -40, [[-6, 0, 30]]),
    zoom: track(t, 0.92, [[-6, 1, 24], [hit(2), 1.05, 30, SETTLE]]) + 0.0008 * t,
    yaw: track(t, 15, [[-6, -6, 50, SETTLE]]),
    pitch: track(t, 10, [[-6, 2, 50, SETTLE]]),
  };
  return (
    <Camera lens={lens}>
      <Stage tint={tint}>
        <Plane3D x={X} y={s.y} z={-30 * DIP.reduce((v, f, k) => v + (k ? decay(t, f, 9) : 0), 0)} ry={5} rx={4} w={s.w} h={s.h} radius={34} shadow track="store" card fast={t < 8}>
          <div style={{ position: "absolute", inset: 0, borderRadius: 34, overflow: "hidden" }}>
            {PALETTES.map((p, k) => (
                <div key={p.id} style={{ position: "absolute", inset: 0, visibility: k === n ? "visible" : "hidden" }}>
                  <Img src={staticFile(`plates/${p.id}-phone.jpg`)} style={{ position: "absolute", left: 0, top: 0, width: "100%" }} />
                  {LOOSE.map(([left, top, width, height]) => (
                    <div key={left} style={{ position: "absolute", left, top, width, height, background: p.page }} />
                  ))}
                </div>
            ))}
          </div>
        </Plane3D>
        {PALETTES.map((p, k) => {
          const up = pop(t, 1 + k * 2, 18);
          const on = k === n ? 1 : 0;
          const hop = k ? decay(t, DIP[k], 9) : 0;
          return (
            <Plane3D key={p.id} x={X + (k - 1) * 270} y={s.y + 450} z={120 + 60 * hop} scale={up * (1 + 0.12 * on + 0.1 * hop)} w={204} h={204} crisp={2} shadow radius={102} opacity={clamp01(up * 2)}>
              <div style={{ width: 204, height: 204, borderRadius: 102, background: `linear-gradient(135deg, ${p.c[0]} 50%, ${p.c[1]} 50%)`, border: `7px solid ${on ? "#ffffff" : "rgba(255,255,255,0.35)"}`, boxShadow: on ? `0 0 60px ${p.c[1]}` : undefined }} />
            </Plane3D>
          );
        })}
        <Cursor3D from={3} to={50} travel={9} clicks={DIP.slice(1)} stops={[{ at: 0, x: X - 60, y: s.y + 740, z: 140 }, { at: DIP[1] - 1, x: X + 24, y: s.y + 470, z: 180 }, { at: DIP[2] - 1, x: X + 294, y: s.y + 470, z: 180 }]} />
        <Headline lines={[[["Make", 0], ["it", 2], ["yours.", 4, "accent"]]]} size={136} tint={tint} />
      </Stage>
    </Camera>
  );
};
const paletteCues: Cue[] = [
  ...[0, 1, 2].map((k): Cue => ({ at: 3 + k * 2, sound: "pop", event: `palette ${k + 1} drops in`, gain: -5 - k, pan: -0.3 + 0.3 * k })),
  ...DIP.slice(1).flatMap((at, k): Cue[] => [
    { at, sound: "click", event: `picks ${PALETTES[k + 1].name}`, gain: -3, pan: 0.3 * k },
    { at: at + 1, sound: "pop", event: "the store changes its colours", gain: -3, pan: 0.3 * k },
  ]),
];

// ---------- 3. The product ----------

const FORM = { name: 2, price: hit(1), art: hit(2), turn: hit(3) - 5 };
const Form: React.FC<ShotProps> = ({ tint = BLUE }) => {
  const t = useCurrentFrame();
  const name = t < FORM.name ? "" : typed(MVP.name, t, FORM.name, 1.2);
  const price = t < FORM.price ? "" : typed(PRICE, t, FORM.price, 1.6);
  const art = t >= FORM.art ? ART : "";
  const f = flip(t, FORM.turn, 13);
  const lens = {
    y: track(t, -120, [[-6, -60, 20], [FORM.price - 4, -20, 16, SETTLE], [FORM.turn - 2, 0, 18, SETTLE]]),
    zoom: track(t, 1.2, [[-6, 1.07, 20], [FORM.price, 1, 30, SETTLE], [FORM.turn + 8, 1.04, 30, SETTLE]]),
    yaw: track(t, -13, [[-6, 5, 40, SETTLE], [FORM.turn, -5, 34, SETTLE]]),
    pitch: track(t, 7, [[-6, 1, 40, SETTLE]]),
  };
  return (
    <Camera lens={lens}>
      <Stage tint={tint} glow={1 + 0.7 * decay(t, FORM.turn + 7, 22)}>
        {f.first ? (
          <Panel h={344} top={540} track="form" ry={-4 + f.out} rx={3} fast={t < 8 || f.p > 0}>
            <ProductScreen part="fields" name={name} price={price} art={art} lit={t < FORM.price ? "name" : t < FORM.art ? "price" : "none"} />
          </Panel>
        ) : (
          <Panel h={385} top={536} scale={2.36} track="card" ry={5 + f.back} rx={3} z={60 * decay(t, FORM.turn + 7, 12)} fast={f.p < 1} sweep={go(t, FORM.turn + 9, 22, SETTLE)}>
            <ProductCard name={MVP.name} price={PRICE} art={ART} />
          </Panel>
        )}
        {(() => {
          const drop = go(t, FORM.art - 9, 11, RELEASE);
          return drop > 0 && drop < 1 ? <Flyer track="art" src={staticFile("site/items/mvp-rank.png")} at={{ x: mix(420, X - 250, drop), y: mix(700, 130, drop), z: mix(700, 40, drop) }} size={mix(260, 90, drop)} spin={300 * (1 - drop)} glow={0.5} tint={tint} over={2000} /> : null;
        })()}
        <Headline lines={[[["Name.", 0], ["Price.", FORM.price]], [["Picture.", FORM.art, "accent"]]]} size={112} y={226} tint={tint} />
      </Stage>
    </Camera>
  );
};
const formCues: Cue[] = [
  ...keys(FORM.name, 1.2, [0, 2, 4, 6], "types the product's name"),
  ...keys(FORM.price, 1.6, [0, 2, 3], "types the price", 0.1),
  { at: FORM.art - 9, to: FORM.art + 2, sound: "whoosh", event: "picture falls into the form", gain: -4, pan: "art" },
  { at: FORM.art + 2, sound: "pop", event: "picture is in", gain: -2, pan: -0.2 },
  { at: FORM.turn, to: FORM.turn + 13, sound: "whoosh", event: "form turns into the product", gain: -1, pan: "form" },
  { at: Math.round(beat(3)), sound: "thud", event: "the product stands", gain: -3 },
];

const RUN = { type: 3, every: 0.62, add: hit(3) };
const Run: React.FC<ShotProps> = ({ tint = BLUE }) => {
  const t = useCurrentFrame();
  const text = t < RUN.type ? "" : typed(COMMAND, t, RUN.type, RUN.every);
  const done = t >= RUN.add + 1;
  const p = clamp01(text.length / COMMAND.length);
  const wide = go(t, RUN.add - 17, 18, SETTLE);
  const lens = {
    x: mix(mix(-44, -26, p), 0, wide),
    y: mix(-60, 0, wide),
    zoom: mix(track(t, 1.4, [[-6, 1.09, 16]]), 1, wide) + 0.06 * go(t, RUN.add, 22, SETTLE),
    yaw: track(t, 13, [[-6, -6, 44, SETTLE], [RUN.add - 10, 4, 30, SETTLE]]),
    pitch: track(t, -6, [[-6, 4, 40, SETTLE]]),
  };
  return (
    <Camera lens={lens}>
      <Stage tint={tint} glow={1 + 0.8 * decay(t, RUN.add, 22)}>
        <Panel h={262} top={640} track="command" ry={4} rx={3} z={-40 * pressed(t, RUN.add)} fast={t < 8} sweep={go(t, RUN.add + 2, 20, SETTLE)}>
          <ProductScreen part="command" name={MVP.name} price={PRICE} command={text} saving={done} press={pressed(t, RUN.add)} />
        </Panel>
        <Cursor3D from={RUN.add - 15} to={RUN.add + 12} travel={12} clicks={[RUN.add]} stops={[{ at: 0, ...spot(640, 330, 420) }, { at: RUN.add - 2, ...spot(640, 220, 232) }]} />
        <Headline lines={[[["Tell", 0], ["it", 2], ["what", 4]], [["to", hit(1)], ["run.", hit(1) + 2, "accent"]]]} size={150} tint={tint} />
      </Stage>
    </Camera>
  );
};
const runCues: Cue[] = [
  ...keys(RUN.type, RUN.every, [0, 3, 8, 17, 24, 28], "types the command"),
  { at: RUN.add, sound: "click", event: "Add product", gain: -1, pan: 0.15 },
];

const SHELF: { name: string; price: string; art: string; x: number; z: number }[] = [
  { ...product("prod_vip"), art: "/demo/items/vip-rank.png", x: -290, z: -620 },
  { ...product("prod_legend"), art: "/demo/items/legend-rank.png", x: 290, z: -620 },
].map((p) => ({ name: p.name, price: p.price.toFixed(2), art: p.art, x: p.x, z: p.z }));
const PUT = hit(1);
const Shelf: React.FC<ShotProps> = ({ tint = BLUE }) => {
  const t = useCurrentFrame();
  const p = go(t, PUT - 13, 13, RELEASE);
  const s = shake(t, PUT, 20);
  const lens = {
    x: s.x,
    y: s.y,
    zoom: track(t, 0.92, [[-6, 1, 20], [PUT, 1.08, 34, SETTLE]]),
    yaw: track(t, -16, [[-6, -6, 18], [PUT - 2, 3, 40, SETTLE]]),
    pitch: track(t, 10, [[-6, 4, 40, SETTLE]]),
  };
  return (
    <Camera lens={lens}>
      <Stage tint={tint} glow={1 + 0.9 * decay(t, PUT, 22)}>
        {SHELF.map((c, i) => {
          const q = come(t, -4 + i * 4, 15);
          return (
            <Plane3D key={c.name} x={X + c.x * (1 + 0.6 * (1 - q))} y={70 - 34 * decay(t, PUT, 12)} z={c.z - 700 * (1 - q)} ry={(i ? -1 : 1) * 14} rz={(i ? 1 : -1) * 8 * go(t, PUT - 2, 12)} scale={1.85} w={SCREEN_W} h={385} crisp={2} radius={16} soft={7 * go(t, PUT - 2, 8)} opacity={mix(0.75, 0, go(t, PUT - 1, 7)) * clamp01(q * 2)} track={`side${i}`} fast={q < 0.98}>
              <ProductCard name={c.name} price={c.price} art={c.art} />
            </Plane3D>
          );
        })}
        <Burst at={PUT} y={200} tint={tint} strength={0.55} z={-200} />
        <Impact at={PUT} x={X} y={640} z={0} size={430} tint={tint} over={-1} />
        <Panel h={385} top={520} scale={2.12} y={-1500 * (1 - p)} rz={-16 * (1 - p)} rx={3 + 30 * (1 - p)} ry={-4} z={60 * decay(t, PUT, 10)} track="card" opacity={t < PUT - 13 ? 0 : 1} fast={p < 1} sweep={go(t, PUT + 3, 22, SETTLE)}>
          <ProductCard name={MVP.name} price={PRICE} art={ART} />
        </Panel>
        <Headline lines={[[["On", 0], ["the", 4], ["shelf.", PUT, "accent"]]]} size={150} tint={tint} />
      </Stage>
    </Camera>
  );
};
const shelfCues: Cue[] = [
  ...[0, 1].map((i): Cue => ({ at: 1 + i * 4, sound: "tick", event: `${SHELF[i].name} on the shelf`, gain: 4, pan: i ? 0.3 : -0.3 })),
  { at: PUT - 12, to: PUT, sound: "whoosh", event: "MVP rank falls onto the shelf", pan: "card", gain: -1 },
  { at: Math.round(beat(1)), sound: "impact", event: "MVP rank lands", gain: -4, duck: 2 },
];

// ---------- 4. Live ----------

const PAY = { press: hit(1), on: hit(1.75), rows: [0, 4, 8] };
const Connect: React.FC<ShotProps> = ({ tint = BLUE }) => {
  const t = useCurrentFrame();
  const f = flip(t, PAY.on - 7, 13);
  const lens = {
    zoom: track(t, 1.12, [[-6, 1, 24], [PAY.on, 1.06, 40, SETTLE]]),
    yaw: track(t, -14, [[-6, 6, 30, SETTLE], [PAY.on, -5, 44, SETTLE]]),
    pitch: track(t, 7, [[-6, 2, 40, SETTLE]]),
  };
  const top = 500;
  return (
    <Camera lens={lens}>
      <Stage tint={tint} glow={1 + 0.7 * decay(t, PAY.on, 24)}>
        <Burst at={PAY.on} y={under(top, 310)} tint={tint} strength={0.5} />
        <Panel h={f.first ? 150 : 310} top={f.first ? top + 210 : top} track="wallet" ry={5 + (f.first ? f.out : f.back)} rx={3} fast={t < 8 || (f.p > 0 && f.p < 1)} sweep={go(t, PAY.on + 14, 24, SETTLE)}>
          <WalletScreen ready={!f.first} rows={PAY.rows.map((d) => come(t, PAY.on + 2 + d, 10))} press={pressed(t, PAY.press)} />
        </Panel>
        <Cursor3D from={0} to={PAY.press + 12} travel={11} clicks={[PAY.press]} stops={[{ at: 0, ...spot(top + 210, 320, 330) }, { at: PAY.press - 1, ...spot(top + 210, 214, 112) }]} />
        <Headline lines={[[["Connect", 0], ["Stripe.", 3, "accent"]]]} size={122} tint={tint} sub={[["Money", 4], ["goes", 5], ["straight", 6], ["to", 7], ["you.", 8]]} />
      </Stage>
    </Camera>
  );
};
const connectCues: Cue[] = [
  { at: PAY.press, sound: "click", event: "Connect Stripe", gain: -1, pan: 0.15 },
  { at: PAY.on - 7, to: PAY.on + 6, sound: "whoosh", event: "panel turns over", gain: -3, pan: "wallet" },
  { at: PAY.on, sound: "pop", event: "\"Connected\"", gain: -1 },
  ...PAY.rows.map((d, i): Cue => ({ at: PAY.on + 3 + d, sound: "tick", event: `Stripe check ${i + 1}`, gain: 5, pan: 0.1 * i })),
];

const JACK = { lines: [0, 1].map((k) => hit(0.5 + k)), test: hit(2), on: hit(2.75) };
const Plugin: React.FC<ShotProps> = ({ tint = BLUE }) => {
  const t = useCurrentFrame();
  const on = t >= JACK.on;
  const lines = JACK.lines.filter((at) => t >= at).length + (t >= JACK.test ? 1 : 0) + (on ? 1 : 0);
  const lens = {
    y: track(t, -60, [[-6, 0, 24], [JACK.on - 4, 6, 30, SETTLE]]),
    zoom: track(t, 0.94, [[-6, 1, 24], [JACK.on - 4, 1.05, 30, SETTLE]]),
    yaw: track(t, 13, [[-6, -6, 34, SETTLE], [JACK.on - 6, 5, 40, SETTLE]]),
    pitch: track(t, -5, [[-6, 3, 40, SETTLE]]),
  };
  const lit = go(t, JACK.on, 9);
  return (
    <Camera lens={lens}>
      <Stage tint={tint} glow={1 + 0.7 * decay(t, JACK.on, 26)}>
        <Island3D at={{ x: X, y: 484, z: -60, size: 1.2 + 0.05 * decay(t, JACK.on, 12), yaw: -30 + 0.7 * t, pitch: 20 }} spec={HOME} tint={tint} light={mix(0.12, 1, lit)} beacon={on ? 0.4 + 0.5 * decay(t, JACK.on, 24) : 0} reach={300} track="island" opacity={mix(0.55, 1, lit)} />
        <Panel h={172} top={604} track="console" ry={-5} rx={3} z={60} fast={t < 8}>
          <ConnectScreen part="console" connected={on} from={t >= JACK.test ? 3 : 1} room={t >= JACK.test ? 4 : 2} lines={Math.max(1, lines)} />
        </Panel>
        <Impact at={JACK.on} x={X} y={502} z={-60} size={460} tint={tint} over={-1} />
        <Headline lines={[[["Drop", 0], ["in", 2]], [["the", 4], ["plugin.", 6, "accent"]]]} size={138} tint={tint} />
      </Stage>
    </Camera>
  );
};
const pluginCues: Cue[] = [
  ...JACK.lines.map((at, i): Cue => ({ at, sound: "tick", event: `console line ${i + 1}`, gain: 4, pan: -0.1 })),
  { at: JACK.test, sound: "enter", event: "/quickshop test", gain: -2 },
  { at: JACK.on, sound: "chime", event: "\"Connected to the API successfully.\"", gain: -2, duck: 2 },
  { at: JACK.on, sound: "sub", event: "the server lights up", gain: -5, pan: "island" },
];

const LIVE_AT = hit(1);
const Live: React.FC<ShotProps> = ({ tint = BLUE }) => {
  const t = useCurrentFrame();
  const on = t >= LIVE_AT;
  const lens = {
    zoom: track(t, 1.2, [[-6, 1.02, 16], [LIVE_AT, 1.1, 40, SETTLE]]),
    yaw: track(t, 24, [[-6, 12, 20], [LIVE_AT - 4, -8, 44, SETTLE]]),
    pitch: track(t, -8, [[-6, 3, 40, SETTLE]]),
    roll: track(t, 5, [[-6, 0, 30, SETTLE]]),
  };
  return (
    <Camera lens={lens}>
      <Stage tint={tint} glow={1 + 1.2 * decay(t, LIVE_AT, 26)}>
        <Burst at={LIVE_AT} y={under(520, 200)} tint={{ ...tint, b: "#34d399" }} size={1900} />
        <Panel h={300} top={520} track="status" ry={6} rx={3} z={100 * decay(t, LIVE_AT, 12)} fast={t < 8} sweep={go(t, LIVE_AT + 3, 24, SETTLE)}>
          <ConnectScreen part="status" connected={on} />
        </Panel>
        <Headline lines={[[["You're", LIVE_AT], ["live.", LIVE_AT + 3, "accent"]]]} size={168} mode="slam" tint={tint} />
      </Stage>
    </Camera>
  );
};
const liveCues: Cue[] = [
  { at: Math.round(beat(1)), sound: "impact", event: "\"Your server is connected\"", gain: -4, duck: 2.5 },
  { at: Math.round(beat(1)) + 2, sound: "chime", event: "status turns green", gain: -3 },
];

// ---------- The first sale ----------

const BUY = hit(1);
const SOLD = hit(2);
const OFFER = { s: 1.5, top: 1066, h: 296 };
const Sale: React.FC<ShotProps> = ({ tint = BLUE }) => {
  const t = useCurrentFrame();
  const v = (f: number) => SALE.price * go(f, SOLD, 22, SETTLE);
  const p = go(t, SOLD - 12, 13, RELEASE);
  const s = shake(t, SOLD, 22);
  const lens = {
    x: s.x,
    y: s.y,
    zoom: track(t, 0.92, [[-6, 1, 24], [SOLD - 12, 0.95, 12, SWING], [SOLD, 1.04, 14], [SOLD + 18, 1.1, 50, SETTLE]]),
    yaw: track(t, 12, [[-6, -4, 30, SETTLE], [SOLD - 2, 6, 70, SETTLE]]),
    pitch: track(t, 7, [[-6, 0, 40, SETTLE]]),
  };
  const lit = go(t, SOLD, 6);
  const bought = go(t, SOLD - 11, 10, SWING);
  return (
    <Camera lens={lens}>
      <Stage tint={tint} glow={mix(0.8, 1.15, lit) + 1.1 * decay(t, SOLD, 26)}>
        <Burst at={SOLD} y={-60} tint={{ ...tint, b: "#34d399" }} size={1900} strength={0.6} />
        <Plane3D x={X} y={-90} w={1040} h={330} scale={1 + 0.1 * decay(t, SOLD + 2, 12)} track="total">
          <div style={{ textAlign: "center", fontFamily: sans, fontWeight: 800, fontSize: 316, lineHeight: 1, letterSpacing: "-0.03em", color: `color-mix(in srgb, #ffffff ${mix(46, 100, lit)}%, #1a2744)`, filter: lit ? `drop-shadow(0 0 46px color-mix(in srgb, #34d399 ${62 * lit}%, transparent))` : undefined }}>
            <NumberRoll of={v} decimals={2} prefix="$" />
          </div>
        </Plane3D>
        <Impact at={SOLD} x={X} y={250} z={-20} size={460} tint={{ ...tint, b: "#34d399" }} over={-1} />
        {bought < 1 ? (
          <Panel h={OFFER.h} top={OFFER.top} scale={OFFER.s} track="offer" y={520 * (1 - come(t, -6, 15))} z={-900 * bought + 40 * decay(t, BUY, 8)} ry={-8 + 60 * bought} rx={4} opacity={1 - clamp01(bought * 1.4 - 0.3)} fast={t < 8 || bought > 0}>
            <ProductCard name={MVP.name} price={PRICE} art={ART} flat />
          </Panel>
        ) : null}
        <Cursor3D from={-2} to={SOLD - 5} travel={10} clicks={[BUY]} stops={[{ at: 0, x: X + 300, y: 700, z: 60 }, { at: BUY - 1, x: X + 60, y: OFFER.top - 960 + 250 * OFFER.s, z: 60 }]} />
        {p > 0 ? (
          <Panel w={ORDER_W} scale={870 / ORDER_W} h={96} top={1140} track="order" z={mix(1100, 0, p) + 60 * decay(t, SOLD, 9)} ry={mix(-30, 4, p)} rx={mix(26, 3, p)} opacity={clamp01(p * 4)} fast={p < 1} sweep={go(t, SOLD + 6, 26, SETTLE)}>
            <FirstOrder player={SALE.player} id={SALE.product} delivered={t >= hit(4)} />
          </Panel>
        ) : null}
        <Headline lines={[[["Your", 0], ["first", BUY]], [["sale.", SOLD, "accent"]]]} size={168} mode="slam" tint={tint} />
      </Stage>
    </Camera>
  );
};
const saleCues: Cue[] = [
  { at: 2, to: SOLD, sound: "riser", event: "the shop waits for its first sale", gain: -3, duck: 2 },
  { at: BUY, sound: "click", event: "Add to cart", gain: 0, pan: 0.1 },
  { at: Math.round(beat(2)), sound: "impact", event: "the first order lands", gain: 0, duck: 4 },
  { at: Math.round(beat(2)) + 1, sound: "sub", event: "$9.99 comes in", gain: -3 },
  ...[4, 8, 12, 17].map((d, i): Cue => ({ at: SOLD + d, sound: "tick", event: "total rolls up", gain: 4 - i, pan: 0.1 * i })),
  { at: SOLD + 22, sound: "chime", event: "$9.99", gain: -1 },
  { at: hit(4), sound: "toggle", event: "order turns to delivered", gain: 2, pan: 0.2 },
];

const LAND = hit(1.5);
const Delivered: React.FC<ShotProps> = ({ tint = BLUE }) => {
  const t = useCurrentFrame();
  const s = shake(t, LAND, 20);
  const near = go(t, LAND + 8, 46, SETTLE);
  const down = go(t, LAND - 20, 20, SWING);
  const at: IslandPose = { x: X, y: 330, z: 0, size: 1.56, yaw: 40 - 0.5 * t, pitch: 24 - 8 * near };
  const lens = {
    x: s.x,
    y: s.y + mix(-760, 0, down) + 30 * near,
    zoom: mix(1, 1.16, near) + 0.0005 * t,
    yaw: track(t, 14, [[LAND - 16, -4, 30, SETTLE], [LAND + 10, 7, 60, SETTLE]]),
    pitch: mix(-7, 2, down),
  };
  return (
    <Camera lens={lens}>
      <Stage tint={tint} glow={1 + 0.8 * decay(t, LAND, 34)}>
        <Fall at={at} tint={tint} />
        <Headline lines={[[["Delivered", LAND]], [["in", LAND + 4], ["game.", LAND + 6, "accent"]]]} size={156} tint={tint} />
      </Stage>
    </Camera>
  );
};
const Fall: React.FC<{ at: IslandPose; tint: Tint }> = ({ at, tint }) => {
  const t = useCurrentFrame();
  const { pose } = useIslandPose(at);
  const { feet } = anchorsOf(pose, HOME);
  const x = at.x + (feet.x * at.size) / pose.s;
  const y = at.y + (feet.y * at.size) / pose.s;
  const p = go(t, LAND - 20, 20, SWING);
  const on = t >= LAND;
  return (
    <>
      <Island3D at={at} spec={HOME} track="island" tint={tint} beacon={on ? 0.6 + 0.5 * decay(t, LAND, 26) : 0} reach={420 + 1500 * decay(t, LAND, 15)} light={on ? 1 : 0.6} tag={{ name: SALE.player, rank: on ? "MVP" : undefined, size: 50, pop: on ? 0.6 + 0.4 * pop(t, LAND, 18) : 1 }} />
      <Impact at={LAND} x={x} y={y} z={at.z} size={430} over={-1} flat={71} tint={tint} />
      {on ? null : <Flyer track="gift" src={staticFile("site/items/mvp-rank.png")} at={{ x: mix(X, x, p), y: mix(-700, y - 120, p), z: mix(120, 60, p) }} size={mix(430, 150, p)} spin={track(t, -200, [[-8, 0, 24], [LAND - 20, 420, 20, SWING]])} glow={0.7} tint={tint} over={2000} />}
    </>
  );
};
const deliveredCues: Cue[] = [
  { at: LAND - 18, to: LAND, sound: "whoosh", event: "the rank falls to the player", pan: "gift", gain: 2 },
  { at: Math.round(beat(1.5)), sound: "impact", event: "the rank reaches Steve", gain: -1, duck: 3 },
  { at: Math.round(beat(1.5)), to: Math.round(beat(1.5)) + 40, sound: "beam", event: "beacon stands over the island", gain: -2 },
  { at: Math.round(beat(1.5)) + 3, sound: "rankup", event: "[MVP] opens over Steve" },
];

// ---------- "Four steps. That's it." ----------

const GRID = [{ x: -245, y: -215 }, { x: 175, y: -215 }, { x: -245, y: 215 }, { x: 175, y: 215 }];
const CHECK = [0.5, 1, 1.5, 2].map(hit);
const Recap: React.FC<ShotProps> = ({ len, tint = BLUE }) => {
  const t = useCurrentFrame();
  const all = decay(t, hit(3), 24);
  const dive = go(t, len - 12, 18, SWING);
  const lens = {
    zoom: track(t, 0.9, [[-6, 1, 24], [hit(3), 1.05, 34, SETTLE]]),
    yaw: track(t, -13, [[-6, 6, 40, SETTLE], [hit(3), -4, 40, SETTLE]]) * (1 - dive),
    pitch: track(t, 10, [[-6, 3, 50, SETTLE]]) * (1 - dive),
  };
  return (
    <Camera lens={lens}>
      <Stage tint={tint} glow={1 + 0.8 * all}>
        {GRID.map((g, i) => {
          const q = come(t, -5 + i * 2, 18);
          const on = go(t, CHECK[i], 5);
          const hop = decay(t, CHECK[i], 10);
          const done = go(t, CHECK[i], 9);
          return (
            <div key={i}>
              <Giant text={String(i + 1)} x={X + (g.x + 35) * (1 + 1.2 * (1 - q)) - 30} y={g.y + 170} z={-900 * (1 - q) + 110 * hop + 60 * all} ry={(i % 2 ? -8 : 8) + 50 * (1 - q)} size={440} depth={90} layers={8} lit={on} opacity={clamp01(q * 2)} tint={tint} track={`r${i}`} />
              {done > 0 ? (
                <Plane3D x={X + g.x + 35 + 138} y={g.y + 170 - 158} z={90 + 60 * all} scale={0.5 + 0.5 * pop(t, CHECK[i], 16)} w={112} h={112} crisp={2} opacity={clamp01(done * 3)}>
                  <svg viewBox="0 0 24 24" width={112} height={112} fill="none">
                    <circle cx="12" cy="12" r="11" fill="#34d399" />
                    <path d="M5.7 12.9 L7.5 11.1 L10.5 14.1 L16.6 7.4 L18.5 9.1 L10.6 17.8 Z" fill="#04281b" style={{ clipPath: done < 1 ? `inset(0 ${100 - 100 * done}% 0 0)` : undefined }} />
                  </svg>
                </Plane3D>
              ) : null}
            </div>
          );
        })}
        <Headline lines={[[["Four", 0], ["steps.", 2]], [["That's", hit(3)], ["it.", hit(3) + 3, "accent"]]]} size={156} out={len - 8} tint={tint} />
      </Stage>
    </Camera>
  );
};
const recapCues: Cue[] = [
  ...CHECK.map((at, i): Cue => ({ at, sound: "tick", event: `step ${i + 1} is done`, gain: 6, pan: i % 2 ? 0.2 : -0.2 })),
  { at: Math.round(beat(3)), sound: "sub", event: "all four stand lit", gain: -4 },
];

export const SETUP_SHORT: Shot[] = [
  { id: "hook", at: 0, View: Hook, cues: hookCues },
  { id: "one", at: 4, join: "in", ...numberShot(1, "stand", [[["Create", 0]], [["a", 2, "accent"], ["shop.", 3, "accent"]]]) },
  { id: "name", at: 6.5, skip: 0.5, join: "in", View: Name, cues: nameCues },
  { id: "currency", at: 9, join: "left", View: Currency, cues: currencyCues },
  { id: "ready", at: 12, join: "up", View: Ready, cues: readyCues },
  { id: "two", at: 14, join: "down", ...numberShot(2, "fall", [[["Pick", 0]], [["a", 2, "accent"], ["theme.", 3, "accent"]]]) },
  { id: "looks", at: 16.5, skip: 0.5, join: "in", View: Looks, cues: looksCues },
  { id: "palettes", at: 20, join: "up", View: Palettes, cues: paletteCues },
  { id: "three", at: 23, join: "left", ...numberShot(3, "door", [[["Add", 0]], [["a", 2, "accent"], ["product.", 3, "accent"]]]) },
  { id: "form", at: 25.5, skip: 0.5, join: "in", View: Form, cues: formCues },
  { id: "run", at: 29, join: "right", View: Run, cues: runCues },
  { id: "shelf", at: 33, join: "up", View: Shelf, cues: shelfCues },
  { id: "four", at: 36, join: "out", ...numberShot(4, "stack", [[["Go", 0]], [["live.", 3, "accent"]]]) },
  { id: "connect", at: 38.5, skip: 0.5, join: "in", View: Connect, cues: connectCues },
  { id: "plugin", at: 42, join: "left", View: Plugin, cues: pluginCues },
  { id: "live", at: 46, join: "in", View: Live, cues: liveCues },
  { id: "sale", at: 49, join: "up", View: Sale, cues: saleCues },
  { id: "delivered", at: 55, join: "down", View: Delivered, cues: deliveredCues },
  { id: "recap", at: 60, join: "out", View: Recap, cues: recapCues },
].map((s) => ({ tint: BLUE, ...s }) as Shot);
