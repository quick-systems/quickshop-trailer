import { AbsoluteFill, useCurrentFrame } from "remotion";
import { FontAwesomeIcon } from "@/../node_modules/@fortawesome/react-fontawesome";
import { faStripe } from "@/../node_modules/@fortawesome/free-brands-svg-icons";
import { MoneyFlow } from "@/components/home/Checkout";
import { Badge, ItemSlot, labelClass, Panel } from "@/components/dash/ui";
import { en } from "@/content/home/copy";
import { formatMoney } from "@/lib/currencies";
import { showcaseSample } from "@/lib/showcase-sample";
import { stripeStateView } from "@/lib/wallet-view";
import { asset } from "../core/asset";
import { useLayout } from "../core/layout";
import { enter, leave, mix, ramp } from "../core/motion";
import { Copy, copyBox, pictureBox, type Lines } from "../core/ui";
import { Place, Viewport } from "../core/viewport";
import type { Cues, Previews, Scene } from "../scene";

const ready = stripeStateView("ready") as { title: string; badge: string; tone: string };
const products = showcaseSample("en").products as { id: string; name: string; price: number }[];
const ART: Record<string, string> = { prod_vip: "vip-rank", prod_mvp: "mvp-rank", prod_legend: "legend-rank", prod_key_epic: "epic-key", prod_trail: "particle-trail" };

type Payment = { id: string; product: string; icon: string; nickname: string; amount: number };
const payment = (product: string, nickname: string, amount?: number): Payment => {
  const p = products.find((item) => item.id === product)!;
  return { id: `${product}-${nickname}`, product: p.name, icon: asset(`/demo/items/${ART[product]}.png`), nickname, amount: amount ?? p.price };
};
// Steve paid with SUMMER10 in the checkout scene.
const ARRIVING = [payment("prod_mvp", "Steve", 8.99), payment("prod_legend", "Alex")];
const EARLIER = [payment("prod_vip", "Alex"), payment("prod_key_epic", "Herobrine"), payment("prod_trail", "Steve")];
// Ends on the total the dashboard scene shows.
const BEFORE = 592.74;

const ROW = 66;
const SHOWN = 3;
// Height of one card of the money flow, set in STYLE.
const CARD = 80;
const WIDTH = 340;
const STYLE = `
.pay-badge>span{font-size:14px;letter-spacing:0;text-transform:none;padding:3px 9px;border-radius:8px}
.pay-label p{font-size:14px;letter-spacing:.06em;color:rgba(255,255,255,.55)}
.flow>div{margin:0!important;padding:0!important}
.flow h3,.flow ol+p,.flow li div p:last-child{display:none!important}
.flow ol{margin:0!important;gap:14px!important}
.flow li{align-items:center;height:${CARD}px;box-sizing:border-box;padding:0 18px!important}
.flow li div p{font-size:18px!important}
.pay-row .qs-slot img{scale:1.5}
.flow .qs-flow-step::after{display:none!important}
`;

// The row markup of the orders page, with sizes a phone can read.
const Row: React.FC<{ p: Payment; fresh: boolean; y: number; o: number }> = ({ p, fresh, y, o }) => (
  <div className="pay-row absolute inset-x-0 flex items-center justify-between gap-3" style={{ height: ROW, top: 0, transform: `translateY(${y}px)`, opacity: o }}>
    <span className="flex min-w-0 flex-1 items-center gap-3">
      <ItemSlot src={p.icon} size="md" />
      <span>
        <span className="block whitespace-nowrap font-semibold leading-tight text-white" style={{ fontSize: 18 }}>{p.product}</span>
        <span className="mt-0.5 block font-mono leading-tight text-white/60" style={{ fontSize: 15 }}>{p.nickname}</span>
      </span>
    </span>
    <span className="pay-badge flex shrink-0 flex-col items-end gap-1">
      <span style={{ fontSize: 18, padding: 0, letterSpacing: 0 }} className={`font-semibold tabular-nums leading-tight ${fresh ? "text-emerald-300" : "text-white"}`}>
        {fresh ? "+" : ""}
        {formatMoney(p.amount, "USD")}
      </span>
      {fresh ? <Badge tone="success">Succeeded</Badge> : null}
    </span>
  </div>
);

// Older rows make room first, then the payment takes the free place on top.
const StripePanel: React.FC<{ arrivals: number[] }> = ({ arrivals }) => {
  const t = useCurrentFrame();
  const rows = [...arrivals.map((_, i) => ARRIVING[i]).reverse(), ...EARLIER];
  const total = arrivals.reduce((sum, at, i) => sum + ARRIVING[i].amount * ramp(t, at + 8, at + 24), BEFORE);
  return (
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
        <p className="mt-1 font-semibold tracking-[-0.02em] tabular-nums text-white" style={{ fontSize: 38, lineHeight: 1.1, letterSpacing: "-0.02em", color: "#fff" }}>
          {formatMoney(total, "USD")}
        </p>
      </div>
      <div className="relative mt-3 border-t border-white/[0.08]" style={{ height: ROW * SHOWN + 6 }}>
        <div className="absolute inset-x-0 top-2">
          {rows.map((p, i) => {
            const own = arrivals.length - 1 - i;
            const later = arrivals.reduce((n, at, k) => (k > own ? n + ramp(t, at, at + 12) : n), 0);
            const place = own >= 0 ? later : i - arrivals.length + later;
            if (own >= 0 && t < arrivals[own]) return null;
            const p1 = own >= 0 ? enter(t, arrivals[own] + 9, 14) : 1;
            const out = Math.min(1, Math.max(0, (place - (SHOWN - 1)) * 3));
            return out >= 1 ? null : <Row key={p.id} p={p} fresh={own >= 0} y={place * ROW - (1 - p1) * 16} o={p1 * (1 - out)} />;
          })}
        </div>
      </div>
    </Panel>
  );
};
const PANEL_H = 338 + 8;

