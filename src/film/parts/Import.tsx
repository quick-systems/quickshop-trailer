import { memo, useMemo, useRef } from "react";
import ImportProducts from "@/app/app/shop/[id]/products/import/page";
import Products from "@/app/app/shop/[id]/products/page";
import { panelClass } from "@/components/dash/ui";
import { PopupProvider } from "@/components/PopUpContext";
import { Viewport } from "../core/viewport";
import { go, SETTLE } from "../kit/ease";
import { pressed } from "../kit/stage";
import { SHOP_ID } from "../shims/next-navigation";
import { Film } from "../state";
import { PRODUCTS } from "./demo";
import { usePictures } from "./pictures";

// The import page and the product list it fills, each cut down to one part.
type Item = (typeof PRODUCTS)[number] & { categoryId: string };
const ITEMS = PRODUCTS as Item[];

const Page = memo(ImportProducts);
const List = memo(Products);
const type = { "--text-sm": "17px", "--text-xs": "15px", overflow: "visible" } as React.CSSProperties;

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
const NONE = new Set<string>();

export const LIST = { w: 340, h: 344 };
const SHELF = ["prod_vip", "prod_mvp", "prod_legend"];
// The product list after the import: everything carries a Hidden badge until `shown` says otherwise.
// `enter` lets its rows fall in one by one.
export const ShelfPanel: React.FC<{ t: number; selected: boolean; press: number; shown: (i: number) => number; enter?: (i: number) => number; css?: string }> = ({ t, selected, press, shown, enter, css = "" }) => {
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
  const q = enter ? go(t, enter(i), 10) : 1;
  return `.imp .grid>div:nth-child(${i + 1}){opacity:${Math.min(1, q * 2)};transform:perspective(700px) translateY(${((1 - q) * -90).toFixed(2)}px) rotateX(${(q < 1 ? (1 - q) * 70 : t < shown(i) ? 0 : (1 - p) * -40).toFixed(2)}deg);background:color-mix(in srgb,rgb(52 211 153) ${t < shown(i) ? 0 : 26 * (1 - go(t, shown(i), 22, SETTLE))}%,#121118)}`;
}).join("")}${css}`}
    >
      <PopupProvider>
        <List />
      </PopupProvider>
    </Cut>
  );
};
