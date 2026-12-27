import { f, shortOf } from "../brand/kit";
import { openingOf } from "../brand/open";
import { SETUPS } from "../brand/setup";
import { Checkout } from "../brand/shop";
import { stageOf } from "../brand/stage";
import { Button, Field, Mono, Panel, Tag } from "../brand/ui";
import { clamp01, decay, typed } from "../kit/ease";

// The owner makes a code with its limit and its last day, and it goes over as a ticket into the cart of a player, where the total falls.
const CODE = "SPRING20";
const T = { code: 0.5, off: 0.9, max: 1.1, ends: 1.3, add: 12.4, cart: 14.8, type: 15, apply: 16.2, get: 28.4 };
const Ticket: React.FC<{ size?: number }> = ({ size = 74 }) => (
  <Panel r={26} bg="linear-gradient(160deg, #8b3fe0, #5b1ba8)" hot={1}>
    <div style={{ position: "absolute", inset: 14, borderRadius: 16, border: "3px dashed rgba(255,255,255,.45)", display: "grid", placeItems: "center" }}><Mono size={size} style={{ fontWeight: 700 }}>{CODE}</Mono></div>
  </Panel>
);
const reward = stageOf({
  faces: { form: { w: 868, h: 640, r: 44 }, ticket: { w: 480, h: 170, r: 26 }, cart: { w: 868, h: 770, r: 34 }, tag: { w: 420, h: 96, r: 16, d: 0.06 } },
  players: { steve: "Steve" },
  ground: { land: [3, 1, 2] },
  items: { gem: "mvp-rank" },
  draw: (t) => {
    const on = t >= f(T.apply);
    return {
      form: (
        <Panel r={44} hot={0.35 + 0.65 * decay(t, f(T.add), 24)}>
          <Field label="Code" hot={clamp01(decay(t, f(T.code), 40))} style={{ left: 44, width: 440, top: 38 }}>{typed(t, f(T.code), CODE, 1) || "\u00a0"}</Field>
          <Field label="Discount" hot={clamp01(decay(t, f(T.off), 40))} style={{ right: 44, width: 300, top: 38 }}>{typed(t, f(T.off), "20%", 1) || "\u00a0"}</Field>
          <Field label="Max uses" hot={clamp01(decay(t, f(T.max), 40))} style={{ left: 44, width: 370, top: 230 }}>{typed(t, f(T.max), "100", 1) || "\u00a0"}</Field>
          <Field label="Ends" hot={clamp01(decay(t, f(T.ends), 40))} style={{ right: 44, width: 370, top: 230 }}>{typed(t, f(T.ends), "March 31", 1) || "\u00a0"}</Field>
          <Button kind="violet" size={56} press={clamp01(decay(t, f(T.add), 10))} style={{ position: "absolute", left: 44, right: 44, bottom: 42, height: 124 }}>Add code</Button>
        </Panel>
      ),
      tag: <Tag />,
      ticket: <Ticket />,
      cart: (
        <Checkout w={868} h={770} name="Steve" codes code={typed(t, f(T.type), CODE, 2)} promo={on ? { discountLabel: "-20%", discount: "$2.00", totalAfter: "$7.99" } : null} css={`.qs-summary .qs-discount{font-size:17.5px!important;white-space:nowrap}.qs-modal-actions,.qs-modal h3{display:none!important}.qs-summary{margin-top:0!important}.qs-summary .qs-total{font-size:44px!important}.qs-summary .qs-total span:last-child{color:${on ? "var(--qs-accent-2)" : "inherit"}}.qs-promo .qs-input{border-color:var(--qs-accent-2)!important}`} />
      ),
    };
  },
  things: {
    form: { keys: [[0, { x: 506, y: 1050 }], [T.cart - 1, { y: 280, z: -9, rx: -50 }, { long: 18 }]], on: [-1, T.cart + 1], shine: [T.ends + 1, T.add] },
    ticket: { keys: [[0, { x: 506, y: 1290, z: 0.3, s: 0.2 }], [T.add + 0.2, { x: 506, y: 1330, z: 4, s: 1, rz: -6 }, { pop: true, long: 16 }], [T.cart - 0.2, { x: 340, y: 1290, z: 0.4, s: 0.5, rz: 0 }, { long: 14 }], [T.type - 0.4, { s: 0.01 }, { long: 6 }]], on: [T.add + 0.2, T.type + 0.2], shine: [T.add + 1] },
    cart: { keys: [[0, { x: 506, y: 2300, z: 2, rx: 40 }], [T.cart - 1, { y: 1110, z: 0, rx: 0 }, { long: 18 }], [T.get - 0.6, { y: 300, z: -9, rx: -50 }, { long: 18 }]], on: [T.cart - 1.1, T.get + 1], shine: [T.apply, 23] },
    land: { keys: [[0, { x: 506, y: 2500, s: 1.4 }], [T.get - 0.6, { y: 1500 }, { long: 18 }]], on: [T.get - 0.7], sway: 8 },
    steve: { keys: [[0, { x: 506, y: 2500, z: 0.1, s: 1.9 }], [T.get - 0.6, { y: 1500 }, { long: 18 }]], on: [T.get - 0.7], cheer: [T.get + 1.2], sway: 7 },
    tag: { keys: [[0, { x: 506, y: 2000, z: 0.3 }], [T.get - 0.6, { y: 1030 }, { long: 18 }]], on: [T.get - 0.7], shine: [T.get + 1.4] },
    gem: { keys: [[0, { x: 850, y: 2300, z: 1.4, s: 1.6 }], [T.get - 0.4, { y: 1180 }, { long: 20 }]], on: [T.get - 0.5], sway: 42, float: 0.12 },
  },
  camera: [
    [0, { ax: 506, ay: 1080, x: -34, y: 120, yaw: -8, pitch: 3 }, { yaw: 0.055 }],
    [T.cart - 1.1, { yaw: 8, pitch: 3 }, { yaw: -0.05, long: 26 }],
    [T.get - 0.6, { yaw: -7, pitch: 4 }, { yaw: 0.05, long: 24 }],
  ],
  hits: [T.add, T.apply, T.get + 0.4],
  cues: [
    { at: T.get + 0.4, sound: "rankup", event: "the rank is his", gain: -3, duck: 1.5 },
    ...[T.code, T.off, T.max, T.ends].map((at) => ({ at, to: at + 0.6, sound: "key" as const, event: "a field of the code", gain: -7 })),
    { at: T.add, sound: "click", event: "Add code", gain: -1 },
    { at: T.add + 0.4, to: T.cart, sound: "whoosh", event: "the code goes to a player", gain: -4 },
    { at: T.type, to: T.type + 1.2, sound: "key", event: "the player types it", gain: -5 },
    { at: T.apply, sound: "chime", event: "the total falls", gain: -2, duck: 1.5 },
  ],
});

