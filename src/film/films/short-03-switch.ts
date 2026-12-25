import type { Tint } from "../core/ui";
import { MEADOW } from "../island/voxel";
import type { Shot } from "../kit/reel";
import { endCard } from "../shots/EndCard";
import { hookShot } from "../shots/Hook";
import { journeyShot } from "../shots/Journey";
import { shelfShot } from "../shots/Shelf";

const BLUE: Tint = { a: "#143a8a", b: "#60a5fa" };

// For owners who already sell somewhere else. An import brings the packages, hidden; their commands are added by the owner.
export const switching: Shot[] = [
  { id: "hook", at: 0, free: true, tint: BLUE, ...hookShot({ rows: ["Minecraft server", "on *Tebex* or", "*CraftingStore?*"], size: [116, 116], way: -1, spec: MEADOW, brand: "Webstore for Minecraft servers", low: 40 }) },
  {
    id: "store",
    at: 7,
    free: true,
    ...journeyShot({ says: [{ rows: ["Try *quickshop,*", "a webstore for", "Minecraft servers."], scale: [1, 0.76, 0.76], size: [124, 126], logo: true, at: 0.1, out: 5.4 }], close: 1e5, to: "lens" }),
  },
  {
    id: "import",
    at: 13,
    free: true,
    ...shelfShot({
      says: [
        { rows: ["Import your", "*packages.*"], size: [150, 150], at: 0, out: 4.4 },
        { rows: ["Add commands.", "*Go live.*"], size: [120, 120], at: 4.9, out: 9.1 },
      ],
      enter: [1, 1.75, 2.5],
      select: 4.9,
      show: 6,
      live: [6.5, 7, 7.5],
      to: "lens",
    }),
  },
  {
    id: "sale",
    at: 22.75,
    free: true,
    ...journeyShot({
      says: [{ rows: ["Player pays.", "*Rank arrives.*"], size: [140, 143], at: 0.1, out: 4.6 }],
      close: 0,
      buy: { turn: -1, pay: 0.8, paid: 1.25 },
      game: { dive: 2.1, land: 3 },
      to: "logo",
    }),
  },
  { id: "end", at: 28, free: true, ...endCard("Import is free.") },
];
