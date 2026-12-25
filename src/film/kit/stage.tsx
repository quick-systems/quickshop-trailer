import { AbsoluteFill, useCurrentFrame } from "remotion";
import { pick, useLayout } from "../core/layout";
import { INK, PURPLE } from "../core/ui";
import { IslandView, NameTag, type IslandViewProps, type TagProps } from "../island/view";
import { MEADOW } from "../island/voxel";
import { useTrack } from "./blur";
import { layer, see, useCamera } from "./camera";
import { decay, go, SWING } from "./ease";

// The room: deep black with one wide light behind the hero, which swings against the camera.
export const Stage: React.FC<{ glow?: number; children?: React.ReactNode }> = ({ glow = 1, children }) => {
  const { lens } = useCamera();
  const L = useLayout();
  const tracked = useTrack();
  const x = pick(L, 69, 47) - lens.yaw * 0.9;
  const y = pick(L, 50, 55) + lens.pitch * 0.7;
  return (
    <AbsoluteFill style={{ background: INK, overflow: "hidden" }}>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse ${pick(L, 46, 92)}% ${pick(L, 74, 44)}% at ${x}% ${y}%, ${PURPLE.a}, transparent 74%)`, opacity: 0.38 * glow }} />
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 90% 26% at ${100 - x * 0.8}% 108%, ${PURPLE.b}, transparent 72%)`, opacity: 0.16 * glow }} />
      <div {...tracked("camera", -lens.yaw * 26 - lens.x, lens.pitch * 26 - lens.y, lens.zoom * Math.exp(-lens.z / 2200))} />
      {children}
    </AbsoluteFill>
  );
};

// A pool of soft light behind an object of the world.
export const Halo: React.FC<{ x: number; y: number; z?: number; size: number; strength: number; colour?: string; over?: number }> = ({ x, y, z = 0, size, strength, colour = PURPLE.b, over = -30 }) => {
  const { m } = useCamera();
  const p = see(m, x, y, z);
  const s = size * p.k;
  if (strength <= 0.01) return null;
  return <div data-loose="" style={{ position: "absolute", left: p.x - s, top: p.y - s, width: s * 2, height: s * 2, background: `radial-gradient(closest-side, ${colour}, transparent)`, opacity: strength, zIndex: layer(p.w) + over }} />;
};

// The island as an object of the world: it turns with the camera and keeps its size against the planes next to it.
export type IslandPose = { x: number; y: number; z: number; size: number; yaw: number; pitch: number };
const RASTER = 2;
export const useIslandPose = (at: IslandPose) => {
  const { m, lens } = useCamera();
  const p = see(m, at.x, at.y, at.z);
  return { p, k: (at.size * p.k) / RASTER, pose: { x: 0, y: 0, s: RASTER, yaw: at.yaw + lens.yaw, pitch: at.pitch + lens.pitch } };
};
type IslandProps = Omit<IslandViewProps, "pose"> & { at: IslandPose; track?: string; over?: number; tag?: TagProps };
export const Island3D: React.FC<IslandProps> = ({ at, track, over = 0, opacity = 1, tag, spec = MEADOW, ...rest }) => {
  const { p, k, pose } = useIslandPose(at);
  const tracked = useTrack();
  if (p.w < 0.1 || opacity <= 0.002) return null;
  return (
    <div data-isle="" {...tracked(track, p.x, p.y, p.k)} style={{ position: "absolute", left: p.x, top: p.y, width: 0, height: 0, opacity, zIndex: layer(p.w) + over, transform: `scale(${k})` }}>
      <IslandView pose={pose} spec={spec} {...rest} />
      {tag ? <NameTag {...tag} pose={pose} spec={spec} size={tag.size / k} /> : null}
    </div>
  );
};

// The pointer over a point of the world. It comes, presses, leaves a ring where it clicked, and goes.
export type CursorStop = { at: number; x: number; y: number; z: number; travel?: number };
export const Cursor3D: React.FC<{ stops: CursorStop[]; from: number; to: number; clicks?: number[]; size?: number; travel?: number }> = ({ stops, from, to, clicks = [], size = 104, travel = 14 }) => {
  const t = useCurrentFrame();
  const { m } = useCamera();
  const tracked = useTrack();
  if (t < from || t > to) return null;
  let q = stops[0] as Omit<CursorStop, "at">;
  for (const s of stops.slice(1)) {
    const way = s.travel ?? travel;
    const p = go(t, s.at - way, way, SWING);
    const bow = Math.sin(Math.PI * p) * 0.12;
    q = { x: q.x + (s.x - q.x) * p - (s.y - q.y) * bow, y: q.y + (s.y - q.y) * p + (s.x - q.x) * bow, z: q.z + (s.z - q.z) * p };
  }
  const c = see(m, q.x, q.y, q.z);
  const press = clicks.reduce((v, a) => Math.max(v, pressed(t, a)), 0);
  const o = go(t, from, 5) * (1 - go(t, to - 6, 6));
  return (
    <div {...tracked("cursor", c.x, c.y, 1)} style={{ position: "absolute", left: c.x, top: c.y, zIndex: 9300, opacity: o }}>
      {clicks.map((a) => {
        const r = go(t, a, 14);
        return t >= a && r < 1 ? <div key={a} style={{ position: "absolute", left: -size * 0.8, top: -size * 0.8, width: size * 1.6, height: size * 1.6, borderRadius: "50%", border: "5px solid #fff", opacity: 0.6 * (1 - r), transform: `scale(${0.2 + 0.8 * r})` }} /> : null;
      })}
      <svg width={size} height={size} viewBox="0 0 24 24" style={{ position: "absolute", left: -size * 0.16, top: -size * 0.1, transform: `scale(${1 - 0.16 * press})`, transformOrigin: "16% 10%", filter: "drop-shadow(0 8px 12px rgba(0,0,0,0.55))" }}>
        <path d="M4 2.5 L4 19.2 L8.4 15.1 L11.3 21.6 L14.2 20.3 L11.4 14 L17.4 13.6 Z" fill="#fff" stroke="#0b0b0f" strokeWidth="1.3" strokeLinejoin="round" />
      </svg>
    </div>
  );
};
export const pressed = (t: number, at: number) => (t < at - 3 || t > at + 7 ? 0 : t <= at ? (t - at + 3) / 3 : decay(t, at, 14));
