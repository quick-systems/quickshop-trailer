import type { RefObject } from "react";
import { useCurrentFrame } from "remotion";
import { FontAwesomeIcon } from "@/../node_modules/@fortawesome/react-fontawesome";
import { faStripe } from "@/../node_modules/@fortawesome/free-brands-svg-icons";
import { Badge, ItemSlot, Panel } from "@/components/dash/ui";
import { formatMoney } from "@/lib/currencies";
import { showcaseSample } from "@/lib/showcase-sample";
import { asset } from "../core/asset";
import { Viewport } from "../core/viewport";
import { come, go, SETTLE } from "../kit/ease";
import { NumberRoll } from "../kit/text";
import { TOTAL } from "./demo";
const products = showcaseSample("en").products as { id: string; name: string; price: number }[];
const ART: Record<string, string> = { prod_vip: "vip-rank", prod_mvp: "mvp-rank", prod_legend: "legend-rank", prod_key_epic: "epic-key", prod_key_vote: "vote-key", prod_trail: "particle-trail" };

export type Payment = { id: string; name: string; art: string; player: string; amount: number };
export const payment = (id: keyof typeof ART, player: string, amount?: number): Payment => {
  const p = products.find((item) => item.id === id)!;
  return { id: `${id}-${player}`, name: p.name, art: asset(`/demo/items/${ART[id]}.png`), player, amount: amount ?? p.price };
};

// The same account with nothing but its total and the one payment that comes in. The picture of the row is left to the caller until `icon`.
export const MONEY = { w: 340, h: 270, row: 82 };
const MONEY_CSS = `
.money>section{height:${MONEY.h}px;box-sizing:border-box;border-radius:22px!important}
.money .pay-badge>span{font-size:16px;letter-spacing:0;text-transform:none;padding:3px 10px;border-radius:9px}
.money .qs-slot{width:58px!important;height:58px!important;border-radius:13px!important}
.money .qs-slot img{scale:1.5}
`;
export const MoneyPanel: React.FC<{ at: number; payment: Payment; icon: boolean; inner?: RefObject<HTMLDivElement | null> }> = ({ at, payment: p, icon, inner }) => {
  const t = useCurrentFrame();
  const total = (f: number) => TOTAL - p.amount + p.amount * go(f, at + 1, 16, SETTLE);
  const row = come(t, at - 1, 8);
  return (
    <Viewport width={MONEY.w}>
      <style>{MONEY_CSS}</style>
      <div ref={inner} className="money">
        <Panel tone="accent">
          <div className="flex items-center justify-between gap-3">
            <FontAwesomeIcon icon={faStripe} style={{ fontSize: 84, height: 44 }} color="#a5a0ff" />
            <span className="pay-badge">
              <Badge>Demo store</Badge>
            </span>
          </div>
          <div className="font-semibold tabular-nums text-white" style={{ fontSize: 66, lineHeight: 1.15, letterSpacing: "-0.04em", marginTop: 4 }}>
            <NumberRoll of={total} decimals={2} prefix="$" />
          </div>
          <div className="relative flex items-center justify-between gap-3" style={{ height: MONEY.row, marginTop: 12 }}>
            <span style={{ position: "absolute", inset: "0 -8px", borderRadius: 17, background: "rgba(255,255,255,0.03)", boxShadow: "inset 0 0 0 1.5px rgba(255,255,255,0.12)" }} />
            <span style={{ position: "absolute", inset: "0 -8px", borderRadius: 17, background: "linear-gradient(90deg, rgba(52,211,153,0.42), rgba(52,211,153,0.16))", boxShadow: "inset 0 0 0 1.5px rgba(110,231,183,0.7)", opacity: row * (1 - 0.6 * go(t, at + 12, 26, SETTLE)) }} />
            <span className="relative flex min-w-0 flex-1 items-center gap-2.5" style={{ paddingLeft: 4 }}>
              <span className="money-slot" style={{ opacity: icon ? 1 : 0 }}>
                <ItemSlot src={p.art} size="md" />
              </span>
              <span className="block whitespace-nowrap font-semibold leading-tight text-white" style={{ fontSize: 24, letterSpacing: "-0.03em", opacity: row }}>
                {p.name}
              </span>
            </span>
            <span className="relative font-semibold tabular-nums text-emerald-300" style={{ fontSize: 29, letterSpacing: "-0.04em", opacity: row, paddingRight: 4 }}>
              +{formatMoney(p.amount, "USD")}
            </span>
          </div>
        </Panel>
      </div>
    </Viewport>
  );
};
