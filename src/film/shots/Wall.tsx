import { Img, staticFile, useCurrentFrame } from "remotion";
import themes from "../generated/themes.json";
import { pick, useLayout, type Layout } from "../core/layout";
import { useTrack } from "../kit/blur";
import { Camera } from "../kit/camera";
import { clamp01, go, mix, SETTLE, SWING } from "../kit/ease";
import { pulse, Shards, Streak, thump } from "../kit/energy";
import { between, Gem, lensOf, type Spot } from "../kit/gem";
import { Line } from "../kit/line";
import type { Shot, ShotProps } from "../kit/reel";
import { Impact, Stage } from "../kit/stage";
import { beat } from "../kit/time";
import type { Cue } from "../Sound";

// Every theme on a leaning wall whose rows run against each other. The rank dives into it, a ring of light runs out over the cards,
// and on the beat one of them stands out.
const ALL = Object.keys(themes);
export const THEMES = ALL.length;
const LIGHT = new Set(["sakura", "concrete", "kingdom", "daylight", "grove", "confetti", "ink", "lagoon", "raster", "fjord"]);
// Light next to dark.
const DEALT = ((light, dark) => ALL.map((_, i) => (i % 2 ? (light.shift() ?? dark.shift()!) : (dark.shift() ?? light.shift()!))))(ALL.filter((id) => LIGHT.has(id)), ALL.filter((id) => !LIGHT.has(id)));

const GAP = 26;
const wallOf = (L: Layout) => {
  const rows = pick(L, 5, 7);
  const w = pick(L, 440, 430);
  const h = (w * 3) / 4;
  const perRow = Math.ceil(THEMES / rows) + 1;
  return { rows, w, h, step: w + GAP, perRow, W: L.W * pick(L, 1.5, 2.1) };
};
const HIT = 7;
type Plan = { rows: readonly string[]; size: readonly [wide: number, tall: number]; notes: { text: string; size: number; dim?: boolean }[] };

