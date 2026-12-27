import { clamp01, go, pop } from "../kit/ease";
import { ItemArt, Panel, Stripe } from "./ui";

// One sale taken apart: what was paid, what quickshop takes on the Free plan, and what goes to the owner's account. The sums are the product's own, rounded to the cent.
const PAID = "$9.99";
const FEE = "$0.50";
const LEFT = "$9.49";
export const Receipt: React.FC<{ t: number; at: readonly [number, number, number]; read?: boolean }> = ({ t, at, read = true }) => {
  const mark = read ? "ui" : undefined;
  const row = (i: number, top: number, style?: React.CSSProperties): React.CSSProperties => {
    const p = go(t, at[i], 9);
    return { position: "absolute", left: 48, right: 48, top, display: "flex", alignItems: "center", justifyContent: "space-between", opacity: clamp01(p * 1.4), transform: p < 1 ? `translateY(${(-46 * (1 - p)).toFixed(2)}px)` : undefined, whiteSpace: "nowrap", ...style };
  };
  return (
    <Panel r={44} hot={0.3 + 0.6 * go(t, at[2], 8)}>
      <div style={row(0, 44, { fontSize: 60, fontWeight: 610, letterSpacing: "-0.04em" })}>
        <span style={{ display: "flex", alignItems: "center", gap: 28 }}><ItemArt id="mvp-rank" h={104} /><span data-read={mark}>MVP rank</span></span>
        <span data-read={mark}>{PAID}</span>
      </div>
      <div style={{ position: "absolute", left: 48, right: 48, top: 184, borderTop: "3px dashed rgba(255,255,255,.2)", opacity: go(t, at[1], 8) }} />
      <div style={row(1, 214, { fontSize: 50, fontWeight: 520, letterSpacing: "-0.03em", color: "#d8b4fe" })}>
        <span data-read={mark}>quickshop, 5% on Free</span>
        <span data-read={mark}>{`\u2212${FEE}`}</span>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 190, background: "linear-gradient(180deg, rgba(147,51,234,.34), rgba(107,33,168,.5))", borderRadius: "0 0 44px 44px", opacity: go(t, at[2], 8) }} />
      <div style={row(2, 338)}>
        <Stripe size={132} colour="#c9c6ff" />
        <span data-read={mark} style={{ fontSize: 132, fontWeight: 640, letterSpacing: "-0.06em", lineHeight: 1, transform: `scale(${(0.7 + 0.3 * pop(t, at[2], 14)).toFixed(4)})`, transformOrigin: "100% 50%" }}>{LEFT}</span>
      </div>
    </Panel>
  );
};
export const RECEIPT = { w: 868, h: 506, r: 44 };
