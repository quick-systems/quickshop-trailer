import { FontAwesomeIcon } from "@/../node_modules/@fortawesome/react-fontawesome";
import { faBox, faEye, faEyeSlash } from "@/../node_modules/@fortawesome/free-solid-svg-icons";
import { Badge, smallButton } from "@/components/dash/ui";
import { sans } from "../core/fonts";
import { Viewport } from "../core/viewport";
import { clamp01, mix } from "../kit/ease";
import type { Face } from "../kit/surface";
import { product } from "./demo";
import { PAGE_CSS, StorePage, type Item } from "./StorePage";

// What an import moves: packages of another store on one side, products of a quickshop store on the other.
// They arrive hidden, with the badge the product list gives them, and one click shows them.
export const PACKS = (["vip", "mvp", "legend"] as const).map((id) => ({ id, name: product(id).name.replace(" rank", ""), price: product(id).priceLabel }));

// A package in a plain list. It looks like no other shop, because it stands for all of them.
export const ROW = { w: 400, big: 122, small: 50 };
export const rowFace = (scale: number, i: number, big: boolean): Face => {
  const h = big ? ROW.big : ROW.small;
  const s = big ? 1 : 0.62;
  return {
    w: ROW.w,
    h,
    scale,
    radius: big ? 44 : 30,
    bg: "#e6e7ec",
    node: (
      <div style={{ height: h, display: "flex", alignItems: "center", gap: 16 * s, padding: `0 ${20 * s}px 0 ${17 * s}px`, fontFamily: sans, color: "#16171c", letterSpacing: "-0.035em", whiteSpace: "nowrap" }}>
        <span style={{ flex: "none", width: 64 * s, height: 64 * s, borderRadius: 18 * s, background: "#cfd1d9", display: "grid", placeItems: "center" }}>
          <FontAwesomeIcon icon={faBox} style={{ fontSize: 31 * s, height: 31 * s }} color="#7c808d" />
        </span>
        <span style={{ flex: 1, fontSize: 39 * s, fontWeight: 700 }}>{PACKS[i].name}</span>
        <span style={{ fontSize: 35 * s, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{PACKS[i].price}</span>
      </div>
    ),
  };
};

export const SHELF = { w: 400, h: 226, head: 58, card: 156, pad: 10, gap: 8 };
export const SLOT_W = (SHELF.w - 2 * SHELF.pad - 2 * SHELF.gap) / 3;
export const slotX = (i: number) => SHELF.pad + i * (SLOT_W + SHELF.gap);
const CSS = `${PAGE_CSS}
.page .qs-wrap{padding:0 ${SHELF.pad}px!important}
.page .qs-header{height:${SHELF.head}px}
.page .qs-logo{width:36px!important;height:36px!important}
.page .qs-title{font-size:28px!important}
.page .qs-grid{grid-template-columns:repeat(3,1fr)!important;gap:${SHELF.gap}px!important}
.page .qs-card{height:${SHELF.card}px!important;border-radius:15px!important}
.page .qs-card-body{display:block!important;padding:5px 4px 13px!important;text-align:center}
.page .qs-card-name{font-size:27px!important}
.page .qs-card-price{font-size:27px!important;margin-top:3px!important}
.page .qs-buy{display:none!important}
.page .qs-card-media img{scale:1.35}
`;
const ITEMS: readonly Item[] = PACKS.map((p) => ({ id: p.id, name: p.name, price: p.price, art: true }));

// Per card: whether it is there, and 0 to 1 how far it is shown. `bar` 0 to 1 brings in the bar that shows the selected products.
export type ShelfState = { there: readonly boolean[]; shown: readonly number[]; badge?: readonly number[]; slots?: readonly number[]; bar?: number; press?: number };
const Shelf: React.FC<ShelfState> = ({ there, shown, badge = [1, 1, 1], slots = [1, 1, 1], bar = 0, press = 0 }) => {
  // The badge stands where the price was, so the picture stays in view.
  const hidden = badge.map((b, i) => b * (1 - shown[i]));
  const css = there.map((on, i) => `.page .qs-card:nth-child(${i + 1}) .qs-card-price{opacity:${(1 - clamp01(hidden[i] * 1.6)).toFixed(3)}!important}.page .qs-card:nth-child(${i + 1}){${on ? `opacity:${mix(0.5, 1, shown[i]).toFixed(3)}!important;transform:scale(${(1 + 0.07 * Math.sin(Math.PI * shown[i])).toFixed(4)})!important` : "visibility:hidden!important"}}`).join("");
  return (
    <div style={{ position: "relative", width: SHELF.w, height: SHELF.h }}>
      <StorePage items={ITEMS} h={SHELF.h} base={CSS} css={`${css}.page .qs-header{opacity:${1 - clamp01(bar / 0.55)}!important}`} />
      {there.map((on, i) => (
        <div key={i} style={{ position: "absolute", left: slotX(i), top: SHELF.head, width: SLOT_W, height: SHELF.card }}>
          {on ? (
            <Viewport width={SLOT_W} height={SHELF.card} style={{ opacity: clamp01(hidden[i] * 1.6 - 0.6) }}>
              <style>{".shelf-badge>span{font-size:21.5px;letter-spacing:-.03em;text-transform:none;line-height:1.2;padding:4px 8px;border-radius:11px;gap:5px;color:#fff;background:#0a0f12;border-color:rgba(255,255,255,.34)}"}</style>
              <div className="shelf-badge" style={{ position: "absolute", left: 0, right: 0, top: SHELF.card - 43, display: "flex", justifyContent: "center" }}>
                <Badge tone="muted">
                  <FontAwesomeIcon icon={faEyeSlash} style={{ fontSize: 17, height: 17 }} /> Hidden
                </Badge>
              </div>
            </Viewport>
          ) : (
            <div style={{ position: "absolute", inset: 1, borderRadius: 15, border: "3px dashed rgba(126,227,196,.85)", background: "rgba(126,227,196,.14)", opacity: slots[i], scale: 0.55 + 0.45 * slots[i] }} />
          )}
        </div>
      ))}
      {bar > 0.4 ? (
        <Viewport width={SHELF.w} height={SHELF.head} style={{ position: "absolute", left: 0, top: 0, opacity: (bar - 0.4) / 0.6 }}>
          <div className="flex items-center justify-between" style={{ height: SHELF.head, padding: "0 12px 0 18px" }}>
            <p className="font-semibold text-white" style={{ fontSize: 23, letterSpacing: "-0.03em" }}>3 selected</p>
            <span className={smallButton} style={{ fontSize: 23, height: 44, padding: "0 20px", gap: 10, borderRadius: 14, letterSpacing: "-0.03em", color: "#fff", background: "rgb(147 51 234)", borderColor: "rgba(216,180,254,.5)", scale: 1 - 0.07 * press }}>
              <FontAwesomeIcon icon={faEye} style={{ fontSize: 20, height: 20 }} /> Show
            </span>
          </div>
        </Viewport>
      ) : null}
    </div>
  );
};
export const SHOW = { x: SHELF.w - 66, y: SHELF.head / 2 };
const BG = "#0b1316";
export const shelfFace = (scale: number, state: ShelfState): Face => ({ w: SHELF.w, h: SHELF.h, scale, radius: 44, bg: BG, node: <Shelf {...state} /> });
// One card of it by itself, as it looks in its place.
export const packFace = (scale: number, i: number): Face => ({
  w: SLOT_W,
  h: SHELF.card,
  scale,
  radius: 15 * scale,
  bg: "#111d21",
  node: (
    <div style={{ position: "absolute", left: -slotX(i), top: -SHELF.head }}>
      <Shelf there={[true, true, true]} shown={[1, 1, 1]} />
    </div>
  ),
});
