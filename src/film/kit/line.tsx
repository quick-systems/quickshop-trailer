import { useCurrentFrame } from "remotion";
import { useLayout } from "../core/layout";
import { sans } from "../core/fonts";
import { accent, headline, Logo, PURPLE, type Tint } from "../core/ui";
import { clamp01, go, leave } from "./ease";

type Props = {
  // One string per row. A part between stars takes the accent.
  rows: readonly string[];
  size: number;
  at?: number;
  out?: number;
  // Px from the top of the frame, instead of the top of the safe area in 9:16 and the middle of the frame in 16:9.
  y?: number;
  // Rows after the first can be smaller: the size of each, in shares of `size`.
  scale?: readonly number[];
  tint?: Tint;
  align?: "left" | "center";
  children?: React.ReactNode;
  // Smaller lines under it, which come and go with it.
  notes?: readonly { text: string; size: number; gap?: number; dim?: boolean }[];
};
// The name of the product over a headline, for ads that open with something else.
export const Brand: React.FC<{ says?: string }> = ({ says }) => (
  <div style={{ marginBottom: 26 }}>
    <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
      <Logo height={92} />
      <span data-word="" style={{ ...headline(92), lineHeight: 1 }}>quickshop</span>
    </div>
    {says ? <div data-word="" style={{ ...headline(50), letterSpacing: "-0.03em", lineHeight: 1, marginTop: 20, color: "rgba(255,255,255,0.84)" }}>{says}</div> : null}
  </div>
);
const IN = 8;
const OUT = 5;

// The headline of an ad. The whole line comes in at once and is in place after eight frames; then it stands still on the frame,
// whatever the camera does, until it leaves.
export const Line: React.FC<Props> = ({ rows, size, at = 0, out = 1e6, y, scale = [], tint = PURPLE, align = "left", children, notes = [] }) => {
  const t = useCurrentFrame();
  const L = useLayout();
  if (t < at || t > out + OUT) return null;
  const p = go(t, at, IN);
  const q = leave(t, out, OUT);
  return (
    <div style={{ position: "absolute", left: L.left, width: L.w, top: y ?? (L.tall ? L.top : L.H / 2), zIndex: 8000, textAlign: align, transformOrigin: align === "left" ? "0 50%" : "50% 50%", opacity: clamp01(p * 1.6) * (1 - q), transform: `translateY(${y === undefined && !L.tall ? "-50%" : "0px"}) translateY(${(1 - p) * 60 - q * 90}px) scale(${1 + 0.16 * (1 - p)})` }}>
      {children}
      {rows.map((row, i) => (
        <div key={i} style={{ ...headline(size * (scale[i] ?? 1)), lineHeight: 1, marginTop: i && (scale[i] ?? 1) < (scale[i - 1] ?? 1) ? size * 0.1 : 0 }}>
          {row.split("*").map((part, k) =>
            part ? (
              <span key={k} data-word="" style={k % 2 ? { display: "inline-block", whiteSpace: "pre", ...accent(tint) } : { display: "inline-block", whiteSpace: "pre" }}>
                {part}
              </span>
            ) : null,
          )}
        </div>
      ))}
      {notes.map(({ text, size: s, gap = 0.6, dim }) => (
        <div key={text} data-word="" style={{ width: "fit-content", margin: align === "center" ? `${s * gap}px auto 0` : `${s * gap}px 0 0`, fontFamily: sans, fontSize: s, fontWeight: 600, letterSpacing: "-0.03em", lineHeight: 1.15, color: dim ? "rgba(255,255,255,0.84)" : "#fff" }}>
          {text}
        </div>
      ))}
    </div>
  );
};
