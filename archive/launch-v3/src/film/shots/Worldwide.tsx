import { AbsoluteFill, useCurrentFrame } from "remotion";
import { FontAwesomeIcon } from "@/../node_modules/@fortawesome/react-fontawesome";
import { faCircleCheck } from "@/../node_modules/@fortawesome/free-solid-svg-icons";
import { pick, useLayout } from "../core/layout";
import { Viewport } from "../core/viewport";
import { Camera, FOCAL } from "../kit/camera";
import { clamp01, decay, go, mix, SETTLE, SWING, track } from "../kit/ease";
import { Plane3D } from "../kit/plane";
import { Headline, type Shot, type ShotProps } from "../kit/reel";
import { Stage } from "../kit/stage";
import { KineticText } from "../kit/text";
import { beat, hit } from "../kit/time";
import { LOCALE, LocaleCard, MARKETS } from "../parts/LocaleCard";
import type { Cue } from "../Sound";

// One card on a wheel: every beat brings up the same product in the next language and currency, while payment methods circle it.
const TURN = 8;
const turnAt = (k: number) => hit(k) - 3;
// Labels of lib/payment-methods.js. Which of them players see is up to the seller's own Stripe account, and the shot says so.
const METHODS = [
  { label: "Cards", w: 122 },
  { label: "Apple Pay", w: 164 },
  { label: "BLIK", w: 112 },
  { label: "PayPal", w: 134 },
  { label: "iDEAL", w: 122 },
];
const CHIP = { h: 52, gap: 11 };

// The methods run around a flat loop under the card: the near row passes one way, the far row the other, always a chip and a gap apart.
const LOOP = METHODS.reduce((sum, m) => sum + m.w + CHIP.gap, 0);
const STARTS = METHODS.map((m, i) => METHODS.slice(0, i).reduce((sum, n) => sum + n.w + CHIP.gap, 0) + m.w / 2);
const loopAt = (distance: number, r: number) => {
  const turn = Math.PI * r;
  const side = (LOOP - 2 * turn) / 2;
  const d = ((distance % LOOP) + LOOP) % LOOP;
  if (d < side) return { x: d - side / 2, y: r };
  if (d < side + turn) return { x: side / 2 + r * Math.sin((d - side) / r), y: r * Math.cos((d - side) / r) };
  if (d < 2 * side + turn) return { x: side / 2 - (d - side - turn), y: -r };
  return { x: -side / 2 - r * Math.sin((d - 2 * side - turn) / r), y: -r * Math.cos((d - 2 * side - turn) / r) };
};
const SUB = 6;

const Chip: React.FC<{ label: string; w: number }> = ({ label, w }) => (
  <Viewport width={w} height={CHIP.h}>
    <span className="flex items-center justify-center whitespace-nowrap rounded-full font-bold text-emerald-100" style={{ width: w, height: CHIP.h, gap: 9, fontSize: 22, background: "#0c231c", boxShadow: "inset 0 0 0 1.5px rgba(52,211,153,0.42)" }}>
      <FontAwesomeIcon icon={faCircleCheck} className="text-emerald-400" style={{ fontSize: 17 }} />
      {label}
    </span>
  </Viewport>
);

