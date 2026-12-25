import { fill, heroOf } from "../core/hero";
import { pick, useLayout, type Layout } from "../core/layout";
import type { Pose } from "../kit/camera";
import { clamp01, decay, go, mix, SETTLE, SWING } from "../kit/ease";
import { Rank3D } from "../kit/item";
import { Halo, Island3D, type IslandPose } from "../kit/stage";
import { Surface, type Step } from "../kit/surface";
import type { Scene, SceneProps } from "../kit/world";
import { SALE } from "../parts/demo";
import { CHAT, chatFace, consoleFace } from "../parts/Messages";
import type { Cue } from "../Sound";
import { checkLeft, checkScale } from "./Buy";
import { f, nudge, Says, useT, type From, type Say } from "./common";
import { isleOf, steveOf, TAG, YAW } from "./isle";

// With a console the plugin runs its command first and the name tag turns when that is done; without one it turns as the rank lands.
// The check closes around the rank and lets it go, the camera goes down with it to the server, and it lands on the player.
type Plan = { id: string; at: number; says: readonly Say[]; land: number; chat: number; console?: { at: number; flip: number }; stays?: boolean };

export const TURNED = 26;
const barOf = (L: Layout): Pose => ({ x: heroOf(L).x, y: pick(L, 350, 434), z: 60, rx: 0, ry: 0 });
export const barScale = (L: Layout) => fill(L, CHAT.w) * pick(L, 1.04, 1);
// The message as this scene leaves it.
export const barLeft = (L: Layout): From => ({ face: chatFace(barScale(L)), pose: barOf(L) });

export const isleAt = (L: Layout, yaw: number, dip = 0): IslandPose => {
  const at = isleOf(L);
  // The message stands under the player, so the ground moves up a little.
  return { ...at, y: at.y - pick(L, 26, 30) + dip, yaw };
};

export const arriveScene = ({ id, at, says, land, chat, console: log, stays }: Plan): Scene => {
  const T = { land: f(land), chat: f(chat), log: f(log?.at ?? chat), flip: f(log?.flip ?? land) };
  const poseAt = (L: Layout, t: number, len: number): IslandPose => {
    const p = go(t, 0, T.land, (x) => 1 - (1 - x) ** 2.6);
    const isle = isleAt(L, YAW - 70 * (1 - p) + TURNED * go(t, T.land, len - T.land, (x) => x), 30 * Math.sin(Math.max(0, t - T.land) * 0.4) * decay(t, T.land, 24));
    return { ...isle, y: isle.y + 1750 * (1 - p), z: -500 * (1 - p) };
  };
  const View: React.FC<SceneProps> = ({ len }) => {
    const t = useT();
    const L = useLayout();
    const still = poseAt(L, Math.min(t, len), len);
    // When it is over, the island goes and leaves the message.
    const isle = { ...still, y: still.y + 1700 * go(t, len, 9, (x) => x ** 1.6) };
    const home = steveOf(poseAt(L, T.land, len));
    const check = checkLeft(L);
    const from = { x: check.pose.x ?? 0, y: check.pose.y ?? 0 };
    const to = { x: home.feet.x, y: home.feet.y - 70 * isle.size };
    const p = go(t, 3, T.land - 3, (x) => x * x * (3 - 2 * x));
    const into = go(t, T.land - 3, 5, (x) => x);
    const ring = { ...check.face, node: null, w: 40, h: 40, radius: 20 * checkScale(L) };
    const up = go(t, T.log - 6, 10);
    const bar: Step[] = [
      ...(log ? [{ at: -99, face: consoleFace(barScale(L), Math.max(0, Math.floor((t - T.log) * 1.1))), pose: barOf(L) }] : []),
      { at: log ? T.chat - 6 : -99, frames: 11, face: chatFace(barScale(L)), pose: barOf(L) },
    ];
    return (
      <>
        {t < 9 ? <Surface steps={[{ at: -99, ...check }, { at: 0, frames: 9, face: ring, pose: check.pose }]} move={{ x: (to.x - from.x) * p, y: (to.y - from.y) * p }} opacity={1 - go(t, 3, 4, (x) => x)} shadow track="check" /> : null}
        <Halo x={isle.x} y={isle.y - 40} z={isle.z} size={620} strength={0.16 + 0.24 * decay(t, T.land, 34)} />
        <Island3D at={isle} track="island" light={0.75 + 0.25 * decay(t, T.land, 40)} beacon={t < T.land ? 0 : 0.3 + 0.55 * Math.max(decay(t, T.land, 34), log ? nudge(t, T.flip + 5, 4, 26) : 0)} reach={pick(L, 300, 230)} tag={t > T.land - 5 && t < len + 5 ? { name: SALE.player, rank: SALE.rank, size: pick(L, ...TAG) * (1 + 0.14 * decay(t, T.flip + 6, 12)), turn: go(t, T.flip + 1, 9, SWING), opacity: go(t, T.land - 5, 5) * (1 - go(t, len, 5, (x) => x)) } : undefined} />
        {t >= 3 && t < T.land + 2 ? <Rank3D x={mix(from.x, to.x, p)} y={mix(from.y, to.y, p) - 60 * Math.sin(Math.PI * p)} z={80} size={mix(mix(90, pick(L, 280, 210), go(t, 3, 8)), 60, into)} spin={420 * p} opacity={clamp01((t - 2) / 4) * (1 - go(t, T.land, 2, (x) => x))} over={400} /> : null}
        {t >= T.log - 6 && t < len ? <Surface steps={bar} move={{ y: 60 * (1 - up), scale: 0.82 + 0.18 * up }} opacity={go(t, T.log - 6, 5, (x) => x)} shadow card track="message" /> : null}
        <Says says={says} len={len} />
      </>
    );
  };
  return {
    id,
    at,
    tail: stays ? 0 : 10,
    View,
    moves: (len) => ({
      yaw: [[0, 0, 10], [T.land + 2, 8, T.chat - T.land + 10, SETTLE], [T.chat + 10, -5, Math.max(20, len - T.chat - 10), SETTLE]],
      pitch: [[0, 7, 9, SWING], [8, 0, T.land - 4, SETTLE]],
      zoom: [[0, 0.95, 10, SWING], [T.land - 5, 1.05, 7, SWING], [T.land + 3, 1, 26, SETTLE], [T.chat + 4, 1.035, Math.max(20, len - T.chat - 4), SETTLE]],
      glow: [[T.land - 2, 1.4, 4], [T.land + 4, 1, 34, SETTLE]],
    }),
    cues: (): Cue[] => [
      { at: 0, to: T.land, sound: "whoosh", event: "the camera goes down with the rank", gain: -3, pan: "rank" },
      { at: T.land, sound: "impact", event: "the rank reaches the player", gain: -7, duck: 2 },
      { at: T.flip + 5, sound: "rankup", event: "[MVP] is on the name tag", gain: -3, duck: 1.5 },
      { at: T.chat, sound: "pop", event: "the server says it in the chat", gain: -4 },
      ...(log ? Array.from({ length: 5 }, (_, i): Cue => ({ at: T.log + i * 3, sound: "key", event: "the command the plugin ran", gain: -5, pan: 0.03 * i })) : []),
    ],
  };
};
