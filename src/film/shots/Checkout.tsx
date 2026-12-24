import { AbsoluteFill, useCurrentFrame } from "remotion";
import { pick, useLayout } from "../core/layout";
import { Camera } from "../kit/camera";
import { clamp01, come, decay, go, mix, pop, RELEASE, SETTLE, SWING, track } from "../kit/ease";
import { useMarks } from "../kit/marks";
import { onPlane, Plane3D } from "../kit/plane";
import { Headline, type Shot, type ShotProps } from "../kit/reel";
import { Cursor3D, flip, Flyer, Impact, pressed, shake, Stage } from "../kit/stage";
import { KineticText, type Word } from "../kit/text";
import { beat, hit } from "../kit/time";
import { CartPill, Dialog, DIALOG, DONE, DonePanel, PAY, PayPanel, PILL } from "../parts/Buying";
import { product, SALE } from "../parts/demo";
import { StoreCard } from "../parts/StoreCard";
import type { Cue } from "../Sound";
import { Film } from "../state";

const ART = product(SALE.product).icon;
const X = -35;

// ---------- Into the cart ----------

const CARD = { w: 300, h: 372 };
const ADD = Math.round(beat(2));
const LAND = Math.round(beat(3.5));
const OPEN = Math.round(beat(5));
const EMPTY = {};
const FULL = { "StorefrontProducts.cart": { [SALE.product]: 1 } };

const Add: React.FC<ShotProps> = ({ tint, len }) => {
  const t = useCurrentFrame();
  const L = useLayout();
  const { ref, marks } = useMarks(true, { art: (r) => r.querySelector(".qs-card-media img"), buy: (r) => r.querySelector(".qs-buy") });
  const kick = decay(t, ADD, 10);
  const pose = { x: pick(L, 300, X), y: pick(L, 74, 235), z: -50 * kick, ry: pick(L, -22, 16) + pick(L, 12, -20) * go(t, -6, 70, SETTLE), rx: 7 - 4 * kick, rz: pick(L, 1.5, -1.2), scale: pick(L, 1.8, 2.5) };
  const rest = { ...pose, z: 0 };
  const on = (b: typeof marks.art, u = 0.5, v = 0.5) => onPlane(rest, CARD.w, CARD.h, b.x + b.w * u, b.y + b.h * v);
  const cart = { x: pick(L, 610, 118), y: pick(L, -300, -290), z: 190 };
  const landed = pop(t, LAND - 2, 18);
  const art = on(marks.art);
  const up = go(t, ADD + 2, LAND - ADD - 3, SWING);
  const lens = {
    x: pick(L, 0, 0) + 0.12 * cart.x * go(t, OPEN - 12, 22, SETTLE),
    y: 0.12 * cart.y * go(t, OPEN - 12, 22, SETTLE),
    zoom: track(t, 0.9, [[-6, 1, 26], [ADD + 2, pick(L, 1.02, 1.06), 40, SETTLE], [OPEN - 8, pick(L, 1.03, 1.12), 26, SETTLE]]) + 0.0006 * t,
    yaw: track(t, pick(L, 14, -14), [[-6, 0, 34, SETTLE], [ADD + 4, pick(L, -7, 8), 40, SETTLE]]) + 0.04 * t,
    pitch: track(t, -7, [[-6, 2, 34, SETTLE], [ADD + 4, -3, 40, SETTLE]]),
  };
  return (
    <Camera lens={lens}>
      <Stage tint={tint} glow={1 + 0.4 * decay(t, LAND, 20)}>
        <Plane3D {...pose} w={CARD.w} h={CARD.h} crisp={3} radius={20} shadow card track="card" fast={t < 8 || t > len - 7} sweep={go(t, 4, 30, SETTLE)}>
          <div ref={ref}>
            <Film state={t >= ADD ? FULL : EMPTY}>
              <StoreCard id={SALE.product} w={CARD.w} h={CARD.h} css={`.store-card .qs-card{height:${CARD.h}px;box-sizing:border-box}.store-card .qs-card-desc{display:none!important}.store-card .qs-buy{scale:${1 - 0.07 * pressed(t, ADD)}}${t > ADD + 1 ? ".store-card .qs-card-media img{opacity:0}" : ""}`} />
            </Film>
          </div>
        </Plane3D>
        {landed > 0 ? (
          <Plane3D {...cart} ry={-10} rx={4} scale={pick(L, 1.6, 2) * landed * (1 - 0.07 * pressed(t, OPEN))} w={PILL.w} h={PILL.h} crisp={3} radius={26} shadow card track="cart" fast sweep={go(t, LAND + 4, 24, SETTLE)}>
            <CartPill />
          </Plane3D>
        ) : null}
        <Impact at={LAND} {...cart} size={pick(L, 150, 190)} flat={0} tint={tint} over={-1} />
        {t > ADD + 1 && t < LAND ? (
          <Flyer
            track="item"
            src={ART}
            at={{ x: mix(art.x, cart.x, up) - pick(L, 60, 190) * Math.sin(Math.PI * up), y: mix(art.y, cart.y, up) + pick(L, 60, 80) * Math.sin(Math.PI * up), z: mix(art.z, cart.z + 30, up) + 420 * Math.sin(Math.PI * up) }}
            size={mix((marks.art.w * pose.scale) / 2, 60, go(t, LAND - 9, 9, RELEASE)) * (1 + 0.25 * Math.sin(Math.PI * up))}
            spin={-540 * up}
            glow={0.55 * Math.sin(Math.PI * up)}
            tint={tint}
            over={1500}
          />
        ) : null}
        <Cursor3D from={hit(0.8)} to={OPEN + 10} travel={13} clicks={[ADD, OPEN]} stops={[{ at: 0, ...on(marks.buy, 1.1, 5) }, { at: ADD - 3, ...on(marks.buy, 0.72, 0.6) }, { at: OPEN - 3, x: cart.x + 70, y: cart.y + 16, z: cart.z }]} />
        <Headline lines={[[["Checkout", 1]], [["in", hit(1)], ["seconds.", hit(1) + 2, "accent"]]]} tint={tint} />
      </Stage>
    </Camera>
  );
};
const addCues: Cue[] = [
  { at: 4, to: 34, sound: "sweep", event: "light runs over the MVP rank", gain: -3 },
  { at: ADD, sound: "click", event: "Add to cart is pressed", pan: 0.1 },
  { at: ADD + 2, sound: "pop", event: "diamond leaves the card", gain: -3 },
  { at: ADD + 2, to: LAND, sound: "whoosh", event: "diamond flies into the cart", pan: "item" },
  { at: LAND, sound: "thud", event: "cart takes the diamond", gain: -4, pan: 0.2 },
  { at: LAND + 1, sound: "pop", event: "cart counts 1", pan: 0.2 },
  { at: OPEN, sound: "click", event: "View cart is pressed", pan: 0.2 },
];

