import { memo, useMemo, type RefObject } from "react";
import Shop from "@/components/home/Shop";
import { en } from "@/content/home/copy";
import { showcaseSample } from "@/lib/showcase-sample";
import { serializeCart } from "@/lib/storefront-cart";
import { Storefront } from "../core/store";
import { Viewport } from "../core/viewport";
import { Film } from "../state";
import { SALE, STORE } from "./demo";

// What a player opens on the way from the store to a paid order, each as a panel of its own: the store's cart button and checkout dialog,
// and the payment panel of the homepage.
const Shown = memo(Storefront);
const HIDE: ("motd" | "buyers")[] = ["motd", "buyers"];
const CART = { [SALE.product]: 1 };
const samples = showcaseSample("en").products;

const LAYER = `
.buy-layer .qs-store.qs-store.qs-store{background:none!important;min-height:0!important;padding:0!important}
.buy-layer .qs-store::before,.buy-layer .qs-store::after,.buy-layer .qs-wrap,.buy-layer .qs-store>.qs-layer>.qs-footer.qs-footer{display:none!important}
.buy-layer .qs-store>.qs-layer.qs-layer{display:block!important;position:static!important;padding:0!important;margin:0!important}
`;

export const PILL = { w: 212, h: 52 };
const PILL_CSS = `${LAYER}.buy-pill .qs-store .qs-layer .qs-fab.qs-fab{position:static!important;width:${PILL.w}px;height:${PILL.h}px;box-sizing:border-box;justify-content:center;margin:0!important;white-space:nowrap;font-size:16px!important}`;
export const CartPill: React.FC = () => (
  <Viewport className="buy-layer buy-pill" width={PILL.w} height={PILL.h} style={{ overflow: "visible" }}>
    <style>{PILL_CSS}</style>
    <Film state={PILL_STATE}>
      <Shown theme="aurora" hide={HIDE} />
    </Film>
  </Viewport>
);
const PILL_STATE = { "StorefrontProducts.cart": CART };

export const DIALOG = { w: 326, h: 352 };
const DIALOG_CSS = `${LAYER}
.buy-dialog .qs-store .qs-layer .qs-overlay.qs-overlay.qs-overlay{position:static!important;display:block!important;padding:0!important;background:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
.buy-dialog .qs-store .qs-layer .qs-modal{width:${DIALOG.w}px!important;max-width:none!important;max-height:none!important;min-height:${DIALOG.h}px;padding:18px 20px 20px!important;box-sizing:border-box}
.buy-dialog .qs-store .qs-layer .qs-modal>p:not(.qs-buyer-notice):not(.qs-err),.buy-dialog .qs-store .qs-layer .qs-modal .qs-buyer-notice.qs-buyer-notice,.buy-dialog .qs-subtotal,.buy-dialog .qs-summary-name small,.buy-dialog .qs-store .qs-layer .qs-modal-actions .qs-btn-ghost{display:none!important}
.buy-dialog .qs-store .qs-modal h3{font-size:23px!important}
.buy-dialog .qs-store .qs-summary{display:flex!important;flex-direction:column;min-height:122px;box-sizing:border-box;margin:12px 0 0!important;padding:10px 14px!important}
.buy-dialog .qs-store .qs-summary *{margin-top:0!important;margin-bottom:0!important}
.buy-dialog .qs-store .qs-summary-line,.buy-dialog .qs-store .qs-discount{padding:3px 0!important;border:0!important;font-size:17px!important;letter-spacing:-0.01em}
.buy-dialog .qs-store .qs-discount{white-space:nowrap;font-size:16px!important}
.buy-dialog .qs-store .qs-summary .qs-total{margin-top:auto!important;padding:4px 0 0!important;font-size:20px!important}
.buy-dialog .qs-store .qs-input{outline:none!important;box-shadow:none!important;font-size:17px!important}
.buy-dialog .qs-store .qs-layer .qs-modal .qs-input.qs-input,.buy-dialog .qs-store .qs-layer .qs-modal .qs-promo .qs-btn-ghost{height:42px!important;min-height:0!important;padding-top:0!important;padding-bottom:0!important}
.buy-dialog .qs-store .qs-layer .qs-modal>.qs-input.qs-input,.buy-dialog .qs-store .qs-layer .qs-modal .qs-promo{margin:10px 0 0!important}
.buy-dialog .qs-store .qs-promo .qs-input.qs-input,.buy-dialog .qs-store .qs-promo .qs-btn-ghost{margin:0!important}
.buy-dialog .qs-store .qs-layer .qs-modal-actions.qs-modal-actions{margin:12px 0 0!important}
.buy-dialog .qs-promo .qs-input::placeholder{color:transparent!important}
.buy-dialog .qs-store .qs-modal-actions .qs-btn{flex:1;font-size:17px!important}
.buy-dialog .qs-store .qs-promo .qs-btn-ghost{font-size:17px!important}
.buy-dialog .qs-store .qs-layer .qs-modal .qs-input.qs-input{border-color:var(--qs-border)!important}
`;
const PROMO = { code: SALE.code, signature: serializeCart(CART), discountLabel: null, discount: `$${(SALE.price - SALE.total).toFixed(2)}`, totalAfter: `$${SALE.total}` };
type DialogProps = { inner?: RefObject<HTMLDivElement | null>; name: string; code: string; applied: boolean; css?: string };
export const Dialog: React.FC<DialogProps> = ({ inner, name, code, applied, css = "" }) => {
  const state = useMemo(
    () => ({ "StorefrontProducts.cart": CART, "StorefrontProducts.checkout": true, "StorefrontProducts.nickname": name, "StorefrontProducts.code": code, "StorefrontProducts.promo": applied ? PROMO : null }),
    [name, code, applied],
  );
  return (
    // Inert: the dialog focuses its first field, and the browser would scroll the frame to it.
    <div inert>
      <Viewport className="buy-layer buy-dialog" width={DIALOG.w} height={DIALOG.h} style={{ overflow: "visible" }}>
        <style>{DIALOG_CSS + css}</style>
        <div ref={inner}>
          <Film state={state}>
            <Shown theme="aurora" hide={HIDE} />
          </Film>
        </div>
      </Viewport>
    </div>
  );
};

