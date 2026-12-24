import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { sans } from "./fonts";
import { useLayout, type Layout } from "./layout";
import { enter, leave, ramp } from "./motion";

export const INK = "#050507";
export const DISCLAIMER = "Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.";
export const URL = "quickshop.kotelek.dev";

export type Tint = { a: string; b: string };
export const PURPLE: Tint = { a: "#611aa8", b: "#9d55f0" };

// The stage behind every scene: near black with one wide, slow light in the film's accent.
export const Stage: React.FC<{ tint?: Tint; children?: React.ReactNode }> = ({ tint = PURPLE, children }) => {
  const t = useCurrentFrame();
  const x = 50 + 14 * Math.sin(t * 0.011);
  const y = 30 + 8 * Math.cos(t * 0.009);
  return (
    <AbsoluteFill style={{ background: INK, overflow: "hidden" }}>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 85% 60% at ${x}% ${y}%, ${tint.a}, transparent 72%)`, opacity: 0.5 }} />
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 90% 40% at ${100 - x}% 112%, ${tint.b}, transparent 70%)`, opacity: 0.2 }} />
      {children}
    </AbsoluteFill>
  );
};

export const Logo: React.FC<{ height: number; style?: React.CSSProperties }> = ({ height, style }) => <Img src={staticFile("brand/logo-pill.png")} style={{ height, display: "block", ...style }} />;

export const accent = (tint: Tint): React.CSSProperties => ({
  background: `linear-gradient(100deg, color-mix(in srgb, ${tint.b} 38%, #ffffff) 0%, color-mix(in srgb, ${tint.b} 82%, #ffffff) 100%)`,
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  color: "transparent",
  // Keeps descenders inside the painted box.
  paddingBottom: "0.14em",
  marginBottom: "-0.14em",
});

export const headline = (size: number): React.CSSProperties => ({ fontFamily: sans, fontSize: size, fontWeight: 700, letterSpacing: "-0.045em", lineHeight: 1.06, color: "#fff", whiteSpace: "nowrap" });

export type Lines = readonly string[];
type CopyProps = { lines: Lines; sub?: Lines; x: number; y: number; size: number; subSize: number; at?: number; out?: number; tint?: Tint; align?: "left" | "center"; ay?: number; plain?: boolean };

