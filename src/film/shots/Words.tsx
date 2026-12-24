import { Fragment } from "react";
import { useCurrentFrame } from "remotion";
import { pick, useLayout } from "../core/layout";
import { Camera } from "../kit/camera";
import { clamp01, SETTLE, track, type Stop } from "../kit/ease";
import { Plane3D } from "../kit/plane";
import type { Shot } from "../kit/reel";
import { MEADOW } from "../island/voxel";
import { Island3D, Stage } from "../kit/stage";
import { KineticText, type Word } from "../kit/text";
import { beat, hit } from "../kit/time";
import type { Cue } from "../Sound";

// Huge words standing one behind the other in the dark. The camera dives through one just before the beat and the next one is there on it.
export type Slab = { at: number; lines: readonly (readonly string[])[]; accent?: boolean; size: readonly [number, number]; tilt?: number; late?: { from: number; at: number } };
// `late`: the lines from this one on come later and stand under the first.
// Two islands of every slab float over and under its words.
const ISLES = [{ x: 300, y: -560, seed: "over", radius: 2.6, depth: 4 }, { x: -260, y: 520, seed: "under", radius: 3.4, depth: 3 }];
const GAP = 2100;
const EARLY = 3;

export const wordsShot = (slabs: readonly Slab[], spin: 1 | -1 = 1, isles = false): Pick<Shot, "View" | "cues"> => ({
  View: ({ tint }) => {
    const t = useCurrentFrame();
    const L = useLayout();
    // The camera keeps turning the way it came in, so no word ever stands still. Next to turning islands less of it is enough.
    const drift = (isles ? 0.3 : 1) * slabs.reduce((v, s, i) => v + (i % 2 ? -0.34 : 0.16) * Math.max(0, Math.min(t, slabs[i + 1] ? hit(slabs[i + 1].at) : t) - Math.max(0, hit(s.at))), 0);
    const lens = {
      z: track(t, 0, slabs.slice(1).map((s, i): Stop => [hit(s.at) - EARLY, -GAP * (i + 1), 13])),
      zoom: track(t, 0.82, [[-6, 1, 24]]) + (isles ? 0.0019 : 0.0042) * t,
      yaw: spin * (track(t, -9, slabs.map((s, i): Stop => [hit(s.at), i % 2 ? -5 : 4, 26, i ? undefined : SETTLE])) + drift),
      pitch: track(t, 5, slabs.map((s, i): Stop => [hit(s.at), i % 2 ? 3 : -2, 26])),
      roll: spin * track(t, 3, slabs.map((s, i): Stop => [hit(s.at), i % 2 ? -1.6 : 1.2, 22])),
    };
    return (
      <Camera lens={lens}>
        <Stage tint={tint}>
          {slabs.map((s, i) => {
            const next = slabs[i + 1];
            // The old words are gone before the next ones show: two texts never stand in each other.
            const gone = next ? clamp01((t - hit(next.at) + 1) / 3) : 0;
            const here = i ? clamp01((t - hit(s.at) + 3) / 3) : 1;
            if (gone >= 1 || here <= 0) return null;
            const size = pick(L, ...s.size);
            return (
              <Fragment key={i}>
                {isles ? ISLES.map((isle, k) => <Island3D key={isle.seed} at={{ x: (i % 2 ? -1 : 1) * isle.x - 35, y: isle.y + Math.sign(isle.y) * 28 * Math.max(0, s.lines.length - 2) + 10 * Math.sin(t * 0.08 + k), z: -GAP * i - 200, size: 0.95, yaw: 30 + 60 * i + 80 * k + 0.7 * t, pitch: 16 }} spec={{ ...MEADOW, seed: `${isle.seed}${i}`, radius: isle.radius, depth: isle.depth }} tint={tint} light={0.7} beacon={0.5} reach={220} opacity={here * (1 - gone)} />) : null}
                <Plane3D x={pick(L, 0, -35)} y={pick(L, 0, -60)} z={-GAP * i} ry={s.tilt ?? 0} opacity={here * (1 - gone)} w={pick(L, 1700, 1000)} h={s.lines.length * size} track={`word${i}`}>
                  <KineticText align="center" size={size} leading={0.98} tint={tint} lines={s.lines.map((line, k) => line.map((text, n): Word => (s.late && k >= s.late.from ? [text, hit(s.late.at) + 2 * n + 3 * (k - s.late.from), "accent"] : [text, -1, s.accent ? "accent" : undefined])))} />
                </Plane3D>
              </Fragment>
            );
          })}
        </Stage>
      </Camera>
    );
  },
  cues: slabs.flatMap((s, i): Cue[] => [
    ...(i ? [{ at: hit(s.at) - 5, to: hit(s.at) + 9, sound: "whoosh", event: "camera dives through the words", pan: "camera", gain: -1 } as Cue] : []),
    { at: Math.round(beat(s.at)), sound: "thud", event: `"${s.lines.flat().join(" ")}" lands`, gain: -2, pan: [0, -0.15, 0.15][i % 3] },
    ...(s.late ? [{ at: Math.round(beat(s.late.at)), sound: "thud", event: `"${s.lines.slice(s.late.from).flat().join(" ")}" lands`, gain: -1 } as Cue] : []),
  ]),
});
