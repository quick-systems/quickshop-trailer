import { sans } from "../core/fonts";
import { pick, useLayout, type Layout } from "../core/layout";
import { accent } from "../core/ui";
import { decay, go, mix, SETTLE, SWING } from "../kit/ease";
import { Plane3D } from "../kit/plane";
import { Halo } from "../kit/stage";
import { Surface } from "../kit/surface";
import type { Scene, SceneProps } from "../kit/world";
import { Giant } from "../parts/Giant";
import type { Cue } from "../Sound";
import { f, Says, useT, type FromOf, type Say } from "./common";

// What it costs: one figure that counts down to nothing and stops, then the two things that belong to it.
// What was there before steps back, or drops out of the frame with the island it stood on.
type Plan = { id: string; at: number; says: readonly Say[]; from: FromOf; zero: number; fee: number; note: readonly number[]; notes: readonly string[]; sweep?: number; drops?: boolean };
const COUNT = [9, 8, 7, 6, 5, 4, 3, 2, 1, 0];

const placeOf = (L: Layout) => pick(L, { x: 360, y: -166, size: 640, low: 184, month: 118, fee: 104, note: 46 }, { x: -35, y: -230, size: 540, low: 106, month: 150, fee: 126, note: 46 });

export const priceScene = ({ id, at, says, from, zero, fee, note, notes, sweep, drops }: Plan): Scene => {
  const T = { zero: f(zero), fee: f(fee), notes: note.map(f), sweep: sweep === undefined ? f(zero) + 4 : f(sweep) };
  const View: React.FC<SceneProps> = ({ len }) => {
    const t = useT();
    const L = useLayout();
    const P = placeOf(L);
    // Slower towards the end, one sharp digit at a time.
    const p = go(Math.floor(t), T.zero - 15, 15, (x) => 1 - (1 - x) ** 1.8);
    const digit = COUNT[Math.min(COUNT.length - 1, Math.floor(p * (COUNT.length - 0.001)))];
    const come = go(t, 4, T.zero - 4);
    const hit = t < T.zero + 1 ? go(t, T.zero - 3, 4, (x) => x) : decay(t, T.zero + 1, 14);
    const gone = go(t, len - 9, 6, (x) => x);
    // The figure ends up where the button of the next scene opens.
    const q = go(t, len - 8, 10, SWING);
    const text = (size: number, top: number, from: number, style: React.CSSProperties, says: string, colour = false) => (
      <Plane3D x={P.x} y={top} z={0} w={1100} h={size * 1.3} opacity={go(t, from, 9, (x) => x) * (1 - gone)} over={30}>
        <div style={{ textAlign: "center", transform: `translateY(${(1 - go(t, from, 11)) * 34}px)` }}>
          <span data-word="" style={{ display: "inline-block", fontFamily: sans, fontSize: size, lineHeight: 1.2, whiteSpace: "nowrap", ...style, ...(colour ? accent : {}) }}>{says}</span>
        </div>
      </Plane3D>
    );
    const start = from(L);
    const month = P.low;
    return (
      <>
        <Surface steps={[{ at: -99, ...start }]} move={drops ? { y: 1700 * go(t, 0, 9, (x) => x ** 1.6) } : { z: -700 * go(t, 0, 7, (x) => x * x) }} opacity={drops ? 1 - go(t, 9, 1) : 1 - go(t, 0, 4, (x) => x)} track="gone" over={400} fast />
        <Halo x={P.x} y={P.y} size={700} strength={(0.2 + 0.3 * hit) * go(t, 0, 8, (x) => x) * (1 - q)} />
        <Giant text={`$${digit}`} size={P.size} x={mix(P.x, pick(L, 0, -35), q)} y={mix(P.y, 0, q)} z={-2600 * (1 - come) + 90 * hit} scale={1 - 0.75 * q} rx={16 * (1 - come)} ry={-34 * (1 - come) - 13 + 20 * go(t, T.zero, len, SETTLE)} depth={P.size * 0.22} opacity={go(t, 4, 4) * (1 - go(t, len - 3, 4, (x) => x))} sweep={go(t, T.sweep, 32, SETTLE)} track="figure" />
        {text(P.month, month, T.zero + 1, { fontWeight: 700, letterSpacing: "-0.045em", color: "#fff" }, "a month")}
        {text(P.fee, month + P.month * 0.62 + P.fee * 0.72, T.fee, { fontWeight: 700, letterSpacing: "-0.045em" }, "5% per sale", true)}
        {notes.map((n, i) => (
          <div key={n} style={{ display: "contents" }}>{text(P.note, month + P.month * 0.62 + P.fee * 1.5 + P.note * (0.9 + i * 1.32), T.notes[i], { fontWeight: 550, letterSpacing: "-0.03em", color: "rgba(255,255,255,0.86)" }, n)}</div>
        ))}
        {/* The words are gone before the figure sets off, which on a wide frame crosses the place they stood. */}
        <Says says={says} len={len - 5} />
      </>
    );
  };
  return {
    id,
    at,
    tail: 6,
    View,
    moves: (len) => ({
      yaw: [[0, -6, 14, SWING], [T.zero, 5, len - T.zero, SETTLE]],
      pitch: [[0, 4, 12, SWING], [T.zero - 4, -1, 20, SETTLE]],
      zoom: [[0, 1, 10, SWING], [T.zero - 2, 1.035, 5, SWING], [T.zero + 4, 1, 26, SETTLE], [T.fee, 1.03, Math.max(12, len - T.fee), SETTLE]],
      x: [[0, 0, 10, SWING]],
      y: [[0, 0, 10, SWING]],
    }),
    cues: (): Cue[] => [
      ...[0, 4, 8, 12].map((d): Cue => ({ at: T.zero - 15 + d, sound: "tick", event: "the price counts down", gain: -1 })),
      { at: T.zero, sound: "thud", event: "$0 a month stands", gain: 0, duck: 1.5 },
      { at: T.sweep, to: T.sweep + 30, sound: "sweep", event: "light runs over it", gain: -4 },
      { at: T.fee, sound: "tick", event: "5% per sale", gain: 0 },
    ],
  };
};
