import { AbsoluteFill, useCurrentFrame } from "remotion";
import Setup from "@/components/home/Setup";
import ProductForm, { ProductPreview } from "@/components/dash/ProductForm";
import NewShop from "@/app/app/new/page";
import Wallet from "@/app/app/wallet/page";
import { ServerCard } from "@/app/app/shop/[id]/servers/page";
import { en } from "@/content/home/copy";
import { EXTRA_DEFAULTS } from "@/lib/product-form";
import { asset } from "../core/asset";
import { sans } from "../core/fonts";
import { pick, useLayout } from "../core/layout";
import { enter, leave, ramp, typed } from "../core/motion";
import { Copy, Cursor, PURPLE, Step, copyBox, pressScale, type Lines, type Stop, type Tint } from "../core/ui";
import { Place, Viewport } from "../core/viewport";
import type { Cues, Previews, Scene } from "../scene";
import { SHOP_ID } from "../shims/next-navigation";
import { Film } from "../state";
import { Control, EMERALD, LIST, STORE_CSS, Window, type Look } from "./Themes";

export const previews: Previews = {
  main: { dur: 206 },
  long: { dur: 746, hook: true, tint: { a: "#143a8a", b: "#60a5fa" }, lines: ["Your first sale", "in four steps."] },
};

// Both cuts count in the music's beats.
const grid = (dur: number, beats: number) => (n: number) => Math.round((n * dur) / beats);
const MAIN_BEATS = 16;
const LONG_BEATS = 58;
const HOOK = 6;
const EACH = 13;

const LINES = ["Four steps to", "your first sale."] as const;
const NAME = "Blockhaven";
const AURORA = LIST.find((theme) => theme.id === "aurora");

// ---------- main: the site's four cards, one at a time ----------

const CARD_W = 300;
const COMMAND = "kit vip {player}";

const show = (selector: string, p: number, pop = false) => `${selector}{opacity:${p};${pop ? `scale:${0.6 + 0.4 * p}` : ""}}`;

const cardCss = (only: number, u: number) => {
  const li = `.steps-card li:nth-child(${only + 1})`;
  const row = `${li}>div:last-child>div>span`;
  const rows = [
    [show(`${row}:nth-child(2)`, ramp(u, 32, 37)), show(`${row}:nth-child(3)`, ramp(u, 36, 41))],
    [0, 1, 2, 3].map((k) => show(`${li} .qs-pop:nth-child(${k + 1})`, ramp(u, 14 + k * 5, 20 + k * 5), true)),
    [],
    [show(`${row}:nth-child(1) .qs-pop`, ramp(u, 16, 21), true), show(`${row}:nth-child(2)`, ramp(u, 23, 28)), show(`${row}:nth-child(2) .qs-pop`, ramp(u, 31, 36), true)],
  ][only];
  return `
.steps-card #how{padding:0!important;background:none!important;box-shadow:none!important}
.steps-card #how::before,.steps-card #how::after,.steps-card #how>*:not(ol){display:none!important}
.steps-card ol{display:block!important;margin:0!important;padding:0!important;width:${CARD_W}px}
.steps-card li{--vp:1;background:#0e0e12!important}
.steps-card li:not(:nth-child(${only + 1})){display:none!important}
.steps-card li>div:first-child>span:last-child{display:none!important}
.steps-card li{padding:22px 20px 24px!important}
.steps-card li .qs-step-icon{zoom:1.5}
.steps-card li h3{font-size:27px;letter-spacing:-.03em}
.steps-card li>p{white-space:nowrap;margin-top:6px;color:rgb(255 255 255 / .7)}
.steps-card li>div:last-child{padding-top:24px}
.steps-card li>div:last-child>div{zoom:1.4}
${rows.join("\n")}`;
};

