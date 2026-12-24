import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame } from "remotion";
import Shop from "@/components/home/Shop";
import { en } from "@/content/home/copy";
import { showcaseSample } from "@/lib/showcase-sample";
import { serializeCart } from "@/lib/storefront-cart";
import { useLayout } from "../core/layout";
import { enter, leave, typed } from "../core/motion";
import { Storefront } from "../core/store";
import { Copy, copyBox, Cursor, pictureBox, pressScale } from "../core/ui";
import { Viewport } from "../core/viewport";
import type { Cues, Previews, Scene } from "../scene";
import { Film } from "../state";

const sample = showcaseSample("en");
const EMPTY = {};
const CART = { prod_mvp: 1 };
const NAME = "Steve";
const CODE = "SUMMER10";
const PROMO = { code: CODE, signature: serializeCart(CART), discountLabel: null, discount: "$1.00", totalAfter: "$8.99" };
const PAID = { player: NAME, rows: [{ id: "prod_mvp", name: "MVP rank", qty: 1 }], amount: "$8.99", lines: [] };

// Everything of the store but the MVP card and the layers a player opens over it.
export const STORE_PART = `
.sp .qs-store{background:transparent!important;min-height:0!important;padding:0!important}
.sp .qs-store::before,.sp .qs-store::after,.sp .qs-wrap::before,.sp .qs-wrap::after{display:none!important}
.sp .qs-store .qs-wrap{max-width:none!important;padding:0!important;margin:0!important}
.sp .qs-store .qs-header,.sp .qs-store section:not([data-section="products"]),.sp .qs-store>.qs-layer>.qs-footer.qs-footer,.sp .qs-redeem,.sp .qs-modebar,.sp .qs-tabs,.sp .qs-toolbar{display:none!important}
.sp .qs-section,.sp .qs-catalog,.sp .qs-catalog-main{display:block!important;padding:0!important;margin:0!important}
.sp .qs-store .qs-grid{display:block!important;padding:0!important}
.sp .qs-store .qs-card:not(:nth-child(2)){display:none!important}
.sp .qs-store .qs-card-desc{display:none!important}
.sp .qs-store .qs-card .qs-card-media{aspect-ratio:auto!important;height:140px!important}
.sp .qs-store .qs-card .qs-buy{min-height:62px;box-sizing:border-box;display:grid;align-items:center}
`;
const STYLE = `
.sp-card .qs-store .qs-layer .qs-fab{position:absolute!important;top:calc(100% + 16px)!important;bottom:auto!important;right:0!important}
.sp-dialog .qs-wrap{display:none!important}
.sp-dialog .qs-store>.qs-layer.qs-layer{padding:0!important;margin:0!important}
.sp-dialog .qs-store .qs-layer .qs-overlay.qs-overlay.qs-overlay{position:static!important;display:block!important;padding:0!important;background:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
.sp-dialog .qs-store .qs-layer .qs-modal{max-width:none!important;max-height:none!important;padding:18px 20px 20px!important;box-sizing:border-box}
.sp-dialog .qs-store .qs-layer .qs-modal>p:not(.qs-buyer-notice):not(.qs-err),.sp-dialog .qs-store .qs-layer .qs-modal .qs-buyer-notice.qs-buyer-notice,.sp-dialog .qs-subtotal,.sp-dialog .qs-summary-name small,.sp-dialog .qs-store .qs-layer .qs-modal-actions .qs-btn-ghost{display:none!important}
.sp-dialog .qs-store .qs-modal h3{font-size:23px!important}
.sp-dialog .qs-store .qs-summary{display:flex!important;flex-direction:column;min-height:128px;box-sizing:border-box;margin:12px 0 0!important;padding:10px 14px!important}
.sp-dialog .qs-store .qs-summary *{margin-top:0!important;margin-bottom:0!important}
.sp-dialog .qs-store .qs-summary-line,.sp-dialog .qs-store .qs-discount{padding:3px 0!important;border:0!important}
.sp-dialog .qs-store .qs-summary .qs-total{margin-top:auto!important;padding:4px 0 0!important;font-size:20px!important}
.sp-dialog .qs-store .qs-summary-line,.sp-dialog .qs-store .qs-discount{font-size:17px!important;letter-spacing:-0.01em}
.sp-dialog .qs-store .qs-discount{white-space:nowrap;font-size:16px!important}
.sp-dialog .qs-store .qs-input{outline:none!important;box-shadow:none!important;font-size:17px!important}
.sp-dialog .qs-store .qs-layer .qs-modal .qs-input.qs-input,.sp-dialog .qs-store .qs-layer .qs-modal .qs-promo .qs-btn-ghost{height:42px!important;min-height:0!important;padding-top:0!important;padding-bottom:0!important}
.sp-dialog .qs-store .qs-layer .qs-modal>.qs-input.qs-input,.sp-dialog .qs-store .qs-layer .qs-modal .qs-promo{margin:10px 0 0!important}
.sp-dialog .qs-store .qs-promo .qs-input.qs-input,.sp-dialog .qs-store .qs-promo .qs-btn-ghost{margin:0!important}
.sp-dialog .qs-store .qs-layer .qs-modal-actions.qs-modal-actions{margin:12px 0 0!important}
.sp-dialog .qs-promo .qs-input::placeholder{color:transparent!important}
.sp-dialog .qs-store .qs-modal-actions .qs-btn{flex:1;font-size:17px!important}
.sp-dialog .qs-store .qs-promo .qs-btn-ghost{font-size:17px!important}
.shop>div>div{margin:0!important;padding:0!important;display:block!important}
.shop .qs-shelf,.shop .qs-sim>div:first-child,.shop .qs-sim>p{display:none!important}
.shop .qs-sim{background:#0e0e12}
.shop-pay .qs-sim-step>div:first-child>p:last-child,.shop-pay .qs-sim-step>div:last-child>div:first-child,.shop-pay .qs-sim-step>div:last-child>div:nth-child(2)>p:last-child,.shop-pay .qs-sim-step>div:last-child>button:last-child{display:none!important}
.shop-pay .qs-sim-step>div:first-child>p:first-child,.shop-pay .qs-sim-step ul{font-size:15px}
.shop-pay .qs-sim-step>div:first-child>p:nth-child(2){font-size:40px;line-height:1.1}
.shop-pay .qs-sim-step>div>div>span{font-size:15px}
.shop-pay .qs-sim-step ul{margin-top:12px;gap:6px}
.shop-pay .qs-sim-step>div:first-child{padding:14px 16px}
.shop-pay .qs-sim-step>div:last-child{padding:14px 16px 16px;gap:14px}
.shop-pay .qs-sim-step [role="group"] button{font-size:14px;padding:0 8px;white-space:nowrap;letter-spacing:-0.02em}
.shop-pay .qs-sim-step>div>button{font-size:17px}
.shop-done .qs-sim-step>:not(:first-child){display:none!important}
.shop-done .qs-sim-step{padding:0}
.shop-done .qs-sim-step>div:first-child{flex-direction:column;gap:0;padding:34px 20px 30px;border-radius:22px}
.shop-done .qs-sim-check{width:84px;height:84px;font-size:36px;box-shadow:none}
.shop-done .qs-sim-step p{flex:none;font-size:23px;line-height:1.2;margin-top:22px}
.shop-done .qs-sim-step p+p{font-size:34px;margin-top:8px}
`;

