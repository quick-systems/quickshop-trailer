import { useId } from "react";
import Studio from "@/components/home/Studio";
import ProductForm, { ProductPreview } from "@/components/dash/ProductForm";
import NewShop from "@/app/app/new/page";
import Wallet from "@/app/app/wallet/page";
import ConnectServer from "@/app/app/shop/[id]/servers/connect/page";
import OrdersPage from "@/app/app/shop/[id]/orders/page";
import { PopupProvider } from "@/components/PopUpContext";
import { ToastProvider } from "@/components/ToastContext";
import { en } from "@/content/home/copy";
import { EXTRA_DEFAULTS } from "@/lib/product-form";
import { paletteSummary, themeFromData } from "@/lib/theme-schema";
import themes from "../generated/themes.json";
import { asset } from "../core/asset";
import { Viewport } from "../core/viewport";
import { SHOP_ID } from "../shims/next-navigation";
import { Film } from "../state";
import { DOMAIN, product, STORE } from "./demo";

// The app's own setup screens at phone width, each cut down to the part a shot talks about. Every value comes from the shot.
export const SCREEN_W = 320;

// Dashboard type is made for a desk; one size up it reaches a phone held at arm's length.
const BASE = `
.scr .text-sm{font-size:15px}
.scr .text-xs{font-size:14px}
.scr [aria-hidden=true].qs-halo{display:none}
.scr header{display:none!important}
.scr main>div{gap:0!important;max-width:none!important}
.scr main>div>*{margin-top:0!important}
`;

// Rules stay with their own screen: two states of one form can share a frame while shots join.
export const Screen: React.FC<{ className: string; css: string; width?: number; children: React.ReactNode }> = ({ className, css, width = SCREEN_W, children }) => {
  const own = `scr${useId().replace(/\W/g, "")}`;
  return (
    <div className={own}>
      <style>{`@scope (.${own}) {${BASE}${css}}`}</style>
      <Viewport className={`scr ${className}`} width={width}>
        {children}
      </Viewport>
    </div>
  );
};

// ---------- Step 1: the form that opens a new store ----------

export type CreateProps = { name: string; page: "name" | "currency" | "review"; currency?: string; creating?: boolean; created?: number; press?: number };
const PAGES = { name: 0, currency: 2, review: 4 };

// The list of currencies is cut to EUR, USD and GBP. `created` runs from 0 to 1 while the tick is drawn; leave it out before that.
export const CreateScreen: React.FC<CreateProps> = ({ name, page, currency = "USD", creating = false, created, press = 0 }) => {
  const done = created !== undefined;
  const css = `
.scr-new aside,.scr-new form>section>p,.scr-new form>section span[aria-hidden=true].font-mono.text-\\[11px\\],.scr-new form button[type=button].group{display:none!important}
.scr-new form{gap:15px!important}
.scr-new form>section{padding:17px 18px!important}
.scr-new [role=radiogroup]>button{padding-block:9px}
.scr-new form>section :is(label,h2){margin-top:0!important;font-size:21px;line-height:1.25}
.scr-new form>section>:is(div,dl){margin-top:15px}
.scr-new form>section>div:has(>label){margin-top:0}
.scr-new form input{font-size:19px;border-color:rgb(168 85 247 / .75)}
.scr-new [role=radiogroup]>button:is(:first-child,:nth-child(n+5)){display:none}
.scr-new [role=radiogroup] .truncate{display:none}
.scr-new dl dt{font-size:14px;letter-spacing:.04em}
.scr-new dl dd span{font-size:17px}
.scr-new dl button{display:none}
.scr-new form>div:last-child button{width:100%;min-height:50px;font-size:18px;scale:${1 - 0.05 * press}}
.scr-new .qs-draw{stroke-dashoffset:${1 - (created ?? 0)}}
.scr-new [role=status]>div>p:first-of-type{font-size:14px}
.scr-new [role=status] h2{font-size:26px}
.scr-new [role=status] h2~*{display:none}
.scr-new [role=status]>div{padding:44px 16px}
`;
  return (
    <Film
      state={{
        "new.step": PAGES[page],
        "new.direction": 1,
        "new.shopName": name,
        "new.currency": currency,
        "new.locale": "en",
        "new.limits": { shops: 0, max: 1, plan: "BASIC" },
        "new.creating": creating,
        "new.created": done ? { name, href: "/app" } : null,
      }}
    >
      <Screen className="scr-new" css={css}>
        <NewShop />
      </Screen>
    </Film>
  );
};

