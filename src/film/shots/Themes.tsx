import { Img, staticFile, useCurrentFrame } from "remotion";
import themes from "../generated/themes.json";
import { sans } from "../core/fonts";
import { pick, useLayout, type Layout } from "../core/layout";
import { Chip } from "../core/ui";
import { useTrack } from "../kit/blur";
import { Camera } from "../kit/camera";
import { clamp01, come, go, mix, SETTLE } from "../kit/ease";
import { Headline, type Shot, type ShotProps } from "../kit/reel";
import { Stage } from "../kit/stage";
import type { Word } from "../kit/text";
import { beat, hit } from "../kit/time";
import type { Cue } from "../Sound";

const NAMES = Object.fromEntries(Object.entries(themes as Record<string, { meta: { name: string } }>).map(([id, d]) => [id, d.meta.name]));
export const THEMES = Object.keys(NAMES);
// These need a paid plan.
export const PREMIUM = new Set(["forge", "prism", "realm", "nebula", "obsidian"]);
const LIGHT = ["sakura", "concrete", "kingdom", "daylight", "grove", "confetti", "ink", "lagoon", "raster", "fjord"];

type Plan = {
  // The beat a theme lights up on.
  lit: readonly (readonly [at: number, theme: string])[];
  lines: readonly (readonly Word[])[];
  // Of the headline, in 16:9 and 9:16.
  size?: readonly [number, number];
  // How fast the rows run: enough for all 23 themes to pass while the scene lasts.
  pace?: number;
};

// Rows fill the frame from top to bottom with the same space around every card, so only the left and the right edge cut them.
const GAP = 24;
const wallOf = (L: Layout) => {
  const rows = pick(L, 3, 5);
  const h = (L.H - GAP * (rows + 1)) / rows;
  const w = (h * 4) / 3;
  return { W: L.W, rows, w, h, step: w + GAP, themes: pick(L, [8, 7, 8], [5, 4, 4, 5, 5]), lit: pick(L, [1, 0, 2, 1], [2, 3, 2, 3]), target: pick(L, 1340, 500), reach: pick(L, 120, 160) };
};
const SPEED = [7.2, 8, 7.6, 8.4, 7];
const dir = (row: number) => (row % 2 ? 1 : -1);
// From rest to full speed while the scene comes in, then constant.
const RAMP = 16;
const run = (row: number, t: number, pace: number) => {
  const u = Math.max(0, t + 5);
  return dir(row) * SPEED[row] * pace * (u < RAMP ? (u * u) / (2 * RAMP) : u - RAMP / 2);
};
const PEAK = 8;

type Row = { ids: string[]; from: number; lit: Map<number, number> };
type Wall = ReturnType<typeof wallOf>;
const turn = (slot: number, n: number) => ((slot % n) + n) % n;
// How many cards of a row come well into the frame while the scene runs.
const count = (wall: Wall, r: number, from: number, len: number, pace: number) => {
  const [a, b] = [0, run(r, len, pace)].sort((p, q) => p - q);
  const edge = wall.w * 0.1;
  return Math.floor((wall.W + edge - a - from) / wall.step) - Math.ceil((-edge - b - from) / wall.step) + 1;
};
// Deals the themes to the rows, light next to dark, so that every theme that lights up is near the middle on its beat.
// A row repeats only after all its themes, which is wider than the frame. Each row starts where it shows the most of them.
const deal = (wall: Wall, { lit, pace = 1 }: Plan, len: number): Row[] => {
  const rows = wall.themes.map((n): Row => ({ ids: Array.from({ length: n }, () => ""), from: 0, lit: new Map() }));
  const events = lit.map(([at, id], i) => ({ at, id, r: wall.lit[i % wall.lit.length] }));
  rows.forEach((row, r) => {
    const first = events.find((e) => e.r === r);
    const middle = first ? wall.target - run(r, hit(first.at) + PEAK, pace) : r * 0.37 * wall.step;
    const reach = first ? wall.reach : wall.step / 2;
    let best = -1;
    for (let d = 0; d <= reach; d += 5)
      for (const from of [middle + d, middle - d]) {
        const n = Math.min(row.ids.length, count(wall, r, from, len, pace));
        if (n > best) [best, row.from] = [n, from];
      }
  });
  for (const { at, id, r } of events) {
    const slot = Math.round((wall.target - run(r, hit(at) + PEAK, pace) - rows[r].from) / wall.step);
    rows[r].lit.set(slot, at);
    rows[r].ids[turn(slot, rows[r].ids.length)] = id;
  }
  const used = new Set(lit.map(([, id]) => id));
  const free = { light: LIGHT.filter((id) => !used.has(id)), dark: THEMES.filter((id) => !used.has(id) && !LIGHT.includes(id)) };
  for (const [r, row] of rows.entries()) {
    const known = row.ids.findIndex(Boolean);
    const odd = known < 0 ? r % 2 : (LIGHT.includes(row.ids[known]) ? 1 : 0) ^ (known % 2);
    row.ids = row.ids.map((id, k) => id || ((k + odd) % 2 ? (free.light.shift() ?? free.dark.shift()) : (free.dark.shift() ?? free.light.shift())) || "");
  }
  return rows;
};

