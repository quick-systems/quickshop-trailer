import type { Product } from "../core/store";
import { f, shortOf } from "../brand/kit";
import { openingOf, ranks } from "../brand/open";
import { SETUPS } from "../brand/setup";
import { stageOf } from "../brand/stage";
import { Command, Paid, Panel, Tag } from "../brand/ui";
import { decay, go, SETTLE } from "../kit/ease";

// The command says how long. Steve buys, VIP stands before his name, the leaves of a calendar go by, and on the last one it is gone.
const COMMAND = ["lp user {player} parent", "addtemp vip 30d"] as const;
const LONG = COMMAND.join(" ").length;
const T = { type: 0.3, buy: 14, on: 14.4, run: 23, over: 27.4 };
const Leaf: React.FC<{ day: number }> = ({ day }) => (
  <Panel r={36} bg="#141019" hot={0.5}>
    <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 84, background: "linear-gradient(180deg, #9333ea, #6b21a8)", borderRadius: "36px 36px 0 0", display: "grid", placeItems: "center", fontSize: 46, fontWeight: 600, letterSpacing: "-0.03em" }}>Day</div>
    <div style={{ position: "absolute", left: 0, right: 0, top: 84, bottom: 0, display: "grid", placeItems: "center", fontSize: 170, fontWeight: 650, letterSpacing: "-0.06em", fontVariantNumeric: "tabular-nums" }}>{day}</div>
  </Panel>
);
const month = stageOf({
  faces: { command: { w: 868, h: 220, r: 36 }, order: { w: 868, h: 196, r: 42 }, leaf: { w: 320, h: 330, r: 36 }, tag: { w: 420, h: 96, r: 16, d: 0.06 } },
  items: { gem: "vip-rank" },
  ground: { land: [4, 1, 2] },
  players: { steve: "Steve" },
  draw: (t) => ({
    command: <Command rows={COMMAND} n={go(t, f(T.type), 16, (x) => x) * LONG} caret hot={0.7} />,
    order: <Paid item="vip-rank" name="VIP rank" who="Steve" right="$4.99" hot={0.3 + 0.7 * decay(t, f(T.buy), 30)} />,
    leaf: <Leaf day={1 + Math.round(29 * go(t, f(T.run), f(T.over) - f(T.run), SETTLE))} />,
    tag: <Tag rank="VIP" p={go(t, f(T.on), 7) * (1 - go(t, f(T.over), 8))} />,
  }),
  things: {
    command: { keys: [[0, { x: 506, y: 870 }], [T.buy - 0.5, { y: 260, z: -9, rx: -50 }, { long: 18 }]], on: [-1, T.buy + 1], shine: [T.type + 1.6] },
    gem: { keys: [[0, { x: 506, y: 1180, z: 0.6, s: 2.4 }], [T.buy - 0.4, { x: 800, y: 1080, z: 1, s: 1.1 }, { long: 18 }], [T.over, { s: 0.01 }, { long: 8 }]], on: [-1, T.over + 1], sway: 42, float: 0.12 },
    order: { keys: [[0, { x: 506, y: 830, z: 6, rx: 50, s: 0.5 }], [T.buy - 0.2, { z: 0, rx: 0, s: 1 }, { pop: true, long: 14 }], [T.over - 0.4, { y: 260, z: -9, rx: -50 }, { long: 18 }]], on: [T.buy - 0.2, T.over + 1], shine: [T.buy + 0.6] },
    land: { keys: [[0, { x: 506, y: 1580, s: 1.3 }]], sway: 7 },
    steve: { keys: [[0, { x: 330, y: 2300, z: 0.1, s: 1.5 }], [T.buy - 0.5, { y: 1580 }, { long: 18 }]], on: [T.buy - 0.6], cheer: [T.on + 0.2], sway: 6 },
    tag: { keys: [[0, { x: 330, y: 2000, z: 0.3 }], [T.buy - 0.5, { y: 1222 }, { long: 18 }]], on: [T.buy - 0.6], shine: [T.on, T.over] },
    leaf: { keys: [[0, { x: 740, y: 2300, z: 0.4, ry: -12 }], [T.buy - 0.2, { y: 1330 }, { long: 18 }], [T.over - 0.4, { y: 1000, x: 750, s: 1.15, ry: 0 }, { long: 20 }]], on: [T.buy - 0.3], shine: [T.over] },
  },
  camera: [
    [0, { ax: 506, ay: 1080, x: -34, y: 120, yaw: -8, pitch: 4 }, { yaw: 0.05 }],
    [T.buy - 0.5, { yaw: 8, pitch: 4 }, { yaw: -0.06, long: 24 }],
    [T.over - 0.5, { yaw: -7, pitch: 3 }, { yaw: 0.06, long: 24 }],
  ],
  hits: [T.type + 1.6, T.on, T.over],
  cues: [
    ...Array.from({ length: 9 }, (_, i) => ({ at: T.type + i * 0.14, sound: "key" as const, event: "the command", gain: -9 })),
    { at: T.type + 1.4, sound: "enter", event: "it is set", gain: -4 },
    { at: T.buy, sound: "chime", event: "Steve buys VIP", gain: -3 },
    { at: T.on, sound: "rankup", event: "he has it", gain: -4 },
    ...Array.from({ length: 8 }, (_, i) => ({ at: T.run + 0.4 + i * 0.44, sound: "tick" as const, event: "the days go by", gain: -7 })),
    { at: T.over, sound: "impact", event: "the last day", gain: -3 },
  ],
});
const vip = (list: Product[]) => ranks(list).map((p, i, all) => (i === 0 ? all[1] : i === 1 ? all[0] : p));

export const short16 = shortOf({
  id: "short-16-thirty-days",
  hook: ["Sell VIP", "for 30 days."],
  open: openingOf({
    products: vip,
    window: [[0, { x: 506, y: 1164, ry: 6 }]],
    faces: { leaf: { w: 320, h: 330, r: 36 } },
    draw: () => ({ leaf: <Leaf day={30} /> }),
    items: { gem: "vip-rank" },
    things: { leaf: { keys: [[0, { x: 770, y: 1640, z: 1.8, ry: -8 }], [6, { z: 2.6 }, { pop: true, long: 20 }]], sway: 12, float: 0.1, shine: [1.5, 6] }, gem: { keys: [[0, { x: 370, y: 1660, z: 2, s: 1.8 }]], sway: 40, float: 0.12 } },
    camera: [[0, { ax: 506, ay: 1100, y: 140, x: -34, yaw: -14, pitch: 5 }, { yaw: 0.07 }]],
  }),
  body: [
    {
      id: "thirty days",
      ...month,
      long: 38,
      way: { kind: "crane", dir: 1 },
      says: [{ rows: ["Set the command", "once."], sub: "Needs LuckPerms." }, { rows: ["Steve", "buys VIP."], sub: "The plugin runs the command.", at: T.buy - 0.4 }, { rows: ["30 days later", "it is gone."], at: T.over - 0.2 }],
    },
  ],
  setup: { ...SETUPS[3], way: { kind: "whip", dir: 1 } },
  out: { kind: "crane", dir: 1 },
});
