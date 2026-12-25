import { memo, useMemo, useRef } from "react";
import NetworkPage from "@/app/app/network/page";
import OrdersPage from "@/app/app/shop/[id]/orders/page";
import ShopPage from "@/app/app/shop/[id]/page";
import ProductsPage from "@/app/app/shop/[id]/products/page";
import ReportsPage from "@/app/app/shop/[id]/reports/page";
import TeamPage from "@/app/app/shop/[id]/team/page";
import { panelClass } from "@/components/dash/ui";
import { PopupProvider } from "@/components/PopUpContext";
import { ToastProvider } from "@/components/ToastContext";
import { formatMoney } from "@/lib/currencies";
import { asset } from "../core/asset";
import { Viewport } from "../core/viewport";
import { go, SETTLE } from "../kit/ease";
import { SHOP_ID } from "../shims/next-navigation";
import { Film } from "../state";
import { product, STORE, TOTAL } from "./demo";
import { EMERALD } from "./emerald";
import { usePictures } from "./pictures";

// Pages of the dashboard, each cut down to the one part a shot is about. All of them share a size, so they can stand side by side.
export const DASH = { w: 340, h: 350 };

// Orders of each day of November, one letter a product. Together they make TOTAL.
const LETTERS = { v: "prod_vip", m: "prod_mvp", l: "prod_legend", k: "prod_key_vote", e: "prod_key_epic", t: "prod_trail" } as const;
type Letter = keyof typeof LETTERS;
const DAYS = "ve mk v mkt ek mv l vt mek v mvk lk et mme lv mk lmk vet lmv me lme mvk lmm vlt mtk llk lme mvt llmet meklt".split(" ");
const cents = (n: number) => Math.round(n * 100) / 100;
const SERIES = DAYS.map((basket, i) => ({ day: `2026-11-${String(i + 1).padStart(2, "0")}`, total: cents([...basket].reduce((sum, c) => sum + product(LETTERS[c as Letter]).price, 0)), count: basket.length }));
const COUNT = DAYS.join("").length;
export const AVERAGE = formatMoney(TOTAL / COUNT, "USD");
const SOLD = (Object.keys(LETTERS) as Letter[])
  .map((c) => ({ name: product(LETTERS[c]).name, count: DAYS.join("").split(c).length - 1, price: product(LETTERS[c]).price }))
  .map(({ name, count, price }) => ({ name, variant: null, revenue: cents(count * price), currency: "USD", orders: count, units: count }))
  .sort((a, b) => b.revenue - a.revenue);

