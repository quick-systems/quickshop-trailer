import type { Product } from "../core/store";
import { f, shortOf } from "../brand/kit";
import { openingOf } from "../brand/open";
import { SETUPS } from "../brand/setup";
import { PRODUCT, ProductCard } from "../brand/shop";
import { stageOf } from "../brand/stage";
import { Field, Panel, Tag } from "../brand/ui";
import { clamp01, decay, typed } from "../kit/ease";

// The dates of the sale are set once. The card in the store turns over when it starts, and turns over again when it is done.
const T = { from: 0.5, to: 1, drop: 14.4, buy: 25.2, over: 34 };
const pinned = (on: boolean) => (list: Product[]) => {
  const p = list.find((q) => q.id === "prod_mvp")!;
  return [{ ...p, description: "", ...(on ? { percentOff: 30, priceLabel: "$6.99", compareAtLabel: "$9.99" } : { priceLabel: "$9.99", compareAtLabel: null }), sale: null }] as Product[];
};
const [SALE, FULL] = [pinned(true), pinned(false)];
const CSS = ".qs-card-media{height:176px!important}.qs-card-price{font-size:52px!important}.qs-card-was{font-size:34px!important}";
const sale = stageOf({
  faces: { form: { w: 868, h: 470, r: 44 }, full: PRODUCT, card: PRODUCT, again: PRODUCT, tag: { w: 420, h: 96, r: 16, d: 0.06 } },
  players: { steve: "Steve" },
  ground: { land: [2, 1, 2] },
  items: { gem: "mvp-rank" },
  words: { sign: { text: "%", high: 300 } },
  draw: (t) => {
    const card = (list: typeof SALE) => <div data-read-in=".qs-card-name,.qs-card-price,.qs-badge"><ProductCard products={list} css={CSS} /></div>;
    return {
      form: (
        <Panel r={44} hot={0.4}>
          <Field label="Percent off" hot={0} style={{ left: 44, right: 44, top: 40 }}>30%</Field>
          <Field label="Starts" hot={clamp01(decay(t, f(T.from), 40))} style={{ left: 44, width: 370, top: 240 }}>{typed(t, f(T.from), "Fri 18:00", 1) || "\u00a0"}</Field>
          <Field label="Ends" hot={clamp01(decay(t, f(T.to), 40))} style={{ right: 44, width: 370, top: 240 }}>{typed(t, f(T.to), "Sun 23:59", 1) || "\u00a0"}</Field>
        </Panel>
      ),
      full: <ProductCard products={FULL} css={CSS} />,
      card: card(SALE),
      again: card(FULL),
      tag: <Tag />,
    };
  },
  things: {
    form: { keys: [[0, { x: 506, y: 960 }], [T.drop - 1.2, { y: 300, z: -9, rx: -50 }, { long: 18 }]], on: [-1, T.drop + 0.6], shine: [T.to + 1] },
    sign: { keys: [[0, { x: 506, y: 1400, z: 0.4 }], [T.drop - 1.4, { y: 2300 }, { long: 18 }]], on: [-1, T.drop + 0.6], sway: 34, float: 0.1 },
    full: { keys: [[0, { x: 506, y: 2300, z: 1, rx: 30, s: 0.86 }], [T.drop - 1.4, { y: 1052, z: 0, rx: 0 }, { long: 14 }], [T.drop - 0.1, { ry: 90 }, { long: 6, ease: (x) => x * x }]], on: [T.drop - 1.5, T.drop + 0.36] },
    card: { keys: [[0, { x: 506, y: 1052, ry: -90, s: 0.86 }], [T.drop + 0.36, { ry: 0 }, { long: 11, ease: (x) => 1 - (1 - x) ** 2.4 }], [T.over - 0.1, { ry: 90 }, { long: 6, ease: (x) => x * x }]], on: [T.drop + 0.36, T.over + 0.36], shine: [T.drop + 1.2, 21] },
    again: { keys: [[0, { x: 506, y: 1052, ry: -90, s: 0.86 }], [T.over + 0.36, { ry: 0 }, { long: 11, ease: (x) => 1 - (1 - x) ** 2.4 }]], on: [T.over + 0.36], shine: [T.over + 1.4] },
    land: { keys: [[0, { x: 506, y: 2400, s: 0.85 }], [T.buy - 0.6, { y: 1780 }, { long: 18 }], [T.over - 0.4, { y: 2500 }, { long: 16, ease: (x) => x * x }]], on: [T.buy - 0.7, T.over + 1], sway: 8 },
    steve: { keys: [[0, { x: 506, y: 2400, z: 0.1, s: 1.2 }], [T.buy - 0.6, { y: 1780 }, { long: 18 }], [T.over - 0.4, { y: 2500 }, { long: 16, ease: (x) => x * x }]], on: [T.buy - 0.7, T.over + 1], cheer: [T.buy + 0.8], sway: 7 },
    tag: { keys: [[0, { x: 506, y: 2000, z: 0.3, s: 0.85 }], [T.buy - 0.6, { y: 1486 }, { long: 18 }], [T.over - 0.4, { y: 2500 }, { long: 16, ease: (x) => x * x }]], on: [T.buy - 0.7, T.over + 1], shine: [T.buy + 1] },
    gem: { keys: [[0, { x: 830, y: 2100, z: 2.4, s: 1.8 }], [T.drop - 0.6, { x: 870, y: 1560, z: 2.4 }, { long: 20 }]], on: [T.drop - 1], sway: 42, float: 0.12 },
  },
  camera: [
    [0, { ax: 506, ay: 1070, x: -34, y: 110, yaw: 9, pitch: 4 }, { yaw: -0.06 }],
    [T.drop - 1.4, { yaw: -7, pitch: 3 }, { yaw: 0.05, long: 24 }],
    [T.over - 0.4, { yaw: 6, pitch: 3 }, { yaw: -0.05, long: 22 }],
  ],
  hits: [T.to, T.drop + 0.4, T.over + 0.4],
  cues: [
    { at: T.buy + 0.4, sound: "rankup", event: "Steve buys", gain: -3, duck: 1.5 },
    ...[T.from, T.to].map((at) => ({ at, to: at + 0.7, sound: "key" as const, event: "a field of the sale", gain: -6 })),
    { at: T.drop - 0.1, to: T.drop + 1, sound: "sweep", event: "the sale starts", gain: -2 },
    { at: T.drop + 0.7, sound: "impact", event: "the price drops", gain: -3 },
    { at: T.over - 0.1, to: T.over + 1, sound: "sweep", event: "the sale is over", gain: -4 },
    { at: T.over + 0.7, sound: "thud", event: "the price is back", gain: -4 },
  ],
});

export const short13 = shortOf({
  id: "short-13-weekend-sale",
  hook: ["Run a weekend", "rank sale."],
  open: openingOf({
    window: [[0, { x: 506, y: 1164, rz: 1.5 }]],
    words: { sign: { text: "%", high: 290 } },
    things: { sign: { keys: [[0, { x: 760, y: 1590, z: 2 }], [6, { z: 2.8 }, { pop: true, long: 20 }]], sway: 36, float: 0.1 } },
    camera: [[0, { ax: 506, ay: 1100, y: 140, x: -34, yaw: -13, pitch: -3 }, { yaw: 0.07 }]],
  }),
  body: [
    {
      id: "the sale",
      ...sale,
      long: 46,
      way: { kind: "whip", dir: 1 },
      says: [{ rows: ["Set the dates", "once."] }, { rows: ["The price drops", "by itself."], at: T.drop - 0.6 }, { rows: ["Steve buys MVP", "for $6.99."], at: T.buy }, { rows: ["Later it", "returns."], sub: "Needs Pro or Network.", at: T.over }],
    },
  ],
  setup: { ...SETUPS[3], way: { kind: "crane", dir: 1 } },
  out: { kind: "back", spot: { x: 506, y: 1040 } },
});
