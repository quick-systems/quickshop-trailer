import { createContext, memo, useMemo } from "react";
import { renderStorefront } from "@/components/storefront/StorefrontView";
import StorefrontMotd from "@/components/storefront/StorefrontMotd";
import { showcaseSample } from "@/lib/showcase-sample";
import { storefrontLook } from "@/lib/storefront-look";
import { placeWidgetSections } from "@/lib/store-widgets";
import { applyPalette, themeFromData } from "@/lib/theme-schema";
import { toContainer } from "../../../scripts/container-css.cjs";
import themes from "../generated/themes.json";
import { asset } from "./asset";

type Look = { css: string; className: string; attributes: Record<string, string>; sections: unknown; catalog: unknown; heroStyle: string };
const looks = new Map<string, Look>();

// The live site's own look of a published theme, with its rules kept to one store so two themes can share a frame.
// `front` keeps the products in a plain grid on the first page, also in a theme that opens with its categories or a large first product.
type Definition = { layout: { navigation: object; products: object } };
const lookOf = (id: string, palette?: string, front = false): Look => {
  const key = `${id}-${palette ?? "default"}${front ? "-front" : ""}`;
  const known = looks.get(key);
  if (known) return known;
  const own = (themes as unknown as Record<string, Definition>)[id];
  const definition = front ? { ...own, layout: { ...own.layout, navigation: { ...own.layout.navigation, style: "pills" }, products: { ...own.layout.products, layout: "grid" } } } : own;
  const theme = applyPalette(themeFromData({ schemaVersion: 2, definition }), palette ?? null);
  const look = storefrontLook(theme) as Look;
  const css = toContainer(look.css);
  // Named animations stay outside @scope, where they are allowed.
  const frames: string[] = [];
  const rules = css.replace(/@(?:-webkit-)?keyframes[^{]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, (k) => (frames.push(k), ""));
  const scoped = { ...look, css: `${frames.join("")}@scope (.store-${key}) {${rules}}` };
  looks.set(key, scoped);
  return scoped;
};

// The theme every store of a film wears, and the colours that belong to it.
export const Theme = createContext("aurora");
export const coloursOf = (id: string) => (themes as unknown as Record<string, { tokens: { colors: Record<"bg" | "card" | "accent" | "accent2", string> } }>)[id].tokens.colors;

export type StoreProps = {
  theme: string;
  palette?: string;
  front?: boolean;
  locale?: string;
  // Language of the storefront itself, for one the demo catalog is not translated to.
  language?: string;
  name?: string;
  logo?: string;
  hide?: ("motd" | "buyers")[];
  buyers?: { nickname: string; total: string }[];
  products?: (list: Product[]) => Product[];
  // Groups the products are sorted into, one per game mode of the server.
  categories?: { id: string; name: string; icon: string | null }[];
  // What the store shows beside its products, in the form the site's own server gives it.
  widgets?: { goal?: { title: string | null; mode: "amount" | "percent"; percent: number; bar: number; raised?: string; target?: string }; recent?: { name: string | null; product: string; ago: string }[] };
};
export type Product = { id: string; name: string; price: number; priceLabel: string; compareAtLabel: string | null; description: string; [key: string]: unknown };

const NONE: NonNullable<StoreProps["hide"]> = [];
// The film calls two of the demo buyers by names that belong to nobody well known.
const FILM_NAMES: Record<string, string> = { Notch: "Kai", Jeb_: "Zuri" };

export const Storefront: React.FC<StoreProps> = memo(({ theme, palette, front, locale = "en", language, name, logo, hide = NONE, products, categories, widgets, buyers }) => {
  const look = lookOf(theme, palette, front);
  const sample = useMemo(() => showcaseSample(locale), [locale]);
  return (
    <div className={`store-${theme}-${palette ?? "default"}${front ? "-front" : ""}`}>
      {renderStorefront({
        look: widgets ? { ...look, sections: placeWidgetSections(look.sections, { goal: Boolean(widgets.goal), recent: Boolean(widgets.recent) }) } : look,
        shop: { ...sample.shop, locale: language ?? sample.shop.locale, name: name ?? sample.shop.name, logo: asset(logo ?? sample.shop.logo) },
        products: products ? products(sample.products) : sample.products,
        categories: categories ?? sample.categories,
        topBuyers: buyers ?? (hide.includes("buyers") ? [] : sample.topBuyers.map((b: { nickname: string }) => ({ ...b, nickname: FILM_NAMES[b.nickname] ?? b.nickname }))),
        players: sample.players,
        motd: sample.motd && !hide.includes("motd") ? <StorefrontMotd key="motd" motd={sample.motd} /> : null,
        preview: true,
        ...(widgets ? { widgets } : {}),
      })}
    </div>
  );
});
