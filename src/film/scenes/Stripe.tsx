import { fill, heroOf } from "../core/hero";
import { pick, useLayout, type Layout } from "../core/layout";
import { FOCAL, type Pose } from "../kit/camera";
import { clamp01, decay, go, SETTLE, SWING } from "../kit/ease";
import { Edge } from "../kit/plane";
import { Shade } from "../kit/stage";
import { Surface } from "../kit/surface";
import type { Scene, SceneProps } from "../kit/world";
import { MONEY, moneyFace, PAID, paidFace, PAYMENTS, sumOf } from "../parts/Money";
import type { Cue } from "../Sound";
import { f, nudge, restOf, Says, swing, useT, type From, type FromOf, type Say } from "./common";

// The payments of the day come into the owner's Stripe account. Each one flies in past the lens and lands on the beat, one step closer than the last, and the sum over them counts up.
type Plan = { id: string; at: number; says: readonly Say[]; from: FromOf; rows: readonly number[]; end?: number };
const COUNT = 15;
const panelOf = (L: Layout): { scale: number; pose: Pose } => ({ scale: fill(L, MONEY.w), pose: { ...restOf(L), y: pick(L, -238, -112), z: 0, rx: 4 } });
// Where the cards lie: their middle on the frame, in px from the middle of it, and how far they stand out.
const stairOf = (L: Layout, i: number): Pose => {
  const z = 40 + 120 * i;
  const y = pick(L, [54, 212, 381], [174, 324, 484])[i];
  return { ...restOf(L), x: heroOf(L).x * (1 - z / FOCAL), y: y * (1 - z / FOCAL), z, rx: -7, ry: pick(L, -5, -4) };
};
export const moneyLeft = (L: Layout): From => ({ face: moneyFace(panelOf(L).scale, { total: () => sumOf(PAYMENTS.length), big: 0 }), pose: panelOf(L).pose });

