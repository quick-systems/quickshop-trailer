import { useCurrentFrame } from "remotion";
import { FontAwesomeIcon } from "@/../node_modules/@fortawesome/react-fontawesome";
import { faStripe } from "@/../node_modules/@fortawesome/free-brands-svg-icons";
import { Badge, ItemSlot, labelClass, Panel } from "@/components/dash/ui";
import { formatMoney } from "@/lib/currencies";
import { showcaseSample } from "@/lib/showcase-sample";
import { stripeStateView } from "@/lib/wallet-view";
import { asset } from "../core/asset";
import { Viewport } from "../core/viewport";
import { clamp01, come, go, SETTLE } from "../kit/ease";
import { NumberRoll } from "../kit/text";
import { TOTAL } from "./demo";

const ready = stripeStateView("ready") as { title: string; badge: string; tone: string };
const products = showcaseSample("en").products as { id: string; name: string; price: number }[];
const ART: Record<string, string> = { prod_vip: "vip-rank", prod_mvp: "mvp-rank", prod_legend: "legend-rank", prod_key_epic: "epic-key", prod_key_vote: "vote-key", prod_trail: "particle-trail" };

export type Payment = { id: string; name: string; art: string; player: string; amount: number };
export const payment = (id: keyof typeof ART, player: string, amount?: number): Payment => {
  const p = products.find((item) => item.id === id)!;
  return { id: `${id}-${player}`, name: p.name, art: asset(`/demo/items/${ART[id]}.png`), player, amount: amount ?? p.price };
};
const EARLIER = [payment("prod_trail", "Zuri"), payment("prod_vip", "Kai"), payment("prod_key_vote", "Alex"), payment("prod_key_epic", "Steve")];

export const STRIPE = { w: 340, h: 396, row: 67, rows: 3 };
const CSS = `
.pay-badge>span{font-size:14px;letter-spacing:0;text-transform:none;padding:2px 9px;border-radius:8px}
.pay-label p{font-size:14px;letter-spacing:.06em;color:rgba(255,255,255,.55)}
.pay-row .qs-slot img{scale:1.5}
`;

// `flash`: how bright the band behind a row that has just come in is.
const Row: React.FC<{ p: Payment; fresh: boolean; y: number; o: number; flash?: number }> = ({ p, fresh, y, o, flash = 0 }) => (
  <div className="pay-row absolute inset-x-0 flex items-center justify-between gap-3" style={{ height: STRIPE.row, top: 0, transform: `translateY(${y}px)`, opacity: o }}>
    {flash > 0.01 ? <span style={{ position: "absolute", inset: "1px -11px", borderRadius: 13, background: "linear-gradient(90deg, rgba(52,211,153,0.42), rgba(52,211,153,0.16))", boxShadow: "inset 0 0 0 1.5px rgba(110,231,183,0.7)", opacity: flash }} /> : null}
    <span className="relative flex min-w-0 flex-1 items-center gap-3">
      <ItemSlot src={p.art} size="md" />
      <span>
        <span className="block whitespace-nowrap font-semibold leading-tight text-white" style={{ fontSize: 18 }}>{p.name}</span>
        <span className="mt-0.5 block font-mono leading-tight text-white/60" style={{ fontSize: 15 }}>{p.player}</span>
      </span>
    </span>
    <span className="pay-badge relative flex shrink-0 flex-col items-end">
      <span style={{ fontSize: 18, padding: 0, letterSpacing: 0 }} className={`font-semibold tabular-nums leading-tight ${fresh ? "text-emerald-300" : "text-white"}`}>
        {fresh ? "+" : ""}
        {formatMoney(p.amount, "USD")}
      </span>
      {fresh ? <Badge tone="success">Succeeded</Badge> : null}
    </span>
  </div>
);

// The seller's Stripe account: every payment slides in at the top, pushes the older rows down and rolls the total up.
export const StripePanel: React.FC<{ arrivals: { at: number; payment: Payment }[] }> = ({ arrivals }) => {
  const t = useCurrentFrame();
  const rows = [...arrivals].reverse();
  const before = TOTAL - arrivals.reduce((sum, a) => sum + a.payment.amount, 0);
  const total = (f: number) => arrivals.reduce((sum, a) => sum + a.payment.amount * go(f, a.at, 16, SETTLE), before);
  const shift = arrivals.reduce((n, a) => n + come(t, a.at, 12), 0);
  return (
    <Viewport width={STRIPE.w}>
      <style>{CSS}</style>
      <Panel tone="accent">
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2.5 font-semibold text-white" style={{ fontSize: 18 }}>
            <FontAwesomeIcon icon={faStripe} style={{ fontSize: 40 }} color="#a5a0ff" />
            {ready.title}
          </span>
          <span className="pay-badge">
            <Badge tone={ready.tone}>{ready.badge}</Badge>
          </span>
        </div>
        <div className="pay-label mt-4">
          <p className={labelClass}>Last 30 days</p>
          <div className="mt-1 font-semibold tabular-nums text-white" style={{ fontSize: 50, lineHeight: 1.1, letterSpacing: "-0.03em" }}>
            <NumberRoll of={total} decimals={2} prefix="$" />
          </div>
        </div>
        <div className="relative -mx-3 mt-3 overflow-hidden border-t border-white/[0.08] px-3" style={{ height: STRIPE.row * STRIPE.rows + 5 }}>
          <div className="absolute inset-x-3 top-1">
            {rows.map((a, i) => {
              const own = arrivals.length - 1 - i;
              const p = come(t, a.at, 12);
              if (t < a.at) return null;
              const later = arrivals.slice(own + 1).reduce((n, b) => n + come(t, b.at, 12), 0);
              return <Row key={a.payment.id} p={a.payment} fresh y={(later - (1 - p)) * STRIPE.row} o={clamp01((STRIPE.rows - later) * 3)} flash={p * (1 - go(t, a.at + 7, 17, SETTLE))} />;
            })}
            {EARLIER.map((p, i) => (
              <Row key={p.id} p={p} fresh={false} y={(shift + i) * STRIPE.row} o={clamp01((STRIPE.rows - shift - i) * 3)} />
            ))}
          </div>
        </div>
      </Panel>
    </Viewport>
  );
};
