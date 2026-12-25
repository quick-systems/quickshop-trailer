import { useCurrentFrame } from "remotion";
import type { Shot } from "../kit/reel";
import { beat, hit } from "../kit/time";
import { COMMAND_PANEL, CommandPanel } from "../parts/Command";
import { DASH, OrdersPanel } from "../parts/Dash";
import { SALE } from "../parts/demo";
import { buyShot, paidShot } from "../shots/Buy";
import { chatShot, commandShot, inventoryShot, keyCues, steveShot, typing } from "../shots/Delivered";
import { endShot } from "../shots/End";
import { networkShot } from "../shots/Network";
import { panelShot } from "../shots/Panel";
import { byHandShot, pileShot } from "../shots/Pile";
import { rainShot } from "../shots/Rain";
import { waitingShot } from "../shots/Servers";
import { wordsShot } from "../shots/Words";
import type { Cue } from "../Sound";

const TINT = { a: "#7c2a10", b: "#fb8a4c" };

const ADDTEMP = "lp user {player} parent addtemp vip 30d";
const TYPED = typing(ADDTEMP, 4, hit(3));

const Thirty: React.FC = () => {
  const t = useCurrentFrame();
  return <CommandPanel text={ADDTEMP.slice(0, TYPED.filter((k) => k <= t).length)} />;
};
const Orders: React.FC = () => <OrdersPanel t={useCurrentFrame()} at={(i) => 2 + i * 4} done={(i) => Math.round(beat(1.5 + i * 0.5))} />;

// 70 beats, 30 seconds.
const shots: Shot[] = [
  { id: "pile", at: 0, ...pileShot({ standing: 4, every: 0.75, size: 112, lines: [[["Still", -1], ["giving", -1], ["out", -1]], [["ranks", -1], ["by", -1], ["hand?", -1, "accent"]]] }) },
  { id: "by-hand", at: 5, join: "left", ...byHandShot({ beats: 4, lines: [[["Every", 1], ["rank.", 3]], [["Every", hit(1)], ["time.", hit(1) + 3, "accent"]]] }) },
  { id: "smash", at: 9, join: "out", ...pileShot({ standing: 10, every: 0.5, smash: 1.5, word: "Enough." }) },
  { id: "buy", at: 11.75, join: "in", ...buyShot({ theme: "contour", click: 4.25, lines: [[["Let", 0], ["your", 1], ["store", 2]], [["do", 3], ["it.", 5, "accent"]]] }) },
  { id: "paid", at: 17, join: "in", ...paidShot({}) },
  { id: "command", at: 19, join: "in", ...commandShot({ text: SALE.command, end: 3, before: ["crate key give Kai vote 5", "lp user Alex parent add legend"], lines: [[["The", 1], ["command", 3]], [["runs", hit(1)], ["itself.", hit(1) + 2, "accent"]]] }) },
  { id: "steve", at: 22.5, join: "in", ...steveShot({ drop: 0.5, lines: [[["Delivered.", hit(0.5)]], [["In", hit(1.5)], ["game.", hit(1.5) + 3, "accent"]]] }) },
  {
    id: "inventory",
    at: 28,
    join: "down",
    ...inventoryShot({
      gifts: [{ at: 0.75, art: "site/items/epic-key.png", count: 1, slot: 3 }, { at: 1.75, art: "mc/item_diamond.png", count: 64, slot: 4 }, { at: 2.75, art: "mc/item_golden_apple.png", count: 8, slot: 5 }],
      lines: [[["Keys.", hit(0.75)], ["Items.", hit(1.75)]], [["Kits.", hit(2.75), "accent"]]],
    }),
  },
  {
    id: "chat",
    at: 32,
    join: "up",
    ...chatShot({
      sales: [{ at: 0.25, player: "Steve", product: "MVP rank" }, { at: 1, player: "Alex", product: "Legend rank" }, { at: 1.5, player: "Kai", product: "Vote key x5" }, { at: 2, player: "Zuri", product: "VIP rank" }, { at: 3, player: "Herobrine", product: "Epic key" }],
      lines: [[["Every", 1], ["order.", 3]], [["By", hit(1)], ["itself.", hit(1) + 3, "accent"]]],
    }),
  },
  { id: "waiting", at: 36, join: "left", ...waitingShot({ online: 2.5, delivered: 4, lines: [[["Server", 1], ["off?", 3]], [["The", hit(1)], ["order", hit(1) + 2], ["waits.", hit(1) + 4, "accent"]]], size: 116 }) },
  {
    id: "network",
    at: 42,
    join: "in",
    ...networkShot({
      orders: [
        { at: 1, server: 0, art: "legend-rank", command: "lp user Alex parent add legend" },
        { at: 2, server: 1, art: "mvp-rank", command: "lp user Steve parent add mvp" },
        { at: 3, server: 2, art: "vote-key", command: "crate key give Kai vote 5" },
        { at: 4, server: 0, art: "epic-key", command: "crate key give Steve epic 1" },
      ],
      lines: [[["On", 1], ["every", 3]], [["server.", hit(1), "accent"]]],
    }),
  },
  {
    id: "thirty-days",
    at: 47.5,
    join: "right",
    ...panelShot({
      ...COMMAND_PANEL,
      lines: [[["30-day", 1], ["VIP?", 3]], [["Ends", hit(1)], ["by", hit(1) + 2], ["itself.", hit(1) + 4, "accent"]]],
      scale: [2.4, 2.6],
      looks: [{ at: 3, x: 175, y: 105, zoom: 1.12 }],
      Panel: Thirty,
      cues: keyCues(ADDTEMP, TYPED),
    }),
  },
  {
    id: "orders",
    at: 52,
    join: "left",
    ...panelShot({
      ...DASH,
      lines: [[["You", 1], ["see", 3]], [["every", hit(0.75)], ["one.", hit(0.75) + 2, "accent"]]],
      scale: [2.4, 2.5],
      lean: -1,
      Panel: Orders,
      cues: [0, 1, 2, 3, 4].map((i): Cue => ({ at: Math.round(beat(1.5 + i * 0.5)), sound: "toggle", event: "order turns to Delivered", gain: -2 - (i % 2), pan: 0.15 })),
    }),
  },
  { id: "words", at: 56, join: "in", ...wordsShot([{ at: 0, lines: [["No"], ["typing."]], size: [250, 260], tilt: 6 }, { at: 2.5, lines: [["It"], ["delivers."]], size: [260, 206], accent: true, tilt: -5 }]) },
  { id: "rain", at: 61, join: "out", ...rainShot({ count: 9, lines: [[["Day", 1], ["and", 3]], [["night.", hit(0.75), "accent"]]] }) },
  { id: "end", at: 65, join: "in", ...endShot({ click: 3, quick: true }) },
];
export const delivery: Shot[] = shots.map((s) => ({ tint: TINT, ...s }));
