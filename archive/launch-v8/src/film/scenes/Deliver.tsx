import { AbsoluteFill } from "remotion";
import { pick } from "../core/layout";
import { IN_OUT, enter, leave, ramp } from "../core/motion";
import { Copy, PURPLE, Step, copyBox, useScene } from "../core/ui";
import { Place } from "../core/viewport";
import { ChatBox, ConsoleBox, ServerLine } from "../island/chat";
import { IslandView, NameTag } from "../island/view";
import { HOME, MEADOW } from "../island/voxel";
import type { Cues, Previews, Scene } from "../scene";

// The frame the beam hits Steve, per cut. It sits on the drop of the music.
export const STRIKE = { main: 51, overview: 51, long: 103 } as const;

const LINES = ["Delivered in game.", "Automatically."];
const NEXT = ["Every paid order", "runs its commands."];
const MVP = "lp user Steve parent add mvp";
const MORE = [
  "lp user Alex parent add vip",
  "crate key give Notch epic 1",
  "crate key give Jeb_ vote 5",
];

const chars = (text: string, t: number, from: number, to: number) =>
  Math.round(ramp(t, from, to, 0, text.length, (x) => x));

const strikeOf = (variant: string) =>
  STRIKE[variant as keyof typeof STRIKE] ?? STRIKE.main;
const timing = (variant: string) => {
  const hit = strikeOf(variant);
  const typedAt = hit - 14;
  const consoleOut = typedAt + 52;
  const chatAt = consoleOut + 2;
  const nextAt = variant === "long" ? chatAt + 80 : 1e6;
  return {
    typedAt,
    consoleOut,
    chatAt,
    nextAt,
    more: MORE.map((text, i) => ({ text, at: nextAt + 26 + i * 18 })),
  };
};

export const Deliver: Scene = ({
  dur,
  lines = LINES,
  tint = PURPLE,
  variant = "main",
}) => {
  const { t, L } = useScene();
  const hit = strikeOf(variant);
  const long = variant === "long";
  const out = dur - 8;
  const gone = leave(t, out);
  const copy = copyBox(L);

  // One block at a time under the headline: the console, then the chat, and in the long cut the console again.
  const { typedAt, consoleOut, chatAt, nextAt, more } = timing(variant);
  const headOut = long ? nextAt : out;

  const after = t - hit;
  const flash = after < 0 ? 0 : Math.exp(-after / 7);
  const again = more.reduce(
    (m, r) => (t < r.at + 10 ? m : Math.max(m, Math.exp(-(t - r.at - 10) / 9))),
    0,
  );
  const beacon = after < 0 ? 0 : 0.72 + 0.48 * flash + 0.3 * again;
  const light = 0.55 + (after < 0 ? 0 : 0.2 + 0.25 * flash + 0.12 * again);
  const p = t / dur;
  const rise = enter(t, 0, 22);
  const push = ramp(t, hit, hit + 40, 0, 1, IN_OUT);
  // The three-line console of the long cut is taller, so the camera makes room above the player.
  const down = pick(L, 0, 165) * ramp(t, nextAt, nextAt + 24);
  const pose = {
    x: pick(L, 1425, 520),
    y: pick(L, 690, 1330) + (1 - rise) * 60 + 50 * push + down,
    s: pick(L, 1.54, 1.84) * (1 + 0.1 * p + 0.12 * push) - 0.05 * flash,
    yaw: -34 + 62 * p,
    pitch: 24 - 4 * p,
  };
  const spec = pick(L, HOME, MEADOW);
  const swap = hit + 6;
  const ranked = t >= swap + 5;
  const slotY = pick(L, 0, 490);
  const consoleW = 239;
  const chatW = pick(L, 282, 246);
  const slot = (w: number, body: (scale: number) => React.ReactNode) => (
    <Place x={L.left} y={pick(L, 645, slotY)} scale={1} ax={0} ay={0}>
      {body(pick(L, 760, 870) / w)}
    </Place>
  );
  return (
    <AbsoluteFill>
      <IslandView
        pose={pose}
        spec={spec}
        tint={tint}
        light={light}
        beacon={beacon}
        reach={pick(L, 1000, 640)}
        opacity={rise * (1 - gone)}
      />
      <NameTag
        pose={pose}
        spec={spec}
        size={pick(L, 44, 52)}
        name="Steve"
        opacity={rise * (1 - leave(t, swap, 5)) * (1 - gone)}
      />
      {ranked ? (
        <NameTag
          pose={pose}
          spec={spec}
          size={pick(L, 44, 52)}
          rank="MVP"
          name="Steve"
          opacity={enter(t, swap + 5, 8) * (1 - gone)}
        />
      ) : null}
      <Copy
        {...copy}
        y={pick(L, 560, copy.y)}
        ay={pick(L, 1, 0)}
        lines={lines}
        at={0}
        out={headOut}
        tint={tint}
      />
      {long ? (
        <Copy
          {...copy}
          y={pick(L, 560, copy.y)}
          ay={pick(L, 1, 0)}
          lines={NEXT}
          at={nextAt + 8}
          out={out}
          tint={tint}
        />
      ) : null}
      <Step from={long ? 14 : 3} to={consoleOut}>
        {slot(consoleW, (scale) => (
          <ConsoleBox
            w={consoleW}
            scale={scale}
            rows={[
              {
                text: MVP,
                shown: chars(MVP, t, long ? 26 : 8, typedAt),
                done: enter(t, typedAt + 4, 8),
              },
            ]}
          />
        ))}
      </Step>
      <Step from={chatAt} to={long ? nextAt + 7 : out + 7}>
        {slot(chatW, (scale) => (
          <ChatBox w={chatW} scale={scale}>
            <ServerLine player="Steve" product="MVP rank" />
          </ChatBox>
        ))}
      </Step>
      {long ? (
        <Step from={nextAt + 16} to={out + 7}>
          {slot(consoleW, (scale) => (
            <ConsoleBox
              w={consoleW}
              scale={scale}
              rows={more.map((r) => ({
                text: r.text,
                shown: chars(r.text, t, r.at, r.at + 10),
                done: enter(t, r.at + 13, 8),
              }))}
            />
          ))}
        </Step>
      ) : null}
    </AbsoluteFill>
  );
};

const cuesFor = (variant: string): Cues[string] => {
  const { typedAt, chatAt, more } = timing(variant);
  return [
    [typedAt + 4, "tick"],
    [strikeOf(variant), "beam"],
    [chatAt, "pop"],
    ...(variant === "long"
      ? more.map((r) => [r.at + 13, "tick"] as const)
      : []),
  ];
};
export const cues: Cues = {
  main: cuesFor("main"),
  overview: cuesFor("overview"),
  long: cuesFor("long"),
};

const TINT = { a: "#0b5a44", b: "#34d399" };
export const previews: Previews = {
  main: { dur: 206, variant: "main" },
  overview: { dur: 167, variant: "overview" },
  long: { dur: 334, variant: "long", tint: TINT },
};
