import { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import Codes from "@/app/app/shop/[id]/codes/page";
import { ScheduleSection } from "@/components/dash/ProductAdvanced";
import { ToastProvider } from "@/components/ToastContext";
import { EXTRA_DEFAULTS } from "@/lib/product-form";
import { pick, useLayout, type Layout } from "../core/layout";
import { enter, ramp, typed } from "../core/motion";
import { Storefront, type Product } from "../core/store";
import { Chip, Copy, Cursor, Step, copyBox, headline, pressScale } from "../core/ui";
import { Place, Viewport } from "../core/viewport";
import type { Cues, Previews, Scene } from "../scene";
import { Film } from "../state";

const LINES = ["Run sales", "on autopilot."];

export const previews: Previews = { main: { dur: 180, lines: LINES } };

// Three pieces of equal length, each with one action.
const timesOf = (dur: number) => {
  const [sale, code, vip] = [0, 1, 2].map((i) => Math.round((i * dur) / 3));
  return { sale: sale + 3, code, vip, on: sale + 14, type: code + 10, choose: vip + 24 };
};

const boxOf = (L: Layout) => pick(L, { x: 900, y: 104, width: 455, scale: 2, caption: 56, chip: 32, card: 170 }, { x: L.left, y: L.top + 234, width: 348, scale: 2.5, caption: 60, chip: 40, card: 190 });
const type = { "--text-sm": "16px", "--text-xs": "16px" } as React.CSSProperties;

const Piece: React.FC<{ caption: string; plan: "pro" | "all"; name: string; css: string; height?: number; children: React.ReactNode }> = ({ caption, plan, name, css, height, children }) => {
  const box = boxOf(useLayout());
  return (
    <>
      <div style={{ position: "absolute", left: box.x, top: box.y }}>
        <div style={headline(box.caption)}>{caption}</div>
        <Chip size={box.chip} tone={plan === "pro" ? "pro" : "ok"} style={{ marginTop: 18 }}>
          {plan === "pro" ? "Pro and Network" : "Every plan"}
        </Chip>
      </div>
      <Place x={box.x} y={box.y + box.card} scale={box.scale} ax={0} ay={0}>
        <Viewport width={box.width} height={height} className={`${name} qs-ui`} style={type}>
          <style>{css}</style>
          {children}
        </Viewport>
      </Place>
    </>
  );
};

// The browser writes datetime-local values in its own locale, without the weekday. The input stays, its text is set here.
const dateText = (field: string, text: string) => `${field}{position:relative;display:block}
${field} input{color:transparent}
${field}::after{content:"${text}";position:absolute;left:13px;bottom:0;height:var(--date-h);display:flex;align-items:center;font-size:16px;font-weight:500;color:#fff}`;

const SALE = { ...EXTRA_DEFAULTS, saleMode: "percent", salePercent: "20", saleStart: "2027-06-11T18:00", saleEnd: "2027-06-13T23:59" };
const LIMITS = { step: 0.01, min: 0.5, max: 10000 };
const ignore = () => undefined;

const Sale: React.FC<{ press: number }> = ({ press }) => {
  const t = useCurrentFrame();
  const on = ramp(t, press, press + 7);
  const p = enter(t, press + 3, 14);
  const css = `.auto-sale{--date-h:42px}
.auto-sale>div>div{background:#0d0c10}
.auto-sale [id=product-schedule-body]{border-top:0;min-height:300px;gap:16px}
.auto-sale div:has(>h3),.auto-sale #product-schedule-body>*:not(:first-child):not(.rounded-lg),.auto-sale #sale-help,.auto-sale #product-schedule-body .rounded-lg>label,.auto-sale #product-schedule-body .rounded-lg p{display:none}
.auto-sale #product-schedule-body>div:first-child{align-items:center}
.auto-sale #sale-label{font-size:18px}
.auto-sale [role=switch]{scale:${pressScale(t, press)};background-color:color-mix(in srgb,#611aa8 ${on * 100}%,rgba(255,255,255,.08))}
.auto-sale [role=switch] span{--tw-translate-x:${on * 20}px}
.auto-sale #product-schedule-body>.rounded-lg{opacity:${p};translate:0 ${(1 - p) * 24}px}
.auto-sale #product-schedule-body .font-mono{font-size:18px;color:rgba(255,255,255,.7)}
.auto-sale [role=radiogroup]{display:none}
${dateText(".auto-sale div:has(>#saleStart)", "Fri, 11 Jun 2027, 18:00")}
${dateText(".auto-sale div:has(>#saleEnd)", "Sun, 13 Jun 2027, 23:59")}`;
  return (
    <Piece caption="Weekend sale" plan="pro" name="auto-sale" css={css}>
      <ScheduleSection form={{ ...SALE, saleOn: t >= press }} update={ignore} currency="USD" limits={LIMITS} locked={false} open onToggle={ignore} />
    </Piece>
  );
};

const CODE = "SUMMER10";
const CATALOG = { currency: "USD", canEdit: true, products: [], categories: [] };
const FORM = { code: "", kind: "percent", discount: "10", amountOff: "", limit: "100", expiresAt: "2027-08-31T23:59", startsAt: "", minCart: "", perBuyerLimit: "", productIds: [], categoryIds: [], stackWithSales: true };

// Shows the fields every plan has, in the two columns the page uses from 640 px on.
const codeCss = `.auto-code{--date-h:46px}
.auto-code main>div>*:not(.scroll-mt-24){display:none}
.auto-code section{margin-top:0;padding:16px}
.auto-code form{margin-top:12px}
.auto-code form>.grid{gap:10px 12px}
.auto-code input::-webkit-calendar-picker-indicator{filter:none!important}
.auto-code section>div:first-child{align-items:center;flex-wrap:nowrap;gap:8px}
.auto-code h2{font-size:18px;white-space:nowrap}
.auto-code form>*:not(:first-child),.auto-code form>.grid>div,.auto-code form label>.mt-1{display:none}
.auto-code form>.grid{grid-template-columns:1fr 1fr}
.auto-code form>.grid>label:first-child,.auto-code form>.grid>label:last-child{grid-column:span 2}
.auto-code section .text-\\[11px\\]{font-size:15px}
${dateText(".auto-code label:last-child", "Tue, 31 Aug 2027, 23:59")}`;

const Code: React.FC<{ from: number }> = ({ from }) => {
  const t = useCurrentFrame();
  const code = t < from ? "" : typed(CODE, t, from, 2);
  return (
    <Piece caption="Discount code" plan="all" name="auto-code" css={codeCss}>
      <Film state={{ "codes.loadState": "ready", "codes.catalog": CATALOG, "codes.codes": [], "codes.now": 0, "codes.form": { ...FORM, code } }}>
        <ToastProvider>
          <Codes />
        </ToastProvider>
      </Film>
    </Piece>
  );
};

const OPTIONS = [
  { id: "d30", name: "30 days", price: 4.99, priceLabel: "$4.99", compareAtLabel: null },
  { id: "d90", name: "90 days", price: 12.99, priceLabel: "$12.99", compareAtLabel: null },
  { id: "d365", name: "365 days", price: 39.99, priceLabel: "$39.99", compareAtLabel: null },
];
const withOptions = (list: Product[]) => list.filter((p) => p.id === "prod_vip").map((p) => ({ ...p, name: "VIP", variants: OPTIONS, variantLabel: "Duration", fromPrice: true }));
const HIDE: ("motd" | "buyers")[] = ["motd", "buyers"];

const vipCss = `.auto-vip .qs-store{background:none!important;min-height:0!important;padding:0!important}
.auto-vip .qs-store::before,.auto-vip .qs-store::after,.auto-vip .qs-header,.auto-vip .qs-layer,.auto-vip .qs-tabs,.auto-vip .qs-card-desc,.auto-vip .qs-card-media,.auto-vip .qs-section:not(.qs-section-products),.auto-vip .qs-section-products>*:not(:has(.qs-card)):not(.qs-grid){display:none!important}
.auto-vip .qs-wrap,.auto-vip .qs-section,.auto-vip .qs-grid{padding:0!important;margin:0!important;max-width:none!important}
.auto-vip .qs-card-name{font-size:20px!important}
.auto-vip .qs-card-price{font-size:24px!important}
.auto-vip .qs-variant-label,.auto-vip .qs-variant-name,.auto-vip .qs-variant-price,.auto-vip .qs-btn{font-size:16px!important}`;

// The card alone: the window ends before the footer of the store.
const VIP_H = 290;

const Vip: React.FC<{ choose: number }> = ({ choose }) => {
  const t = useCurrentFrame();
  const chosen = t >= choose;
  const state = useMemo(() => ({ "StorefrontProducts.picked": chosen ? { prod_vip: "d90" } : {} }), [chosen]);
  return (
    <Piece caption="VIP for 30, 90 or 365 days" plan="pro" name="auto-vip" height={VIP_H} css={`${vipCss}.auto-vip .qs-variant:nth-of-type(2){scale:${pressScale(t, choose)}}`}>
      <Film state={state}>
        <Storefront theme="aurora" hide={HIDE} products={withOptions} />
      </Film>
    </Piece>
  );
};

export const Autopilot: Scene = ({ dur, lines = LINES, sub, tint, hook }) => {
  const L = useLayout();
  const box = boxOf(L);
  const { sale, code, vip, on, type: typing, choose } = timesOf(dur);
  const at = (vx: number, vy: number) => ({ x: box.x + vx * box.scale, y: box.y + box.card + vy * box.scale });
  return (
    <AbsoluteFill>
      <Copy lines={lines} sub={sub} {...copyBox(L)} tint={tint} at={hook ? -1 : 0} out={dur - 7} />
      <Step from={hook ? 0 : sale} to={code} still={hook}>
        <Sale press={on} />
      </Step>
      <Cursor from={4} to={on + 16} stops={[{ ...at(box.width - 32, 36), at: on }]} />
      <Step from={code} to={vip}>
        <Code from={typing} />
      </Step>
      <Step from={vip} to={dur}>
        <Vip choose={choose} />
      </Step>
      <Cursor from={vip + 6} to={choose + 16} stops={[{ ...at(170, 170), at: choose }]} />
    </AbsoluteFill>
  );
};

const m = timesOf(previews.main.dur);
export const cues: Cues = {
  main: [
    [m.on, "click"],
    [m.code + 3, "pop", 0.7],
    ...Array.from({ length: CODE.length }, (_, i) => [m.type + i * 2, "key"] as const),
    [m.vip + 3, "pop", 0.7],
    [m.choose, "click"],
  ],
};
