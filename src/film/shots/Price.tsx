import { useCurrentFrame } from "remotion";
import { pick, useLayout } from "../core/layout";
import { Camera } from "../kit/camera";
import { go, mix, RELEASE, SETTLE, SWING, track } from "../kit/ease";
import { pulse, Shards, Streak, thump, wobble } from "../kit/energy";
import { between, Gem, lensOf, restOf, useSpot, type Spot } from "../kit/gem";
import { Line } from "../kit/line";
import type { Shot, ShotProps } from "../kit/reel";
import { Impact, shake, Stage } from "../kit/stage";
import { beat } from "../kit/time";
import { Giant } from "../parts/Giant";
import type { Cue } from "../Sound";

// What it costs: a solid "$0" that shoots up out of the depth and stops hard, with the rank flying through it. The words around it stand still.
type Text = { rows: readonly string[]; size: readonly [wide: number, tall: number]; y?: readonly [wide: number, tall: number] };
type Plan = {
  top?: Text;
  // Reads on from the figure: "$0" and then "a month."
  under: Text & { notes: { text: string; size: number; gap?: number; dim?: boolean }[] };
  figure: readonly [wide: { x: number; y: number; size: number }, tall: { x: number; y: number; size: number }];
  // Whether the shot before leaves the rank in the lens.
  from?: "lens";
};
const LAND = 6;
const THROUGH = 2;

const makeView = ({ top, under, figure, from }: Plan): React.FC<ShotProps> =>
  function Price({ tint, len }) {
    const t = useCurrentFrame();
    const L = useLayout();
    const F = pick(L, ...figure);
    const s = shake(t, LAND, 18);
    const kick = pulse(t, 2, 2, len / beat(1) - 1.5);
    const lens = {
      x: s.x,
      y: s.y,
      zoom: track(t, 1.25, [[0, 1, 14], [12, 1.03, 100, SETTLE]]) + 0.028 * kick,
      yaw: track(t, -22, [[0, -6, 14], [10, 2, 100, SETTLE]]),
      pitch: track(t, 10, [[0, 2, 14], [10, -3, 90, SETTLE]]),
    };
    const x = F.x - L.W / 2;
    const y = F.y - L.H / 2;
    const down = go(t, -1, LAND + 1, (v) => v * v);
    const gone = go(t, len - 8, 8, RELEASE);
    return (
      <Camera lens={lens}>
        <Stage tint={tint} glow={1.1 + 0.6 * thump(t, LAND, 30) + 0.35 * kick}>
          <Giant text="$0" size={F.size} x={x} y={y - 1500 * gone} z={mix(-3400, 0, down)} rx={(1 - down) * 40} ry={mix(-70, -10, go(t, -1, 12)) + 16 * go(t, 12, 90, SETTLE) + wobble(t, LAND, 12)} depth={F.size * 0.24} tint={tint} track="figure" sweep={go(t, LAND + 6, 26, SETTLE)} />
          <Impact at={LAND} x={x} y={y + F.size * 0.36} z={0} size={F.size} flat={74} bloom={0.4} over={-20} />
          <Shards at={LAND} x={x} y={y + F.size * 0.3} z={0} count={40} power={84} size={26} up={0.8} seed="price" under />
          <Rank x={x} y={y} size={F.size} len={len} from={from} />
          {top ? <Line rows={top.rows} size={pick(L, ...top.size)} y={top.y && pick(L, ...top.y)} at={0} out={len - 8} tint={tint} /> : null}
          <Line rows={under.rows} size={pick(L, ...under.size)} y={under.y && pick(L, ...under.y)} notes={under.notes} at={2} out={len - 8} tint={tint} />
        </Stage>
      </Camera>
    );
  };

// Through the zero from behind, round it, and off to the logo.
const Rank: React.FC<{ x: number; y: number; size: number; len: number; from: Plan["from"] }> = ({ x, y, size, len, from }) => {
  const t = useCurrentFrame();
  const L = useLayout();
  const spot = useSpot();
  const start = Math.round(beat(THROUGH));
  const zero = { x: x + size * 0.27, y };
  const p = go(t, start - 5, 16, SWING);
  // Before the figure lies the lens: the rank comes out of the zero and swings to its upper corner.
  const deep = spot({ ...zero, z: -900 }, 60);
  const rest = spot({ x: x + size * pick(L, 0.5, 0.52), y: y - size * 0.4 + 12 * Math.sin(t * 0.09), z: 160 }, size * 0.14);
  const leave = go(t, len - 8, 8, SWING);
  if (t < start - 5) {
    const q = go(t, 0, 7, SWING);
    return from === "lens" && q < 1 ? (
      <>
        <Streak a={lensOf(L)} b={deep} p={q} />
        <Gem at={between(lensOf(L), deep, q)} spin={360 * q} glow={0.4} />
      </>
    ) : null;
  }
  const at: Spot = between(between(deep, rest, p, 60), restOf(L), leave);
  return (
    <>
      <Streak a={deep} b={rest} p={p} lift={60} />
      <Gem at={at} spin={720 * p + 18 * Math.sin(t * 0.08) * (1 - leave) + 180 * leave} glow={0.4} />
    </>
  );
};

const cues = (len: number): Cue[] => [
  { at: 0, to: LAND, sound: "whoosh", event: "figure comes out of the depth", gain: 1 },
  { at: LAND, sound: "impact", event: "$0 lands", gain: 2, duck: 3.5 },
  { at: LAND + 6, to: LAND + 32, sound: "sweep", event: "light runs over the figure", gain: -1 },
  { at: Math.round(beat(THROUGH)) - 5, to: Math.round(beat(THROUGH)) + 11, sound: "whoosh", event: "rank flies through the zero", pan: "gem", gain: 0 },
  { at: Math.round(beat(THROUGH)) + 6, sound: "pop", event: "rank stops next to it", gain: -2, pan: 0.2 },
  { at: len - 10, to: len + 2, sound: "whoosh", event: "rank leaves for the logo", pan: "gem", gain: 1 },
];
export const priceShot = (plan: Plan): Pick<Shot, "View" | "cues"> => ({ View: makeView(plan), cues });