const View: React.FC<ShotProps> = ({ tint, len }) => {
  const t = useCurrentFrame();
  const L = useLayout();
  const now = Math.max(0, MARKETS.filter((_, k) => !k || t >= turnAt(k)).length - 1);
  const p = now ? go(t, turnAt(now), TURN, SWING) : 1;
  const moving = p < 1;
  const card = { x: pick(L, 400, -35), y: pick(L, -62, 18), scale: pick(L, 2.25, 2.2) };
  const depth = (LOCALE.h * card.scale) / 2;
  // The wheel backs away while it turns, so its edge stays clear of the text above.
  const back = pick(L, 320, 600) * Math.sin(Math.PI * p);
  // A face of the wheel: `a` is how far it has turned past the front.
  const face = (a: number) => ({ ...card, rx: a, y: card.y - Math.sin((a * Math.PI) / 180) * depth, z: (Math.cos((a * Math.PI) / 180) - 1) * depth - back });
  const beatKick = MARKETS.reduce((v, _, k) => v + (k ? decay(t, turnAt(k) + TURN - 2, 8) : 0), 0);
  const ring = pick(L, { x: 400, y: 374, r: 28, scale: 1.74 }, { x: -20, y: 456, r: 28.5, scale: 1.9 });
  const lens = {
    zoom: track(t, 0.86, [[-6, 1, 28], [hit(5), 1.05, 60, SETTLE], [hit(9), 0.99, 40, SETTLE]]) + 0.012 * beatKick,
    yaw: track(t, pick(L, 20, -18), [[-6, pick(L, 12, 9), 34, SETTLE], [hit(3), pick(L, -4, -10), 60, SETTLE], [hit(7), pick(L, 11, 9), 60, SETTLE]]),
    pitch: track(t, -8, [[-6, 5, 34, SETTLE], [hit(5), 1, 60, SETTLE]]),
  };
  const subSize = pick(L, 44, 50);
  const subTop = pick(L, L.H / 2 + 74, L.top + 2 * 124 * 1.02 + 26);
  return (
    <Camera lens={lens}>
      <Stage tint={tint} glow={1 + 0.14 * beatKick}>
        {moving ? (
          <Plane3D {...face(90 * p)} opacity={clamp01((0.9 - p) / 0.14)} w={LOCALE.w} h={LOCALE.h} crisp={3} radius={20} shadow card track="old" fast>
            <LocaleCard market={MARKETS[now - 1]} />
          </Plane3D>
        ) : null}
        <Plane3D {...face(-90 * (1 - p))} w={LOCALE.w} h={LOCALE.h} crisp={3} radius={20} shadow card track="card" fast={moving || t < 8 || t > len - 7} sweep={go(t, hit(9) + 4, 34, SETTLE)}>
          <LocaleCard market={MARKETS[now]} />
        </Plane3D>
        {METHODS.map(({ label, w }, i) => {
          const from = hit(1) + i * 5;
          const show = go(t, from, 18);
          if (show <= 0) return null;
          const on = loopAt(STARTS[i] + t * 2.2, ring.r);
          const near = on.y / ring.r;
          // The near row rises from below, the far row drops out from behind the card, so no two chips cross.
          const rise = loopAt(STARTS[i] + from * 2.2, ring.r).y > 0 ? 240 : -170;
          const z = 70 * near;
          // Kept in its place of the frame, whatever the depth does to it.
          const k = (FOCAL - z) / FOCAL;
          return (
            <Plane3D key={label} x={(ring.x + on.x * ring.scale) * k} y={(ring.y + on.y * ring.scale + (1 - show) * rise) * k} z={z} ry={-lens.yaw * 0.6} scale={ring.scale} opacity={clamp01(show * 2) * mix(0.78, 1, (near + 1) / 2)} w={w} h={CHIP.h} crisp={3} radius={26} track={`method${i}`}>
              <Chip label={label} w={w} />
            </Plane3D>
          );
        })}
        <Headline lines={[[["Sell", 1]], [["worldwide.", hit(0.6), "accent"]]]} tint={tint} size={pick(L, 128, 124)} y={pick(L, L.H / 2 - 205, L.top)} />
        <AbsoluteFill style={{ zIndex: 8000, opacity: 0.86 }}>
          <KineticText style={{ position: "absolute", left: L.left, top: subTop, fontWeight: 600 }} size={subSize} tint={tint} out={hit(SUB) - 6} lines={[[["19", hit(1.5)], ["languages.", hit(1.5) + 2], ["13", hit(2.5)], ["currencies.", hit(2.5) + 2]]]} />
          {t >= hit(SUB) ? <KineticText style={{ position: "absolute", left: L.left, top: subTop, fontWeight: 600 }} size={pick(L, 40, 44)} tint={tint} lines={[[["Every", hit(SUB)], ["method", hit(SUB) + 1], ["your", hit(SUB) + 2], ["Stripe", hit(SUB) + 3], ["account", hit(SUB) + 4], ["offers.", hit(SUB) + 5]]]} /> : null}
        </AbsoluteFill>
      </Stage>
    </Camera>
  );
};

const cues: Cue[] = [
  ...MARKETS.slice(1).flatMap((m, i): Cue[] => [
    { at: turnAt(i + 1), to: turnAt(i + 1) + TURN, sound: "whoosh", event: `card turns to ${m.currency}`, pan: i % 2 ? -0.15 : 0.2, gain: -8 },
    { at: Math.round(beat(i + 1)), sound: i % 4 === 3 ? "thud" : "toggle", event: `${m.label}, ${m.currency}`, gain: i % 4 === 3 ? -8 : -3, pan: i % 2 ? 0.2 : -0.1 },
  ]),
  ...METHODS.map(({ label }, i): Cue => ({ at: hit(1) + i * 5 + 3, sound: "pop", event: `${label} joins the ring`, gain: -11, pan: 0.4 * Math.cos(i * 0.8) })),
  { at: hit(9) + 4, to: hit(9) + 38, sound: "sweep", event: "light runs over the card", gain: -3 },
];

export const WORLDWIDE: Shot[] = [{ id: "worldwide", at: 0, join: "in", View, cues }];
