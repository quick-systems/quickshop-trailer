import { FontAwesomeIcon } from "@/../node_modules/@fortawesome/react-fontawesome";
import { faStripe } from "@/../node_modules/@fortawesome/free-brands-svg-icons";
import { ItemSlot } from "@/components/dash/ui";
import { formatMoney } from "@/lib/currencies";
import { Viewport } from "../core/viewport";
import { DARK, type Face } from "../kit/surface";
import { NumberRoll } from "../kit/text";
import { product } from "./demo";

// The owner's Stripe account: what came in today, payment by payment, and their sum.
export const PAYMENTS = [
  { ...product("mvp"), player: "Steve" },
  { ...product("vip"), player: "Alex" },
  { ...product("legend"), player: "Zuri" },
];
export const MONEY = { w: 332, h: 162 };
// The sum after the first `n` payments.
export const sumOf = (n: number) => PAYMENTS.slice(0, n).reduce((s, p) => s + p.price, 0);

// `big` 0 to 1 lights the sum up.
export const moneyFace = (scale: number, { total, big }: { total: (t: number) => number; big: number }): Face => ({
  ...MONEY,
  scale,
  radius: 44,
  bg: DARK,
  node: (
    <Viewport width={MONEY.w} height={MONEY.h}>
      <div style={{ position: "relative", height: MONEY.h }}>
        <div className="flex items-center" style={{ position: "absolute", left: 18, right: 16, top: 12, height: 38, gap: 11 }}>
          <FontAwesomeIcon icon={faStripe} style={{ fontSize: 70, height: 33, display: "block" }} color="#a5a0ff" />
          <span className="font-semibold text-white/65" style={{ fontSize: 21, letterSpacing: "-0.02em", lineHeight: 1 }}>Today</span>
          <span style={{ marginLeft: "auto", fontSize: 17.5, fontWeight: 600, letterSpacing: "-0.02em", lineHeight: 1, padding: "7px 11px 8px", borderRadius: 11, color: "rgba(255,255,255,.86)", background: "rgba(255,255,255,.09)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,.2)" }}>Demo store</span>
        </div>
        <div className="font-semibold" style={{ position: "absolute", left: 0, right: 0, top: 57, height: 94, display: "grid", placeItems: "center", fontSize: 91, letterSpacing: "-0.05em", transform: `scale(${1 + 0.05 * big})`, color: `color-mix(in srgb, #6ee7b7 ${100 * big}%, #fff)`, filter: big > 0.02 ? `drop-shadow(0 0 ${15 * big}px rgba(110,231,183,${0.5 * big}))` : undefined }}>
          <NumberRoll of={total} decimals={2} prefix="$" />
        </div>
      </div>
    </Viewport>
  ),
});

// One payment as a card of its own. `lit` 0 to 1 is how fresh it is.
export const PAID = { w: 316, h: 64 };
export const paidFace = (scale: number, i: number, lit: number): Face => {
  const p = PAYMENTS[i];
  return {
    ...PAID,
    scale,
    radius: 19 * scale,
    bg: `color-mix(in srgb, rgb(52 211 153) ${(12 + 34 * lit).toFixed(1)}%, #14161a)`,
    node: (
      <Viewport width={PAID.w} height={PAID.h}>
        <style>{".money .qs-slot{width:48px!important;height:48px!important;border-radius:13px!important}.money .qs-slot img{scale:1.5}"}</style>
        <div className="money flex items-center" style={{ height: PAID.h, gap: 11, padding: "0 14px 0 9px", borderRadius: 19, boxShadow: `inset 0 0 0 1.5px rgba(110,231,183,${(0.2 + 0.6 * lit).toFixed(3)})` }}>
          <ItemSlot src={p.icon} size="md" />
          <span className="min-w-0 flex-1">
            <span className="block whitespace-nowrap font-semibold text-white" style={{ fontSize: 22, lineHeight: 1.12, letterSpacing: "-0.03em" }}>{p.name}</span>
            <span className="block font-mono text-white/70" style={{ fontSize: 18.5, lineHeight: 1.2, letterSpacing: "-0.03em" }}>{p.player}</span>
          </span>
          <span className="font-semibold tabular-nums text-emerald-300" style={{ fontSize: 25, letterSpacing: "-0.04em" }}>+{formatMoney(p.price, "USD")}</span>
        </div>
      </Viewport>
    ),
  };
};
