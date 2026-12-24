import { useCurrentFrame } from "remotion";
import { accent, headline, PURPLE, type Tint } from "../core/ui";
import { come, leave } from "./ease";

// A word and the frame it lands on; from -4 to -1 it is there from the start.
export type Word = readonly [text: string, at: number, tone?: "accent"];
type Props = {
  lines: readonly (readonly Word[])[];
  size: number;
  out?: number;
  tint?: Tint;
  align?: "left" | "center";
  // "rise" slides words out of a mask, "slam" drops them in from the front.
  mode?: "rise" | "slam";
  leading?: number;
  style?: React.CSSProperties;
};

export const KineticText: React.FC<Props> = ({ lines, size, out = 1e6, tint = PURPLE, align = "left", mode = "rise", leading = 1.02, style }) => {
  const t = useCurrentFrame();
  let n = 0;
  return (
    <div style={{ ...headline(size), lineHeight: leading, textAlign: align, ...style }}>
      {lines.map((words, i) => (
        <div key={i} style={{ whiteSpace: "nowrap" }}>
          {words.map(([text, at, tone], j) => {
            const p = at < 0 && at > -5 ? 1 : come(t, at, 14);
            const q = leave(t, out + n++ * 0.8, 7);
            const paint = tone === "accent" ? { display: "inline-block", ...accent(tint) } : { display: "inline-block" };
            const gap = j ? "0.24em" : 0;
            if (mode === "slam")
              return (
                <span key={j} style={{ display: "inline-block", marginLeft: gap, opacity: Math.min(1, p * 3) * (1 - q), transform: `translateY(${-0.5 * q}em) scale(${1 + 0.4 * (1 - p)})`, transformOrigin: j ? "0% 60%" : words.length > 1 ? "100% 60%" : "50% 60%" }}>
                  <span data-word="" style={paint}>{text}</span>
                </span>
              );
            return (
              <span key={j} style={{ display: "inline-block", overflow: "hidden", verticalAlign: "top", marginLeft: gap, padding: "0.06em 0.05em 0.2em", marginTop: "-0.06em", marginBottom: "-0.2em", marginRight: "-0.05em", ...(j ? {} : { marginLeft: "-0.05em" }) }}>
                <span data-word="" style={{ ...paint, transform: `translateY(${(1 - p) * 118 - q * 118}%)` }}>{text}</span>
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
};

// Digits that roll to their value, each in its own window. `of` gives the value at a frame.
// Faster than the eye can follow, the number counts in steps, one sharp value a frame; it rolls as it slows down.
export const NumberRoll: React.FC<{ of: (t: number) => number; decimals?: number; prefix?: string; suffix?: string; style?: React.CSSProperties }> = ({ of, decimals = 0, prefix = "", suffix = "", style }) => {
  const t = useCurrentFrame();
  const f = Math.floor(t + 1e-6);
  const quick = Math.abs(of(f + 1) - of(f)) * 10 ** decimals > 0.35;
  const value = of(quick ? f : t);
  const whole = Math.max(1, Math.floor(Math.log10(Math.max(1, value))) + 1);
  const exact = quick ? Math.floor(value * 10 ** decimals + 1e-6) : Math.round(value * 10 ** decimals * 1e4) / 1e4;
  const count = Math.floor(exact);
  const part = exact - count;
  const wheel = (place: number) => {
    const one = 10 ** (place + decimals);
    const digit = Math.floor(count / one) % 10;
    // The last wheel runs with the value; another one turns only while every wheel to its right passes from 9 to 0.
    const turn = count % one === one - 1 ? part : 0;
    return (
      <span key={place} style={{ display: "inline-block", height: "1em", overflow: "hidden", verticalAlign: "top" }}>
        <span style={{ display: "block", transform: `translateY(${-(digit + turn)}em)` }}>
          {Array.from({ length: 11 }, (_, i) => (
            <span key={i} style={{ display: "block", height: "1em", lineHeight: 1 }}>
              {i % 10}
            </span>
          ))}
        </span>
      </span>
    );
  };
  const places = Array.from({ length: whole + decimals }, (_, i) => whole - 1 - i);
  return (
    <span style={{ display: "inline-block", fontVariantNumeric: "tabular-nums", lineHeight: 1, whiteSpace: "nowrap", ...style }}>
      {prefix}
      {places.flatMap((p) => [p === -1 ? <span key="dot">.</span> : null, wheel(p), p > 0 && p % 3 === 0 ? <span key={`s${p}`}>,</span> : null])}
      {suffix}
    </span>
  );
};
