import { useContext, useId, useRef } from "react";
import { coloursOf, Storefront, Theme, type StoreProps } from "../core/store";
import { Viewport } from "../core/viewport";
import { STORE } from "../parts/demo";
import { EMERALD } from "../parts/emerald";
import { usePictures } from "../parts/pictures";
import { Film } from "../state";
import { serializeCart } from "@/lib/storefront-cart";
import { clamp01, go, pop } from "../kit/ease";
import { flex, useT } from "./kit";

// A store keeps its own controls visible against any rule of a theme, so these have to weigh more than its own.
const ROOT = ".qs-store".repeat(6);
const heavy = (css: string) =>
  css.replace(/([^{}]+)\{/g, (_, list: string) => `${list.split(/,(?![^(]*\))/).map((s) => s.trim()).map((s) => (s.startsWith(".qs-store") ? s.replace(".qs-store", ROOT) : `${ROOT} ${s}`)).join(",")}{`);

// The storefront of quickshop with any of its state pinned, in a window of its own. `css` counts for this one only.
export const Shop: React.FC<Omit<StoreProps, "theme"> & { theme?: string; w: number; h?: number; scroll?: number; css?: string; state?: Record<string, unknown> }> = ({ w, h, scroll, css = "", state = {}, theme, ...store }) => {
  const root = useRef<HTMLDivElement>(null);
  const worn = useContext(Theme);
  usePictures(root);
  const own = `shop${useId().replace(/\W/g, "")}`;
  return (
    <Viewport className={own} width={w} height={h} scroll={scroll}>
      <style>{`@scope (.${own}) {${heavy(css)}}`}</style>
      <div ref={root}>
        <Film state={Object.fromEntries(Object.entries(state).map(([k, v]) => [`StorefrontProducts.${k}`, v]))}>
          <Storefront name={STORE} logo={EMERALD} hide={["motd", "buyers"]} theme={theme ?? worn} front {...store} />
        </Film>
      </div>
    </Viewport>
  );
};

// One product card of the store, large, without the page around it. Its window is as wide as the card and the picture takes the height that is left.
const CARD = (h: number) => `
.qs-store>.qs-layer,.qs-header,.qs-net,.qs-sub,.qs-toolbar,.qs-tabs,.qs-redeem,.qs-index,.qs-featured,.qs-section:not(.qs-section-products),.qs-section-products>*:not(:has(.qs-card)):not(.qs-grid),.qs-card~.qs-card{display:none!important}
.qs-store{min-height:0!important;background:none!important}
.qs-store::before,.qs-store::after{display:none!important}
.qs-section,.qs-wrap,.qs-grid{margin:0!important;padding:0!important;max-width:none!important}
.qs-grid{display:block!important}
.qs-card{height:${h}px!important;width:100%!important;max-width:none!important;margin:0!important;display:flex!important;flex-direction:column!important;box-sizing:border-box!important;animation:none!important;transform:none!important;opacity:1!important}
.qs-card-media{flex:1 1 0!important;min-height:0!important;height:auto!important;aspect-ratio:auto!important;width:100%!important}
.qs-card-body{flex:none!important}
`;
export const Card: React.FC<React.ComponentProps<typeof Shop> & { h: number }> = ({ css = "", h, ...rest }) => <Shop {...rest} h={h} css={CARD(h) + css} />;

// That card at the size of a film: its place on a panel, and the type of the store set for a phone.
const CSS = { w: 362, h: 348, zoom: 868 / 362 };
export const PRODUCT = { w: 868, h: Math.round(CSS.h * CSS.zoom), r: 34 };
const LARGE = `
.qs-card{padding:0!important;background:var(--qs-card)!important;border-radius:14px!important;overflow:hidden!important}
.qs-card-media{flex:none!important;height:134px!important}
.qs-card-body{padding:14px 20px 18px!important;display:block!important;text-align:left!important}
.qs-badges{position:absolute!important;left:14px;top:14px;margin:0!important;z-index:3}
.qs-badge{font-size:18px!important;padding:5px 12px!important;font-weight:700!important;letter-spacing:-.01em!important}
.qs-card-name{font-size:25px!important;margin:0!important;line-height:1.15!important}
.qs-card-price{font-size:36px!important;margin:4px 0 0!important;line-height:1.15!important;font-weight:700!important;letter-spacing:-.04em!important}
.qs-card-was{font-size:24px!important;margin-right:10px!important}
.qs-countdown{display:block!important;font-size:19px!important;font-weight:600!important;line-height:1.2!important;margin:7px 0 11px!important;white-space:nowrap!important;font-variant-numeric:tabular-nums}
.qs-card{position:relative!important}
.qs-card-body{flex:1 1 auto!important;position:static!important}
.qs-buy{margin:0!important;position:absolute!important;left:20px;right:20px;bottom:18px}
.qs-buy .qs-btn{height:46px!important;font-size:19px!important;width:100%!important;margin:0!important}`;
export const ProductCard: React.FC<{ products: StoreProps["products"]; css?: string; state?: Record<string, unknown> }> = ({ css = "", ...rest }) => (
  <div style={{ width: CSS.w, height: CSS.h, zoom: CSS.zoom }}>
    <Card w={CSS.w} h={CSS.h} css={LARGE + css} {...rest} />
  </div>
);

// The front page of the store as one slab of 868 px: its name and two products a row, each `card` css px high. Low cards get smaller type, so that their picture keeps its room. `at` is when each of them comes up.
const PAGE = { w: 434, gap: 14, pad: 16, zoom: 2 };
const pageHigh = (rows: number, card: number, head = 104) => (head + rows * card + (rows - 1) * PAGE.gap + PAGE.pad) * PAGE.zoom;
const PAGE_LOOK = (card: number, head: number) => `
.qs-net,.qs-sub,.qs-footer,.qs-toolbar,.qs-tabs,.qs-redeem,.qs-index,.qs-featured-title,.qs-card-desc,.qs-card-was,.qs-badges{display:none!important}
.qs-section:not(.qs-section-products),.qs-section-products>*:not(:has(.qs-card)):not(.qs-grid){display:none!important}
.qs-section{margin:0!important;padding:0!important}
.qs-wrap{padding:0 ${PAGE.pad}px!important;max-width:none!important}
.qs-header{height:${head}px!important;padding:0!important;margin:0!important;min-height:0!important;display:flex!important;align-items:center;justify-content:center;border:0!important}
.qs-brand{display:flex!important;flex-direction:row!important;align-items:center;justify-content:center;gap:14px;padding:0!important}
.qs-logo{width:56px!important;height:56px!important;margin:0!important}
.qs-title{font-size:38px!important;line-height:1!important;margin:0!important}
.qs-grid{display:grid!important;grid-template-columns:1fr 1fr!important;gap:${PAGE.gap}px!important;margin:0!important;padding:0!important}
.qs-card{height:${card}px!important;display:flex!important;flex-direction:column;box-sizing:border-box;margin:0!important;animation:none!important}
.qs-card-media{flex:1 1 0!important;min-height:0;height:auto!important;aspect-ratio:auto!important}
.qs-card-media img{scale:1.2}
.qs-card-body{flex:none!important;padding:10px 14px 14px!important;display:block!important}
.qs-card-name{font-size:22px!important;letter-spacing:-.02em!important;line-height:1.1!important;margin:0!important;white-space:nowrap}
.qs-card-price{font-size:26px!important;letter-spacing:-.03em!important;line-height:1.1!important;margin:3px 0 9px!important}
.qs-buy{margin:0!important;padding:0!important}
.qs-btn{white-space:nowrap!important;font-size:18px!important;height:42px!important;border-radius:12px!important;width:100%;display:flex!important;align-items:center!important;justify-content:center!important;line-height:1!important;padding:0!important}
${card < 200 ? ".qs-card-media img{object-fit:contain!important;height:100%!important;scale:1.75}.qs-card-body{padding:7px 12px 11px!important}.qs-card-name{font-size:20px!important}.qs-card-price{font-size:23px!important;margin:1px 0 7px!important}.qs-btn{height:36px!important;font-size:17px!important}" : ""}
`;
// What the front page of a theme needs besides, at the width of a phone.
// Themes that put the price on the picture have nothing between the name and the button.
const TAGGED = ".qs-card-name{margin:0 0 9px!important}";
const FIT: Record<string, string> = {
  kingdom: ".qs-title{font-size:29px!important}",
  deco: ".qs-btn{letter-spacing:.02em!important;font-size:15.5px!important}",
  neon: TAGGED,
  grove: TAGGED,
  blocky: TAGGED,
  lagoon: TAGGED,
};
const StorePage: React.FC<{ rows: number; card: number; head?: number; at?: readonly number[]; products?: StoreProps["products"]; css?: string; scroll?: number; high?: number; theme?: string; hide?: StoreProps["hide"] }> = ({ rows, card, head, at = [], products, css = "", scroll, high: own, theme, hide }) => {
  const t = useT();
  const worn = useContext(Theme);
  const come = at
    .map((k, i) => {
      const p = pop(t, k - 3, 14);
      return p >= 0.999 ? "" : `.qs-card:nth-child(${i + 1}){opacity:${clamp01(go(t, k - 3, 6)).toFixed(3)}!important;transform:translateY(${(90 * (1 - p)).toFixed(1)}px) scale(${(0.8 + 0.2 * p).toFixed(4)})!important}`;
    })
    .join("");
  const high = own ?? pageHigh(rows, card, head) / PAGE.zoom;
  return (
    <div style={{ width: PAGE.w, height: high, zoom: PAGE.zoom, background: coloursOf(theme ?? worn).bg }}>
      <Shop w={PAGE.w} h={high} theme={theme} scroll={scroll} {...(hide ? { hide } : {})} products={products} css={PAGE_LOOK(card, head ?? 104) + (FIT[theme ?? worn] ?? "") + css + come} />
    </div>
  );
};

// The page of the store in a browser, under the address every store of quickshop has. `press` is the button under the cursor, `cursor` its place on the window in px.
const ADDRESS = "quickshop.kotelek.dev/shop/shop_5e1c9a2b7d40f3a8";
export const BAR = 96;
export const Browser: React.FC<React.ComponentProps<typeof StorePage> & { h: number; cursor?: { x: number; y: number; down?: number }; children?: React.ReactNode }> = ({ h, cursor, children, ...page }) => (
  <div style={{ position: "absolute", inset: 0, background: coloursOf(useContext(Theme)).bg, overflow: "hidden", borderRadius: 34 }}>
    <div style={{ height: BAR, background: "#17171c", display: "flex", alignItems: "center", padding: "0 18px", boxSizing: "border-box", boxShadow: "inset 0 -2px 0 rgba(255,255,255,.08), inset 0 3px 0 rgba(255,255,255,.14)" }}>
      <div style={{ flex: 1, height: 62, borderRadius: 31, background: "#26262d", display: "flex", alignItems: "center", gap: 12, padding: "0 20px", color: "#fff", fontFamily: flex, fontSize: 31.5, fontWeight: 480, letterSpacing: "-0.038em", whiteSpace: "nowrap", overflow: "hidden" }}>
        <svg width={24} height={28} viewBox="0 0 24 28" style={{ flex: "none" }}><path d="M4 12V8a8 8 0 0 1 16 0v4" fill="none" stroke="#a1a1aa" strokeWidth={3} /><rect x={1} y={11} width={22} height={16} rx={4} fill="#a1a1aa" /></svg>
        <span>{ADDRESS}</span>
      </div>
    </div>
    {children ?? <StorePage {...page} high={(h - BAR) / 2} />}
    {cursor ? <Cursor {...cursor} /> : null}
  </div>
);
export const Cursor: React.FC<{ x: number; y: number; down?: number }> = ({ x, y, down = 0 }) => (
  <svg width={92} height={104} viewBox="0 0 46 52" style={{ position: "absolute", left: x - 10, top: y - 8, transform: `scale(${1 - 0.16 * down})`, transformOrigin: "10px 8px", filter: "drop-shadow(0 10px 14px rgba(0,0,0,.55))", zIndex: 9 }}>
    <path d="M5 4 L5 38 L14 30 L20 44 L27 41 L21 27.500 L33 27 Z" fill="#fff" stroke="#0a0a0c" strokeWidth={2.600} strokeLinejoin="round" />
  </svg>
);

// The checkout of the store as it opens over the page: what is in the cart, the field for the name, and the button.
const CHECKOUT = `
.qs-store{visibility:hidden!important;background:none!important}
.qs-overlay,.qs-overlay *{visibility:visible!important}
.qs-overlay{position:fixed!important;inset:0!important;padding:0!important;background:none!important;backdrop-filter:none!important;align-items:stretch!important;animation:none!important}
.qs-modal{max-width:none!important;max-height:none!important;width:100%!important;border-radius:16px!important;animation:none!important;padding:20px 22px!important;box-sizing:border-box!important;overflow:hidden!important}
.qs-modal h3{font-size:25px!important;letter-spacing:-.02em}
.qs-modal h3+p,.qs-buyer-notice,.qs-summary-name small,.qs-subtotal{display:none!important}
.qs-summary{margin-top:14px!important;padding:13px 16px!important}
.qs-summary-line{font-size:21px!important;letter-spacing:-.01em}
.qs-summary .qs-total{font-size:23px!important;margin-top:11px!important;padding-top:11px;border-top:1px solid var(--qs-border)}
.qs-summary .qs-discount{font-size:20px!important;margin-top:10px!important}
.qs-input{font-size:21px!important;height:50px!important;margin-top:13px!important;font-weight:600}
.qs-promo .qs-btn-ghost{font-size:18px!important;margin-top:13px!important;height:50px!important;padding:0 20px!important}
.qs-modal-actions{margin-top:15px!important}
.qs-modal-actions .qs-btn{font-size:21px!important;height:54px!important;flex:1;border-radius:14px!important}
.qs-modal-actions .qs-btn-ghost{display:none!important}
`;
export const Checkout: React.FC<{ w: number; h: number; name?: string; caret?: boolean; code?: string; promo?: Record<string, unknown> | null; cart?: Record<string, number>; press?: number; css?: string; hot?: boolean; codes?: boolean }> = ({ w, h, name = "", code = "", promo = null, cart = { prod_mvp: 1 }, press = 0, css = "", codes = false, hot }) => {
  const zoom = w / 400;
  const { bg } = coloursOf(useContext(Theme));
  return (
    <div data-read-in=".qs-summary-name,.qs-summary-price,.qs-discount" style={{ width: 400, height: h / zoom, zoom, background: bg }}>
      <Shop w={400} h={h / zoom} state={{ checkout: true, nickname: name, cart, code, promo: promo ? { signature: serializeCart(cart), code, ...promo } : null }} css={`${CHECKOUT}${codes ? "" : ".qs-promo{display:none!important}"}${hot ? ".qs-modal>.qs-input{border-color:var(--qs-accent-2)!important}" : ""}.qs-modal-actions .qs-btn{transform:scale(${(1 - 0.05 * press).toFixed(4)})!important;filter:brightness(${(1 + 0.25 * press).toFixed(3)})!important}${css}`} />
    </div>
  );
};
