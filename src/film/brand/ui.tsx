import { Img } from "remotion";
import { FontAwesomeIcon } from "@/../node_modules/@fortawesome/react-fontawesome";
import { faStripe } from "@/../node_modules/@fortawesome/free-brands-svg-icons";
import { mono } from "../core/fonts";
import { asset } from "../core/asset";
import { flex, useT } from "./kit";
import { go, RELEASE } from "../kit/ease";

// The panels of the site at the size of a film: the same surface, hairline, type and colours, drawn at the px of the frame.
export const HAIR = "rgba(255,255,255,.1)";
export const TEAL = "#5eead4";
export const GREEN = "#4ade80";
export const GOLD = "#fbbf24";

export const Panel: React.FC<{ r?: number; hot?: number; bg?: string; style?: React.CSSProperties; children?: React.ReactNode }> = ({ r = 36, hot = 0, bg = "#0e0e12", style, children }) => (
  <div style={{ position: "absolute", inset: 0, borderRadius: r, boxSizing: "border-box", background: bg, boxShadow: `inset 0 0 0 2px color-mix(in srgb, #a855f7 ${(hot * 78).toFixed(0)}%, ${HAIR}), inset 0 0 90px rgba(168,85,247,${(0.13 * hot).toFixed(3)})`, color: "#fff", fontFamily: flex, letterSpacing: "-0.02em", ...style }}>
    {children}
    <div style={{ position: "absolute", left: r * 0.8, right: r * 0.8, top: 0, height: 3, background: "linear-gradient(90deg, transparent, rgba(255,255,255,.5) 22%, rgba(233,213,255,.62) 50%, rgba(255,255,255,.34) 78%, transparent)" }} />
  </div>
);
export const Mono: React.FC<{ size: number; colour?: string; style?: React.CSSProperties; children: React.ReactNode }> = ({ size, colour = "#fff", style, children }) => <span style={{ fontFamily: mono, fontSize: size, color: colour, letterSpacing: "-0.01em", whiteSpace: "pre", lineHeight: 1.2, ...style }}>{children}</span>;

export const Head: React.FC<{ name: string; size: number; r?: number }> = ({ name, size, r = 12 }) => <Img src={asset(`/heads/${name}`)} alt="" style={{ width: size, height: size, borderRadius: r, imageRendering: "pixelated", display: "block", flex: "none" }} />;

// The art of the demo items: where the picture itself lies in its file, which has room and a glow around it.
export const ART = {
  "vip-rank": { x: 310, y: 142, w: 180, h: 216, cell: 18 },
  "mvp-rank": { x: 292, y: 142, w: 216, h: 234, cell: 18 },
  "legend-rank": { x: 292, y: 142, w: 234, h: 234, cell: 18 },
  "vote-key": { x: 328, y: 106, w: 144, h: 288, cell: 18 },
  "epic-key": { x: 292, y: 106, w: 216, h: 288, cell: 18 },
  "particle-trail": { x: 364, y: 142, w: 144, h: 234, cell: 18 },
} as const;
export type ItemId = keyof typeof ART;
export const itemFile = (id: ItemId) => asset(`/demo/items/${id}.png`);
export const ItemArt: React.FC<{ id: ItemId; h: number; style?: React.CSSProperties }> = ({ id, h, style }) => {
  const a = ART[id];
  const k = h / a.h;
  return (
    <span style={{ position: "relative", display: "block", overflow: "hidden", width: a.w * k, height: h, flex: "none", ...style }}>
      <Img src={itemFile(id)} alt="" style={{ position: "absolute", left: -a.x * k, top: -a.y * k, width: 800 * k, height: 500 * k, maxWidth: "none", imageRendering: "pixelated" }} />
    </span>
  );
};

export const Chat: React.FC<{ name: string; text: string; time: string }> = ({ name, text, time }) => (
  <Panel>
    <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", padding: "0 36px 0 34px", gap: 32 }}>
      <Head name={name} size={86} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <Mono size={34} colour="rgba(255,255,255,.5)" style={{ display: "block", marginBottom: 5 }}>{name}</Mono>
        <div style={{ fontSize: 48, fontWeight: 560, letterSpacing: "-0.03em", lineHeight: 1.1, whiteSpace: "nowrap" }}>{text}</div>
      </div>
      <Mono size={34} colour="rgba(255,255,255,.42)">{time}</Mono>
    </div>
  </Panel>
);

