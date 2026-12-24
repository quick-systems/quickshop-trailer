import { useCurrentFrame } from "remotion";
import { ServerCard } from "@/app/app/shop/[id]/servers/page";
import OrderDetailPage from "@/app/app/shop/[id]/orders/[orderId]/page";
import { PopupProvider } from "@/components/PopUpContext";
import { ToastProvider } from "@/components/ToastContext";
import { clamp01, come } from "../kit/ease";
import { SHOP_ID } from "../shims/next-navigation";
import { Film } from "../state";
import { DOMAIN } from "./demo";

const SERVERS = [
  { name: "Lobby", players: 41, max: 200 },
  { name: "Survival", players: 59, max: 120 },
  { name: "SkyBlock", players: 28, max: 80 },
];
const host = (name: string) => `${name.toLowerCase()}.example.net`;
const server = (s: (typeof SERVERS)[number]) => ({ address: host(s.name), health: "online", last_seen_at: null, first_seen_at: null, players: s.players, max_players: s.max, platform: "Paper 1.21.4", version: "1.11.0", pending: 0, failed: 0, modes: [{ id: s.name, name: s.name }] });

// The servers page, one card per server, sized for a phone. Cards come in on the given frames.
export const SERVERS_PANEL = { w: 330, h: 388 };
const SERVERS_CSS = `
.film-servers{background:#0b0b0e;height:100%;box-sizing:border-box;padding:14px}
.film-servers ul{display:flex;flex-direction:column;gap:12px}
.film-servers li{padding:16px 14px!important;height:112px;box-sizing:border-box}
.film-servers li>div:first-child p{flex-wrap:nowrap!important;justify-content:space-between}
.film-servers li>div:first-child{gap:0!important}
.film-servers li>div:first-child>div{width:100%}
.film-servers li>div:first-child p+p,.film-servers li>div:last-child,.film-servers li>div:nth-child(2)>*:nth-child(n+3){display:none!important}
.film-servers li>div:nth-child(2){margin-top:12px!important}
.film-servers .font-mono.text-sm{font-size:16px;letter-spacing:-.02em;white-space:nowrap}
.film-servers li [class*="text-[10px]"]{font-size:12px}
.film-servers li .text-sm{font-size:16px}
`;
export const ServersPanel: React.FC<{ at: readonly number[] }> = ({ at }) => {
  const t = useCurrentFrame();
  return (
    <div className="film-servers">
      <style>{SERVERS_CSS + at.map((f, i) => `.film-servers li:nth-child(${i + 1}){opacity:${clamp01(come(t, f, 12) * 1.5)};transform:translateY(${(1 - come(t, f, 12)) * 60}px)}`).join("")}</style>
      <ul>
        {SERVERS.map((s, i) => (
          <ServerCard key={s.name} server={server(s)} shopId={SHOP_ID} index={i} onRemove={null} removing={false} />
        ))}
      </ul>
    </div>
  );
};

// The delivery part of an order's page: it waits for a server that is off, then goes through.
export const DELIVERY_PANEL = { w: 340, h: 368 };
const DELIVERY_CSS = `
.film-delivery{background:#0b0b0e;height:100%;overflow:hidden}
.film-delivery main,.film-delivery main>div,.film-delivery main *:has(>section[aria-labelledby=delivery-status]){padding:0!important;margin:0!important;max-width:none!important;gap:0!important}
.film-delivery :is(header,nav){display:none!important}
.film-delivery *:has(>section[aria-labelledby=delivery-status])>*:not(section){display:none!important}
.film-delivery *:has(section[aria-labelledby=delivery-status])>*:not(:has(section[aria-labelledby=delivery-status])):not(section):not(section *){display:none!important}
.film-delivery section{border:0!important;background:none!important;box-shadow:none!important;margin:0!important;padding:20px!important;border-radius:0!important}
.film-delivery section>div:nth-of-type(1) p+p{font-size:15px;line-height:1.45;margin-top:8px;overflow:hidden}
.film-delivery section .mt-4>div:nth-child(-n+2),.film-delivery section>a{display:none!important}
.film-delivery section .mt-4>div .text-xs,.film-delivery section>p.mt-4,.film-delivery section .mt-4>div>span:first-child:not(:only-child){display:none!important}
.film-delivery section .mt-4>div{justify-content:flex-start!important}
.film-delivery section p[class*=font-mono]{font-size:13px}
.film-delivery section>p.mt-6{margin-top:12px}
.film-delivery section .text-sm{font-size:16px}
.film-delivery section ol{margin-top:12px}
.film-delivery section li{padding-bottom:8px}
.film-delivery section ol .text-xs{font-size:13px}
`;
export const DeliveryPanel: React.FC<{ online: number; delivered: number }> = ({ online, delivered }) => {
  const t = useCurrentFrame();
  const on = t >= online;
  const done = t >= delivered;
  const when = (minutes: number) => Math.floor(new Date(2026, 10, 30, 19, 42 + minutes).getTime() / 1000);
  // Back online, the server still has to ask for the order; it gets it and delivers it at once.
  const events = done ? ["sent", "delivered"].map((type) => ({ type, at: when(38), server: DOMAIN })) : [];
  const order = { id: "ord_7f3a", delivered: done ? "1" : null, price: 9.99, currency: "USD", items: [{ name: "MVP rank", qty: 1, price: 9.99 }], nickname: "Steve", customer: null, date: when(0), delivered_at: done ? when(38) : null, actions: "[]", parts: [], owned: true };
  const delivery = { orderId: order.id, status: done ? "delivered" : "pending", events, can_retry: false, error: null, attempts: done ? 1 : 0, last_attempt_at: done ? when(38) : null, servers: [{ address: DOMAIN, modes: [], health: on ? "online" : "offline", last_seen_at: null }] };
  return (
    <div className="film-delivery">
      <style>{`${DELIVERY_CSS}.film-delivery section>div:nth-of-type(1) p+p{height:${66 - 44 * come(t, delivered, 14)}px}${[2, 3].map((n) => `.film-delivery section li:nth-child(${n}){opacity:${clamp01(come(t, delivered + n * 4 - 8, 14) * 1.5)};transform:translateY(${(1 - come(t, delivered + n * 4 - 8, 14)) * 40}px)}`).join("")}`}</style>
      <ToastProvider>
        <PopupProvider>
          <Film state={{ "shop.loadedId": undefined, "shop.order": order, "shop.delivery": delivery }}>
            <OrderDetailPage />
          </Film>
        </PopupProvider>
      </ToastProvider>
    </div>
  );
};
