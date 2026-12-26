import { useId, useRef } from "react";
import { serializeCart } from "@/lib/storefront-cart";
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

// One dialog of the store without the page behind it, in the middle of its window and as wide as it.
const DIALOG = `
.qs-store{min-height:0!important;background:none!important}
.qs-store>*:not(.qs-layer),.qs-footer{display:none!important}
.qs-overlay{padding:0!important;background:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;animation:none!important}
.qs-modal{width:100%!important;max-width:none!important;max-height:none!important;margin:0!important;animation:none!important;transform:none!important;box-sizing:border-box!important;overflow:visible!important}
`;
export const Dialog: React.FC<React.ComponentProps<typeof Shop>> = ({ css = "", ...rest }) => <Shop {...rest} css={DIALOG + css} />;

export const signed = (cart: Record<string, number>) => serializeCart(cart) as string;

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
