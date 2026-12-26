import type { Scene } from "../kit/world";
import type { Item } from "../parts/StorePage";
import { arriveScene, barLeft } from "../scenes/Arrive";
import { buyScene } from "../scenes/Buy";
import { byHandScene, messagesLeft } from "../scenes/ByHand";
import { endScene } from "../scenes/EndCard";
import { storeScene } from "../scenes/Store";

const ITEMS: readonly Item[] = ["mvp", "vip", "legend", "key_epic"];

// Ranks by hand against ranks by themselves.
export const byHand: Scene[] = [
  byHandScene({ says: [{ rows: ["Still giving", "out ranks", "*by hand?*"], size: [130, 114] }], lands: [-1, 2, 4] }),
  storeScene({ id: "store", at: 7, says: [{ rows: ["quickshop", "*does it for you.*"], size: [156, 178], scale: [1, 0.66] }], items: ITEMS, from: messagesLeft, built: 3 }),
  buyScene({ id: "buy", at: 12, says: [{ rows: ["A player", "*pays.*"], size: [160, 170] }], items: ITEMS, card: 0, add: 1.5, pay: 3.5, paid: 5 }),
  arriveScene({ id: "arrive", at: 19, says: [{ rows: ["The rank arrives.", "*Automatically.*"], size: [94, 106], scale: [1, 1.12], at: 1 }], land: 4, flip: 5.75, chat: 7 }),
  endScene({ at: 28.75, from: barLeft }),
];
