import { random, useCurrentFrame } from "remotion";
import { PURPLE, type Tint } from "../core/ui";
import { see, useCamera } from "./camera";
import { decay } from "./ease";
import { between, type Spot } from "./gem";
import { BEAT, beat } from "./time";

// What keeps a shot moving while its headline stands: thumps of the camera on the beat, pieces that fly off a hit, light behind a flight.

// Up within two frames, on its frame at full strength, then gone.
export const thump = (t: number, at: number, frames = 10) => (t < at - 2 ? 0 : t < at ? ((t - at + 2) / 2) ** 2 : decay(t, at, frames));
// A thump every so many beats of the shot, from one beat to another.
export const pulse = (t: number, from: number, every: number, to = 1e6, frames = 10) => {
  const k = Math.floor((t / BEAT - from) / every);
  return Math.max(...[k, k + 1].map((i) => (i < 0 || from + i * every > to ? 0 : thump(t, Math.round(beat(from + i * every)), frames))));
};
// A panel that has just been turned or hit swings out, in degrees.
export const wobble = (t: number, at: number, size = 8) => (t < at ? 0 : size * Math.sin((t - at) * 0.42) * decay(t, at, 22));

const CHIPS = ["#41f0c0", "#b4ffe9", "#1fbf95", "#ffffff", "#7cf5d3"];
const LAST = 30;
// Pixels of the rank, blown off a point of the world. They stay behind every headline, and with `under` behind the panels as well.
export const Shards: React.FC<{ at: number; x: number; y: number; z: number; count?: number; power?: number; size?: number; up?: number; seed?: string; under?: boolean }> = ({ at, x, y, z, count = 26, power = 60, size = 26, up = 0.35, seed = "shard", under }) => {
  const t = useCurrentFrame();
  const { m } = useCamera();
  if (t < at || t > at + LAST) return null;
  const u = t - at;
  const far = 8 * (1 - Math.exp(-u / 8));
  return (
    <div data-loose="">
      {Array.from({ length: count }, (_, i) => {
        const r = (k: string) => random(`${seed}${k}${i}`);
        const a = r("a") * Math.PI * 2;
        const v = power * (0.35 + 0.9 * r("v"));
        const p = see(m, x + Math.cos(a) * v * far, y + (Math.sin(a) - up) * v * far + 0.42 * u * u, z + (r("z") - 0.3) * v * far * 1.2);
        if (p.w < 0.2) return null;
        const s = size * (0.4 + 0.8 * r("s")) * p.k * (1 - 0.5 * (u / LAST));
        return <div key={i} style={{ position: "absolute", left: p.x - s / 2, top: p.y - s / 2, width: s, height: s, zIndex: under ? 3000 : 6900, background: CHIPS[i % CHIPS.length], opacity: 1 - (u / LAST) ** 2, transform: `rotate(${r("r") * 360 + u * (r("w") - 0.5) * 40}deg)` }} />;
      })}
    </div>
  );
};

// The light a flight leaves behind, from where the rank was a moment ago to where it is.
export const Streak: React.FC<{ a: Spot; b: Spot; p: number; lift?: number; tint?: Tint }> = ({ a, b, p, lift = 0, tint = PURPLE }) => {
  if (p <= 0.02 || p >= 0.995) return null;
  const head = between(a, b, p, lift);
  const tail = between(a, b, Math.max(0, p - 0.45), lift);
  const [dx, dy] = [head.x - tail.x, head.y - tail.y];
  const far = Math.hypot(dx, dy);
  if (far < 24) return null;
  const w = Math.min(head.s, 260) * 0.95;
  return (
    <div data-loose="" style={{ position: "absolute", left: head.x, top: head.y, width: 0, height: 0, zIndex: 6950, transform: `rotate(${(Math.atan2(dy, dx) * 180) / Math.PI}deg)` }}>
      <div style={{ position: "absolute", left: -far, top: -w / 2, width: far, height: w, borderRadius: w, background: `linear-gradient(90deg, transparent, color-mix(in srgb, ${tint.b} 60%, transparent) 55%, #b4ffe9)`, opacity: 0.55 * Math.sin(Math.PI * p), maskImage: "linear-gradient(transparent, #000 50%, transparent)" }} />
    </div>
  );
};