// Page headers carry a back link and a description the shots have no room for; the eyebrow stays as the panel's label.
const CSS = `
.fd header{border:0!important;padding:20px 20px 0!important}
.fd header>div+div,.fd header>div>*:not(p){display:none!important}
.fd header p,.fd #sales-title{font-size:15px!important;letter-spacing:.08em!important}
.fd #sales-title{color:rgb(255 255 255/.55)}
.fd .font-mono.uppercase{color:rgb(255 255 255/.55)}

.fd-sales main>div>*:not([aria-labelledby="sales-title"]),.fd-sales [role="group"]{display:none!important}
.fd-sales section{border:0!important;background:none!important;box-shadow:none!important;padding:20px!important}
.fd-sales section>div:first-child p:first-child{font-size:38px!important;line-height:1.2!important}
.fd-sales section>div:first-child p+p{font-size:15px!important;color:rgb(255 255 255/.6)!important}
.fd-sales section>div:first-child p+p>span+span,.fd-sales section>div:first-child p+p>span>span{display:none!important}
.fd-sales section p>span+span{font-size:15px!important}
.fd-sales section>div+div>div>div:first-child,.fd-sales section>div+div>div>div:last-child:not(.relative){display:none!important}
.fd-sales svg{overflow:visible}
.fd-sales svg text{font-size:13px;fill:#9a9aa3}
.fd-sales svg>text:nth-of-type(4){display:none}

.fd-orders main>div>*:not(header):not(ul){display:none!important}
.fd-orders ul{border:0!important;background:none!important;box-shadow:none!important;margin-top:8px!important;overflow:visible!important}
.fd-orders li a{padding:6px 16px 6px 18px}
.fd-orders li a *{flex-wrap:nowrap!important;white-space:nowrap}
.fd-orders li a .rounded-md{font-size:12px;letter-spacing:.02em;padding-inline:6px}
.fd-orders li a .relative{line-height:0}
.fd-orders li a .relative>span:last-child{bottom:-2px}
.fd-orders .sm\\:hidden{display:none!important}
.fd-orders li a>span:first-child>span+span>span:first-child,.fd-orders li a>span:last-child>span{font-size:16px!important}
.fd-orders li a>span:first-child>span+span>span+span{font-size:14px!important}

.fd-products main>div>div:not(:last-child),.fd-products input,.fd-products .grid>div>p+p,.fd-products .grid>div>div:last-child{display:none!important}
.fd-products .grid>div>div:first-child>div+div{display:none!important}
.fd-products .grid{grid-template-columns:1fr 1fr!important;gap:12px!important;margin:14px 16px 0!important;height:282px}
.fd-products .grid>div{padding:13px 15px!important;justify-content:space-between;background:#121118}
.fd-products .grid>div>div>div:first-child{flex-direction:column;align-items:flex-start;gap:8px!important}
.fd-products .qs-slot{width:46px;height:46px}
.fd-products .qs-slot img{scale:1.6}
.fd-products h2{white-space:nowrap;line-height:20px;font-size:17px}
.fd-products .grid>div>p{margin-top:0!important}

.fd-reports main>div>*:not(header):not(.mt-8.grid){display:none!important}
.fd-reports .mt-8.grid{margin-top:10px!important;gap:0!important;padding:0 20px}
.fd-reports .mt-8.grid>*:not(:nth-child(3)):not(:nth-child(4)){display:none!important}
.fd-reports .mt-8.grid>*:nth-child(3)>*:nth-child(-n+2){display:none!important}
.fd-reports .mt-8.grid>*:nth-child(3)>*{padding:10px 14px}
.fd-reports .mt-8.grid>*:nth-child(3)>*>p+p{margin-top:2px;font-size:24px}
.fd-reports .mt-8.grid>*:nth-child(3)>*>p+p+p{display:none}
.fd-reports .mt-8.grid>*:nth-child(3) .font-mono{font-size:11.5px;letter-spacing:0;white-space:nowrap}
.fd-reports section{border:0!important;background:none!important;box-shadow:none!important;padding:12px 0 0!important}
.fd-reports section .font-mono{font-size:14px;letter-spacing:.05em}
.fd-reports section ul{margin-top:8px;gap:6px}
.fd-reports section li p{display:none}
.fd-reports section li .text-sm{font-size:16px}
.fd-reports section li .h-1\\.5{height:8px}

.fd-team main>div>*:not(header):not(:last-child){display:none!important}
.fd-team main>div>div{margin-top:12px!important;gap:0!important}
.fd-team section:not(:has(li.qs-rise)),.fd-team section>*:not(ul:last-of-type){display:none!important}
.fd-team section{border:0!important;background:none!important;box-shadow:none!important;padding:0 16px!important}
.fd-team section ul:last-of-type{margin-top:0;gap:7px}
.fd-team li.qs-rise{padding:5px 12px;background:#121118;gap:12px}
.fd-team li img{width:36px;height:36px;border-radius:9px;image-rendering:pixelated}
.fd-team li .font-bold{font-size:17px}
.fd-team li p+p,.fd-team li button{display:none!important}
.fd-team li .rounded-md{font-size:13px;letter-spacing:.02em}
.fd-team li select{appearance:none;font-size:15px;padding:6px 12px;color:#fff;background:rgb(255 255 255/.06)}

.fd-stores main>div>*:not(header):not(.grid):not(ul){display:none!important}
.fd-stores main .mt-8.grid{margin:14px 16px 0!important;gap:10px}
.fd-stores main .mt-8.grid>*:nth-child(2),.fd-stores main .mt-8.grid>*:nth-child(3){display:none!important}
.fd-stores main .mt-8.grid>*{padding:12px 14px;background:#121118}
.fd-stores main .mt-8.grid .font-mono{font-size:12px;letter-spacing:.02em;white-space:nowrap}
.fd-stores main .mt-8.grid p+p,.fd-stores main .mt-8.grid .text-2xl{font-size:25px;margin-top:4px}
.fd-stores ul{margin:10px 16px 0!important;border:0!important;background:none!important;display:grid;gap:8px;overflow:visible!important}
.fd-stores ul>li{border:1px solid rgb(255 255 255/.08)!important;border-radius:14px;background:#121118}
.fd-stores li>div{flex-direction:row!important;align-items:center;justify-content:space-between;padding:9px 13px!important;gap:10px!important}
.fd-stores li a.group{flex:none}
.fd-stores li a.group .text-sm{font-size:17px}
.fd-stores li a.group>span:last-child .text-xs,.fd-stores li .grid>*:nth-child(n+2),.fd-stores li .grid .font-mono,.fd-stores li a.hidden{display:none!important}
.fd-stores li .grid{display:block!important;width:auto!important}
.fd-stores li .grid p+p{font-size:18px;margin-top:0}
`;

