import { staticFile, useCurrentFrame } from "remotion";
import { pick, useLayout } from "../core/layout";
import { ChatBox, ConsoleBox, ServerLine } from "../island/chat";
import { anchorsOf } from "../island/view";
import { HOME, MEADOW } from "../island/voxel";
import { Camera } from "../kit/camera";
import { clamp01, come, decay, go, mix, pop, RELEASE, SETTLE, SWING, track } from "../kit/ease";
import { onPlane, Plane3D } from "../kit/plane";
import { Headline, type Shot, type ShotProps } from "../kit/reel";
import { Flyer, Impact, Island3D, shake, Stage, useIslandPose, type IslandPose } from "../kit/stage";
import { KineticText, type Word } from "../kit/text";
import { beat, hit } from "../kit/time";
import { Hotbar, HOTBAR, type Slot } from "../parts/Game";
import type { Cue } from "../Sound";

type Built = Pick<Shot, "View" | "cues">;

// ---------- The command ----------

// Letters run, spaces take a breath; the last key falls on `end`.
export const typing = (text: string, start: number, end: number) => {
  const raw = [...text].reduce<number[]>((at, _, i) => [...at, i ? at[i - 1] + (text[i - 1] === " " ? 1.05 : 0.3 + 0.1 * ((i * 7) % 3)) : 0], []);
  return raw.map((v) => Math.round(start + (v / raw[raw.length - 1]) * (end - start)));
};
export const keyCues = (text: string, keys: number[], pan = 0): Cue[] => keys.flatMap((at, i): Cue[] => (i === 0 || text[i - 1] === " " ? [{ at, sound: "key", event: `types "${text.slice(i).split(" ")[0]}"`, gain: -5, pan: pan + 0.2 * Math.sin(i * 2.4) }] : []));

// The console in macro: the lens runs along the line as it is typed, then falls through it.
export const commandShot = ({ text, start = 0.25, end, lines, size, before = [] }: { text: string; start?: number; end: number; lines?: readonly (readonly Word[])[]; size?: number; before?: readonly string[] }): Built => {
  const CONSOLE = { w: 250, h: 62 + 18 * before.length };
  const keys = typing(text, hit(start), hit(end) - 3);
  const enter = Math.round(beat(end));
  return {
    View: ({ tint }) => {
      const t = useCurrentFrame();
      const L = useLayout();
      const run = go(t, hit(start), enter - hit(start), SETTLE);
      const s = pick(L, before.length ? 4.5 : 5.2, 3.6);
      const y = lines ? pick(L, before.length ? 104 : 150, 120) : 0;
      const pose = { x: 0, y, ry: -22, rx: 12, rz: 2, scale: s };
      const spot = onPlane(pose, CONSOLE.w, CONSOLE.h, mix(110, 160, run), 40);
      return (
        <Camera lens={{ x: spot.x * pick(L, 0.55, 0.12) + pick(L, 0, 35), y: 0, z: 0, zoom: track(t, 0.9, [[-6, pick(L, 1.04, 0.98), 24], [enter, pick(L, before.length ? 1.08 : 1.16, 1.07), 16, SETTLE]]) + pick(L, 0.001, 0.0036) * t, yaw: track(t, 10, [[-6, pick(L, -6, 0), 40, SETTLE]]) - pick(L, 0.12, 0.34) * t, pitch: 4 - 0.06 * t, roll: track(t, -5, [[-6, 0, 40, SETTLE]]) }}>
          <Stage tint={tint}>
            <Plane3D {...pose} w={CONSOLE.w} h={CONSOLE.h} crisp={7} radius={12} shadow card track="console" sweep={go(t, enter - 2, 18)}>
              <ConsoleBox w={CONSOLE.w} scale={1} rows={[...before.map((row) => ({ text: row, shown: row.length, done: 1 })), { text, shown: keys.filter((k) => k <= t).length, done: go(t, enter, 5) }]} />
            </Plane3D>
            {lines ? <Headline lines={lines} size={size ?? pick(L, 104, undefined)} tint={tint} y={pick(L, 84, undefined)} /> : null}
          </Stage>
        </Camera>
      );
    },
    cues: [...keyCues(text, keys), { at: enter, sound: "enter", event: "command is sent", pan: 0.2 }],
  };
};

// ---------- Steve gets it ----------

