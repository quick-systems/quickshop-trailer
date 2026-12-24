import { memo, useMemo } from "react";
import { formatMoney } from "@/lib/currencies";
import { Storefront, type Product } from "../core/store";
import { Viewport } from "../core/viewport";
import { SALE } from "./demo";

// The MVP rank as the same store shows it in other languages and currencies. Names and prices are the seller's own, the rest is the storefront's.
export type Market = { locale: string; label: string; currency: string; name: string; price: number; was: number };
export const MARKETS: Market[] = [
  { locale: "en", label: "English", currency: "USD", name: "MVP rank", price: 9.99, was: 12.99 },
  { locale: "de", label: "Deutsch", currency: "EUR", name: "MVP-Rang", price: 8.99, was: 11.99 },
  { locale: "pl", label: "Polski", currency: "PLN", name: "Ranga MVP", price: 39.99, was: 49.99 },
  { locale: "ja", label: "日本語", currency: "JPY", name: "MVPランク", price: 1500, was: 1980 },
  { locale: "pt", label: "Português", currency: "BRL", name: "Cargo MVP", price: 49.9, was: 64.9 },
  { locale: "sv", label: "Svenska", currency: "SEK", name: "MVP-rank", price: 109, was: 139 },
  { locale: "fr", label: "Français", currency: "EUR", name: "Grade MVP", price: 8.99, was: 11.99 },
  { locale: "cs", label: "Čeština", currency: "CZK", name: "Hodnost MVP", price: 229, was: 299 },
  { locale: "en", label: "English", currency: "GBP", name: "MVP rank", price: 7.99, was: 9.99 },
  { locale: "es", label: "Español", currency: "EUR", name: "Rango MVP", price: 8.99, was: 11.99 },
];

export const LOCALE = { w: 310, h: 290 };
const HIDE: ("motd" | "buyers")[] = ["motd", "buyers"];
const CSS = `
.locale-card .qs-store.qs-store.qs-store{background:none!important;min-height:0!important;padding:0!important}
.locale-card .qs-store::before,.locale-card .qs-store::after,.locale-card .qs-header,.locale-card .qs-store.qs-store.qs-store>.qs-layer,.locale-card .qs-tabs,.locale-card .qs-toolbar,.locale-card .qs-redeem,.locale-card .qs-section:not(.qs-section-products),.locale-card .qs-card-desc{display:none!important}
.locale-card .qs-wrap,.locale-card .qs-section,.locale-card .qs-grid{padding:0!important;margin:0!important;max-width:none!important}
.locale-card .qs-card{height:${LOCALE.h}px;box-sizing:border-box}
.locale-card .qs-card-media{height:110px!important;aspect-ratio:auto!important}
.locale-card .qs-card-media img{scale:0.84}
.locale-card .qs-card-name{font-size:25px!important}
.locale-card .qs-card-price{font-size:34px!important;white-space:nowrap}
.locale-card .qs-card-was{font-size:20px!important}
.locale-card .qs-btn{font-size:19px!important;white-space:nowrap}
`;
const Shown = memo(Storefront);

export const LocaleCard: React.FC<{ market: Market }> = ({ market: m }) => {
  const products = useMemo(() => (list: Product[]) => list.filter((p) => p.id === SALE.product).map((p) => ({ ...p, name: m.name, price: m.price, priceLabel: formatMoney(m.price, m.currency), compareAtLabel: formatMoney(m.was, m.currency) })), [m]);
  return (
    <Viewport className="locale-card" width={LOCALE.w} height={LOCALE.h}>
      <style>{CSS}</style>
      <Shown theme="aurora" language={m.locale} hide={HIDE} products={products} />
      {[m.label, m.currency].map((text, i) => (
        <span key={i} className="font-semibold text-white" style={{ position: "absolute", [i ? "right" : "left"]: 13, top: 13, zIndex: 9, padding: "4px 11px", borderRadius: 99, fontSize: 16, lineHeight: 1.3, background: "rgba(5,5,7,0.72)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.16)" }}>
          {text}
        </span>
      ))}
    </Viewport>
  );
};
