import { section, type Shot } from "../kit/reel";
import { hit } from "../kit/time";
import { SALE } from "../parts/demo";
import { payment } from "../parts/Stripe";
import { AUTOPILOT } from "../shots/Autopilot";
import { CHECKOUT } from "../shots/Checkout";
import { DASHBOARD } from "../shots/Dashboard";
import { chatShot, commandShot, inventoryShot, steveShot } from "../shots/Delivered";
import { domainShot } from "../shots/Domain";
import { editorShot } from "../shots/Editor";
import { endShot } from "../shots/End";
import { IMPORT } from "../shots/Import";
import { serversShot } from "../shots/Servers";
import { networkShot } from "../shots/Network";
import { PRICING } from "../shots/Pricing";
import { STEPS } from "../shots/Steps";
import { STORE } from "../shots/Store";
import { stripeShot } from "../shots/Stripe";
import { themesShot } from "../shots/Themes";
import { WORLD } from "../shots/World";
import { WORLDWIDE } from "../shots/Worldwide";

// The store, the purchase and the delivery keep the full motion blur of their camera flights.
const asIs = (shots: Shot[]): Shot[] => shots.map((s) => ({ ...s, free: true }));

// 210 beats, 90 seconds. The music drops on beats 64 and 124.
export const main: Shot[] = [
  ...asIs(section(0, WORLD)),
  ...asIs(section(14, STORE)),
  ...section(32, STEPS),
  ...section(51, [
    { id: "editor", at: 0, join: "left", ...editorShot({ size: 104, lines: [[["Your", 1], ["name.", 3]], [["Your", hit(2)], ["logo.", hit(2) + 2]], [["Your", hit(3.75)], ["colors.", hit(3.75) + 2, "accent"]]], name: 0.5, logo: 2, palettes: [[3.75, "borealis"], [4.75, "midnight-sun"]] }) },
    {
      id: "themes",
      at: 6,
      join: "in",
      ...themesShot({
        lit: [[2, "neon"], [4, "sakura"], [6, "blocky"], [9, "concrete"]],
        pace: 1.3,
        lines: [[["23", 1], ["themes.", 3]], [["Make", hit(1)], ["it", hit(1) + 2], ["yours.", hit(1) + 4, "accent"]]],
      }),
    },
    { id: "domain", at: 17.5, join: "in", ...domainShot({ at: 1.5, lines: [[["Your", 1], ["own", 3]], [["domain.", hit(0.75), "accent"]]] }) },
  ]),
  ...asIs(section(72, CHECKOUT)),
  ...section(96, WORLDWIDE),
  {
    id: "stripe",
    at: 107,
    join: "left",
    ...stripeShot({
      payments: [[2, payment("prod_mvp", "Steve", SALE.total)], [4, payment("prod_legend", "Alex")], [6, payment("prod_key_epic", "Herobrine")], [8, payment("prod_vip", "Zuri")], [10, payment("prod_key_vote", "Kai")]],
      lines: [[["Paid", 1], ["straight", 3]], [["to", hit(1)], ["your", hit(1) + 2], ["Stripe.", hit(1) + 4, "accent"]]],
      sub: [["quickshop", hit(5)], ["never", hit(5) + 2], ["holds", hit(5) + 4], ["your", hit(5) + 6], ["money.", hit(5) + 8]],
    }),
  },
  { id: "command", at: 120, join: "in", free: true, ...commandShot({ text: SALE.command, start: 0.5, end: 3, before: ["crate key give Kai vote 5", "lp user Alex parent add legend"], lines: [[["The", 1], ["command", 3]], [["runs.", hit(1), "accent"]]] }) },
  { id: "steve", at: 123.5, join: "in", free: true, ...steveShot({ drop: 0.5, lines: [[["Delivered.", hit(0.5)]], [["In", hit(1.5)], ["game.", hit(1.5) + 3, "accent"]]] }) },
  {
    id: "inventory",
    at: 130,
    join: "down",
    ...inventoryShot({
      gifts: [{ at: 0.25, art: "site/items/epic-key.png", count: 1, slot: 3 }, { at: 1, art: "mc/item_diamond.png", count: 64, slot: 4 }, { at: 1.75, art: "mc/item_golden_apple.png", count: 8, slot: 5 }],
      lines: [[["Keys.", hit(0.25)], ["Items.", hit(1)]], [["Kits.", hit(1.75), "accent"]]],
    }),
  },
  {
    id: "chat",
    at: 134,
    join: "up",
    ...chatShot({
      sales: [{ at: 0.25, player: "Steve", product: "MVP rank" }, { at: 1, player: "Alex", product: "Legend rank" }, { at: 1.5, player: "Kai", product: "Vote key x5" }, { at: 2, player: "Zuri", product: "VIP rank" }],
      lines: [[["Every", 1], ["order.", 3]], [["By", hit(1)], ["itself.", hit(1) + 3, "accent"]]],
    }),
  },
  {
    id: "network",
    at: 138,
    join: "in",
    ...networkShot({
      orders: [
        { at: 2, server: 0, art: "mvp-rank", command: "lp user Steve parent add mvp" },
        { at: 3, server: 1, art: "epic-key", command: "crate key give Alex epic 1" },
        { at: 4, server: 2, art: "vote-key", command: "crate key give Kai vote 5" },
        { at: 5, server: 0, art: "legend-rank", command: "lp user Alex parent add legend" },
        { at: 6, server: 1, art: "vip-rank", command: "lp user Zuri parent add vip" },
        { at: 7, server: 2, art: "epic-key", command: "crate key give Steve epic 1" },
        { at: 8, server: 0, art: "vote-key", command: "crate key give Alex vote 5" },
        { at: 9, server: 1, art: "mvp-rank", command: "lp user Kai parent add mvp" },
      ],
      long: true,
      lines: [[["One", 1], ["plugin.", 3]], [["Your", hit(1.5) + 1], ["whole", hit(1.5) + 3], ["network.", hit(1.5) + 5, "accent"]]],
    }),
  },
  {
    id: "servers",
    at: 148,
    join: "left",
    ...serversShot({ lines: [[["Every", 1], ["server.", 3]], [["One", hit(1)], ["store.", hit(1) + 3, "accent"]]], sub: [["1", hit(1.75)], ["on", hit(1.75) + 1], ["Free,", hit(1.75) + 2], ["5", hit(2.25)], ["on", hit(2.25) + 1], ["Pro,", hit(2.25) + 2], ["unlimited", hit(2.75)], ["on", hit(2.75) + 2], ["Network.", hit(2.75) + 3]] }),
  },
  ...section(154, DASHBOARD),
  ...section(175, AUTOPILOT),
  ...section(187, IMPORT),
  ...section(194, PRICING),
  { id: "end", at: 201, join: "fold", ...endShot({ click: 4 }) },
];
