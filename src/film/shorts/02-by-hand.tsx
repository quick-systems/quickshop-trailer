import * as THREE from "three";
import { asset } from "../core/asset";
import { GlLayer } from "../gl/Layer";
import { blend, ends, mixOrbit, pack, screen, setOf, slab, stand, v3, type Stand } from "../gl/set";
import { glossy, lampsTo } from "../gl/studio";
import { aim, type Orbit } from "../gl/world";
import { clamp01, decay, go, mix, SETTLE, SWING } from "../kit/ease";
import type { Scene, SceneProps } from "../kit/world";
import { useT } from "../scenes/common";
import type { Cue } from "../Sound";
import { EndCard, f, Ground, NIGHT, Title, Veil, type Way } from "./kit";

// Messages nobody has time for fall into a tower. The tower is pulled into a queue of commands that runs by itself, and what stands there in the end is a chat that says thanks.
type Player = "Steve" | "Alex" | "Zuri" | "Kai" | "Herobrine";
const BRICKS: readonly { who: Player; asks: string; runs: string; thanks?: string }[] = [
  { who: "Steve", asks: "I paid for MVP", runs: "lp user Steve parent add mvp", thanks: "got my MVP!!" },
  { who: "Alex", asks: "where is my VIP?", runs: "lp user Alex parent add vip", thanks: "that was fast" },
  { who: "Kai", asks: "hello? admin?", runs: "lp user Kai parent add legend", thanks: "Legend!! thank you" },
  { who: "Zuri", asks: "no keys yet :(", runs: "crate key give Zuri vote 5", thanks: "keys are here :)" },
  { who: "Herobrine", asks: "still waiting...", runs: "eco give Herobrine 1000", thanks: "thanks!" },
  { who: "Steve", asks: "ADMIN??", runs: "kit mvp Steve" },
  { who: "Alex", asks: "anyone there?", runs: "crate key give Alex epic 1" },
  { who: "Kai", asks: "", runs: "give Kai diamond 64" },
  { who: "Zuri", asks: "", runs: "lp user Zuri parent add vip" },
  { who: "Steve", asks: "", runs: "crate key give Steve vote 5" },
  { who: "Herobrine", asks: "", runs: "lp user Herobrine parent add mvp" },
  { who: "Alex", asks: "", runs: "eco give Alex 1000" },
];
const TOWER = 7;
const CHAT = 5;
const [W, H, D] = [3.9, 0.6, 0.86];
const STEP = H + 0.035;
const PX = 380;
const PIXEL = '"QS Pixelify Sans"';

const pictures = pack(Object.fromEntries((["Steve", "Alex", "Zuri", "Kai", "Herobrine"] as const).map((n) => [n, asset(`/heads/${n}`)])), (image) => {
  const [w, h] = [W * PX, H * PX];
  const line = (who: Player, text: string, back: readonly [string, string], name: string) => ({
    w,
    h,
    draw: (c: CanvasRenderingContext2D) => {
      const g = c.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, back[0]);
      g.addColorStop(1, back[1]);
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      c.imageSmoothingEnabled = false;
      c.drawImage(image(who), 34, 32, 164, 164);
      c.textBaseline = "alphabetic";
      c.font = `400 70px ${PIXEL}`;
      c.fillStyle = name;
      c.fillText(who, 236, 92);
      c.font = `400 98px ${PIXEL}`;
      c.fillStyle = "#fff";
      c.fillText(text, 234, 184);
    },
  });
  const run = (text: string) => ({
    w,
    h,
    draw: (c: CanvasRenderingContext2D) => {
      c.fillStyle = "#04120c";
      c.fillRect(0, 0, w, h);
      c.textBaseline = "middle";
      c.font = '600 78px "Geist Mono"';
      const long = Math.min(1, (w - 190) / c.measureText(text).width);
      c.font = `600 ${78 * long}px "Geist Mono"`;
      c.fillStyle = "rgba(255,255,255,.42)";
      c.fillText(">", 46, h / 2);
      c.fillStyle = "#7df0c0";
      c.fillText(text, 122, h / 2);
    },
  });
  return Object.fromEntries(
    BRICKS.flatMap((b, i) => [
      [`run${i}`, run(b.runs)],
      ...(b.asks ? [[`ask${i}`, line(b.who, b.asks, ["#331318", "#1d0b11"], "#ffb84d")] as const] : []),
      ...(b.thanks ? [[`thanks${i}`, line(b.who, b.thanks, ["#0d3a2a", "#0a2119"], "#6ee7b7")] as const] : []),
    ]),
  );
});

