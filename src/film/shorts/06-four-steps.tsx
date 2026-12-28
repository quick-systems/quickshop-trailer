import { f, shortOf } from "../brand/kit";
import { openingOf } from "../brand/open";
import { Config, Connect, Plugins } from "../brand/setup";
import { stageOf } from "../brand/stage";
import { Command, Field, ItemArt, Panel, Says, Tag } from "../brand/ui";
import { clamp01, decay, go, pop, typed } from "../kit/ease";

// Four steps, each one a slab that comes to the front while the ones done sink into the stairs behind it. The fifth picture is what they are for: the first sale.
const T = { name: 0.5, two: 8.9, jar: 9.7, key: 10.6, three: 24.7, tick: 26, four: 32.7, add: 33.3, run: 33.2, sale: 48.2 };
const near = (t: number, b: number) => clamp01(1.1 * decay(t, f(b), 40) + (t >= f(b) ? 0.35 : 0));
const COMMAND = ["lp user {player}", "parent add mvp"] as const;
const LONG = COMMAND.join(" ").length;
export const steps = stageOf({
  faces: { shop: { w: 868, h: 260, r: 40 }, folder: { w: 868, h: 246, r: 38 }, config: { w: 868, h: 290, r: 38 }, stripe: { w: 868, h: 220, r: 38 }, rank: { w: 868, h: 230, r: 40 }, command: { w: 868, h: 220, r: 36 }, says: { w: 868, h: 230, r: 24 }, tag: { w: 420, h: 96, r: 16, d: 0.06 } },
  ground: { a: [1, 1, 1], b: [1, 2, 1], c: [1, 3, 1], d: [1, 4, 1] },
  players: { steve: "Steve" },
  draw: (t) => ({
    shop: <Panel r={40} hot={near(t, T.name)}><Field label="Shop name" style={{ left: 44, right: 44, top: 46 }} hot={1}>{typed(t, f(T.name), "Blockhaven", 1) || "\u00a0"}</Field></Panel>,
    folder: <Plugins on={t >= f(T.jar)} hot={near(t, T.jar)} />,
    config: <Config id={go(t, f(T.key), 14, (x) => x)} api={go(t, f(T.key + 1), 14, (x) => x)} hot={near(t, T.key)} />,
    stripe: <Connect p={pop(t, f(T.tick), 14)} hot={near(t, T.tick)} />,
    rank: (
      <Panel r={40} hot={near(t, T.add)}>
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", gap: 36, padding: "0 46px 0 40px", fontSize: 66, fontWeight: 610, letterSpacing: "-0.04em", whiteSpace: "nowrap" }}>
          <ItemArt id="mvp-rank" h={156} />
          <span data-read="ui" style={{ flex: 1 }}>MVP rank</span>
          <span data-read="ui">$9.99</span>
        </div>
      </Panel>
    ),
    command: <Command rows={COMMAND} n={go(t, f(T.run), 6, (x) => x) * LONG} caret hot={0.7} />,
    says: <Says />,
    tag: <Tag p={go(t, f(T.sale + 0.6), 7)} />,
  }),
  things: {
    shop: { keys: [[0, { x: 506, y: 920 }], [T.two - 0.5, { y: -400, z: -9, rx: -50 }, { long: 18 }]], on: [-1, T.two + 1], shine: [0.5, 4] },
    folder: { keys: [[0, { x: 506, y: 2100, z: 2, rx: 40 }], [T.two - 0.5, { y: 855, z: 0, rx: 0 }, { long: 18 }], [T.three - 0.5, { y: -400, z: -9, rx: -50 }, { long: 18 }]], on: [T.two - 0.6, T.three + 1], shine: [T.jar] },
    config: { keys: [[0, { x: 506, y: 2400, z: 2, rx: 40 }], [T.two - 0.45, { y: 1141, z: 0, rx: 0 }, { long: 18 }], [T.three - 0.5, { y: -400, z: -9, rx: -50 }, { long: 18 }]], on: [T.two - 0.4, T.three + 1], shine: [T.key + 1] },
    stripe: { keys: [[0, { x: 506, y: 2100, z: 2, rx: 40 }], [T.three - 0.5, { y: 920, z: 0, rx: 0 }, { long: 18 }], [T.four - 0.5, { y: -400, z: -9, rx: -50 }, { long: 18 }]], on: [T.three - 0.6, T.four + 1], shine: [T.tick] },
    rank: { keys: [[0, { x: 506, y: 2100, z: 2, rx: 40 }], [T.four - 0.5, { y: 860, z: 0, rx: 0 }, { long: 18 }], [T.sale - 0.6, { y: -400, z: -9, rx: -50 }, { long: 18 }]], on: [T.four - 0.6, T.sale + 1], shine: [T.add, 42] },
    command: { keys: [[0, { x: 506, y: 2300, z: 2, rx: 40 }], [T.four - 0.3, { y: 1106, z: 0, rx: 0 }, { long: 18 }], [T.sale - 0.6, { y: -400, z: -9, rx: -50 }, { long: 18 }]], on: [T.four - 0.4, T.sale + 1], shine: [T.run + 2] },
    says: { keys: [[0, { x: 506, y: 840, z: 6, rx: 60, s: 0.4 }], [T.sale + 0.1, { z: 0, rx: 0, s: 1 }, { pop: true, long: 12 }]], on: [T.sale + 0.1], shine: [T.sale + 1.4] },
    // The stairs grow by one with every step, and Steve comes up on them.
    a: { keys: [[0, { x: 200, y: 1900, z: 0.4, s: 1.5 }], [T.name, { y: 1600 }, { pop: true }]], sway: 3 },
    b: { keys: [[0, { x: 350, y: 2500, z: 0.4, s: 1.5 }], [T.jar, { y: 1500 }, { pop: true }]], sway: 3 },
    c: { keys: [[0, { x: 500, y: 2600, z: 0.4, s: 1.5 }], [T.tick, { y: 1420 }, { pop: true }]], sway: 3 },
    d: { keys: [[0, { x: 650, y: 2700, z: 0.4, s: 1.5 }], [T.add, { y: 1400 }, { pop: true }]], sway: 3 },
    steve: { keys: [[0, { x: -300, y: 1600, z: 0.4, s: 0.95, ry: 60 }], [T.sale - 0.8, { x: 650, y: 1400, ry: 0 }, { long: 16, lift: 1.6 }]], on: [T.sale - 0.8], cheer: [T.sale + 0.7] },
    tag: { keys: [[0, { x: 650, y: 1160, z: 0.6, s: 0.92 }]], on: [T.sale + 0.4], shine: [T.sale + 1] },
  },
  camera: [
    [0, { ax: 506, ay: 1080, x: -34, y: 120, yaw: 7, pitch: 3 }, { yaw: -0.07 }],
    [T.two - 0.5, { yaw: -8, pitch: 4 }, { yaw: 0.05, long: 22 }],
    [T.three - 0.5, { yaw: 7, pitch: 2 }, { yaw: -0.07, long: 22 }],
    [T.four - 0.5, { yaw: -7, pitch: 4 }, { yaw: 0.05, long: 22 }],
    [T.sale - 0.6, { yaw: 8, pitch: 3 }, { yaw: -0.07, long: 22 }],
  ],
  hits: [T.name, T.jar, T.tick, T.add, T.sale + 0.4],
  cues: [
    ...[0, 1, 2, 3, 4].map((i) => ({ at: T.name + i * 0.2, sound: "key" as const, event: "the name of the store", gain: -8 })),
    ...[T.two, T.three, T.four, T.sale].map((at) => ({ at: at - 0.5, to: at + 0.6, sound: "whoosh" as const, event: "the next step", gain: -4 })),
    { at: T.jar, sound: "thud", event: "the file lies in plugins/", gain: -4 },
    { at: T.key, to: T.key + 1, sound: "key", event: "the shop ID", gain: -6 },
    { at: T.key + 1, to: T.key + 2.4, sound: "key", event: "the API key", gain: -6 },
    { at: T.tick, sound: "chime", event: "Stripe is connected", gain: -4 },
    { at: T.add, sound: "pop", event: "the rank", gain: -4 },
    { at: T.run + 2, sound: "enter", event: "its command", gain: -5 },
    { at: T.sale + 0.5, sound: "rankup", event: "Steve has it", gain: -3, duck: 1.5 },
  ],
});

