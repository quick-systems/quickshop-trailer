import { f, shortOf } from "../brand/kit";
import { openingOf } from "../brand/open";
import { SETUPS } from "../brand/setup";
import { Cursor } from "../brand/shop";
import { stageOf } from "../brand/stage";
import { Button, GREEN, Paid, Panel, Tag } from "../brand/ui";
import { clamp01, decay, go, mix, SETTLE } from "../kit/ease";

// The order as it is in the dashboard: one click, one question, and the money goes back the way it came. The rank stays where it is.
const T = { click: 1.5, ask: 1.8, yes: 16.9, back: 18, stay: 35.5 };
const Icon: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.600} strokeLinecap="round" strokeLinejoin="round"><path d="M4 5v5.500h5.500" /><path d="M4.600 10.200A8.200 8.200 0 1 1 4 14.500" /></svg>
);
const refund = stageOf({
  faces: { order: { w: 868, h: 196, r: 42 }, first: { w: 868, h: 140, r: 32 }, ask: { w: 868, h: 420, r: 44 }, coin: { w: 400, h: 150, r: 75, d: 0.18 }, fee: { w: 868, h: 156, r: 40 }, tag: { w: 420, h: 96, r: 16, d: 0.06 } },
  players: { steve: "Steve" },
  ground: { land: [3, 1, 2] },
  draw: (t) => {
    const come = go(t, f(T.ask) + 10, 40, SETTLE);
    return {
      order: <Paid name="MVP rank" who="Steve" right={t < f(T.back) ? "$9.99" : "Refunded"} tone={t < f(T.back) ? "#fff" : "#d8b4fe"} hot={0.3 + 0.7 * decay(t, f(T.back), 30)} />,
      first: <Button size={54} press={clamp01(decay(t, f(T.click), 10))} style={{ position: "absolute", inset: 0 }}><Icon size={52} />Refund order</Button>,
      ask: (
        <Panel r={44} hot={0.5}>
          <div style={{ position: "absolute", left: 48, top: 48, fontSize: 66, fontWeight: 610, letterSpacing: "-0.04em" }}><span data-read="ui">Refund this order?</span></div>
          <Button size={54} press={clamp01(decay(t, f(T.yes), 10))} style={{ position: "absolute", left: 48, width: 450, bottom: 48, height: 130 }}><span data-read="ui">Refund order</span></Button>
          <div style={{ position: "absolute", right: 48, width: 294, bottom: 48, height: 130, borderRadius: 28, display: "grid", placeItems: "center", fontSize: 50, fontWeight: 560, letterSpacing: "-0.03em", color: "rgba(255,255,255,.7)", boxShadow: "inset 0 0 0 2px rgba(255,255,255,.16)" }}>Keep it</div>
          <Cursor x={mix(720, 400, come)} y={mix(150, 330, come)} down={clamp01(decay(t, f(T.yes), 9))} />
        </Panel>
      ),
      coin: <Panel r={75} bg="linear-gradient(180deg, #8b3fe0, #6420b8)" hot={1}><div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontSize: 88, fontWeight: 640, letterSpacing: "-0.05em" }}>$9.99</div></Panel>,
      fee: (
        <Panel r={40} hot={0.3 + 0.7 * decay(t, f(T.back + 1.2), 30)}>
          <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 46px", fontSize: 54, fontWeight: 590, letterSpacing: "-0.04em", whiteSpace: "nowrap" }}><span data-read="ui">quickshop fee back</span><span data-read="ui" style={{ color: GREEN }}>+$0.50</span></div>
        </Panel>
      ),
      tag: <Tag />,
    };
  },
  things: {
    order: { keys: [[0, { x: 506, y: 830 }], [T.stay - 0.5, { y: 300, z: -8, rx: -50 }, { long: 18 }]], on: [-1, T.stay + 1], shine: [0.6, T.back] },
    first: { keys: [[0, { x: 506, y: 1020 }], [T.ask, { rx: 90 }, { long: 7, ease: (x) => x * x }]], on: [-1, T.ask + 0.55] },
    ask: { keys: [[0, { x: 506, y: 1020, z: 0, rx: -90 }], [T.ask + 0.55, { y: 1170, z: 0.6, rx: 0 }, { long: 12, ease: (x) => 1 - (1 - x) ** 2.6 }], [T.yes + 0.4, { y: 1100, rx: 90 }, { long: 8, ease: (x) => x * x }]], on: [T.ask + 0.55, T.yes + 1.05], shine: [T.ask + 1.6] },
    coin: { keys: [[0, { x: 506, y: 1100, z: 0.5, s: 0.4 }], [T.yes + 1, { x: 840, y: 1390, z: 1.6, s: 0.8 }, { pop: true, long: 14 }], [T.back + 1, { x: 560, y: 1430, z: 0.8, s: 0.4 }, { long: 16, arc: 1.4 }], [T.back + 2.2, { s: 0.01 }, { long: 6 }]], on: [T.yes + 1, T.back + 3] },
    fee: { keys: [[0, { x: 506, y: 1000, z: 5, rx: 50, s: 0.5 }], [T.back + 0.3, { y: 1020, z: 0, rx: 0, s: 1 }, { pop: true, long: 14 }], [T.stay - 0.5, { y: 240, z: -8, rx: -50 }, { long: 18 }]], on: [T.back + 0.3, T.stay + 1], shine: [T.back + 1.2, 24] },
    land: { keys: [[0, { x: 506, y: 1760, s: 0.95 }], [T.yes + 0.6, { y: 1600, s: 1.25 }, { long: 20 }]], sway: 7 },
    steve: { keys: [[0, { x: 506, y: 1760, z: 0.1, s: 0.95 }], [T.yes + 0.6, { y: 1600, s: 1.5 }, { long: 20 }]], cheer: [T.back + 2], sway: 6 },
    tag: { keys: [[0, { x: 506, y: 1500, z: 0.3, s: 0.8 }], [T.yes + 0.6, { y: 1246, s: 1 }, { long: 20 }]], shine: [T.stay + 0.6] },
  },
  camera: [
    [0, { ax: 506, ay: 1080, x: -34, y: 120, yaw: 8, pitch: 3 }, { yaw: -0.06 }],
    [T.yes + 0.4, { yaw: -8, pitch: 4 }, { yaw: 0.045, long: 26 }],
    [T.stay - 0.5, { yaw: 7, pitch: 3 }, { yaw: -0.05, long: 24 }],
  ],
  hits: [T.click, T.yes, T.back, T.back + 2.2],
  cues: [
    { at: T.click, sound: "click", event: "Refund order", gain: -2 },
    { at: T.ask + 0.6, sound: "pop", event: "the question", gain: -5 },
    { at: T.yes, sound: "click", event: "yes", gain: -1 },
    { at: T.yes + 1, to: T.back + 2, sound: "whoosh", event: "the money goes back", gain: -3 },
    { at: T.back + 2, sound: "chime", event: "Steve has it back", gain: -3 },
    { at: T.back + 1.2, sound: "thud", event: "the fee is back as well", gain: -6 },
    { at: T.stay - 0.4, to: T.stay + 0.6, sound: "sweep", event: "the rank stays", gain: -6 },
  ],
});

