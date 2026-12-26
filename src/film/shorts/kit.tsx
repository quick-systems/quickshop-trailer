import { AbsoluteFill } from "remotion";
import { useLayout } from "../core/layout";
import { sans } from "../core/fonts";
import { DISCLAIMER, headline, URL } from "../core/ui";
import { come, go, leave } from "../kit/ease";
import { beat } from "../kit/time";
import { useT } from "../scenes/common";

// What the single shorts share: a coloured ground, headlines on it, small tags, and the card every one of them ends on.
export const f = (b: number) => Math.round(beat(b));
export type Tone = { ink: string; soft: string; accent: readonly [string, string] };
export const NIGHT: Tone = { ink: "#ffffff", soft: "rgba(255,255,255,.84)", accent: ["#d9c2ff", "#a668f7"] };
export const DAY: Tone = { ink: "#120c20", soft: "rgba(18,12,32,.78)", accent: ["#7c2fe0", "#5113a3"] };

// The colour behind everything, over the dark room the other films are shot in.
export const Ground: React.FC<{ colour: string; children?: React.ReactNode }> = ({ colour, children }) => <AbsoluteFill data-loose="" style={{ background: colour, zIndex: 0 }}>{children}</AbsoluteFill>;

// The ground again, in front of the world, where words stand: what comes near them sinks into it. `to` is where it ends, in px from the top.
export const Veil: React.FC<{ colour: string; to: number; on?: number; soft?: number }> = ({ colour, to, on = 1, soft = 190 }) =>
  on <= 0.002 ? null : <div data-loose="" style={{ position: "absolute", left: 0, right: 0, top: 0, height: to, zIndex: 8900, opacity: on, background: colour, WebkitMaskImage: `linear-gradient(180deg, #000 calc(100% - ${soft}px), transparent)`, maskImage: `linear-gradient(180deg, #000 calc(100% - ${soft}px), transparent)` }} />;

