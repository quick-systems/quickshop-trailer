import { staticFile, useCurrentFrame } from "remotion";
import { sans } from "../core/fonts";
import { pick, useLayout } from "../core/layout";
import { PURPLE } from "../core/ui";
import { MEADOW, HOME, type IslandSpec } from "../island/voxel";
import { Camera } from "../kit/camera";
import { clamp01, decay, go, mix, SETTLE, SWING, track, type Stop } from "../kit/ease";
import { Plane3D } from "../kit/plane";
import { Headline, type Shot } from "../kit/reel";
import { Flyer, Impact, Island3D, Stage } from "../kit/stage";
import type { Word } from "../kit/text";
import { beat, hit } from "../kit/time";
import type { Cue } from "../Sound";

type Built = Pick<Shot, "View" | "cues">;
type Lines = readonly (readonly Word[])[];

// ---------- One becomes many ----------

const small = (seed: string, radius: number, depth: number, tree = false): IslandSpec => ({ ...(tree ? HOME : MEADOW), seed, radius, depth });
// Where every island goes, and the beat it splits off the first one.
const ISLES: { step: number; x: number; y: number; z: number; spec: IslandSpec }[] = [
  { step: 0, x: 0, y: 0, z: 0, spec: small("survival", 3.6, 4) },
  { step: 1, x: 420, y: 130, z: -40, spec: small("lobby", 3.2, 3) },
  { step: 2, x: -420, y: 210, z: -80, spec: small("skyblock", 2.7, 5) },
  { step: 2, x: 40, y: 430, z: 60, spec: small("creative", 3.1, 3) },
  { step: 3, x: -760, y: -110, z: -420, spec: small("prison", 2.6, 4) },
  { step: 3, x: 780, y: -90, z: -380, spec: small("duels", 2.6, 3) },
  { step: 3, x: 560, y: 560, z: -120, spec: small("factions", 2.8, 4) },
  { step: 3, x: -520, y: 640, z: -100, spec: small("parkour", 2.5, 4) },
];
export const multiplyShot = ({ lines, size, steps, beats }: { lines: Lines; size?: number; steps: readonly number[]; beats: number }): Built => ({
  View: ({ tint }) => {
    const t = useCurrentFrame();
    const L = useLayout();
    const at = [0, ...steps];
    const kick = steps.reduce((v, k) => v + decay(t, Math.round(beat(k)), 12), 0);
    const lens = {
      x: pick(L, -330, 0),
      y: pick(L, 150, 40),
      zoom: track(t, 1.75, steps.map((k, i): Stop => [hit(k) - 2, pick(L, [1.2, 0.95, 0.74], [1.42, 1.16, 0.9])[i], 18, SWING])) - 0.0006 * t,
      yaw: track(t, -16, [[0, 14, Math.round(beat(beats)), SETTLE]]),
      pitch: track(t, 8, [[0, 14, Math.round(beat(beats)), SETTLE]]),
    };
    return (
      <Camera lens={lens}>
        <Stage tint={tint} glow={1 + 0.25 * kick}>
          {ISLES.map((s, i) => {
            const from = hit(at[s.step]) - 3;
            const p = s.step ? go(t, from, 16, SWING) : 1;
            if (s.step && t < from) return null;
            // It splits off the island nearest to it.
            const home = ISLES[s.step > 2 ? (i % 3) + 1 : 0];
            const x = mix(home.x, s.x, p);
            const y = mix(home.y, s.y, p) - 140 * Math.sin(Math.PI * p) + 8 * Math.sin(t * 0.08 + i);
            return <Island3D key={i} at={{ x: pick(L, x * 0.8 + 60, x * 0.54 - 20), y: pick(L, y, y * 1.05 + 190), z: mix(home.z, s.z, p) - (s.step ? 520 * (1 - p) : 0), size: 0.98 * mix(0.3, 1, p), yaw: 20 + i * 47 + 0.5 * t, pitch: 18 }} spec={s.spec} track={`isle${i}`} tint={tint} light={0.75 + 0.25 * decay(t, from + 14, 14)} beacon={s.step ? 0.5 * decay(t, from + 13, 24) : 0.35} reach={200} over={s.step && p < 0.6 ? -40 + i : i} />;
          })}
          <Headline lines={lines} size={size} tint={tint} />
        </Stage>
      </Camera>
    );
  },
  cues: steps.flatMap((k, i): Cue[] => [
    { at: hit(k) - 4, to: hit(k) + 14, sound: "whoosh", event: "islands split and the camera pulls out", pan: "camera", gain: -1 },
    ...ISLES.flatMap((s, j): Cue[] => (s.step === i + 1 ? [{ at: Math.round(beat(k)) + (j % 4) * 2, sound: j % 4 ? "pop" : "thud", event: `server ${j + 1}`, gain: -3, pan: clamp01(s.x / 1600 + 0.5) - 0.5 }] : [])),
  ]),
});

