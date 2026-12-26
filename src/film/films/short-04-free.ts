import type { Scene } from "../kit/world";
import type { Item } from "../parts/StorePage";
import { arriveScene, barLeft } from "../scenes/Arrive";
import { buyScene } from "../scenes/Buy";
import { endScene } from "../scenes/EndCard";
import { priceScene, zeroLeft } from "../scenes/Price";
import { storeScene } from "../scenes/Store";
import type { Say } from "../scenes/common";

const ITEMS: readonly Item[] = ["mvp", "vip", "legend", "key_epic"];
const BUY: Say = { rows: ["Players buy ranks.", "*They arrive*", "*in game.*"], size: [90, 100], scale: [1, 1.2, 1.2] };

// What it does and what it costs.
export const free: Scene[] = [
  storeScene({ id: "store", at: 0, opens: true, says: [{ rows: ["A store for", "your *Minecraft*", "*server.*"], size: [106, 114] }], items: ITEMS, built: 3 }),
  buyScene({ id: "buy", at: 5.5, says: [{ ...BUY, stays: true }], items: ITEMS, card: 0, add: 1.4, pay: 3, paid: 4.25 }),
  arriveScene({ id: "arrive", at: 11.25, says: [{ ...BUY, stood: true }], land: 3.75, flip: 5.25, chat: 6.25 }),
  priceScene({ id: "price", at: 19.25, says: [{ rows: ["Start *free.*"], size: [150, 170] }], from: barLeft, zero: 1.75, fee: 2.5, note: [3.25, 3.9], light: [5.5], notes: ["Stripe fees are separate.", "Paid plans lower the fee, down to 0%."] }),
  endScene({ at: 28.5, edge: zeroLeft }),
];
