import { Img, staticFile, useCurrentFrame } from "remotion";
import themes from "../generated/themes.json";
import { pick, useLayout } from "../core/layout";
import { MEADOW } from "../island/voxel";
import { Camera } from "../kit/camera";
import { clamp01, decay, go, mix, pop, SETTLE, SWING, track } from "../kit/ease";
import { Plane3D } from "../kit/plane";
import { Headline, type Shot } from "../kit/reel";
import { Impact, Island3D, Stage } from "../kit/stage";
import type { Word } from "../kit/text";
import { beat, hit } from "../kit/time";
import type { Cue } from "../Sound";

type Built = Pick<Shot, "View" | "cues">;
type Lines = readonly (readonly Word[])[];
const NAMES = Object.fromEntries(Object.entries(themes as Record<string, { meta: { name: string } }>).map(([id, d]) => [id, d.meta.name]));
const plate = (id: string, kind: "phone" | "wide") => staticFile(`plates/${id}-${kind}.jpg`);
const PHONE = { w: 1110, h: 1974 };
// How much of the store stands behind the server: it ends above the island.
const CUT = 1300;

const Plate: React.FC<{ src: string; w?: number; h?: number; r?: number }> = ({ src, r = 40 }) => <Img src={src} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", borderRadius: r }} />;

// ---------- The wrong ones ----------

// The server stands in front; behind it the store turns over on every beat and never fits, until the last one does.
export const matchShot = ({ looks, fits, lines, answer, size }: { looks: readonly (readonly [number, string])[]; fits: number; lines: Lines; answer: Lines; size?: number }): Built => {
  const MATCH = Math.round(beat(fits));
  return {
    View: ({ tint }) => {
      const t = useCurrentFrame();
      const L = useLayout();
      const now = Math.max(0, looks.filter(([at]) => t >= hit(at)).length - 1);
      const turn = now ? go(t, hit(looks[now][0]) - 1, 11, SWING) : 1;
      const id = turn < 0.5 ? looks[now - 1][1] : looks[now][1];
      const near = go(t, MATCH - 4, 26, SETTLE);
      // Low enough to leave the store its tabs, products and prices.
      const ground = pick(L, 330, 580);
      const lens = {
        x: 0,
        y: 40 * near,
        zoom: 1 + 0.0016 * t + 0.1 * near + 0.03 * decay(t, MATCH, 14),
        yaw: track(t, -10, [[0, 9, 70, SETTLE], [MATCH - 4, -5, 44, SETTLE]]),
        pitch: track(t, 7, [[0, 2, 60, SETTLE]]),
      };
      return (
        <Camera lens={lens}>
          <Stage tint={tint} glow={1 + 0.7 * decay(t, MATCH, 30)}>
            <Plane3D x={pick(L, 420, -35)} y={pick(L, 40, 156)} z={-320} ry={turn < 0.5 ? 180 * turn : -180 * (1 - turn)} rx={-3} scale={pick(L, 0.42, 0.74)} w={PHONE.w} h={pick(L, PHONE.h, CUT)} radius={56} shadow card track="store" fast>
              <div style={{ position: "absolute", inset: 0, borderRadius: 56, overflow: "hidden" }}>
                <Img src={plate(id, "phone")} style={{ position: "absolute", left: 0, top: 0, width: PHONE.w, height: PHONE.h }} />
              </div>
            </Plane3D>
            <Island3D at={{ x: pick(L, 180, -35), y: ground, z: 260, size: pick(L, 0.95, 0.64), yaw: -30 + 0.7 * t, pitch: 17 }} spec={MEADOW} track="island" tint={tint} light={0.8} beacon={t >= MATCH ? 0.6 + 0.5 * decay(t, MATCH, 24) : 0} reach={260} />
            <Impact at={MATCH} x={pick(L, 180, -35)} y={ground - pick(L, 0, 60)} z={260} size={pick(L, 330, 240)} tint={tint} />
            <Headline lines={lines} size={size} out={MATCH - 13} tint={tint} />
            {t >= MATCH - 3 ? <Headline lines={answer} size={size ? size * 1.25 : undefined} tint={tint} mode="slam" /> : null}
          </Stage>
        </Camera>
      );
    },
    cues: [
      ...looks.slice(1).flatMap(([at, id], i): Cue[] => [
        { at: hit(at) - 2, to: hit(at) + 9, sound: "whoosh", event: `store turns over to ${NAMES[id]}`, pan: i % 2 ? 0.3 : -0.3, gain: -3 },
        ...(at === fits ? [] : [{ at: Math.round(beat(at)), sound: "tick", event: `${NAMES[id]} is on`, gain: 2, pan: i % 2 ? 0.3 : -0.3 } as Cue]),
      ]),
      { at: MATCH, sound: "impact", event: "store fits the server", gain: -3, duck: 3 },
    ],
  };
};

