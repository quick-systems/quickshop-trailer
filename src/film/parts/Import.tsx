import { memo, useMemo, useRef } from "react";
import ImportProducts from "@/app/app/shop/[id]/products/import/page";
import Products from "@/app/app/shop/[id]/products/page";
import { panelClass } from "@/components/dash/ui";
import { PopupProvider } from "@/components/PopUpContext";
import { showcaseSample } from "@/lib/showcase-sample";
import { Viewport } from "../core/viewport";
import { go, SETTLE } from "../kit/ease";
import { pressed } from "../kit/stage";
import { SHOP_ID } from "../shims/next-navigation";
import { Film } from "../state";
import { PRODUCTS, STORE } from "./demo";
import { usePictures } from "./pictures";

// The import page and the product list it fills, each cut down to one part.
type Item = (typeof PRODUCTS)[number] & { categoryId: string };
const ITEMS = PRODUCTS as Item[];
const CATEGORIES = (showcaseSample("en", "") as { categories: { id: string; name: string }[] }).categories;
export const IDS = ITEMS.map((p) => p.id);

// The shape /import/preview answers with (../quickshop/src/lib/catalog-import.js), for the demo store's catalog.
const preview = (ids: readonly string[]) => {
  const items = ITEMS.filter((p) => ids.includes(p.id));
  const name = (id: string) => CATEGORIES.find((c) => c.id === id)?.name ?? null;
  return {
    source: "craftingstore",
    store: { name: STORE, currency: "USD" },
    shopCurrency: "USD",
    notes: [],
    categories: CATEGORIES.filter((c) => items.some((p) => p.categoryId === c.id)).map((c) => ({ ref: c.id, name: c.name, exists: false })),
    packages: items.map((p) => ({ ref: p.id, name: p.name, price: p.price, currency: "USD", description: "", imageUrl: p.icon, categoryRef: p.categoryId, categoryName: name(p.categoryId), maxPerOrder: null, exists: false, blocked: null, issues: [] })),
  };
};
const RESULT = { "import.step": 2, "import.result": { created: ITEMS.map((p) => ({ id: p.id, ref: p.id, name: p.name, issues: [] })), skipped: [], categoriesCreated: CATEGORIES.length } };

const Page = memo(ImportProducts);
const List = memo(Products);
const type = { "--text-sm": "17px", "--text-xs": "15px", overflow: "visible" } as React.CSSProperties;
const ONLY_STEP = ".imp main>div>*:not(:last-child){display:none}.imp main>div>*{margin-top:0!important}";

// Several of them can be on at once, so the rules of each are kept to its own class.
const Cut: React.FC<{ name: string; w: number; h: number; css: string; panel?: boolean; state: Record<string, unknown>; children?: React.ReactNode }> = ({ name, w, h, css, panel, state, children }) => {
  const root = useRef<HTMLDivElement>(null);
  usePictures(root);
  return (
    <div ref={root} className={panel ? panelClass : undefined} style={{ position: "relative", width: w, height: h }}>
      <Viewport width={w} height={h} className={`imp-${name} qs-ui`} style={type}>
        <style>{css.replaceAll(".imp ", `.imp-${name} `)}</style>
        <Film state={state}>{children ?? <Page />}</Film>
      </Viewport>
    </div>
  );
};

export const CONNECT = { w: 340, h: 371 };
// Its height without the choice of source.
export const KEY_H = 196;
export type Source = "tebex" | "craftingstore";
export const ConnectPanel: React.FC<{ t: number; source: Source; token: string; press?: number; h?: number; css?: string }> = ({ t, source, token, press = 1e6, h = CONNECT.h, css = "" }) => {
  const busy = t >= press + 2;
  const state = useMemo(() => ({ "import.step": 0, "import.source": source, "import.key": token, "import.busy": busy }), [source, token, busy]);
  return (
    <Cut
      name={`connect-${h}`}
      w={CONNECT.w}
      h={h}
      state={state}
      css={`${ONLY_STEP}
.imp main>div>section{border:0!important;background:none!important;box-shadow:none!important;padding:20px!important}
.imp form>h2,.imp form>p,.imp form p,.imp form a,.imp [role=radio] .text-xs.font-medium{display:none}
.imp [role=radiogroup]{margin-top:0;gap:10px}
.imp [role=radio]{padding:14px 16px}
.imp [role=radio] .text-sm{font-size:19px}
.imp [role=radiogroup]+div{margin-top:18px}
.imp form>div:last-child{margin-top:18px}
.imp input{font-size:17px;padding-block:12px}
.imp input::placeholder{font-size:14px}
.imp button[type=submit]{width:100%;min-height:50px;font-size:18px;scale:${1 - 0.05 * pressed(t, press)}}
.imp .loader-sm{rotate:${t * 14}deg}${css}`}
    />
  );
};

