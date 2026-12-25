import type { Shot } from "../kit/reel";
import { hit } from "../kit/time";
import { payment } from "../parts/Stripe";
import { endShot } from "../shots/End";
import { networkShot } from "../shots/Network";
import { Opening } from "../shots/Opening";
import { stripeShot } from "../shots/Stripe";
import { themesShot } from "../shots/Themes";

export const flagship: Shot[] = [
  { id: "opening", at: 0, free: true, ...Opening },
  {
    id: "themes",
    at: 20,
    join: "in",
    ...themesShot({
      lit: [[2, "neon"], [4, "sakura"], [6, "blocky"]],
      pace: 1.3,
      lines: [[["23", hit(0) + 3], ["themes.", hit(0) + 5]], [["Make", hit(1)], ["it", hit(1) + 2], ["yours.", hit(1) + 4, "accent"]]],
    }),
  },
  {
    id: "stripe",
    at: 28,
    join: "in",
    ...stripeShot({
      payments: [[1.5, payment("prod_mvp", "Steve")], [2.5, payment("prod_legend", "Alex")], [3.5, payment("prod_key_epic", "Herobrine")]],
      lines: [[["Paid", 1], ["straight", 3]], [["to", hit(0.75)], ["your", hit(0.75) + 2], ["Stripe.", hit(0.75) + 4, "accent"]]],
      sub: [["quickshop", hit(2.5)], ["never", hit(2.5) + 2], ["holds", hit(2.5) + 4], ["your", hit(2.5) + 6], ["money.", hit(2.5) + 8]],
    }),
  },
  {
    id: "network",
    at: 34,
    join: "left",
    ...networkShot({
      orders: [
        { at: 1, server: 0, art: "mvp-rank", command: "lp user Steve parent add mvp" },
        { at: 2, server: 1, art: "epic-key", command: "crate key give Alex epic 1" },
        { at: 3, server: 2, art: "vote-key", command: "crate key give Kai vote 5" },
        { at: 4, server: 0, art: "legend-rank", command: "lp user Alex parent add legend" },
      ],
      long: true,
      lines: [[["One", 1], ["plugin.", 3]], [["Your", hit(1) + 1], ["whole", hit(1) + 3], ["network.", hit(1) + 5, "accent"]]],
    }),
  },
  { id: "end", at: 39, join: "in", ...endShot({ click: 4 }) },
];
