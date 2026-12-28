import { shortOf, f } from "../brand/kit";
import { openingOf } from "../brand/open";
import { setup } from "../brand/setup";
import { Checkout } from "../brand/shop";
import { stageOf } from "../brand/stage";
import { Account, Says, Tag } from "../brand/ui";
import { clamp01, decay, go } from "../kit/ease";

// One sale from end to end: the name and the button, the chat and the rank in the game, the money on the owner's account.
const T = { type: 0.8, pay: 7, game: 8.15, land: 8.7, till: 19.4, sum: 20.6 };
export const chain = stageOf({
  faces: {
    form: { w: 868, h: 720, r: 34 },
    says: { w: 868, h: 230, r: 24 },
    tag: { w: 420, h: 96, r: 16, d: 0.06 },
    till: { w: 868, h: 440, r: 48 },
  },
  items: { gem: "mvp-rank" },
  players: { steve: "Steve" },
  draw: (t) => ({
    form: <Checkout w={868} h={720} name={"Steve".slice(0, Math.max(0, Math.floor((t - f(T.type)) / 5)))} press={decay(t, f(T.pay), 10)} hot />,
    says: <Says />,
    tag: <Tag p={go(t, f(T.land), 6)} read={t < f(T.till)} />,
    till: <Account sum="$9.49" note="$9.99 − 5%" hot={0.6 + 0.4 * clamp01(decay(t, f(T.sum), 30))} />,
  }),
  things: {
    form: { keys: [[0, { x: 506, y: 1090 }], [T.pay + 0.5, { y: -700, z: -14, rx: -50 }, { long: 20 }]], on: [-1, T.game + 1], shine: [0.6, T.pay] },
    gem: { keys: [[0, { x: 860, y: 1400, z: 3, s: 1.5 }], [T.pay, { x: 506, y: 1080, z: 5, s: 2.4 }, { long: 12 }], [T.game - 0.5, { x: 506, y: 1300, z: 0, s: 0.9 }, { long: 20, arc: 2 }], [T.land + 0.4, { x: 800, y: 1220, z: 0.8, s: 1.3 }, { pop: true }], [T.till - 0.6, { x: 850, y: 1290, z: 1, s: 1.2 }]], sway: 38, float: 0.08 },
    steve: { keys: [[0, { x: 506, y: 2900, z: -1, s: 2.2 }], [T.game - 0.7, { y: 1580, s: 2.15 }, { long: 22 }], [T.till - 0.8, { x: 506, y: 1640, z: -0.6, s: 1.7 }, { long: 22 }]], on: [T.game - 1], cheer: [T.land, T.land + 5, T.sum + 1], sway: 4 },
    tag: { keys: [[0, { x: 506, y: 2300, z: 1 }], [T.game - 0.7, { y: 1068, z: 0 }, { long: 22 }], [T.till - 0.8, { y: 1236, s: 0.86 }, { long: 22 }]], on: [T.game - 1], shine: [T.land] },
    says: { keys: [[0, { x: 506, y: 820, z: 6, rx: 60, s: 0.4 }], [T.game + 0.2, { z: 0, rx: 0, s: 1 }, { pop: true, long: 12 }], [T.till - 0.8, { y: 200, z: -8, rx: -40 }, { long: 18 }]], on: [T.game + 0.2, T.till + 1], shine: [T.land + 1] },
    till: { keys: [[0, { x: 506, y: 200, z: 6, rx: 50 }], [T.till - 0.4, { y: 940, z: 0, rx: 0 }, { long: 20 }]], on: [T.till - 0.5], shine: [T.sum, T.sum + 5] },
  },
  camera: [
    [0, { ax: 506, ay: 1090, x: -34, y: 130, yaw: 7, pitch: 2 }, { yaw: -0.07 }],
    [T.game - 0.6, { ay: 1150, y: 190, yaw: -8, pitch: 2 }, { yaw: 0.07, long: 22 }],
    [T.till - 0.6, { ay: 1050, y: 90, yaw: 8, pitch: 4 }, { yaw: -0.07, long: 22 }],
  ],
  hits: [T.pay, T.land, T.sum],
  cues: [
    ...[0, 1, 2, 3, 4].map((i) => ({ at: T.type + i * 0.4, sound: "key" as const, event: "a letter of the name", gain: -7 })),
    { at: T.pay, sound: "click", event: "Continue to payment", gain: -1 },
    { at: T.pay + 0.6, sound: "chime", event: "paid", gain: -4 },
    { at: T.pay + 0.8, to: T.land, sound: "whoosh", event: "the rank goes to the game", gain: -3 },
    { at: T.land, sound: "rankup", event: "Steve has the rank", gain: -3, duck: 1.5 },
    { at: T.till - 0.6, to: T.sum, sound: "whoosh", event: "on to the money", gain: -5 },
    { at: T.sum, sound: "chime", event: "the money is on the account", gain: -3 },
  ],
});

export const store = openingOf({
  items: { gem: "mvp-rank" },
  things: { gem: { keys: [[0, { x: 830, y: 1560, z: 2.2, s: 2.5 }], [6, { y: 1540, z: 3.4, s: 2.8 }, { pop: true, long: 20 }]], sway: 42, float: 0.12 } },
});

export const short01 = shortOf({
  id: "short-01-flagship",
  theme: "daylight",
  hook: ["Sell ranks", "on your server."],
  open: store,
  body: [
    {
      id: "one sale",
      ...chain,
      long: 32,
      way: { kind: "through", spot: { x: 700, y: 1350 }, solid: true },
      says: [{ rows: ["Steve buys", "MVP."] }, { rows: ["Delivered", "in game."], at: T.game }, { rows: ["Paid to", "your Stripe."], at: T.till }],
    },
  ],
  setup: { ...setup, way: { kind: "whip", dir: 1 } },
  out: { kind: "back", spot: { x: 506, y: 1040 } },
});