type Panel = "card" | "dialog" | "pay" | "done";
const PANELS: Panel[] = ["card", "dialog", "pay", "done"];
const WIDTH: Record<Panel, number> = { card: 300, dialog: 326, pay: 320, done: 290 };
// Room under the card for the cart button.
const UNDER: Record<Panel, number> = { card: 64, dialog: 0, pay: 0, done: 0 };
const TARGETS = {
  add: [".sp-card .qs-card:nth-child(2) .qs-buy", 0.76, 0.66],
  cart: [".sp-card .qs-fab", 0.8, 0.72],
  apply: [".sp-dialog .qs-promo .qs-btn-ghost", 0.66, 0.72],
  next: [".sp-dialog .qs-modal-actions .qs-btn", 0.84, 0.68],
  pay: [".shop-pay .qs-sim-step>div:last-child>button", 0.78, 0.68],
} as const;
type Target = keyof typeof TARGETS;
type Measured = { h: Partial<Record<Panel, number>>; p: Partial<Record<Target, [number, number]>> };

// The click on "Continue to payment" sits on the first drop of the main film: frame 129 of 296.
const beats = (dur: number) => {
  const next = Math.round((dur * 129) / 296);
  const add = Math.round(next * 0.27);
  const cart = add + Math.max(18, Math.round(next * 0.17));
  const dialog = cart + 9;
  const pay = dur - 82;
  const every = next > 110 ? 2 : 1;
  const name = dialog + 5;
  const code = name + 7;
  return { add, cart, dialog, name, code, every, apply: next - Math.round(next * 0.18), next, payIn: next + 10, pay, done: pay + 20 };
};