export const PAY = { w: 326, h: 420 };
export const DONE = { w: 290, h: 214 };
const SHOP_CSS = `
.buy-shop>div>div>div{margin:0!important;padding:0!important;display:block!important;max-width:none!important}
.buy-shop .qs-shelf{display:none!important}
.buy-shop .qs-sim{background:#0e0e12}
.buy-pay .qs-sim>div:first-child{padding:13px 14px;gap:6px}
.buy-pay .qs-sim>div:first-child ol,.buy-pay .qs-sim>div:first-child li{gap:5px;font-size:14.5px;white-space:nowrap}
.buy-pay .qs-sim>div:first-child li>span:last-child:not(:nth-child(2)){width:7px}
.buy-pay .qs-sim>div:first-child>span{display:none}
.buy-pay .qs-sim-step>div:first-child>p:last-child,.buy-pay .qs-sim-step>div:last-child>div:first-child,.buy-pay .qs-sim-step>div:last-child>div:nth-child(2)>p:last-child,.buy-pay .qs-sim-step>div:last-child>button:last-child{display:none!important}
.buy-pay .qs-sim-step ul{font-size:15px}
/* The simulation has its store name written in; the film's store is called ${STORE}. */
.buy-pay .qs-sim-step>div:first-child>p:first-child{font-size:0}
.buy-pay .qs-sim-step>div:first-child>p:first-child::after{content:"${STORE}";font-size:15px}
.buy-pay .qs-sim-step>div:first-child>p:nth-child(2){font-size:40px;line-height:1.1}
.buy-pay .qs-sim-step>div>div>span{font-size:15px}
.buy-pay .qs-sim-step ul{margin-top:10px;gap:4px}
.buy-pay .qs-sim-step>div:first-child{padding:12px 16px}
.buy-pay .qs-sim-step>div:last-child{padding:12px 16px 16px;gap:12px}
.buy-pay .qs-sim-step [role="group"] button{font-size:14px;padding:0 8px;white-space:nowrap;letter-spacing:-0.02em}
.buy-pay .qs-sim-step>div>button{font-size:17px}
.buy-done .qs-sim>div:first-child,.buy-done .qs-sim-step>:not(:first-child),.buy-done .qs-sim-step p:not(.tabular-nums){display:none!important}
.buy-done .qs-sim-step{padding:0}
.buy-done .qs-sim-step>div:first-child{flex-direction:column;justify-content:center;gap:0;height:${DONE.h}px;box-sizing:border-box;border-radius:22px}
.buy-done .qs-sim-check{width:92px;height:92px;font-size:40px;box-shadow:none}
.buy-done .qs-sim-step p.tabular-nums{flex:none;font-size:46px;line-height:1;letter-spacing:-0.03em;margin-top:20px}
`;
const Sim: React.FC<{ kind: "pay" | "done"; size: { w: number; h: number }; css?: string; inner?: RefObject<HTMLDivElement | null>; state: Record<string, unknown> }> = ({ kind, size, css = "", inner, state }) => (
  <Viewport className={`buy-shop buy-${kind}`} width={size.w} height={size.h}>
    <style>{SHOP_CSS + css}</style>
    <div ref={inner}>
      <Film state={state}>
        <Shop products={samples} currency="USD" t={en.checkout} />
      </Film>
    </div>
  </Viewport>
);
export const PayPanel: React.FC<{ paying: boolean; css?: string; inner?: RefObject<HTMLDivElement | null> }> = ({ paying, ...rest }) => (
  <Sim kind="pay" size={PAY} state={{ "Shop.chosenStep": 1, "Shop.code": SALE.code, "Shop.nickname": SALE.player, "Shop.debounced": SALE.player, "Shop.method": 0, "Shop.paying": paying }} {...rest} />
);
const PAID = { "Shop.chosenStep": 2, "Shop.paidFor": { player: SALE.player, rows: [{ id: SALE.product, name: "MVP rank", qty: 1 }], amount: `$${SALE.total}`, lines: [] } };
export const DonePanel: React.FC<{ css?: string }> = ({ css }) => <Sim kind="done" size={DONE} state={PAID} css={css} />;
