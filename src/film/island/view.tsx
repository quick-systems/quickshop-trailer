import { useLayoutEffect, useRef } from "react";
import { random, useCurrentFrame } from "remotion";
import { PURPLE, type Tint } from "../core/ui";
import {
  HOME,
  Island,
  built,
  clamp,
  glowOf,
  project,
  rgba,
  smooth,
  type Glow,
  type IslandSpec,
} from "./voxel";

export type IslandPose = {
  x: number;
  y: number;
  s: number;
  yaw: number;
  pitch: number;
};

const PERSPECTIVE = 1800;
const PIXEL = '"QS Pixelify Sans", monospace';

// Where the player's feet and the space above his head land on screen.
export const anchorsOf = (pose: IslandPose, spec: IslandSpec = HOME) => {
  const b = built(spec);
  const at = (x: number, y: number, z: number) => {
    const q = project({ x, y, z }, pose.yaw, pose.pitch, pose.s, PERSPECTIVE);
    return { x: pose.x + q.x, y: pose.y + q.y, k: q.k };
  };
  return {
    feet: at(...b.axis),
    head: at(0, b.standY - spec.bs * 2.2, spec.bs),
    low: at(0, b.bottom * 0.7, 0),
  };
};

export type IslandViewProps = {
  pose: IslandPose;
  spec?: IslandSpec;
  tint?: Tint;
  // 0..1.2, the beam at the player's feet.
  beacon?: number;
  // How far up the beam reaches, in px.
  reach?: number;
  // 0..1, how bright the key light is.
  light?: number;
  opacity?: number;
  // How far the player is off the ground, in blocks.
  lift?: number;
};

export const IslandView: React.FC<IslandViewProps> = ({
  pose: p,
  spec = HOME,
  tint = PURPLE,
  beacon = 0,
  reach = 900,
  light = 0.5,
  opacity = 1,
  lift = 0,
}) => {
  if (opacity <= 0.002) return null;
  const glow = glowOf(tint);
  const r = spec.radius * spec.bs * p.s;
  const { feet, low } = anchorsOf(p, spec);
  const P = clamp(beacon, 0, 1.2);
  const L = clamp(light);
  const lit = P > 0.01;
  const u = spec.bs * p.s * feet.k;
  const stage = (part: "all" | "far" | "near") => (
    <div
      style={{
        position: "absolute",
        left: p.x,
        top: p.y,
        width: 0,
        height: 0,
        perspective: PERSPECTIVE,
        transformStyle: "preserve-3d",
      }}
    >
      <Island
        spec={spec}
        yaw={p.yaw}
        pitch={p.pitch}
        part={part}
        light={L}
        beacon={Math.min(1, P)}
        scale={p.s}
        glow={glow}
        lift={lift}
      />
    </div>
  );
  const air = 0.2 + 0.12 * L + 0.12 * Math.min(1, P);
  const beam = (layer: "back" | "front") => (
    <Beam
      x={feet.x}
      y={feet.y}
      u={u}
      power={P}
      layer={layer}
      pitch={p.pitch}
      reach={reach}
      glow={glow}
    />
  );
  return (
    <div style={{ position: "absolute", inset: 0, opacity }}>
      <div
        style={{
          position: "absolute",
          left: p.x - r * 2,
          top: p.y - r * 1.8,
          width: r * 4,
          height: r * 3.4,
          background: `radial-gradient(closest-side, ${rgba(glow.v, air)} 0%, ${rgba(glow.v, air * 0.4)} 45%, ${rgba(glow.v, 0)} 100%)`,
        }}
      />
      {stage(lit ? "far" : "all")}
      {lit ? beam("back") : null}
      {lit ? stage("near") : null}
      {lit ? beam("front") : null}
      <div
        style={{
          position: "absolute",
          left: low.x - r * 1.5,
          top: low.y - r * 0.42,
          width: r * 3,
          height: r * 0.84,
          background: `radial-gradient(closest-side, ${rgba(glow.v, 0.16)} 0%, ${rgba(glow.v, 0.08)} 40%, ${rgba(glow.v, 0)} 100%)`,
        }}
      />
    </div>
  );
};

