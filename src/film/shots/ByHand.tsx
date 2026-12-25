import { useCurrentFrame } from "remotion";
import { pick, useLayout, type Layout } from "../core/layout";
import { ChatBox } from "../island/chat";
import { Camera } from "../kit/camera";
import { clamp01, decay, go, mix, SETTLE, track } from "../kit/ease";
import { Shards, Streak, wobble } from "../kit/energy";
import { between, Gem, lensOf } from "../kit/gem";
import { Brand, Line } from "../kit/line";
import { Plane3D } from "../kit/plane";
import type { Shot, ShotProps } from "../kit/reel";
import { shake, Stage } from "../kit/stage";
import { beat } from "../kit/time";
import type { Cue } from "../Sound";

// The problem: a player who paid and waits. Three messages hit the chat on the beat, then the rank breaks through them.
const SAYS = ["I paid for MVP", "where is my rank?", "hello? admin?"];
const BOX = { w: 264, h: 50 };
type Plan = { rows: readonly string[]; size: readonly [wide: number, tall: number]; lands: readonly number[] };
const AWAY = 8;

const makeView = ({ rows, size, lands }: Plan): React.FC<ShotProps> => {
  const at = lands.map((b) => (b < 0 ? -99 : Math.round(beat(b))));
  return function ByHand({ len, tint }) {
    const t = useCurrentFrame();
    const L = useLayout();
    const break_ = len - AWAY;
    const boom = go(t, break_, AWAY + 4, (x) => x ** 1.2);
    const kick = at.reduce((v, a) => v + decay(t, a, 9), 0);
    const s = at.map((a) => shake(t, a, 12)).reduce((p, q) => ({ x: p.x + q.x, y: p.y + q.y }), { x: 0, y: 0 });
    const lens = {
      x: s.x,
      y: s.y,
      zoom: track(t, 1.14, [[-4, 1, 16], [10, 1.05, 80, SETTLE]]) + 0.03 * Math.min(1, kick),
      yaw: track(t, 24, [[-4, 7, 18], [10, -8, 80, SETTLE]]),
      pitch: track(t, -8, [[-4, -2, 18], [10, 4, 80, SETTLE]]),
      roll: track(t, 3, [[-4, 0, 16]]),
    };
    return (
      <Camera lens={lens}>
        <Stage tint={tint} glow={1 + 0.3 * Math.min(1, kick)} rush={boom}>
          <Label L={L} out={break_} />
          {SAYS.map((says, i) => {
            const from = at[i] - 8;
            if (t < from) return null;
            const p = at[i] < 0 ? 1 : go(t, from, 8, (x) => x ** 3);
            const side = i % 2 ? 1 : -1;
            // Every new one pushes the older ones back for a moment.
            const push = at.slice(i + 1).reduce((v, a) => v + decay(t, a, 10), 0);
            const y = pick(L, 400 + i * 184 - 540, 1026 + i * 184 - 960);
            const x = pick(L, 430, -35);
            return (
              <Plane3D key={says} x={x + side * 900 * boom} y={y + 7 * Math.sin(t * 0.1 - i * 0.9) + (i - 1) * 700 * boom} z={mix(1000, 0, p) - 70 * push + 600 * boom} rx={mix(-46, 0, p) + 120 * boom * side} ry={side * 3 + 3 * Math.sin(t * 0.07 + i) + wobble(t, at[i], 9) + 90 * boom * side} rz={mix(side * 12, 0, p) + 60 * boom * side} scale={3.24} opacity={clamp01((t - from) / 3) * (1 - clamp01((boom - 0.6) / 0.4))} w={BOX.w} h={BOX.h} crisp={3} radius={12} shadow card={p === 1 && !boom} track={`message${i}`} fast={p < 1 || boom > 0} over={i}>
                <ChatBox w={BOX.w} h={BOX.h} scale={1}>
                  <p style={{ alignSelf: "stretch", margin: "auto 0", whiteSpace: "nowrap", fontSize: 17, letterSpacing: "-0.03em" }}>
                    <span style={{ color: "#ffff55" }}>Steve:</span> <span style={{ color: "#fff" }}>{says}</span>
                  </p>
                </ChatBox>
              </Plane3D>
            );
          })}
          <Breaker t={t} at={break_} L={L} />
          <Line rows={rows} size={pick(L, ...size)} at={-5} out={break_ - 1} tint={tint}>
            <Brand />
          </Line>
        </Stage>
      </Camera>
    );
  };
};

const Label: React.FC<{ L: Layout; out: number }> = ({ L, out }) => {
  const t = useCurrentFrame();
  return (
    <Plane3D x={pick(L, 430, -35)} y={pick(L, 272 - 540, 886 - 960)} z={0} w={840} h={80} opacity={1 - go(t, out, 4)}>
      <div data-word="" style={{ width: "fit-content", fontFamily: '"QS Pixelify Sans", monospace', fontSize: 58, lineHeight: "80px", color: "#8ff0c8", whiteSpace: "nowrap" }}>Minecraft server chat</div>
    </Plane3D>
  );
};

const Breaker: React.FC<{ t: number; at: number; L: Layout }> = ({ t, at, L }) => {
  if (t < at) return null;
  const p = go(t, at, AWAY, (x) => x ** 1.35);
  const from = pick(L, { x: 1390, y: 570, s: 40 }, { x: 505, y: 1170, s: 40 });
  return (
    <>
      <Streak a={from} b={lensOf(L)} p={p} />
      <Gem at={between(from, lensOf(L), p)} spin={360 * p - 360} glow={0.6} />
      <Shards at={at} x={from.x - L.W / 2} y={from.y - L.H / 2} z={0} count={30} power={90} size={26} seed="break" />
    </>
  );
};

export const byHandShot = (plan: Plan): Pick<Shot, "View" | "cues"> => ({
  View: makeView(plan),
  cues: (len) => [
    { at: 0, sound: "impact", event: "headline stands", gain: -5, duck: 2 },
    ...plan.lands.flatMap((b, i): Cue[] => (b < 0 ? [] : [{ at: Math.round(beat(b)), sound: "thud", event: `message ${i + 1} hits the chat`, gain: -1, pan: i % 2 ? 0.2 : -0.2 }, { at: Math.round(beat(b)), sound: "pop", event: "chat message", gain: -3, pan: i % 2 ? 0.2 : -0.2 }])),
    { at: len - 26, to: len - AWAY, sound: "riser", event: "tension before the rank breaks through", gain: -2 },
    { at: len - AWAY, sound: "impact", event: "rank breaks through the messages", gain: 0, duck: 3 },
    { at: len - AWAY, to: len + 6, sound: "whoosh", event: "rank fills the frame", pan: "gem", gain: 2 },
  ],
});
