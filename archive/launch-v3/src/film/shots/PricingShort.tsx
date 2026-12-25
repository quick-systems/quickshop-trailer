import { useCurrentFrame } from "remotion";
import type { Tint } from "../core/ui";
import { Camera } from "../kit/camera";
import { clamp01, come, decay, go, mix, SETTLE, SWING, track } from "../kit/ease";
import { Plane3D } from "../kit/plane";
import { Headline, type Shot, type ShotProps } from "../kit/reel";
import { Impact, Stage } from "../kit/stage";
import { KineticText, type Word } from "../kit/text";
import { beat, hit } from "../kit/time";
import { Drum, Giant } from "../parts/Giant";
import { PLAN, PlanCard, type PlanIndex } from "../parts/Plans";
import type { Cue } from "../Sound";

// The pricing short, 9:16: a counter wheel that lands on zero, one card for every plan, fees the camera falls through,
// and the three offers on a carousel.
export const GREEN: Tint = { a: "#0b5c3a", b: "#34d399" };
const X = -35;
const S = 850 / PLAN.full.w;

// ---------- "Open a store for $0." ----------

const ZERO = hit(2);
const SPIN = hit(0.5);
const WHEEL = 146;
const Hook: React.FC<ShotProps> = ({ len, tint = GREEN }) => {
  const t = useCurrentFrame();
  // $0 stands from the first frame, then the wheel goes round once and lands on it again.
  const value = mix(-10, 0, go(t, SPIN, ZERO - SPIN, SWING));
  const dive = go(t, len - 13, 16, SWING);
  const lens = {
    x: mix(0, WHEEL, dive),
    y: mix(0, 235, dive),
    zoom: track(t, 0.92, [[-8, 1, 40, SETTLE], [ZERO, 1.05, 26]]) * (1 + 0.5 * dive),
    yaw: track(t, -17, [[-8, 9, ZERO + 16, SETTLE], [ZERO + 4, -5, 34, SETTLE]]),
    pitch: track(t, 7, [[-8, -4, ZERO + 16, SETTLE], [ZERO + 4, 2, 34, SETTLE]]),
  };
  const land = decay(t, ZERO, 14);
  return (
    <Camera lens={lens}>
      <Stage tint={tint} glow={1.1 + 0.8 * land}>
        <Giant text="$" x={-292} y={222} z={40 * land} ry={-6} size={520} tint={tint} depth={110} track="dollar" />
        <Drum value={value} alone={Math.max(1 - go(t, SPIN, 5), go(t, ZERO - 9, 8, SETTLE))} x={WHEEL} y={235} z={60 * land} size={720} tint={tint} track="drum" />
        <Impact at={ZERO} x={WHEEL} y={530} z={40} size={330} tint={tint} over={-1} />
        <Headline lines={[[["Open", -1], ["a", -1], ["store", -1]], [["for", -1], ["$0.", -1, "accent"]]]} size={142} out={len - 12} tint={tint} />
      </Stage>
    </Camera>
  );
};
const hookCues = (len: number): Cue[] => [
  { at: 0, sound: "impact", event: "$0 is there", gain: -7, duck: 1.5 },
  ...[7, 10, 12, 14, 16, 19].map((at, i): Cue => ({ at, sound: "tick", event: "a digit passes", gain: 5 - i * 0.6, pan: 0.15 })),
  { at: Math.round(beat(2)), sound: "chime", event: "the wheel lands on 0", duck: 2 },
  { at: Math.round(beat(2)), sound: "sub", event: "$0 stands", gain: -4 },
  { at: len - 13, to: len + 3, sound: "whoosh", event: "camera falls through the zero", pan: "camera" },
];

// It stands at the same place in every shot that shows a platform fee.
const Terms: React.FC<{ tint: Tint }> = ({ tint }) => (
  <div style={{ position: "absolute", left: 70, top: 548, zIndex: 8000, opacity: 0.85 }}>
    <KineticText lines={[["Stripe", "processing", "fees", "are", "separate."].map((w) => [w, -1] as const)]} size={48} tint={tint} style={{ fontWeight: 500, letterSpacing: "-0.02em" }} />
  </div>
);

// ---------- One plan card: Free turns its page to the list, Pro and Network keep two lines under the fee ----------

