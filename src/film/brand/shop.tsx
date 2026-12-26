import { useId, useRef } from "react";
import { Storefront, type StoreProps } from "../core/store";
import { Viewport } from "../core/viewport";
import { STORE } from "../parts/demo";
import { EMERALD } from "../parts/emerald";
import { usePictures } from "../parts/pictures";
import { Film } from "../state";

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
