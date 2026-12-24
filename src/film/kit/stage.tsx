import { AbsoluteFill, Img, random, useCurrentFrame, useVideoConfig } from "remotion";
import { INK, PURPLE, type Tint } from "../core/ui";
import { IslandView, NameTag, type IslandViewProps } from "../island/view";
import { HOME, type IslandSpec } from "../island/voxel";
import { useTrack } from "./blur";
import { cssMatrix, matrixOf, modelOf, move, see, useCamera, type Pose, layer } from "./camera";
import { clamp01, decay, go, pop, SWING, ATTACK } from "./ease";

// The room every shot stands in: deep black, one wide light that swings with the camera, and dust that gives its moves a depth.
// The light of a stage alone. It stands behind a picture that is still smaller than the frame.
export const Backdrop: React.FC<{ tint?: Tint }> = ({ tint = PURPLE }) => {
  const { width: W, height: H } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: INK }}>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse ${W > H ? 60 : 95}% 58% at 50% 34%, ${tint.a}, transparent 72%)`, opacity: 0.62 }} />
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 80% 32% at 50% 108%, ${tint.b}, transparent 72%)`, opacity: 0.24 }} />
    </AbsoluteFill>
  );
};

export const Stage: React.FC<{ tint?: Tint; glow?: number; children?: React.ReactNode }> = ({ tint = PURPLE, glow = 1, children }) => {
  const { lens, W, H } = useCamera();
  const tracked = useTrack();
  const x = 50 - lens.yaw * 0.7;
  const y = 34 + lens.pitch * 0.5;
  return (
    <AbsoluteFill style={{ background: INK, overflow: "hidden" }}>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse ${W > H ? 60 : 95}% 58% at ${x}% ${y}%, ${tint.a}, transparent 72%)`, opacity: 0.62 * glow }} />
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 80% 32% at ${100 - x}% 108%, ${tint.b}, transparent 72%)`, opacity: 0.24 * glow }} />
      <div {...tracked("camera", -lens.yaw * 26, lens.pitch * 26, lens.zoom * Math.exp(-lens.z / 2200))} />
      <Dust tint={tint} />
      {children}
    </AbsoluteFill>
  );
};

// Specks fixed in the world. The field repeats around the lens, so it never runs out.
const COUNT = 70;
const BOX = { x: 2600, y: 3000, z: 3000 };
const wrap = (v: number, size: number) => ((((v + size / 2) % size) + size) % size) - size / 2;
const Dust: React.FC<{ tint: Tint }> = ({ tint }) => {
  const t = useCurrentFrame();
  const { m, lens } = useCamera();
  return (
    <div data-loose="">
      {Array.from({ length: COUNT }, (_, i) => {
        const r = (k: string) => random(`dust${k}${i}`);
        const x = lens.x + wrap(r("x") * BOX.x - lens.x, BOX.x);
        const y = lens.y + wrap(r("y") * BOX.y - t * (0.5 + r("v")) - lens.y, BOX.y);
        const z = lens.z + wrap(r("z") * BOX.z - lens.z, BOX.z) - 300;
        const p = see(m, x, y, z);
        if (p.w < 0.25) return null;
        const size = (2 + 4 * r("s")) * p.k;
        const edge = 1 - clamp01((Math.abs(wrap(r("z") * BOX.z - lens.z, BOX.z)) - BOX.z * 0.38) / (BOX.z * 0.12));
        return <div key={i} style={{ position: "absolute", left: p.x - size / 2, top: p.y - size / 2, width: size, height: size, borderRadius: "50%", background: i % 3 ? "#fff" : tint.b, opacity: (0.14 + 0.34 * r("o")) * edge * clamp01((p.w - 0.25) * 3) }} />;
      })}
    </div>
  );
};

// The island as an object of the world: it turns with the camera and keeps its size against the planes next to it.
export type IslandPose = { x: number; y: number; z: number; size: number; yaw: number; pitch: number };
const RASTER = 2;
export const useIslandPose = (at: IslandPose) => {
  const { m, lens } = useCamera();
  const p = see(m, at.x, at.y, at.z);
  return { p, k: (at.size * p.k) / RASTER, pose: { x: 0, y: 0, s: RASTER, yaw: at.yaw + lens.yaw, pitch: at.pitch + lens.pitch } };
};
type IslandProps = Omit<IslandViewProps, "pose"> & { at: IslandPose; track?: string; turn?: number; over?: number; tag?: { rank?: string; name: string; size: number; pop?: number } };
export const Island3D: React.FC<IslandProps> = ({ at, track, turn = 0, over = 0, opacity = 1, tag, spec = HOME, ...rest }) => {
  const { p, k, pose } = useIslandPose(at);
  const tracked = useTrack();
  if (p.w < 0.1 || opacity <= 0.002) return null;
  return (
    <div data-isle="" {...tracked(track, p.x, p.y, p.k)} style={{ position: "absolute", left: p.x, top: p.y, width: 0, height: 0, opacity, zIndex: layer(p.w) + over, transform: `perspective(1700px) rotateY(${turn}deg) scale(${k})` }}>
      <IslandView pose={pose} spec={spec} {...rest} />
      {tag ? <NameTag pose={pose} spec={spec} rank={tag.rank} name={tag.name} size={tag.size * (tag.pop ?? 1)} /> : null}
    </div>
  );
};
export type { IslandSpec };