export const Checkout: Scene = ({ dur, tint, lines = ["Checkout", "in seconds."], sub, theme = "aurora" }) => {
  const t = useCurrentFrame();
  const L = useLayout();
  const b = beats(dur);
  const box = pictureBox(L, lines.length, sub?.length ?? 0);
  const end = dur - 7;

  // Each panel is on alone: it has left before the next one enters.
  const span: Record<Panel, [number, number]> = { card: [4, b.cart + 2], dialog: [b.dialog, b.next + 3], pay: [b.payIn, b.pay + 13], done: [b.done, end] };

  const root = useRef<HTMLDivElement>(null);
  const [m, setM] = useState<Measured>({ h: {}, p: {} });
  const [handle] = useState(() => delayRender("Checkout panels"));
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  // Themes differ in height, so panels are fitted and the cursor aims by what is really on the page.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const frame = el.getBoundingClientRect();
    const s = frame.width / L.W;
    const h: Measured["h"] = {};
    for (const id of PANELS) h[id] = el.querySelector<HTMLElement>(`[data-panel="${id}"]>.vp`)?.offsetHeight ?? 0;
    const p: Measured["p"] = {};
    for (const [key, [selector, fx, fy]] of Object.entries(TARGETS) as [Target, (typeof TARGETS)[Target]][]) {
      const node = el.querySelector<HTMLElement>(selector);
      if (!node) continue;
      const r = node.getBoundingClientRect();
      const dy = Number(node.closest<HTMLElement>("[data-panel]")?.dataset.dy ?? 0);
      p[key] = [Math.round((r.left + r.width * fx - frame.left) / s), Math.round((r.top + r.height * fy - frame.top) / s - dy)];
    }
    const next = { h, p: { ...m.p, ...p } };
    if (JSON.stringify(next) !== JSON.stringify(m)) setM(next);
    else if (mounted && PANELS.every((id) => h[id])) continueRender(handle);
  });

  const panel = (id: Panel, className: string, children: React.ReactNode) => {
    const [from, to] = span[id];
    const p = enter(t, from, 14);
    const q = leave(t, to);
    const dy = (1 - p) * 34 - q * 26;
    const h = (m.h[id] ?? 0) + UNDER[id];
    const scale = Math.min(box.w / WIDTH[id], box.h / Math.max(h, 1), 2.85);
    // Kept in the page while hidden, so its size and buttons are known on every frame.
    // Inert, because the dialog focuses its first field and the browser would scroll the frame to it.
    return (
      <div style={{ position: "absolute", left: box.cx, top: box.cy + dy, transformOrigin: "0 0", transform: `scale(${scale}) translate(-50%, ${-h / 2}px)`, opacity: Math.max(0.0001, p * (1 - q)) }} inert data-panel={id} data-dy={dy}>
        <Viewport width={WIDTH[id]} className={className}>{children}</Viewport>
      </div>
    );
  };

  const added = t > b.add;
  const applied = t > b.apply;
  const fab = enter(t, b.add + 1, 12);
  const discount = enter(t, b.apply + 1, 10);
  const code = t < b.code ? "" : typed(CODE, t, b.code, b.every);
  const at = (key: Target, frame: number) => ({ x: m.p[key]?.[0] ?? box.cx, y: m.p[key]?.[1] ?? box.cy, at: frame });

  return (
    <AbsoluteFill ref={root}>
      <style>{STORE_PART + STYLE}</style>
      <style>{`
.sp-card .qs-card .qs-btn{scale:${pressScale(t, b.add)}}
.sp-card .qs-store .qs-layer .qs-fab{scale:${pressScale(t, b.cart)};opacity:${fab}!important;translate:0 ${(1 - fab) * 14}px}
.sp-dialog .qs-promo .qs-btn-ghost{scale:${pressScale(t, b.apply)}}
.sp-dialog .qs-store .qs-layer .qs-modal .qs-input.qs-input{border-color:var(--qs-border)!important}
.sp-dialog .qs-store .qs-layer .qs-modal ${t < b.code - 2 ? ">.qs-input.qs-input" : ".qs-promo .qs-input.qs-input"}{border-color:${t >= b.name - 3 && t < b.apply ? "var(--qs-accent-2)" : "var(--qs-border)"}!important}
.sp-dialog .qs-modal-actions .qs-btn{scale:${pressScale(t, b.next)}}
.sp-dialog .qs-discount{opacity:${discount}!important;translate:0 ${(1 - discount) * 8}px}
.shop-pay .qs-sim-step>div:last-child>button{scale:${pressScale(t, b.pay)}}
.shop .qs-spinner{rotate:${(t - b.pay) * 26}deg}
.shop-done .qs-sim-check{scale:${0.6 + 0.4 * enter(t, b.done + 3, 14)}}
`}</style>
      <Copy lines={lines} sub={sub} tint={tint} out={end} {...copyBox(L)} />
      <Film state={{ "StorefrontProducts.mode": "cat_ranks", "StorefrontProducts.cart": added ? CART : EMPTY }}>
        {panel("card", "sp sp-card", <Storefront theme={theme} />)}
      </Film>
      <Film
        state={{
          "StorefrontProducts.mode": "cat_ranks",
          "StorefrontProducts.cart": CART,
          "StorefrontProducts.checkout": true,
          "StorefrontProducts.nickname": t < b.name ? "" : typed(NAME, t, b.name, 1),
          "StorefrontProducts.code": code,
          "StorefrontProducts.promo": applied ? PROMO : null,
        }}
      >
        {panel("dialog", "sp sp-dialog", <Storefront theme={theme} />)}
      </Film>
      <Film state={{ "Shop.chosenStep": 1, "Shop.code": CODE, "Shop.nickname": NAME, "Shop.debounced": NAME, "Shop.method": 0, "Shop.paying": t > b.pay + 1 }}>
        {panel("pay", "shop shop-pay", <Shop products={sample.products} currency="USD" t={en.checkout} />)}
      </Film>
      <Film state={{ "Shop.chosenStep": 2, "Shop.paidFor": PAID }}>
        {panel("done", "shop shop-done", <Shop products={sample.products} currency="USD" t={en.checkout} />)}
      </Film>
      <Cursor stops={[at("add", b.add), at("cart", b.cart)]} from={b.add - 28} to={b.cart + 8} />
      <Cursor stops={[at("apply", b.apply), at("next", b.next)]} from={Math.max(b.dialog + 8, b.apply - 28)} to={b.next + 9} />
      <Cursor stops={[at("pay", b.pay)]} from={Math.max(b.payIn + 6, b.pay - 32)} to={b.pay + 12} />
    </AbsoluteFill>
  );
};

const GREEN = { a: "#0b5a44", b: "#34d399" };
export const previews: Previews = {
  main: { dur: 296, theme: "aurora" },
  overview: { dur: 219, theme: "daylight" },
  delivery: { dur: 283, theme: "realm", tint: GREEN },
};
export const cues: Cues = Object.fromEntries(
  Object.entries(previews).map(([key, { dur }]) => {
    const b = beats(dur);
    return [
      key,
      [
        [b.add, "click"],
        [b.add + 2, "pop", 0.5],
        [b.cart, "click"],
        ...[...CODE].flatMap((_, i) => (i % 2 ? [] : [[b.code + i * b.every, "key", 0.5]])),
        [b.apply, "click"],
        [b.apply + 2, "tick"],
        [b.next, "click"],
        [b.pay, "click"],
        [b.done + 2, "success"],
      ],
    ];
  }),
) as unknown as Cues;
