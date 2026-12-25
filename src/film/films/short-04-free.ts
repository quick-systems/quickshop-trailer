import type { Shot } from "../kit/reel";
import { endCard } from "../shots/EndCard";
import { hookShot } from "../shots/Hook";
import { journeyShot } from "../shots/Journey";
import { priceShot } from "../shots/Price";

// What it does and what it costs.
export const free: Shot[] = [
  { id: "hook", at: 0, free: true, ...hookShot({ rows: ["A webstore for", "your *Minecraft*", "*server.*"], size: [130, 130], brand: true, way: -1 }) },
  {
    id: "journey",
    at: 7,
    free: true,
    ...journeyShot({
      says: [{ rows: ["Players buy ranks.", "*They get them.*"], size: [106, 107], at: 0.1, out: 9 }],
      close: 0,
      buy: { turn: 1.5, pay: 3.25, paid: 4 },
      game: { dive: 5, land: 6 },
      to: "lens",
    }),
  },
  {
    id: "price",
    at: 17,
    free: true,
    ...priceShot({
      from: "lens",
      figure: [{ x: 1370, y: 500, size: 640 }, { x: 472, y: 560, size: 640 }],
      under: { rows: ["$0 a month.", "*5% per sale.*"], size: [128, 129], y: [330, 960], notes: [{ text: "Stripe fees are separate.", size: 48, gap: 0.8 }, { text: "Paid plans from $12 go down to 0%.", size: 48, gap: 0.2, dim: true }] },
    }),
  },
  { id: "end", at: 26, free: true, ...endCard() },
];
