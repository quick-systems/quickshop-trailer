import { useCurrentFrame } from "remotion";
import { ScheduleSection } from "@/components/dash/ProductAdvanced";
import { formatMoney } from "@/lib/currencies";
import { EXTRA_DEFAULTS } from "@/lib/product-form";
import { pick, useLayout } from "../core/layout";
import { Chip, PURPLE } from "../core/ui";
import { Viewport } from "../core/viewport";
import { Camera } from "../kit/camera";
import { come, decay, go, leave, mix, pop, SETTLE, SWING, track } from "../kit/ease";
import { onPlane, Plane3D } from "../kit/plane";
import { Headline, type Shot, type ShotProps } from "../kit/reel";
import { Cursor3D, pressed, Stage } from "../kit/stage";
import { KineticText } from "../kit/text";
import { beat, FPS, hit } from "../kit/time";
import { product } from "../parts/demo";
import { StoreCard } from "../parts/StoreCard";
import type { Cue } from "../Sound";

// The plan a feature needs, next to the headline and out of the way of the picture.
const Plan: React.FC<{ from: number; out: number; y: number }> = ({ from, out, y }) => {
  const t = useCurrentFrame();
  const L = useLayout();
  if (t < from) return null;
  return (
    <div style={{ position: "absolute", zIndex: 8000, left: pick(L, L.left, L.right), top: y, opacity: 1 - leave(t, out), transform: `translateX(${pick(L, 0, -100)}%) scale(${pop(t, from, 16)})`, transformOrigin: pick(L, "0 50%", "100% 50%") }}>
      <Chip size={pick(L, 34, 40)} tone="pro">Pro</Chip>
    </div>
  );
};

// ---------- The schedule ----------

const FORM = { w: 340, h: 318 };
const PRESS = Math.round(beat(1));
const SALE = { ...EXTRA_DEFAULTS, saleMode: "percent", saleStart: "2027-06-11T18:00", saleEnd: "2027-06-13T23:59" };
const LIMITS = { step: 0.01, min: 0.5, max: 10000 };
const ignore = () => undefined;
// The browser writes datetime-local values in its own locale. The input stays, its text is set here.
const dateText = (field: string, text: string, p: number) => `.auto div:has(>#${field}){position:relative;opacity:${Math.min(1, p * 2)};transform:translateX(${((1 - p) * 160).toFixed(2)}px)}.auto #${field}{color:transparent}.auto div:has(>#${field})::after{content:"${text}";position:absolute;left:13px;bottom:0;height:42px;display:flex;align-items:center;font-size:17px;font-weight:500;color:#fff}`;
const PERCENT = "20";
const FIELDS = [hit(1.5), hit(1.75), hit(2.25)];

const Form: React.FC = () => {
  const t = useCurrentFrame();
  const on = go(t, PRESS, 7);
  const open = go(t, PRESS + 2, 16);
  const [percent, starts, ends] = FIELDS;
  const css = `
.auto [id=product-schedule-body]{border-top:0;gap:16px}
.auto>div>div{border:0!important;background:none!important;box-shadow:none!important}
.auto div:has(>h3),.auto #product-schedule-body>*:not(:first-child):not(.rounded-lg),.auto #sale-help,.auto #product-schedule-body .rounded-lg>label,.auto #product-schedule-body .rounded-lg p,.auto [role=radiogroup]{display:none}
.auto #product-schedule-body>div:first-child{align-items:center}
.auto #sale-label{font-size:23px}
.auto label,.auto input{font-size:17px}
.auto .grid{gap:12px}
.auto [role=switch]{zoom:1.35;scale:${1 - 0.12 * pressed(t, PRESS)};background-color:color-mix(in srgb,#8b3fe0 ${on * 100}%,rgba(255,255,255,.1))}
.auto [role=switch] span{--tw-translate-x:${on * 20}px}
.auto #product-schedule-body>.rounded-lg{opacity:${Math.min(1, open * 2)};transform:perspective(900px) rotateX(${((1 - open) * -70).toFixed(2)}deg);transform-origin:50% 0}
.auto #product-schedule-body .font-mono{font-size:20px;color:rgba(255,255,255,.75)}
.auto #salePercent{border-color:color-mix(in srgb,rgb(168 85 247) ${100 * decay(t, percent, 24)}%,rgba(255,255,255,.1))}
${dateText("saleStart", "Fri, 11 Jun 2027, 18:00", go(t, starts, 14))}${dateText("saleEnd", "Sun, 13 Jun 2027, 23:59", go(t, ends, 14))}`;
  const typed = PERCENT.slice(0, Math.max(0, Math.floor((t - percent) / 4) + 1));
  return (
    <Viewport width={FORM.w} height={FORM.h} className="auto qs-ui" style={{ overflow: "visible", ["--text-sm" as string]: "17px", ["--text-xs" as string]: "17px" }}>
      <style>{css}</style>
      <ScheduleSection form={{ ...SALE, saleOn: t >= PRESS, salePercent: t < percent ? "" : typed }} update={ignore} currency="USD" limits={LIMITS} locked={false} open onToggle={ignore} />
    </Viewport>
  );
};