// The form's own live preview: the store header follows every key. In dollars its sample prices are those of the demo store.
export const CreatePreview: React.FC<{ name: string; currency: string; page?: "name" | "currency" }> = ({ name, currency, page = "name" }) => (
  <Film state={{ "new.step": PAGES[page], "new.direction": 1, "new.shopName": name, "new.currency": currency, "new.locale": "en", "new.limits": { shops: 0, max: 1, plan: "BASIC" }, "new.creating": false, "new.created": null }}>
    <Screen
      className="scr-peek"
      css={`
.scr-peek form,.scr-peek aside>*:not([aria-label]),.scr-peek aside [aria-label]>div:first-child{display:none!important}
.scr-peek .text-xl{font-size:27px}
.scr-peek .px-5{padding:18px 18px 16px}
.scr-peek p.truncate{font-size:16px}
.scr-peek .tabular-nums{font-size:17px;color:rgb(255 255 255 / .75)}
${currency === "USD" ? ["prod_vip", "prod_key_epic"].map((id, i) => `.scr-peek .grid>div:nth-child(${i + 1}) .tabular-nums{font-size:0}.scr-peek .grid>div:nth-child(${i + 1}) .tabular-nums::after{content:"$${product(id as "prod_vip").price.toFixed(2)}";font-size:17px}`).join("\n") : ""}
.scr-peek .grid{margin-top:14px}
.scr-peek .grid span.text-center{font-size:14px;padding-block:7px}
.scr-peek .qs-swap.text-xs{display:none}
.scr-peek p.qs-swap{display:none}
`}
    >
      <NewShop />
    </Screen>
  </Film>
);

// ---------- Step 2: the live editor's theme control ----------

const PREMIUM = new Set(["forge", "prism", "realm", "nebula", "obsidian"]);
export const THEME_LIST = Object.entries(themes as Record<string, { meta: { name: string } }>).map(([id, definition]) => ({
  id,
  name: definition.meta.name,
  author: null,
  proOnly: PREMIUM.has(id),
  palettes: paletteSummary(themeFromData({ schemaVersion: 2, definition })).slice(0, 5),
  shots: {},
  covers: {},
}));

export const ThemeControl: React.FC<{ theme: string; palette?: string; width?: number; lit?: number }> = ({ theme, palette = "default", width = 324, lit = 1 }) => (
  <Film state={{ "Studio.themeId": theme, "Studio.palette": palette, "Studio.settings": { ...en.studio.defaults, name: STORE, logo: asset("/logo.png"), accent: "#a855f7", cards: "solid", buttons: "rounded", header: "gradient", columns: "3", radius: 14, domainOn: false, domain: "" } }}>
    <Screen
      className="qs-home scr-control"
      width={width}
      css={`
.scr-control{background:#101016;border-radius:20px}
.scr-control #customize{margin:0!important;padding:0!important;max-width:none}
.scr-control #customize>div:first-child,.scr-control .qs-studio>div.sticky{display:none!important}
.scr-control #customize>div{margin:0!important}
.scr-control .qs-studio>div>div:not([role=tabpanel]){display:none!important}
.scr-control [role=tabpanel]>div:not(:nth-child(1)){display:none!important}
.scr-control [role=tabpanel] label,.scr-control [role=tabpanel] p{font-size:16px;letter-spacing:.04em;color:rgba(255,255,255,.66)}
.scr-control [role=tabpanel] select{font-size:19px;border-color:color-mix(in srgb,rgb(147 197 253 / .8) ${lit * 100}%,rgb(255 255 255 / .1))}
`}
    >
      <Studio themes={THEME_LIST} locale="en" siteHost="quickshop.kotelek.dev" t={en.studio} />
    </Screen>
  </Film>
);

// ---------- Step 3: the product form ----------

const FORM = { name: "", icon: "", price: "", categoryId: "", description: "", compareAtPrice: "", maxPerOrder: "", hidden: false, ...EXTRA_DEFAULTS };