type CardPlan = { plan: PlanIndex; lines: readonly (readonly Word[])[]; more?: readonly (readonly Word[])[]; from: "front" | "side" | "above"; size?: number };
const PAGE = PLAN.full.h;
const TURN = hit(3);
const DROP = hit(1);

const cardShot = ({ plan, lines, more, from, size }: CardPlan): Pick<Shot, "View" | "cues"> => {
  // The frame each line of the list lands on.
  const land = plan ? [hit(1.25), hit(1.75)] : [0, 1, 2].map((i) => TURN + 4 + i * 3);
  const name = ["Free", "Pro", "Network"][plan];
  const View: React.FC<ShotProps> = ({ tint = GREEN }) => {
    const t = useCurrentFrame();
    const p = go(t, -6, 22);
    const page = plan ? 0 : go(t, TURN - 4, 16, SWING);
    const side = from === "side" ? -1 : 1;
    const mid = plan ? hit(1.75) : TURN;
    const fell = decay(t, DROP + 10, 14) * (plan ? 1 : 0);
    const lens = {
      y: 8 * Math.sin(t * 0.05),
      zoom: track(t, 0.9, [[-6, 1, 24], [mid, 1.035, 40, SETTLE]]) + 0.0005 * t,
      yaw: track(t, 15 * side, [[-6, 6 * side, 30, SETTLE], [mid - 6, -7 * side, 44, SETTLE]]) - 0.04 * side * t,
      pitch: track(t, from === "above" ? 16 : -6, [[-6, 4, 30, SETTLE], [mid - 4, -4, 44, SETTLE]]),
    };
    const list = land
      .map((at, i) => {
        const q = come(t, at, 12);
        return `.qs-price-card>ul:last-of-type>li:nth-child(${i + (plan === 1 ? 2 : 1)}){opacity:${clamp01(q * 1.5)};translate:${(1 - q) * 36}px 0}`;
      })
      .join("");
    return (
      <Camera lens={lens}>
        <Stage tint={tint} glow={1 + 0.3 * decay(t, TURN, 24) * (plan ? 0 : 1) + 0.6 * fell}>
          <Plane3D
            x={X + (from === "side" ? 1000 * (1 - p) : 0)}
            y={134}
            z={{ front: -1500, side: -300, above: -1100 }[from] * (1 - p) + 40 * fell}
            ry={from === "side" ? 84 * (1 - p) - 5 : from === "front" ? 5 : -4}
            rx={from === "above" ? -64 * (1 - p) + 3 : 3}
            scale={S}
            w={PLAN.full.w}
            h={PAGE}
            crisp={3}
            radius={22}
            shadow
            opacity={clamp01(p * 3)}
            track="card"
            card
            fast={p < 0.99 || (page > 0 && page < 1)}
            sweep={go(t, 8, 28, SETTLE)}
          >
            <div style={{ position: "absolute", inset: 0, overflow: "hidden", borderRadius: 22, background: "#101014" }}>
              <div style={{ transform: `translateY(${-PAGE * page}px)` }}>
                <PlanCard plan={plan} kind="full" extra={list} />
              </div>
            </div>
            {plan === 2 ? <div style={{ position: "absolute", inset: 0, borderRadius: 22, opacity: go(t, DROP + 8, 10), boxShadow: `inset 0 0 0 2px ${tint.b}, 0 0 50px color-mix(in srgb, ${tint.b} 55%, transparent)` }} /> : null}
          </Plane3D>
          <Headline lines={lines} size={size} out={more ? TURN - 9 : undefined} tint={tint} />
          {more && t > TURN - 4 ? <Headline lines={more} size={size} tint={tint} /> : null}
          <Terms tint={tint} />
        </Stage>
      </Camera>
    );
  };
  return {
    View,
    cues: [
      { at: 0, sound: "thud", event: `${name} stands`, gain: -3 },
      { at: 8, to: 36, sound: "sweep", event: "light runs over the card", gain: 1 },
      ...(plan ? [] : [{ at: TURN - 4, to: TURN + 16, sound: "whoosh", event: `${name}: the card turns to its list`, gain: -5, pan: 0 } as Cue]),
      ...land.map((at, i): Cue => ({ at: at + 2, sound: "tick", event: `line ${i + 1} lands`, gain: 5 - i, pan: -0.15 + 0.1 * i })),
    ],
  };
};

// ---------- Fees as objects: the camera falls from one to the next ----------