const Card: React.FC<{ index: number; from: number }> = ({ index, from }) => {
  const u = useCurrentFrame() - from;
  return (
    <>
      <style>{cardCss(index, u)}</style>
      <Viewport className="qs-home steps-card" width={640} style={{ background: "none" }}>
        <Setup t={en.setup} shop={{ name: index ? NAME : typed(NAME, u, 10, 2) || " ", language: "English", currency: "USD" }} theme={AURORA} command={index === 2 ? typed(COMMAND, u, 12, 1.5) : COMMAND} />
      </Viewport>
    </>
  );
};

// 1 2 3 4, quiet: the current one is lit, the ones behind it are filled.
const Count: React.FC<{ starts: number[]; x: number; y: number; w: number; tint: Tint }> = ({ starts, x, y, w, tint }) => {
  const t = useCurrentFrame();
  const S = 76;
  const gap = (w - S * 4) / 3;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: S, opacity: enter(t, 4, 16) }}>
      {starts.map((from, i) => {
        const on = i === 0 ? 1 : ramp(t, from, from + 10);
        const line = i === 3 ? 0 : ramp(t, starts[i + 1] - 8, starts[i + 1] + 6);
        return (
          <div key={from}>
            {i < 3 ? (
              <div style={{ position: "absolute", left: i * (S + gap) + S + 16, top: S / 2 - 2, width: gap - 32, height: 4, borderRadius: 2, background: "rgba(255,255,255,0.12)" }}>
                <div style={{ width: `${line * 100}%`, height: 4, borderRadius: 2, background: tint.b }} />
              </div>
            ) : null}
            <div style={{ position: "absolute", left: i * (S + gap), top: 0, width: S, height: S, borderRadius: S, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: sans, fontSize: 40, fontWeight: 700, color: `rgba(255,255,255,${0.45 + 0.55 * on})`, boxShadow: `inset 0 0 0 3px color-mix(in srgb, ${tint.b} ${on * 100}%, rgba(255,255,255,0.16))`, background: `color-mix(in srgb, ${tint.a} ${on * 100}%, transparent)` }}>{i + 1}</div>
          </div>
        );
      })}
    </div>
  );
};

const Main: React.FC<{ dur: number; lines: Lines; sub?: Lines; tint: Tint }> = ({ dur, lines, sub, tint }) => {
  const t = useCurrentFrame();
  const L = useLayout();
  const at = grid(dur, MAIN_BEATS);
  const starts = [2, at(4), at(8), at(12)];
  const card = pick(L, { x: 950, y: 262, s: 810 / CARD_W }, { x: L.left, y: 700, s: L.w / CARD_W });
  return (
    <AbsoluteFill style={{ opacity: 1 - leave(t, dur - 7) }}>
      <Copy {...copyBox(L)} lines={lines} sub={sub} tint={tint} />
      <Count starts={starts} tint={tint} {...pick(L, { x: 950, y: 116, w: 810 }, { x: L.left, y: 540, w: L.w })} />
      {starts.map((from, i) => (
        <Step key={from} from={from} to={starts[i + 1] ?? dur + 7} dx={36} dy={0}>
          <Place x={card.x} y={card.y} scale={card.s} ax={0} ay={0}>
            <Card index={i} from={from} />
          </Place>
        </Step>
      ))}
    </AbsoluteFill>
  );
};

// ---------- long: every step in the app itself ----------

const UI_W = 320;
// Dashboard type is made for a desk; one size up it reaches a phone held at arm's length.
const DASH_CSS = `
.steps-ui .text-sm{font-size:15px}
.steps-ui .text-xs{font-size:14px}
.steps-ui [aria-hidden=true].qs-halo{display:none}
.steps-ui header{display:none!important}
.steps-ui main>div{gap:0!important;max-width:none!important}
.steps-ui main>div>*{margin-top:0!important}
`;

// 9:16 hangs every screen under the headline; 16:9 centres it, so a screen says where its top goes there.
const useSpot = (top: number) => {
  const L = useLayout();
  return pick(L, { x: 955, y: top, s: 2.5 }, { x: L.left, y: 494, s: L.w / UI_W });
};

