import { fill } from "../core/hero";
import { pick, useLayout, type Layout } from "../core/layout";
import { decay, go, SETTLE, SWING } from "../kit/ease";
import { Sheets, Surface, type Part } from "../kit/surface";
import type { Scene, SceneProps } from "../kit/world";
import { MONEY, moneyFace, PAYMENTS, sumOf } from "../parts/Money";
import type { Cue } from "../Sound";
import { f, nudge, restOf, Says, swing, useT, type From, type FromOf, type Say } from "./common";

// The payments of the day come into the owner's Stripe account, and the sum counts up with each of them.
type Plan = { id: string; at: number; says: readonly Say[]; from: FromOf; rows: readonly number[]; end?: number };
const COUNT = 15;
const faceOf = (L: Layout, total: (t: number) => number, lit: readonly number[], big: number) => moneyFace(fill(L, MONEY.w) * pick(L, 1.05, 1), { total, lit, big });
export const moneyLeft = (L: Layout): From => ({ face: faceOf(L, () => sumOf(PAYMENTS.length), [0, 0, 0], 0), pose: restOf(L) });

export const stripeScene = ({ id, at, says, from, rows, end }: Plan): Scene => {
  const lands = rows.map(f);
  const last = end === undefined ? undefined : f(end);
  const total = (t: number) => PAYMENTS.reduce((s, p, i) => s + p.price * go(t, lands[i], COUNT, SETTLE), 0);
  const View: React.FC<SceneProps> = ({ len }) => {
    const t = useT();
    const L = useLayout();
    const rest = restOf(L);
    const big = last === undefined ? 0 : go(t, last - 5, 6, SWING) * (1 - go(t, last + 10, 24, SETTLE));
    const face = faceOf(L, total, lands.map((l) => (t < l + 2 ? go(t, l - 3, 5, (x) => x) : decay(t, l + 2, 40))), big);
    const empty = moneyFace(face.scale, { total, lit: [0, 0, 0], big: 0, bare: true });
    const kick = lands.reduce((v, l) => v + nudge(t, l + 2, 5, 14), 0);
    const pose = { ...rest, y: (rest.y ?? 0) + swing(t, len, 9), z: -80 * kick, rx: 3 + 3 * kick, ry: (rest.ry ?? 0) + swing(t, len, 10) };
    const parts = PAYMENTS.map((_, i): Part => {
      const p = go(t, lands[i] - 10, 12);
      return { show: `.pay-${i}`, x: 1050 * (1 - p), z: 240 * (1 - p), ry: -38 * (1 - p), opacity: t < lands[i] - 10 ? 0 : 1 };
    });
    const real = go(t, 11, 6, (x) => x);
    return (
      <>
        {real < 1 ? <Surface steps={[{ at: -99, ...from(L) }, { at: 0, frames: 13, face: empty, pose }]} shadow track="money" /> : null}
        <Sheets name={id} face={face} pose={pose} parts={parts} opacity={real} shadow card mirror={go(t, 13, 12) * (1 - go(t, len - 8, 8))} sweep={last === undefined ? undefined : go(t, last - 2, 30, SETTLE)} track="money" />
        <Says says={says} len={len} />
      </>
    );
  };
  return {
    id,
    at,
    View,
    moves: (len) => ({
      yaw: [[0, 9, 16, SWING], ...lands.map((l, i) => [l - 8, i % 2 ? 7 : -6, 24, SWING] as const), ...(last ? [[last - 6, 0, 20, SWING] as const] : [])],
      pitch: [[0, -4, 16, SWING], ...lands.map((l, i) => [l - 8, i % 2 ? -2 : 3, 24, SWING] as const)],
      zoom: [[0, 0.98, 12, SWING], [12, 1.03, lands[2], SETTLE], ...(last ? ([[last - 6, 1.035, 14, SWING], [last + 16, 1.02, Math.max(12, len - last - 16), SETTLE]] as const) : [])],
      y: [[0, 0, 14, SWING]],
    }),
    cues: (): Cue[] => [
      { at: 1, to: 13, sound: "whoosh", event: "the order becomes the account", gain: -8 },
      ...lands.flatMap((l, i): Cue[] => [
        { at: l, sound: "chime", event: `payment ${i + 1} is in`, gain: -4 + i, duck: 1.5, pan: 0.1 },
        ...[4, 8, 12].map((d): Cue => ({ at: l + d, sound: "tick", event: "the sum counts up", gain: -4 })),
      ]),
      ...(last ? [{ at: last, to: last + 28, sound: "sweep", event: "light runs over the sum", gain: -4 } as Cue] : []),
    ],
  };
};
