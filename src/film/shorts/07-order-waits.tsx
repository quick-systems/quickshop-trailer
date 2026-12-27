import { f, shortOf } from "../brand/kit";
import { openingOf } from "../brand/open";
import { SETUPS } from "../brand/setup";
import { stageOf } from "../brand/stage";
import { Paid, Says, Tag } from "../brand/ui";
import { decay, go } from "../kit/ease";

// The ground of the game is dark while the server is off. The order stands over it and waits; when the light comes back it goes down, once.
const T = { paid: 0.6, up: 12, give: 13 };
const wait = stageOf({
  faces: { order: { w: 868, h: 196, r: 42 }, says: { w: 868, h: 230, r: 24 }, tag: { w: 420, h: 96, r: 16, d: 0.06 } },
  items: { gem: "mvp-rank" },
  ground: { land: [5, 2, 3], hill: [2, 1, 2] },
  players: { steve: "Steve" },
  draw: (t) => ({
    order: <Paid name="MVP rank" who="Steve" right="Waiting" tone="#d8b4fe" hot={0.4 + 0.5 * decay(t, f(T.paid), 30) + 0.3 * Math.max(0, Math.sin(t * 0.12)) * (t < f(T.up) ? 1 : 0)} />,
    says: <Says />,
    tag: <Tag p={go(t, f(T.give + 0.3), 7)} />,
  }),
  things: {
    order: { keys: [[0, { x: 506, y: 850, z: 6, rx: 50 }], [0, { z: 0, rx: 0 }, { pop: true, long: 14 }], [T.give - 0.6, { y: 300, z: -8, rx: -50 }, { long: 18 }]], on: [-1, T.give + 1], shine: [T.paid, 7] },
    gem: { keys: [[0, { x: 506, y: 1130, z: 0.6, s: 2 }], [T.give - 0.4, { x: 790, y: 1240, z: 1.4, s: 1.3 }, { long: 16, arc: 1 }]], sway: 44, float: 0.16 },
    land: { keys: [[0, { x: 506, y: 1560, z: 0, s: 1.35 }]], sway: 9, light: [[0, 0.1], [T.up, 1]] },
    hill: { keys: [[0, { x: 506, y: 1452, z: 0, s: 1.35 }]], sway: 9, light: [[0, 0.1], [T.up, 1]] },
    steve: { keys: [[0, { x: 506, y: 1452, z: 0.2, s: 1.4, ry: 160 }], [T.up + 0.2, { ry: 0 }, { long: 14 }]], on: [T.up + 0.2], cheer: [T.give + 0.6] },
    tag: { keys: [[0, { x: 506, y: 1106, z: 0.5, s: 0.95 }]], on: [T.up + 0.4], shine: [T.give + 1] },
    says: { keys: [[0, { x: 506, y: 836, z: 6, rx: 60, s: 0.4 }], [T.up + 0.1, { z: 0, rx: 0, s: 1 }, { pop: true, long: 12 }]], on: [T.up + 0.1], shine: [T.give + 0.6] },
  },
  camera: [
    [0, { ax: 506, ay: 1080, x: -34, y: 120, yaw: -9, pitch: 6 }, { yaw: 0.07 }],
    [T.up - 0.6, { yaw: 9, pitch: 4 }, { yaw: -0.06, long: 26 }],
  ],
  hits: [T.paid, T.up, T.give],
  cues: [
    { at: T.paid, sound: "chime", event: "paid", gain: -4 },
    { at: 4, sound: "tick", event: "it waits", gain: -9 },
    { at: 7, sound: "tick", event: "it waits", gain: -9 },
    { at: T.up - 0.6, to: T.up, sound: "swell", event: "the server comes back", gain: -4 },
    { at: T.up, sound: "impact", event: "the light is on", gain: -2 },
    { at: T.give, sound: "rankup", event: "delivered", gain: -3, duck: 1.5 },
  ],
});

export const short07 = shortOf({
  id: "short-07-order-waits",
  hook: ["Server restarting?", "The order waits."],
  size: 100,
  open: openingOf({
    window: [[0, { x: 506, y: 1164, ry: 5 }]],
    ground: { land: [2, 1, 2] },
    things: { land: { keys: [[0, { x: 790, y: 1530, z: 2.4, s: 1.3 }]], spin: 0.5, float: 0.1, light: [[0, 1], [2, 0.12], [8, 1]] } },
    camera: [[0, { ax: 506, ay: 1100, y: 140, x: -34, yaw: 10, pitch: 8 }, { yaw: -0.07 }]],
    cues: [{ at: 2, sound: "toggle", event: "the server goes off", gain: -5 }],
  }),
  body: [
    {
      id: "waiting",
      ...wait,
      long: 26,
      way: { kind: "crane", dir: 1 },
      says: [{ rows: ["Paid while the", "server is off."] }, { rows: ["Server is back.", "Delivered once."], at: T.up }],
    },
  ],
  setup: { ...SETUPS[3], way: { kind: "whip", dir: 1 } },
  out: { kind: "crane", dir: 1 },
});
