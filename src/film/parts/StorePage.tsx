import { memo, useId, useMemo, useRef } from "react";
import { Storefront, type Product } from "../core/store";
import { Viewport } from "../core/viewport";
import type { Face } from "../kit/surface";
import { STORE, type ProductId } from "./demo";
import { EMERALD } from "./emerald";
import { usePictures } from "./pictures";

// The storefront a player sees, in a window of its own: the name of the store and one large card per product.
// Every height is set here, so a scene knows where a card is without measuring it.
const PAGE = { w: 400, h: 384, head: 70, card: 294, gap: 45, pad: 16 };
const BG = "#0b1316";

export const PAGE_CSS = `
.page .qs-store.qs-store.qs-store>.qs-layer,.page .qs-net,.page .qs-sub,.page .qs-toolbar,.page .qs-tabs,.page .qs-redeem,.page .qs-index,.page .qs-featured-title,.page .qs-card-desc,.page .qs-card-was{display:none!important}
.page .qs-section:not(.qs-section-products),.page .qs-section-products>*:not(:has(.qs-card)):not(.qs-grid){display:none!important}
.page .qs-section{margin:0!important;padding:0!important}
.page .qs-wrap{padding:0 ${PAGE.pad}px!important}
.page .qs-header{height:${PAGE.head}px;padding:0!important;margin:0!important;min-height:0!important;display:flex!important;align-items:center;justify-content:center;border:0!important}
.page .qs-brand{display:flex!important;flex-direction:row!important;align-items:center;justify-content:center;gap:12px;padding:0!important}
.page .qs-logo{width:48px!important;height:48px!important;margin:0!important}
.page .qs-title{font-size:33px!important;line-height:1!important;margin:0!important}
.page .qs-grid{display:grid!important;grid-template-columns:1fr!important;gap:${PAGE.gap}px!important;margin:0!important;padding:0!important}
.page .qs-card{height:${PAGE.card}px!important;display:flex!important;flex-direction:column;box-sizing:border-box;margin:0!important}
.page .qs-card-media{flex:1 1 0!important;min-height:0;height:auto!important;aspect-ratio:auto!important}
.page .qs-card-media img{scale:1.15}
.page .qs-card-body{flex:none!important;padding:12px 16px 16px!important;display:grid!important;grid-template-columns:1fr auto;align-items:center;gap:12px 8px!important}
.page .qs-card-name{font-size:30px!important;letter-spacing:-.02em!important;line-height:1.1!important;margin:0!important}
.page .qs-card-price{font-size:34px!important;letter-spacing:-.02em!important;line-height:1.1!important;margin:0!important}
.page .qs-buy{grid-column:1/-1;margin:0!important;padding:0!important}
.page .qs-btn{font-size:25px!important;height:56px!important;border-radius:16px!important;width:100%;display:flex!important;align-items:center!important;justify-content:center!important;line-height:1!important;padding:0 0 2px!important}
`;

export type Item = ProductId | { id: ProductId; name: string; price: string; art: boolean };
type Props = { items: readonly Item[]; scroll?: number; h?: number; css?: string; base?: string };
const HIDE: ("motd" | "buyers")[] = ["motd", "buyers"];

const Page: React.FC<{ items: string }> = memo(({ items }) => {
  const products = useMemo(() => {
    const list = JSON.parse(items) as Item[];
    return (all: Product[]) =>
      list.map((item) => {
        const p = all.find((q) => q.id === `prod_${typeof item === "string" ? item : item.id}`)!;
        return typeof item === "string" ? p : { ...p, name: item.name || " ", priceLabel: item.price || " ", compareAtLabel: null, icon: item.art ? p.icon : "" };
      });
  }, [items]);
  return <Storefront theme="aurora" name={STORE} logo={EMERALD} hide={HIDE} products={products} />;
});

export const StorePage: React.FC<Props> = ({ items, scroll = 0, h = PAGE.h, css = "", base = PAGE_CSS }) => {
  const root = useRef<HTMLDivElement>(null);
  usePictures(root);
  // Two pages can be on the frame at once, and each has rules of its own.
  // The key fills its picture from edge to edge, the others do not.
  const key = items.flatMap((item, i) => (item === "key_epic" || item === "key_vote" ? [`.page .qs-card:nth-child(${i + 1}) .qs-card-media img{scale:.9}`] : [])).join("");
  const own = `page${useId().replace(/\W/g, "")}`;
  return (
    <Viewport className={own} width={PAGE.w} height={h} scroll={scroll}>
      <style>{`@scope (.${own}) {${base + key + css}}`}</style>
      <div ref={root} className="page" style={{ background: BG }}>
        <Page items={JSON.stringify(items)} />
      </div>
    </Viewport>
  );
};