// ---------- Three lanes ----------

const LANES = [
  { name: "Lobby", art: "mvp-rank" },
  { name: "Survival", art: "epic-key" },
  { name: "SkyBlock", art: "vote-key" },
];
const LANE = { w: 300, long: 4200 };
// Orders race down three lanes of light to three servers and cross the line on the beat, one lane after the other.
export const raceShot = ({ lines, size, wins }: { lines: Lines; size?: number; wins: readonly (readonly [at: number, lane: number])[] }): Built => {
  const RUN = 26;
  return {
    View: ({ tint = PURPLE }) => {
      const t = useCurrentFrame();
      const L = useLayout();
      const floor = pick(L, 400, 560);
      const far = pick(L, -1500, -1000);
      const laneX = (i: number) => pick(L, 0, -20) + (i - 1) * pick(L, 460, 405);
      const kick = wins.reduce((v, [at]) => v + decay(t, Math.round(beat(at)), 10), 0);
      return (
        <Camera lens={{ x: 0, y: 0, z: 60 * Math.sin(t * 0.05), zoom: track(t, 0.92, [[-6, 1, 24]]) + 0.0009 * t, yaw: track(t, -9, [[-6, 5, 70, SETTLE]]), pitch: track(t, 13, [[-6, 6, 50, SETTLE]]), roll: track(t, -3, [[-6, 1, 60, SETTLE]]) }}>
          <Stage tint={tint} glow={1 + 0.25 * kick}>
            {LANES.map((lane, i) => (
              <Plane3D key={lane.name} x={laneX(i)} y={floor} z={far + LANE.long / 2} rx={90} w={LANE.w} h={LANE.long} over={-3000}>
                <div style={{ position: "absolute", inset: 0, background: `linear-gradient(0deg, color-mix(in srgb, ${tint.b} 8%, transparent), color-mix(in srgb, ${tint.b} 34%, transparent))`, boxShadow: `inset 7px 0 0 color-mix(in srgb, ${tint.b} 70%, transparent), inset -7px 0 0 color-mix(in srgb, ${tint.b} 70%, transparent)` }}>
                  <div style={{ position: "absolute", inset: 0, background: "repeating-linear-gradient(0deg, transparent 0 220px, rgba(255,255,255,0.26) 220px 300px)", backgroundPositionY: t * 22, width: 8, left: LANE.w / 2 - 4 }} />
                </div>
              </Plane3D>
            ))}
            {LANES.map((lane, i) => {
              const own = wins.filter(([, l]) => l === i).map(([at]) => Math.round(beat(at)));
              const last = [...own].reverse().find((at) => t >= at);
              const lit = last === undefined ? 0 : decay(t, last, 30);
              return (
                <div key={lane.name}>
                  <Island3D at={{ x: laneX(i), y: floor - 40 + 10 * lit, z: far - 60, size: 0.98, yaw: 20 + i * 50 + 0.5 * t, pitch: 10 }} spec={small(lane.name.toLowerCase(), 3, 3)} track={`goal${i}`} tint={tint} light={0.7 + 0.3 * lit} beacon={0.3 + 0.8 * lit} reach={260} />
                  <Plane3D x={laneX(i)} y={floor - 400} z={far} scale={1.72} w={210} h={64} crisp={2} radius={32} track={`name${i}`} card>
                    <div style={{ position: "absolute", inset: 0, borderRadius: 32, display: "flex", alignItems: "center", justifyContent: "center", background: `color-mix(in srgb, ${tint.b} ${20 + 60 * lit}%, #0c0c12)`, boxShadow: "inset 0 0 0 2px rgba(255,255,255,0.24)", fontFamily: sans, fontWeight: 650, fontSize: 34, letterSpacing: "-0.03em", color: "#fff" }}>{lane.name}</div>
                  </Plane3D>
                  {own.map((at) => {
                    const p = go(t, at - RUN, RUN, (v) => v ** 1.35);
                    return t >= at - RUN && t < at ? <Flyer key={at} track={`order${i}`} src={staticFile(`site/items/${lane.art}.png`)} at={{ x: laneX(i), y: floor - 90, z: mix(620, far, p) }} size={150} spin={360 * p} glow={0.5} tint={tint} opacity={clamp01((t - at + RUN) / 4)} over={1200} /> : <Impact key={at} at={at} x={laneX(i)} y={floor - 80} z={far} size={240} tint={tint} />;
                  })}
                </div>
              );
            })}
            <Headline lines={lines} size={size} tint={tint} />
          </Stage>
        </Camera>
      );
    },
    cues: wins.flatMap(([at, lane], i): Cue[] => [
      { at: Math.round(beat(at)) - RUN, to: Math.round(beat(at)), sound: "whoosh", event: `order races to ${LANES[lane].name}`, pan: `order${lane}`, gain: -4 },
      { at: Math.round(beat(at)), sound: "thud", event: `order reaches ${LANES[lane].name}`, gain: -5 - (i % 2), pan: (lane - 1) * 0.35 },
      { at: Math.round(beat(at)) + 1, sound: "pop", event: "server lights up", gain: -3, pan: (lane - 1) * 0.35 },
    ]),
  };
};


