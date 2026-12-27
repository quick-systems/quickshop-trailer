import { f, shortOf } from "../brand/kit";
import { openingOf } from "../brand/open";
import { SETUPS } from "../brand/setup";
import { BAR, Browser, Shop } from "../brand/shop";
import { stageOf } from "../brand/stage";
import { Paid, Tag } from "../brand/ui";
import { decay, go, SETTLE } from "../kit/ease";

// The list of top buyers as it stands on the page of the store. Steve buys, his sum grows and his row goes up over two others.
const T = { buy: 0.6, list: 11.2, climb: [12.9, 14.7] };
const PRICE = 9.99;
const SUMS = { Alex: 61.2, Kai: 57, Steve: 52.3, Zuri: 40 };
type Who = keyof typeof SUMS;
const ORDERS: Who[][] = [["Alex", "Kai", "Steve", "Zuri"], ["Alex", "Steve", "Kai", "Zuri"], ["Steve", "Alex", "Kai", "Zuri"]];
const ROW = 87;
const CSS = `
.qs-header,.qs-net,.qs-sub,.qs-toolbar,.qs-tabs,.qs-redeem,.qs-index,.qs-featured,.qs-section-products,.qs-section-info,.qs-section-network,.qs-section-categories,.qs-players,footer,.qs-footer{display:none!important}
.qs-wrap{padding:14px 16px!important;max-width:none!important}
.qs-top{margin:0!important}
.qs-top h2{font-size:33px!important;letter-spacing:-.02em;margin:4px 0 14px!important}
.qs-top-grid{display:block!important}
.qs-top-card{display:flex!important;height:${ROW - 10}px!important;box-sizing:border-box!important;margin:0 0 10px!important;padding:0 20px 0 16px!important;gap:20px!important;align-items:center!important;animation:none!important;transition:none!important;position:relative}
.qs-head,.qs-head img{width:54px!important;height:54px!important}
.qs-rank{width:27px!important;height:27px!important;font-size:15px!important}
.qs-top-name{font-size:28px!important;align-self:center!important;letter-spacing:-.02em}
.qs-top-amt{font-size:28px!important;align-self:center!important;letter-spacing:-.02em}
`;
const Top: React.FC<{ t: number }> = ({ t }) => {
  const step = T.climb.filter((b) => t >= f(b)).length;
  const now = ORDERS[step];
  const was = ORDERS[Math.max(0, step - 1)];
  const p = step ? go(t, f(T.climb[step - 1]), 16, SETTLE) : 1;
  const moves = now.map((who, i) => `.qs-top-card:nth-child(${i + 1}){transform:translateY(${((was.indexOf(who) - i) * ROW * (1 - p)).toFixed(2)}px)!important;${who === "Steve" ? "z-index:3;border-color:var(--qs-accent-2)!important;background:#12372e!important" : ""}}`).join("");
  const sum = (who: Who) => SUMS[who] + (who === "Steve" ? PRICE * go(t, f(T.climb[0]) - 16, 14, SETTLE) : 0);
  return (
    <Browser h={960} rows={1} card={1}>
      <div data-read-in=".qs-top h2,.qs-top-name,.qs-top-amt" style={{ width: 434, height: (960 - BAR) / 2, zoom: 2 }}>
        <Shop w={434} h={(960 - BAR) / 2} theme="aurora" css={CSS + moves} buyers={now.map((nickname) => ({ nickname, total: `$${sum(nickname).toFixed(2)}` }))} />
      </div>
    </Browser>
  );
};
const list = stageOf({
  faces: { order: { w: 868, h: 196, r: 42 }, top: { w: 868, h: 960, r: 34 }, tag: { w: 420, h: 96, r: 16, d: 0.06 } },
  items: { gem: "mvp-rank" },
  ground: { land: [3, 1, 2] },
  players: { steve: "Steve" },
  draw: (t) => ({ order: <Paid name="MVP rank" who="Steve" right="$9.99" hot={0.4 + 0.6 * decay(t, f(T.buy), 30)} />, top: <Top t={t} />, tag: <Tag /> }),
  things: {
    order: { keys: [[0, { x: 506, y: 850, z: 6, rx: 50 }], [0, { z: 0, rx: 0 }, { pop: true, long: 14 }], [T.list - 0.5, { y: 1330, z: -3, rx: -70, s: 0.7 }, { long: 14 }]], on: [-1, T.list + 0.6], shine: [T.buy] },
    land: { keys: [[0, { x: 506, y: 1540, s: 1.35 }], [T.list - 0.5, { y: 2300 }, { long: 16 }]], on: [-1, T.list + 1], sway: 8 },
    steve: { keys: [[0, { x: 506, y: 1540, z: 0.1, s: 1.75 }], [T.list - 0.5, { y: 2300 }, { long: 16 }]], on: [-1, T.list + 1], cheer: [T.buy + 0.2, 6], sway: 6 },
    tag: { keys: [[0, { x: 506, y: 1120, z: 0.3 }], [T.list - 0.5, { y: 2000 }, { long: 16 }]], on: [-1, T.list + 1], shine: [T.buy + 0.6] },
    top: { keys: [[0, { x: 506, y: 2300, z: 2, rx: 40 }], [T.list - 0.5, { y: 1170, z: 0, rx: 0 }, { long: 20 }]], on: [T.list - 0.6], shine: [T.climb[1] + 0.6, 21] },
    gem: { keys: [[0, { x: 820, y: 1200, z: 1, s: 1.5 }], [T.list - 0.4, { x: 880, y: 1640, z: 2.4, s: 1.7 }, { long: 20 }]], sway: 42, float: 0.1 },
  },
  camera: [
    [0, { ax: 506, ay: 1080, x: -34, y: 120, yaw: -8, pitch: 4 }, { yaw: 0.06 }],
    [T.list - 0.6, { yaw: 7, pitch: 3 }, { yaw: -0.045, long: 24 }],
  ],
  hits: [T.buy, ...T.climb],
  cues: [
    { at: T.buy, sound: "chime", event: "Steve buys", gain: -3 },
    { at: T.list - 0.5, to: T.list + 0.6, sound: "whoosh", event: "the list", gain: -4 },
    ...T.climb.map((at, i) => ({ at, to: at + 1, sound: "sweep" as const, event: `he is number ${2 - i}`, gain: -3 })),
    { at: T.climb[1] + 1, sound: "rankup", event: "at the top", gain: -3, duck: 1.5 },
  ],
});