const Page: React.FC<{ name: string; css?: string; bare?: boolean; children: React.ReactNode }> = ({ name, css = "", bare, children }) => {
  const root = useRef<HTMLDivElement>(null);
  usePictures(root);
  return (
    <div ref={root} className={bare ? undefined : panelClass} style={{ position: "relative", width: DASH.w, height: DASH.h }}>
      <style>{CSS + css}</style>
      <Viewport className={`fd fd-${name}`} width={DASH.w} height={DASH.h} style={{ overflow: "visible" }}>
        <ToastProvider>
          <PopupProvider>{children}</PopupProvider>
        </ToastProvider>
      </Viewport>
    </div>
  );
};
const Still = { Shop: memo(ShopPage), Orders: memo(OrdersPage), Products: memo(ProductsPage), Reports: memo(ReportsPage), Team: memo(TeamPage), Network: memo(NetworkPage) };

// The month's sales: bars rise one after another while the total counts up. `up` runs from 0 to 1.
export const SalesPanel: React.FC<{ t: number; at: number; every?: number }> = ({ t, at, every = 1 }) => {
  // One value a frame, so the text is never two numbers at once.
  const up = go(Math.floor(t + 1e-6), at, 30 * every + 8, SETTLE);
  const total = up === 1 ? TOTAL : cents(Math.max(0.01, TOTAL * up));
  const count = Math.round(COUNT * up);
  const state = useMemo(
    () => ({
      "session.email": true,
      "shop.shop": { id: SHOP_ID, name: STORE, currency: "USD", owned: true, total_earned: TOTAL, earned_today: 0, earned_7d: 0, earned_30d: TOTAL, _count: { products: 6 } },
      "shop.loadedId": SHOP_ID,
      "shop.salesState": "ready",
      "shop.sales": { series: SERIES, days: 30, maxDays: 365, plan: "NETWORK", totalRevenue: total, totalOrders: count, previousRevenue: total / 1.18, previousOrders: null },
      "SalesChart.width": 300,
    }),
    [total, count],
  );
  const bars = SERIES.map((_, i) => `.fd-sales svg>path:nth-of-type(${i + 1}){transform-box:fill-box;transform-origin:50% 100%;transform:scaleY(${go(t, at + i * every, 16).toFixed(4)})}`).join("");
  const line = go(t, at + 30 * every, 10);
  return (
    <Page name="sales" css={`${bars}.fd-sales svg>line{opacity:${line}}.fd-sales section p>span+span.rounded-full{opacity:${line}}`}>
      <Film state={state}>
        <Still.Shop />
      </Film>
    </Page>
  );
};