const Ui: React.FC<{ className: string; css: string; top: number; children: React.ReactNode }> = ({ className, css, top, children }) => {
  const at = useSpot(top);
  return (
    <Place x={at.x} y={at.y} scale={at.s} ax={0} ay={0}>
      <style>{css}</style>
      <Viewport className={`steps-ui ${className}`} width={UI_W}>
        {children}
      </Viewport>
    </Place>
  );
};

const Pointer: React.FC<{ stops: Stop[]; from: number; to: number; top: number }> = ({ stops, from, to, top }) => {
  const at = useSpot(top);
  const L = useLayout();
  return <Cursor from={from} to={to} size={pick(L, 58, 72)} stops={stops.map((s) => ({ ...s, x: at.x + s.x * at.s, y: at.y + s.y * at.s }))} />;
};

// Four cards of the site as the opening list, lit one after another.
const Hook: React.FC = () => {
  const t = useCurrentFrame();
  const L = useLayout();
  const at = pick(L, { x: 900, y: 540, s: 910 / 330, ay: 0.5 }, { x: L.left, y: 510, s: L.w / 330, ay: 0 });
  const css = `
.steps-hook #how{padding:0!important;background:none!important;box-shadow:none!important}
.steps-hook #how::before,.steps-hook #how::after,.steps-hook #how>*:not(ol),.steps-hook li>p{display:none!important}
.steps-hook ol{margin:0!important;padding:0!important;width:330px;gap:12px}
.steps-hook li{background:#0e0e12!important}
.steps-hook li h3{font-size:21px}
.steps-hook li>div:first-child>span:last-child{font-size:16px;color:rgb(255 255 255 / .5)}
${[0, 1, 2, 3].map((k) => `.steps-hook li:nth-child(${k + 1}){--vp:${k ? ramp(t, 4 + k * 11, 14 + k * 11) : 1};box-shadow:inset 0 0 0 1.5px rgb(147 197 253 / ${0.12 + 0.5 * (k ? ramp(t, 4 + k * 11, 14 + k * 11) : 1)})}`).join("\n")}`;
  return (
    <Place x={at.x} y={at.y} scale={at.s} ax={0} ay={at.ay}>
      <style>{css}</style>
      <Viewport className="qs-home steps-hook" width={360} style={{ background: "none", width: 330 }}>
        <Setup t={en.setup} shop={{ name: NAME, language: "English", currency: "USD" }} theme={AURORA} command={COMMAND} />
      </Viewport>
    </Place>
  );
};

// Step 1: the "new shop" form.
const CREATE = { type: 20, next1: 48, usd: 70, next2: 84, english: 104, next3: 117, create: 138, done: 145 };