// One headline, its last line in the accent, and at most one short line under it. at < 0 shows it from the first frame.
export const Copy: React.FC<CopyProps> = ({ lines, sub, x, y, size, subSize, at = 0, out = 1e6, tint = PURPLE, align = "left", ay = 0, plain = false }) => {
  const t = useCurrentFrame();
  const gone = leave(t, out);
  if (gone >= 1) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(${align === "center" ? "-50%" : "0"}, ${-ay * 100}%)`, textAlign: align, opacity: 1 - gone }}>
      <div style={{ translate: `0 ${-24 * gone}px` }}>
        {lines.map((line, i) => {
          const p = at < 0 ? 1 : enter(t, at + i * 4, 16);
          return (
            <div key={line} style={{ ...headline(size), opacity: p, translate: `0 ${(1 - p) * 36}px` }}>
              <span style={!plain && i === lines.length - 1 && lines.length > 1 ? { display: "inline-block", ...accent(tint) } : undefined}>{line}</span>
            </div>
          );
        })}
        {sub?.map((line, i) => {
          const p = at < 0 ? 1 : enter(t, at + (lines.length + i) * 4 + 2, 16);
          return (
            <div key={line} style={{ fontFamily: sans, fontSize: subSize, fontWeight: 500, letterSpacing: "-0.02em", lineHeight: 1.3, color: "rgba(255,255,255,0.74)", whiteSpace: "nowrap", marginTop: i ? 0 : size * 0.26, opacity: p, translate: `0 ${(1 - p) * 28}px` }}>
              {line}
            </div>
          );
        })}
      </div>
    </div>
  );
};

// Where a scene writes: 9:16 above the picture, 16:9 in a column on the left.
export const copyBox = (L: Layout) => (L.tall ? { x: L.left, y: L.top, size: 92, subSize: 44 } : { x: L.left, y: L.H / 2, size: 92, subSize: 40, ay: 0.5 });

// The part of the frame left for the picture.
export const pictureBox = (L: Layout, lines = 2, sub = 0) => {
  if (!L.tall) return { x: 900, y: 70, w: 910, h: 940, cx: 1355, cy: 540 };
  const y = L.top + lines * 98 + (sub ? 24 + sub * 57 : 0) + 56;
  return { x: L.left, y, w: L.w, h: L.bottom - y, cx: L.cx, cy: (y + L.bottom) / 2 };
};

// Enters with a short rise, leaves with a fade and a small slide; the next one starts only when this one has gone.
export const Step: React.FC<{ from: number; to?: number; dx?: number; dy?: number; children: React.ReactNode; still?: boolean }> = ({ from, to = 1e6, dx = 0, dy = 32, children, still = false }) => {
  const t = useCurrentFrame();
  if (t < from || t >= to) return null;
  const p = still ? 1 : enter(t, from, 14);
  const q = leave(t, to - 7);
  const s = (1 - p) - q * 0.8;
  return <AbsoluteFill style={{ opacity: p * (1 - q), transform: `translate(${dx * s}px, ${dy * s}px)` }}>{children}</AbsoluteFill>;
};

export const Chip: React.FC<{ children: React.ReactNode; size: number; tone?: "plain" | "pro" | "ok"; style?: React.CSSProperties }> = ({ children, size, tone = "plain", style }) => {
  const c = { plain: ["rgba(255,255,255,0.07)", "rgba(255,255,255,0.14)", "#fff"], pro: ["rgba(168,85,247,0.18)", "rgba(192,132,252,0.5)", "#e4ccff"], ok: ["rgba(52,211,153,0.14)", "rgba(52,211,153,0.42)", "#8ff0c8"] }[tone];
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: size * 0.35, height: size * 1.9, padding: `0 ${size * 0.7}px`, borderRadius: size, background: c[0], border: `2px solid ${c[1]}`, color: c[2], fontFamily: sans, fontSize: size, fontWeight: 600, letterSpacing: "-0.01em", whiteSpace: "nowrap", ...style }}>
      {children}
    </span>
  );
};

// ---------- Cursor ----------

export type Stop = { x: number; y: number; at: number; click?: boolean };

const quad = (a: number, c: number, b: number, u: number) => (1 - u) * (1 - u) * a + 2 * (1 - u) * u * c + u * u * b;

// Travels between stops on a bowed path, rests before every click. `at` is the frame of the click itself.
export const Cursor: React.FC<{ stops: Stop[]; from: number; to: number; size?: number; travel?: number }> = ({ stops, from, to, size = 54, travel = 18 }) => {
  const t = useCurrentFrame();
  if (t < from || t > to) return null;
  const REST = 6;
  let i = 0;
  while (i < stops.length - 1 && t > stops[i].at + 4) i++;
  const b = stops[i];
  const a = i ? stops[i - 1] : { x: b.x + 180, y: b.y + 240, at: b.at - travel - REST - 6 };
  const start = Math.min(b.at - REST - 1, Math.max(a.at + 4, b.at - REST - travel));
  const u = ramp(t, start, b.at - REST);
  const bow = Math.hypot(b.x - a.x, b.y - a.y) * 0.14;
  const x = quad(a.x, (a.x + b.x) / 2 + bow, b.x, u);
  const y = quad(a.y, (a.y + b.y) / 2 - bow * 0.5, b.y, u);
  const press = stops.reduce((m, s) => (s.click === false ? m : Math.max(m, pressAt(t, s.at))), 0);
  const o = ramp(t, from, from + 6) * (1 - ramp(t, to - 6, to));
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ position: "absolute", left: x - size * 0.16, top: y - size * 0.1, opacity: o, transform: `scale(${1 - 0.14 * press})`, transformOrigin: "16% 10%", filter: "drop-shadow(0 6px 10px rgba(0,0,0,0.55))" }}>
      <path d="M4 2.5 L4 19.2 L8.4 15.1 L11.3 21.6 L14.2 20.3 L11.4 14 L17.4 13.6 Z" fill="#fff" stroke="#0b0b0f" strokeWidth="1.3" strokeLinejoin="round" />
    </svg>
  );
};

// 0 to 1 and back over a click: down in 2 frames, up in 5.
export const pressAt = (t: number, at: number) => (t < at - 2 || t > at + 5 ? 0 : t <= at ? (t - at + 2) / 2 : 1 - (t - at) / 5);
export const pressScale = (t: number, at: number) => 1 - 0.03 * pressAt(t, at);

export const useScene = () => ({ t: useCurrentFrame(), L: useLayout() });