type Steve = { drop: number; lines: readonly (readonly Word[])[]; rank?: string; art?: string; land?: "in" | "stand"; size?: number };
// What was bought falls into the player and the rank opens over their head. The camera keeps circling and comes close for the payoff.
export const steveShot = ({ drop, lines, rank = "MVP", art = "mvp-rank", size }: Steve): Built => {
  const DROP = Math.round(beat(drop));
  return {
    View: ({ tint, len }) => {
      const t = useCurrentFrame();
      const L = useLayout();
      const spec = pick(L, HOME, MEADOW);
      const s = shake(t, DROP, 18);
      const near = go(t, DROP + 34, Math.max(50, len - DROP - 40), SETTLE);
      const at: IslandPose = { x: pick(L, 420, -35), y: pick(L, 190, 380), z: 0, size: pick(L, 1.36, 1.72), yaw: -34 + 0.42 * (t - DROP) + 30 * go(t, DROP - 10, 40), pitch: 19 - 7 * near };
      const lens = {
        x: s.x,
        y: s.y + pick(L, -30, -40) * near,
        zoom: track(t, 0.94, [[-6, 1, 22], [DROP - 2, 1.07, 12]]) + pick(L, 0.16, 0.13) * near + 0.0004 * t,
        yaw: track(t, -24, [[-6, -8, 26, SETTLE], [DROP + 2, 9, 110, SETTLE]]),
        pitch: track(t, 10, [[-6, 4, 26, SETTLE], [DROP + 20, -3, 90, SETTLE]]),
      };
      return (
        <Camera lens={lens}>
          <Stage tint={tint} glow={1 + 0.6 * decay(t, DROP, 40) + (t >= DROP ? 0.25 : 0)}>
            <SteveIsland at={at} spec={spec} DROP={DROP} rank={rank} art={art} tint={tint} />
            <div style={{ position: "absolute", left: L.left, top: pick(L, 330, L.top - 8), zIndex: 8000 }}>
              <KineticText mode="slam" size={size ?? pick(L, 168, 188)} leading={0.98} lines={lines} tint={tint} />
            </div>
          </Stage>
        </Camera>
      );
    },
    cues: [
      { at: Math.max(0, DROP - 28), to: DROP, sound: "riser", event: "tension before the delivery", duck: 1.5 },
      { at: DROP - 12, to: DROP + 1, sound: "whoosh", event: "purchase falls to Steve", pan: "gift" },
      { at: DROP, sound: "impact", event: "purchase hits Steve", gain: 0.5, duck: 4 },
      { at: DROP, to: DROP + 60, sound: "beam", event: "beacon stands over the island" },
      { at: DROP + 3, sound: "rankup", event: `[${rank}] tag opens`, duck: 2 },
    ],
  };
};

const SteveIsland: React.FC<{ at: IslandPose; spec: typeof HOME; DROP: number; rank: string; art: string; tint: ShotProps["tint"] }> = ({ at, spec, DROP, rank, art, tint }) => {
  const t = useCurrentFrame();
  const { pose } = useIslandPose(at);
  const { feet } = anchorsOf(pose, spec);
  const x = at.x + (feet.x * at.size) / pose.s;
  const y = at.y + (feet.y * at.size) / pose.s;
  const p = go(t, DROP - 13, 13, RELEASE);
  const on = t >= DROP;
  return (
    <>
      <Island3D at={at} spec={spec} track="island" tint={tint} beacon={on ? 0.62 + 0.55 * decay(t, DROP, 26) : 0} reach={420 + 1700 * decay(t, DROP, 15)} light={on ? 1 : 0.55} tag={{ name: "Steve", rank: on ? rank : undefined, size: 46, pop: on ? 0.6 + 0.4 * pop(t, DROP, 18) : 1 }} />
      <Impact at={DROP} x={x} y={y} z={at.z} size={420} over={-1} flat={71} tint={tint} />
      {t >= DROP - 13 && !on ? <Flyer track="gift" src={staticFile(`site/items/${art}.png`)} at={{ x: mix(x + 260, x, p), y: mix(y - 900, y - 110, p), z: mix(900, 60, p) }} size={mix(420, 190, p)} spin={400 * p} glow={0.6} tint={tint} over={2000} /> : null}
    </>
  );
};

// ---------- Into the inventory ----------

