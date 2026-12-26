import type { Scene } from "../kit/world";
import type { Item } from "../parts/StorePage";
import { arriveScene, barLeft } from "../scenes/Arrive";
import { buyScene } from "../scenes/Buy";
import { endScene } from "../scenes/EndCard";
import { hookScene } from "../scenes/Hook";
import { gemLeft, storeScene } from "../scenes/Store";
import { moneyLeft, stripeScene } from "../scenes/Stripe";
import { QUICKSHOP, SELL, STRIPE } from "./lines";

const ITEMS: readonly Item[] = ["mvp", "vip", "legend", "key_epic"];

// Steve buys the MVP rank. The drop of the song falls on the moment it lands on him, at beat 24.
export const flagship: Scene[] = [
  hookScene({ says: [SELL], leaves: gemLeft }),
  storeScene({ id: "store", at: 6, says: [QUICKSHOP], items: ITEMS, built: 3 }),
  buyScene({ id: "buy", at: 11.5, says: [{ rows: ["A player", "buys *a rank.*"], size: [138, 146] }], items: ITEMS, card: 0, add: 2, pay: 4.25, paid: 6 }),
  arriveScene({ id: "arrive", at: 20, says: [{ rows: ["It shows up", "*in game.*", "By itself."], size: [126, 118], at: 1 }], land: 4, flip: 6, chat: 7.75 }),
  stripeScene({ id: "stripe", at: 31, says: [STRIPE], from: barLeft, rows: [1.75, 3.25, 4.75] }),
  endScene({ at: 38.5, from: moneyLeft }),
];
