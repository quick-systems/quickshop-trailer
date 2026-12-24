import type { Shot } from "../kit/reel";
import { hit } from "../kit/time";
import { payment } from "../parts/Stripe";
import { coinHookShot, feeShot, payShot, routeShot } from "../shots/Coin";
import { endShot } from "../shots/End";
import { stripeShot } from "../shots/Stripe";
import { payoutsShot } from "../shots/Wallet";

const TINT = { a: "#2b2a8f", b: "#7a73ff" };
const PRICE = "$9.99";

// 35 beats, 15 seconds: one coin from the player to the seller's bank.
const shots: Shot[] = [
  { id: "hook", at: 0, ...coinHookShot({ beats: 4, text: "$", size: 138, lines: [[["Who", -1], ["holds", -1]], [["your", -1], ["money?", -1, "accent"]]] }) },
  { id: "player", at: 4, join: "up", ...payShot({ text: PRICE, leaves: 2, lines: [[["Steve", 1], ["buys", 3]], [["a", hit(0.75)], ["rank.", hit(0.75) + 2, "accent"]]] }) },
  { id: "past", at: 7.5, join: "right", ...routeShot({ text: PRICE, at: ["quickshop", "stripe"], pass: 1, land: 2, lines: [[["Not", hit(0.75)], ["us.", hit(0.75) + 2]], [["You.", hit(2), "accent"]]], size: 150 }) },
  {
    id: "stripe",
    at: 12,
    join: "in",
    ...stripeShot({
      payments: [[1, payment("prod_mvp", "Steve")], [2, payment("prod_legend", "Alex")], [3, payment("prod_key_epic", "Herobrine")]],
      lines: [[["Straight", 1], ["to", 3]], [["your", hit(0.75)], ["Stripe.", hit(0.75) + 2, "accent"]]],
      sub: [["quickshop", hit(2)], ["never", hit(2) + 2], ["holds", hit(2) + 4], ["it.", hit(2) + 6]],
    }),
  },
  { id: "fee", at: 17.5, join: "left", ...feeShot({ stops: [[0, 5, "Free"], [1, 1.5, "Pro"], [2, 0, "Network"]], sub: "Stripe processing fees are separate.", subAt: 0 }) },
  { id: "ready", at: 22.5, join: "down", ...payoutsShot({ lines: [[["Ready", 1], ["to", 3]], [["get", hit(1)], ["paid.", hit(1) + 2, "accent"]]] }) },
  { id: "bank", at: 26, join: "in", ...routeShot({ text: PRICE, at: ["stripe", "bank"], pass: 0.75, land: 2.25, lines: [[["Then", 1]], [["your", hit(1)], ["bank.", hit(1) + 2, "accent"]]], size: 150 }) },
  { id: "end", at: 30, join: "in", ...endShot({ click: 3, quick: true }) },
];
export const payouts: Shot[] = shots.map((s) => ({ tint: TINT, ...s }));
