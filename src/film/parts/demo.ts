import { showcaseSample } from "@/lib/showcase-sample";
import { asset } from "../core/asset";

// One set of demo data for every film: the same store, players, prices and totals.
export type DemoProduct = { id: string; name: string; price: number; priceLabel: string; compareAtLabel: string | null; description: string; icon: string };
export const PRODUCTS = (showcaseSample("en").products as DemoProduct[]).map((p) => ({ ...p, icon: asset(p.icon.replace(/^https?:\/\/[^/]+/, "")) }));
export const product = (id: "prod_vip" | "prod_mvp" | "prod_legend" | "prod_key_vote" | "prod_key_epic" | "prod_trail") => PRODUCTS.find((p) => p.id === id)!;

export const STORE = "Blockhaven";
export const DOMAIN = "play.example.net";
// The sale every film follows: Steve buys the MVP rank, with this code in the checkout of the main film.
export const SALE = { player: "Steve", product: "prod_mvp", price: 9.99, code: "SUMMER10", percent: 10, total: 8.99, command: "lp user Steve parent add mvp" } as const;
// Total of the last 30 days on the dashboard and in the Stripe panel.
export const TOTAL = 621.72;