const LANE = 0.92;
const set = setOf((scene) => {
  const bricks = BRICKS.map((b, i) => {
    const body = glossy({ color: "#2a0f14", roughness: 0.3, envMapIntensity: 0.9 }, 0.5);
    const front = screen(pictures.of(b.asks ? `ask${i}` : `run${i}`), { own: 0.95 });
    const s = slab({ w: W, h: H, d: D, r: 0.13, front, back: screen(pictures.of(`run${i}`), { own: 0.95 }), body });
    // A brick falls on its face, so what is on its back is written the other way up.
    s.back!.rotation.set(0, Math.PI, Math.PI);
    scene.add(s);
    return Object.assign(s, { look: body, face: front });
  });
  return { bricks, floor: -0.02, gloss: 0.4, marks: () => ends(...bricks) };
});

// Three players answer at once, two more a little later.
const THANKS = [0, 1.6, 3.2, 36, 62];
const T = { pull: f(7), run: f(8.6), back: f(15.4), chat: f(16), end: f(24) };
const LAND = [-60, -50, -40, f(1), f(2.5), f(4), f(5.25)];
const COLOUR = { ask: new THREE.Color("#3a1118"), run: new THREE.Color("#0c5a3e"), thanks: new THREE.Color("#0f4a35") };

const tower = (i: number, t: number): Stand => {
  const p = clamp01((t - LAND[i] + 13) / 13);
  // They come from the side, under the headline.
  const side = i % 2 ? 1 : -1;
  const lean = [2, -5, 4, -7, 6, -4, 8][i];
  // Every one that lands shakes the whole tower, and it leans more with each.
  const shake = LAND.reduce((v, a, k) => (k > i ? v + decay(t, a, 13) * Math.sin((t - a) * 1.15) : v), 0);
  const own = decay(t, LAND[i], 12) * Math.cos((t - LAND[i]) * 0.95);
  const tilt = 0.8 * i * go(t, f(5.25), f(2), SETTLE);
  return { x: 7 * side * (1 - p) ** 1.2 + [0, 0.12, -0.1, 0.16, -0.14, 0.1, -0.05][i] + 0.012 * i * shake + tilt * 0.045 * i, y: H / 2 + i * STEP + 0.2 * Math.sin(Math.PI * p) * (1 - p) + (t > LAND[i] ? 0.02 * own : 0), z: 2.4 * (1 - p), ry: lean + 1.6 * shake + (1 - p) * 60 * side, rz: (1 - p) * 10 * (i % 2 ? -1 : 1) - 0.7 * own - tilt, rx: (1 - p) * -14 };
};
// The queue goes on by one place on every half beat, quick and then still, so each command can be read.
const placeAt = (t: number) => {
  const n = Math.max(0, (t - T.run) / (f(1) / 2));
  const k = Math.floor(n);
  return k + SWING(clamp01((n - k) / 0.72));
};
// Who leaves it at the far end comes in again at the near one, out of sight.
const slotAt = (i: number, t: number) => ((((placeAt(t) - i + 3) % BRICKS.length) + BRICKS.length) % BRICKS.length) - 3;
const queue = (i: number, t: number): Stand => ({ x: 0, y: D / 2, z: 1.7 - slotAt(i, t) * LANE, rx: 90, ry: 0, rz: 0 });
const chat = (i: number, t: number): Stand => ({ y: H / 2 + 0.16 + (CHAT - 1 - i) * (STEP + 0.11), x: 0, z: 0, rx: 0, ry: 3 * Math.sin(t * 0.05 + i), rz: 0 });