export const short15 = shortOf({
  id: "short-15-refund",
  hook: ["Wrong purchase?", "Refund it."],
  open: openingOf({
    window: [[0, { x: 506, y: 1164, rx: -7 }]],
    faces: { coin: { w: 300, h: 300, r: 80, d: 0.3 } },
    draw: (t) => ({ coin: <Panel r={80} bg="linear-gradient(180deg, #8b3fe0, #5b1ba8)" hot={1}><div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", transform: `rotate(${(-360 * go(t, f(3), 26, SETTLE) - 360 * go(t, f(8), 26, SETTLE)).toFixed(2)}deg)` }}><Icon size={190} /></div></Panel> }),
    things: { coin: { keys: [[0, { x: 800, y: 1600, z: 2, s: 0.9 }], [6, { z: 2.7 }, { pop: true, long: 20 }]], sway: 24, float: 0.1, shine: [1.5] } },
    camera: [[0, { ax: 506, ay: 1100, y: 140, x: -34, yaw: -6, pitch: 11 }, { yaw: 0.08 }]],
  }),
  body: [
    {
      id: "the refund",
      ...refund,
      long: 46,
      way: { kind: "whip", dir: 1 },
      says: [{ rows: ["Steve bought MVP.", "Refund it in one click."], size: 88 }, { rows: ["Steve gets", "$9.99 back."], sub: "Stripe keeps its processing fee.", at: T.back - 0.6 }, { rows: ["The rank stays", "until you remove it."], size: 94, at: T.stay }],
    },
  ],
  setup: { ...SETUPS[2], way: { kind: "crane", dir: 1 } },
  out: { kind: "fall" },
});
