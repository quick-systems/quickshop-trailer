import type { Tint } from "../core/ui";
import type { Shot } from "../kit/reel";
import { byHandShot } from "../shots/ByHand";
import { endCard } from "../shots/EndCard";
import { journeyShot } from "../shots/Journey";

const RED: Tint = { a: "#6e1f2c", b: "#f0705f" };

// Ranks by hand against ranks by themselves.
export const byHand: Shot[] = [
  { id: "chat", at: 0, free: true, tint: RED, ...byHandShot({ rows: ["Still giving", "out ranks", "*by hand?*"], size: [146, 146], lands: [-1, 2, 4] }) },
  {
    id: "journey",
    at: 7,
    free: true,
    ...journeyShot({
      says: [
        { rows: ["quickshop", "*does it for you.*"], scale: [1, 0.63], size: [176, 180], logo: true, notes: [{ text: "Webstore for Minecraft servers", size: 57, gap: 0.45 }], at: 0.1, out: 6.4 },
        { rows: ["Player pays.", "*Rank arrives.*"], size: [140, 143], at: 7, out: 18 },
      ],
      close: 7,
      buy: { turn: 8, pay: 10, paid: 11 },
      game: { dive: 12.3, land: 14 },
      to: "logo",
    }),
  },
  { id: "end", at: 26, free: true, ...endCard() },
];
