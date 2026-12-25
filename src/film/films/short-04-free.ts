import type { Scene } from "../kit/world";
import type { Item } from "../parts/StorePage";
import { arriveScene, barLeft } from "../scenes/Arrive";
import { buyScene } from "../scenes/Buy";
import { endScene } from "../scenes/EndCard";
import { priceScene } from "../scenes/Price";
import { storeScene } from "../scenes/Store";
import type { Say } from "../scenes/common";

const ITEMS: readonly Item[] = ["mvp", "vip", "legend"];
const BUY: Say = { rows: ["Players buy ranks.", "*They arrive*", "*in game.*"], size: [90, 100], scale: [1, 1.2, 1.2] };

// What it does and what it costs.
export const free: Scene[] = [
  storeScene({ id: "store", at: 0, opens: true, says: [{ rows: ["A store for", "your *Minecraft*", "*server.*"], size: [106, 114] }], items: ITEMS, built: 3 }),
  buyScene({ id: "buy", at: 6, says: [{ ...BUY, stays: true }], items: ITEMS, card: 0, add: 1.1, pay: 2.7, paid: 3.6 }),
  arriveScene({ id: "arrive", at: 11.5, says: [{ ...BUY, stood: true }], land: 1.5, chat: 2.5 }),
  priceScene({ id: "price", at: 17, says: [{ rows: ["Start *free.*"], size: [150, 170] }], from: barLeft, drops: true, zero: 2, fee: 3, note: [4, 4.6], sweep: 6, notes: ["Stripe fees are separate.", "Paid plans lower the fee, down to 0%."] }),
  endScene({ at: 27 }),
];
