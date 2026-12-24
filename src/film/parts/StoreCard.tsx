import { memo, useMemo } from "react";
import { Storefront, type Product } from "../core/store";
import { Viewport } from "../core/viewport";
import { Film } from "../state";

// One product card of a live store, without the store around it.
const HIDE: ("motd" | "buyers")[] = ["motd", "buyers"];
const CSS = `
.store-card .qs-store.qs-store.qs-store{background:none!important;min-height:0!important;padding:0!important}
.store-card .qs-store::before,.store-card .qs-store::after,.store-card .qs-header,.store-card .qs-store.qs-store.qs-store>.qs-layer,.store-card .qs-tabs,.store-card .qs-toolbar,.store-card .qs-redeem,.store-card .qs-footer,.store-card .qs-section:not(.qs-section-products),.store-card .qs-section-products>*:not(:has(.qs-card)):not(.qs-grid){display:none!important}
.store-card .qs-wrap,.store-card .qs-section,.store-card .qs-grid{padding:0!important;margin:0!important;max-width:none!important}
.store-card .qs-card-name{font-size:23px!important}
.store-card .qs-card-desc{font-size:15px!important}
.store-card .qs-card-price{font-size:32px!important}
.store-card .qs-card-was{font-size:20px!important}
.store-card .qs-countdown{font-size:16px!important}
.store-card .qs-variant-label,.store-card .qs-variant-name,.store-card .qs-variant-price,.store-card .qs-btn{font-size:17px!important}
`;
const Shown = memo(Storefront);

type Props = { id: string; theme?: string; w: number; h: number; css?: string; change?: Partial<Product> & Record<string, unknown>; picked?: string; now?: number };
// The rules in `css` stay with this card. `change` is laid over the demo product, `now` drives the countdown of a sale.
export const StoreCard: React.FC<Props> = ({ id, theme = "aurora", w, h, css = "", change, picked, now }) => {
  const products = useMemo(() => (list: Product[]) => list.filter((p) => p.id === id).map((p) => ({ ...p, ...change })), [id, change]);
  const state = useMemo(() => ({ "StorefrontProducts.picked": picked ? { [id]: picked } : {}, ...(now === undefined ? {} : { "StorefrontProducts.now": now }) }), [id, picked, now]);
  return (
    <Viewport className={`store-card card-${id}`} width={w} height={h}>
      <style>{CSS + css.replaceAll(".store-card ", `.store-card.card-${id} `)}</style>
      <Film state={state}>
        <Shown theme={theme} hide={HIDE} products={products} />
      </Film>
    </Viewport>
  );
};
