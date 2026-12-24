import { AbsoluteFill, useCurrentFrame } from "remotion";
import PlanCards from "@/components/home/Pricing";
import { en } from "@/content/home/copy";
import { sans } from "../core/fonts";
import { pick, useLayout } from "../core/layout";
import { enter, leave, mix, ramp } from "../core/motion";
import { Copy, copyBox, pictureBox, PURPLE, Step, type Lines, type Tint } from "../core/ui";
import { Place, Viewport } from "../core/viewport";
import { Film } from "../state";
import type { Cues, Previews, Scene } from "../scene";

const AMBER: Tint = { a: "#7a5a08", b: "#fbbf24" };
const NOTE = "Stripe processing fees are separate.";
const USD = { "PlanCurrencySwitch.chosen": "USD", "Pricing.picked": true, "Pricing.open": false };

export const previews: Previews = {
  main: { dur: 167 },
  switch: { dur: 231, tint: { a: "#8a3a0c", b: "#fb923c" }, lines: ["Start free.", "Lower fees", "as you grow."] },
  short: { dur: 321, hook: true, tint: AMBER, lines: ["Open a store", "for $0."] },
};

// Frames on which the light reaches each plan, counted from the entrance of the three cards.
const walk = (from: number, dur: number) => [0.24, 0.42, 0.6].map((f) => from + Math.round((dur - from) * f));
const phases = (dur: number) => ({ two: Math.round(dur * 0.24), three: Math.round(dur * 0.52) });

const sounds = (from: number, dur: number): Cues[string] => {
  const [, pro, network] = walk(from, dur);
  return [[from + 6, "pop", 0.5], [pro, "tick", 0.5], [network, "chime", 0.5]];
};
export const cues: Cues = {
  main: sounds(0, previews.main.dur),
  switch: sounds(0, previews.switch.dur),
  short: [[phases(previews.short.dur).two, "pop", 0.5], ...sounds(phases(previews.short.dur).three, previews.short.dur)],
};

// Only the plan cards of the section stay. Feature lists, taglines and buttons are left out: they are too small for a phone.
const cards = (c: string) => `
.${c} #pricing{padding:0!important;background:none!important}
.${c} #pricing::before,.${c} #pricing::after{display:none!important}
.${c} #pricing>div:first-child,.${c} #pricing>div>:not(ul:has(>.qs-price-card)){display:none!important}
.${c} #pricing>div{margin:0!important;padding:0!important;max-width:none!important}
.${c} #pricing ul:has(>.qs-price-card){margin:0!important;opacity:1!important}
.${c} .qs-price-card>div:first-child>span,.${c} .qs-price-card>h3+p,.${c} .qs-price-card>div:first-child+p,.${c} .qs-price-card>ul,.${c} .qs-price-card>ul+p,.${c} .qs-price-card>span,.${c} .qs-price-card>a{display:none!important}
.${c} .qs-price-card h3{font-size:21px!important;line-height:1.2!important}`;

// Price on the left, fee on the right: three whole plans fit the height at a readable size.
const ROW = (c: string, h: number, gap: number) => `${cards(c)}
.${c} #pricing ul:has(>.qs-price-card){display:grid!important;grid-template-columns:1fr!important;gap:${gap}px!important}
.${c} .qs-price-card{display:grid!important;grid-template-columns:1fr auto;align-content:center;column-gap:12px;height:${h}px;padding:0 14px 0 18px!important;border-radius:20px!important;background:#101014!important}
.${c} .qs-price-card>div:first-child{grid-column:1;grid-row:1;min-height:0!important}
.${c} .qs-price-card>p:nth-of-type(2){grid-column:1;grid-row:2;margin-top:6px!important}
.${c} .qs-price-card>p:nth-of-type(2)>span:last-child{font-size:17px!important;color:rgb(255 255 255/.66)!important}
.${c} .qs-price-card>p:nth-of-type(3){display:none!important}
.${c} .qs-price-card>div:nth-of-type(2){grid-column:2;grid-row:1/3;margin:0!important;align-self:center;flex-direction:column;gap:2px!important;width:128px;padding:10px 14px!important}
.${c} .qs-price-card>div:nth-of-type(2)>span:first-child{font-size:30px!important;line-height:1.1!important}
.${c} .qs-price-card>div:nth-of-type(2)>span:last-child{font-size:17px!important;line-height:1.2!important;color:rgb(255 255 255/.72)!important}`;

// One plan alone, in the card's own column layout.
const SOLO = (c: string, limits: boolean) => `${cards(c)}
.${c} .qs-price-card:not(:first-child){display:none!important}
.${c} #pricing ul:has(>.qs-price-card){display:block!important}
.${c} .qs-price-card{padding:26px!important;background:#101014!important}
.${c} .qs-price-card h3{font-size:26px!important}
.${c} .qs-price-card>p:nth-of-type(2){margin-top:16px!important}
.${c} .qs-price-card>p:nth-of-type(2)>span:first-child{font-size:${limits ? 60 : 96}px!important}
.${c} .qs-price-card>p:nth-of-type(2)>span:last-child{font-size:20px!important;color:rgb(255 255 255/.66)!important}
.${c} .qs-price-card>p:nth-of-type(3){font-size:20px!important;margin-top:14px!important;color:rgb(255 255 255/.8)!important}
.${c} .qs-price-card>div:nth-of-type(2){${limits ? "display:none!important" : "margin-top:26px!important;padding:14px 16px!important"}}
.${c} .qs-price-card>div:nth-of-type(2)>span:last-child{font-size:18px!important;color:rgb(255 255 255/.72)!important}
.${c} .qs-price-card>div:nth-of-type(2)>span:first-child{font-size:28px!important}
${limits ? `.${c} .qs-price-card>div:nth-of-type(2)+ul{display:grid!important;margin-top:24px!important;padding-top:22px;border-top:1px solid rgb(255 255 255/.09);gap:14px!important}
.${c} .qs-price-card>ul>li{font-size:18px!important;line-height:1.3!important;gap:12px!important;color:rgb(255 255 255/.88)!important}
.${c} .qs-price-card>ul>li:nth-child(n+4){display:none!important}
.${c} .qs-price-card>ul>li svg{width:18px!important;font-size:16px!important;margin-top:4px!important;color:rgb(255 255 255/.55)!important}` : ""}`;

