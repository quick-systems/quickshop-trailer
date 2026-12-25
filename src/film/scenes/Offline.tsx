import { fill } from "../core/hero";
import { sans } from "../core/fonts";
import { pick, useLayout, type Layout } from "../core/layout";
import { Follow } from "../kit/blur";
import { layer, see, useCamera } from "../kit/camera";
import { decay, go, mix, pop, SETTLE, SWING } from "../kit/ease";
import { Rank3D } from "../kit/item";
import { Plane3D } from "../kit/plane";
import { Halo, Island3D } from "../kit/stage";
import { Surface } from "../kit/surface";
import type { Scene, SceneProps } from "../kit/world";
import { SALE } from "../parts/demo";
import { ORDER, orderFace } from "../parts/Messages";
import type { Cue } from "../Sound";
import { barLeft, isleAt, TURNED } from "./Arrive";
import { spotOn } from "./Buy";
import { f, nudge, Says, useT, type From, type Say } from "./common";
import { steveOf, TAG, tagRect, YAW } from "./isle";

// The server is off when somebody pays. The order waits, and once the server is back it is delivered.
type Plan = { id: string; at: number; says: readonly Say[]; order: number; back: number; given: number };

const cardPose = (L: Layout) => barLeft(L).pose;
export const orderLeft = (L: Layout): From => ({ face: orderFace(fill(L, ORDER.w), true, 1), pose: cardPose(L) });

export const offlineScene = ({ id, at, says, order, back, given }: Plan): Scene => {
  const T = { order: f(order), back: f(back), given: f(given) };
  const land = T.given + 11;
  const View: React.FC<SceneProps> = ({ len }) => {
    const t = useT();
    const L = useLayout();
    const { m } = useCamera();
    const lit = 1 - go(t, 1, 7, SWING) + go(t, T.back, 9, SWING);
    const isle = isleAt(L, YAW + TURNED + 22 * go(t, 0, len, (x) => x), 20 * Math.sin(Math.max(0, t - land) * 0.4) * decay(t, land, 24));
    const k = fill(L, ORDER.w);
    const sent = t >= land;
    const pose = { ...cardPose(L), z: 60 + pick(L, 24, 70) * nudge(t, land + 2, 4, 16) };
    const face = orderFace(k, sent, 0.45 + 0.55 * Math.cos((t - T.order) * 0.36) ** 2);
    const slot = spotOn(pose, face, 41, 41);
    const { feet } = steveOf(isle);
    const to = { x: feet.x, y: feet.y - 70 * isle.size };
    const p = go(t, T.given, land - T.given, SWING);
    const gone = go(t, len, 9, (x) => x ** 1.7);
    const tag = tagRect(isle, pick(L, ...TAG));
    const online = t >= T.back + 1;
    const state = Math.max(1 - go(t, land - 4, 4), 0) * go(t, 5, 7);
    const spot = see(m, to.x, to.y, 0);
    return (
      <>
        <Halo x={isle.x} y={isle.y - 40 + 1700 * gone} size={620} strength={0.04 + 0.13 * lit + 0.2 * decay(t, T.back + 4, 30) + 0.2 * decay(t, land, 30)} />
        <div style={{ position: "absolute", left: 0, top: 0, zIndex: layer(see(m, isle.x, isle.y, isle.z).w), filter: lit < 0.995 ? `grayscale(${0.85 * (1 - lit)}) brightness(${mix(0.52, 1, lit)})` : undefined }}>
          <Island3D at={{ ...isle, y: isle.y + 1700 * gone }} opacity={1 - go(t, len, 6, (x) => x)} track="island" light={0.75 * lit + 0.25 * decay(t, T.back + 4, 30)} beacon={t < land ? 0.3 * (1 - go(t, 0, 7)) : 0.3 + 0.5 * decay(t, land, 34)} reach={pick(L, 300, 230)} tag={t < 5 ? { name: SALE.player, rank: SALE.rank, size: pick(L, ...TAG), turn: 1, opacity: 1 - go(t, 0, 5, (x) => x) } : t > land - 2 && t < len + 5 ? { name: SALE.player, rank: SALE.rank, size: pick(L, ...TAG) * (1 + 0.14 * decay(t, land + 5, 12)), turn: go(t, land, 9, SWING), opacity: go(t, land - 2, 4) * (1 - go(t, len, 5, (x) => x)) } : undefined} />
        </div>
        {state > 0 ? (
          <Plane3D x={tag.x} y={tag.y} z={tag.z} w={620} h={118} scale={online ? 1 + 0.05 * nudge(t, T.back + 4, 3, 12) : 0.86 + 0.14 * pop(t, 5, 12)} opacity={state} over={50}>
            <div data-word="" style={{ height: 118, display: "flex", alignItems: "center", justifyContent: "center", gap: 26, borderRadius: 59, background: "#0e0c14", boxShadow: "inset 0 0 0 2px rgba(255,255,255,0.16)", fontFamily: sans, fontSize: 62, fontWeight: 650, letterSpacing: "-0.035em", color: "#fff", whiteSpace: "nowrap" }}>
              <span style={{ width: 34, height: 34, borderRadius: "50%", background: online ? "#34d399" : "#f87171" }} />
              Server {online ? "online" : "offline"}
            </div>
          </Plane3D>
        ) : null}
        {t < len ? <Surface steps={[{ at: -99, ...barLeft(L) }, { at: T.order - 6, frames: 12, face, pose }]} shadow card track="order" /> : null}
        {t >= T.given && t < land + 2 ? <Rank3D x={mix(slot.x, to.x, p)} y={mix(slot.y, to.y, p) - 90 * Math.sin(Math.PI * p)} z={mix(slot.z, 0, p) + 3 + 150 * Math.sin(Math.PI * p)} size={mix(176, 110, p)} rx={mix(pose.rx ?? 0, 0, p)} spin={mix(pose.ry ?? 0, 360, p)} opacity={1 - go(t, land, 2, (x) => x)} over={400} /> : null}
        <Follow x={spot.x} y={spot.y} />
        <Says says={says} len={len} />
      </>
    );
  };
  return {
    id,
    at,
    tail: 10,
    View,
    moves: (len) => ({
      yaw: [[0, 7, 20, SWING], [T.order + 8, -5, T.back - T.order, SETTLE], [T.back, 5, len - T.back, SETTLE]],
      pitch: [[0, 4, 16, SWING], [T.back - 4, -2, 18, SWING], [land, 1, 20, SETTLE]],
      zoom: [[0, 1.0, 12, SWING], [T.order - 4, 1.04, T.back - T.order, SETTLE], [T.back - 2, 1, 10, SWING], [land - 5, 1.045, 7, SWING], [land + 3, 1.01, 24, SETTLE]],
      glow: [[0, 0.45, 8, SWING], [T.back, 1.25, 8, SWING], [T.back + 10, 1, 24, SETTLE]],
    }),
    cues: (): Cue[] => [
      { at: 4, sound: "toggle", event: "the server goes off", gain: -5 },
      { at: T.order, sound: "pop", event: "the order waits", gain: -4 },
      { at: T.back + 2, sound: "toggle", event: "the server is back", gain: -2 },
      { at: T.given, to: land, sound: "whoosh", event: "the rank goes to the player", gain: -5, pan: "rank" },
      { at: land + 4, sound: "rankup", event: "[MVP] is on the name tag", gain: -5, duck: 1 },
    ],
  };
};