const FALL = [0, 1.5, 3];
const GAP = 2400;
const RATES = [
  { plan: "Free", value: 5 },
  { plan: "Pro", value: 1.5 },
  { plan: "Network", value: 0 },
];
const Fees: React.FC<ShotProps> = ({ tint = GREEN }) => {
  const t = useCurrentFrame();
  const last = Math.round(beat(FALL[2]));
  const z = track(t, 0, [[hit(FALL[1]) - 6, -GAP, 13, SWING], [hit(FALL[2]) - 6, -GAP * 2, 13, SWING]]);
  const lens = {
    z,
    zoom: track(t, 0.94, [[-6, 1, 24], [last, 1.06, 50, SETTLE]]) + 0.0006 * t,
    yaw: track(t, -13, [[-6, 6, 26, SETTLE], [hit(FALL[1]) - 6, -7, 30, SETTLE], [hit(FALL[2]) - 6, 7, 26, SETTLE], [last + 8, -4, 50, SETTLE]]),
    pitch: track(t, 5, [[-6, -2, 26, SETTLE], [hit(FALL[2]), 4, 40, SETTLE]]),
  };
  return (
    <Camera lens={lens}>
      <Stage tint={tint} glow={1 + 0.9 * decay(t, last, 26)}>
        {RATES.map((r, i) => {
          const at = hit(FALL[i]);
          if (t < (i ? at - 2 : -99) || (i < 2 && t > hit(FALL[i + 1]) + 6)) return null;
          const size = i === 1 ? 372 : 560;
          return (
            <div key={r.plan}>
              <Plane3D x={X} y={150} z={-GAP * i} w={1000} h={size} opacity={i ? clamp01((t - at + 2) / 4) : 1} scale={1 + 0.04 * decay(t, at + 6, 10)} track={`fee${i}`}>
                <div style={{ textAlign: "center", fontFamily: "Geist", fontWeight: 800, fontSize: size, lineHeight: 1, letterSpacing: "-0.025em", color: i === 2 ? "#d3ffe9" : "#ffffff", filter: `drop-shadow(0 0 ${i === 2 ? 50 : 30}px color-mix(in srgb, ${tint.b} ${i === 2 ? 80 : 50}%, transparent))` }}>
                  {r.value}%
                </div>
              </Plane3D>
              <Plane3D x={X} y={480} z={-GAP * i + 60} w={900} h={110} opacity={i ? clamp01((t - at + 2) / 4) : 1}>
                <KineticText lines={[[["on", i ? at - 3 : -1], [r.plan, i ? at - 1 : -1, "accent"]]]} size={92} align="center" tint={tint} />
              </Plane3D>
            </div>
          );
        })}
        <Impact at={last} x={X} y={400} z={-GAP * 2 - 40} size={420} tint={tint} over={-1} />
        <Headline
          lines={[[["Platform", 0], ["fee", 2]], [["per", 4], ["sale.", 6, "accent"]]]}
          size={132}
          tint={tint}
        />
        <Terms tint={tint} />
      </Stage>
    </Camera>
  );
};
const feeCues: Cue[] = [
  ...FALL.slice(1).map((n, i): Cue => ({ at: hit(n) - 6, to: hit(n) + 8, sound: "whoosh", event: `camera falls to ${RATES[i + 1].value}%`, pan: "camera", gain: 1 })),
  ...FALL.flatMap((n, i): Cue[] => [
    { at: Math.round(beat(n)), sound: "thud", event: `${RATES[i].value}% stands`, gain: -3 },
  ]),
  { at: Math.round(beat(FALL[2])), sound: "impact", event: "0% platform fee", gain: -5, duck: 3 },
  { at: Math.round(beat(FALL[2])) + 3, sound: "chime", event: "0% lights up", gain: -2 },
];

// ---------- The three offers on a carousel; it stops at the one to start with ----------