const Cards: React.FC<{ width: number; css: string; name: string }> = ({ width, css, name }) => (
  <Film state={USD}>
    <style>{css}</style>
    <Viewport width={width}>
      <div className={name}>
        <PlanCards t={en.pricing} lang="en" />
      </div>
    </Viewport>
  </Film>
);

const Three: React.FC<{ from: number; dur: number; lines: Lines; tint: Tint; finale?: boolean }> = ({ from, dur, lines, tint, finale = false }) => {
  const t = useCurrentFrame();
  const L = useLayout();
  const out = dur - 8;
  const gone = leave(t, out);
  const top = L.top + lines.length * 98 + 44;
  const box = pick(L, { x: 900, y: 96, w: 910, h: 800 }, { x: L.left, y: top, w: L.w, h: L.bottom - 62 - top });
  const vw = pick(L, 372, 360);
  const k = box.w / vw;
  const gap = 10;
  const h = (box.h / k - 2 * gap) / 3;

  // The light walks down the plans and stays on the last one.
  const [a, b, c] = walk(from, dur);
  const lit = ramp(t, a, a + 10);
  const second = ramp(t, b, b + 10);
  const third = ramp(t, c, c + 10);
  const on = [1 - second, second * (1 - third), third].map((v) => mix(1, v, lit));
  // The short closes on the whole offer.
  const all = finale ? ramp(t, c + 26, c + 38) : 0;
  const css = on
    .map((v, i) => {
      const p = enter(t, from + 6 + i * 4, 16);
      return `.film-plans .qs-price-card:nth-child(${i + 1}){opacity:${p * mix(0.6, 1, Math.max(v, all))};translate:0 ${(1 - p) * 14}px;box-shadow:inset 0 0 0 1.5px rgb(255 255 255/${mix(0.08, 0.08 + 0.42 * lit, v)})!important}`;
    })
    .concat(`.film-plans .qs-price-card:nth-child(3)>div:nth-of-type(2)>span:first-child{color:color-mix(in srgb,${tint.b} ${70 * third}%,#fff)!important}`)
    .join("\n");
  const note = enter(t, from + 22, 16);
  return (
    <>
      <Copy {...copyBox(L)} lines={lines} at={from} out={out} tint={tint} />
      <Place x={box.x} y={box.y - 24 * gone} scale={k} ax={0} ay={0} opacity={1 - gone}>
        <Cards width={vw} name="film-plans" css={`${ROW("film-plans", h, gap)}\n${css}`} />
      </Place>
      <div style={{ position: "absolute", left: box.x, top: box.y + box.h + pick(L, 28, 20), fontFamily: sans, fontSize: pick(L, 34, 36), fontWeight: 500, letterSpacing: "-0.015em", lineHeight: 1.2, whiteSpace: "nowrap", color: "rgba(255,255,255,0.66)", opacity: note * (1 - gone) }}>{NOTE}</div>
    </>
  );
};

const Solo: React.FC<{ name: string; limits: boolean; from: number; to: number; still?: boolean; lines: number }> = ({ name, limits, from, to, still, lines }) => {
  const t = useCurrentFrame();
  const L = useLayout();
  const vw = pick(L, 372, 360);
  const box = pictureBox(L, lines);
  const rows = [0, 1, 2].map((i) => `.${name} .qs-price-card>div:nth-of-type(2)+ul>li:nth-child(${i + 1}){opacity:${enter(t, from + 14 + i * 6, 14)};translate:0 ${(1 - enter(t, from + 14 + i * 6, 14)) * 12}px}`).join("\n");
  return (
    <Step from={from} to={to} still={still}>
      <Place x={box.x} y={pick(L, box.cy, box.y)} scale={box.w / vw} ax={0} ay={pick(L, 0.5, 0)}>
        <Cards width={vw} name={name} css={`${SOLO(name, limits)}${limits ? rows : ""}`} />
      </Place>
    </Step>
  );
};

export const Pricing: Scene = ({ dur, tint = PURPLE, lines = ["Start free.", "0% platform fee", "on Network."], hook = false }) => {
  const L = useLayout();
  if (!hook) return <AbsoluteFill><Three from={0} dur={dur} lines={lines} tint={tint} /></AbsoluteFill>;
  const { two, three } = phases(dur);
  return (
    <AbsoluteFill>
      <Copy {...copyBox(L)} lines={lines} at={-1} out={two - 7} tint={tint} />
      <Solo name="film-free" limits={false} from={0} to={two} still lines={2} />
      <FromHere at={two}><Copy {...copyBox(L)} lines={["Everything for", "your first store."]} at={two} out={three - 7} tint={tint} /></FromHere>
      <Solo name="film-limits" limits from={two} to={three} lines={2} />
      <FromHere at={three}><Three from={three} dur={dur} lines={["Lower fees", "as you grow."]} tint={tint} finale /></FromHere>
    </AbsoluteFill>
  );
};

const FromHere: React.FC<{ at: number; children: React.ReactNode }> = ({ at, children }) => (useCurrentFrame() < at ? null : children);
