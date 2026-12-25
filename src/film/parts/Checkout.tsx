import type { ReactNode } from "react";
import Shop from "@/components/home/Shop";
import { en } from "@/content/home/copy";
import { showcaseSample } from "@/lib/showcase-sample";
import { sans } from "../core/fonts";
import { Viewport } from "../core/viewport";
import { DARK, type Face } from "../kit/surface";
import { Film } from "../state";
import { SALE } from "./demo";

// The cart and the payment of the shop on the homepage, one step at a time, with nothing on them but the order and one button.
const samples = showcaseSample("en").products;
const CSS = `
.buy>div>div,.buy>div>div>div{margin:0!important;padding:0!important;display:block!important;max-width:none!important}
.buy .qs-shelf,.buy .qs-sim>div:first-child,.buy .qs-sim>p{display:none!important}
.buy .qs-sim{background:${DARK};border:0!important;border-radius:0!important;box-shadow:none!important}
.buy-cart .qs-sim-step,.buy-cart label{grid-template-columns:minmax(0,1fr)!important}.buy-cart input{min-width:0}
.buy-cart .qs-sim-step{padding:18px!important;gap:16px!important}
.buy-cart .qs-cart-line{padding:8px 16px 8px 8px!important;border-radius:16px!important}
.buy-cart .qs-cart-line>span:first-child{width:72px;height:58px;border-radius:12px}
.buy-cart .qs-cart-line>span:nth-child(2){font-size:26px;letter-spacing:-.03em}
.buy-cart .qs-cart-line>span:nth-child(3){font-size:28px;letter-spacing:-.03em;color:#fff}
.buy-cart .qs-cart-line>button,.buy-cart label:nth-of-type(2),.buy-cart #sim-nick-help,.buy-cart .qs-sim-step>div:last-child>p{display:none!important}
.buy-cart label>span:first-child{font-size:19px;letter-spacing:-.02em;color:rgba(255,255,255,.7)}
.buy-cart label>span:nth-child(2) :is(img,span){width:60px!important;height:60px!important;border-radius:12px}
.buy-cart label input{height:60px;font-size:27px;border-radius:14px;border-color:rgba(192,132,252,.6)!important}
.buy-cart .qs-sim-step>div:last-child{margin-top:4px!important}
.buy-cart .qs-sim-step>div:last-child>button{width:100%;height:66px;justify-content:center;font-size:24px;letter-spacing:-.02em;border-radius:17px}
.buy-cart .qs-sim-step>div:last-child>button svg{font-size:19px}
.buy-pay .qs-sim-step>div:last-child>div,.buy-pay .qs-sim-step>div:last-child>button:last-child{display:none!important}
.buy-pay .qs-sim-step>div:first-child{padding:18px 18px 12px!important;border:0!important;background:none!important;display:flex!important;flex-direction:column}
.buy-pay .qs-sim-step>div:first-child>p:not(:last-child){display:none!important}
.buy-pay .qs-sim-step>div:first-child>p:last-child{order:-1;margin:0!important;gap:13px;font-size:27px;letter-spacing:-.02em;color:rgba(255,255,255,.8)}
.buy-pay .qs-sim-step>div:first-child>p:last-child img{width:50px!important;height:50px!important;border-radius:11px}
.buy-pay .qs-sim-step ul{font-size:31px!important;margin-top:18px!important;letter-spacing:-.03em}
.buy-pay .qs-sim-step ul li{color:#fff!important}
.buy-pay .qs-sim-step>div:last-child{padding:10px 18px 18px!important}
.buy-pay .qs-sim-step>div>button{height:78px!important;font-size:32px!important;letter-spacing:-.02em;border-radius:19px!important}
.buy-pay .qs-sim-step>div>button svg{font-size:23px}
.buy-pay .qs-spinner{scale:1.5;margin-right:8px}
`;
const Sim: React.FC<{ kind: "cart" | "pay"; w: number; h: number; css: string; state: Record<string, unknown> }> = ({ kind, w, h, css, state }) => (
  <Viewport className={`buy buy-${kind}`} width={w} height={h}>
    <style>{CSS + css}</style>
    <Film state={state}>
      <Shop products={samples} currency="USD" t={en.checkout} />
    </Film>
  </Viewport>
);

export const CART = { w: 332, h: 302, button: { x: 166, y: 251 } };
// `name` is what has been typed so far, `line` and `press` are 0 to 1: how far the product has come into the cart, and the button in.
export const cartFace = (scale: number, { name, line, press, ready }: { name: string; line: number; press: number; ready: number }): Face => ({
  ...CART,
  scale,
  node: <Sim kind="cart" {...CART} state={{ "Shop.chosenStep": 0, "Shop.nickname": name, "Shop.debounced": name === SALE.player ? name : "", "Shop.code": "", "Shop.paidFor": null }} css={`.buy-cart .qs-cart-line{opacity:${line};transform:translateY(${((1 - line) * -46).toFixed(2)}px) scale(${(1.12 - 0.12 * line).toFixed(4)})}.buy-cart .qs-sim-step>div:last-child>button{scale:${(1 - 0.05 * press).toFixed(4)};opacity:${(0.4 + 0.6 * ready).toFixed(3)}!important}`} />,
});

export const PAY = { w: 332, h: 262, button: { x: 166, y: 205 } };
export const payFace = (scale: number, { paying, press, spin }: { paying: boolean; press: number; spin: number }): Face => ({
  ...PAY,
  scale,
  node: <Sim kind="pay" {...PAY} state={{ "Shop.chosenStep": 1, "Shop.code": "", "Shop.nickname": SALE.player, "Shop.debounced": SALE.player, "Shop.method": 0, "Shop.paying": paying }} css={`.buy-pay .qs-sim-step>div:last-child>button{scale:${(1 - 0.05 * press).toFixed(4)}}.buy-pay .qs-spinner{rotate:${spin.toFixed(1)}deg}`} />,
});

// The green check of the paid order, as large as the frame lets it be. `draw` 0 to 1 runs the tick, `says` lets the amount in.
export const CHECK = { w: 300, h: 300 };
const GREEN = "#34d399";
export const checkFace = (scale: number, { draw, says }: { draw: number; says: number }): Face => ({
  ...CHECK,
  scale,
  radius: (CHECK.w * scale) / 2,
  bg: GREEN,
  node: (
    <Tick draw={draw}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 208, textAlign: "center", fontFamily: sans, fontSize: 37, fontWeight: 700, letterSpacing: "-0.04em", lineHeight: 1.1, color: "#032318", opacity: says, transform: `translateY(${(1 - says) * 14}px)` }}>Paid ${SALE.price}</div>
    </Tick>
  ),
});
// Two bars that grow out of each other, in px of the face.
const LEGS = [
  { x: 97, y: 127, length: 55, turn: 45 },
  { x: 136, y: 166, length: 106, turn: -49.7 },
];
const THICK = 22;
const Tick: React.FC<{ draw: number; children: ReactNode }> = ({ draw, children }) => (
  <div style={{ position: "absolute", inset: 0 }}>
    {LEGS.map(({ x, y, length, turn }, i) => {
      const run = Math.min(1, Math.max(0, (draw * (LEGS[0].length + LEGS[1].length) - (i ? LEGS[0].length : 0)) / length));
      return run > 0 ? <div key={turn} style={{ position: "absolute", left: x - THICK / 2, top: y - THICK / 2, width: length * run + THICK, height: THICK, borderRadius: THICK / 2, background: "#032318", transformOrigin: `${THICK / 2}px 50%`, transform: `rotate(${turn}deg)` }} /> : null;
    })}
    {children}
  </div>
);
