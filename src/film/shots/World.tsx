import { useCurrentFrame } from "remotion";
import { pick, useLayout, type Layout } from "../core/layout";
import { anchorsOf } from "../island/view";
import { MEADOW } from "../island/voxel";
import { Camera, type Lens } from "../kit/camera";
import { clamp01, decay, go, mix, pop, SETTLE, SWING, track } from "../kit/ease";
import { Plane3D } from "../kit/plane";
import { Headline, type Shot, type ShotProps } from "../kit/reel";
import { flip, Island3D, Stage, type IslandPose } from "../kit/stage";
import { KineticText, type Word } from "../kit/text";
import { beat, hit } from "../kit/time";
import { LiveStore, useStoreMarks, type PageSize } from "../parts/LiveStore";
import type { Cue } from "../Sound";

// The camera falls out of the sky through the words, turning with each of them, levels out at the island and circles Steve.
// The island comes round on its edge as the store, which the next section takes over in the same place.
const GAP = 2300;
const ISLE = -4 * GAP;
const FLIP = hit(12.5);
type Slab = { lines: { wide: Word[][]; tall: Word[][] }; size: { wide: number; tall: number }; roll: number };
const WORDS: Slab[] = [
  { lines: { wide: [[["Your", -1], ["server", -1]]], tall: [[["Your", -1]], [["server", -1]]] }, size: { wide: 290, tall: 292 }, roll: 0 },
  { lines: { wide: [[["deserves", -1]]], tall: [[["deserves", -1]]] }, size: { wide: 340, tall: 212 }, roll: 26 },
  { lines: { wide: [[["a", -1], ["real", -1]]], tall: [[["a", -1], ["real", -1]]] }, size: { wide: 420, tall: 330 }, roll: -22 },
  { lines: { wide: [[["store.", -1, "accent"]]], tall: [[["store.", -1, "accent"]]] }, size: { wide: 440, tall: 322 }, roll: 14 },
];

// ---------- The store, shared with the shot after this one. Frames count from the start of the film. ----------

export const openPage = (L: Layout): PageSize => pick(L, { w: 920, h: 780 }, { w: 620, h: 860 });
export const openPose = (L: Layout, g: number) => {
  const f = flip(g, FLIP, 16);
  return {
    x: pick(L, 352, -35),
    y: mix(pick(L, 0, 190), pick(L, 6, 262), clamp01(f.p * 2 - 1)),
    z: ISLE,
    ry: (f.second ? f.back : -90) + pick(L, -21, -12) + 7 * go(g, FLIP + 8, 80, SETTLE),
    rx: pick(L, 5, 7),
    rz: 1.2,
    scale: mix(0.76, 1, go(g, FLIP, 18)) * pick(L, 0.86, 1.48),
  };
};
export const openLens = (L: Layout, g: number): Lens => ({
  x: 0,
  y: 0,
  z: track(g, 0, [[hit(1), -GAP, 13], [hit(2), -GAP * 2, 13], [hit(3), -GAP * 3, 13], [hit(4), ISLE, 20]]),
  zoom: track(g, 0.82, [[-3, 1, 16], [hit(4), 1.04, 22], [hit(9), 0.96, 30, SETTLE], [hit(12), 1, 18], [hit(14), 1.05, 60, SETTLE]]) + 0.0004 * g,
  yaw: track(g, -6, [[-3, 4, 30, SETTLE], [hit(1), -4, 26], [hit(2), 5, 26], [hit(3), -4, 26], [hit(4), 7, 40], [hit(8), -8, 40, SWING], [hit(12), 9, 24], [hit(14), -3, 70, SETTLE]]),
  pitch: track(g, 5, [[-3, -2, 30, SETTLE], [hit(2), 3, 30], [hit(4), 0, 40], [hit(12), 3, 30], [hit(15), -2, 60, SETTLE]]),
  roll: track(g, -9, [[-3, 0, 16], [hit(1), -26, 14], [hit(2), 22, 14], [hit(3), -14, 14], [hit(4), 0, 26], [hit(6), 2.5, 30, SETTLE], [hit(9), -2, 40, SETTLE], [hit(12), 0, 20]]),
});

