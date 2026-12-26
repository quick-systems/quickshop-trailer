import { cssMatrix, layer, matrixOf, modelOf, move, see, softness, useCamera, type M4, type Pose } from "./camera";
import { useTrack } from "./blur";
import { clamp01 } from "./ease";

export type PlaneProps = Pose & {
  // Layout size of the content; its middle sits at x, y, z.
  w: number;
  h: number;
  opacity?: number;
  // Blur in px of the frame; without it the lens decides.
  soft?: number;
  // 0 to 1: a band of light travels across the surface.
  sweep?: number;
  shadow?: boolean;
  // How strongly the floor under it gives it back, 0 to 1.
  mirror?: number;
  radius?: number;
  // Lays the content out that many times larger and shrinks it again, so text stays sharp when the camera comes close.
  crisp?: number;
  // Lifts it over or under planes of the same depth.
  over?: number;
  // Its name in the cue sheet, and whether it is a panel that must stay clear of headlines.
  track?: string;
  card?: boolean;
  // On its way in or out: it may blur as far as it moves. Otherwise the shutter closes earlier, so a panel stays readable in motion.
  fast?: boolean;
  children: React.ReactNode;
  style?: React.CSSProperties;
};

// A surface in the camera's world. It fades out as it passes the lens.
export const Plane3D: React.FC<PlaneProps> = ({ w, h, opacity = 1, soft, sweep, shadow = false, mirror = 0, radius = 0, over = 0, crisp = 1, track, card, fast, children, style, ...pose }) => {
  const { m, lens } = useCamera();
  const tracked = useTrack();
  const all = matrixOf(m, matrixOf(modelOf({ ...pose, scale: (pose.scale ?? 1) / crisp }), move((-w * crisp) / 2, (-h * crisp) / 2, 0)));
  const c = see(m, pose.x ?? 0, pose.y ?? 0, pose.z ?? 0);
  const near = clamp01((c.w - 0.14) / 0.2);
  const o = opacity * near;
  if (o <= 0.002) return null;
  const blur = (soft ?? softness(lens, c.w)) / Math.max(0.05, ((pose.scale ?? 1) / crisp) * c.k);
  return (
    <div
      {...tracked(track, c.x, c.y, c.k)}
      data-card={card ? track : undefined}
      data-fast={fast ? "" : undefined}
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: w * crisp,
        height: h * crisp,
        transformOrigin: "0 0",
        transform: cssMatrix(all),
        opacity: o,
        zIndex: layer(c.w) + over,
        filter: blur > 0.3 ? `blur(${blur.toFixed(2)}px)` : undefined,
        borderRadius: radius * crisp,
        boxShadow: shadow ? `0 ${h * crisp * 0.05}px ${h * crisp * 0.12}px -${h * crisp * 0.03}px rgba(0,0,0,0.85), 0 0 0 ${1.6 * crisp}px rgba(255,255,255,0.2)` : undefined,
        WebkitBoxReflect: mirror > 0.01 ? `below ${h * crisp * 0.02}px linear-gradient(transparent 72%, rgba(0,0,0,${0.3 * mirror}))` : undefined,
        ...style,
      }}
    >
      {crisp === 1 ? children : <div style={{ zoom: crisp, width: w, height: h, position: "relative" }}>{children}</div>}
      {sweep !== undefined && sweep > 0 && sweep < 1 ? <LightSweep at={sweep} radius={radius * crisp} /> : null}
    </div>
  );
};

// Whether a plane shows the lens its front.
export const facing = (m: M4, pose: Pose) => {
  const at = matrixOf(m, modelOf(pose));
  const p = (x: number, y: number) => see(at, x, y, 0);
  const [a, b, c] = [p(0, 0), p(1, 0), p(0, 1)];
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) > 0;
};
// The side of a panel that is as thick as a card: slices of it behind each other. The panel itself is its front.
export const Edge: React.FC<{ pose: Pose; w: number; h: number; radius: number; depth?: number; colour: string; opacity?: number }> = ({ pose, w, h, radius, depth = 30, colour, opacity }) => {
  const m = modelOf(pose);
  return (
    <>
      {Array.from({ length: 9 }, (_, i) => {
        const d = (-depth * (i + 1)) / 9;
        return <Plane3D key={i} {...pose} x={(pose.x ?? 0) + m[2] * d} y={(pose.y ?? 0) + m[6] * d} z={(pose.z ?? 0) + m[10] * d} w={w} h={h} radius={radius} opacity={opacity} style={{ background: colour }} fast>{null}</Plane3D>;
      })}
    </>
  );
};

// A soft diagonal band of light over the parent, from its left edge at 0 to its right edge at 1.
export const LightSweep: React.FC<{ at: number; radius?: number; strength?: number }> = ({ at, radius = 0, strength = 0.26 }) => {
  const p = -30 + at * 160;
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        borderRadius: radius,
        pointerEvents: "none",
        background: `linear-gradient(112deg, rgba(255,255,255,0) ${p - 24}%, rgba(255,255,255,${strength * 0.35}) ${p - 8}%, rgba(255,255,255,${strength}) ${p}%, rgba(255,255,255,${strength * 0.3}) ${p + 5}%, rgba(255,255,255,0) ${p + 18}%)`,
      }}
    />
  );
};

// A point on a plane, given in the plane's own layout pixels, as a point of the world.
export const onPlane = (pose: Pose, w: number, h: number, lx: number, ly: number) => {
  const m = modelOf(pose);
  const x = lx - w / 2;
  const y = ly - h / 2;
  return { x: m[0] * x + m[1] * y + m[3], y: m[4] * x + m[5] * y + m[7], z: m[8] * x + m[9] * y + m[11] };
};