const poseAt = (now: number) => {
  const s = set();
  s.bricks.forEach((b, i) => {
    const out = go(now, T.pull + i * 1.6, 20, SWING);
    const wait = THANKS[i] ?? 0;
    const home = go(now, T.back + wait, i > 2 ? 14 : 18, SWING);
    const left = go(now, T.back, 16, (x) => x * x);
    const first = i < TOWER ? tower(i, now) : { x: 0, y: 0.4, z: 9 };
    let at = blend(first, queue(i, now), out);
    at.y = (at.y ?? 0) + 0.35 * Math.sin(Math.PI * out);
    if (home > 0 && i < CHAT) {
      if (i > 2) at = { ...chat(i, now), x: i % 2 ? 7 : -7, z: 2, ry: i % 2 ? 60 : -60 };
      at = blend(at, chat(i, now), home);
      at.z = (at.z ?? 0) + 0.5 * Math.sin(Math.PI * home);
    } else if (left > 0) at = { ...at, x: (i % 2 ? 9 : -9) * left };
    stand(b, at);
    b.visible = i < TOWER ? now > LAND[i] - 14 : now > T.pull;
    if ((i >= CHAT || i > 2) && left > 0.98 && !(i < CHAT && home > 0)) b.visible = false;
    const done = now >= T.back + wait + (i > 2 ? 0 : 9);
    b.face.map = pictures.of(done && i < CHAT ? `thanks${i}` : BRICKS[i].asks && out < 0.5 ? `ask${i}` : `run${i}`);
    b.look.color.copy(COLOUR.ask).lerp(COLOUR.run, clamp01(out * 1.6)).lerp(COLOUR.thanks, home);
    // The command that is being run lights up.
    const s0 = slotAt(i, now);
    const live = out > 0.9 && home === 0 ? Math.exp(-((s0 - 2) ** 2) * 2.2) : 0;
    b.look.own.value = 0.55 + 3.2 * live + (i < CHAT ? 1.6 * decay(now, T.back + wait + 13, 14) : 0) + 1.2 * (i < TOWER ? decay(now, LAND[i], 9) : 0);
    (b.back!.material as ReturnType<typeof screen>).own.value = 0.62 + 0.7 * live;
    lampsTo(b.look, s.camera, 0.1, 0.012 * now, 0);
    lampsTo(b.face, s.camera, 0.1, 0.012 * now, 0);
  });
  const high = mix(1.35, 2.5, go(now, -20, T.pull + 10, SETTLE));
  const jolt = LAND.reduce((v, a) => v + decay(now, a, 9) * Math.sin((now - a) * 1.7), 0);
  const a: Orbit = { at: v3(0, high - 0.02 * jolt, 0), dist: mix(7.2, 8.6, go(now, -10, T.pull, SETTLE)), yaw: mix(-20, 17, go(now, -10, T.pull + 14, (x) => x)), pitch: mix(9, 3, go(now, 0, T.pull, SETTLE)), roll: 0.25 * jolt, x: -35, y: 140 };
  const b: Orbit = { at: v3(0, 0.4, -0.5), dist: 9 - 0.4 * go(now, T.run, 100, (x) => x), yaw: mix(7, -7, go(now, T.run - 10, T.back - T.run + 20, (x) => x)), pitch: 52, roll: 0, x: -35, y: 120 };
  const c: Orbit = { at: v3(0, 1.78, 0), dist: mix(8.5, 7.85, go(now, T.chat, T.end - T.chat, (x) => x)), yaw: mix(16, -9, go(now, T.back, T.end - T.back, (x) => 1 - (1 - x) ** 1.6)), pitch: 4, roll: 0, x: -35, y: 120 };
  const orbit = mixOrbit(mixOrbit(a, b, go(now, T.pull - 2, 26, SWING)), c, go(now, T.back - 2, 26, SWING));
  const away = go(now, T.end - 8, 12, (x) => x ** 2.2);
  orbit.y += 1500 * away;
  aim(s.camera, orbit);
  return { focus: orbit.dist - D / 2, aperture: 0.06, x: orbit.x, y: orbit.y, bloom: 0.16 };
};

