import { useCurrentFrame } from "remotion";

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
