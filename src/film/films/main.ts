import type { Scene } from "../kit/world";
import type { Item } from "../parts/StorePage";
import { addScene } from "../scenes/Add";
import { arriveScene } from "../scenes/Arrive";
import { buyScene } from "../scenes/Buy";
import { endScene } from "../scenes/EndCard";
import { hookScene } from "../scenes/Hook";
import { importScene, shelfLeft } from "../scenes/Import";
import { offlineScene, orderLeft } from "../scenes/Offline";
import { priceScene, zeroLeft } from "../scenes/Price";
import { gemLeft, storeScene } from "../scenes/Store";
import { moneyLeft, stripeScene } from "../scenes/Stripe";
import { themeLeft, themesScene, THEMES } from "../scenes/Themes";
import { SELL, STRIPE } from "./lines";

// The whole story in a minute. The rank is not in the store until it is added, so what the store sells before is something else.
const BEFORE: readonly Item[] = ["vip", "legend", "key_epic", "key_vote"];
const AFTER: readonly Item[] = ["mvp", "vip", "legend", "key_epic"];

export const main: Scene[] = [
  hookScene({ says: [SELL], leaves: gemLeft }),
  storeScene({
    id: "store",
    at: 7,
    says: [
      { rows: ["Meet *quickshop.*", "The webstore for", "Minecraft servers."], size: [94, 116], scale: [1, 0.72, 0.72], out: 7 },
      { rows: ["Your own", "*store page.*"], size: [138, 150], at: 7.15 },
    ],
    items: BEFORE,
    built: 5,
    lifts: [8.5, 9.5, 10.5, 11.5],
  }),
  addScene({ id: "add", at: 21, says: [{ rows: ["1. Add", "your *rank.*"], size: [150, 150] }], before: BEFORE, after: AFTER, slot: 0, name: 2, price: 5, art: 8, add: 11, dock: 16 }),
  buyScene({ id: "buy", at: 40, says: [{ rows: ["2. A player", "*buys it.*"], size: [140, 150] }], items: AFTER, card: 0, add: 2, cart: { type: 3.5, next: 7 }, pay: 10, paid: 12 }),
  arriveScene({ id: "arrive", at: 56, says: [{ rows: ["3. It arrives", "*in game.*"], size: [126, 142], at: 1 }], land: 4, chat: 9.5, console: { at: 5.75, flip: 7.5 }, stays: true }),
  offlineScene({ id: "offline", at: 70, says: [{ rows: ["Server offline?", "*The order waits.*"], size: [96, 112] }], since: 10, off: 0.9, order: 2.25, back: 5, given: 6.25 }),
  stripeScene({ id: "stripe", at: 79, says: [STRIPE], from: orderLeft, rows: [2, 5, 8], end: 13 }),
  themesScene({ id: "themes", at: 96, says: [{ rows: ["Make it look", "like *your*", "*server.*"], size: [120, 112], at: 1.4, out: 15, notes: [{ text: `${THEMES} themes.`, size: 60, at: 10 }, { text: "Some need Pro.", size: 60, gap: 0.12, at: 11.2 }] }], from: moneyLeft, wears: [{ theme: "blocky", at: 2 }, { theme: "daylight", at: 4.5 }, { theme: "neon", at: 7 }], back: 9.25, wave: 12 }),
  importScene({
    id: "import",
    at: 112,
    says: [{ rows: ["Already on Tebex?", "*Import your*", "*packages.*"], size: [86, 100], scale: [1, 1.1, 1.1], at: 1.1, notes: [{ text: "They arrive hidden,", size: 50, at: 6 }, { text: "for you to check.", size: 50, gap: 0.12, at: 6 }] }],
    from: themeLeft,
    rows: [1.5, 2, 2.5],
    shelf: 0,
    slots: [1, 1.5, 2],
    docks: [5, 6.5, 8],
    middle: 8.5,
  }),
  priceScene({ id: "price", at: 124, says: [{ rows: ["Start *free.*"], size: [150, 170] }], from: shelfLeft(false), zero: 1.75, fee: 2.5, note: [2.9], light: [3.75], notes: ["Stripe fees are separate"] }),
  endScene({ at: 131, edge: zeroLeft }),
];