const CreateShop: React.FC<{ from: number }> = ({ from }) => {
  const u = useCurrentFrame() - from;
  const c = CREATE;
  const turns = [c.next1, c.next2, c.next3].map((f) => f + 3);
  const n = turns.filter((f) => u >= f).length;
  const step = [0, 2, 3, 4][n];
  const since = n ? u - turns[n - 1] : 99;
  const until = n < 3 ? turns[n] - u : 99;
  const p = Math.min(ramp(since, 0, 9), ramp(until, 0, 4));
  const press = [c.next1, c.next2, c.next3, c.create].reduce((m, f) => m * pressScale(u, f), 1);
  const done = u >= c.done;
  const tallness = ramp(u, turns[0], turns[0] + 9, 158, 286);
  const top = done ? 295 : ramp(u, turns[0], turns[0] + 9, 228, 85);
  const css = `${DASH_CSS}
.steps-new aside,.steps-new form>section>p,.steps-new form>section span[aria-hidden=true].font-mono.text-\\[11px\\],.steps-new form button[type=button].group{display:none!important}
.steps-new form{gap:15px!important}
.steps-new form>section{padding:17px 18px!important}
.steps-new [role=radiogroup]>button{padding-block:9px}
.steps-new form>section{min-height:${tallness}px}
.steps-new form>section>*{opacity:${p};translate:${(since < 20 ? 1 - p : 0) * 20}px 0}
.steps-new form>section :is(label,h2){margin-top:0!important;font-size:21px;line-height:1.25}
.steps-new form>section>:is(div,dl){margin-top:15px}
.steps-new form>section>div:has(>label){margin-top:0}
.steps-new [role=radiogroup]>button:nth-child(n+4){display:none}
.steps-new [role=radiogroup] .truncate{display:none}
.steps-new dl dt{font-size:14px;letter-spacing:.04em}
.steps-new dl button{display:none}
.steps-new form>div:last-child button{width:100%;min-height:48px;font-size:17px;scale:${press}}
.steps-new .qs-draw{stroke-dashoffset:${1 - ramp(u, c.done + 5, c.done + 15)}}
.steps-new [role=status]>div>p:first-of-type{font-size:14px}
.steps-new [role=status] h2{font-size:24px}
.steps-new [role=status] h2~*{display:none}
.steps-new [role=status]>div{opacity:${ramp(u, c.done, c.done + 8)};translate:0 ${(1 - enter(u, c.done, 14)) * 14}px;padding:44px 16px}
`;
  return (
    <>
      <Film
        state={{
          "new.step": step,
          "new.direction": 1,
          "new.shopName": u < c.type ? "" : typed(NAME, u, c.type, 2),
          "new.currency": u < c.usd ? "PLN" : "USD",
          "new.locale": u < c.english ? "" : "en",
          "new.limits": { shops: 0, max: 1, plan: "BASIC" },
          "new.creating": u >= c.create + 1,
          "new.created": done ? { name: NAME, href: "/app" } : null,
        }}
      >
        <Ui className="steps-new" css={css} top={top}>
          <NewShop />
        </Ui>
      </Film>
      <Pointer
        top={top}
        from={from + 4}
        to={from + c.done}
        stops={[
          { x: 150, y: 110, at: from + c.type - 3 },
          { x: 200, y: 222, at: from + c.next1 },
          { x: 200, y: 262, at: from + c.usd },
          { x: 200, y: 347, at: from + c.next2 },
          { x: 200, y: 146, at: from + c.english },
          { x: 200, y: 347, at: from + c.next3 },
          { x: 200, y: 347, at: from + c.create },
        ]}
      />
    </>
  );
};

// Step 2: the store under the editor's theme control.
const THEME = { clicks: [32, 66, 100], palette: 134 };
const PICKS = ["aurora", "grove", "sakura", "deco"];
// The top of the store is enough here: the window ends before the filters.
const HERO_CSS = ".themes-store :is(.qs-tabs,.qs-section-products,.qs-footer){display:none!important}.themes-store .qs-store.qs-store.qs-store>.qs-layer{display:none!important}.themes-store .qs-store.qs-store.qs-store{min-height:400px!important}";