const View: React.FC<ShotProps> = ({ tint }) => {
  const t = useCurrentFrame();
  const L = useLayout();
  const lens = openLens(L, t);
  const f = flip(t, FLIP, 16);
  const { ref } = useStoreMarks(t >= FLIP - 12);
  return (
    <Camera lens={lens}>
      <Stage tint={tint} glow={1 + 0.4 * decay(t, hit(4), 30)}>
        {f.first ? <Isle turn={f.out} lens={lens} L={L} /> : null}
        {WORDS.map((w, i) => {
          // The next word shows once the lens is through the one before it.
          if ((i && t < hit(i) + 4) || t > hit(i + 1) + 5) return null;
          const lines = pick(L, w.lines.wide, w.lines.tall);
          const size = pick(L, w.size.wide, w.size.tall);
          return (
            <Plane3D key={i} x={pick(L, 0, -35)} y={pick(L, 0, -70)} z={-GAP * i} rz={w.roll} w={pick(L, 1800, 1000)} h={lines.length * size} track={`word${i}`} over={400}>
              <KineticText lines={lines} size={size} align="center" leading={0.98} />
            </Plane3D>
          );
        })}
        {t >= FLIP - 12 ? (
          <div style={{ opacity: f.second ? undefined : 0 }}>
            <LiveStore name="page" page={openPage(L)} inner={ref} {...openPose(L, t)} fast={t < FLIP + 12} sweep={go(t, FLIP + 4, 30, SETTLE)} />
          </div>
        ) : null}
        {t > hit(4) ? <Headline size={pick(L, 104, 112)} out={hit(11.4)} tint={tint} lines={pick(L, WIDE, TALL)} /> : null}
      </Stage>
    </Camera>
  );
};
const WIDE: Word[][] = [[["Your", beat(4.6)], ["server", beat(4.8)]], [["deserves", beat(5.1)]], [["a", beat(5.5)], ["real", beat(5.6)], ["store.", beat(5.8), "accent"]]];
const TALL: Word[][] = [[["Your", beat(4.6)], ["server", beat(4.8)]], [["deserves", beat(5.1)], ["a", beat(5.4)]], [["real", beat(5.6)], ["store.", beat(5.8), "accent"]]];

// Seen from above while the camera falls, then from the side.
const Isle: React.FC<{ turn: number; lens: Lens; L: Layout }> = ({ turn, lens, L }) => {
  const t = useCurrentFrame();
  const ahead = track(t, 1500, [[hit(1), 1050, 13], [hit(2), 640, 13], [hit(3), 300, 13], [hit(4), 0, 20]]);
  const near = go(t, hit(6), 26, SWING) * (1 - go(t, hit(9), 26, SWING));
  const size = mix(pick(L, 1.72, 1.86), pick(L, 3.7, 3.9), near);
  const land = go(t, hit(4) - 2, 26);
  const pose = { pitch: mix(74, 15, land) + 6 * near, yaw: track(t, -330, [[-3, -300, 40, SETTLE], [hit(3), -262, 40, SETTLE], [hit(4), -118, 34], [hit(6), -26, 40, SETTLE], [hit(8), 34, 44, SETTLE], [hit(10), 96, 40, SETTLE]]) + 0.45 * t - lens.roll * (1 - land) };
  // Close up the camera holds Steve's head and shoulders, from afar the whole island.
  const { head } = anchorsOf({ x: 0, y: 0, s: 2, yaw: pose.yaw + lens.yaw, pitch: pose.pitch + lens.pitch }, MEADOW);
  const at: IslandPose = {
    x: mix(0, pick(L, 440, 0), land) - (head.x * size * near) / 2,
    y: mix(pick(L, 120, 60), mix(pick(L, 150, 330), pick(L, -90, 110) - (head.y * size) / 2, near), land),
    z: Math.max(ISLE, lens.z - ahead),
    size,
    ...pose,
  };
  return <Island3D at={at} spec={MEADOW} track="island" light={mix(0.45, 0.8, land)} turn={turn} tag={t < hit(4) + 4 ? undefined : { name: "Steve", size: mix(42, 60, near), pop: pop(t, hit(4) + 5, 18) }} />;
};

const cues: Cue[] = [
  { at: 0, sound: "impact", event: "\"Your server\" fills the frame", gain: -5, duck: 2 },
  ...[1, 2, 3].flatMap((k): Cue[] => [
    { at: hit(k) - 3, to: hit(k) + 11, sound: "whoosh", event: `camera falls through word ${k}`, pan: "camera", gain: -1 },
    { at: Math.round(beat(k)), sound: "thud", event: `word ${k + 1} lands`, gain: -2, pan: [0, 0.18, -0.18][k - 1] },
  ]),
  { at: hit(4) - 4, to: hit(4) + 22, sound: "whoosh", event: "camera levels out at the island", pan: "island", gain: 2 },
  { at: Math.round(beat(4)), sound: "sub", event: "island in place", gain: -4, duck: 2 },
  { at: hit(4) + 5, sound: "pop", event: "name tag opens over Steve", gain: -4, pan: 0.1 },
  { at: hit(6), to: hit(6) + 26, sound: "whoosh", event: "camera closes in on Steve", pan: "island", gain: -3 },
  { at: hit(9), to: hit(9) + 26, sound: "whoosh", event: "camera backs off again", pan: "island", gain: -4 },
  { at: Math.round(beat(10.7)), to: Math.round(beat(12.5)), sound: "swell", event: "island winds up for its turn", gain: -3, pan: "island" },
  { at: FLIP - 8, to: FLIP + 9, sound: "whoosh", event: "island turns into the store", pan: "camera", gain: 2 },
  { at: Math.round(beat(12.5)), sound: "impact", event: "store stands", gain: -5, duck: 3 },
  { at: FLIP + 4, to: FLIP + 34, sound: "sweep", event: "light runs over the store" },
];

export const WORLD: Shot[] = [{ id: "world", at: 0, View, cues }];