const TURNS = [1, 2.25, 3.5];
const PICK = 4.5;
const RING = 560;
const NEAR = 2.42;
const Offers: React.FC<ShotProps> = ({ tint = GREEN }) => {
  const t = useCurrentFrame();
  const spin = track(t, 0.42, [[-6, 0, 24, SETTLE], ...TURNS.map((n, i) => [hit(n) - 5, -(i + 1), 11, SWING] as const)]) - 0.0006 * t;
  const on = Math.round(beat(PICK));
  const close = go(t, hit(4), 30, SETTLE);
  const lens = {
    y: mix(0, 30, close),
    zoom: track(t, 0.86, [[-6, 1, 26], [hit(4), 1.02, 40, SETTLE]]) + 0.0004 * t,
    pitch: track(t, 14, [[-6, 6, 30, SETTLE], [hit(3), 1, 40, SETTLE]]),
    yaw: 3 * Math.sin(t * 0.05),
  };
  return (
    <Camera lens={lens}>
      <Stage tint={tint} glow={1 + 1.1 * decay(t, on, 22)}>
        {([0, 1, 2] as PlanIndex[]).map((plan) => {
          const a = (plan + spin) * 120;
          const c = Math.cos((a * Math.PI) / 180);
          // A card shows its back to the lens beyond this angle.
          if (c < 0.27) return null;
          const front = c > 0.99;
          return (
            <Plane3D key={plan} x={X + 40 * close + RING * Math.sin((a * Math.PI) / 180)} y={136 + 6 * Math.sin(t * 0.07)} z={RING * (c - 1) + (plan === 0 ? 60 * decay(t, on, 20) : 0)} ry={a} scale={NEAR} w={PLAN.offer.w} h={PLAN.offer.h} crisp={3} radius={22} shadow opacity={clamp01((c - 0.27) * 7)} track={`offer${plan}`} card fast={!front} sweep={plan === 0 ? go(t, on + 6, 26, SETTLE) : undefined}>
              <PlanCard plan={plan} kind="offer" ring={plan === 0 ? go(t, on, 12) : 0} tint={tint.b} />
            </Plane3D>
          );
        })}
        <Plane3D x={X} y={126} z={-80} w={1900} h={1900} opacity={0.6 * decay(t, on, 24)}>
          <div style={{ width: "100%", height: "100%", background: `radial-gradient(closest-side, #ffffff, ${tint.b} 26%, transparent)` }} />
        </Plane3D>
        <Terms tint={tint} />
        <Headline lines={[[["Start", 1], ["free.", 3, "accent"]], [["Grow", hit(1)], ["into", hit(1) + 2], ["more.", hit(1) + 4]]]} size={118} tint={tint} />
      </Stage>
    </Camera>
  );
};
const offerCues: Cue[] = [
  ...TURNS.flatMap((n, i): Cue[] => [
    { at: hit(n) - 5, to: hit(n) + 9, sound: "whoosh", event: "carousel turns", gain: -1, pan: i % 2 ? 0.3 : -0.3 },
    { at: Math.round(beat(n)), sound: "thud", event: `${["Pro", "Network", "Free"][i]} faces the lens`, gain: -5 },
  ]),
  { at: Math.round(beat(PICK)), sound: "chime", event: "Free lights up", gain: -3, duck: 2 },
  { at: Math.round(beat(PICK)), sound: "sub", event: "Free steps forward", gain: -5 },
];

export const PRICING_SHORT: Shot[] = [
  { id: "zero", at: 0, tint: GREEN, View: Hook, cues: hookCues },
  { id: "free", at: 4, join: "in", tint: GREEN, ...cardShot({ plan: 0, from: "front", size: 108, lines: [[["Everything", 1], ["for", 3]], [["your", hit(0.75)], ["first", hit(0.75) + 2], ["store.", hit(0.75) + 4, "accent"]]], more: [[["Delivery.", hit(3)], ["Codes.", hit(3) + 3]], [["Themes.", hit(3) + 6, "accent"]]] }) },
  { id: "pro", at: 10, join: "left", tint: GREEN, ...cardShot({ plan: 1, from: "side", size: 128, lines: [[["Growing?", 1]], [["Go", hit(0.75)], ["Pro.", hit(0.75) + 2, "accent"]]] }) },
  { id: "network", at: 14.5, join: "down", tint: GREEN, ...cardShot({ plan: 2, from: "above", size: 112, lines: [[["Whole", 1], ["network?", 3]], [["Go", hit(0.75)], ["Network.", hit(0.75) + 2, "accent"]]] }) },
  { id: "fees", at: 19, join: "in", tint: GREEN, View: Fees, cues: feeCues },
  { id: "offers", at: 24.5, join: "right", tint: GREEN, View: Offers, cues: offerCues },
];
