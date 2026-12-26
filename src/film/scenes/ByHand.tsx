import { Img } from "remotion";
import { asset } from "../core/asset";
import { fill, heroOf } from "../core/hero";
import { useLayout, type Layout } from "../core/layout";
import type { Pose } from "../kit/camera";
import { clamp01, go, SETTLE, SWING } from "../kit/ease";
import { mixPose, Surface, type Face } from "../kit/surface";
import type { Scene, SceneProps } from "../kit/world";
import { SALE } from "../parts/demo";
import type { Cue } from "../Sound";
import { f, nudge, restOf, Says, useT, type From, type Say } from "./common";

// The problem: a player who paid and waits. Three messages hit the chat on the beat, then the store that answers them grows out of the middle one.
const SAYS = ["I paid for MVP", "where is my rank?", "hello? admin?"];
const BOX = { w: 400, h: 122 };
const PIXEL = '"QS Pixelify Sans", monospace';
const face = (L: Layout, i: number): Face => ({
  ...BOX,
  scale: fill(L, BOX.w),
  radius: 30,
  bg: "#24222e",
  node: (
    <div style={{ height: BOX.h, display: "flex", alignItems: "center", gap: 17, padding: "0 16px", fontFamily: PIXEL, whiteSpace: "nowrap" }}>
      <Img src={asset(`/heads/${SALE.player}`)} style={{ width: 74, height: 74, borderRadius: 8, imageRendering: "pixelated" }} />
      <div>
        <div style={{ fontSize: 27, lineHeight: 1.1, color: "#ffff55" }}>{SALE.player}</div>
        <div style={{ fontSize: 30.5, lineHeight: 1.25, color: "#fff" }}>{SAYS[i]}</div>
      </div>
    </div>
  ),
});
const placeOf = (L: Layout, i: number): Pose => {
  const H = heroOf(L);
  const h = BOX.h * fill(L, BOX.w);
  return { ...restOf(L), y: H.y - H.h / 2 + h / 2 + i * (h + (H.h - 3 * h) / 2) };
};
export const messagesLeft = (L: Layout): From => ({ face: face(L, 1), pose: placeOf(L, 1) });

export const byHandScene = ({ id = "chat", says, lands }: { id?: string; says: readonly Say[]; lands: readonly number[] }): Scene => {
  const at = lands.map((b) => (b < 0 ? -30 : f(b)));
  const View: React.FC<SceneProps> = ({ len }) => {
    const t = useT();
    const L = useLayout();
    const close = go(t, len - 2, 11, SWING);
    return (
      <>
        {SAYS.map((says, i) => {
          if (t < at[i] - 9 || (i === 1 && t >= len)) return null;
          const p = go(t, at[i] - 9, 11);
          const side = i % 2 ? 1 : -1;
          // Every new one pushes the others back for a moment.
          const push = at.reduce((v, a, j) => (j === i ? v : v + nudge(t, a, 3, 14)), 0) - 0.8 * nudge(t, at[i] + 2, 2, 12);
          const own: Pose = { ...placeOf(L, i), z: 700 * (1 - p) - 90 * push, x: (placeOf(L, i).x ?? 0) + side * 500 * (1 - p), ry: (restOf(L).ry ?? 0) + side * 30 * (1 - p) + 3 * Math.sin(t * 0.06 + i * 1.4) * (1 - close), rz: side * 7 * (1 - p) };
          const pose = i === 1 ? mixPose(own, placeOf(L, 1), close) : mixPose(own, { ...placeOf(L, 1), z: -120 }, close);
          return <Surface key={says} steps={[{ at: -99, face: face(L, i), pose }]} shadow card fast={p < 1 || close > 0} opacity={clamp01(p * 3) * (i === 1 ? 1 : 1 - clamp01((close - 0.6) / 0.4))} track={`message${i}`} over={i === 1 ? 9 : i} />;
        })}
        <Says says={says} len={len} first />
      </>
    );
  };
  return {
    id,
    at: 0,
    tail: 9,
    View,
    moves: (len) => ({
      open: [[-30, 40, 1], [len - 8, 26, 8]],
      yaw: [[-30, 18, 1], [-10, -5, 40, SETTLE], ...at.slice(1).map((a, i) => [a - 6, i % 2 ? -4 : 6, 22, SWING] as const), [len - 9, 0, 9, SWING]],
      pitch: [[-30, -8, 1], [-10, 1, 40, SETTLE]],
      zoom: [[-30, 1.1, 1], [-10, 1, 28, SETTLE], [f(4), 1.04, len - f(4) - 8, SETTLE], [len - 9, 1, 9, SWING]],
    }),
    cues: (len): Cue[] => [
      ...at.flatMap((a, i): Cue[] => (a < 0 ? [] : [{ at: a, sound: "pop", event: `message ${i + 1} in the chat`, gain: 0, pan: i % 2 ? 0.2 : -0.2 }, { at: a, sound: "thud", event: "it pushes the others back", gain: -7 }])),
      { at: len - 9, to: len + 4, sound: "whoosh", event: "the messages close up", gain: -4 },
    ],
  };
};
