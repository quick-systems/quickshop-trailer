import { showcaseSample } from "@/lib/showcase-sample";
import { asset } from "../core/asset";

// One set of demo data for every film: the same store, players and prices.
export type DemoProduct = { id: string; name: string; price: number; priceLabel: string; compareAtLabel: string | null; description: string; icon: string };
const PRODUCTS = (showcaseSample("en").products as DemoProduct[]).map((p) => ({ ...p, icon: asset(p.icon.replace(/^https?:\/\/[^/]+/, "")) }));
export type ProductId = "vip" | "mvp" | "legend" | "key_vote" | "key_epic" | "trail";
export const product = (id: ProductId) => PRODUCTS.find((p) => p.id === `prod_${id}`)!;

export const STORE = "Blockhaven";
// The sale every film follows: Steve buys the MVP rank.
export const SALE = { player: "Steve", rank: "MVP", product: product("mvp"), price: 9.99, command: "lp user {player} parent add mvp", ran: "lp user Steve parent add mvp" } as const;