// ---------- One theme, all its palettes ----------

const TURN = 7;
// Four copies of one store lie on each other and open like a hand of cards.
export const fanShot = ({ plates, open, lines, sub, size }: { plates: readonly string[]; open: number; lines: Lines; sub?: readonly Word[]; size?: number }): Built => ({
  View: ({ tint }) => {
    const t = useCurrentFrame();
    const L = useLayout();
    const p = go(t, hit(open), 24, SWING);
    const mid = (plates.length - 1) / 2;
    return (
      <Camera lens={{ zoom: track(t, 1.12, [[-6, 1.03, 24], [hit(open), 1, 26, SWING]]) + 0.0008 * t, yaw: track(t, 14, [[-6, -3, 50, SETTLE]]), pitch: track(t, -6, [[-6, 4, 50, SETTLE]]), roll: track(t, 3, [[-6, 0, 50, SETTLE]]) }}>
        <Stage tint={tint}>
          {plates.map((id, i) => {
            const k = i - mid;
            const own = go(t, hit(open) + i * 2, 24, SWING);
            const r = (k * TURN * own * Math.PI) / 180;
            const arm = pick(L, 1000, 1100);
            return (
              <Plane3D key={id} x={pick(L, 420, -20) + arm * Math.sin(r)} y={pick(L, 90, mix(215, 180, p)) + arm * (1 - Math.cos(r)) - 14 * k * (1 - own)} z={i * 40 + 30 * Math.sin(t * 0.06 + i)} rz={k * TURN * own} ry={-6 * k * own} scale={pick(L, 0.31, mix(0.5, 0.38, p))} w={PHONE.w} h={PHONE.h} radius={56} shadow card track={`palette${i}`} fast sweep={go(t, hit(open) + 12 + i * 3, 22, SETTLE)}>
                <Plate src={staticFile(`plates/${id}-phone.jpg`)} r={56} />
              </Plane3D>
            );
          })}
          <Headline lines={lines} sub={sub} size={size} tint={tint} />
        </Stage>
      </Camera>
    );
  },
  cues: [
    { at: hit(open), to: hit(open) + 24, sound: "whoosh", event: "palettes fan out", pan: "palette3", gain: 0 },
    ...plates.map((id, i): Cue => ({ at: Math.round(beat(open)) + i * 3, sound: "tick", event: `palette ${i + 1}`, gain: 1, pan: -0.4 + 0.27 * i })),
  ],
});

// ---------- Every screen ----------

export const screensShot = ({ theme, phoneAt, lines, size }: { theme: string; phoneAt: number; lines: Lines; size?: number }): Built => ({
  View: ({ tint }) => {
    const t = useCurrentFrame();
    const L = useLayout();
    const p = pop(t, hit(phoneAt), 20);
    return (
      <Camera lens={{ zoom: track(t, 0.94, [[-6, 1, 30, SETTLE]]) + 0.0004 * t, yaw: track(t, -20, [[-6, -6, 40, SETTLE], [hit(phoneAt), 12, 60, SETTLE]]), pitch: track(t, 10, [[-6, 3, 50, SETTLE]]) }}>
        <Stage tint={tint}>
          <Plane3D x={pick(L, 380, -30)} y={pick(L, 0, 40)} z={-160} ry={10} scale={pick(L, 0.56, 0.525)} w={1920} h={1200} radius={34} shadow card track="desktop" fast sweep={go(t, 2, 30, SETTLE)}>
            <Plate src={plate(theme, "wide")} r={34} />
          </Plane3D>
          <Plane3D x={pick(L, 720, 120)} y={pick(L, 160, 330) + 700 * (1 - go(t, hit(phoneAt), 14))} z={260} ry={-16} rz={2} scale={pick(L, 0.27, 0.34) * (0.8 + 0.2 * p)} opacity={clamp01(p * 3)} w={PHONE.w} h={PHONE.h} radius={96} shadow card track="phone" fast>
            <Plate src={plate(theme, "phone")} r={96} />
          </Plane3D>
          <Headline lines={lines} size={size} tint={tint} />
        </Stage>
      </Camera>
    );
  },
  cues: [
    { at: hit(phoneAt) - 2, to: hit(phoneAt) + 12, sound: "whoosh", event: "phone comes up", pan: "phone", gain: -2 },
    { at: Math.round(beat(phoneAt)), sound: "thud", event: "phone stands next to the desktop", gain: -5, pan: 0.2 },
  ],
});