export type ProductProps = { part: "fields" | "command"; name: string; price?: string; art?: string; command?: string; saving?: boolean; done?: boolean; press?: number; lit?: "name" | "price" | "none"; image?: boolean };
export const ProductScreen: React.FC<ProductProps> = ({ part, name, price = "", art = "", command = "", saving = false, done = false, press = 0, lit = "none", image = true }) => {
  const second = part === "command";
  const css = `
.scr-product form{margin-top:0!important}
.scr-product form>section>div:not(:first-child):not(:last-child){display:none!important}
.scr-product form>section>div:last-child{display:${second ? "flex" : "none"};margin-top:24px}
.scr-product form>section>div:first-child>div:not(${second ? ":nth-child(4)" : image ? ":nth-child(1),:nth-child(3),:nth-child(5)" : ":nth-child(1),:nth-child(5)"}){display:none!important}
.scr-product #action-help,.scr-product #price-preview,.scr-product form a,.scr-product .text-xs:is(.text-white\\/35,.text-white\\/30){display:none!important}
.scr-product label{font-size:16px}
.scr-product input{font-size:18px}
.scr-product #${lit}{border-color:rgb(168 85 247 / .8)}
.scr-product [class*="overflow-wrap:anywhere"]{font-size:16px}
.scr-product form ol~*,.scr-product form div:has(>div>button[aria-haspopup]),.scr-product form p+p.font-mono,.scr-product form li>div>span:first-child,.scr-product form li>div>button,.scr-product form li>div>div:last-child:not(.relative){display:none!important}
.scr-product form li p{font-size:15px;line-height:1.5;margin-top:10px;color:rgb(255 255 255 / .6)}
.scr-product button[type=submit]{width:100%;min-height:50px;font-size:18px;scale:${1 - 0.05 * press}}
`;
  return (
    <Film
      state={{
        "ProductForm.form": { ...FORM, name, price, icon: art && asset(art) },
        "ProductForm.commands": [{ key: "cmd-a", text: command }],
        "ProductForm.currency": "USD",
        "ProductForm.shopName": STORE,
        "ProductForm.loadState": "ready",
        "ProductForm.saving": saving,
        "ProductForm.done": done,
        "CommandEditor.focusedKey": "cmd-a",
      }}
    >
      <Screen className="scr-product" css={css}>
        <ProductForm shopId={SHOP_ID} />
      </Screen>
    </Film>
  );
};

// `flat` keeps the picture low, for a card that shares the frame with the form.
export const ProductCard: React.FC<{ name: string; price: string; art: string; flat?: boolean }> = ({ name, price, art, flat = false }) => (
  <Screen
    className="scr-card"
    css={`
.scr-card>div>div>div>div:first-child{aspect-ratio:${flat ? "5/2" : "8/5"}!important}
.scr-card img{padding:0!important;scale:${flat ? 1.3 : 1.5}}
.scr-card>div>div>p{display:none}
.scr-card .font-bold.text-white:not(span){font-size:23px}
.scr-card .text-lg{font-size:28px}
.scr-card span.block{font-size:18px;padding-block:13px}
`}
  >
    <ProductPreview form={{ ...FORM, name, price, icon: art && asset(art) }} currency="USD" locale="en" />
  </Screen>
);

// ---------- Step 4: Stripe and the server ----------

// `rows` fills in the checks of a connected account one by one.
export const WalletScreen: React.FC<{ ready: boolean; rows?: number[]; press?: number }> = ({ ready, rows = [1, 1, 1], press = 0 }) => (
  <Film
    state={{
      "wallet.stripeStatus": ready ? { configured: true, connected: true, ready: true, detailsSubmitted: true, chargesEnabled: true, payoutsEnabled: true } : { configured: true, connected: false },
      "wallet.checking": false,
      "wallet.polling": false,
    }}
  >
    <Screen
      className="scr-wallet"
      css={`
.scr-wallet main>div>*:not(section:first-of-type),.scr-wallet section>div:last-child>:is(p,ol),.scr-wallet section>div:first-child p{display:none!important}
.scr-wallet h2{margin-top:0;font-size:26px}
.scr-wallet h2 svg{font-size:38px}
.scr-wallet section>div:first-child span{font-size:15px}
.scr-wallet section li{font-size:17px;padding:14px}
${rows.map((p, i) => `.scr-wallet section li:nth-child(${i + 1}){opacity:${p};translate:${(1 - p) * 40}px 0}`).join("\n")}
.scr-wallet section button{width:100%;min-height:50px;font-size:18px!important;scale:${1 - 0.05 * press}}
.scr-wallet section>div:last-child>div:last-child{display:${ready ? "none" : "block"};margin-top:26px}
`}
    >
      <Wallet />
    </Screen>
  </Film>
);

const serverOf = (online: boolean) => ({ address: DOMAIN, health: online ? "online" : "never", last_seen_at: online ? Math.floor(Date.now() / 1000) - 3 : null, first_seen_at: null, players: online ? 24 : null, max_players: online ? 100 : null, platform: online ? "Paper 1.21.4" : null, version: online ? "1.11.0" : null, pending: 0, failed: 0, modes: [] });

