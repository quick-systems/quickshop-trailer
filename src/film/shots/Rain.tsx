import { useCurrentFrame, staticFile } from "remotion";
import { pick, useLayout } from "../core/layout";
import { HOME } from "../island/voxel";
import { Camera } from "../kit/camera";
import { clamp01, decay, go, mix, RELEASE, SETTLE, track } from "../kit/ease";
import { Headline, type Shot } from "../kit/reel";
import { Flyer, Impact, Island3D, Stage } from "../kit/stage";
import type { Word } from "../kit/text";
import { beat } from "../kit/time";
import type { Cue } from "../Sound";

// Purchases keep falling on the island, one every half beat, wherever the camera goes.
const ITEMS = ["mvp-rank", "epic-key", "legend-rank", "vote-key", "vip-rank", "particle-trail"];
const SPOTS = [[-150, 30], [130, -20], [10, 80], [-60, -40], [190, 60], [-210, 90]] as const;
export const rainShot = ({ from = 0.5, every = 0.5, count, lines, size }: { from?: number; every?: number; count: number; lines: readonly (readonly Word[])[]; size?: number }): Pick<Shot, "View" | "cues"> => {
  const land = (i: number) => Math.round(beat(from + i * every));
  const all = Array.from({ length: count }, (_, i) => i);
  return {
    View: ({ tint }) => {
      const t = useCurrentFrame();
      const L = useLayout();
      const kick = all.reduce((v, i) => v + decay(t, land(i), 8), 0);
      const isle = { x: pick(L, 400, -35), y: pick(L, 190, 290) + 7 * kick, z: 0 };
      return (
        <Camera lens={{ zoom: track(t, 1.12, [[-6, 1, 60, SETTLE]]) - 0.0006 * t, yaw: track(t, -26, [[-6, 8, 90, SETTLE]]), pitch: track(t, 12, [[-6, 2, 80, SETTLE]]) }}>
          <Stage tint={tint} glow={1 + 0.2 * kick}>
            <Island3D at={{ ...isle, size: pick(L, 1.7, 1.9), yaw: 20 + 0.6 * t, pitch: 24 }} spec={HOME} track="island" tint={tint} light={0.7 + 0.2 * Math.min(1, kick)} beacon={0.45} reach={320} />
            {all.map((i) => {
              const at = land(i);
              const p = go(t, at - 13, 13, RELEASE);
              const [dx, dz] = SPOTS[i % SPOTS.length];
              const to = { x: isle.x + dx, y: isle.y - 40, z: dz + 60 };
              return (
                <div key={i}>
                  {t >= at - 13 && t < at ? <Flyer track={`gift${i}`} src={staticFile(`site/items/${ITEMS[i % ITEMS.length]}.png`)} at={{ x: to.x + 90 * (1 - p), y: mix(pick(L, -400, -190), to.y, p), z: mix(320, to.z, p) }} size={mix(190, 120, p)} spin={300 * p} glow={0.5} tint={tint} opacity={clamp01((t - at + 13) / 3)} over={2000} /> : null}
                  <Impact at={at} {...to} size={130} tint={tint} />
                </div>
              );
            })}
            <Headline lines={lines} size={size} tint={tint} />
          </Stage>
        </Camera>
      );
    },
    cues: all.flatMap((i): Cue[] => [{ at: land(i), sound: "thud", event: `purchase ${i + 1} lands`, gain: -6 - (i % 2), pan: SPOTS[i % SPOTS.length][0] / 500 }, { at: land(i) + 1, sound: "pop", event: "and is delivered", gain: -5 - (i % 3), pan: SPOTS[i % SPOTS.length][0] / 500 }]),
  };
};
