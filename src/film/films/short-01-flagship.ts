import type { Scene } from "../kit/world";
import type { Item } from "../parts/StorePage";
import { arriveScene, barLeft } from "../scenes/Arrive";
import { buyScene } from "../scenes/Buy";
import { f } from "../scenes/common";
import { endScene } from "../scenes/EndCard";
import { hookScene, tagLeft } from "../scenes/Hook";
import { storeScene } from "../scenes/Store";
import { moneyLeft, stripeScene } from "../scenes/Stripe";
import { QUICKSHOP, SELL, STRIPE } from "./lines";

const ITEMS: readonly Item[] = ["mvp", "vip", "legend"];

// Steve buys the MVP rank. The drop of the song falls on the moment it lands on him, at beat 24.
export const flagship: Scene[] = [
  hookScene({ says: [SELL] }),
  storeScene({ id: "store", at: 6, says: [QUICKSHOP], items: ITEMS, from: tagLeft(f(6)), built: 3.5 }),
  buyScene({ id: "buy", at: 12, says: [{ rows: ["A player", "buys *a rank.*"], size: [138, 146] }], items: ITEMS, card: 0, add: 2, pay: 5, paid: 7 }),
  arriveScene({ id: "arrive", at: 22.4, says: [{ rows: ["It shows up", "*in game.*", "By itself."], size: [126, 118] }], land: 1.6, chat: 5.1 }),
  stripeScene({ id: "stripe", at: 31, says: [STRIPE], from: barLeft, rows: [1.5, 3, 4.5] }),
  endScene({ at: 38.5, from: moneyLeft }),
];