// One package of the preview, a row of its own.
export const ROW = { w: 420, h: 50 };
const TICKED = new Set(IDS);
const NONE = new Set<string>();
export const PackageCard: React.FC<{ id: string; ticked?: boolean; css?: string }> = ({ id, ticked = true, css = "" }) => {
  const state = useMemo(() => ({ "import.step": 1, "import.preview": preview([id]), "import.selected": ticked ? TICKED : NONE, "import.withCategories": true }), [id, ticked]);
  return (
    <Cut
      name={ticked ? "row-on" : "row-off"}
      {...ROW}
      state={state}
      css={`${ONLY_STEP}
.imp .qs-fade>section:first-child,.imp .qs-fade>.sticky,.imp .qs-fade>section>div,.imp h3,.imp li [id$="-meta"]{display:none!important}
.imp .qs-fade,.imp .qs-fade>section,.imp section section,.imp section section>*{margin:0!important;padding:0!important;border:0!important;background:none!important;box-shadow:none!important;gap:0!important}
.imp li.flex{height:${ROW.h}px;box-sizing:border-box;align-items:center;gap:14px;padding:0 18px 0 16px!important;border-radius:14px!important;background:${ticked ? "#17121f" : "#101015"}!important}
.imp li input{margin-top:0;width:20px;height:20px;accent-color:#a855f7}
.imp li label{font-size:20px}
.imp li label+span{font-size:20px;color:#fff}
.imp li>span:nth-of-type(1){width:40px;height:40px}
.imp li img{scale:1.9}${css}`}
    />
  );
};

export const BAR = { w: 420, h: 112 };
export const ImportBar: React.FC<{ t: number; count: number; press: number }> = ({ t, count, press }) => {
  const busy = t >= press + 2;
  const state = useMemo(() => ({ "import.step": 1, "import.preview": preview(IDS), "import.selected": new Set(IDS.slice(0, count)), "import.withCategories": false, "import.busy": busy }), [count, busy]);
  return (
    <Cut
      name="bar"
      {...BAR}
      state={state}
      css={`${ONLY_STEP}.imp .qs-fade>section{display:none}
.imp .sticky{position:static;height:${BAR.h}px;box-sizing:border-box;border-radius:20px!important;background:#15101d!important;padding:12px 16px!important}
.imp .sticky p{font-size:18px;color:rgb(255 255 255/.7)}
.imp .sticky button:first-child{display:none}
.imp .sticky .flex-wrap>.flex-wrap{width:100%}
.imp .sticky button:last-child{width:100%;min-height:52px;font-size:19px;scale:${1 - 0.05 * pressed(t, press)}}
.imp .loader-sm{rotate:${t * 14}deg}`}
    />
  );
};

export const DONE = { w: 340, h: 106 };
export const ResultPanel: React.FC<{ t: number; at: number }> = ({ t, at }) => {
  const p = go(t, at + 3, 12, SETTLE);
  return (
    <Cut
      name="done"
      {...DONE}
      state={RESULT}
      css={`${ONLY_STEP}.imp .qs-fade>*:not(:first-child),.imp .qs-halo,.imp section .flex-wrap,.imp h2+p{display:none!important}
.imp .qs-fade>section{border:0!important;background:none!important;box-shadow:none!important;padding:24px 22px!important}
.imp h2{font-size:25px!important;line-height:1.15!important;letter-spacing:-.02em}
.imp .qs-draw{stroke-dasharray:1;stroke-dashoffset:${1 - p};opacity:${p > 0 ? 1 : 0}}`}
    />
  );
};

export const LIST = { w: 340, h: 344 };
const SHELF = ["prod_vip", "prod_mvp", "prod_legend"];
// The product list after the import: everything carries a Hidden badge until `shown` says otherwise.
export const ShelfPanel: React.FC<{ t: number; selected: boolean; press: number; shown: (i: number) => number }> = ({ t, selected, press, shown }) => {
  const count = SHELF.filter((_, i) => t >= shown(i)).length;
  const state = useMemo(
    () => ({
      "products.products": SHELF.map((id, i) => ({ ...ITEMS.find((p) => p.id === id)!, currency: "USD", compareAtPrice: null, hidden: i >= count, action: "", config: null, stock: null })),
      "products.loadedId": SHOP_ID,
      "products.selected": selected ? new Set(SHELF) : NONE,
      "products.categories": [],
    }),
    [count, selected],
  );
  return (
    <Cut
      name="shelf"
      {...LIST}
      state={state}
      css={`.imp main>div>*:first-child,.imp [aria-live]:not([role=toolbar] *),.imp .grid>div>*:not(:first-child),.imp main>div>div:has(>button.min-h-8):not([role=toolbar]),.imp [role=toolbar]>button:nth-of-type(n+3){display:none!important}
.imp main>div>*{margin-top:0!important}
.imp [role=toolbar]{position:static;margin:16px 16px 0!important;padding:10px 12px;background:#1b1328}
.imp [role=toolbar] p{font-size:18px}
.imp [role=toolbar] button{font-size:16px;min-height:38px;padding-inline:14px}
.imp [role=toolbar]>button:nth-of-type(1){scale:${1 - 0.08 * pressed(t, press)};background:rgb(168 85 247/.35)}
.imp .grid{margin:14px 16px 0!important;gap:10px}
.imp .grid>div{padding:14px 14px;background:#121118}
.imp .grid>div>div:first-child{align-items:center}
.imp .grid h2{font-size:18px;white-space:nowrap}
.imp .grid input{width:19px;height:19px}
.imp .grid .qs-slot img{scale:1.5}
.imp .grid span.uppercase{font-size:13px;padding:4px 7px;color:rgba(255,255,255,.8);border-color:rgba(255,255,255,.24)}
${SHELF.map((_, i) => {
  const p = go(t, shown(i), 14);
  return `.imp .grid>div:nth-child(${i + 1}){transform:perspective(700px) rotateX(${(t < shown(i) ? 0 : (1 - p) * -40).toFixed(2)}deg);background:color-mix(in srgb,rgb(52 211 153) ${t < shown(i) ? 0 : 26 * (1 - go(t, shown(i), 22, SETTLE))}%,#121118)}`;
}).join("")}`}
    >
      <PopupProvider>
        <List />
      </PopupProvider>
    </Cut>
  );
};
