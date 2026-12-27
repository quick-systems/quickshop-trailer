import { useId, useRef } from "react";
import { Storefront, type StoreProps } from "../core/store";
import { Viewport } from "../core/viewport";
import { STORE } from "../parts/demo";
import { EMERALD } from "../parts/emerald";
import { usePictures } from "../parts/pictures";
import { Film } from "../state";
import { clamp01, go, pop } from "../kit/ease";
import { useT } from "./kit";

// A store keeps its own controls visible against any rule of a theme, so these have to weigh more than its own.
const ROOT = ".qs-store".repeat(6);
const heavy = (css: string) =>
  css.replace(/([^{}]+)\{/g, (_, list: string) => `${list.split(/,(?![^(]*\))/).map((s) => s.trim()).map((s) => (s.startsWith(".qs-store") ? s.replace(".qs-store", ROOT) : `${ROOT} ${s}`)).join(",")}{`);

// The storefront of quickshop with any of its state pinned, in a window of its own. `css` counts for this one only.
export const Shop: React.FC<StoreProps & { w: number; h?: number; scroll?: number; css?: string; state?: Record<string, unknown> }> = ({ w, h, scroll, css = "", state = {}, ...store }) => {
  const root = useRef<HTMLDivElement>(null);
  usePictures(root);
  const own = `shop${useId().replace(/\W/g, "")}`;
  return (
    <Viewport className={own} width={w} height={h} scroll={scroll}>
      <style>{`@scope (.${own}) {${heavy(css)}}`}</style>
      <div ref={root}>
        <Film state={Object.fromEntries(Object.entries(state).map(([k, v]) => [`StorefrontProducts.${k}`, v]))}>
          <Storefront name={STORE} logo={EMERALD} hide={["motd", "buyers"]} {...store} />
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
.qs-card{border-radius:14px!important;overflow:hidden!important}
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
    <Card w={CSS.w} h={CSS.h} theme="aurora" css={LARGE + css} {...rest} />
  </div>
);

// The front page of the store as one slab of 868 px: its name and two products a row, each `card` css px high. Low cards get smaller type, so that their picture keeps its room. `at` is when each of them comes up.
const PAGE = { w: 434, gap: 14, pad: 16, zoom: 2 };
export const pageHigh = (rows: number, card: number, head = 104) => (head + rows * card + (rows - 1) * PAGE.gap + PAGE.pad) * PAGE.zoom;
const PAGE_LOOK = (card: number, head: number) => `
.qs-net,.qs-sub,.qs-toolbar,.qs-tabs,.qs-redeem,.qs-index,.qs-featured-title,.qs-card-desc,.qs-card-was,.qs-badges{display:none!important}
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
.qs-btn{font-size:18px!important;height:42px!important;border-radius:12px!important;width:100%;display:flex!important;align-items:center!important;justify-content:center!important;line-height:1!important;padding:0!important}
${card < 200 ? ".qs-card-media img{object-fit:contain!important;height:100%!important;scale:1.75}.qs-card-body{padding:7px 12px 11px!important}.qs-card-name{font-size:20px!important}.qs-card-price{font-size:23px!important;margin:1px 0 7px!important}.qs-btn{height:36px!important;font-size:17px!important}" : ""}
`;
export const StorePage: React.FC<{ rows: number; card: number; head?: number; at?: readonly number[]; products?: StoreProps["products"]; css?: string }> = ({ rows, card, head, at = [], products, css = "" }) => {
  const t = useT();
  const come = at
    .map((k, i) => {
      const p = pop(t, k - 3, 14);
      return p >= 0.999 ? "" : `.qs-card:nth-child(${i + 1}){opacity:${clamp01(go(t, k - 3, 6)).toFixed(3)}!important;transform:translateY(${(90 * (1 - p)).toFixed(1)}px) scale(${(0.8 + 0.2 * p).toFixed(4)})!important}`;
    })
    .join("");
  const high = pageHigh(rows, card, head) / PAGE.zoom;
  return (
    <div style={{ width: PAGE.w, height: high, zoom: PAGE.zoom, background: "#0b1316" }}>
      <Shop w={PAGE.w} h={high} theme="aurora" products={products} css={PAGE_LOOK(card, head ?? 104) + css + come} />
    </div>
  );
};
