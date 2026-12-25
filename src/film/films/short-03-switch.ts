import type { Scene } from "../kit/world";
import { endScene } from "../scenes/EndCard";
import { importScene, shelfLeft } from "../scenes/Import";

// For owners who already sell somewhere else. An import brings the packages, hidden; the owner adds their commands and shows them.
export const switching: Scene[] = [
  importScene({
    id: "import",
    at: 0,
    opens: true,
    says: [
      { rows: ["Selling on *Tebex*", "or *CraftingStore?*"], size: [92, 104], out: 7 },
      { rows: ["Move to *quickshop.*", "The webstore for", "Minecraft servers."], size: [88, 98], scale: [1, 0.86, 0.86], at: 7.1, out: 12 },
      { rows: ["Import your", "*packages.*"], size: [130, 146], at: 12.1, out: 19.25 },
      { rows: ["Add your", "commands.", "*Go live.*"], size: [118, 114], at: 19.35 },
    ],
    rows: [-1, 2, 4],
    shelf: 7.5,
    slots: [8.4, 9.6, 10.75],
    docks: [13.75, 15.25, 16.75],
    middle: 17,
    command: { at: 19.25, type: 20, every: 1, show: 23.5 },
  }),
  endScene({ at: 27.5, from: shelfLeft(true), first: "Import is free." }),
];
