import { sans } from "../core/fonts";
import { PURPLE } from "../core/ui";
import { modelOf, type Pose } from "../kit/camera";
import { mix } from "../kit/ease";
import { Plane3D } from "../kit/plane";

const face = (size: number): React.CSSProperties => ({ fontFamily: sans, fontSize: size, fontWeight: 800, letterSpacing: "-0.06em", lineHeight: 1, textAlign: "center", whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" });
// Light inside the letters. Only the image of a background may change from frame to frame: the shorthand would reset the clip to the text.
const inked = (...layers: (string | null)[]): React.CSSProperties => ({ backgroundImage: layers.filter(Boolean).join(", "), WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" });
const band = (at: number) => {
  const p = -30 + at * 160;
  return `linear-gradient(112deg, rgba(255,255,255,0) ${p - 24}%, rgba(255,255,255,0.28) ${p - 8}%, rgba(255,255,255,0.8) ${p}%, rgba(255,255,255,0.24) ${p + 5}%, rgba(255,255,255,0) ${p + 18}%)`;
};

// Type as a solid object: slices behind each other give it a side, the front one catches the light.
type Props = Pose & { text: string; size: number; depth?: number; layers?: number; opacity?: number; track?: string; sweep?: number };
export const Giant: React.FC<Props> = ({ text, size, depth = 150, layers = 22, opacity = 1, track, sweep = 0, ...pose }) => {
  const m = modelOf(pose);
  const w = size * (0.2 + 0.62 * text.length);
  const h = size * 1.02;
  return (
    <>
      {Array.from({ length: layers }, (_, i) => {
        const k = layers - 1 - i;
        const d = (-depth * k) / (layers - 1);
        const front = k === 0;
        return (
          <Plane3D key={k} {...pose} x={(pose.x ?? 0) + m[2] * d} y={(pose.y ?? 0) + m[6] * d} z={(pose.z ?? 0) + m[10] * d} w={w} h={h} opacity={opacity} track={front ? track : undefined}>
            <div style={{ ...face(size), color: `color-mix(in srgb, ${PURPLE.b} ${mix(58, 14, k / layers)}%, #05060c)`, ...(front ? inked(sweep > 0 && sweep < 1 ? band(sweep) : null, `linear-gradient(165deg, #ffffff 22%, color-mix(in srgb, ${PURPLE.b} 55%, #ffffff) 58%, ${PURPLE.b} 96%)`) : {}) }}>{text}</div>
          </Plane3D>
        );
      })}
    </>
  );
};
