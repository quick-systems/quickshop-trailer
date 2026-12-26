import { useCurrentFrame } from "remotion";
import { useLayout } from "../core/layout";
import { sans } from "../core/fonts";
import { accentOf, headline } from "../core/ui";
import { go, leave } from "./ease";

type Note = { text: string; size: number; gap?: number; dim?: boolean; at?: number };
type Props = {
  // One string per row. A part between stars takes the accent.
  rows: readonly string[];
  size: number;
  at?: number;
  out?: number;
  // Rows can be smaller: the size of each, in shares of `size`.
  scale?: readonly number[];
  // Smaller lines under it, which come and go with it. `at` lets one follow later.
  notes?: readonly Note[];
  // Px from the top of the frame, instead of the top of the safe area in 9:16 and the middle of the frame in 16:9.
  y?: number;
  align?: "left" | "center";
  // 0 to 1: how far its coloured words turn white, while something bright passes behind them.
  plain?: number;
};
export const IN = 9;
export const OUT = 6;

// The headline of a scene. The whole line comes in at once, stands still on the frame whatever the camera does, and is gone before the next big move.
// It travels so little that the shutter never smears it.
export const Line: React.FC<Props> = ({ rows, size, at = 0, out = 1e6, y, scale = [], notes = [], align = "left", plain = 0 }) => {
  const t = useCurrentFrame();
  const L = useLayout();
  if (t < at || t > out + OUT) return null;
  const q = leave(t, out, OUT);
  const come = (from: number): React.CSSProperties => ({ opacity: go(t, from, IN, (x) => 1 - (1 - x) ** 2), transform: `translateY(${(1 - go(t, from, IN)) * 26}px)` });
  return (
    <div style={{ position: "absolute", left: L.left, width: L.w, top: y ?? (L.tall ? L.top : L.H / 2), zIndex: 9400, textAlign: align, opacity: 1 - q, transform: y === undefined && !L.tall ? "translateY(-50%)" : undefined }}>
      <div style={come(at)}>
        {rows.map((row, i) => (
          <div key={i} style={{ ...headline(size * (scale[i] ?? 1)), lineHeight: 1.02, marginTop: i && (scale[i] ?? 1) !== (scale[i - 1] ?? 1) ? size * 0.09 : 0 }}>
            {row.split("*").map((part, k) =>
              part ? (
                <span key={k} data-word="" style={{ display: "inline-block", whiteSpace: "pre", ...(k % 2 ? accentOf(plain) : {}) }}>
                  {part}
                </span>
              ) : null,
            )}
          </div>
        ))}
      </div>
      {notes.map(({ text, size: s, gap = 0.6, dim, at: later = at }) => (
        <div key={text} data-word="" style={{ width: "fit-content", margin: align === "center" ? `${s * gap}px auto 0` : `${s * gap}px 0 0`, fontFamily: sans, fontSize: s, fontWeight: 600, letterSpacing: "-0.03em", lineHeight: 1.15, whiteSpace: "nowrap", color: dim ? "rgba(255,255,255,0.72)" : "#fff", ...come(later) }}>
          {text}
        </div>
      ))}
    </div>
  );
};
