import { useCurrentFrame } from "remotion";
import { pick, useLayout } from "../core/layout";
import { PURPLE } from "../core/ui";
import { Camera } from "../kit/camera";
import { clamp01, decay, go, mix, SETTLE, SWING, track } from "../kit/ease";
import { Plane3D } from "../kit/plane";
import { Headline, type Shot, type ShotProps } from "../kit/reel";
import { Stage } from "../kit/stage";
import { beat, hit } from "../kit/time";
import { PLAN, PlanCard, type PlanIndex } from "../parts/Plans";
import type { Cue } from "../Sound";

// Seven beats: a plan swings in on each of the first three.
const LAND = [1, 2, 3];
const ZERO = Math.round(beat(LAND[2])) + 12;

const View: React.FC<ShotProps> = ({ tint = PURPLE }) => {
  const t = useCurrentFrame();
  const L = useLayout();
  const s = pick(L, 2.3, L.w / PLAN.row.w);
  const x = pick(L, 384, -35);
  const rows = pick(L, [-288, 0, 288], [-226, 92, 410]);
  const lean = go(t, hit(4), 40, SETTLE);
  const lens = {
    x: mix(0, pick(L, 30, 0), lean),
    y: mix(0, pick(L, 6, 0), lean),
    zoom: track(t, 0.86, [[-6, 1, 24], [hit(4), pick(L, 1.03, 1.05), 46, SETTLE]]) + 0.0005 * t,
    yaw: track(t, 14, [[-6, 4, 30, SETTLE], [hit(3), -6, 60, SETTLE]]) - 0.03 * t,
    pitch: track(t, -8, [[-6, 2, 30, SETTLE], [hit(3), -3, 60, SETTLE]]),
  };
  return (
    <Camera lens={lens}>
      <Stage tint={tint} glow={1 + 0.5 * decay(t, ZERO, 26)}>
        {LAND.map((n, i) => {
          const land = hit(n);
          const p = go(t, land - 9, 17);
          if (t < land - 9) return null;
          const turn = go(t, land - 9, 13, SWING);
          const hold = 5 * Math.sin(t * 0.06 + i * 1.8);
          const zero = i === 2 ? go(t, ZERO, 12) : 0;
          return (
            <Plane3D
              key={n}
              x={mix(x + 1100, x, p)}
              y={mix(rows[i] + 260, rows[i], p) + hold}
              z={mix(-2200, 0, p) + 70 * zero}
              ry={mix(56, pick(L, -13, -7), turn)}
              rx={mix(-24, 3, p)}
              scale={s * (1 + 0.03 * decay(t, ZERO, 12) * (i === 2 ? 1 : 0))}
              w={PLAN.row.w}
              h={PLAN.row.h}
              crisp={3}
              radius={22}
              shadow
              opacity={clamp01(p * 3)}
              track={`plan${i}`}
              card
              fast={p < 0.995}
              sweep={go(t, land + 6, 24, SETTLE)}
            >
              <PlanCard plan={i as PlanIndex} kind="row" ring={zero} tint={tint.b} />
            </Plane3D>
          );
        })}
        <Headline
          lines={[[["Start", 0], ["free.", 3, "accent"]]]}
          size={pick(L, 146, 164)}
          sub={[["Stripe", hit(1)], ["processing", hit(1) + 1], ["fees", hit(1) + 2], ["are", hit(1) + 3], ["separate.", hit(1) + 4]]}
          tint={tint}
        />
      </Stage>
    </Camera>
  );
};

const cues: Cue[] = [
  ...LAND.flatMap((n, i): Cue[] => [
    { at: hit(n) - 9, to: hit(n) + 8, sound: "whoosh", event: `${["Free", "Pro", "Network"][i]} swings in`, pan: `plan${i}`, gain: -1 },
    { at: Math.round(beat(n)), sound: "thud", event: `${["Free", "Pro", "Network"][i]} is in place`, gain: -5, pan: 0.15 },
  ]),
  { at: ZERO, sound: "chime", event: "0% platform fee on Network", gain: -3, duck: 1.5, pan: 0.2 },
];

export const PRICING: Shot[] = [{ id: "pricing", at: 0, join: "left", View, cues }];