const Schedule: React.FC<ShotProps> = ({ tint, len }) => {
  const t = useCurrentFrame();
  const L = useLayout();
  // The panel is one row high until the switch is on, then it unfolds downwards.
  const S = pick(L, 2.5, 2.58);
  const h = mix(82, FORM.h, go(t, PRESS + 2, 16));
  const top = pick(L, mix(-110, -FORM.h * 1.25, go(t, PRESS + 2, 20, SETTLE)), mix(-30, -300, go(t, PRESS + 2, 20, SETTLE)));
  const pose = { x: pick(L, 376, -35), y: top + (h * S) / 2, z: 0, ry: pick(L, -18, -14), rx: 8, rz: 1, scale: S };
  const knob = onPlane(pose, FORM.w, h, 291, 41);
  // It opens close on the switch and backs away as the form unfolds.
  const macro = 1 - go(t, PRESS + 3, 20, SWING);
  const lens = {
    x: mix(0, pick(L, 60, 0), macro),
    y: mix(0, pick(L, 0, -20), macro),
    zoom: mix(1, 1.14, macro) + 0.0011 * t,
    yaw: track(t, 14, [[-6, 6, 30, SETTLE], [PRESS + 2, -5, 40, SETTLE]]) - 0.05 * t,
    pitch: track(t, 8, [[PRESS + 2, 1, 34, SETTLE]]),
    roll: track(t, -4, [[PRESS + 2, 0, 30, SETTLE]]),
  };
  return (
    <Camera lens={lens}>
      <Stage tint={tint} glow={1 + 0.5 * decay(t, PRESS, 24)}>
        <Plane3D {...pose} w={FORM.w} h={h} crisp={3.4} radius={20} shadow card track="form" fast={macro > 0 && macro < 1} sweep={go(t, PRESS + 6, 28, SETTLE)} style={{ background: "#0d0c13" }}>
          <Form />
        </Plane3D>
        <Cursor3D from={0} to={PRESS + 14} clicks={[PRESS]} travel={16} stops={[{ at: 0, x: knob.x - 260, y: knob.y + 420, z: 40 }, { at: PRESS - 4, x: knob.x + 6, y: knob.y + 8, z: 20 }]} />
        <Headline lines={[[["Sales", 1], ["on", 3]], [["autopilot.", PRESS, "accent"]]]} size={pick(L, 140, 142)} y={pick(L, L.H / 2 - 190, L.top)} tint={tint} />
        <Plan from={hit(1.5)} out={len + 9} y={pick(L, L.H / 2 + 135, L.top + 22)} />
      </Stage>
    </Camera>
  );
};
const scheduleCues: Cue[] = [
  { at: PRESS, sound: "toggle", event: "scheduled sale is switched on", gain: 3, pan: 0.2, duck: 1 },
  { at: PRESS + 3, to: PRESS + 22, sound: "whoosh", event: "camera backs away as the form unfolds", pan: "camera" },
  { at: FIELDS[0], sound: "key", event: "types 2", gain: -4, pan: 0.05 },
  { at: FIELDS[0] + 4, sound: "key", event: "types 0", gain: -4, pan: 0.1 },
  { at: FIELDS[1] + 2, sound: "tick", event: "start date slides in", gain: 1, pan: 0.15 },
  { at: FIELDS[2] + 2, sound: "tick", event: "end date slides in", gain: 1, pan: 0.2 },
  { at: PRESS + 2, sound: "thud", event: "\"autopilot.\" lands", gain: -6 },
];

// ---------- The prices ----------

const CARD = { w: 330, h: 364 };
const ENDS = Date.UTC(2027, 5, 13, 23, 59, 59);
const OFF = 0.8;
const sold = (id: "prod_vip" | "prod_legend") => {
  const { price } = product(id);
  const now = Math.round(price * OFF * 100) / 100;
  return { id, before: { sale: null }, after: { price: now, priceLabel: formatMoney(now, "USD"), compareAtLabel: formatMoney(price, "USD"), percentOff: 20, sale: { percent: 20, price: null, endsAt: new Date(ENDS).toISOString(), countdown: true } } };
};
const SOLD = [sold("prod_vip"), sold("prod_legend")];
// The camera is on a card for almost two beats; its price drops half a beat after it arrives.
const STOPS = [0, 2];
const DROPS = STOPS.map((b) => hit(b + 0.5));

