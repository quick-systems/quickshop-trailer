import { f, shortOf } from "../brand/kit";
import { openingOf } from "../brand/open";
import { SETUPS } from "../brand/setup";
import { stageOf } from "../brand/stage";
import { Command, GREEN, Mark, Paid, Panel, Tick } from "../brand/ui";
import { decay, pop } from "../kit/ease";

// Three servers stand in a row. The order goes over Lobby and BedWars and comes down only on SkyBlock, where it was bought.
const T = { paid: 0.6, fly: 10.2, land: 12, jar: 24.1 };
const SERVERS = ["Lobby", "SkyBlock", "BedWars"] as const;
const Plate: React.FC<{ name: string; hot: number; tick: number; jar: number }> = ({ name, hot, tick, jar }) => (
  <Panel r={28} hot={hot}>
    <div style={{ position: "absolute", left: 0, right: 0, top: 22, textAlign: "center", fontSize: 50, fontWeight: 610, letterSpacing: "-0.045em" }}><span data-read="ui">{name}</span></div>
    <div style={{ position: "absolute", left: 0, right: 0, top: 100, display: "grid", placeItems: "center" }}>
      {jar > 0 ? <span style={{ transform: `scale(${jar.toFixed(3)})` }}><Mark size={150} /></span> : tick > 0 ? <Tick size={64} p={tick} /> : <span style={{ width: 52, height: 8, marginTop: 28, borderRadius: 4, background: "rgba(255,255,255,.2)" }} />}
    </div>
  </Panel>
);
export const network = stageOf({
  faces: { order: { w: 868, h: 196, r: 42 }, command: { w: 868, h: 150, r: 36 }, p0: { w: 280, h: 186, r: 28 }, p1: { w: 280, h: 186, r: 28 }, p2: { w: 280, h: 186, r: 28 } },
  items: { gem: "mvp-rank" },
  ground: { g0: [2, 2, 2], g1: [2, 2, 2], g2: [2, 2, 2] },
  players: { steve: "Steve" },
  draw: (t) => ({
    order: <Paid name="MVP rank" who="Steve" right={t < f(T.land) ? "Paid" : "Delivered"} tone={GREEN} hot={0.4 + 0.6 * decay(t, f(T.paid), 30)} />,
    command: <Command rows={["lp user Steve parent add mvp"]} size={42} hot={0.7} />,
    ...Object.fromEntries(SERVERS.map((name, i) => [`p${i}`, <Plate key={name} name={name} hot={i === 1 ? 0.35 + 0.65 * decay(t, f(T.land), 40) : 0.1 + 0.8 * decay(t, f(T.jar + 0.5 + i * 0.5), 24)} tick={i === 1 ? pop(t, f(T.land), 14) : 0} jar={pop(t, f(T.jar + 0.5 + i * 0.5), 14)} />])),
  }),
  things: {
    order: { keys: [[0, { x: 506, y: 830, z: 6, rx: 50 }], [0, { z: 0, rx: 0 }, { pop: true, long: 14 }], [T.fly - 0.4, { y: 300, z: -8, rx: -50 }, { long: 18 }]], on: [-1, T.fly + 1], shine: [T.paid] },
    command: { keys: [[0, { x: 506, y: 830, z: 6, rx: 50, s: 0.5 }], [T.fly + 0.2, { z: 0, rx: 0, s: 1 }, { pop: true, long: 14 }], [T.jar - 0.5, { y: 300, z: -8, rx: -50 }, { long: 18 }]], on: [T.fly + 0.2, T.jar + 1], shine: [T.land] },
    gem: { keys: [[0, { x: 200, y: 1060, z: 1, s: 1.7 }], [T.fly, { x: 820, y: 1020, z: 1 }, { long: 14, lift: 0.8 }], [T.fly + 1, { x: 506, y: 1090, z: 0.4, s: 1.6 }, { long: 14, lift: 0.8 }], [T.land + 1.5, { x: 640, y: 1130, z: 1.4, s: 1 }, { long: 18 }], [T.jar - 0.4, { s: 0.01 }]], on: [-1, T.jar + 0.5], sway: 40, float: 0.08 },
    ...Object.fromEntries([0, 1, 2].flatMap((i) => [
      [`g${i}`, { keys: [[0, { x: 200 + i * 306, y: 1330, z: -0.4, s: 1.12 }]], sway: 7, light: i === 1 ? [[0, 1]] : [[0, 1], [T.land, 0.35], [T.jar, 1]] }],
      [`p${i}`, { keys: [[0, { x: 200 + i * 306, y: 1500, z: 1.4, s: 0.92 }]], shine: [T.paid + i * 0.5, T.jar + 0.5 + i * 0.5], light: i === 1 ? [[0, 1]] : [[0, 1], [T.land, 0.74], [T.jar - 0.5, 1]] }],
    ])),
    steve: { keys: [[0, { x: 506, y: 1330, z: -0.2, s: 0.95 }]], cheer: [T.paid, T.land + 0.3], sway: 6 },
  },
  camera: [
    [0, { ax: 506, ay: 1080, x: -34, y: 120, yaw: -8, pitch: 6 }, { yaw: 0.06 }],
    [T.fly - 0.4, { yaw: 8, pitch: 8 }, { yaw: -0.06, long: 24 }],
    [T.jar - 0.6, { yaw: -7, pitch: 6, ay: 1270, y: 160, dist: 16 }, { yaw: 0.05, long: 18 }],
  ],
  hits: [T.paid, T.land, T.jar + 0.6],
  cues: [
    { at: T.paid, sound: "chime", event: "an order for SkyBlock", gain: -3 },
    { at: T.fly, to: T.land, sound: "whoosh", event: "it passes the other servers", gain: -3 },
    { at: T.land, sound: "rankup", event: "it runs on SkyBlock", gain: -3, duck: 1.5 },
    ...[0, 1, 2].map((i) => ({ at: T.jar + 0.5 + i * 0.5, sound: "thud" as const, event: "the plugin on a server", gain: -6 })),
  ],
});

export const short10 = shortOf({
  id: "short-10-network",
  hook: ["One store for", "your network."],
  open: openingOf({
    window: [[0, { x: 506, y: 1164, rx: -5 }]],
    ground: { a: [2, 1, 2], b: [2, 1, 2], c: [2, 1, 2] },
    things: {
      a: { keys: [[0, { x: 230, y: 1600, z: 1.8, s: 0.95 }]], spin: 0.35, float: 0.1 },
      b: { keys: [[0, { x: 520, y: 1640, z: 2.4, s: 0.95 }]], spin: 0.35, float: 0.12 },
      c: { keys: [[0, { x: 810, y: 1600, z: 1.8, s: 0.95 }]], spin: 0.35, float: 0.14 },
    },
    camera: [[0, { ax: 506, ay: 1100, y: 140, x: -34, yaw: 5, pitch: 12 }, { yaw: -0.08 }]],
  }),
  body: [
    {
      id: "three servers",
      ...network,
      long: 38,
      way: { kind: "crane", dir: 1 },
      says: [{ rows: ["Steve buys", "on SkyBlock."] }, { rows: ["It runs only", "on SkyBlock."], at: T.fly }, { rows: ["The plugin goes", "on every server."], sub: "Several servers need Pro or Network.", at: T.jar }],
    },
  ],
  setup: { ...SETUPS[3], way: { kind: "whip", dir: 1 } },
  out: { kind: "whip", dir: 1 },
});
