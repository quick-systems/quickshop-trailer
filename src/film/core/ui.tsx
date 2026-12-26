import { sans } from "./fonts";

export const INK = "#050507";
export const DISCLAIMER = "Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.";
export const URL = "quickshop.kotelek.dev";

export type Tint = { a: string; b: string };
export const PURPLE: Tint = { a: "#611aa8", b: "#9d55f0" };

// `plain` 0 to 1 takes the colour out of it.
export const accentOf = (plain: number): React.CSSProperties => ({
  // Not the shorthand: that would drop the clip every time the colour changes.
  backgroundImage: `linear-gradient(100deg, color-mix(in srgb, ${PURPLE.b} ${(38 * (1 - plain)).toFixed(1)}%, #ffffff) 0%, color-mix(in srgb, ${PURPLE.b} ${(82 * (1 - plain)).toFixed(1)}%, #ffffff) 100%)`,
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  color: "transparent",
  // Keeps descenders inside the painted box.
  paddingBottom: "0.14em",
  marginBottom: "-0.14em",
});
export const accent = accentOf(0);

export const headline = (size: number): React.CSSProperties => ({ fontFamily: sans, fontSize: size, fontWeight: 700, letterSpacing: "-0.04em", lineHeight: 1.06, color: "#fff", whiteSpace: "nowrap" });
