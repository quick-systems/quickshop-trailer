import { f, longOf, type Part } from "../brand/kit";
import { flagship } from "../shorts/01-flagship";
import { switching } from "../shorts/03-switch";
import { payouts } from "../shorts/04-payouts";
import { startFree } from "../shorts/05-start-free";
import { orderWaits } from "../shorts/07-order-waits";
import { checkingOut } from "../shorts/08-username";
import { themesWall } from "../shorts/09-themes";
import { languages } from "../shorts/11-payments";
import { ADD, AddRank } from "./AddRank";
import { Page, PAGE } from "./Page";

// The whole story: what it is for, the store, the three steps, what happens when the server is off, the money, the looks, the languages, the way over from another store, the price.
// The music drops as the store opens, and once more as the camera falls back to the wall of themes.
const parts: Part[] = [
  { id: "hook", ...flagship, at: 0, says: [{ rows: ["Sell ranks on your", "Minecraft server."], out: 7 }] },
  {
    id: "store",
    Act: Page,
    at: 8,
    way: { kind: "through", spot: { x: 506, y: 960 }, solid: true },
    says: [
      { rows: ["Meet", "quickshop."], out: 3 },
      { rows: ["The webstore for", "Minecraft servers."], at: 3.5 },
    ],
    hits: [PAGE.cards[1], PAGE.low, PAGE.whole + 6, PAGE.near + 4],
    cues: [
      ...PAGE.cards.map((at, i) => ({ at, sound: "pop" as const, event: `product ${i + 1} comes up`, gain: -7, pan: i % 2 ? 0.2 : -0.2 })),
      ...[PAGE.down, PAGE.low].map((at) => ({ at: at - 4, to: at + 12, sound: "whoosh" as const, event: "the camera goes down the page", gain: -7 })),
      { at: PAGE.whole - 4, to: PAGE.whole + 12, sound: "whoosh", event: "the camera steps back", gain: -2 },
      { at: PAGE.whole + 6, sound: "sub", event: "the whole store stands", gain: -4 },
    ],
  },
  {
    id: "add",
    Act: AddRank,
    at: 18,
    way: { kind: "whip", dir: 1 },
    says: [{ rows: ["1. Add", "your rank."] }],
    hits: [ADD.price, ADD.art, ADD.press, ADD.done],
    cues: [
      ...[0, 1, 2, 3].map((i) => ({ at: ADD.name - 5 + i * 5, sound: "key" as const, event: "the name is typed", gain: -4 })),
      { at: ADD.price, sound: "toggle", event: "the price", gain: -4 },
      { at: ADD.art, sound: "pop", event: "the picture drops onto its tile", gain: -3 },
      ...[0, 1, 2, 3, 4, 5].map((i) => ({ at: ADD.type + i * 4, sound: "key" as const, event: "the command is typed", gain: -4 })),
      { at: ADD.press, sound: "click", event: "Add product", gain: -1 },
      { at: ADD.turn, to: ADD.turn + 14, sound: "whoosh", event: "the form turns over", gain: -4 },
      { at: ADD.done, sound: "chime", event: "it is in the store", gain: -3, duck: 1.5 },
    ],
  },
  { id: "buy", ...checkingOut, at: 28, from: 1, way: { kind: "turn", dir: 1, solid: true }, says: [{ rows: ["2. A player", "buys it."] }] },
  { id: "arrive", ...flagship, at: 38, from: 8, way: { kind: "crane", dir: 1 }, says: [{ rows: ["3. It arrives", "in game."] }] },
  {
    id: "offline",
    ...orderWaits,
    at: 46,
    way: { kind: "back", spot: { x: 506, y: 1000 } },
    says: [
      { rows: ["Server offline?", "The order waits."], at: 0.4, out: 4.6 },
      { rows: ["Back online.", "Delivered."], at: 5.2 },
    ],
  },
  { id: "money", ...payouts, at: 56, from: 2, way: { kind: "whip", dir: -1 }, says: [{ rows: ["The money goes", "to your Stripe."] }] },
  { id: "themes", ...themesWall, at: 65, from: 3.25, way: { kind: "turn", dir: -1 }, says: [{ rows: ["Make it look like", "your server."] }] },
  { id: "languages", ...languages, at: 75, way: { kind: "through", spot: { x: 506, y: 1180 }, solid: true }, says: [{ rows: ["19 languages.", "13 currencies."] }] },
  {
    id: "import",
    ...switching,
    at: 83,
    from: 1,
    way: { kind: "crane", dir: -1 },
    says: [{ rows: ["Already on Tebex?", "Import your packages."], wide: ["Already on Tebex?", "*Import your", "*packages."], size: 90 }],
  },
  {
    id: "price",
    ...startFree,
    at: 93,
    way: { kind: "whip", dir: 1 },
    says: [
      { rows: ["Open your store", "for $0."], out: 2.2 },
      { rows: ["Pay less", "as you grow."], at: 4.5 },
    ],
    note: { text: "Platform fee per sale. Stripe fees are separate.", at: 5, y: 1452 },
  },
];
export const main = longOf({ id: "main", parts, end: 108, last: f(116) - f(108), out: { kind: "fall" }, note: "Some themes need Pro." });
