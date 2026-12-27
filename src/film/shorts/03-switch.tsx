import { f, shortOf } from "../brand/kit";
import { openingOf } from "../brand/open";
import { SETUPS } from "../brand/setup";
import { stageOf } from "../brand/stage";
import { Account, Button, Command, GREEN, ItemArt, Panel, Tag, type ItemId } from "../brand/ui";
import { clamp01, decay, go } from "../kit/ease";

// The products come over with their names, prices, texts and pictures. They lie there hidden until the command is in and the owner shows them.
const T = { come: 0.4, hide: 10.8, type: 12.2, show: 25, sale: 28, sum: 29 };
const COMMAND = ["lp user {player}", "parent add mvp"] as const;
const LONG = COMMAND.join(" ").length;
const Eye: React.FC<{ off: boolean }> = ({ off }) => (
  <svg width={76} height={76} viewBox="0 0 24 24" fill="none" stroke={off ? "rgba(255,255,255,.6)" : GREEN} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
    <path d="M2 12s3.6-6.500 10-6.500S22 12 22 12s-3.600 6.500-10 6.500S2 12 2 12z" />
    <circle cx={12} cy={12} r={2.800} />
    {off ? <path d="M4 3.500 20 20.500" /> : null}
  </svg>
);
const Product: React.FC<{ item: ItemId; name: string; price: string; about: string; off: boolean | null; hot: number }> = ({ item, name, price, about, off, hot }) => (
  <Panel r={40} hot={hot}>
    <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", gap: 34, padding: "0 40px 0 36px" }}>
      <ItemArt id={item} h={140} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 56, fontWeight: 610, letterSpacing: "-0.04em", lineHeight: 1.1 }}><span data-read="ui">{name}</span></div>
        {off === null ? <div style={{ fontSize: 34, letterSpacing: "-0.01em", color: "rgba(255,255,255,.6)", marginTop: 6, whiteSpace: "nowrap" }}>{about}</div> : null}
      </div>
      {off === null ? null : <Eye off={off} />}
      <div style={{ fontSize: 54, fontWeight: 600, letterSpacing: "-0.035em" }}><span data-read="ui">{price}</span></div>
    </div>
  </Panel>
);
const move = stageOf({
  faces: { vip: { w: 868, h: 200, r: 40 }, mvp: { w: 868, h: 200, r: 40 }, command: { w: 868, h: 220, r: 36 }, show: { w: 420, h: 116, r: 30 }, till: { w: 868, h: 440, r: 48 }, tag: { w: 420, h: 96, r: 16, d: 0.06 } },
  items: { gem: "mvp-rank", star: "legend-rank", key: "epic-key", stone: "vip-rank" },
  ground: { land: [3, 1, 2] },
  players: { steve: "Steve" },
  draw: (t) => ({
    vip: <Product item="vip-rank" name="VIP rank" price="$4.99" about="Kits and a queue skip" off={t < f(T.hide) ? null : true} hot={0} />,
    mvp: <Product item="mvp-rank" name="MVP rank" price="$9.99" about="Everything in VIP and more" off={t < f(T.hide) ? null : t < f(T.show)} hot={t > f(T.show) ? 0.9 : 0} />,
    command: <Command rows={COMMAND} n={go(t, f(T.type), 18, (x) => x) * LONG} caret hot={0.6} />,
    show: <Button kind="violet" size={56} press={clamp01(decay(t, f(T.show), 10))} style={{ position: "absolute", inset: 0 }}><span data-read="ui" style={{ display: "inline-block", transform: `scale(${1 / (1 - 0.03 * clamp01(decay(t, f(T.show), 10)))})` }}>Show</span></Button>,
    till: <Account sum="$9.49" note={"$9.99 \u2212 5%"} hot={0.6 + 0.4 * decay(t, f(T.sum), 30)} />,
    tag: <Tag p={go(t, f(T.show + 2.2), 7)} />,
  }),
  things: {
    mvp: { keys: [[0, { x: 1900, y: 1000, z: 4, ry: 80 }], [T.come - 0.4, { x: 506, y: 830, z: 0, ry: 0 }, { long: 16 }], [T.sale - 0.5, { y: 260, z: -9, rx: -50 }, { long: 18 }]], on: [-1, T.sale + 1], shine: [T.come + 1, T.show] },
    vip: { keys: [[0, { x: 1900, y: 1300, z: 4, ry: 80 }], [T.come - 0.2, { x: 506, y: 1060, z: 0, ry: 0 }, { long: 16 }], [T.hide + 1.4, { x: -900, ry: -60 }, { long: 18 }]], on: [-1, T.hide + 3], shine: [T.come + 1.4] },
    stone: { keys: [[0, { x: 150, y: 1360, z: 1, s: 1.3 }], [T.hide - 0.4, { x: -500 }]], on: [-1, T.hide + 1], sway: 40, float: 0.1 },
    star: { keys: [[0, { x: 500, y: 1390, z: 1, s: 1.5 }], [T.hide - 0.4, { x: -200, y: 2100 }]], on: [-1, T.hide + 1], sway: 34, float: 0.12 },
    key: { keys: [[0, { x: 860, y: 1360, z: 1, s: 1.4 }], [T.hide - 0.4, { x: 1700 }]], on: [-1, T.hide + 1], sway: 38, float: 0.1 },
    command: { keys: [[0, { x: 506, y: 2200, z: 2, rx: 40 }], [T.hide + 1.4, { y: 1078, z: 0.3, rx: 0 }, { long: 18 }], [T.sale - 0.5, { y: 220, z: -9, rx: -50 }, { long: 18 }]], on: [T.hide + 1.3, T.sale + 1], shine: [T.type + 2] },
    show: { keys: [[0, { x: 506, y: 2100, z: 1 }], [T.hide + 1.5, { y: 1296, z: 0.5 }, { pop: true, long: 14 }], [T.sale - 0.6, { y: 2200 }, { long: 14 }]], on: [T.hide + 1.5, T.sale + 0.6] },
    gem: { keys: [[0, { x: 200, y: 1300, z: 6, s: 0.1 }], [T.show + 1.4, { x: 700, y: 1240, z: 3, s: 2 }, { long: 18, arc: 2 }], [T.sale - 0.3, { x: 800, y: 1330, z: 0.6, s: 1.4 }, { long: 18 }]], on: [T.show + 1.4], sway: 42, float: 0.12 },
    land: { keys: [[0, { x: 506, y: 2400, s: 1.2 }], [T.sale - 0.5, { y: 1660 }, { long: 18 }]], on: [T.sale - 0.6], sway: 7 },
    steve: { keys: [[0, { x: 506, y: 2400, z: 0.1, s: 1.25 }], [T.sale - 0.5, { y: 1660 }, { long: 18 }]], on: [T.sale - 0.6], cheer: [T.sum], sway: 6 },
    tag: { keys: [[0, { x: 506, y: 2100, z: 0.3 }], [T.sale - 0.5, { y: 1340 }, { long: 18 }]], on: [T.sale - 0.6], shine: [T.sum + 0.5] },
    till: { keys: [[0, { x: 506, y: 2300, z: 3, rx: 40 }], [T.sale - 0.5, { y: 940, z: 0, rx: 0 }, { long: 18 }]], on: [T.sale - 0.6], shine: [T.sum, T.sum + 5] },
  },
  camera: [
    [0, { ax: 506, ay: 1060, x: -34, y: 100, yaw: 9, pitch: 3 }, { yaw: -0.06 }],
    [T.hide - 0.4, { yaw: -8, pitch: 4 }, { yaw: 0.05, long: 22 }],
    [T.sale - 0.5, { yaw: 8, pitch: 3 }, { yaw: -0.06, long: 22 }],
  ],
  hits: [T.come + 1, T.show, T.sum],
  cues: [
    { at: 0, to: T.come + 1, sound: "whoosh", event: "the products fly in", gain: -3 },
    { at: T.come + 1, sound: "thud", event: "they stand", gain: -5 },
    { at: T.hide, sound: "toggle", event: "hidden", gain: -4 },
    ...Array.from({ length: 7 }, (_, i) => ({ at: T.type + i * 0.2, sound: "key" as const, event: "the command", gain: -9 })),
    { at: T.show, sound: "click", event: "Show", gain: -1 },
    { at: T.show + 1.4, to: T.sale, sound: "whoosh", event: "Steve buys it", gain: -5 },
    { at: T.sum, sound: "chime", event: "the money is there", gain: -2 },
  ],
});