// An object that travels through the world, facing the lens. `spin` turns it on its own axis.
export const Flyer: React.FC<{ src: string; at: { x: number; y: number; z: number }; size: number; spin?: number; tilt?: number; opacity?: number; glow?: number; tint?: Tint; over?: number; track?: string }> = ({ track = "item", src, at, size, spin = 0, tilt = 0, opacity = 1, glow = 0, tint = PURPLE, over = 0 }) => {
  const { m } = useCamera();
  const tracked = useTrack();
  const p = see(m, at.x, at.y, at.z);
  if (p.w < 0.12 || opacity <= 0.002) return null;
  const s = size * p.k;
  return (
    <div {...tracked(track, p.x, p.y, p.k)} style={{ position: "absolute", left: p.x, top: p.y, width: 0, height: 0, opacity, zIndex: layer(p.w) + over }}>
      {glow > 0 ? <div style={{ position: "absolute", left: -s * 1.5, top: -s * 1.5, width: s * 3, height: s * 3, background: `radial-gradient(closest-side, ${tint.b}, transparent)`, opacity: glow }} /> : null}
      <Img data-item={track} src={src} style={{ position: "absolute", width: s * 2, left: -s, top: -s * 0.625, maxWidth: "none", transform: `perspective(${s * 4}px) rotateY(${spin}deg) rotateZ(${tilt}deg)` }} />
    </div>
  );
};

// An impact: one soft bloom and a ring running out over the ground. Never repeats within a second, so it cannot strobe.
export const Impact: React.FC<{ at: number; x: number; y: number; z: number; size: number; tint?: Tint; flat?: number; over?: number }> = ({ at, x, y, z, size, tint = PURPLE, flat = 72, over = 0 }) => {
  const t = useCurrentFrame();
  const { m } = useCamera();
  if (t < at || t > at + 40) return null;
  const p = see(m, x, y, z);
  const bloom = decay(t, at, 22);
  const r = go(t, at, 30, ATTACK);
  const s = size * p.k;
  const ring = matrixOf(m, matrixOf(modelOf({ x, y, z, rx: flat, scale: 0.2 + r * 1.1 }), move(-size, -size, 0)));
  return (
    <>
      <div style={{ position: "absolute", left: 0, top: 0, width: size * 2, height: size * 2, borderRadius: "50%", transformOrigin: "0 0", transform: cssMatrix(ring), border: `${10 * (1 - r) + 2}px solid #efe2ff`, boxShadow: `0 0 60px ${tint.b}, inset 0 0 60px ${tint.b}`, opacity: 0.8 * (1 - r), zIndex: layer(p.w) + over }} />
      <div style={{ position: "absolute", left: p.x - s * 2.4, top: p.y - s * 2.4, width: s * 4.8, height: s * 4.8, background: `radial-gradient(closest-side, rgba(255,246,255,0.95), ${tint.b} 26%, transparent)`, opacity: 0.6 * bloom, zIndex: 9000 }} />
    </>
  );
};

// Hand held weight after a hit: a few pixels, gone in half a second.
export const shake = (t: number, at: number, size = 16) => {
  const d = decay(t, at, 14) * size;
  return { x: d * Math.sin((t - at) * 2.1), y: d * Math.cos((t - at) * 2.7) };
};

// The pointer over a point of the world. It rests, presses, and leaves a ring where it clicked.
export type CursorStop = { at: number; x: number; y: number; z: number };
export const Cursor3D: React.FC<{ stops: CursorStop[]; from: number; to: number; clicks?: number[]; size?: number; travel?: number }> = ({ stops, from, to, clicks = [], size = 92, travel = 16 }) => {
  const t = useCurrentFrame();
  const { m } = useCamera();
  if (t < from || t > to) return null;
  let q = stops[0] as Omit<CursorStop, "at">;
  for (const s of stops.slice(1)) {
    const p = go(t, s.at - travel, travel, SWING);
    const bow = Math.sin(Math.PI * p) * 0.12;
    q = { x: q.x + (s.x - q.x) * p - (s.y - q.y) * bow, y: q.y + (s.y - q.y) * p + (s.x - q.x) * bow, z: q.z + (s.z - q.z) * p };
  }
  const c = see(m, q.x, q.y, q.z);
  const press = clicks.reduce((v, a) => Math.max(v, pressed(t, a)), 0);
  const o = go(t, from, 5) * (1 - go(t, to - 6, 6));
  return (
    <div style={{ position: "absolute", left: c.x, top: c.y, zIndex: 9500, opacity: o }}>
      {clicks.map((a) => {
        const r = go(t, a, 16);
        return t >= a && r < 1 ? <div key={a} style={{ position: "absolute", left: -size, top: -size, width: size * 2, height: size * 2, borderRadius: "50%", border: "5px solid #fff", opacity: 0.8 * (1 - r), transform: `scale(${0.15 + r})` }} /> : null;
      })}
      <svg width={size} height={size} viewBox="0 0 24 24" style={{ position: "absolute", left: -size * 0.16, top: -size * 0.1, transform: `scale(${1 - 0.2 * press})`, transformOrigin: "16% 10%", filter: "drop-shadow(0 8px 12px rgba(0,0,0,0.55))" }}>
        <path d="M4 2.5 L4 19.2 L8.4 15.1 L11.3 21.6 L14.2 20.3 L11.4 14 L17.4 13.6 Z" fill="#fff" stroke="#0b0b0f" strokeWidth="1.3" strokeLinejoin="round" />
      </svg>
    </div>
  );
};
export const pressed = (t: number, at: number) => (t < at - 2 || t > at + 6 ? 0 : t <= at ? (t - at + 2) / 2 : 1 - (t - at) / 6);

// Two objects in one place turn into each other on their edge: the first shows until 90 degrees, the second from there.
export const flip = (t: number, at: number, frames = 16) => {
  const p = go(t, at - frames / 2, frames, SWING);
  return { p, first: p < 0.5, second: p >= 0.5, out: 180 * p, back: -180 * (1 - p) };
};
export type { Pose };
export { pop };