export const stripeScene = ({ id, at, says, from, rows, end }: Plan): Scene => {
  const lands = rows.map(f);
  const last = end === undefined ? undefined : f(end);
  const total = (t: number) => PAYMENTS.reduce((s, p, i) => s + p.price * go(t, lands[i], COUNT, SETTLE), 0);
  const View: React.FC<SceneProps> = ({ len }) => {
    const t = useT();
    const L = useLayout();
    const { scale, pose: rest } = panelOf(L);
    const glow = Math.max(...lands.map((l) => decay(t, l + 1, 26)), last === undefined ? 0 : go(t, last - 5, 6, SWING) * (1 - go(t, last + 10, 24, SETTLE)));
    const kick = lands.reduce((v, l) => v + nudge(t, l + 1, 2, 15), 0);
    const calm = 1 - go(t, len - 10, 10, SWING);
    const sway: Pose = { y: 6 * Math.sin(t * 0.07) * calm, z: -110 * kick, rx: 7 * kick, ry: swing(t, len, 7) };
    const face = moneyFace(scale, { total, big: glow });
    const small = pick(L, 2.34, 2.24);
    return (
      <>
        <Surface steps={[{ at: -99, ...from(L) }, { at: 0, frames: 14, face, pose: rest }]} move={sway} shadow card fast={t < 14} sweep={last === undefined ? go(t, lands[2] + 6, 30, SETTLE) : go(t, last - 2, 30, SETTLE)} track="money" />
        {PAYMENTS.map((p, i) => {
          const l = lands[i];
          if (t < l - 15) return null;
          const to = stairOf(L, i);
          const come = go(t, l - 15, 15, (x) => (x < 0.6 ? 0.55 * (x / 0.6) ** 1.6 : 1 - 0.45 * ((1 - x) / 0.4) ** 0.8));
          // Every new one shakes those under it, and all of them drop out of the frame at the end.
          const push = lands.reduce((v, a, j) => (j > i ? v + nudge(t, a + 1, 2, 14) : v), 0);
          const out = go(t, len - 10 + i * 1.5, 9, (x) => x ** 2);
          const way = i % 2 ? -1 : 1;
          const pose: Pose = {
            ...to,
            x: (to.x ?? 0) + way * 330 * (1 - come),
            y: (to.y ?? 0) + 430 * (1 - come) + 14 * push + 5 * Math.sin(t * 0.08 - i) * calm + 1100 * out,
            z: (to.z ?? 0) + 1180 * (1 - come) - 46 * push - 20 * Math.sin((t - l) * 0.7) * decay(t, l, 12),
            rx: (to.rx ?? 0) - 58 * (1 - come) + 5 * push + 50 * out,
            ry: (to.ry ?? 0) + way * 42 * (1 - come) + swing(t, len, 5),
            rz: way * 12 * (1 - come),
          };
          const lit = t < l ? 0.5 : 0.25 + 0.75 * decay(t, l, 40);
          return (
            <div key={p.id} style={{ display: "contents" }}>
              <Edge pose={pose} w={PAID.w * small} h={PAID.h * small} radius={19 * small} depth={20} colour="#0b3b2b" opacity={clamp01(come * 5)} />
              <Surface steps={[{ at: -99, face: paidFace(small, i, lit), pose }]} opacity={clamp01(come * 5)} shadow soft={come >= 1 ? 0 : undefined} card={come >= 1 && out <= 0} fast={come < 1 || out > 0} mirror={i === 2 || t < lands[i + 1] - 4 ? come * (1 - out) * 0.8 : 0} track={`pay${i}`} over={40 + 40 * i} />
            </div>
          );
        })}
        <Shade on={0.8 * go(t, 4, 10) * (1 - go(t, len - 10, 10))} />
        <Says says={says} len={len} />
      </>
    );
  };
  return {
    id,
    at,
    View,
    moves: (len) => ({
      open: [[0, 44, 8], [len - 8, 26, 8]],
      yaw: [[0, 12, 16, SWING], ...lands.map((l, i) => [l - 10, i % 2 ? 10 : -10, 26, SWING] as const), ...(last ? [[last - 8, 3, 22, SWING] as const] : []), [len - 12, 0, 12, SWING]],
      pitch: [[0, -5, 16, SWING], ...lands.map((l, i) => [l - 10, i % 2 ? -3 : 6, 26, SWING] as const), [len - 12, 0, 12, SWING]],
      zoom: [[0, 1, 12, SWING], [12, 1.04, lands[2] - 14, SETTLE], [lands[2] + 4, 1.0, 20, SETTLE], ...(last ? ([[last - 6, 1.05, 12, SWING], [last + 14, 1.02, Math.max(12, len - last - 26), SETTLE]] as const) : []), [len - 12, 1, 12, SWING]],
      y: [[0, 0, 14, SWING]],
      glow: [[0, 0.8, 14], ...lands.flatMap((l) => [[l - 1, 1.3, 3], [l + 3, 0.8, 20]] as const)],
    }),
    cues: (): Cue[] => [
      { at: 1, to: 13, sound: "whoosh", event: "it becomes the account", gain: -8 },
      ...lands.flatMap((l, i): Cue[] => [
        { at: l - 15, to: l, sound: "whoosh", event: `payment ${i + 1} flies in past the lens`, gain: -6, pan: `pay${i}` },
        { at: l, sound: "thud", event: "it lands", gain: -2 },
        { at: l, sound: "chime", event: `payment ${i + 1} is in`, gain: -4 + i, duck: 1.5, pan: 0.1 },
        ...[4, 8, 12].map((d): Cue => ({ at: l + d, sound: "tick", event: "the sum counts up", gain: -5 })),
      ]),
      ...(last ? [{ at: last, to: last + 28, sound: "sweep", event: "light runs over the sum", gain: -4 } as Cue] : []),
    ],
  };
};