type Gift = { at: number; art: string; count?: number; slot: number };
export const inventoryShot = ({ gifts, lines, size }: { gifts: readonly Gift[]; lines: readonly (readonly Word[])[]; size?: number }): Built => {
  const land = (g: Gift) => Math.round(beat(g.at));
  return {
    View: ({ tint }) => {
      const t = useCurrentFrame();
      const L = useLayout();
      const kick = gifts.reduce((v, g) => v + decay(t, land(g), 9), 0);
      const s = pick(L, 1.5, 0.98);
      const pose = { x: pick(L, 120, -35), y: pick(L, 314, 400) + 12 * kick, z: 260, rx: 30 - 5 * kick, ry: -10, rz: 1, scale: s };
      const slotAt = (i: number) => onPlane(pose, HOTBAR.w, HOTBAR.h, 8 + 88 * (i + 0.5), HOTBAR.h / 2);
      // The lens goes along with the slot that is being filled.
      const first = slotAt(gifts[0].slot);
      const look = gifts.reduce((x, g, i) => (i ? mix(x, slotAt(g.slot).x, go(t, land(g) - 14, 20, SWING)) : x), first.x);
      const slots = Object.fromEntries(gifts.map((g): [number, Slot | undefined] => [g.slot, t >= land(g) ? { art: g.art, count: g.count, pop: 0.6 + 0.4 * pop(t, land(g), 14), glow: 0.35 + 0.65 * decay(t, land(g), 20) } : undefined]));
      const lens = { x: look * pick(L, 0.35, 0.08), y: 20, zoom: track(t, 0.94, [[-6, 1, 26]]) + 0.0012 * t + 0.02 * kick, yaw: track(t, 18, [[-6, 6, 40, SETTLE]]) - 0.16 * t, pitch: track(t, -8, [[-6, 4, 34, SETTLE]]), roll: -1.5 };
      return (
        <Camera lens={lens}>
          <Stage tint={tint} glow={1 + 0.3 * kick}>
            <Island3D at={{ x: pick(L, 330, -35), y: pick(L, 130, 150), z: -260, size: pick(L, 1.25, 1.5), yaw: 24 + 0.35 * t, pitch: 16 }} spec={pick(L, HOME, MEADOW)} track="island" tint={tint} light={0.55 + 0.25 * kick} beacon={0.5} reach={300} tag={{ name: "Steve", rank: "MVP", size: 44 }} />
            <Plane3D {...pose} w={HOTBAR.w} h={HOTBAR.h} crisp={2} radius={10} shadow track="hotbar">
              <Hotbar slots={slots} active={[...gifts].reverse().find((g) => t >= land(g))?.slot} />
            </Plane3D>
            {gifts.map((g, i) => {
              const from = land(g) - 15;
              if (t < from || t >= land(g)) return null;
              const p = go(t, from, 15, RELEASE);
              const to = slotAt(g.slot);
              return <Flyer key={g.slot} track={`gift${i}`} src={staticFile(g.art)} at={{ x: to.x + pick(L, 240, 60) * (1 - p), y: mix(pick(L, -260, -330), to.y - 30, p), z: mix(420, to.z + 40, p) }} size={mix(g.art.includes("site/") ? 300 : 150, (g.art.includes("site/") ? 47 : 30) * s, p)} spin={(1 - p) * 360} glow={0.5} tint={tint} opacity={clamp01((t - from) / 2)} over={1500} />;
            })}
            {gifts.map((g) => (
              <Impact key={g.slot} at={land(g)} {...slotAt(g.slot)} size={150} tint={tint} flat={40} />
            ))}
            <Headline lines={lines} size={size} tint={tint} y={pick(L, 150, undefined)} />
          </Stage>
        </Camera>
      );
    },
    cues: gifts.flatMap((g, i): Cue[] => [
      { at: land(g) - 15, to: land(g) + 1, sound: "whoosh", event: "item falls", pan: `gift${i}`, gain: -4 },
      { at: land(g), sound: "thud", event: "item lands in the inventory", gain: -4, pan: (g.slot - 4) * 0.08 },
      { at: land(g) + 1, sound: "pop", event: "slot lights up", gain: -2 - i, pan: (g.slot - 4) * 0.08 },
    ]),
  };
};

// ---------- The chat lights up ----------

export type Sale = { at: number; player: string; product: string };
const LINE = 316;
// Every line is its own plane; a new one pushes the others up and back into the depth.
export const chatShot = ({ sales, lines, sub, size }: { sales: readonly Sale[]; lines: readonly (readonly Word[])[]; sub?: readonly Word[]; size?: number }): Built => {
  const on = sales.map((c, i) => (i ? hit(c.at) : -9));
  return {
    View: ({ tint }) => {
      const t = useCurrentFrame();
      const L = useLayout();
      const lens = { zoom: track(t, 0.92, [[-6, 1, 26]]) + 0.0022 * t, yaw: track(t, -18, [[-6, -5, 40, SETTLE]]) + 0.24 * t, pitch: track(t, 8, [[-6, 1, 40, SETTLE]]) };
      return (
        <Camera lens={lens}>
          <Stage tint={tint}>
            {sales.map((c, i) => {
              const p = pop(t, on[i], 18);
              if (p <= 0) return null;
              const later = on.slice(i + 1).reduce((n, at) => n + come(t, at, 12), 0);
              const fresh = 1 - come(t, (on[i + 1] ?? 1e6) - 2, 14);
              return (
                <Plane3D key={i} x={pick(L, 360, -14)} y={pick(L, 290, 440) - later * pick(L, 166, 164)} z={-60 * later} ry={10} rx={-5} scale={pick(L, 2.95, 2.68) * (0.7 + 0.3 * p)} opacity={clamp01(p * 2) * mix(0.94, 1, fresh) * clamp01(4.4 - later)} w={LINE} h={47} crisp={3} radius={10} shadow card track={`line${i}`} sweep={go(t, on[i] + 2, 16)}>
                  <ChatBox w={LINE} scale={1}>
                    <ServerLine player={c.player} product={c.product} />
                  </ChatBox>
                </Plane3D>
              );
            })}
            <Headline lines={lines} sub={sub} size={size} tint={tint} />
          </Stage>
        </Camera>
      );
    },
    cues: sales.map((c, i): Cue => ({ at: Math.round(beat(c.at)), sound: "pop", event: `chat: ${c.player} bought ${c.product}`, gain: 1 - (i % 3), pan: [-0.15, 0.2, 0][i % 3] })),
  };
};