export const short12 = shortOf({
  id: "short-12-supporters",
  hook: ["Show who supports", "your server."],
  size: 98,
  open: openingOf({
    ground: { a: [1, 1, 1], b: [1, 2, 1], c: [1, 1, 1] },
    players: { one: "Alex", two: "Steve", three: "Kai" },
    things: {
      a: { keys: [[0, { x: 400, y: 1660, z: 2.2, s: 1.35 }]] },
      b: { keys: [[0, { x: 575, y: 1590, z: 2.2, s: 1.35 }]] },
      c: { keys: [[0, { x: 750, y: 1690, z: 2.2, s: 1.35 }]] },
      one: { keys: [[0, { x: 400, y: 1660, z: 2.2, s: 0.95, ry: 8 }]], sway: 8 },
      two: { keys: [[0, { x: 575, y: 1590, z: 2.2, s: 0.95 }]], sway: 6, cheer: [1, 6.4] },
      three: { keys: [[0, { x: 750, y: 1690, z: 2.2, s: 0.95, ry: -10 }]], sway: 8 },
    },
    camera: [[0, { ax: 506, ay: 1100, y: 140, x: -34, yaw: 11, pitch: 6 }, { yaw: -0.07 }]],
  }),
  body: [
    {
      id: "the list",
      ...list,
      long: 30,
      way: { kind: "crane", dir: 1 },
      says: [{ rows: ["Steve supports", "your server."] }, { rows: ["Now he is", "a top buyer."], at: T.list }],
    },
  ],
  setup: { ...SETUPS[2], way: { kind: "whip", dir: 1 } },
  out: { kind: "crane", dir: 1 },
});
