export const SHOP_ID = "shop_5e1c9a2b7d40f3a8";

const router = { push: () => undefined, replace: () => undefined, refresh: () => undefined, back: () => undefined, prefetch: () => undefined };
const search = new URLSearchParams();

export const useRouter = () => router;
export const useParams = () => ({ id: SHOP_ID, type: "shop" });
export const usePathname = () => `/app/shop/${SHOP_ID}`;
export const useSearchParams = () => search;
export const redirect = () => undefined;
export const notFound = () => undefined;
