import { sans } from "../core/fonts";
import { PURPLE, type Tint } from "../core/ui";
import { modelOf, type Pose } from "../kit/camera";
import { mix } from "../kit/ease";
import { Plane3D } from "../kit/plane";

const face = (size: number): React.CSSProperties => ({ fontFamily: sans, fontSize: size, fontWeight: 800, letterSpacing: "-0.06em", lineHeight: 1, textAlign: "center", whiteSpace: "nowrap" });

// Light inside the letters. Only the image of a background may change from frame to frame: the shorthand would reset the clip to the text.
const inked = (...layers: (string | null)[]): React.CSSProperties => ({ backgroundImage: layers.filter(Boolean).join(", "), WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" });
const band = (at: number) => {
  const p = -30 + at * 160;
  return `linear-gradient(112deg, rgba(255,255,255,0) ${p - 24}%, rgba(255,255,255,0.28) ${p - 8}%, rgba(255,255,255,0.8) ${p}%, rgba(255,255,255,0.24) ${p + 5}%, rgba(255,255,255,0) ${p + 18}%)`;
};

type GiantProps = Pose & { text: string; size: number; tint?: Tint; depth?: number; layers?: number; opacity?: number; track?: string; sweep?: number; over?: number; lit?: number; spread?: number };
// Type as a solid object: slices behind each other give it a side, the front one catches the light.
// `lit` 0 leaves it dark, `spread` pulls its slices apart.
export const Giant: React.FC<GiantProps> = ({ text, size, tint = PURPLE, depth = 150, layers = 10, opacity = 1, track, sweep = 0, over = 0, lit = 1, spread = 0, ...pose }) => {
  const m = modelOf(pose);
  const w = size * (0.2 + 0.62 * text.length);
  const h = size * 1.02;
  return (
    <>
      {Array.from({ length: layers }, (_, i) => {
        const k = layers - 1 - i;
        const d = ((-depth - 2600 * spread) * k) / (layers - 1);
        const front = k === 0;
        const at = { ...pose, x: (pose.x ?? 0) + m[2] * d, y: (pose.y ?? 0) + m[6] * d, z: (pose.z ?? 0) + m[10] * d };
        const side = `color-mix(in srgb, ${tint.b} ${mix(62, 16, k / layers) * mix(0.3, 1, lit)}%, #05060c)`;
        const shade = (c: string) => (lit >= 1 ? c : `color-mix(in srgb, ${c} ${mix(16, 100, lit)}%, #0a0d18)`);
        return (
          <Plane3D key={k} {...at} w={w} h={h} opacity={opacity * (k ? 1 - 0.55 * Math.min(1, spread * 3) : 1)} over={over} track={front ? track : undefined}>
            <div style={{ ...face(size), color: side, ...(front ? inked(sweep > 0 && sweep < 1 ? band(sweep) : null, `linear-gradient(165deg, ${shade("#ffffff")} 18%, ${shade(`color-mix(in srgb, ${tint.b} 55%, #ffffff)`)} 48%, ${shade(tint.b)} 86%)`) : {}) }}>{text}</div>
          </Plane3D>
        );
      })}
    </>
  );
};