const LAST = [
  ["prod_mvp", "Steve", 19, 42],
  ["prod_key_epic", "Herobrine", 18, 57],
  ["prod_key_vote", "Kai", 17, 20],
  ["prod_legend", "Alex", 15, 8],
  ["prod_vip", "Zuri", 12, 31],
] as const;
// `paid` is what the newest one cost when a code was used.
// The newest orders fall in from the side, then turn from Waiting to Delivered one by one, oldest first.
export const OrdersPanel: React.FC<{ t: number; at: (i: number) => number; done: (i: number) => number; paid?: number }> = ({ t, at, done, paid }) => {
  const ready = LAST.filter((_, i) => t >= done(i)).length;
  const state = useMemo(
    () => ({
      "orders.orders": LAST.map(([id, nickname, hour, minute], i) => ({ id: `order_${i}`, product: product(id).name, nickname, date: new Date(2026, 10, 30, hour, minute).getTime() / 1000, price: (i === 0 && paid) || product(id).price, currency: "USD", icon: product(id).icon, delivered: i >= LAST.length - ready })),
      "orders.loadedId": SHOP_ID,
    }),
    [ready, paid],
  );
  const css = LAST.map((_, i) => {
    const p = go(t, at(i), 15);
    const flash = t >= done(LAST.length - 1 - i) ? 1 - go(t, done(LAST.length - 1 - i), 16, SETTLE) : 0;
    return `.fd-orders li:not([aria-hidden]):nth-child(${i + 2}){opacity:${Math.min(1, p * 2)};transform:translate(${(1 - p) * 260}px,${(1 - p) * -30}px) rotate(${(1 - p) * 6}deg);background:rgb(52 211 153/${0.16 * flash})}`;
  }).join("");
  return (
    <Page name="orders" css={css}>
      <Film state={state}>
        <Still.Orders />
      </Film>
    </Page>
  );
};

const CARDS = ["prod_vip", "prod_mvp", "prod_legend", "prod_key_epic"] as const;
const PRODUCTS_STATE = {
  "products.loadedId": SHOP_ID,
  "products.now": new Date(2026, 10, 30),
  "products.products": CARDS.map((id) => ({ ...product(id), currency: "USD", compareAtPrice: id === "prod_mvp" ? 12.99 : null, action: "" })),
};
// Every card turns over once, on its own frame.
export const ProductsPanel: React.FC<{ t: number; at: (i: number) => number }> = ({ t, at }) => (
  <Page
    name="products"
    css={CARDS.map((_, i) => {
      const p = go(t, at(i), 16);
      return `.fd-products .grid>div:nth-child(${i + 1}){transform:perspective(700px) rotateY(${((1 - p) * -170).toFixed(2)}deg) scale(${(0.8 + 0.2 * p).toFixed(4)});opacity:${p > 0.47 ? 1 : 0}}`;
    }).join("")}
  >
    <Film state={PRODUCTS_STATE}>
      <Still.Products />
    </Film>
  </Page>
);

const REPORT = {
  name: STORE,
  currency: "USD",
  owner: true,
  window: { from: "2026-11-01", to: "2026-11-30", maxDays: 90, earliest: "2026-09-02", clamped: false },
  summary: { revenue: [{ currency: "USD", revenue: TOTAL, average: cents(TOTAL / COUNT) }], orders: COUNT, refunded: 0 },
  series: SERIES,
  seriesCurrency: "USD",
  advanced: {
    refunds: { count: 0, rate: 0, amounts: [] },
    disputes: { count: 0, open: 0, won: 0, lost: 0 },
    buyers: { unique: 52, repeat: 17, repeatShare: 0.33, ordersPerBuyer: 1.5 },
    products: { rows: SOLD.slice(0, 4), more: 0 },
    categories: { rows: [], more: 0 },
    servers: { rows: [], more: 0 },
    codes: { rows: [] },
    bestDays: [],
    weekdays: Array.from({ length: 7 }, () => ({ orders: 0 })),
  },
  advancedLocked: null,
  exportsLocked: null,
  filters: { products: [], modes: [] },
};
const REPORT_STATE = { "reports.state": "ready", "reports.report": REPORT };
// What sells: the bars run out to their length one after another.
export const ReportsPanel: React.FC<{ t: number; at: (i: number) => number }> = ({ t, at }) => (
  <Page
    name="reports"
    css={REPORT.advanced.products.rows
      .map((_, i) => {
        const p = go(t, at(i), 22);
        return `.fd-reports section li:nth-child(${i + 1}) .h-full{transform:scaleX(${p.toFixed(4)});transform-origin:0 50%}.fd-reports section li:nth-child(${i + 1})>div:first-child{opacity:${Math.min(1, p * 1.6)};transform:translateX(${((1 - p) * 60).toFixed(2)}px)}`;
      })
      .join("")}
  >
    <Film state={REPORT_STATE}>
      <Still.Reports />
    </Film>
  </Page>
);