// ---------- The code snaps the price ----------

const NAMES = [...SALE.player].map((_, i) => hit(0.6) + i * 2);
const CODES = [...SALE.code].map((_, i) => hit(1.9) + i * 2);
const APPLY = Math.round(beat(4));
const NEXT = Math.round(beat(6.6));
const typedOf = (text: string, at: number[], t: number) => text.slice(0, at.filter((k) => k <= t).length);

const Promo: React.FC<ShotProps> = ({ tint, len }) => {
  const t = useCurrentFrame();
  const L = useLayout();
  const { ref, marks } = useMarks(true, { apply: (r) => r.querySelector(".qs-promo .qs-btn-ghost"), next: (r) => r.querySelector(".qs-modal-actions .qs-btn") });
  const applied = t >= APPLY;
  const s = shake(t, APPLY, 10);
  const kick = decay(t, APPLY, 12);
  const pose = { x: pick(L, 420, X), y: pick(L, 0, 205), z: -70 * kick, ry: pick(L, -20, -14) + pick(L, 12, 20) * go(t, -6, 90, SETTLE), rx: 6 - 4 * kick, rz: 1, scale: pick(L, 2.05, 2.55) };
  const rest = { ...pose, z: 0 };
  const on = (b: typeof marks.apply, u: number, v: number) => onPlane(rest, DIALOG.w, DIALOG.h, b.x + b.w * u, b.y + b.h * v);
  const cut = go(t, APPLY, 6, SETTLE);
  const row = go(t, APPLY + 1, 12);
  const field = t < CODES[0] - 3 ? ">.qs-input.qs-input" : ".qs-promo .qs-input.qs-input";
  const lens = {
    x: s.x,
    y: s.y + pick(L, 0, 30) * go(t, hit(1.6), 30, SETTLE) * (1 - go(t, APPLY - 6, 26, SETTLE)),
    zoom: track(t, 0.9, [[-6, 1, 26], [hit(1.6), 1.06, 34, SETTLE], [APPLY - 4, 1, 22, SETTLE], [APPLY + 14, 1.05, 50, SETTLE]]) + 0.0005 * t,
    yaw: track(t, -13, [[-6, 0, 34, SETTLE], [APPLY - 4, 5, 60, SETTLE]]),
    pitch: track(t, 7, [[-6, 0, 34, SETTLE], [APPLY + 6, 4, 50, SETTLE]]),
  };
  const css = `
.buy-dialog .qs-store .qs-layer .qs-modal ${field}{border-color:${t < APPLY ? "var(--qs-accent-2, #34d399)" : "var(--qs-border)"}!important}
.buy-dialog .qs-promo .qs-btn-ghost{scale:${1 - 0.08 * pressed(t, APPLY)}}
.buy-dialog .qs-modal-actions .qs-btn{scale:${1 - 0.06 * pressed(t, NEXT)}}
.buy-dialog .qs-discount{opacity:${row}!important;translate:${(1 - row) * -30}px 0}
.buy-dialog .qs-store .qs-summary .qs-total span:last-child{display:inline-block;transform-origin:100% 50%;scale:${1 + 0.35 * decay(t, APPLY + 1, 14)}}`;
  const big = pick(L, 250, 236);
  const small = pick(L, 0.42, 0.4);
  return (
    <Camera lens={lens}>
      <Stage tint={tint} glow={1 + 0.5 * kick}>
        <Plane3D {...pose} w={DIALOG.w} h={DIALOG.h} crisp={3} radius={20} shadow card track="dialog" fast={t < 8 || t > len - 7}>
          <Dialog inner={ref} name={typedOf(SALE.player, NAMES, t)} code={typedOf(SALE.code, CODES, t)} applied={applied} css={css} />
        </Plane3D>
        <Cursor3D from={hit(3)} to={NEXT + 10} travel={14} clicks={[APPLY, NEXT]} stops={[{ at: 0, ...on(marks.apply, 0.9, 7) }, { at: APPLY - 3, ...on(marks.apply, 0.62, 0.62) }, { at: NEXT - 3, ...on(marks.next, 0.72, 0.6) }]} />
        <AbsoluteFill style={{ zIndex: 8000 }}>
          {/* The old price is struck through and steps back; the new one takes its place. */}
          <div style={{ position: "absolute", left: L.left, top: pick(L, 300, L.top - 14), transformOrigin: "0 0", transform: `scale(${mix(1, small, go(t, APPLY + 2, 10))})`, opacity: mix(1, 0.62, go(t, APPLY + 2, 10)) }}>
            <KineticText lines={[[[`$${SALE.price}`, 1]]]} size={big} leading={1} />
            {cut > 0 ? <div style={{ position: "absolute", left: -8, top: big * 0.5, height: big * 0.055, width: `calc(${cut * 100}% + ${16 * cut}px)`, borderRadius: 20, background: "#fff" }} /> : null}
          </div>
          {t >= APPLY ? (
            <div style={{ position: "absolute", left: L.left, top: pick(L, 300 + big * 0.5, L.top - 14 + big * 0.46) }}>
              <KineticText lines={[[[`$${SALE.total}`, APPLY + 1, "accent"]]]} size={big} leading={1} mode="slam" tint={tint} />
            </div>
          ) : null}
          {t >= APPLY + 4 ? <KineticText style={{ position: "absolute", left: pick(L, L.left, L.left + big * small * 2.75), top: pick(L, 300 + big * 1.62, L.top + 14) }} size={pick(L, 58, 54)} lines={[[[`${SALE.percent}%`, APPLY + 10], ["off", APPLY + 12], ["with", APPLY + 14], ["a", APPLY + 15], ["code.", APPLY + 16]]]} /> : null}
        </AbsoluteFill>
      </Stage>
    </Camera>
  );
};
const promoCues: Cue[] = [
  ...[0, 3].map((i): Cue => ({ at: NAMES[i], sound: "key", event: "types the nickname", gain: -4, pan: -0.1 })),
  ...[0, 2, 4, 6].map((i): Cue => ({ at: CODES[i], sound: "key", event: `types ${SALE.code}`, gain: -4, pan: 0.05 * i - 0.1 })),
  { at: APPLY, sound: "click", event: "Apply is pressed", pan: 0.15 },
  { at: APPLY, to: APPLY + 7, sound: "sweep", event: "line strikes the old price", gain: 2, pan: -0.2 },
  { at: APPLY + 1, sound: "impact", event: `price snaps to $${SALE.total}`, gain: -7, duck: 2 },
  { at: APPLY + 3, sound: "chime", event: "discount is in the total", gain: -9 },
  { at: NEXT, sound: "click", event: "Continue to payment is pressed", pan: 0.1 },
];

