import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { sans } from "./fonts";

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
