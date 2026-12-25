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
export const MONEY = { w: 332, h: 304, head: 88, row: 62, gap: 7, pad: 16 };
export const rowTop = (i: number) => MONEY.head + i * (MONEY.row + MONEY.gap);
// The sum after the first `n` payments.
export const sumOf = (n: number) => PAYMENTS.slice(0, n).reduce((s, p) => s + p.price, 0);

// `lit` 0 to 1 per payment: how fresh it is. `bare` leaves the payments out.
export const moneyFace = (scale: number, { total, lit, big, bare }: { total: (t: number) => number; lit: readonly number[]; big: number; bare?: boolean }): Face => ({
  ...MONEY,
  scale,
  radius: 44,
  bg: DARK,
  node: (
    <Viewport width={MONEY.w} height={MONEY.h}>
      <style>{".money .qs-slot{width:46px!important;height:46px!important;border-radius:13px!important}.money .qs-slot img{scale:1.5}"}</style>
      <div className="money" style={{ position: "relative", height: MONEY.h }}>
        <div className="money-total flex items-center justify-between" style={{ position: "absolute", left: MONEY.pad + 2, right: MONEY.pad + 2, top: 6, height: MONEY.head - 12 }}>
          <span>
            <FontAwesomeIcon icon={faStripe} style={{ fontSize: 76, height: 36, display: "block" }} color="#a5a0ff" />
            <span className="block font-semibold text-white/65" style={{ fontSize: 19, letterSpacing: "-0.02em", lineHeight: 1.1, marginTop: 2 }}>Today</span>
          </span>
          <span className="font-semibold text-white" style={{ fontSize: 57, letterSpacing: "-0.045em", transform: `scale(${1 + 0.13 * big})`, transformOrigin: "100% 50%", color: `color-mix(in srgb, #6ee7b7 ${100 * big}%, #fff)` }}>
            <NumberRoll of={total} decimals={2} prefix="$" />
          </span>
        </div>
        {bare ? null : PAYMENTS.map((p, i) => (
          <div key={p.id} className={`pay-${i} flex items-center`} style={{ position: "absolute", left: MONEY.pad - 6, right: MONEY.pad - 6, top: rowTop(i), height: MONEY.row, gap: 10, padding: "0 12px 0 10px", borderRadius: 17, background: `color-mix(in srgb, rgb(52 211 153) ${8 + 34 * lit[i]}%, #15161b)`, boxShadow: `inset 0 0 0 1.5px rgba(110,231,183,${0.16 + 0.55 * lit[i]})` }}>
            <ItemSlot src={p.icon} size="md" />
            <span className="min-w-0 flex-1">
              <span className="block whitespace-nowrap font-semibold text-white" style={{ fontSize: 21.5, lineHeight: 1.12, letterSpacing: "-0.03em" }}>{p.name}</span>
              <span className="block font-mono text-white/70" style={{ fontSize: 18, lineHeight: 1.2, letterSpacing: "-0.03em" }}>{p.player}</span>
            </span>
            <span className="font-semibold tabular-nums text-emerald-300" style={{ fontSize: 25, letterSpacing: "-0.04em" }}>+{formatMoney(p.price, "USD")}</span>
          </div>
        ))}
      </div>
    </Viewport>
  ),
});
