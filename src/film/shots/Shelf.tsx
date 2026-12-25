import { useCurrentFrame } from "remotion";
import { pick, useLayout } from "../core/layout";
import { Camera } from "../kit/camera";
import { decay, go, RELEASE, SETTLE, SWING, track } from "../kit/ease";
import { pulse, Shards, Streak, thump, wobble } from "../kit/energy";
import { between, Gem, lensOf, restOf, useSpot } from "../kit/gem";
import { Line } from "../kit/line";
import { useMarks } from "../kit/marks";
import { onPlane, Plane3D } from "../kit/plane";
import type { Shot, ShotProps } from "../kit/reel";
import { Cursor3D, shake, Stage, type Pose } from "../kit/stage";
import { beat } from "../kit/time";
import { LIST, ShelfPanel } from "../parts/Import";
import type { Cue } from "../Sound";
import type { Say } from "./Journey";

// Moving over: the packages of the old store fall into the product list, where they wait hidden. The owner shows them when they are ready.
// The rank is one of them.
type Plan = { says: readonly Say[]; enter: readonly number[]; select: number; show: number; live: readonly number[]; to: "logo" | "lens" };
const MVP = 1;

const makeView = (plan: Plan): React.FC<ShotProps> => {
  const f = (b: number) => Math.round(beat(b));
  const [select, show] = [f(plan.select), f(plan.show)];
  const enter = (i: number) => f(plan.enter[i]) - 3;
  const live = (i: number) => f(plan.live[i]);
  const land = f(plan.enter[MVP]) + 5;
  return function Shelf({ len, tint }) {
    const t = useCurrentFrame();
    const L = useLayout();
    // The bar over the list pushes it down once something is ticked, so the marks are read again with it.
    const bar = t >= select;
    const { ref, marks } = useMarks(bar ? 2 : 1, { slot: (r) => r.querySelectorAll(".grid .qs-slot")[MVP], show: (r) => r.querySelector("[role=toolbar]>button") });
    const kick = pulse(t, 1, 2, len / beat(1) - 1.5);
    const s = shake(t, live(0), 14);
    const lens = {
      x: s.x,
      y: s.y,
      zoom: track(t, 1.25, [[0, 1, 14], [10, 1.04, 70, SETTLE], [show, 1.07, 14], [live(2) + 4, 1.01, 40, SETTLE]]) + 0.026 * kick,
      yaw: track(t, -30, [[0, -9, 14], [10, 6, 54, SETTLE], [show, 10, 12, SWING], [live(2), -7, 60, SETTLE]]),
      pitch: track(t, 14, [[0, 2, 14], [10, -3, 80, SETTLE]]),
      roll: track(t, -6, [[0, 0, 14]]) + 0.4 * kick,
    };
    const gone = go(t, len - 8, 8, RELEASE);
    const come = go(t, 0, 9);
    const hits = [0, 1, 2].reduce((v, i) => v + decay(t, enter(i) + 5, 8) + decay(t, live(i), 9), 0);
    const pose: Pose = { x: pick(L, 430, -35), y: pick(L, 0, 1078 - 960) + 900 * (1 - come) + 1500 * gone + 7 * hits, z: -40 * hits, rx: 3 + 50 * (1 - come), ry: 6 * Math.sin(t * 0.05) + wobble(t, 8, 8) + wobble(t, live(0), 7), scale: pick(L, 2.5, 2.5) };
    const at = (x: number, y: number) => onPlane(pose, LIST.w, LIST.h, x, y);
    const slot = at(marks.slot.x + marks.slot.w / 2, marks.slot.y + marks.slot.h / 2);
    return (
      <Camera lens={lens}>
        <Stage tint={tint} rush={t < 8 ? 1 - t / 8 : 0} glow={1 + 0.4 * thump(t, live(0), 24) + 0.25 * kick}>
          <Plane3D {...pose} w={LIST.w} h={LIST.h} crisp={3} radius={22} shadow card track="shelf" fast={t < 10 || gone > 0} sweep={go(t, live(2) + 2, 28, SETTLE)}>
            <div ref={ref}>
              <ShelfPanel t={t} selected={bar} press={show} shown={live} enter={enter} css={t < land || t >= len - 8 ? `.imp .grid>div:nth-child(${MVP + 1}) .qs-slot img{opacity:0}` : ""} />
            </div>
          </Plane3D>
          <Rank slot={slot} half={marks.slot.w * (pose.scale ?? 1) * 0.5} land={land} len={len} to={plan.to} />
          <Shards at={land} {...slot} z={slot.z + 40} count={16} power={34} size={20} seed="in" />
          <Shards at={live(0)} x={pose.x ?? 0} y={pose.y ?? 0} z={60} count={44} power={96} size={26} seed="live" under />
          <Cursor3D from={show - 18} to={show + 16} travel={12} clicks={[show]} size={104} stops={[{ at: 0, ...at(LIST.w + 10, LIST.h * 0.62) }, { at: show - 4, ...at(marks.show.x + marks.show.w * 0.7, marks.show.y + marks.show.h * 0.6) }]} />
          {plan.says.map((say) => (
            <Line key={say.rows.join()} rows={say.rows} size={pick(L, ...say.size)} scale={say.scale} notes={say.notes} at={f(say.at)} out={f(say.out)} tint={tint} />
          ))}
        </Stage>
      </Camera>
    );
  };
};