export const short03 = shortOf({
  id: "short-03-switch",
  hook: ["Moving from Tebex", "or CraftingStore?"],
  open: openingOf({
    window: [[0, { x: 506, y: 1164, ry: -6 }]],
    items: { a: "vip-rank", b: "mvp-rank", c: "legend-rank" },
    things: {
      a: { keys: [[0, { x: 130, y: 1580, z: 2, s: 1.6 }], [2, { x: 300, y: 1130, z: 0.9, s: 0.9 }, { long: 26, arc: 2 }], [4.6, { s: 0.01 }]], on: [-1, 5.4], sway: 30 },
      b: { keys: [[0, { x: 500, y: 1640, z: 2.4, s: 1.8 }], [3, { x: 700, y: 1130, z: 0.9, s: 0.9 }, { long: 26, arc: 2 }], [5.4, { s: 0.01 }]], on: [-1, 6.2], sway: 30 },
      c: { keys: [[0, { x: 860, y: 1560, z: 2, s: 1.8 }], [6.4, { y: 1580, z: 3.4, s: 2.3 }, { pop: true }]], sway: 36, float: 0.12 },
    },
    camera: [[0, { ax: 506, ay: 1100, y: 140, x: -34, yaw: 13, pitch: 5 }, { yaw: -0.06 }]],
    cues: [{ at: 2, to: 4, sound: "whoosh", event: "a product goes into the store", gain: -8 }, { at: 3, to: 5, sound: "whoosh", event: "another one", gain: -8 }],
  }),
  body: [
    {
      id: "import",
      ...move,
      long: 46,
      way: { kind: "whip", dir: 1 },
      says: [{ rows: ["Your products", "come over."] }, { rows: ["Commands", "do not."], sub: "Products arrive hidden.", at: T.hide }, { rows: ["Paid into your", "own Stripe."], sub: "You handle disputes and taxes.", at: T.sale }],
    },
  ],
  setup: { ...SETUPS[3], way: { kind: "crane", dir: 1 } },
  out: { kind: "back", spot: { x: 506, y: 1040 } },
});
