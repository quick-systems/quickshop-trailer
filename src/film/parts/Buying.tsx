import { type RefObject } from "react";
import Shop from "@/components/home/Shop";
import { en } from "@/content/home/copy";
import { showcaseSample } from "@/lib/showcase-sample";
import { Viewport } from "../core/viewport";
import { Film } from "../state";
import { SALE, STORE } from "./demo";
const samples = showcaseSample("en").products;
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

// The payment and its receipt at full price with nothing but the order and one button, to be understood at a glance.
export const QUICK = { w: 326, h: 250 };
const QUICK_CSS = `
.buy-pay .qs-sim>div:first-child,.buy-pay .qs-sim>p,.buy-pay .qs-sim-step>div:last-child>div{display:none!important}
.buy-pay .qs-sim{height:${QUICK.h}px}
.buy-pay .qs-sim-step>div:first-child{padding:16px 18px 12px!important;border:0!important}
.buy-pay .qs-sim-step>div:first-child{display:flex!important;flex-direction:column}
.buy-pay .qs-sim-step>div:first-child>p:not(:last-child){display:none!important}
.buy-pay .qs-sim-step>div:first-child>p:last-child{display:flex!important;order:-1;margin:0!important;gap:12px;font-size:28px;letter-spacing:-.02em;color:rgba(255,255,255,.72)}
.buy-pay .qs-sim-step>div:first-child>p:last-child img{width:42px!important;height:42px!important;border-radius:9px}
.buy-pay .qs-sim-step ul{font-size:30px!important;margin-top:16px!important;letter-spacing:-.03em}
.buy-pay .qs-sim-step ul li{color:#fff!important}
.buy-pay .qs-sim-step>div:last-child{padding:10px 18px 18px!important}
.buy-pay .qs-sim-step>div>button{height:76px!important;font-size:31px!important;border-radius:18px!important}
`;
export const QuickPay: React.FC<{ paying: boolean; css?: string; inner?: RefObject<HTMLDivElement | null> }> = ({ paying, css = "", inner }) => (
  <Sim kind="pay" size={QUICK} state={{ "Shop.chosenStep": 1, "Shop.code": "", "Shop.nickname": SALE.player, "Shop.debounced": SALE.player, "Shop.method": 0, "Shop.paying": paying }} css={QUICK_CSS + css} inner={inner} />
);
const RECEIPT_CSS = `
.buy-done .qs-sim-step>div:first-child{height:${QUICK.h}px!important}
.buy-done .qs-sim-step p.tabular-nums{font-size:52px!important;letter-spacing:-.045em!important}
.buy-done .qs-sim-step p.tabular-nums::before{content:"Paid ";color:#fff}
`;
const FULL = { "Shop.chosenStep": 2, "Shop.paidFor": { player: SALE.player, rows: [{ id: SALE.product, name: "MVP rank", qty: 1 }], amount: `$${SALE.price}`, lines: [] } };
export const Receipt: React.FC<{ css?: string }> = ({ css = "" }) => <Sim kind="done" size={QUICK} state={FULL} css={RECEIPT_CSS + css} />;
