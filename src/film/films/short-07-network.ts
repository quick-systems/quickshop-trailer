import type { Shot } from "../kit/reel";
import { hit } from "../kit/time";
import { steveShot } from "../shots/Delivered";
import { endShot } from "../shots/End";
import { networkShot } from "../shots/Network";
import { limitsShot, multiplyShot, raceShot } from "../shots/NetworkShort";
import { serversShot } from "../shots/Servers";
import { wordsShot } from "../shots/Words";

const TINT = { a: "#0b4f5c", b: "#22d3ee" };

// 35 beats, 15 seconds.
const shots: Shot[] = [
  { id: "multiply", at: 0, ...multiplyShot({ beats: 5, steps: [1, 2, 3], size: 136, lines: [[["More", -1], ["than", -1]], [["one", -1], ["server?", -1, "accent"]]] }) },
  { id: "plugin", at: 5, join: "in", ...wordsShot([{ at: 0, lines: [["One"], ["plugin."]], size: [260, 246], accent: true }, { at: 2.5, lines: [["Spigot."], ["Paper."], ["Folia."], ["Velocity."]], size: [200, 190], tilt: 6 }], -1, true) },
  {
    id: "orders",
    at: 10,
    join: "in",
    ...networkShot({
      orders: [
        { at: 1, server: 0, art: "vip-rank", command: "lp user Steve parent add vip" },
        { at: 2, server: 1, art: "legend-rank", command: "lp user Alex parent add legend" },
        { at: 3, server: 2, art: "vote-key", command: "crate key give Kai vote 5" },
        { at: 4, server: 1, art: "vip-rank", command: "lp user Zuri parent add vip" },
      ],
      long: true,
      lines: [[["Every", 1], ["order", 3]], [["finds", hit(0.75)], ["its", hit(0.75) + 2], ["server.", hit(0.75) + 4, "accent"]]],
    }),
  },
  { id: "race", at: 15, join: "in", ...raceShot({ wins: [[1.5, 0], [2, 2], [2.5, 1], [3, 2], [3.5, 0]], size: 150, lines: [[["All", 1], ["at", 3]], [["once.", hit(0.75), "accent"]]] }) },
  { id: "steve", at: 19, join: "in", ...steveShot({ drop: 0.5, rank: "VIP", art: "vip-rank", lines: [[["Delivered.", hit(0.5)]], [["In", hit(1.5)], ["game.", hit(1.5) + 3, "accent"]]], size: 150 }) },
  { id: "servers", at: 23, join: "left", ...serversShot({ at: [0.75, 1.5], lines: [[["All", 1], ["online.", 3]], [["One", hit(1)], ["screen.", hit(1) + 2, "accent"]]] }) },
  { id: "limits", at: 26.5, join: "in", ...limitsShot({ rows: [[0.25, "Free", "1 server"], [0.5, "Pro", "5 servers"], [0.75, "Network", "Unlimited"]], lines: [[["Servers", 1]], [["per", 3], ["store.", 4, "accent"]]], size: 150 }) },
  { id: "end", at: 30, join: "in", ...endShot({ click: 3, quick: true }) },
];
export const network: Shot[] = shots.map((s) => ({ tint: TINT, ...s }));
