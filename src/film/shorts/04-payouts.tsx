import { f, shortOf } from "../brand/kit";
import { openingOf } from "../brand/open";
import { Receipt, RECEIPT } from "../brand/receipt";
import { SETUPS } from "../brand/setup";
import { stageOf } from "../brand/stage";
import { Button, Panel, Tag } from "../brand/ui";
import { clamp01, decay } from "../kit/ease";

// The button Steve pays with becomes the receipt, line by line, and what is left goes on to the owner's account.
const T = { press: 2.2, open: 3.4, fee: 7.6, left: 8.1, duty: 26.2 };
export const sale = stageOf({
  faces: { pay: { w: 868, h: 190, r: 44 }, slip: RECEIPT, coin: { w: 340, h: 130, r: 65, d: 0.18 }, tag: { w: 420, h: 96, r: 16, d: 0.06 } },
  players: { steve: "Steve" },
  ground: { land: [2, 1, 2] },
  draw: (t) => ({
    pay: <Button kind="violet" size={92} press={clamp01(decay(t, f(T.press), 12))} style={{ position: "absolute", inset: 0, borderRadius: 44 }}>Pay $9.99</Button>,
    slip: <Receipt t={t} at={[-20, f(T.fee), f(T.left)]} />,
    coin: <Panel r={65} bg="linear-gradient(180deg, #8b3fe0, #6420b8)" hot={1}><div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontSize: 74, fontWeight: 640, letterSpacing: "-0.05em" }}>$9.49</div></Panel>,
    tag: <Tag />,
  }),
  things: {
    pay: { keys: [[0, { x: 506, y: 1000 }], [T.open - 0.4, { y: 900, rx: -92 }, { long: 9, ease: (x) => x * x }]], on: [-1, T.open + 0.25], shine: [0.5, T.press] },
    slip: { keys: [[0, { x: 506, y: 900, rx: 92 }], [T.open + 0.2, { y: 985, rx: 0 }, { long: 14, ease: (x) => 1 - (1 - x) ** 2.6 }], [T.duty - 0.4, { y: 985, z: -0.6 }, { long: 20 }]], on: [T.open + 0.25], shine: [T.open + 1, T.fee, T.left, T.duty] },
    coin: { keys: [[0, { x: 740, y: 1160, z: 0.2, s: 0.8 }], [T.left + 1.6, { x: 756, y: 1370, z: 1.4, s: 1.05 }, { long: 16 }], [T.left + 3.4, { x: 1700, y: 1420, z: 1, ry: 70 }, { long: 18 }]], on: [T.left + 1.6, T.left + 5] },
    tag: { keys: [[0, { x: 300, y: 1290, z: 0.5, s: 0.8 }]], on: [T.open + 0.4], shine: [T.open + 1.4] },
    land: { keys: [[0, { x: 300, y: 1610, z: 0.4, s: 1.2 }]], sway: 8 },
    steve: { keys: [[0, { x: 300, y: 1610, z: 0.4, s: 1.3, ry: 16 }]], sway: 7, cheer: [T.press + 0.4, T.left + 1] },
  },
  camera: [
    [0, { ax: 506, ay: 1060, x: -34, y: 100, yaw: 9, pitch: 3 }, { yaw: -0.07 }],
    [T.fee - 1, { yaw: -8, pitch: 4 }, { yaw: 0.05, long: 24 }],
    [T.duty - 0.6, { yaw: 7, pitch: 2 }, { yaw: -0.05, long: 24 }],
  ],
  hits: [T.press, T.open + 0.6, T.fee, T.left],
  cues: [
    { at: T.press, sound: "click", event: "Pay", gain: -1 },
    { at: T.open, to: T.open + 1, sound: "whoosh", event: "the button opens into the receipt", gain: -4 },
    { at: T.open + 0.8, sound: "thud", event: "the receipt stands", gain: -5 },
    { at: T.fee, sound: "tick", event: "the fee", gain: -3 },
    { at: T.left, sound: "chime", event: "what is left", gain: -2, duck: 1.5 },
    { at: T.left + 1.6, to: T.left + 4.4, sound: "whoosh", event: "it goes to the account", gain: -7 },
    { at: T.duty - 0.4, sound: "pop", event: "what the owner does", gain: -6 },
  ],
});

export const short04 = shortOf({
  id: "short-04-payouts",
  hook: ["Where does", "the money go?"],
  open: openingOf({
    window: [[0, { x: 506, y: 1164, rx: -8 }]],
    words: { sign: { text: "$", high: 290 } },
    things: { sign: { keys: [[0, { x: 830, y: 1610, z: 1.8 }], [6, { z: 2.1 }, { pop: true, long: 20 }]], sway: 34, float: 0.1 } },
    camera: [[0, { ax: 506, ay: 1100, y: 140, x: -34, yaw: -5, pitch: 10 }, { yaw: 0.07 }]],
  }),
  body: [
    {
      id: "the receipt",
      ...sale,
      long: 34,
      way: { kind: "through", spot: { x: 700, y: 1350 }, solid: true },
      says: [{ rows: ["Steve pays", "$9.99."] }, { rows: ["$9.49 goes to", "your Stripe."], sub: "Before Stripe's own fee.", at: T.fee - 0.7 }, { rows: ["You handle", "disputes and taxes."], size: 96, at: T.duty }],
    },
  ],
  setup: { ...SETUPS[1], way: { kind: "whip", dir: -1 } },
  out: { kind: "crane", dir: 1 },
});
