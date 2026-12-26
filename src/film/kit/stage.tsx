import { AbsoluteFill, useCurrentFrame } from "remotion";
import { pick, useLayout } from "../core/layout";
import { INK, PURPLE } from "../core/ui";
import { useTrack } from "./blur";
import { see, useCamera } from "./camera";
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

// Darkness behind a headline while the world fills the frame: what comes near the words sinks into it. In 16:9 it lies on the left, in 9:16 on top.
export const Shade: React.FC<{ on?: number; reach?: number; strength?: number }> = ({ on = 1, reach = 1, strength = 0.94 }) => {
  const L = useLayout();
  if (on <= 0.002) return null;
  const at = (v: number, o: number) => `rgba(5,5,7,${(o * strength).toFixed(3)}) ${(v * reach).toFixed(1)}%`;
  return <div data-loose="" style={{ position: "absolute", inset: 0, zIndex: 8950, opacity: on, background: pick(L, `linear-gradient(90deg, ${at(0, 1)}, ${at(33, 0.94)}, ${at(44, 0.6)}, ${at(53, 0.22)}, ${at(63, 0)})`, `linear-gradient(180deg, ${at(0, 1)}, ${at(25, 0.94)}, ${at(33, 0.62)}, ${at(40, 0.22)}, ${at(47, 0)})`) }} />;
};
