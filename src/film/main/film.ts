import { longOf, type Part } from "../brand/kit";
import { chain, store } from "../shorts/01-flagship";
import { sale } from "../shorts/04-payouts";
import { prices } from "../shorts/05-start-free";
import { steps } from "../shorts/06-four-steps";
import { looks } from "../shorts/09-themes";
import { network } from "../shorts/10-network";

// One purchase from its beginning to its end: the store, the four steps that open it, Steve who buys the rank those steps made, the rank in the game, and what is left of his money. Then two extras, the price, and the card.
const parts: Part[] = [
  { id: "the store", ...store, at: 0, says: [{ rows: ["Sell ranks", "on your server."], sub: "A web store for Minecraft servers." }] },
  {
    id: "four steps",
    ...steps,
    at: 12,
    way: { kind: "through", spot: { x: 700, y: 1350 }, solid: true },
    says: [
      { rows: ["1. Create", "the store."] },
      { rows: ["2. Add the plugin,", "paste your key."], size: 98, sub: "Java: Spigot, Paper, Folia, Velocity", at: 8.9 },
      { rows: ["3. Connect", "Stripe."], at: 24.7 },
      { rows: ["4. Add a rank", "and its command."], size: 98, at: 32.7 },
    ],
  },
  { id: "Steve", ...chain, at: 60, way: { kind: "whip", dir: 1 }, says: [{ rows: ["Steve buys", "MVP."] }, { rows: ["Delivered", "in game."], at: 8.15 }] },
  { id: "the receipt", ...sale, at: 78, from: 7, way: { kind: "crane", dir: 1 }, says: [{ rows: ["$9.49 goes to", "your Stripe."], sub: "Before Stripe's own fee." }] },
  { id: "themes", ...looks, at: 97, from: 12.4, way: { kind: "whip", dir: 1 }, says: [{ rows: ["23 themes,", "18 of them free."], size: 98, sub: "Premium themes need Pro." }] },
  { id: "networks", ...network, at: 109.6, from: 25.3, way: { kind: "crane", dir: 1 }, says: [{ rows: ["One store for", "your network."], sub: "Needs Pro or Network." }] },
  { id: "plans", ...prices, at: 123, from: 14.8, way: { kind: "whip", dir: -1 }, says: [{ rows: ["Bigger plan,", "smaller fee."], sub: "Plus Stripe's fees." }] },
];
export const main = longOf({ id: "main", parts, end: 143, out: { kind: "back", spot: { x: 506, y: 1040 } } });
