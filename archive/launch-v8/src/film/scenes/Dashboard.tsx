import { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import OrdersPage from "@/app/app/shop/[id]/orders/page";
import ProductsPage from "@/app/app/shop/[id]/products/page";
import ShopPage from "@/app/app/shop/[id]/page";
import { PopupProvider } from "@/components/PopUpContext";
import { ToastProvider } from "@/components/ToastContext";
import { showcaseSample } from "@/lib/showcase-sample";
import { asset } from "../core/asset";
import { useLayout } from "../core/layout";
import { enter, leave, ramp } from "../core/motion";
import { Copy, copyBox, Step, type Lines } from "../core/ui";
import { Viewport } from "../core/viewport";
import type { Cues, Previews, Scene } from "../scene";
import { SHOP_ID } from "../shims/next-navigation";
import { Film } from "../state";
import { dashFrame, PanelBox } from "./Network";

const LINES: Lines = ["Run it all from", "one dashboard."];
export const previews: Previews = { main: { dur: 270, lines: LINES } };

// ---------- Demo data ----------

type Sample = { id: string; name: string; price: number; icon: string; compareAtLabel: string | null };
const catalog = (showcaseSample("en").products as Sample[]).map((p) => ({ ...p, icon: asset(p.icon.replace(/^https?:\/\/[^/]+/, "")) }));
const byId = Object.fromEntries(catalog.map((p) => [p.id, p]));

// Orders of each day of November, one letter a product: v VIP, m MVP, l Legend, k vote keys, e epic key, t trail.
const LETTERS: Record<string, string> = { v: "prod_vip", m: "prod_mvp", l: "prod_legend", k: "prod_key_vote", e: "prod_key_epic", t: "prod_trail" };
const DAYS = "ve mk v mkt ek mv l vt mek v mvk lk et mme lv mk lmk vet lmv me lme mvk lmm vlt mtk llk lme mvt llmet meklt".split(" ");
const cents = (n: number) => Math.round(n * 100) / 100;
const SERIES = DAYS.map((basket, i) => ({
  day: `2026-11-${String(i + 1).padStart(2, "0")}`,
  total: cents([...basket].reduce((sum, c) => sum + byId[LETTERS[c]].price, 0)),
  count: basket.length,
}));
const REVENUE = cents(SERIES.reduce((sum, d) => sum + d.total, 0));
const COUNT = SERIES.reduce((sum, d) => sum + d.count, 0);

// The five orders of the last day, newest first.
const LAST = [
  ["prod_mvp", "Steve", 19, 42],
  ["prod_key_epic", "Alex", 18, 57],
  ["prod_key_vote", "Notch", 17, 20],
  ["prod_legend", "Herobrine", 15, 8],
  ["prod_trail", "Jeb_", 12, 31],
] as const;
const orderRows = (first: boolean) =>
  LAST.map(([id, nickname, hour, minute], i) => ({
    id: `order_${i}`,
    product: byId[id].name,
    nickname,
    date: new Date(2026, 10, 30, hour, minute).getTime() / 1000,
    price: byId[id].price,
    currency: "USD",
    icon: byId[id].icon,
    delivered: i > 0 || first,
  }));
const WAITING = { "orders.orders": orderRows(false), "orders.loadedId": SHOP_ID };
const DELIVERED = { "orders.orders": orderRows(true), "orders.loadedId": SHOP_ID };

const PRODUCTS = {
  "products.loadedId": SHOP_ID,
  "products.now": new Date(2026, 10, 30),
  "products.products": ["prod_vip", "prod_mvp", "prod_legend", "prod_key_epic"].map((id) => ({ ...byId[id], currency: "USD", compareAtPrice: id === "prod_mvp" ? 12.99 : null, action: "" })),
};
const SHOP = { id: SHOP_ID, name: "Blockhaven Network", currency: "USD", owned: true, total_earned: REVENUE, earned_today: 0, earned_7d: 0, earned_30d: REVENUE, _count: { products: 6 } };

// ---------- What is shown of each page ----------

const CSS = `
.fd header { border: 0 !important; padding: 20px 20px 0 !important; }
.fd header > div + div, .fd header > div > *:not(p) { display: none !important; }
.fd header p, .fd #sales-title { font-size: 15px !important; letter-spacing: 0.08em !important; }

.fd #sales-title { color: rgb(255 255 255 / 0.55); }
.fd-sales main > div > *:not([aria-labelledby="sales-title"]), .fd-sales [role="group"] { display: none !important; }
.fd-sales section { border: 0 !important; background: none !important; box-shadow: none !important; padding: 20px !important; }
.fd-sales section > div:first-child p:first-child { font-size: 34px !important; line-height: 1.2 !important; }
.fd-sales section > div:first-child p + p { font-size: 15px !important; color: rgb(255 255 255 / 0.6) !important; }
.fd-sales section > div:first-child p + p > span + span, .fd-sales section > div:first-child p + p > span > span { display: none !important; }
.fd-sales section p > span + span { font-size: 15px !important; }
.fd-sales section > div + div > div > div:first-child, .fd-sales section > div + div > div > div:last-child:not(.relative) { display: none !important; }
.fd-sales svg { overflow: visible; }
.fd-sales svg text { font-size: 13px; fill: #9a9aa3; }
.fd-sales svg > text:nth-of-type(4) { display: none; }

.fd-orders main > div > *:not(header):not(ul) { display: none !important; }
.fd-orders ul { border: 0 !important; background: none !important; box-shadow: none !important; margin-top: 6px !important; }
.fd-orders li a { padding: 11px 15px 11px 18px; }
.fd-orders li a * { flex-wrap: nowrap !important; white-space: nowrap; }
.fd-orders li a .rounded-md { font-size: 11.5px; letter-spacing: 0.02em; padding-inline: 5px; }
.fd-orders li a .relative { line-height: 0; }
.fd-orders li a .relative > span:last-child { bottom: -2px; }
.fd-orders .sm\\:hidden { display: none !important; }
.fd-orders li a > span:first-child > span + span > span:first-child, .fd-orders li a > span:last-child > span { font-size: 15px !important; }
.fd-orders li a > span:first-child > span + span > span + span { font-size: 14px !important; }

.fd-products main > div > div:not(:last-child), .fd-products input, .fd-products .grid > div > p + p, .fd-products .grid > div > div:last-child { display: none !important; }
.fd-products .grid > div > div:first-child > div + div { display: none !important; }
.fd-products .grid { grid-template-columns: 1fr 1fr !important; gap: 12px !important; margin: 16px 16px 0 !important; }
.fd-products .grid > div { padding: 12px 14px !important; justify-content: space-between; }
.fd-products .grid > div > div > div:first-child { flex-direction: column; align-items: flex-start; gap: 8px !important; }
.fd-products .qs-slot { width: 54px; height: 54px; }
.fd-products .qs-slot img { scale: 1.5; }
.fd-products h2 { white-space: nowrap; line-height: 20px; }
.fd-products .grid > div > p { margin-top: 0 !important; }
`;

const VIEWS = [0, 0.42, 0.71];
const timing = (dur: number) => {
  const end = dur - 9;
  const [sales, orders, products] = VIEWS.map((v) => Math.round(4 + v * (end - 4)));
  return { end, sales, orders, products, flip: orders + 44 };
};
const time = timing(previews.main.dur);
export const cues: Cues = { main: [[time.sales + 54, "tick"], [time.flip, "success", 0.6], [time.products + 6, "pop", 0.6]] };

export const Dashboard: Scene = ({ dur, tint, lines = LINES, sub }) => {
  const t = useCurrentFrame();
  const L = useLayout();
  const f = dashFrame(L);
  const w = f.w / f.scale;
  const h = f.h / f.scale;
  const v = timing(dur);
  const out = leave(t, v.end);

  const up = ramp(t, v.sales + 8, v.sales + 54, 0.02, 1);
  const sales = useMemo(() => {
    const revenue = up === 1 ? REVENUE : cents(REVENUE * up);
    const count = Math.round(COUNT * up);
    return {
      "session.email": true,
      "shop.shop": SHOP,
      "shop.loadedId": SHOP_ID,
      "shop.salesState": "ready",
      "shop.sales": { series: SERIES, days: 30, maxDays: 365, plan: "NETWORK", totalRevenue: revenue, totalOrders: count, previousRevenue: revenue / 1.18, previousOrders: null },
      "SalesChart.width": L.tall ? 262 : 290,
    };
  }, [up, L.tall]);

  // The axis keeps its scale: the finished bars rise one after another.
  const bars = t < v.orders ? SERIES.map((_, i) => `.fd-sales svg > path:nth-of-type(${i + 1}){transform-box:fill-box;transform-origin:50% 100%;transform:scaleY(${enter(t, v.sales + 8 + i, 18)})}`).join("") : "";
  const rise = (selector: string, count: number, at: number) =>
    Array.from({ length: count }, (_, i) => {
      const p = enter(t, at + i * 4, 15);
      return `${selector}:nth-child(${i + 1}){opacity:${p};translate:0 ${(1 - p) * 12}px}`;
    }).join("");
  const average = `.fd-sales svg > line{opacity:${ramp(t, v.sales + 48, v.sales + 58)}}.fd-sales section p > span + span.rounded-full{opacity:${ramp(t, v.sales + 50, v.sales + 60)}}`;
  const fit = `.fd-products .grid{height:${h - 74}px}${L.tall ? ".fd-orders li a{padding-block:9px}" : ""}`;

  const view = (name: string, page: React.ReactNode) => (
    <div style={{ position: "absolute", left: f.x, top: f.y }}>
      <Viewport width={w} height={h} scale={f.scale} className={`fd fd-${name}`} style={{ overflow: "visible" }}>
        <ToastProvider>
          <PopupProvider>{page}</PopupProvider>
        </ToastProvider>
      </Viewport>
    </div>
  );

  return (
    <AbsoluteFill>
      <style>{CSS + fit + bars + average + rise(".fd-orders li:not(.none)", 6, v.orders + 4) + rise(".fd-products .grid > div", 4, v.products + 4)}</style>
      <Copy {...copyBox(L)} lines={lines} sub={sub} tint={tint} out={v.end} />
      <AbsoluteFill style={{ opacity: 1 - out, translate: `0 ${-24 * out}px` }}>
        <PanelBox {...f} />
        <Step from={v.sales} to={v.orders}>
          <Film state={sales}>{view("sales", <ShopPage />)}</Film>
        </Step>
        <Step from={v.orders} to={v.products}>
          <Film state={t < v.flip ? WAITING : DELIVERED}>{view("orders", <OrdersPage />)}</Film>
        </Step>
        <Step from={v.products}>
          <Film state={PRODUCTS}>{view("products", <ProductsPage />)}</Film>
        </Step>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