// ---------- Paid ----------

// The payment panel turns on its edge and comes back as the receipt on the beat `done`.
export const payShot = ({ pay, done, lines, paid }: { pay: number; done: number; lines: { wide: Word[][]; tall: Word[][] }; paid: readonly [string, string] }): Pick<Shot, "View" | "cues"> => {
  const PRESS = Math.round(beat(pay));
  const PAID = Math.round(beat(done));
  const View: React.FC<ShotProps> = ({ tint, len }) => {
    const t = useCurrentFrame();
    const L = useLayout();
    const { ref, marks } = useMarks(true, { pay: (r) => r.querySelector(".qs-sim-step>div:last-child>button") });
    const f = flip(t, PAID - 1, 12);
    const s = shake(t, PAID, 18);
    const place = { x: pick(L, 420, X), y: pick(L, 0, 150), rx: 6, rz: -1 };
    const pose = { ...place, z: 0, ry: pick(L, -18, 14) + pick(L, 10, -18) * go(t, -6, 80, SETTLE), scale: pick(L, 1.84, 2.34) };
    const button = (u: number, v: number) => onPlane(pose, PAY.w, PAY.h, marks.pay.x + marks.pay.w * u, marks.pay.y + marks.pay.h * v);
    const near = go(t, PRESS + 1, PAID - PRESS - 9, SETTLE) * (1 - go(t, PAID - 6, 12, SWING));
    const focus = button(0.5, 0.2);
    const since = t - PAID;
    const receipt = { x: pick(L, 420, X), y: pick(L, 60, 330) };
    const calm = go(t, PAID, 70, SETTLE);
    const lens = {
      x: focus.x * near * pick(L, 0.7, 0.35) + s.x,
      y: focus.y * near * pick(L, 0.14, 0.6) + s.y,
      zoom: track(t, 0.9, [[-6, 1, 26], [PAID - 6, 1.1, 8, SWING], [PAID + 2, 1, 40, SETTLE]]) + pick(L, 0.05, 0.06) * near + 0.0006 * t + 0.0012 * Math.min(t, PRESS),
      yaw: track(t, pick(L, 13, -12), [[-6, 0, 34, SETTLE], [PRESS, pick(L, -9, 9), PAID - PRESS, SETTLE], [PAID - 6, pick(L, 7, -7), 14, SWING], [PAID + 8, pick(L, -6, 6), 60, SETTLE]]) + pick(L, -0.1, 0.1) * Math.min(t, PRESS),
      pitch: track(t, -6, [[-6, 2, 34, SETTLE], [PRESS, 6, 26, SETTLE], [PAID - 6, 0, 14, SWING]]),
      roll: 2 * near,
    };
    const check = pop(t, PAID + 1, 20);
    const rise = go(t, PAID + 15, 34, SETTLE);
    const css = `.buy-pay .qs-sim-step>div:last-child>button{scale:${1 - 0.06 * pressed(t, PRESS)}}.buy-pay .qs-spinner{rotate:${(t - PRESS) * 26}deg}`;
    return (
      <Camera lens={lens}>
        <Stage tint={tint} glow={1 + (t >= PAID ? 0.35 : 0) + 0.7 * decay(t, PAID, 36)}>
          {f.first ? (
            <Plane3D {...pose} ry={pose.ry + f.out} w={PAY.w} h={PAY.h} crisp={3} radius={22} shadow card track="pay" fast={t < 8 || t > PAID - 9} sweep={go(t, 6, 30, SETTLE)}>
              <PayPanel inner={ref} paying={t > PRESS + 1} css={css} />
            </Plane3D>
          ) : (
            <Plane3D {...place} {...receipt} y={receipt.y + 8 * Math.sin(since * 0.07)} z={0} ry={f.back + pick(L, -14, 11) + pick(L, 12, -14) * calm} scale={pick(L, 1.8, 2.5)} w={DONE.w} h={DONE.h} crisp={3} radius={22} shadow card track="receipt" fast={since < 8 || t > len - 7} sweep={go(t, PAID + 12, 34, SETTLE)}>
              <DonePanel css={`.buy-done .qs-sim-check{scale:${check}}.buy-done .qs-sim-step p.tabular-nums{opacity:${come(t, PAID + 5, 10)}}`} />
            </Plane3D>
          )}
          <Impact at={PAID} {...receipt} z={-20} size={pick(L, 330, 370)} flat={0} tint={tint} over={-2} />
          {t > PAID + 14 ? <Flyer track="gift" src={ART} at={{ x: receipt.x + pick(L, 0, 20), y: mix(receipt.y, pick(L, -290, -85), rise) + 9 * Math.sin(since * 0.1), z: mix(-60, 130, rise) }} size={pick(L, 130, 165) * mix(0.5, 1, rise)} spin={-300 * (1 - rise) + 34 * Math.sin(since * 0.07)} glow={0.5 * rise} opacity={clamp01(rise * 4)} tint={tint} over={rise < 0.55 ? -200 : 0} /> : null}
          <Cursor3D from={PRESS - 22} to={PRESS + 14} travel={13} clicks={[PRESS]} stops={[{ at: 0, ...button(1.05, 6) }, { at: PRESS - 3, ...button(0.72, 0.62) }]} />
          {t < PAID ? <Headline lines={pick(L, lines.wide, lines.tall)} out={PRESS - 9} tint={tint} size={pick(L, 128, 124)} /> : <Headline mode="slam" size={pick(L, 172, 178)} tint={tint} lines={[[[paid[0], PAID - 1]], [[paid[1], PAID - 1, "accent"]]]} />}
        </Stage>
      </Camera>
    );
  };
  const cues: Cue[] = [
    { at: 6, to: 36, sound: "sweep", event: "light runs over the payment panel", gain: -4 },
    { at: PRESS, sound: "click", event: `Pay $${SALE.total} is pressed`, gain: 1, pan: 0.1 },
    { at: PRESS, to: PAID - 8, sound: "whoosh", event: "camera leans in on the button", pan: "camera", gain: -5 },
    { at: PRESS + 2, to: PAID, sound: "riser", event: "payment is processing", duck: 1.5 },
    { at: PAID - 8, to: PAID + 6, sound: "whoosh", event: "panel turns into the receipt", pan: "receipt", gain: 1 },
    { at: PAID, sound: "chime", event: `"${paid.join(" ")}"`, gain: 1, duck: 3 },
    { at: PAID, sound: "impact", event: "receipt stands", gain: -1, duck: 3 },
    { at: PAID + 12, to: PAID + 46, sound: "sweep", event: "light runs over the receipt", gain: -3 },
    { at: PAID + 15, to: PAID + 45, sound: "swell", event: "diamond rises out of the receipt", gain: -8, pan: "gift" },
  ];
  return { View, cues };
};

export const CHECKOUT: Shot[] = [
  { id: "add", at: 0, join: "in", View: Add, cues: addCues },
  { id: "promo", at: 6, join: "up", View: Promo, cues: promoCues },
  {
    id: "pay",
    at: 13.5,
    join: "left",
    ...payShot({ pay: 4.5, done: 6.5, lines: { wide: [[["Pay", 1], ["on", 3]], [["Stripe.", hit(1), "accent"]]], tall: [[["Pay", 1], ["on", 3], ["Stripe.", hit(1), "accent"]]] }, paid: ["Payment", "complete."] }),
  },
];
