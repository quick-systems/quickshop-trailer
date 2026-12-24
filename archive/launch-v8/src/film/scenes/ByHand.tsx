import { AbsoluteFill } from "remotion";
import { pick } from "../core/layout";
import { enter, leave } from "../core/motion";
import { Copy, copyBox, useScene } from "../core/ui";
import { Place } from "../core/viewport";
import { ChatBox } from "../island/chat";
import type { Cues, Previews, Scene, SceneProps } from "../scene";

const TINT = { a: "#0b5a44", b: "#34d399" };
const LINES = ["Still giving out", "ranks by hand?"];

const ASKS = [
  { who: "Alex", says: "I paid 20 min ago, where is my rank?", at: -30 },
  { who: "Notch", says: "same, still no VIP", at: 0.24 },
  { who: "Jeb_", says: "hello? is anyone there?", at: 0.52 },
];

// Every state of the input, one key at a time: the owner mistypes "parent", deletes it and goes on.
const START = "/lp user Alex ";
const WRONG = "praent";
const REST = "parent add mvp";
const KEYS = [
  ...Array.from({ length: START.length }, (_, i) => START.slice(0, i + 1)),
  ...Array.from(
    { length: WRONG.length },
    (_, i) => START + WRONG.slice(0, i + 1),
  ),
  ...Array(3).fill(START + WRONG),
  ...Array.from(
    { length: WRONG.length - 1 },
    (_, i) => START + WRONG.slice(0, WRONG.length - 1 - i),
  ),
  ...Array.from(
    { length: REST.length - 1 },
    (_, i) => START + REST.slice(0, i + 2),
  ),
];

// The first keys already stand on frame 0.
const LEAD = 6;
const keyAt = (i: number, dur: number) =>
  Math.ceil((i / KEYS.length) * (dur - 30) - LEAD);
const askAt = (at: number, dur: number) => Math.round(at < 0 ? at : at * dur);

export const ByHand: Scene = ({
  dur,
  lines = LINES,
  sub,
  tint = TINT,
  hook,
}) => {
  const { t, L } = useScene();
  const out = dur - 8;
  const gone = leave(t, out);
  const copy = copyBox(L);
  const size = pick(L, 96, 104);
  const w = pick(L, 262, 238);
  const scale = pick(L, 910, 870) / w;
  const x = pick(L, 900, L.left);
  // The box is a fixed window; lines stand on its floor and push the older ones up, as in the game.
  const h = pick(L, 142, 148);
  const total = h * scale + 20 + 48 * scale;
  const y = pick(L, L.H / 2 - total / 2, 580);
  const key = Math.min(
    KEYS.length - 1,
    Math.floor(((t + LEAD) / (dur - 30)) * KEYS.length),
  );
  const shown = hook ? 1 : enter(t, 4, 16);
  const blink = key === KEYS.length - 1 && Math.floor(t / 8) % 2 === 1 ? 0 : 1;
  return (
    <AbsoluteFill>
      <Copy
        {...copy}
        size={size}
        lines={lines}
        sub={sub}
        at={hook ? -1 : 0}
        out={out}
        tint={tint}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          opacity: shown * (1 - gone),
          translate: `0 ${(1 - shown) * 32 - 24 * gone}px`,
        }}
      >
        <Place x={x} y={y} scale={1} ax={0} ay={0}>
          <ChatBox w={w} h={h} scale={scale}>
            {ASKS.map(({ who, says, at }) => {
              const p = enter(t, askAt(at, dur), 12);
              const rows = Math.ceil(
                (who.length + 2 + says.length) / Math.floor((w - 28) / 7.2),
              );
              return p <= 0 ? null : (
                <div
                  key={who}
                  style={{
                    height: (rows * 19.5 + 6) * p,
                    opacity: p,
                    flexShrink: 0,
                  }}
                >
                  <p>
                    <span style={{ color: "#ffff55" }}>{who}:</span>{" "}
                    <span style={{ color: "#fff" }}>{says}</span>
                  </p>
                </div>
              );
            })}
          </ChatBox>
        </Place>
        <Place x={x} y={y + h * scale + 20} scale={1} ax={0} ay={0}>
          <ChatBox w={w} h={48} scale={scale}>
            <p style={{ color: "#fff", whiteSpace: "pre" }}>
              {KEYS[key]}
              <span style={{ opacity: blink }}>_</span>
            </p>
          </ChatBox>
        </Place>
      </div>
    </AbsoluteFill>
  );
};

const base: SceneProps = { dur: 129, hook: true, tint: TINT, lines: LINES };
const cuesFor = (dur: number): Cues[string] => [
  ...KEYS.map((_, i) => i)
    .filter((i) => i && KEYS[i] !== KEYS[i - 1] && keyAt(i, dur) >= 0)
    .map((i) => [keyAt(i, dur), "key", 0.8] as const),
  ...ASKS.filter((a) => a.at >= 0).map(
    (a) => [askAt(a.at, dur), "pop", 0.8] as const,
  ),
];
export const cues: Cues = { main: cuesFor(base.dur) };
export const previews: Previews = { main: base };