// The site's money flow; the payment moves from the first card to the second.
const Flow: React.FC<{ move: number }> = ({ move }) => {
  const t = useCurrentFrame();
  const from = 1 - leave(t, move, 6);
  const to = enter(t, move + 8, 14);
  const lit = [mix(0.5, 1, from), mix(0.5, 1, to), 0.5, 0.5];
  const amount = (o: number, dy: number) => (
    <span className="absolute font-semibold tabular-nums text-emerald-300" style={{ right: 18, top: CARD / 2, fontSize: 21, lineHeight: 1, opacity: o, transform: `translateY(calc(-50% + ${dy}px))` }}>
      {formatMoney(ARRIVING[0].amount, "USD")}
    </span>
  );
  return (
    <div className="relative">
      <style>{lit.map((o, i) => `.flow li:nth-child(${i + 1})>*{opacity:${0.4 + 0.6 * o}}.flow li:nth-child(${i + 1}){background:rgba(26,26,44,0.92)!important;border-color:rgba(165,160,255,${0.16 + ((o - 0.5) / 0.5) * 0.6})!important}`).join("")}</style>
      <div className="flow">
        <MoneyFlow t={en.money} />
      </div>
      <div className="absolute inset-x-0" style={{ top: 0 }}>{amount(from, (1 - from) * 18)}</div>
      <div className="absolute inset-x-0" style={{ top: CARD + 14 }}>{amount(to, (to - 1) * 18)}</div>
    </div>
  );
};

type Phase = { lines: Lines; sub?: Lines; from: number; to: number };

const times = (dur: number, hook: boolean) => {
  const end = dur - 7;
  if (!hook) return { end, panel: 4, arrivals: dur > 180 ? [Math.round(dur * 0.3), Math.round(dur * 0.62)] : [Math.round(dur * 0.36)], move: 0, answer: 0, proof: 0 };
  const answer = Math.round(dur * 0.32);
  const proof = Math.round(dur * 0.62);
  return { end, panel: answer, arrivals: [answer + 32, proof + 34], move: Math.round(dur * 0.15), answer, proof };
};

export const Payout: Scene = ({ dur, tint, hook = false, lines = ["Paid straight", "to your Stripe."], sub }) => {
  const t = useCurrentFrame();
  const L = useLayout();
  const { end, panel, arrivals, move, answer, proof } = times(dur, hook);
  const phases: Phase[] = hook
    ? [
        { lines, from: -1, to: answer - 9 },
        { lines: ["You do."], from: answer, to: proof - 9 },
        { lines: ["A direct charge."], sub: ["quickshop never holds your money."], from: proof, to: end },
      ]
    : [{ lines, sub: sub ?? ["quickshop never holds your money."], from: 0, to: end }];

  const box = hook ? pictureBox(L, 2, 0) : pictureBox(L, lines.length, 1);
  const flowBox = pictureBox(L, 3, 0);
  const p = enter(t, panel, 16);
  const q = leave(t, end);
  const gone = leave(t, answer - 9);
  const flowH = CARD * 4 + 14 * 3;

  return (
    <AbsoluteFill>
      <style>{STYLE}</style>
      {phases.map((f) => (t >= f.from ? <Copy key={f.lines[0]} lines={f.lines} sub={f.sub} at={f.from} out={f.to} tint={tint} {...copyBox(L)} /> : null))}
      {hook && gone < 1 ? (
        <Place x={flowBox.cx} y={flowBox.cy - gone * 26} scale={Math.min(flowBox.w / WIDTH, flowBox.h / flowH)} opacity={1 - gone}>
          <Viewport width={WIDTH}>
            <Flow move={move} />
          </Viewport>
        </Place>
      ) : null}
      {t >= panel ? (
        <Place x={box.cx} y={box.cy + (1 - p) * 34 - q * 26} scale={Math.min(box.w / WIDTH, box.h / PANEL_H)} opacity={p * (1 - q)}>
          <Viewport width={WIDTH}>
            <StripePanel arrivals={arrivals} />
          </Viewport>
        </Place>
      ) : null}
    </AbsoluteFill>
  );
};

export const previews: Previews = {
  main: { dur: 206 },
  overview: { dur: 141 },
  short: { dur: 321, hook: true, tint: { a: "#2b2a8f", b: "#7a73ff" }, lines: ["Who holds", "your store's", "money?"] },
};
export const cues: Cues = Object.fromEntries(
  Object.entries(previews).map(([key, { dur, hook = false }]) => {
    const { arrivals, move } = times(dur, hook);
    return [key, [...(hook ? [[move + 8, "tick"] as const] : []), ...arrivals.map((at, i) => [at + 10, i ? "pop" : "chime"] as const)]];
  }),
);