const Card: React.FC<{ id: string; w: number; h: number; lit: number; label: number; named: number }> = ({ id, w, h, lit, label, named }) => (
  <>
    <Img src={staticFile(`plates/${id}-card.jpg`)} style={{ position: "absolute", inset: 0, width: w, height: h, borderRadius: 26 }} />
    <div style={{ position: "absolute", inset: 0, borderRadius: 26, background: "#07050d", opacity: 0.5 * (1 - lit) }} />
    <div style={{ position: "absolute", inset: 0, borderRadius: 26, boxShadow: `inset 0 0 0 2px rgba(255,255,255,${mix(0.12, 0.6, lit)})` }} />
    <div style={{ position: "absolute", left: 16, bottom: 16, height: label * 1.62, padding: `0 ${label * 0.6}px`, borderRadius: label * 0.5, display: "flex", alignItems: "center", gap: label * 0.4, background: "rgba(8,6,14,0.86)", fontFamily: sans, fontSize: label, fontWeight: 650, letterSpacing: "-0.02em", color: `rgba(255,255,255,${mix(0.72, 1, lit)})`, whiteSpace: "nowrap", opacity: named }}>
      {NAMES[id]}
      {PREMIUM.has(id) ? <Chip size={label * 0.62} tone="pro">Pro</Chip> : null}
    </div>
  </>
);

// The wall of every theme fills the frame and its rows run against each other. On a beat one theme near the middle lights up, then settles back.
const makeView = (plan: Plan): React.FC<ShotProps> =>
  function Themes({ tint, len }) {
    const t = useCurrentFrame();
    const L = useLayout();
    const tracked = useTrack();
    const wall = wallOf(L);
    const pace = plan.pace ?? 1;
    const size = plan.size ? pick(L, ...plan.size) : pick(L, 128, 135);
    // A soft shade behind the headline only: the wall stays visible on every side of it.
    const middle = pick(L, L.H / 2, L.top + (plan.lines.length * size * 1.02) / 2);
    const shade = `radial-gradient(ellipse ${pick(L, 1080, 1000)}px ${pick(L, 400, 520)}px at ${pick(L, 440, 450)}px ${middle}px, rgba(5,5,7,0.88) 0, rgba(5,5,7,0.82) 42%, rgba(5,5,7,0.4) 72%, transparent)`;
    // A name that passes behind the headline steps back, so the two never read as one text.
    const label = pick(L, 27, 33);
    const words = plan.lines.map((line) => line.map(([word]) => word).join(" ").length);
    const text = { right: L.left + Math.max(...words) * size * 0.54, half: (plan.lines.length * size * 1.02) / 2 + 26 };
    const named = (x: number, y: number) => {
      const [left, top] = [x - wall.w / 2 + 16, y + wall.h / 2 - 16 - label * 1.62];
      const level = Math.max(top - middle - text.half, middle - text.half - top - label * 1.62);
      return clamp01(Math.max(level / 10, (left - text.right) / 90));
    };
    return (
      <Camera lens={{}}>
        <Stage tint={tint}>
          {deal(wall, plan, len).map((row, r) => {
            const shift = row.from + run(r, t, pace);
            const id = (slot: number) => row.ids[turn(slot, row.ids.length)];
            const first = Math.floor(-(shift + wall.w) / wall.step);
            return Array.from({ length: Math.ceil(L.W / wall.step) + 2 }, (_, i) => {
              const slot = first + i;
              const x = shift + slot * wall.step;
              if (x < -wall.w * 0.6 || x > L.W + wall.w * 0.6) return null;
              const at = row.lit.get(slot);
              const from = at === undefined ? 0 : hit(at);
              const lit = at === undefined ? 0 : come(t, from, 7) * (1 - go(t, from + 11, 12, SETTLE));
              const y = GAP + wall.h / 2 + r * (wall.h + GAP);
              return (
                <div key={`${r}:${slot}`} {...tracked(at === undefined ? undefined : `lit${from}`, x, y, 1)} data-card={lit > 0.02 ? id(slot) : undefined} style={{ position: "absolute", left: 0, top: 0, width: wall.w, height: wall.h, transform: `translate3d(${x - wall.w / 2}px, ${y - wall.h / 2}px, 0) scale(${1 + 0.1 * lit})`, zIndex: lit > 0.02 ? 7600 : 100, borderRadius: 26, boxShadow: lit > 0.02 ? `0 30px 90px rgba(0,0,0,${0.8 * lit})` : undefined }}>
                  <Card id={id(slot)} w={wall.w} h={wall.h} lit={clamp01(lit)} label={label} named={Math.max(named(x, y), clamp01(lit))} />
                </div>
              );
            });
          })}
          <div style={{ position: "absolute", inset: 0, zIndex: 7000, background: shade }} />
          <Headline lines={plan.lines} size={size} tint={tint} />
        </Stage>
      </Camera>
    );
  };

const makeCues = ({ lit }: Plan): Cue[] => [
  { at: 1, sound: "sub", event: "the wall of 23 themes stands", gain: -6, duck: 1.5 },
  ...lit.flatMap(([at, id], i): Cue[] => [
    { at: Math.round(beat(at)), sound: "pop", event: `${id} lights up`, gain: -2 - (i % 2), pan: i % 2 ? 0.2 : -0.1 },
    { at: Math.round(beat(at)) + 1, sound: "tick", event: `${id} comes forward`, gain: 0, pan: i % 2 ? 0.2 : -0.1 },
  ]),
];

export const themesShot = (plan: Plan): Pick<Shot, "View" | "cues"> => ({ View: makeView(plan), cues: makeCues(plan) });