// The player's name above his head, in the game's own colours. `turn` 0 to 1 flips it over to the side with his rank.
export type TagProps = { name: string; rank: string; size: number; turn?: number; opacity?: number; lift?: number };
export const NameTag: React.FC<TagProps & { pose: IslandPose; spec?: IslandSpec }> = ({ pose, spec = HOME, size, rank, name, turn = 0, opacity = 1, lift = 0 }) => {
  const { head } = anchorsOf(pose, spec);
  if (opacity <= 0.002) return null;
  const back = turn >= 0.5;
  return (
    <div style={{ position: "absolute", left: head.x, top: head.y - lift * spec.bs * pose.s, transform: `translate(-50%, -100%) perspective(${size * 12}px) rotateX(${back ? 180 * turn - 180 : 180 * turn}deg)`, transformOrigin: "50% 50%", padding: `${size * 0.12}px ${size * 0.36}px`, background: "rgba(8,6,14,0.78)", boxShadow: `inset 0 0 0 ${size * 0.03}px rgba(255,255,255,0.12)`, fontFamily: PIXEL, fontSize: size, lineHeight: 1.16, color: "#ffffff", whiteSpace: "nowrap", opacity }}>
      {back ? <span style={{ color: "#55ffff" }}>[{rank}] </span> : null}
      {name}
    </div>
  );
};

type BeamProps = {
  x: number;
  y: number;
  u: number;
  power: number;
  layer: "back" | "front";
  pitch: number;
  reach: number;
  glow: Glow;
};

// A column of light standing on x, y; u is one block in px. "back" is drawn behind the player and "front" is a thin veil before him.
// It is a volume evaluated per pixel into a low-resolution canvas: every part falls off along a gaussian, so it has no edge.
const Beam: React.FC<BeamProps> = ({
  x,
  y,
  u,
  power,
  layer,
  pitch,
  reach,
  glow,
}) => {
  const t = useCurrentFrame();
  const ref = useRef<HTMLCanvasElement>(null);
  const P = clamp(power, 0, 1.2);
  const back = layer === "back";
  const W = (back ? 8 : 4) * u;
  const below = 1.4 * u;
  const res = clamp(18 / u, 0.12, 0.5);
  const cw = Math.max(2, Math.round(W * res));
  const ch = Math.max(2, Math.round((reach + below) * res));
  const flat = Math.max(0.3, Math.sin((pitch * Math.PI) / 180));
  const top = reach / u;

  useLayoutEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    const img = ctx.createImageData(cw, ch);
    const d = img.data;
    const power01 = Math.pow(P, 0.6);
    const half = W / 2 / u;
    const phase = random("beam") * 6.28;
    const [k1, k2, k3, k4] = back
      ? [1.7, 0.9, 0.3, 0.85]
      : [0.16, 0.2, 0.06, 0.5];
    // The core never gets thinner than a canvas pixel.
    const sc = Math.max(0.15, 0.9 / (u * res));
    for (let py = 0; py < ch; py++) {
      const h = (reach - (py + 0.5) / res) / u;
      const hp = Math.max(0, h);
      const fade = (1 - smooth(0.35 * top, top, hp)) * smooth(-0.3, 0.45, h);
      const pulse = 1 + 0.08 * Math.sin(h * 0.9 - t * 0.12 + phase);
      const bv = h / (0.36 * flat + 0.16);
      const cCore = k1 * power01 * 1.25 * fade;
      const cShaft = k2 * power01 * fade * pulse;
      const cHaze = k3 * power01 * fade;
      const cBloom = k4 * power01 * 0.8 * Math.exp(-bv * bv);
      const wc = sc * (1 + 0.03 * hp);
      const ws = 0.42 + 0.02 * hp;
      const wh = 1.1 + 0.08 * hp;
      let o = py * cw * 4;
      for (let px = 0; px < cw; px++, o += 4) {
        const dx = ((px + 0.5) / res - W / 2) / u;
        const win = 1 - smooth(half * 0.6, half * 0.97, Math.abs(dx));
        if (win <= 0) continue;
        const d2 = dx * dx;
        const white =
          cCore * Math.exp(-d2 / (2 * wc * wc)) +
          cBloom * (Math.exp(-d2 * 10) + 0.35 * Math.exp(-d2 / 1.2));
        const pale = cShaft * Math.exp(-d2 / (2 * ws * ws));
        const wide = cHaze * Math.exp(-d2 / (2 * wh * wh));
        const c = [0, 1, 2].map(
          (i) => (255 * white + glow.l[i] * pale + glow.v[i] * wide) * win,
        );
        const m = Math.max(c[0], c[1], c[2]);
        if (m < 0.6) continue;
        // Coverage follows the light itself, so dim parts stay clear and the glow adds light instead of a flat tint.
        const k = 255 / Math.max(m, 1);
        d[o] = c[0] * k;
        d[o + 1] = c[1] * k;
        d[o + 2] = c[2] * k;
        d[o + 3] = Math.min(255, m);
      }
    }
    ctx.putImageData(img, 0, 0);
  });

  return (
    <canvas
      ref={ref}
      width={cw}
      height={ch}
      style={{
        position: "absolute",
        left: x - W / 2,
        top: y - reach,
        width: W,
        height: reach + below,
      }}
    />
  );
};