export const short06 = shortOf({
  id: "short-06-four-steps",
  theme: "concrete",
  hook: ["Open your store", "in four steps."],
  open: openingOf({
    window: [[0, { x: 506, y: 1164, ry: -4 }]],
    ground: { a: [1, 1, 1], b: [1, 2, 1], c: [1, 3, 1], d: [1, 4, 1] },
    things: {
      a: { keys: [[0, { x: 440, y: 1700, z: 2.6, s: 1.05 }], [2, { y: 1660 }, { pop: true }]], sway: 4 },
      b: { keys: [[0, { x: 548, y: 1610, z: 2.6, s: 1.05 }], [3, { y: 1570 }, { pop: true }]], sway: 4 },
      c: { keys: [[0, { x: 656, y: 1520, z: 2.6, s: 1.05 }], [4, { y: 1480 }, { pop: true }]], sway: 4 },
      d: { keys: [[0, { x: 764, y: 1430, z: 2.6, s: 1.05 }], [5, { y: 1400 }, { pop: true }]], sway: 4 },
    },
    camera: [[0, { ax: 506, ay: 1100, y: 140, x: -34, yaw: -13, pitch: 7 }, { yaw: 0.07 }]],
    cues: [2, 3, 4, 5].map((at) => ({ at, sound: "tick" as const, event: "a step", gain: -6 })),
  }),
  body: [
    {
      id: "four steps",
      ...steps,
      long: 65,
      way: { kind: "through", spot: { x: 700, y: 1350 }, solid: true },
      says: [
        { rows: ["1. Create", "the store."] },
        { rows: ["2. Add the plugin,", "paste your key."], size: 98, sub: "Java: Spigot, Paper, Folia, Velocity", at: T.two },
        { rows: ["3. Connect", "Stripe."], at: T.three },
        { rows: ["4. Add a rank", "and its command."], size: 98, at: T.four },
        { rows: ["Steve", "buys it."], sub: "The plugin runs the command.", at: T.sale },
      ],
    },
  ],
  out: { kind: "back", spot: { x: 506, y: 1040 } },
});
