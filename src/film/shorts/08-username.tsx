import { f, shortOf } from "../brand/kit";
import { openingOf } from "../brand/open";
import { SETUPS } from "../brand/setup";
import { Checkout } from "../brand/shop";
import { stageOf } from "../brand/stage";
import { Tag } from "../brand/ui";
import { decay, go } from "../kit/ease";

// One field is all a player fills in. The rank then goes along a row of players and stops at the one whose name was typed.
const T = { type: 1, pay: 10.6, row: 12.4, give: 14.4 };
const name = stageOf({
  faces: { form: { w: 868, h: 720, r: 34 }, alex: { w: 250, h: 90, r: 16, d: 0.06 }, kai: { w: 220, h: 90, r: 16, d: 0.06 }, tag: { w: 420, h: 96, r: 16, d: 0.06 } },
  items: { gem: "mvp-rank" },
  players: { one: "Alex", two: "Steve", three: "Kai" },
  ground: { land: [7, 1, 2] },
  draw: (t) => ({
    form: <Checkout w={868} h={720} name={"Steve".slice(0, Math.max(0, Math.floor((t - f(T.type)) / 6)))} press={decay(t, f(T.pay), 10)} hot />,
    alex: <Tag name="Alex" rank="" />,
    kai: <Tag name="Kai" rank="" />,
    tag: <Tag p={go(t, f(T.give), 7)} />,
  }),
  things: {
    form: { keys: [[0, { x: 506, y: 1090 }], [T.pay + 0.5, { y: 0, z: -14, rx: -50 }, { long: 20 }]], on: [-1, T.row + 1], shine: [0.6, T.pay] },
    gem: { keys: [[0, { x: 850, y: 1520, z: 2, s: 1.7 }], [T.row - 1, { x: 190, y: 930, z: 1, s: 1.8 }, { long: 18, arc: 2 }], [T.row + 0.6, { x: 500, y: 900, z: 1, s: 2 }, { long: 22 }]], sway: 40, float: 0.1 },
    land: { keys: [[0, { x: 506, y: 2300, z: 0, s: 1.4 }], [T.row - 1, { y: 1560 }, { long: 20 }]], on: [T.row - 1.1] },
    one: { keys: [[0, { x: 200, y: 2300, z: 0, s: 1.45, ry: 14 }], [T.row - 1, { y: 1560 }, { long: 20 }]], on: [T.row - 1.1], sway: 6, light: [[0, 1], [T.give, 0.45]] },
    two: { keys: [[0, { x: 506, y: 2300, z: 0.4, s: 1.5 }], [T.row - 1, { y: 1560 }, { long: 20 }], [T.give, { z: 1.2 }, { pop: true }]], on: [T.row - 1.1], sway: 6, cheer: [T.give + 0.3, T.give + 6] },
    three: { keys: [[0, { x: 812, y: 2300, z: 0, s: 1.45, ry: -14 }], [T.row - 1, { y: 1560 }, { long: 20 }]], on: [T.row - 1.1], sway: 6, light: [[0, 1], [T.give, 0.45]] },
    alex: { keys: [[0, { x: 180, y: 2000, z: 0 }], [T.row - 1, { y: 1206 }, { long: 20 }]], on: [T.row - 1.1] },
    kai: { keys: [[0, { x: 832, y: 2000, z: 0 }], [T.row - 1, { y: 1206 }, { long: 20 }]], on: [T.row - 1.1] },
    tag: { keys: [[0, { x: 506, y: 2000, z: 0.4 }], [T.row - 1, { y: 1090 }, { long: 20 }]], on: [T.row - 1.1], shine: [T.give] },
  },
  camera: [
    [0, { ax: 506, ay: 1090, x: -34, y: 130, yaw: -7, pitch: 3 }, { yaw: 0.06 }],
    [T.row - 1, { yaw: 9, pitch: 4 }, { yaw: -0.06, long: 24 }],
  ],
  hits: [T.type, T.pay, T.give],
  cues: [
    ...[0, 1, 2, 3, 4].map((i) => ({ at: T.type + 0.4 + i * 0.47, sound: "key" as const, event: "a letter of the name", gain: -6 })),
    { at: T.pay, sound: "click", event: "Continue to payment", gain: -1 },
    { at: T.row - 1, to: T.row + 0.6, sound: "whoosh", event: "on to the players", gain: -4 },
    { at: T.give, sound: "rankup", event: "the rank goes to the name", gain: -3, duck: 1.5 },
  ],
});

export const short08 = shortOf({
  id: "short-08-username",
  hook: ["Players need", "only a username."],
  open: openingOf({
    players: { one: "Alex", two: "Steve", three: "Kai" },
    things: {
      one: { keys: [[0, { x: 420, y: 1780, z: 2.6, s: 1.3, ry: 10 }]], sway: 9 },
      two: { keys: [[0, { x: 640, y: 1790, z: 3, s: 1.4 }]], sway: 7, cheer: [6.4] },
      three: { keys: [[0, { x: 860, y: 1780, z: 2.6, s: 1.3, ry: -12 }]], sway: 9 },
    },
    camera: [[0, { ax: 506, ay: 1100, y: 140, x: -34, yaw: -10, pitch: -2 }, { yaw: 0.07 }]],
  }),
  body: [
    {
      id: "the name",
      ...name,
      long: 26,
      way: { kind: "through", spot: { x: 700, y: 1350 }, solid: true },
      says: [{ rows: ["No account.", "Just a name."], sub: "Java Edition names." }, { rows: ["The rank goes", "to that name."], at: T.row - 0.4 }],
    },
  ],
  setup: { ...SETUPS[1], way: { kind: "whip", dir: 1 } },
  out: { kind: "fall" },
});