export const Paid: React.FC<{ item?: ItemId; name: string; who: string; right: React.ReactNode; tone?: string; hot?: number }> = ({ item = "mvp-rank", name, who, right, tone = GREEN, hot }) => (
  <Panel hot={hot}>
    <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", padding: "0 38px 0 36px", gap: 32 }}>
      <ItemArt id={item} h={132} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 56, fontWeight: 610, letterSpacing: "-0.04em", lineHeight: 1.1 }}>{name}</div>
        <div style={{ fontSize: 40, fontWeight: 450, letterSpacing: "-0.015em", color: "rgba(255,255,255,.6)", marginTop: 4 }}>{who}</div>
      </div>
      <div style={{ fontSize: 50, fontWeight: 600, letterSpacing: "-0.035em", color: tone, whiteSpace: "nowrap" }}>{right}</div>
    </div>
  </Panel>
);

// A console line that types itself: `n` letters of it are there. A long one goes over two rows.
export const Command: React.FC<{ rows: readonly string[]; n?: number; size?: number; hot?: number; caret?: boolean }> = ({ rows, n = 1e6, size = 42, hot = 1, caret }) => {
  const from = rows.map((_, i) => rows.slice(0, i).join(" ").length + (i ? 1 : 0));
  const now = from.filter((a) => a <= Math.max(0, n)).length - 1;
  return (
    <Panel hot={hot}>
      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", padding: "0 38px", gap: size * 0.5 }}>
        <Mono size={size} colour="rgba(255,255,255,.36)" style={{ alignSelf: rows.length > 1 ? "flex-start" : undefined, paddingTop: rows.length > 1 ? 40 : 0, lineHeight: 1.36 }}>&gt;_</Mono>
        <div>
          {rows.map((row, i) => (
            <Mono key={row} size={size} colour={TEAL} style={{ display: "block", minHeight: "1.36em", lineHeight: 1.36 }}>
              {row.slice(0, Math.max(0, Math.floor(n) - from[i]))}
              {caret && i === now ? <span style={{ display: "inline-block", width: size * 0.09, height: size * 1.05, verticalAlign: "-0.18em", marginLeft: 3, background: "#c084fc" }} /> : null}
            </Mono>
          ))}
        </div>
      </div>
    </Panel>
  );
};

// A line of the chat in the game, broken where the game would break it.
export const Broadcast: React.FC<{ rows: readonly string[]; note?: string; size?: number }> = ({ rows, note, size = 56 }) => (
  <Panel>
    <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 42px" }}>
      {rows.map((row, i) => (
        <Mono key={row} size={size} style={{ lineHeight: 1.24, letterSpacing: "-0.03em" }}>
          {i ? null : <span style={{ color: GOLD }}>[Server] </span>}
          {row}
        </Mono>
      ))}
      {note ? <Mono size={35} colour="rgba(255,255,255,.5)" style={{ marginTop: 14 }}>{note}</Mono> : null}
    </div>
  </Panel>
);

export const Stripe: React.FC<{ size: number; colour?: string }> = ({ size, colour = "#a5a0ff" }) => <FontAwesomeIcon icon={faStripe} style={{ fontSize: size, height: size, color: colour, display: "block" }} />;

export const Button: React.FC<{ kind?: "white" | "violet"; size?: number; press?: number; style?: React.CSSProperties; children: React.ReactNode }> = ({ kind = "white", size = 42, press = 0, style, children }) => (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      gap: size * 0.32,
      borderRadius: 28,
      fontSize: size,
      fontWeight: 600,
      letterSpacing: "-0.03em",
      whiteSpace: "nowrap",
      transform: `scale(${1 - 0.03 * press})`,
      ...(kind === "white" ? { background: "#f4f4f5", color: "#050507" } : { background: "linear-gradient(180deg, #8b3fe0, #6420b8)", color: "#fff", boxShadow: "inset 0 2px 0 rgba(255,255,255,.22), inset 0 0 0 1.5px rgba(216,180,254,.28)" }),
      ...style,
    }}
  >
    {children}
  </div>
);

// Words that are swapped as a whole: the old ones leave through the top of their window, the new ones come from below, so nothing in between is ever seen. `at` is when each of them comes, from the second on.
export const Swap: React.FC<{ of: readonly string[]; at: readonly number[]; w: number; h: number; right?: boolean; style: React.CSSProperties }> = ({ of, at, w, h, right, style }) => {
  const t = useT();
  return (
    <span style={{ position: "relative", display: "block", width: w, height: h, overflow: "hidden", whiteSpace: "nowrap", ...style, lineHeight: `${h}px` }}>
      {of.map((text, i) => {
        const come = i ? go(t, at[i - 1], 10) : 1;
        const gone = i < at.length ? go(t, at[i] - 5, 5, RELEASE) : 0;
        return come > 0 && gone < 1 ? <span key={i} style={{ position: "absolute", ...(right ? { right: 8 } : { left: 0 }), top: 0, transform: `translateY(${(h * (1 - come) - h * gone).toFixed(2)}px)` }}>{text}</span> : null;
      })}
    </span>
  );
};
