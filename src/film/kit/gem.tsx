import { Img } from "remotion";
import { asset } from "../core/asset";
import { pick, type Layout } from "../core/layout";
import { PURPLE, type Tint } from "../core/ui";
import { useTrack } from "./blur";
import { see, useCamera } from "./camera";
import { clamp01, mix } from "./ease";

// The thread of every ad: the picture of the rank, which one player buys. It lives on the frame and not in the world,
// so it can cross from one shot into the next at the same place.
export type Spot = { x: number; y: number; s: number };
export const GEM = asset("/demo/items/mvp-rank.png");
// Where shots hand it over: filling the frame, and at the place of the logo on the end card.
export const lensOf = (L: Layout): Spot => ({ x: L.W / 2, y: L.H / 2, s: 2100 });
export const restOf = (L: Layout): Spot => pick(L, { x: 960, y: 196, s: 150 }, { x: 505, y: 345, s: 250 });

// Where a point of the world is on the frame, with a half width given in the world's px.
export const useSpot = () => {
  const { m } = useCamera();
  return (p: { x: number; y: number; z: number }, half: number): Spot => {
    const c = see(m, p.x, p.y, p.z);
    return { x: c.x, y: c.y, s: half * c.k };
  };
};
// From one spot to another; `lift` bows the way up, in px.
export const between = (a: Spot, b: Spot, p: number, lift = 0): Spot => (p >= 1 ? b : p <= 0 ? a : { x: mix(a.x, b.x, p), y: mix(a.y, b.y, p) - lift * Math.sin(Math.PI * clamp01(p)), s: a.s * (b.s / a.s) ** p });

export const Gem: React.FC<{ at: Spot; spin?: number; tilt?: number; glow?: number; opacity?: number; tint?: Tint; z?: number; track?: string }> = ({ at, spin = 0, tilt = 0, glow = 0, opacity = 1, tint = PURPLE, z = 7000, track = "gem" }) => {
  const tracked = useTrack();
  const { x, y, s } = at;
  if (opacity <= 0.002) return null;
  return (
    <div {...tracked(track, x, y, s / 100)} style={{ position: "absolute", left: x, top: y, width: 0, height: 0, opacity, zIndex: z }}>
      {glow > 0 ? <div style={{ position: "absolute", left: -s * 1.5, top: -s * 1.5, width: s * 3, height: s * 3, background: `radial-gradient(closest-side, ${tint.b}, transparent)`, opacity: glow }} /> : null}
      <Img src={GEM} style={{ position: "absolute", width: s * 2, left: -s, top: -s * 0.625, maxWidth: "none", transform: `perspective(${s * 4}px) rotateY(${spin}deg) rotateZ(${tilt}deg)` }} />
    </div>
  );
};
