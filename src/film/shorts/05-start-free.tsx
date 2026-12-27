import { f, lilac, shortOf } from "../brand/kit";
import { openingOf } from "../brand/open";
import { SETUPS } from "../brand/setup";
import { stageOf, type StagePlan } from "../brand/stage";
import { Panel, Tag } from "../brand/ui";
import { decay } from "../kit/ease";

// The three plans as they are on the price list: the free one first, alone, then the two larger ones under it.
const T = { free: 0.4, more: 14.7, pro: 14.9, net: 15.5 };
const Plan: React.FC<{ name: string; price: string; per?: string; fee: string; hot: number }> = ({ name, price, per, fee, hot }) => (
  <Panel r={40} hot={hot}>
    <div style={{ position: "absolute", inset: 0, padding: "0 46px", display: "flex", alignItems: "center", whiteSpace: "nowrap" }}>
      <div style={{ flex: 1 }}>
        <div data-read="ui" style={{ fontSize: 46, fontWeight: 560, letterSpacing: "-0.03em", color: "rgba(255,255,255,.75)", width: "fit-content" }}>{name}</div>
        <div data-read="ui" style={{ fontSize: 92, fontWeight: 640, letterSpacing: "-0.055em", lineHeight: 1.05, width: "fit-content" }}>{price}{per ? <span style={{ fontSize: 50, letterSpacing: "-0.03em", color: "rgba(255,255,255,.6)" }}>{per}</span> : null}</div>
      </div>
      <div data-read="ui" style={{ fontSize: 138, fontWeight: 650, letterSpacing: "-0.06em", lineHeight: 1, paddingRight: 10, ...lilac }}>{fee}</div>
    </div>
  </Panel>
);
const Free: React.FC<{ hot: number }> = ({ hot }) => (
  <Panel r={48} hot={hot}>
    <div style={{ position: "absolute", left: 50, right: 50, top: 40, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      <span data-read="ui" style={{ fontSize: 60, fontWeight: 600, letterSpacing: "-0.04em" }}>Free plan</span>
      <span data-read="ui" style={{ fontSize: 190, fontWeight: 650, letterSpacing: "-0.06em", lineHeight: 1, paddingRight: 14, ...lilac }}>$0</span>
    </div>
    {["5% per sale", "1 server", "25 products"].map((line, i) => (
      <div key={line} style={{ position: "absolute", left: 50, right: 50, top: 258 + i * 92, height: 92, display: "flex", alignItems: "center", borderTop: "2px solid rgba(255,255,255,.12)", fontSize: 56, fontWeight: 560, letterSpacing: "-0.035em" }}><span data-read="ui">{line}</span></div>
    ))}
  </Panel>
);
const list: StagePlan = {
  faces: { free: { w: 868, h: 560, r: 48 }, small: { w: 868, h: 212, r: 40 }, pro: { w: 868, h: 212, r: 40 }, net: { w: 868, h: 212, r: 40 }, tag: { w: 420, h: 96, r: 16, d: 0.06 } },
  players: { steve: "Steve" },
  ground: { land: [2, 1, 2] },
  items: { gem: "mvp-rank", stone: "vip-rank", key: "epic-key" },
  draw: (t) => ({
    free: <Free hot={0.5 + 0.5 * decay(t, f(T.free + 0.6), 30)} />,
    small: <Plan name="Free" price="$0" fee="5%" hot={0.2} />,
    pro: <Plan name="Pro" price="$12" per="/mo" fee="1.5%" hot={decay(t, f(T.pro + 0.8), 34)} />,
    net: <Plan name="Network" price="$29" per="/mo" fee="0%" hot={0.2 + 0.8 * decay(t, f(T.net + 0.8), 40)} />,
    tag: <Tag />,
  }),
  things: {
    free: { keys: [[0, { x: 506, y: 1010, z: 6, rx: 40 }], [T.free - 0.4, { z: 0, rx: 0 }, { pop: true, long: 14 }], [T.more - 0.6, { y: 860, rx: -92, z: -0.5 }, { long: 10, ease: (x) => x * x }]], on: [-1, T.more + 0.2], shine: [T.free + 0.8, 7] },
    small: { keys: [[0, { x: 506, y: 836, rx: 92 }], [T.more + 0.1, { rx: 0 }, { long: 12, ease: (x) => 1 - (1 - x) ** 2.6 }]], on: [T.more + 0.15], shine: [T.more + 1] },
    pro: { keys: [[0, { x: 506, y: 2100, z: 2, rx: 50 }], [T.pro - 0.4, { y: 1072, z: 0, rx: 0 }, { long: 16 }]], on: [T.pro - 0.5], shine: [T.pro + 1] },
    net: { keys: [[0, { x: 506, y: 2400, z: 2, rx: 50 }], [T.net - 0.6, { y: 1308, z: 0, rx: 0 }, { long: 16 }]], on: [T.net - 0.7], shine: [T.net + 1, 25] },
    land: { keys: [[0, { x: 506, y: 2300, s: 0.85 }], [T.more - 0.4, { y: 1770 }, { long: 18 }]], on: [T.more - 0.5], sway: 8 },
    steve: { keys: [[0, { x: 506, y: 2300, z: 0.1, s: 1.25 }], [T.more - 0.4, { y: 1770 }, { long: 18 }]], on: [T.more - 0.5], cheer: [T.more + 1], sway: 7 },
    tag: { keys: [[0, { x: 506, y: 2000, z: 0.3, s: 0.85 }], [T.more - 0.4, { y: 1466 }, { long: 18 }]], on: [T.more - 0.5], shine: [T.more + 1.4] },
    gem: { keys: [[0, { x: 250, y: 1470, z: 1, s: 1.7 }], [T.more - 0.4, { x: 150, y: 1640, z: 1.4, s: 1.3 }, { long: 24 }]], sway: 42, float: 0.12 },
    stone: { keys: [[0, { x: 510, y: 1500, z: 0.6, s: 1.5 }], [T.more - 0.2, { y: 2300 }, { long: 24 }]], on: [-1, T.more + 1.6], sway: 36, float: 0.1 },
    key: { keys: [[0, { x: 770, y: 1470, z: 1, s: 1.8 }], [T.more - 0.3, { y: 2300 }, { long: 24 }]], on: [-1, T.more + 1.6], sway: 40, float: 0.14 },
  },
  camera: [
    [0, { ax: 506, ay: 1060, x: -34, y: 100, yaw: -9, pitch: 3 }, { yaw: 0.065 }],
    [T.more - 0.6, { yaw: 9, pitch: 4 }, { yaw: -0.06, long: 26 }],
  ],
  hits: [T.free + 0.6, T.pro + 0.8, T.net + 0.8],
  cues: [
    { at: T.free + 0.6, sound: "impact", event: "the free plan", gain: -3 },
    { at: T.more - 0.5, to: T.more + 0.8, sound: "whoosh", event: "it makes room", gain: -4 },
    { at: T.pro + 0.8, sound: "thud", event: "Pro", gain: -3 },
    { at: T.net + 0.8, sound: "chime", event: "Network", gain: -3 },
  ],
};
const plans = stageOf(list);
// The same without anybody under the list, for the long film, where the room is too low for them.
export const prices = stageOf({ ...list, things: Object.fromEntries(Object.entries(list.things).filter(([name]) => !/^(land|steve|tag|gem|stone|key)$/.test(name))) });

export const short05 = shortOf({
  id: "short-05-start-free",
  hook: ["What does", "a store cost?"],
  open: openingOf({
    window: [[0, { x: 506, y: 1164, rz: -1.5 }]],
    words: { zero: { text: "$0", high: 270 } },
    things: { zero: { keys: [[0, { x: 720, y: 1610, z: 2 }], [6, { z: 2.7 }, { pop: true, long: 20 }]], sway: 22, float: 0.1 } },
    camera: [[0, { ax: 506, ay: 1100, y: 140, x: -34, yaw: 12, pitch: -3 }, { yaw: -0.07 }]],
  }),
  body: [
    {
      id: "plans",
      ...plans,
      long: 34,
      way: { kind: "whip", dir: 1 },
      says: [{ rows: ["Start for $0.", "Pay per sale."] }, { rows: ["Bigger plan,", "smaller fee."], sub: "Plus Stripe's fees.", at: T.more }],
    },
  ],
  setup: { ...SETUPS[2], way: { kind: "crane", dir: 1 } },
  out: { kind: "whip", dir: 1 },
});