const Rank: React.FC<{ slot: { x: number; y: number; z: number }; half: number; land: number; len: number; to: Plan["to"] }> = ({ slot, half, land, len, to }) => {
  const t = useCurrentFrame();
  const L = useLayout();
  const place = useSpot()(slot, half * 1.3);
  const out = go(t, len - 8, 8, to === "lens" ? (x) => x ** 1.35 : SWING);
  const goal = to === "lens" ? lensOf(L) : restOf(L);
  if (t >= land && t < len - 8) return null;
  const wait = pick(L, { x: 1390, y: 540, s: 260 }, { x: 505, y: 1010, s: 300 });
  const come = go(t, 0, 8);
  const drop = go(t, land - 7, 7, SWING);
  const spot = t < land ? between(between(lensOf(L), wait, come), place, drop) : between(place, goal, out);
  return (
    <>
      {t < land ? <Streak a={wait} b={place} p={drop} /> : <Streak a={place} b={goal} p={out} />}
      <Gem at={spot} spin={t < land ? 24 * Math.sin(t * 0.1) * come + 360 * drop : 180 * out} glow={0.45 * (1 - drop)} />
    </>
  );
};

export const shelfShot = (plan: Plan): Pick<Shot, "View" | "cues"> => {
  const f = (b: number) => Math.round(beat(b));
  return {
    View: makeView(plan),
    cues: (len): Cue[] => [
      { at: 0, sound: "thud", event: "list stands", gain: -3, duck: 2 },
      ...plan.enter.map((b, i): Cue => ({ at: f(b), sound: "thud", event: `package ${i + 1} falls into the list`, gain: -2, pan: 0.1 * (i - 1) })),
      ...plan.enter.map((b, i): Cue => ({ at: f(b), sound: "pop", event: "package", gain: -4, pan: 0.1 * (i - 1) })),
      ...plan.says.slice(1).map((s): Cue => ({ at: f(s.at), sound: "thud", event: "headline stands", gain: -4 })),
      { at: f(plan.select), sound: "toggle", event: "packages are ticked", gain: -3 },
      { at: f(plan.show), sound: "click", event: "Show is pressed", gain: 1, pan: -0.1 },
      { at: f(plan.live[0]), sound: "impact", event: "packages go live", gain: 0, duck: 3 },
      ...plan.live.map((b, i): Cue => ({ at: f(b), sound: "chime", event: `package ${i + 1} is live`, gain: -2 - i, duck: i ? 0 : 2 })),
      { at: len - 10, to: len + 2, sound: "whoosh", event: plan.to === "lens" ? "rank fills the frame" : "rank leaves for the logo", pan: "gem", gain: 1 },
    ],
  };
};
