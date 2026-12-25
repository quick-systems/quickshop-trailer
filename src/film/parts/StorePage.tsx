import { memo, useId, useMemo, useRef } from "react";
import { Storefront, type Product } from "../core/store";
import { Viewport } from "../core/viewport";
import type { Face } from "../kit/surface";
import { STORE, type ProductId } from "./demo";
import { EMERALD } from "./emerald";
import { usePictures } from "./pictures";

// The storefront a player sees, in a window of its own: the name of the store and one large card per product.
// Every height is set here, so a scene knows where a card is without measuring it.
export const PAGE = { w: 400, h: 384, head: 70, card: 294, gap: 45, pad: 16 };
const BG = "#0b1316";
export const topOf = (i: number) => PAGE.head + i * (PAGE.card + PAGE.gap);
// The scroll that puts card `i` in the middle of the window, with its neighbours just outside of it. The first one stands under the name.
export const scrollTo = (i: number) => i && topOf(i) - (PAGE.h - PAGE.card) / 2;
// Where the button of card `i` is, on the page.
export const buttonOf = (i: number) => ({ x: PAGE.w / 2, y: topOf(i) + PAGE.card - 44 });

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
  const key = items.flatMap((item, i) => (item === "key_epic" ? [`.page .qs-card:nth-child(${i + 1}) .qs-card-media img{scale:.9}`] : [])).join("");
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

export const storeFace = (props: Props, scale: number): Face => ({ w: PAGE.w, h: props.h ?? PAGE.h, scale, radius: 44, bg: BG, node: <StorePage {...props} /> });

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