const makeView = ({ rows, size, notes }: Plan): React.FC<ShotProps> =>
  function Wall({ tint, len }) {
    const t = useCurrentFrame();
    const L = useLayout();
    const tracked = useTrack();
    const wall = wallOf(L);
    const lens = lensOf(L);
    const target: Spot = pick(L, { x: 1390, y: 560, s: 30 }, { x: 505, y: 1230, s: 30 });
    const dive = go(t, 0, HIT, SWING);
    const kick = pulse(t, 2, 2);
    const ring = go(t, HIT, 34, (x) => 1 - (1 - x) ** 2) * pick(L, 1900, 2100);
    const lean = {
      rx: mix(34, 16, go(t, 0, 16)) - 4 * go(t, 16, len, SETTLE),
      ry: mix(-30, -14, go(t, 0, 16)) + 24 * go(t, 14, len, SETTLE),
      rz: mix(-12, -7, go(t, 0, 16)) + 5 * go(t, 14, len, SETTLE),
      s: mix(1.5, pick(L, 1.08, 1.12), go(t, 0, 16)) * (1 + 0.022 * kick) * (1 + 0.8 * go(t, len - 7, 7, (x) => x * x)),
    };
    const shade = pick(L, "radial-gradient(ellipse 1000px 580px at 410px 560px, rgba(5,5,7,0.94) 0, rgba(5,5,7,0.9) 54%, rgba(5,5,7,0.35) 82%, transparent)", "radial-gradient(ellipse 1020px 620px at 430px 570px, rgba(5,5,7,0.94) 0, rgba(5,5,7,0.9) 58%, rgba(5,5,7,0.4) 82%, transparent)");
    return (
      <Camera lens={{}}>
        <Stage tint={tint} glow={1 + 0.3 * kick}>
          <div style={{ position: "absolute", left: L.W / 2, top: L.H / 2, width: 0, height: 0, zIndex: 100, transform: `perspective(1900px) rotateX(${lean.rx}deg) rotateY(${lean.ry}deg) rotateZ(${lean.rz}deg) scale(${lean.s})` }}>
            {Array.from({ length: wall.rows }, (_, r) => {
              const run = (r % 2 ? 1 : -1) * (6.5 + (r % 3)) * 1.5 * (t + 26 * go(t, -2, 22)) + r * 190;
              const first = Math.floor((-wall.W / 2 - run) / wall.step) - 1;
              const y = (r - (wall.rows - 1) / 2) * (wall.h + GAP);
              return Array.from({ length: Math.ceil(wall.W / wall.step) + 3 }, (_, i) => {
                const slot = first + i;
                const x = run + slot * wall.step;
                const id = DEALT[(((slot + r * wall.perRow) % THEMES) + THEMES) % THEMES];
                const far = Math.hypot(x + wall.w / 2 - (target.x - L.W / 2), y - (target.y - L.H / 2));
                const wave = Math.exp(-(((far - ring) / 230) ** 2)) * (1 - go(t, HIT + 20, 20, SETTLE)) * (t >= HIT ? 1 : 0);
                // A few near the middle of the free part answer the beat.
                const near = far < wall.w * 1.15 && (slot + r) % 2 === 0 ? kick : 0;
                const lit = clamp01(Math.max(wave, 0.85 * near));
                return (
                  <div key={`${r}:${slot}`} {...tracked(r === 2 && i === 3 ? "wall" : undefined, x, y, 1)} style={{ position: "absolute", left: x, top: y - wall.h / 2, width: wall.w, height: wall.h, transform: `scale(${1 + 0.07 * lit})`, zIndex: lit > 0.05 ? 2 : 1 }}>
                    <Img src={staticFile(`plates/${id}-card.jpg`)} style={{ position: "absolute", inset: 0, width: wall.w, height: wall.h, borderRadius: 24 }} />
                    <div style={{ position: "absolute", inset: 0, borderRadius: 24, background: "#07050d", opacity: 0.26 * (1 - lit), boxShadow: "inset 0 0 0 2px rgba(255,255,255,0.14)" }} />
                  </div>
                );
              });
            })}
          </div>
          <div style={{ position: "absolute", inset: 0, zIndex: 6000, background: shade, opacity: go(t, 0, 5) * (1 - go(t, len - 7, 5)) }} />
          {t < HIT ? (
            <>
              <Streak a={lens} b={target} p={dive} />
              <Gem at={between(lens, target, dive)} spin={360 * dive} glow={0.5} />
            </>
          ) : null}
          <Impact at={HIT} x={target.x - L.W / 2} y={target.y - L.H / 2} z={0} size={420} flat={20} bloom={0.8} />
          <Shards at={HIT} x={target.x - L.W / 2} y={target.y - L.H / 2} z={0} count={40} power={95} size={28} seed="wall" />
          <Line rows={rows} size={pick(L, ...size)} notes={notes} at={2} out={len - 7} tint={tint} />
          <div style={{ position: "absolute", inset: 0, zIndex: 7900, background: "#fff", opacity: 0.1 * thump(t, HIT, 8) }} />
        </Stage>
      </Camera>
    );
  };

const cues = (len: number): Cue[] => [
  { at: 0, to: HIT, sound: "whoosh", event: "rank dives into the wall", pan: "gem", gain: 1 },
  { at: HIT, sound: "impact", event: "light runs out over the themes", gain: 0, duck: 3 },
  { at: HIT, to: HIT + 34, sound: "sweep", event: "every card lights up in turn", gain: 0 },
  ...[2, 4, 6, 8].map((b, i): Cue => ({ at: Math.round(beat(b)), sound: "pop", event: "themes answer the beat", gain: -4, pan: i % 2 ? 0.2 : -0.1 })),
  { at: len - 7, to: len + 4, sound: "whoosh", event: "camera goes through the wall", gain: 2 },
];
export const wallShot = (plan: Plan): Pick<Shot, "View" | "cues"> => ({ View: makeView(plan), cues });
