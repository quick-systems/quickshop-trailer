import type { Shot } from "../kit/reel";
import { endCard } from "../shots/EndCard";
import { hookShot } from "../shots/Hook";
import { journeyShot } from "../shots/Journey";
import { priceShot } from "../shots/Price";
import { wallShot } from "../shots/Wall";
import { NAME, SELL } from "./lines";

// The whole story in 40 seconds: add a rank, a player buys it, he has it, the money is there. The second drop falls on the landing, at beat 44.
export const main: Shot[] = [
  { id: "hook", at: 0, free: true, ...hookShot(SELL) },
  {
    id: "journey",
    at: 7,
    free: true,
    ...journeyShot({
      says: [
        { ...NAME, at: 0.1, out: 8.5 },
        { rows: ["1. Add", "your *rank.*"], size: [168, 158], at: 9, out: 20.5 },
        { rows: ["2. A player", "*buys it.*"], size: [156, 144], at: 21, out: 34.6 },
        { rows: ["3. It shows up", "*in game.*"], size: [132, 140], at: 37, out: 46.7 },
        { rows: ["The money", "goes to", "your *Stripe.*"], size: [150, 150], at: 47.2, out: 57.3 },
      ],
      make: { turn: 9, name: 11, price: 13, art: 15, add: 18 },
      close: 21,
      buy: { add: 25, turn: 26, pay: 30, paid: 31 },
      game: { dive: 35, land: 37 },
      money: { up: 47, row: 50 },
      to: "lens",
    }),
  },
  { id: "themes", at: 65, free: true, ...wallShot({ rows: ["Make it look", "like *your*", "*server.*"], size: [146, 146], notes: [{ text: "23 themes", size: 72 }, { text: "Some themes need Pro", size: 40, dim: true }] }) },
  {
    id: "price",
    at: 75,
    free: true,
    ...priceShot({
      top: { rows: ["Start *free.*"], size: [176, 172], y: [130, 262] },
      figure: [{ x: 1370, y: 520, size: 620 }, { x: 462, y: 800, size: 600 }],
      under: { rows: ["$0 a month,", "*5% per sale.*"], size: [118, 126], y: [420, 1130], notes: [{ text: "Stripe fees are separate", size: 48, dim: true }] },
    }),
  },
  { id: "end", at: 84, free: true, ...endCard() },
];