const Prices: React.FC<ShotProps> = ({ tint = PURPLE, len }) => {
  const t = useCurrentFrame();
  const L = useLayout();
  const step = pick(L, 1360, 1240);
  const S = pick(L, 2.2, 2.5);
  const rest = pick(L, { x: 400, y: 0 }, { x: -35, y: 118 });
  const leap = STOPS.slice(1).reduce((v, b) => v + go(t, hit(b) - 7, 7, SETTLE) * (1 - go(t, hit(b), 14, SETTLE)), 0);
  // Past the headline, not under it: down the row in 16:9, along it in 9:16.
  const run = track(t, 0, STOPS.slice(1).map((b, i) => [hit(b) - 7, (i + 1) * step, 14, SWING] as const));
  const punch = DROPS.reduce((v, at) => v + decay(t, at, 12), 0);
  const lens = {
    x: pick(L, 0, run) - rest.x,
    y: pick(L, run, 0) - rest.y,
    zoom: 1 - 0.12 * leap + 0.03 * punch + 0.0006 * t,
    yaw: track(t, -8, STOPS.map((b, i) => [hit(b) - 6, i % 2 ? 6 : -4, 26, SETTLE] as const)) + 0.05 * t,
    pitch: 2 - 3 * leap,
  };
  return (
    <Camera lens={lens}>
      <Stage tint={tint} glow={1 + 0.25 * punch}>
        {SOLD.map((s, i) => {
          if (t < hit(STOPS[i]) - 9 || t > hit(STOPS[i + 1] ?? 99) + 9) return null;
          const at = DROPS[i];
          const done = t >= at;
          const tag = go(t, at - 1, 9);
          // The seconds run with the film.
          const now = ENDS - (2 * 86400 + 5 * 3600 + 59 * 60 + 30) * 1000 + Math.floor((t + 300) / FPS) * 1000;
          const here = t > hit(STOPS[i]) + 4 && t < hit(STOPS[i + 1] ?? 99) - 7;
          return (
            <Plane3D key={s.id} x={pick(L, 0, i * step)} y={pick(L, i * step, 0)} z={0} ry={(i % 2 ? 13 : -15) - (i % 2 ? 8 : -8) * decay(t, at, 14)} rx={6} scale={S * (1 + 0.03 * decay(t, at, 12))} w={CARD.w} h={CARD.h} crisp={3} radius={22} shadow card fast={!here} track={`card${i}`} sweep={go(t, at + 1, 24, SETTLE)} style={{ background: "#071419" }}>
              <StoreCard
                id={s.id}
                w={CARD.w}
                h={CARD.h}
                now={now}
                change={done ? s.after : s.before}
                css={`.store-card .qs-card{height:${CARD.h}px;box-sizing:border-box}.store-card .qs-card-media{height:124px!important;aspect-ratio:auto!important}.store-card .qs-card-media img{scale:.8}.store-card .qs-card-desc{display:none!important}.store-card .qs-card-price{transform-origin:0 50%;transform:perspective(500px) rotateX(${(done ? (1 - tag) * 88 : go(t, at - 5, 5) * -88).toFixed(2)}deg)}.store-card .qs-countdown{opacity:${done ? go(t, at + 4, 8) : 0}}.store-card .qs-card-was{opacity:${done ? go(t, at + 3, 7) : 0}}`}
              />
            </Plane3D>
          );
        })}
        <Headline lines={[[["Prices", 1], ["drop", 3]], [["on", hit(0.5)], ["time.", hit(0.5) + 2, "accent"]]]} size={pick(L, 140, 142)} y={pick(L, L.H / 2 - 150, L.top)} tint={tint} />
        <Plan from={hit(0.5) + 4} out={len + 9} y={pick(L, L.H / 2 + 165, L.top + 166)} />
      </Stage>
    </Camera>
  );
};
const priceCues: Cue[] = [
  ...STOPS.slice(1).map((b, i): Cue => ({ at: hit(b) - 7, to: hit(b) + 9, sound: "whoosh", event: `camera whips to card ${i + 2}`, pan: "camera", gain: -1 })),
  ...DROPS.flatMap((at, i): Cue[] => [
    { at: at + 1, sound: "thud", event: "price drops by 20%", gain: -3 - i, pan: 0.1 },
    { at: at + 2, sound: i ? "chime" : "pop", event: "old price is crossed out, the countdown starts", gain: i ? -6 : -1, pan: 0.1 },
  ]),
];

// ---------- The options ----------