export const short14 = shortOf({
  id: "short-14-reward",
  hook: ["Give players", "a promo code."],
  open: openingOf({
    window: [[0, { x: 506, y: 1164, ry: 4 }]],
    faces: { ticket: { w: 480, h: 170, r: 26 } },
    draw: () => ({ ticket: <Ticket /> }),
    things: { ticket: { keys: [[0, { x: 690, y: 1530, z: 2.4, rz: -8 }], [6, { z: 3.4, rz: -5 }, { pop: true, long: 20 }]], float: 0.1, sway: 9, shine: [1.6, 6] } },
    camera: [[0, { ax: 506, ay: 1100, y: 140, x: -34, yaw: 14, pitch: 2 }, { yaw: -0.07 }]],
  }),
  body: [
    {
      id: "the code",
      ...reward,
      long: 42,
      way: { kind: "through", spot: { x: 700, y: 1350 }, solid: true },
      says: [{ rows: ["Create", "20% off."] }, { rows: ["Steve types it", "in the cart."], at: T.cart - 0.6 }, { rows: ["He pays $7.99", "and gets MVP."], sub: "The plugin runs the command.", at: T.get }],
    },
  ],
  setup: { ...SETUPS[1], way: { kind: "whip", dir: 1 } },
  out: { kind: "whip", dir: 1 },
});