// ---------- How many servers a plan takes ----------

const ROW = { w: 300, h: 84 };
// One row per plan, each a step brighter, thrown in from the side on its beat.
export const limitsShot = ({ rows, lines, size }: { rows: readonly (readonly [at: number, plan: string, servers: string])[]; lines: Lines; size?: number }): Built => ({
  View: ({ tint = PURPLE }) => {
    const t = useCurrentFrame();
    const L = useLayout();
    const kick = rows.reduce((v, [at]) => v + decay(t, Math.round(beat(at)), 10), 0);
    return (
      <Camera lens={{ zoom: track(t, 0.92, [[-6, 1, 24]]) + 0.0014 * t, yaw: track(t, 18, [[-6, 3, 44, SETTLE]]) - 0.18 * t, pitch: track(t, 8, [[-6, 2, 40, SETTLE]]), roll: -1 }}>
        <Stage tint={tint} glow={1 + 0.25 * kick}>
          {rows.map(([at, plan, servers], i) => {
            const p = go(t, Math.round(beat(at)) - 7, 16, SETTLE);
            const lit = decay(t, Math.round(beat(at)), 26);
            const share = (i + 1) / rows.length;
            return (
              <Plane3D key={plan} x={pick(L, 400, -35) + 700 * (1 - p)} y={pick(L, -190, -170) + i * pick(L, 210, 262)} z={-260 * (1 - p) + 30 * lit} ry={-50 * (1 - p)} scale={pick(L, 2.3, 2.85)} opacity={clamp01(p * 3)} w={ROW.w} h={ROW.h} crisp={3} radius={16} shadow card track={`row${i}`} sweep={go(t, Math.round(beat(at)) + 2, 24, SETTLE)}>
                <div style={{ position: "absolute", inset: 0, borderRadius: 16, padding: "0 20px", display: "flex", alignItems: "center", justifyContent: "space-between", background: `color-mix(in srgb, ${tint.b} ${6 + 22 * share + 18 * lit}%, #0b0b10)`, boxShadow: `inset 0 0 0 1.5px color-mix(in srgb, ${tint.b} ${30 + 60 * share}%, transparent)`, fontFamily: sans, letterSpacing: "-0.03em", color: "#fff" }}>
                  <span style={{ fontSize: 23, fontWeight: 600, color: "rgba(255,255,255,0.86)" }}>{plan}</span>
                  <span style={{ fontSize: 31, fontWeight: 700 }}>{servers}</span>
                </div>
              </Plane3D>
            );
          })}
          <Headline lines={lines} size={size} tint={tint} />
        </Stage>
      </Camera>
    );
  },
  cues: rows.flatMap(([at, plan, servers], i): Cue[] => [
    { at: Math.round(beat(at)) - 7, to: Math.round(beat(at)) + 4, sound: "whoosh", event: `${plan} row slides in`, pan: `row${i}`, gain: -4 },
    { at: Math.round(beat(at)), sound: i === rows.length - 1 ? "impact" : "thud", event: `${plan}: ${servers}`, gain: i === rows.length - 1 ? -6 : -4 },
  ]),
});