const head = (name: string) => asset(`/heads/${name}`);
const TEAM = [
  { name: "Steve", role: "owner" },
  { name: "Alex", role: "manager" },
  { name: "Kai", role: "editor" },
  { name: "Zuri", role: "support" },
  { name: "Herobrine", role: "viewer" },
];
const TEAM_STATE = {
  "team.loadState": "ready",
  "team.team": {
    owner: { name: TEAM[0].name, email: "", image: head(TEAM[0].name), isYou: true },
    members: TEAM.slice(1).map(({ name, role }) => ({ id: name, name, email: "", image: head(name), role, isYou: false })),
    invites: [],
    seats: { used: 4, max: 15 },
    roles: { advanced: true },
    isOwner: true,
  },
};
export const TEAM_SIZE = TEAM.length;
export const TeamPanel: React.FC<{ t: number; at: (i: number) => number }> = ({ t, at }) => (
  <Page
    name="team"
    css={TEAM.map((_, i) => {
      const p = go(t, at(i), 15);
      return `.fd-team li.qs-rise:nth-child(${i + 1}){opacity:${Math.min(1, p * 2)};transform:translateX(${((1 - p) * (i % 2 ? 190 : -190)).toFixed(2)}px)}`;
    }).join("")}
  >
    <Film state={TEAM_STATE}>
      <Still.Team />
    </Film>
  </Page>
);

const STORES = [
  { name: STORE, logo: EMERALD, revenue: TOTAL, orders: COUNT, online: 3 },
  { name: "Skylands", logo: "/demo/items/mvp-rank.png", revenue: 348.4, orders: 41, online: 2 },
  { name: "Northforge", logo: "/demo/items/legend-rank.png", revenue: 214.15, orders: 26, online: 1 },
];
const ALL = cents(STORES.reduce((sum, s) => sum + s.revenue, 0));
export const StoresPanel: React.FC<{ t: number; at: (i: number) => number; count: number }> = ({ t, at, count }) => {
  const total = cents(ALL * go(Math.floor(t + 1e-6), count, 26, SETTLE));
  const state = useMemo(
    () => ({
      "network.loaded": true,
      "network.data": {
        days: 30,
        stores: STORES.map((s, i) => ({ id: `store_${i}`, name: s.name, logo: asset(s.logo), currency: "USD", revenue: [{ currency: "USD", amount: s.revenue }], orders: s.orders, pending: 0, failed: 0, servers: { online: s.online, stale: 0, offline: 0 }, last_plugin_at: null })),
        totals: { revenue: [{ currency: "USD", amount: total }], orders: 145, pending: 0, failed: 0, online: 6, stale: 0, offline: 0 },
      },
    }),
    [total],
  );
  return (
    <Page
      name="stores"
      css={STORES.map((_, i) => {
        const p = go(t, at(i), 15);
        return `.fd-stores ul>li:nth-child(${i + 1}){opacity:${Math.min(1, p * 2)};transform:perspective(700px) translateY(${((1 - p) * 90).toFixed(2)}px) rotateX(${((1 - p) * -50).toFixed(2)}deg)}`;
      }).join("")}
    >
      <Film state={state}>
        <Still.Network />
      </Film>
    </Page>
  );
};
