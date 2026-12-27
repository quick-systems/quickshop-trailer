import { f, shortOf } from "../brand/kit";
import { openingOf } from "../brand/open";
import { SETUPS } from "../brand/setup";
import { stageOf } from "../brand/stage";
import { Command, Paid, Tag } from "../brand/ui";
import { decay, go } from "../kit/ease";

// An order in the middle of the night: nobody from the team is there, the plugin types the command itself, and it does not matter that the buyer has left.
const RAN = ["lp user Steve", "parent add mvp"] as const;
const LONG = RAN.join(" ").length;
const T = { paid: 0.6, run: 11.4, ran: 12.3, off: 23.2, back: 23.8 };
const night = stageOf({
  faces: { order: { w: 868, h: 196, r: 42 }, console: { w: 868, h: 220, r: 36 }, tag: { w: 420, h: 96, r: 16, d: 0.06 } },
  ground: { land: [3, 1, 2] },
  players: { steve: "Steve" },
  words: { clock: { text: "02:14", high: 250 } },
  draw: (t) => ({
    order: <Paid name="MVP rank" who="Steve" right="Paid" hot={0.4 + 0.6 * decay(t, f(T.paid), 30)} />,
    console: <Command rows={RAN} n={go(t, f(T.run), f(T.ran) - f(T.run), (x) => x) * LONG} caret hot={0.5 + 0.5 * decay(t, f(T.ran), 24)} />,
    tag: <Tag p={go(t, f(T.back), 8)} />,
  }),
  things: {
    clock: { keys: [[0, { x: 506, y: 900 }], [T.run - 1, { y: 220, z: -9, rx: -20 }, { long: 20 }]], on: [-1, T.run + 1], sway: 9 },
    order: { keys: [[0, { x: 506, y: 1180, z: 5, rx: 50 }], [0, { z: 0, rx: 0 }, { pop: true, long: 14 }], [T.run - 0.9, { y: 300, z: -8, rx: -50 }, { long: 18 }]], on: [-1, T.run + 1], shine: [T.paid] },
    console: { keys: [[0, { x: 506, y: 2100, rx: 40 }], [T.run - 1, { y: 850, rx: 0 }, { long: 16 }], [T.off - 0.2, { y: 300, z: -8, rx: -50 }, { long: 18 }]], on: [T.run - 1.1, T.off + 1.4], shine: [T.ran] },
    land: { keys: [[0, { x: 506, y: 1560, z: 0, s: 1.35 }]], sway: 9, light: [[0, 0.32], [T.back, 1]] },
    steve: { keys: [[0, { x: 506, y: 1560, z: 0.2, s: 1.7, ry: 70 }], [T.back - 0.5, { y: 1560, ry: 0, s: 1.7 }, { long: 12 }]], on: [T.back - 0.4], cheer: [T.back + 0.6] },
    tag: { keys: [[0, { x: 506, y: 1140, z: 0.4 }]], on: [T.back - 0.4], shine: [T.back] },
  },
  camera: [
    [0, { ax: 506, ay: 1060, x: -34, y: 110, yaw: -8, pitch: 3 }, { yaw: 0.06 }],
    [T.run - 0.8, { yaw: 8, pitch: 5 }, { yaw: -0.06, long: 24 }],
    [T.off - 0.6, { yaw: -7, pitch: 3 }, { yaw: 0.06, long: 24 }],
  ],
  hits: [T.paid, T.ran, T.back],
  cues: [
    { at: T.paid, sound: "chime", event: "an order in the night", gain: -3 },
    { at: T.run - 1, to: T.run, sound: "whoosh", event: "on to the server", gain: -6 },
    ...Array.from({ length: 7 }, (_, i) => ({ at: T.run + i * 0.14, sound: "key" as const, event: "the command types itself", gain: -9 })),
    { at: T.ran, sound: "enter", event: "the command runs", gain: -3 },
    { at: T.back, sound: "rankup", event: "Steve is back and has the rank", gain: -3, duck: 1.5 },
  ],
});

export const short02 = shortOf({
  id: "short-02-by-hand",
  hook: ["Still giving out", "ranks by hand?"],
  open: openingOf({
    window: [[0, { x: 506, y: 1164, ry: 8 }]],
    players: { steve: "Steve" },
    ground: { land: [2, 1, 1] },
    things: { land: { keys: [[0, { x: 800, y: 1690, z: 2.4, s: 1.1 }]], sway: 6 }, steve: { keys: [[0, { x: 800, y: 1690, z: 2.4, s: 1.35, ry: -14 }]], sway: 8, cheer: [2, 7] } },
    camera: [[0, { ax: 506, ay: 1100, y: 140, x: -34, yaw: -12, pitch: 2 }, { yaw: 0.06 }]],
    cues: [{ at: 2, sound: "pop", event: "Steve waves for his rank", gain: -8 }],
  }),
  body: [
    {
      id: "at night",
      ...night,
      long: 34,
      way: { kind: "crane", dir: 1 },
      says: [{ rows: ["Paid at 02:14.", "No admin online."] }, { rows: ["The plugin runs", "the command."], at: T.run - 0.6 }, { rows: ["Works even if", "Steve is offline."], at: T.off }],
    },
  ],
  setup: { ...SETUPS[2], way: { kind: "whip", dir: 1 } },
  out: { kind: "fall" },
});
