import type { Shot } from "../kit/reel";
import { hit } from "../kit/time";
import { payment } from "../parts/Stripe";
import { chatShot, commandShot, steveShot } from "../shots/Delivered";
import { endShot } from "../shots/End";
import { stripeShot } from "../shots/Stripe";
import { crossShot, doneShot, keyShot, pressShot, rowsShot, shelfShot, shelvesShot, sourceShot, splitShot, TEAL, ticksShot, writeShot } from "../shots/Switch";
import { themesShot } from "../shots/Themes";
import { wordsShot } from "../shots/Words";

// 70 beats, 30 seconds.
const shots: Shot[] = [
  { id: "split", at: 0, ...splitShot({ size: 98, lines: [[["Using", -1], ["Tebex", -1, "accent"]], [["or", -1], ["CraftingStore?", -1, "accent"]]] }) },
  { id: "cross", at: 4.5, join: "in", ...crossShot({ size: 160, lines: [[["Bring", 1], ["it", 3]], [["over.", hit(0.75), "accent"]]] }) },
  { id: "source", at: 8, join: "left", ...sourceShot({ pickAt: 1.5, size: 140, lines: [[["Say", 1], ["where", 3]], [["you", hit(0.75)], ["sell.", hit(0.75) + 2, "accent"]]] }) },
  { id: "key", at: 11, join: "up", ...keyShot({ start: 0.6, end: 1.6, press: 2.5, size: 140, lines: [[["Paste", 1]], [["the", hit(0.6)], ["key.", hit(0.6) + 2, "accent"]]] }) },
  { id: "rows", at: 14.5, join: "in", ...rowsShot({ from: 0.1, every: 0.32, lit: [1, 2.1, 3.2], size: 118, lines: [[["Names.", hit(1)]], [["Prices.", hit(2.1)]], [["Pictures.", hit(3.2), "accent"]]] }) },
  { id: "ticks", at: 19, join: "right", ...ticksShot({ from: 0.5, every: 0.35, size: 140, lines: [[["Pick", 1], ["what", 3]], [["comes.", hit(0.75), "accent"]]] }) },
  { id: "press", at: 21.75, join: "down", ...pressShot({ press: 1.4, size: 150, lines: [[["One", 1], ["click.", 3, "accent"]]] }) },
  { id: "done", at: 25, join: "in", ...doneShot({ dim: 1.75, size: 122, lines: [[["All", 1], ["six", 3], ["in.", 5]], [["Still", hit(1.75), "accent"], ["hidden.", hit(1.75) + 2, "accent"]]] }) },
  { id: "shelf", at: 28.5, join: "left", ...shelfShot({ tick: 0.5, press: 2, size: 140, lines: [[["Check.", 1]], [["Show.", hit(2), "accent"]]] }) },
  { id: "write", at: 32.5, join: "up", ...writeShot({ text: "lp user {player} parent add legend", start: 0.5, end: 2.25, size: 140, lines: [[["Add", 1], ["your", 3]], [["commands.", hit(0.5), "accent"]]], sub: [["Those", 5], ["are", 6], ["yours", 7], ["to", 8], ["write.", 9]] }) },
  { id: "store", at: 36, join: "down", ...shelvesShot({ theme: "aurora", size: 140, lines: [[["Open", 1], ["the", 3]], [["new", hit(0.75)], ["store.", hit(0.75) + 2, "accent"]]] }) },
  { id: "looks", at: 39.5, join: "right", ...themesShot({ lit: [[1, "sakura"], [2.5, "cyber"], [4, "concrete"]], size: [128, 170], lines: [[["Give", 1], ["it", 3]], [["a", hit(0.75)], ["look.", hit(0.75) + 2, "accent"]]] }) },
  {
    id: "stripe",
    at: 45,
    join: "in",
    ...stripeShot({
      payments: [[1.1, payment("prod_vip", "Alex")], [2.5, payment("prod_legend", "Steve")]],
      lines: [[["Straight", 1], ["to", 3]], [["your", hit(0.75)], ["Stripe.", hit(0.75) + 2, "accent"]]],
      sub: [["quickshop", hit(1.5)], ["never", hit(1.5) + 2], ["holds", hit(1.5) + 4], ["your", hit(1.5) + 6], ["money.", hit(1.5) + 8]],
    }),
  },
  { id: "console", at: 50, join: "down", ...commandShot({ text: "lp user Steve parent add legend", end: 2, size: 150, lines: [[["Paid.", 1]], [["Sent.", hit(2), "accent"]]] }) },
  { id: "steve", at: 53, join: "in", ...steveShot({ drop: 1.5, rank: "Legend", art: "legend-rank", size: 150, lines: [[["Delivered", hit(1.5)]], [["in", hit(2.25)], ["game.", hit(2.25) + 2, "accent"]]] }) },
  { id: "chat", at: 58, join: "left", ...chatShot({ sales: [{ at: 0.4, player: "Steve", product: "Legend rank" }, { at: 1.2, player: "Alex", product: "VIP rank" }, { at: 2, player: "Kai", product: "Particle trail" }], size: 140, lines: [[["And", 1], ["the", 3]], [["sales", hit(0.75)], ["go", hit(0.75) + 2], ["on.", hit(0.75) + 4, "accent"]]] }) },
  { id: "free", at: 61.5, join: "up", ...wordsShot([{ at: 0, lines: [["Import"], ["is", "free."], ["On", "every"], ["plan."]], size: [190, 184], late: { from: 2, at: 1.25 } }], -1) },
  { id: "end", at: 65, join: "in", ...endShot({ click: 3, quick: true }) },
];
export const switching: Shot[] = shots.map((s) => ({ ...s, tint: TEAL }));