// One product card on its own.
export const CARD = { w: PAGE.w - 2 * PAGE.pad, h: PAGE.card };
export const cardFace = (item: Item, scale: number, css?: string): Face => ({
  ...CARD,
  scale,
  radius: 40,
  bg: "#111d21",
  node: (
    <div style={{ position: "absolute", left: -PAGE.pad, top: 0, width: PAGE.w }}>
      <StorePage items={[item]} scroll={PAGE.head} h={PAGE.card} css={css} />
    </div>
  ),
});

// The whole store at once: its name, its categories and four products. Where each thing is, is set here as well.
export const FULL = { w: 400, h: 432, head: 66, tabs: 40, card: 154, gap: 10, pad: 13 };
export const fullCard = (i: number) => {
  const w = (FULL.w - 2 * FULL.pad - FULL.gap) / 2;
  return { x: FULL.pad + (i % 2) * (w + FULL.gap), y: FULL.head + FULL.tabs + Math.floor(i / 2) * (FULL.card + FULL.gap), w, h: FULL.card };
};
const FULL_CSS = `
.page .qs-store.qs-store.qs-store>.qs-layer,.page .qs-net,.page .qs-sub,.page .qs-toolbar,.page .qs-redeem,.page .qs-index,.page .qs-featured-title,.page .qs-card-desc,.page .qs-card-was{display:none!important}
.page .qs-section:not(.qs-section-products){display:none!important}
.page .qs-section{margin:0!important;padding:0!important}
.page .qs-wrap{padding:0 ${FULL.pad}px!important}
.page .qs-header{height:${FULL.head}px;padding:0!important;margin:0!important;min-height:0!important;display:flex!important;align-items:center;justify-content:center;border:0!important}
.page .qs-brand{display:flex!important;flex-direction:row!important;align-items:center;justify-content:center;gap:11px;padding:0!important}
.page .qs-logo{width:44px!important;height:44px!important;margin:0!important}
.page .qs-title{font-size:31px!important;line-height:1!important;margin:0!important}
.page .qs-tabs{display:flex!important;flex-wrap:nowrap!important;justify-content:center!important;gap:6px!important;height:${FULL.tabs}px!important;margin:0!important;padding:0!important;border:0!important;align-items:flex-start!important;position:relative!important;z-index:4!important}
.page .qs-tabs>*{font-size:15.5px!important;letter-spacing:-.01em!important;line-height:1!important;padding:7px 11px!important;margin:0!important;white-space:nowrap}
.page .qs-grid{display:grid!important;grid-template-columns:1fr 1fr!important;gap:${FULL.gap}px!important;margin:0!important;padding:0!important}
.page .qs-card{height:${FULL.card}px!important;display:flex!important;flex-direction:column;box-sizing:border-box;margin:0!important;border-radius:16px!important}
.page .qs-card-media{flex:1 1 0!important;min-height:0;height:auto!important;aspect-ratio:auto!important}
.page .qs-card-media img{scale:1.2}
.page .qs-card-body{flex:none!important;padding:7px 9px 9px!important;display:grid!important;grid-template-columns:1fr auto;align-items:center;gap:7px 4px!important}
.page .qs-card-name{font-size:17.5px!important;letter-spacing:-.03em!important;line-height:1.1!important;margin:0!important;white-space:nowrap}
.page .qs-card-price{font-size:19px!important;letter-spacing:-.03em!important;line-height:1.1!important;margin:0!important}
.page .qs-buy{grid-column:1/-1;margin:0!important;padding:0!important}
.page .qs-btn{font-size:15.5px!important;height:31px!important;min-height:0!important;border-radius:10px!important;width:100%;display:flex!important;align-items:center!important;justify-content:center!important;line-height:1!important;padding:0 0 1px!important}
`;
export const fullFace = (items: readonly Item[], scale: number, css = ""): Face => ({ w: FULL.w, h: FULL.h, scale, radius: 40, bg: BG, node: <StorePage items={items} h={FULL.h} base={FULL_CSS} css={css} /> });
// One card of it by itself.
export const miniFace = (items: readonly Item[], i: number, scale: number): Face => {
  const c = fullCard(i);
  return {
    w: c.w,
    h: c.h,
    scale,
    radius: 16 * scale,
    bg: "#111d21",
    node: (
      <div style={{ position: "absolute", left: -c.x, top: -c.y, width: FULL.w }}>
        <StorePage items={items} h={FULL.h} base={FULL_CSS} />
      </div>
    ),
  };
};