// The page that waits for the plugin: `part` keeps its status card or its console, which shows its lines `from` to `lines` and has space up to `room`.
export const ConnectScreen: React.FC<{ part: "status" | "console"; connected: boolean; lines?: number; from?: number; room?: number }> = ({ part, connected, lines = 4, from = 1, room = 4 }) => {
  const seen = Math.floor(Date.now() / 1000) - 3;
  return (
    <ToastProvider>
      <Film
        state={{
          "connect.data": { shop: { name: STORE, last_plugin_at: connected ? seen : null }, servers: connected ? [serverOf(true)] : [], any_server: false, has_key: true, unrouted_modes: [] },
          "connect.loadedId": SHOP_ID,
          "connect.error": null,
          "connect.downloaded": true,
          "connect.copied": true,
          "connect.listening": true,
          "connect.justConnected": false,
          "connect.checking": false,
        }}
      >
        <Screen
          className={`scr-connect scr-connect-${part}`}
          css={`
.scr-connect main>div>div:last-child{margin-top:0!important}
.scr-connect-status main>div>div>*:not(section){display:none!important}
.scr-connect-status section{padding:30px 14px 32px!important}
.scr-connect-status section h2{font-size:23px}
.scr-connect-status section h2~*:not(p:has(span)),.scr-connect-status section .font-mono{display:none!important}
.scr-connect-status section p:has(span) span{font-size:15px;letter-spacing:0;text-transform:none;padding:5px 10px}
.scr-connect-status .w-20{width:92px}
.scr-connect-status .w-20>span:last-child{font-size:15px;color:rgb(255 255 255 / .7)}
.scr-connect-console main>div>div>*:not(ol),.scr-connect-console ol>li:not(:last-child),.scr-connect-console details{display:none!important}
.scr-connect-console li{padding:0!important;border:0!important;background:none!important;box-shadow:none!important}
.scr-connect-console li>div>span,.scr-connect-console li h2,.scr-connect-console li h2+p{display:none!important}
.scr-connect-console li .overflow-hidden{margin:0!important;background:#0b0b10}
.scr-connect-console li .overflow-hidden>div:first-child{padding:12px 14px}
.scr-connect-console li .overflow-hidden>div:first-child span:last-child{font-size:14px;letter-spacing:.06em;color:rgb(255 255 255 / .55)}
.scr-connect-console li .overflow-hidden>div:last-child{font-size:16px;line-height:1.5;gap:8px;padding:16px 14px 18px}
.scr-connect-console li .overflow-hidden>div:last-child>:nth-child(n+${Math.floor(lines) + 1}){visibility:hidden}
.scr-connect-console li .overflow-hidden>div:last-child>:is(:nth-child(-n+${from - 1}),:nth-child(n+${room + 1})){display:none}
`}
        >
          <ConnectServer />
        </Screen>
      </Film>
    </ToastProvider>
  );
};

// ---------- The first order ----------

export const ORDER_W = 364;
export const FirstOrder: React.FC<{ player: string; id: Parameters<typeof product>[0]; delivered: boolean }> = ({ player, id, delivered }) => {
  const p = product(id);
  return (
    <ToastProvider>
      <PopupProvider>
        <Film state={{ "orders.orders": [{ id: "order_0", product: p.name, nickname: player, date: new Date(2026, 10, 30, 19, 42).getTime() / 1000, price: p.price, currency: "USD", icon: p.icon, delivered }], "orders.loadedId": SHOP_ID }}>
          <Screen
            className="scr-orders"
            width={ORDER_W}
            css={`
.scr-orders main>div>*:not(header):not(ul){display:none!important}
.scr-orders ul{margin-top:0!important}
.scr-orders li a{padding:18px 16px}
.scr-orders li a *{flex-wrap:nowrap!important;white-space:nowrap}
.scr-orders li a .rounded-md{font-size:13px;letter-spacing:.02em;padding:3px 7px}
.scr-orders .sm\\:hidden{display:none!important}
.scr-orders .qs-slot img{scale:1.5}
.scr-orders li a>span:first-child>span+span>span:first-child,.scr-orders li a>span:last-child>span{font-size:18px!important}
.scr-orders li a>span:first-child>span+span>span+span{font-size:15px!important}
`}
          >
            <OrdersPage />
          </Screen>
        </Film>
      </PopupProvider>
    </ToastProvider>
  );
};
