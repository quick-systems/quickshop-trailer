import { asset } from "../core/asset";

export const productImage = (url: unknown) => (typeof url === "string" && url ? asset(url) : null);
