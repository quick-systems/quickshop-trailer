import { AbsoluteFill } from "remotion";
import { pick } from "../core/layout";
import { OUT, leave, mix, ramp } from "../core/motion";
import { Copy, Logo, PURPLE, useScene } from "../core/ui";
import { IslandView } from "../island/view";
import type { Cues, Previews, Scene } from "../scene";

const LINES = ["Your server", "deserves", "a real store."];

export const Hook: Scene = ({ dur, lines = LINES, sub, tint = PURPLE }) => {
  const { t, L } = useScene();
  const out = dur - 8;
  const gone = leave(t, out);
  // The camera is already moving on frame 0, brakes, then keeps a slow drift.
  const push = ramp(t, 0, 48, 0, 1, OUT);
  const drift = t / dur;
  const pose = {
    x: pick(L, 1370, 560) + (1 - push) * pick(L, 60, 40),
    y: pick(L, 634, 1430) + (1 - push) * pick(L, 30, 50),
    s: pick(L, 1.66, 1.76) * (mix(0.87, 1, push) + 0.05 * drift),
    yaw: mix(-8, 26, push) + 7 * drift,
    pitch: mix(31, 23, push),
  };
  const size = pick(L, 104, 104);
  const logoH = pick(L, 74, 84);
  const block = logoH + pick(L, 52, 44) + lines.length * size * 1.06;
  const top = pick(L, L.H / 2 - block / 2, L.top);
  return (
    <AbsoluteFill>
      <IslandView pose={pose} tint={tint} light={0.7} opacity={1 - gone} />
      <Logo
        height={logoH}
        style={{
          position: "absolute",
          left: L.left,
          top,
          opacity: 1 - gone,
          translate: `0 ${-24 * gone}px`,
        }}
      />
      <Copy
        lines={lines}
        sub={sub}
        x={L.left}
        y={top + block - lines.length * size * 1.06}
        size={size}
        subSize={44}
        at={-1}
        out={out}
        tint={tint}
      />
    </AbsoluteFill>
  );
};

// The camera is mid-flight on frame 0.
export const cues: Cues = { main: [[0, "whoosh", 0.8]] };
export const previews: Previews = {
  main: { dur: 90, hook: true, lines: LINES },
};
