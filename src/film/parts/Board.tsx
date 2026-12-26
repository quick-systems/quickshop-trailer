import { AbsoluteFill } from "remotion";
import { formatMoney } from "@/lib/currencies";
import { Shop } from "../shorts/shop";
import type { Product } from "../core/store";

// One store in one language and one currency, as a picture for the wheel of short 11. scripts/plates.mjs writes them to public/boards.
export const BOARD = { w: 1160, h: 1172 };
// The demo catalog comes in six languages; for the others the store's own words stand around names and prices given here.
const MORE: Record<string, { language: string; currency: string; price: number; name: string; text: string }> = {
  ja: { language: "ja", currency: "JPY", price: 750, name: "VIPランク", text: "カラーチャットと専用キット。" },
};
const W = 330;
const CSS = `
.qs-store>.qs-layer,.qs-net,.qs-sub,.qs-toolbar,.qs-tabs,.qs-redeem,.qs-index,.qs-featured,.qs-section:not(.qs-section-products),.qs-section-products>*:not(:has(.qs-card)):not(.qs-grid),.qs-card~.qs-card,.qs-price-badge,.qs-card-was{display:none!important}
.qs-section,.qs-grid{margin:0!important;padding:0!important}
.qs-wrap{padding:0 14px!important;margin:0!important}
.qs-grid{display:block!important}
.qs-header{height:64px!important;min-height:0!important;margin:0!important;padding:0!important;display:flex!important;align-items:center!important;justify-content:flex-start!important;border:0!important;background:none!important}
.qs-header::before,.qs-header::after{display:none!important}
.qs-brand{display:flex!important;flex-direction:row!important;align-items:center!important;gap:11px!important;padding:0!important;margin:0!important}
.qs-logo{width:42px!important;height:42px!important;margin:0!important}
.qs-title{color:#0d1530!important;text-shadow:none!important;font-size:30px!important;line-height:1!important;margin:0!important}
.qs-title::after{display:none!important}
.qs-card{height:256px!important;width:100%!important;margin:0!important;display:flex!important;flex-direction:column!important;box-sizing:border-box!important}
.qs-card-media{display:flex!important;align-items:center!important;justify-content:center!important;flex:none!important;height:92px!important;min-height:0!important;aspect-ratio:auto!important}
.qs-card-media img{height:78px!important;width:auto!important;margin:0!important;position:static!important}
.qs-card-body{flex:1!important;padding:11px 14px 14px!important;display:grid!important;grid-template-columns:1fr auto!important;grid-template-rows:auto 1fr auto!important;align-items:center!important;gap:0 8px!important}
.qs-card-name{font-size:25px!important;line-height:1.15!important;letter-spacing:-.02em!important;margin:0!important;white-space:nowrap;grid-row:1;grid-column:1}
.qs-card-price{font-size:27px!important;line-height:1.15!important;letter-spacing:-.02em!important;margin:0!important;grid-row:1;grid-column:2;white-space:nowrap;display:block!important}
.qs-card-desc{grid-row:2;grid-column:1/-1;font-size:14.5px!important;line-height:1.3!important;margin:0!important;display:-webkit-box!important;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.qs-buy{grid-row:3;grid-column:1/-1;margin:0!important;padding:0!important;width:100%!important}
.qs-buy .qs-btn{width:100%!important;height:46px!important;font-size:20px!important;margin:0!important;display:flex!important;align-items:center!important;justify-content:center!important}`;

export const Board: React.FC<{ locale: string }> = ({ locale }) => {
  const own = MORE[locale];
  const products = (list: Product[]) => {
    const p = list[0];
    return [own ? { ...p, name: own.name, description: own.text, price: own.price, priceLabel: formatMoney(own.price, own.currency) } : p] as Product[];
  };
  return (
    <AbsoluteFill style={{ background: "#fff" }}>
      <div style={{ width: W, height: BOARD.h / (BOARD.w / W), zoom: BOARD.w / W }}>
        <Shop w={W} h={BOARD.h / (BOARD.w / W)} theme="daylight" locale={own ? "en" : locale} language={own?.language} products={products} css={CSS} />
      </div>
    </AbsoluteFill>
  );
};