const PickTheme: React.FC<{ from: number }> = ({ from }) => {
  const u = useCurrentFrame() - from;
  const L = useLayout();
  const n = THEME.clicks.filter((f) => u >= f).length;
  const coloured = u >= THEME.palette;
  const looks: Look[] = [...PICKS.map((theme, i) => ({ at: i ? from + THEME.clicks[i - 1] : 0, theme, palette: "default" })), { at: from + THEME.palette, theme: "deco", palette: "garnet" }];
  const box = pick(L, { x: 900, y: 70, w: 910, h: 550 }, { x: 70, y: 500, w: 940, h: 566 });
  const control = pick(L, { x: 900, y: 650, s: 2.8, width: 325 }, { x: 70, y: 1092, s: 2.9, width: 324 });
  const spot = (x: number, y: number) => ({ x: control.x + x * control.s, y: control.y + y * control.s });
  return (
    <>
      <style>{STORE_CSS + HERO_CSS}</style>
      <Window box={box} fade={[5000, 5001]} looks={looks} name={NAME} logo={EMERALD} tall />
      <Place x={control.x} y={control.y} scale={control.s} ax={0} ay={0}>
        <Control group="theme" theme={PICKS[n]} palette={coloured ? "garnet" : "default"} name={NAME} logo={EMERALD} width={control.width} />
      </Place>
      <Cursor from={from + 8} to={from + THEME.palette + 18} size={pick(L, 58, 72)} stops={[...THEME.clicks.map((f) => ({ ...spot(230, 66), at: from + f })), { ...spot(20 + 32 * 2 + 20, 112), at: from + THEME.palette }]} />
    </>
  );
};

// Step 3: the product form, one group of fields at a time, then the product as players see it.
const PRODUCT = { name: 12, art: 38, price: 46, command: 64, type: 74, add: 118, done: 121, card: 128 };
const RUN = "lp user {player} parent add vip";
const FORM = { name: "", icon: "", price: "", categoryId: "", description: "", compareAtPrice: "", maxPerOrder: "", hidden: false, ...EXTRA_DEFAULTS };
const ART = "/demo/items/vip-rank.png";

const AddProduct: React.FC<{ from: number }> = ({ from }) => {
  const u = useCurrentFrame() - from;
  const k = PRODUCT;
  const name = u < k.name ? "" : typed("VIP rank", u, k.name, 2);
  const price = u < k.price ? "" : typed("4.99", u, k.price, 3);
  const text = u < k.type ? "" : typed(RUN, u, k.type, 1);
  const form = { ...FORM, name, price, icon: u < k.art ? "" : ART };
  const second = u >= k.command;
  const lit = u < k.art - 6 ? "name" : u >= k.price - 4 ? "price" : "none";
  const css = `${DASH_CSS}
.steps-product form{margin-top:0!important}
.steps-product form>section>div:not(:first-child):not(:last-child){display:none!important}
.steps-product form>section>div:last-child{display:${second ? "flex" : "none"};margin-top:24px}
.steps-product form>section>div:first-child>div:not(${second ? ":nth-child(4)" : ":nth-child(1),:nth-child(3),:nth-child(5)"}){display:none!important}
.steps-product #action-help,.steps-product #price-preview,.steps-product form a,.steps-product .text-xs:is(.text-white\\/35,.text-white\\/30){display:none!important}
.steps-product input{font-size:16px}
.steps-product #${lit}{border-color:rgb(168 85 247 / .7)}
.steps-product [class*="overflow-wrap:anywhere"]{font-size:16px}
.steps-product form ol~*,.steps-product form div:has(>div>button[aria-haspopup]),.steps-product form p+p.font-mono,.steps-product form li>div>span:first-child,.steps-product form li>div>button,.steps-product form li>div>div:last-child:not(.relative){display:none!important}
.steps-product form li p{font-size:15px;line-height:1.5;margin-top:10px;color:rgb(255 255 255 / .6)}
.steps-product button[type=submit]{width:100%;min-height:48px;font-size:17px;scale:${pressScale(u, k.add)}}
`;
  const preview = `.steps-preview>div>div>div>div:first-child{aspect-ratio:8/5!important}.steps-preview img{padding:0!important;scale:1.5}.steps-preview>div>div>p{display:none}.steps-preview .font-bold.text-white:not(span){font-size:20px}.steps-preview .text-lg{font-size:24px}.steps-preview span.block{font-size:16px;padding-block:12px}`;
  return (
    <>
      {[0, k.command, k.card].map((start, i) => (
        <Step key={start} from={from + start} to={from + ([k.command, k.card][i] ?? 1e6)} dx={i ? 36 : 0} dy={0} still={i === 0}>
          {i < 2 ? (
            <Film
              state={{
                "ProductForm.form": form,
                "ProductForm.commands": [{ key: "cmd-a", text }],
                "ProductForm.currency": "USD",
                "ProductForm.shopName": NAME,
                "ProductForm.loadState": "ready",
                "ProductForm.saving": u > k.add,
                "ProductForm.done": u >= k.done,
                "CommandEditor.focusedKey": "cmd-a",
              }}
            >
              <Ui className="steps-product" css={css} top={second ? 196 : 130}>
                <ProductForm shopId={SHOP_ID} />
              </Ui>
            </Film>
          ) : (
            <Ui className="steps-preview" css={preview} top={80}>
              <ProductPreview form={{ ...form, icon: asset(ART) }} currency="USD" locale="en" />
            </Ui>
          )}
        </Step>
      ))}
      <Pointer top={130} from={from + k.art - 18} to={from + k.art + 12} stops={[{ x: 165, y: 196, at: from + k.art }]} />
      <Pointer top={196} from={from + k.add - 18} to={from + k.card} stops={[{ x: 200, y: 232, at: from + k.add }]} />
    </>
  );
};

