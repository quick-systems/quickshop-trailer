import type { Shot } from "../kit/reel";
import { endCard } from "../shots/EndCard";
import { hookShot } from "../shots/Hook";
import { journeyShot } from "../shots/Journey";
import { NAME, SELL } from "./lines";

// Steve buys the MVP rank. The drop falls on the moment it lands on him, at beat 24.
export const flagship: Shot[] = [
  { id: "hook", at: 0, free: true, ...hookShot(SELL) },
  {
    id: "journey",
    at: 7,
    free: true,
    ...journeyShot({
      says: [
        { ...NAME, at: 0.1, out: 6.5 },
        { rows: ["A player", "buys *a rank.*"], size: [146, 146], at: 7, out: 15 },
        { rows: ["It shows up", "*in game.*", "By itself."], size: [150, 158], at: 17, out: 24.8 },
        { rows: ["The money", "goes to", "your *Stripe.*"], size: [150, 150], at: 25.2, out: 30.3 },
      ],
      close: 7,
      buy: { add: 9.5, turn: 10, pay: 12.25, paid: 13 },
      game: { dive: 15.4, land: 17 },
      money: { up: 25, row: 27 },
      to: "logo",
    }),
  },
  { id: "end", at: 38, free: true, ...endCard() },
];
