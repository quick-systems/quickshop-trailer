import { Img, staticFile } from "remotion";
import { FontAwesomeIcon } from "@/../node_modules/@fortawesome/react-fontawesome";
import { faStripe } from "@/../node_modules/@fortawesome/free-brands-svg-icons";
import { mono } from "../core/fonts";
import { asset } from "../core/asset";
import { flex } from "./kit";

// The panels of the site at the size of a film: the same surface, hairline, type and colours, drawn at the px of the frame.
const HAIR = "rgba(255,255,255,.1)";
export const TEAL = "#5eead4";
export const GREEN = "#4ade80";
const PINK = "#f07bf5";

export const Panel: React.FC<{ r?: number; hot?: number; bg?: string; style?: React.CSSProperties; children?: React.ReactNode }> = ({ r = 36, hot = 0, bg = "#0e0e12", style, children }) => (
  <div style={{ position: "absolute", inset: 0, borderRadius: r, boxSizing: "border-box", background: bg, boxShadow: `inset 0 0 0 2px color-mix(in srgb, #a855f7 ${(hot * 78).toFixed(0)}%, ${HAIR}), inset 0 0 90px rgba(168,85,247,${(0.13 * hot).toFixed(3)})`, color: "#fff", fontFamily: flex, letterSpacing: "-0.02em", ...style }}>
    {children}
    <div style={{ position: "absolute", left: r * 0.8, right: r * 0.8, top: 0, height: 3, background: "linear-gradient(90deg, transparent, rgba(255,255,255,.5) 22%, rgba(233,213,255,.62) 50%, rgba(255,255,255,.34) 78%, transparent)" }} />
  </div>
);
export const Mono: React.FC<{ size: number; colour?: string; style?: React.CSSProperties; children: React.ReactNode }> = ({ size, colour = "#fff", style, children }) => <span style={{ fontFamily: mono, fontSize: size, color: colour, letterSpacing: "-0.01em", whiteSpace: "pre", lineHeight: 1.2, ...style }}>{children}</span>;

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

export const Paid: React.FC<{ item?: ItemId; name: string; who: string; right: React.ReactNode; tone?: string; hot?: number; read?: "ui" }> = ({ item = "mvp-rank", name, who, right, tone = GREEN, hot, read = "ui" }) => (
  <Panel hot={hot}>
    <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", padding: "0 38px 0 36px", gap: 32 }}>
      <ItemArt id={item} h={132} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 56, fontWeight: 610, letterSpacing: "-0.04em", lineHeight: 1.1 }}><span data-read={read}>{name}</span></div>
        <div style={{ fontSize: 42, fontWeight: 450, letterSpacing: "-0.015em", color: "rgba(255,255,255,.66)", marginTop: 4 }}><span data-read={read}>{who}</span></div>
      </div>
      <div style={{ fontSize: 50, fontWeight: 600, letterSpacing: "-0.035em", color: tone, whiteSpace: "nowrap" }}><span data-read={read}>{right}</span></div>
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
        <div data-read={n >= rows.join(" ").length ? "ui" : undefined}>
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