// Step 4: Stripe, then the server the plugin reports from.
const LIVE = { connect: 36, ready: 42, server: 92, online: 116 };

const Connect: React.FC<{ from: number }> = ({ from }) => {
  const u = useCurrentFrame() - from;
  const ready = u >= LIVE.ready;
  const online = u >= LIVE.online;
  const css = `${DASH_CSS}
.steps-wallet main>div>*:not(section:first-of-type),.steps-wallet section>div:last-child>:is(p,ol),.steps-wallet section>div:first-child p{display:none!important}
.steps-wallet h2{margin-top:0;font-size:24px}
.steps-wallet h2 svg{font-size:36px}
.steps-wallet section>div:first-child span{font-size:14px}
.steps-wallet section li{font-size:16px;padding:13px 14px}
${[0, 1, 2].map((i) => `.steps-wallet section li:nth-child(${i + 1}){opacity:${enter(u, LIVE.ready + 4 + i * 7, 12)};translate:0 ${(1 - enter(u, LIVE.ready + 4 + i * 7, 12)) * 10}px}`).join("\n")}
.steps-wallet section button{width:100%;min-height:48px;font-size:17px!important;scale:${pressScale(u, LIVE.connect)}}
.steps-wallet section>div:last-child>div:last-child{display:${ready ? "none" : "block"};margin-top:26px}
`;
  const card = `${DASH_CSS}
.steps-server li>div:first-child>div>p:nth-child(2),.steps-server li>div:last-child,.steps-server .grid>div:nth-child(4){display:none!important}
.steps-server li>div:first-child>div>p{gap:14px}
.steps-server li>div:first-child>div>p>span:first-child{font-size:21px;width:100%}
.steps-server .grid{margin-top:24px;gap:20px}
.steps-server .grid p:first-child{font-size:14px;letter-spacing:.06em}
.steps-server .grid p:last-child{font-size:18px}
.steps-server li>div:first-child>div>p>span:last-child>span{font-size:16px;padding:5px 12px}
`;
  const server = { address: "play.example.net", health: online ? "online" : "never", last_seen_at: null, first_seen_at: null, players: online ? 24 : null, max_players: online ? 100 : null, platform: online ? "Paper 1.21.4" : null, version: online ? "1.11.0" : null, pending: 0, failed: 0, modes: [] };
  return (
    <>
      <Step from={from} to={from + LIVE.server} still>
        <Film
          state={{
            "wallet.stripeStatus": ready ? { configured: true, connected: true, ready: true, detailsSubmitted: true, chargesEnabled: true, payoutsEnabled: true } : { configured: true, connected: false },
            "wallet.checking": false,
            "wallet.polling": false,
          }}
        >
          <Ui className="steps-wallet" css={css} top={200}>
            <Wallet />
          </Ui>
        </Film>
      </Step>
      <Step from={from + LIVE.server} dx={36} dy={0}>
        <Ui className="steps-server" css={card} top={190}>
          <ul>
            <ServerCard server={server} shopId={SHOP_ID} index={0} onRemove={null} removing={false} />
          </ul>
        </Ui>
      </Step>
      <Pointer top={200} from={from + LIVE.connect - 20} to={from + LIVE.connect + 12} stops={[{ x: 190, y: 154, at: from + LIVE.connect }]} />
    </>
  );
};