const pop: Way = (_, t, i) => {
  const p = go(t, i * 2, 9, (x) => 1 - (1 - x) ** 3);
  return { opacity: go(t, i * 2, 3, (x) => x), transform: `translateY(${((1 - p) * 120).toFixed(1)}px) scale(${(0.86 + 0.14 * p + 0.03 * Math.sin(Math.PI * p)).toFixed(4)})` };
};

const View: React.FC<SceneProps> = () => {
  const t = useT();
  const calm = go(t, T.pull, 26, SETTLE);
  const [r, g, b] = [mix(120, 6, calm), mix(18, 92, calm), mix(22, 62, calm)];
  const lift = 0.75 + 0.25 * decay(t, T.chat + 4, 40);
  return (
    <>
      <Ground colour={`radial-gradient(ellipse 88% 46% at 47% 62%, rgba(${r | 0},${g | 0},${b | 0},${(0.62 * lift).toFixed(3)}), transparent 72%), #060507`} />
      {t < T.end + 8 ? <GlLayer z={2} shot={() => set().shot} aim={(shot) => (shot.pose = poseAt)} there={pictures.there} load={pictures.load} /> : null}
      <Veil colour="#060507" to={840} soft={170} on={go(t, T.pull + 8, 10) * (1 - go(t, T.back + 6, 12))} />
      <Title rows={["Still giving", "out ranks", "*by hand?*"]} size={134} out={T.pull - 5} tone={{ ...NIGHT, accent: ["#ffb199", "#ff5a4e"] }} />
      <Title rows={["quickshop runs", "*the commands.*"]} size={122} at={T.run - 7} out={T.back - 6} tone={{ ...NIGHT, accent: ["#b8ffe0", "#34d399"] }} notes={[{ text: "For every player. By itself.", size: 50, at: T.run + 12 }]} />
      <Title rows={["Your chat", "*says thanks.*"]} size={146} at={T.chat + 2} out={T.end - 7} tone={{ ...NIGHT, accent: ["#b8ffe0", "#34d399"] }} />
      <EndCard at={T.end} way={pop} tone={{ ...NIGHT, accent: ["#b8ffe0", "#34d399"] }} />
    </>
  );
};

export const byHand: Scene[] = [
  {
    id: "by-hand",
    at: 0,
    View,
    cues: (): Cue[] => [
      ...LAND.flatMap((a, i): Cue[] => (a < 0 ? [] : [{ at: a, sound: "thud", event: `message ${i + 1} lands on the tower`, gain: -1 }, { at: a, sound: "pop", event: "the chat rings", gain: -5, pan: i % 2 ? 0.2 : -0.2 }])),
      { at: T.pull - 2, to: T.pull + 24, sound: "whoosh", event: "the tower is pulled into a queue", gain: 0 },
      { at: T.run, sound: "impact", event: "the queue runs", gain: -5, duck: 1.5 },
      ...Array.from({ length: 13 }, (_, i): Cue => ({ at: Math.round(T.run + ((i + 0.6) * f(1)) / 2), sound: "key", event: "a command is run", gain: -2, pan: i % 2 ? 0.12 : -0.12 })),
      { at: T.back - 2, to: T.back + 24, sound: "whoosh", event: "the queue stands up as a chat", gain: -2 },
      ...Array.from({ length: CHAT }, (_, i): Cue => ({ at: Math.round(T.back + THANKS[i] + 13), sound: i > 2 ? "pop" : "chime", event: "a player says thanks", gain: -8, pan: i % 2 ? 0.25 : -0.25 })),
      { at: T.end - 8, to: T.end + 6, sound: "whoosh", event: "the chat drops away", gain: -5 },
      ...[0, 1, 2, 3].map((i): Cue => ({ at: T.end + i * 2 + 1, sound: "pop", event: "the lines of the last card", gain: -5 })),
      { at: T.end, sound: "logo", event: "the name", gain: -3, duck: 2 },
    ],
  },
];
