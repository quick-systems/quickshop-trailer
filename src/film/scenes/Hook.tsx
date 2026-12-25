import { pick, useLayout, type Layout } from "../core/layout";
import { Follow } from "../kit/blur";
import { see, useCamera } from "../kit/camera";
import { decay, go, SETTLE, SWING } from "../kit/ease";
import { Halo, Island3D, type IslandPose } from "../kit/stage";
import type { Scene, SceneProps } from "../kit/world";
import { SALE } from "../parts/demo";
import type { Cue } from "../Sound";
import { f, Says, useT, type From, type Say } from "./common";
import { isleOf, steveOf, TAG, tagRect, YAW } from "./isle";

// The first seconds: a Minecraft server flies in, a player lands on it, and he has a rank. His name tag is what the next scene is made of.
const DOWN = 1.6;
const NAME = 2.4;
const RANK = 3.8;
const PIXEL = '"QS Pixelify Sans", monospace';

const poseAt = (L: Layout, t: number): IslandPose => {
  const at = isleOf(L);
  const p = go(t, -15, 34, (x) => 1 - (1 - x) ** 3);
  const hit = f(DOWN);
  return { ...at, y: at.y + 620 * (1 - p) + 34 * Math.sin(Math.max(0, t - hit) * 0.4) * decay(t, hit, 24), z: -1500 * (1 - p), yaw: YAW - 95 * (1 - p) + 0.3 * t };
};
// On a wide frame he starts close to the top, so he only ever comes down.
const liftAt = (L: Layout, t: number) => pick(L, 3.4 * (1 - go(t, -2, f(DOWN) + 2, (x) => x ** 1.15)), 2.2 * (1 - go(t, 3, f(DOWN) - 3, (x) => x ** 2.2)));

// The tag at the end of the scene, for the one that follows.
export const tagLeft = (len: number) => (L: Layout): From => {
  const { w, h, ...pose } = tagRect(poseAt(L, len), pick(L, ...TAG));
  return {
    face: { w, h, scale: 1, radius: 0, bg: "#0a0812", node: <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontFamily: PIXEL, fontSize: pick(L, ...TAG), color: "#fff", whiteSpace: "nowrap" }}><span><span style={{ color: "#55ffff" }}>[{SALE.rank}]</span> {SALE.player}</span></div> },
    pose,
  };
};

export const hookScene = ({ id = "hook", says }: { id?: string; says: readonly Say[] }): Scene => {
  const View: React.FC<SceneProps> = ({ len }) => {
    const t = useT();
    const L = useLayout();
    const { m } = useCamera();
    const at = poseAt(L, Math.min(t, len));
    const lift = liftAt(L, t);
    const gone = go(t, len, 9, (x) => x ** 1.6);
    const { feet } = steveOf(at);
    const p = see(m, feet.x, feet.y - lift * 46 * at.size, 0);
    const hit = f(DOWN);
    const size = pick(L, ...TAG) * (1 + 0.16 * go(t, f(RANK) - 4, 4, SWING) * (1 - go(t, f(RANK), 12, SETTLE)));
    return (
      <>
        <Halo x={at.x} y={at.y - 60} z={at.z} size={620} strength={0.18 + 0.16 * decay(t, hit, 26) + 0.2 * decay(t, f(RANK), 30)} />
        <Island3D at={{ ...at, y: at.y + 1700 * gone }} track="island" light={0.9} lift={lift} tag={t < len ? { name: SALE.player, rank: SALE.rank, size, turn: go(t, f(RANK) - 5, 9, SWING), opacity: go(t, f(NAME) - 4, 5) } : undefined} />
        <Follow x={p.x} y={p.y} />
        <Says says={says} len={len} first />
      </>
    );
  };
  return {
    id,
    at: 0,
    tail: 10,
    View,
    moves: (len) => ({
      yaw: [[-30, -20, 1], [-10, 5, 44, SETTLE], [f(RANK) - 4, -5, len - f(RANK), SETTLE]],
      pitch: [[-30, 8, 1], [-10, 0, 40, SETTLE]],
      zoom: [[-30, 1.08, 1], [-10, 1, 30], [f(RANK) - 4, 1.06, len - f(RANK), SETTLE]],
    }),
    cues: (): Cue[] => [
      { at: 0, to: 16, sound: "whoosh", event: "island flies in", gain: -4, pan: "island" },
      { at: f(DOWN), sound: "thud", event: "player lands on it", gain: -2 },
      { at: f(NAME), sound: "tick", event: "his name opens", gain: 0 },
      { at: f(RANK), sound: "rankup", event: "the rank snaps on", gain: -4, duck: 1.5 },
    ],
  };
};