const OPTIONS = [
  { id: "d30", name: "30 days", price: 4.99, priceLabel: "$4.99", compareAtLabel: null },
  { id: "d90", name: "90 days", price: 12.99, priceLabel: "$12.99", compareAtLabel: null },
  { id: "d365", name: "365 days", price: 39.99, priceLabel: "$39.99", compareAtLabel: null },
];
const VIP = { name: "VIP", variants: OPTIONS, variantLabel: "Duration", fromPrice: true };
const VIP_CARD = { w: 330, h: 318 };
const PICKS = [0.75, 1.5, 2.25].map((b) => Math.round(beat(b)));

const Options: React.FC<ShotProps> = ({ tint = PURPLE, len }) => {
  const t = useCurrentFrame();
  const L = useLayout();
  const n = PICKS.filter((at) => t >= at).length;
  const pose = { x: pick(L, 400, -35), y: pick(L, 0, 118), z: 0, ry: pick(L, 17, 13), rx: 7, rz: -1, scale: pick(L, 2.45, 2.6) };
  const option = (i: number) => onPlane(pose, VIP_CARD.w, VIP_CARD.h, 104 + i * 100, 232);
  const punch = PICKS.reduce((v, at) => v + decay(t, at, 10), 0);
  const lens = {
    zoom: track(t, 1.12, [[-6, 1, 26, SETTLE]]) + 0.025 * punch + 0.0008 * t,
    yaw: track(t, -13, [[-6, 4, 34, SETTLE], ...PICKS.map((at, i) => [at, 1 - i * 4, 22, SETTLE] as const)]),
    pitch: track(t, -5, [[-6, 1, 34, SETTLE], [PICKS[1], 4, 30, SETTLE]]),
  };
  const size = pick(L, 140, 142);
  return (
    <Camera lens={lens}>
      <Stage tint={tint} glow={1 + 0.25 * punch}>
        <Plane3D {...pose} w={VIP_CARD.w} h={VIP_CARD.h} crisp={3} radius={22} shadow card track="vip" sweep={go(t, PICKS[2] + 2, 26, SETTLE)} style={{ background: "#071419" }}>
          <StoreCard
            id="prod_vip"
            w={VIP_CARD.w}
            h={VIP_CARD.h}
            change={VIP}
            picked={n ? OPTIONS[n - 1].id : undefined}
            css={`.store-card :is(.qs-card-media,.qs-card-desc){display:none!important}.store-card .qs-card-name{font-size:28px!important}.store-card .qs-variants{display:grid!important;grid-template-columns:repeat(3,1fr);gap:8px!important}.store-card .qs-variant-label{grid-column:1/-1}.store-card .qs-variant{min-height:72px;padding-inline:4px!important;justify-content:center;text-align:center;align-items:center}${n ? `.store-card .qs-variant:nth-of-type(${n}){transform:scale(${1 + 0.05 * decay(t, PICKS[n - 1], 12) - 0.05 * pressed(t, PICKS[n - 1])})}` : ""}`}
          />
        </Plane3D>
        <Cursor3D from={PICKS[0] - 16} to={len + 9} clicks={PICKS} travel={7} stops={[{ at: 0, ...onPlane(pose, VIP_CARD.w, VIP_CARD.h, 300, 420) }, ...PICKS.map((at, i) => ({ at: at - 2, ...option(i) }))]} />
        <Headline lines={[[["VIP", 1], ["for", 3]]]} size={size} y={pick(L, L.H / 2 - 190, L.top)} out={len - 10} tint={tint} />
        {OPTIONS.map((o, i) => {
          const from = i ? PICKS[i] - 2 : 2;
          const out = i < 2 ? PICKS[i + 1] - 6 : len - 8;
          return t >= from && t < out + 9 ? <KineticText key={o.id} style={{ position: "absolute", zIndex: 8000, left: L.left, top: pick(L, L.H / 2 - 190, L.top) + size * 1.02 }} size={size} leading={1} out={out} tint={tint} lines={[[[o.name.split(" ")[0], from, "accent"], ["days.", from + 2, "accent"]]]} /> : null;
        })}
        <div style={{ opacity: come(t, 8) }}>
          <Plan from={8} out={len - 10} y={pick(L, L.H / 2 + 135, L.top + 22)} />
        </div>
      </Stage>
    </Camera>
  );
};
const optionCues: Cue[] = PICKS.flatMap((at, i): Cue[] => [
  { at, sound: "click", event: `${OPTIONS[i].name} is picked`, gain: i * 0.5, pan: 0.15 },
  { at: at + 1, sound: "thud", event: `"${OPTIONS[i].name}." lands`, gain: -6 + i, pan: -0.1 },
]);

// 12 beats.
export const AUTOPILOT: Shot[] = [
  { id: "schedule", at: 0, join: "in", View: Schedule, cues: scheduleCues },
  { id: "prices", at: 4.25, join: "left", View: Prices, cues: priceCues },
  { id: "options", at: 8, join: "up", View: Options, cues: optionCues },
];