const HEADS: Lines[] = [
  ["1. Create", "your shop."],
  ["2. Pick", "a theme."],
  ["3. Add", "your products."],
  ["4. Connect", "and go live."],
];
const SCREENS = [CreateShop, PickTheme, AddProduct, Connect];

const Long: React.FC<{ dur: number; lines: Lines; tint: Tint }> = ({ dur, lines, tint }) => {
  const t = useCurrentFrame();
  const L = useLayout();
  const at = grid(dur, LONG_BEATS);
  const starts = [0, 1, 2, 3].map((i) => at(HOOK + EACH * i));
  return (
    <AbsoluteFill style={{ opacity: 1 - leave(t, dur - 7) }}>
      <Copy {...copyBox(L)} lines={lines} tint={tint} at={-1} out={starts[0] - 7} />
      <Step from={0} to={starts[0]} still>
        <Hook />
      </Step>
      {starts.map((from, i) => {
        const to = starts[i + 1] ?? dur + 7;
        const Screen = SCREENS[i];
        return t >= from && t < to ? (
          <AbsoluteFill key={from}>
            <Copy {...copyBox(L)} lines={HEADS[i]} tint={tint} at={from} out={to - 7} />
            <Step from={from} to={to}>
              <Screen from={from} />
            </Step>
          </AbsoluteFill>
        ) : null;
      })}
    </AbsoluteFill>
  );
};

export const Steps: Scene = ({ dur, lines = LINES, sub, tint = PURPLE, hook }) => (hook ? <Long dur={dur} lines={lines} tint={tint} /> : <Main dur={dur} lines={lines} sub={sub} tint={tint} />);

const m = grid(previews.main.dur, MAIN_BEATS);
const l = (step: number, u: number) => grid(previews.long.dur, LONG_BEATS)(HOOK + EACH * step) + u;
export const cues: Cues = {
  main: [
    [2, "pop", 0.6],
    ...[12, 16, 20, 24, 28].map((f) => [f, "key", 0.5] as const),
    ...[4, 8, 12].map((n) => [m(n), "tick"] as const),
    [m(12) + 31, "success", 0.6],
  ],
  long: [
    ...[15, 26, 37].map((f) => [f, "tick", 0.7] as const),
    ...[0, 4, 8, 12, 16].map((k) => [l(0, CREATE.type + k), "key", 0.6] as const),
    ...[CREATE.next1, CREATE.usd, CREATE.next2, CREATE.english, CREATE.next3, CREATE.create].map((f) => [l(0, f), "click", 0.8] as const),
    [l(0, CREATE.done), "chime", 0.7],
    ...[...THEME.clicks, THEME.palette].map((f) => [l(1, f), "click", 0.8] as const),
    ...[0, 6, 12].map((k) => [l(2, PRODUCT.name + k), "key", 0.6] as const),
    [l(2, PRODUCT.art), "click", 0.8],
    ...[0, 6, 12, 18, 24].map((k) => [l(2, PRODUCT.type + k), "key", 0.6] as const),
    [l(2, PRODUCT.add), "click"],
    [l(2, PRODUCT.card), "pop"],
    [l(3, LIVE.connect), "click"],
    [l(3, LIVE.ready), "chime", 0.7],
    [l(3, LIVE.online), "success"],
  ],
};