const tint = ([a, b]: readonly [string, string]): React.CSSProperties => ({ backgroundImage: `linear-gradient(100deg, ${a}, ${b})`, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", paddingBottom: "0.14em", marginBottom: "-0.14em" });

type TitleProps = {
  // A part between stars takes the accent.
  rows: readonly string[];
  size: number;
  scale?: readonly number[];
  // Frames of the scene.
  at?: number;
  out?: number;
  // Px from the top of the frame.
  y?: number;
  tone?: Tone;
  align?: "left" | "center";
  notes?: readonly { text: string; size?: number; at?: number }[];
};
// A headline that comes in whole and stands still. `at` below 0 has it there from the first frame.
export const Title: React.FC<TitleProps> = ({ rows, size, scale = [], at = -30, out = 1e6, y, tone = NIGHT, align = "left", notes = [] }) => {
  const t = useT();
  const L = useLayout();
  if (t < at || t > out + 6) return null;
  const rise = (a: number): React.CSSProperties => ({ opacity: go(t, a, 8, (x) => 1 - (1 - x) ** 2), transform: `translateY(${((1 - come(t, a, 9)) * 26).toFixed(2)}px)` });
  return (
    <div style={{ position: "absolute", left: L.left, width: L.w, top: y ?? L.top, zIndex: 9400, textAlign: align, opacity: 1 - leave(t, out, 6) }}>
      <div style={rise(at)}>
        {rows.map((row, i) => (
          <div key={i} style={{ ...headline(size * (scale[i] ?? 1)), color: tone.ink, lineHeight: 1.03 }}>
            {row.split("*").map((part, k) => (part ? <span key={k} data-word="" style={{ display: "inline-block", whiteSpace: "pre", ...(k % 2 ? tint(tone.accent) : {}) }}>{part}</span> : null))}
          </div>
        ))}
      </div>
      {notes.map(({ text, size: s = 46, at: later = at }) => (
        <div key={text} data-word="" style={{ width: "fit-content", margin: align === "center" ? `${s * 0.5}px auto 0` : `${s * 0.5}px 0 0`, fontFamily: sans, fontSize: s, fontWeight: 600, letterSpacing: "-0.03em", lineHeight: 1.18, whiteSpace: "nowrap", color: tone.soft, ...rise(later) }}>{text}</div>
      ))}
    </div>
  );
};

// Small labels: which plan a feature needs, and that the store and its numbers are made up.
export const Tags: React.FC<{ children: string | readonly string[]; y: number; at?: number; out?: number; tone?: Tone; fill?: string }> = ({ children, y, at = -30, out = 1e6, tone = NIGHT, fill }) => {
  const t = useT();
  const L = useLayout();
  if (t < at || t > out + 6) return null;
  const dark = tone.ink === NIGHT.ink;
  return (
    <div style={{ position: "absolute", left: L.left, top: y, zIndex: 9390, display: "flex", gap: 14, transform: `translateY(${((1 - come(t, at, 9)) * 18).toFixed(2)}px)`, opacity: go(t, at, 7, (v) => v) * (1 - leave(t, out, 6)) }}>
      {(typeof children === "string" ? [children] : children).map((text) => (
        <div key={text} data-word="" style={{ padding: "10px 22px 12px", borderRadius: 40, fontFamily: sans, fontSize: 36, fontWeight: 650, letterSpacing: "-0.025em", lineHeight: 1.1, whiteSpace: "nowrap", color: tone.ink, background: fill ?? (dark ? "rgba(255,255,255,.13)" : "rgba(255,255,255,.72)"), boxShadow: `inset 0 0 0 2px ${dark ? "rgba(255,255,255,.26)" : "rgba(18,12,32,.16)"}` }}>{text}</div>
      ))}
    </div>
  );
};

// The last card: the name, what it is, where it is, and what it is not. It stands for a second and a half, so everything is there within ten frames.
// `way` says how each of its rows comes in; what the scene before leaves behind is drawn by that scene.
export const END = { name: 470, tag: 716, url: 992, legal: 1250 };
export type Row = "name" | "tag1" | "tag2" | "url" | "legal";
export type Way = (row: Row, t: number, i: number) => React.CSSProperties;
export const EndCard: React.FC<{ at: number; tone?: Tone; way: Way; y?: number; url?: React.ReactNode }> = ({ at, tone = NIGHT, way, y = 0, url }) => {
  const t = useT() - at;
  const L = useLayout();
  if (t < 0) return null;
  const row = (id: Row, i: number, top: number, style: React.CSSProperties, node: React.ReactNode) => (
    <div key={id} style={{ position: "absolute", left: 0, right: 0, top: top + y, display: "flex", justifyContent: "center", ...way(id, t, i) }}>
      <div data-word="" style={{ fontFamily: sans, whiteSpace: "nowrap", textAlign: "center", ...style }}>{node}</div>
    </div>
  );
  return (
    <div style={{ position: "absolute", left: L.left, width: L.w, top: 0, height: L.H, zIndex: 9500 }}>
      {row("name", 0, END.name, { ...headline(192), color: tone.ink, lineHeight: 1.12 }, "quickshop")}
      {row("tag1", 1, END.tag, { ...headline(86), lineHeight: 1.12, ...tint(tone.accent) }, "The webstore for")}
      {row("tag2", 2, END.tag + 94, { ...headline(86), lineHeight: 1.12, ...tint(tone.accent) }, "Minecraft servers.")}
      {row("url", 3, END.url, { fontSize: 78, fontWeight: 650, letterSpacing: "-0.035em", lineHeight: 1.2, color: tone.ink }, url ?? URL)}
      {row("legal", 4, END.legal, { fontSize: 35, fontWeight: 500, letterSpacing: "-0.02em", lineHeight: 1.28, color: tone.soft }, DISCLAIMER.split(/(?<=\.) /).flatMap((s) => (s.length > 50 ? s.split(/(?<=associated) /) : [s])).map((s) => <div key={s}>{s}</div>))}
    </div>
  );
};
// Rows that rise into their place one after the other; most cards add something of their own to it.
export const RISE: Way = (_, t, i) => ({ opacity: go(t, i * 1.5, 7, (x) => x), transform: `translateY(${((1 - come(t, i * 1.5, 12)) * 60).toFixed(2)}px)` });