// What the plugin writes into the chat of the game after a sale, in its own words and colours.
export const Says: React.FC<{ who?: string; what?: string; size?: number; children?: React.ReactNode }> = ({ who = "Steve", what = "MVP rank", size = 62 }) => (
  <Panel bg="rgba(8,7,12,.94)" r={24}>
    <div data-read="ui" style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", justifyContent: "center", padding: `0 ${size * 0.66}px`, gap: size * 0.26 }}>
      <Mono size={size} style={{ fontWeight: 700, letterSpacing: "-0.03em" }}>PLAYER <span style={{ color: PINK }}>{who}</span> BOUGHT </Mono>
      <Mono size={size} colour={PINK} style={{ fontWeight: 700, letterSpacing: "-0.03em" }}>{`  ${what}`}</Mono>
    </div>
  </Panel>
);
// The name over a player, with the rank before it once there is one.
export const Tag: React.FC<{ name?: string; rank?: string; p?: number; size?: number; read?: boolean }> = ({ name = "Steve", rank = "MVP", p = 1, size = 58, read = true }) => (
  <Panel r={16} bg="rgba(8,7,12,.92)">
    <div data-read={read && p > 0.99 ? "ui" : undefined} style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", whiteSpace: "nowrap" }}>
      <Mono size={size} colour={PINK} style={{ fontWeight: 700, display: "inline-block", overflow: "hidden", maxWidth: `${(p * 4.2).toFixed(3)}em`, opacity: p }}>{rank ? `[${rank}] ` : ""}</Mono>
      <Mono size={size} style={{ fontWeight: 600 }}>{name}</Mono>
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

export const Tick: React.FC<{ size: number; p?: number }> = ({ size, p = 1 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ flex: "none", transform: `scale(${p.toFixed(3)})`, opacity: Math.min(1, p * 2) }}>
    <circle cx={12} cy={12} r={12} fill="#22c55e" />
    <path d="M6.500 12.500 10.300 16.200 17.500 8.300" fill="none" stroke="#04130a" strokeWidth={2.800} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
// The mark of the plugin's file.
export const Mark: React.FC<{ size: number }> = ({ size }) => (
  <span style={{ width: size, height: size * 0.4, position: "relative", overflow: "hidden", display: "block", flex: "none" }}>
    <Img src={staticFile("site/logo.png")} alt="" style={{ position: "absolute", width: size * 1.024, height: size * 1.024, left: -0.0137 * size, top: -0.308 * size, maxWidth: "none" }} />
  </span>
);
export const Folder: React.FC<{ size: number; colour?: string }> = ({ size, colour = "#c084fc" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ flex: "none" }}><path d="M2 6.500A2.500 2.500 0 0 1 4.500 4h4.300l2.400 2.600h8.300A2.500 2.500 0 0 1 22 9.100v8.400a2.500 2.500 0 0 1-2.500 2.500h-15A2.500 2.500 0 0 1 2 17.500z" fill={colour} /></svg>
);
// The account of the owner at Stripe with what one sale leaves there.
export const Account: React.FC<{ sum: string; note?: string; hot?: number }> = ({ sum, note, hot = 0.8 }) => (
  <Panel r={48} hot={hot}>
    <div style={{ position: "absolute", left: 46, top: 26 }}><Stripe size={150} /></div>
    <div style={{ position: "absolute", right: 46, top: 44 }}><Tick size={96} /></div>
    <div style={{ position: "absolute", left: 46, right: 46, top: 162, fontSize: 160, fontWeight: 630, letterSpacing: "-0.06em", lineHeight: 1.15 }}><span data-read="ui">{sum}</span></div>
    {note ? <div data-read="ui" style={{ position: "absolute", left: 50, bottom: 38, fontSize: 50, fontWeight: 480, letterSpacing: "-0.02em", color: "rgba(255,255,255,.8)" }}>{note}</div> : null}
  </Panel>
);
// A field of the dashboard: its label and what is in it.
export const Field: React.FC<{ label: string; children: React.ReactNode; hot?: number; style?: React.CSSProperties; size?: number }> = ({ label, children, hot = 0, style, size = 50 }) => (
  <div style={{ position: "absolute", ...style }}>
    <div data-read="ui" style={{ fontSize: 36, fontWeight: 520, letterSpacing: "-0.015em", color: "rgba(255,255,255,.62)", marginBottom: 12, whiteSpace: "nowrap" }}>{label}</div>
    <div style={{ height: 96, borderRadius: 22, display: "flex", alignItems: "center", padding: "0 28px", background: "rgba(255,255,255,.05)", boxShadow: `inset 0 0 0 2px color-mix(in srgb, #a855f7 ${(hot * 90).toFixed(0)}%, ${HAIR})`, fontSize: size, fontWeight: 600, letterSpacing: "-0.03em", whiteSpace: "nowrap" }}><span data-read="ui">{children}</span></div>
  </div>
);
