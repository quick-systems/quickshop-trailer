import * as THREE from "three";
import { sans } from "../core/fonts";
import { fill } from "../core/hero";
import { pick, useLayout, type Layout } from "../core/layout";
import { GlLayer } from "../gl/Layer";
import { sinkTo } from "../gl/isle";
import { aim, FEET, seen, world } from "../gl/world";
import { FOCAL, type Pose } from "../kit/camera";
import { decay, go, mix, SETTLE, SWING } from "../kit/ease";
import { Surface } from "../kit/surface";
import type { Scene, SceneProps } from "../kit/world";
import { ORDER, orderFace } from "../parts/Messages";
import { RankTag } from "../parts/RankTag";
import type { Cue } from "../Sound";
import { barLeft, HEADROOM, holdAt, TAG } from "./Arrive";
import { f, nudge, Says, useT, type From, type Say } from "./common";

// The server goes off and the world stops in the middle of a jump, without colour, while the camera goes on around it. The order waits.
// Then the server is back: colour runs over the island, and the order is delivered.
type Plan = {
  id: string;
  at: number;
  says: readonly Say[];
  // Beats the camera has been around him when the scene starts.
  since: number;
  off: number;
  order: number;
  back: number;
  given: number;
};

const JUMP = 0.72;
const cardPose = (L: Layout) => barLeft(L).pose;
export const orderLeft = (L: Layout): From => ({ face: orderFace(fill(L, ORDER.w), true, 1), pose: cardPose(L) });

export const offlineScene = ({ id, at, says, since, off, order, back, given }: Plan): Scene => {
  const T = { off: f(off), order: f(order), back: f(back), given: f(given) };
  // The time of the camera: it never stops, it slows down while the world stands still and catches up when it is back.
  const turned = (t: number) => f(since) + Math.min(t, T.off) + 0.6 * Math.min(Math.max(0, t - T.off), T.back - T.off) + Math.max(0, t - T.back) + 90 * go(t, T.back - 1, f(2.6), SETTLE);
  // The world has a clock of its own, which stops at the top of his jump.
  const liftAt = (t: number) => {
    const own = t < T.off ? t : t < T.back ? T.off : T.off + t - T.back;
    return own < 2 * T.off ? Math.max(0, Math.sin((Math.PI * own) / (2 * T.off))) : 0;
  };
  const View: React.FC<SceneProps> = ({ len }) => {
    const t = useT();
    const L = useLayout();
    const orbitAt = (now: number) => {
      const o = holdAt(L, turned(now));
      return { ...o, dist: o.dist * (1 + 0.16 * go(now, T.back - 1, 14, SWING) * (1 - go(now, len - 14, 14, SWING))), y: o.y + ((0.3 * JUMP * FOCAL) / o.dist) * liftAt(now) + 22 * Math.sin((now - T.back) * 1.3) * decay(now, T.back, 10) };
    };
    const pose = (now: number) => {
      const { shot, camera, isle, gem, coin } = world();
      const orbit = orbitAt(now);
      aim(camera, orbit);
      gem.visible = false;
      coin.visible = false;
      isle.root.visible = true;
      shot.floor = sinkTo(isle.root, 14 * go(now, len - 12, 12, (x) => x ** 2.4));
      const jump = liftAt(now);
      isle.steve.position.y = FEET.y + JUMP * jump;
      isle.head.rotation.set(-0.3 * jump, 0.18 * jump, 0);
      isle.armL.rotation.set(-0.5 * jump, 0, -2.3 * jump - 0.05);
      isle.armR.rotation.set(0.4 * jump, 0, 2.5 * jump + 0.05);
      const sweep = go(now, T.back, f(1.7), (x) => 1 - (1 - x) ** 1.5);
      isle.ring.uDrain.value = now < T.back + f(1.8) ? go(now, T.off, 7, (x) => 1 - (1 - x) ** 2) : 0;
      isle.ring.uBack.value = now < T.back ? -10 : 8.6 * sweep;
      isle.ring.uRing.value = 8.6 * sweep;
      isle.ring.uPower.value = now < T.back ? 0 : 0.8 * (1 - go(now, T.back + f(1), f(0.9), (x) => x));
      isle.ring.uTrail.value = now < T.back ? 0 : 0.16 * decay(now, T.back, 40);
      isle.skin.forEach((m) => (m.emissiveIntensity = 0.2 * decay(now, T.back, 12)));
      isle.flash.position.copy(FEET).add(new THREE.Vector3(0, 1.6, 0.9));
      isle.flash.intensity = 2.4 * decay(now, T.back, 18);
      const dark = go(now, T.off, 7, (x) => x) * (1 - go(now, T.back, f(1.4), (x) => x));
      isle.lamp.intensity = mix(4.2, 3, dark);
      isle.back.intensity = mix(5, 2.4, dark);
      isle.cold.intensity = mix(1.6, 3, dark);
      isle.sky.intensity = mix(0.7, 0.5, dark);
      return { focus: camera.position.distanceTo(FEET), aperture: 0.03 + 0.05 * dark, x: orbit.x, y: orbit.y, bloom: 0.12 };
    };
    const orbit = orbitAt(t);
    const head = seen(orbit, FEET.clone().add(new THREE.Vector3(0, HEADROOM + JUMP * liftAt(t), 0)), L.W, L.H);
    const sent = t >= T.given;
    const k = fill(L, ORDER.w);
    const face = orderFace(k, sent, 0.45 + 0.55 * Math.cos((t - T.order) * 0.36) ** 2);
    const rest = cardPose(L);
    const bar = barLeft(L);
    const gone = go(t, T.off, 8, (x) => x * x);
    const come = go(t, T.order - 8, 15);
    const online = t >= T.back;
    const size = pick(L, 74, 84);
    const state = go(t, T.off, 4) * (1 - go(t, T.given - 4, 4, (x) => x));
    const show = go(t, T.given, 10);
    return (
      <>
        <GlLayer shot={() => world().shot} aim={(shot) => (shot.pose = pose)} />
        {t < T.off + 4 ? <RankTag x={head.x} y={head.y} size={pick(L, ...TAG)} turn={1} opacity={1 - go(t, T.off, 4, (x) => x)} open={1 - go(t, T.off, 4, (x) => x)} /> : null}
        {state > 0 ? (
          <div data-item="state" data-word="" style={{ position: "absolute", left: head.x, top: head.y, zIndex: 9000, transform: `translate(-50%, -100%) scale(${(0.8 + 0.2 * go(t, T.off, 9) + 0.06 * nudge(t, T.back + 3, 3, 12)).toFixed(4)})`, transformOrigin: "50% 100%", opacity: state, display: "flex", alignItems: "center", gap: size * 0.32, padding: `${size * 0.2}px ${size * 0.55}px ${size * 0.24}px`, borderRadius: size, background: "rgba(10,9,15,0.92)", boxShadow: `inset 0 0 0 2px rgba(255,255,255,0.18), 0 0 ${size * 1.4}px rgba(52,211,153,${(0.4 * decay(t, T.back, 24)).toFixed(3)})`, fontFamily: sans, fontSize: size, fontWeight: 650, letterSpacing: "-0.035em", lineHeight: 1.1, color: "#fff", whiteSpace: "nowrap" }}>
            <span style={{ width: size * 0.5, height: size * 0.5, borderRadius: "50%", background: online ? "#34d399" : "#f87171" }} />
            Server {online ? "online" : "offline"}
          </div>
        ) : null}
        <RankTag x={head.x} y={head.y} size={pick(L, ...TAG)} turn={go(t, T.given + 5, 10, (x) => 1 - (1 - x) ** 2)} open={show} light={decay(t, T.given + 9, 16)} opacity={go(t, T.given, 3) * (1 - go(t, len - 12, 5, (x) => x))} />
        {gone < 1 ? <Surface steps={[{ at: -99, ...bar }]} move={{ x: -900 * gone, ry: 40 * gone, z: 200 * gone }} opacity={1 - go(t, T.off + 4, 4, (x) => x)} shadow card fast over={5000} /> : null}
        {t >= T.order - 8 && t < len ? <Surface steps={[{ at: -99, face, pose: rest }]} move={{ x: 760 * (1 - come), z: 420 * (1 - come) + 90 * nudge(t, T.given + 1, 4, 16), ry: -58 * (1 - come) + 3 * Math.sin((t - T.order) * 0.05) * (1 - go(t, len - 12, 12)) } as Pose} opacity={go(t, T.order - 8, 5, (x) => x)} shadow card fast={come < 1} over={5000} sweep={go(t, T.given, 26, SETTLE)} track="order" /> : null}
        <Says says={says} len={len} />
      </>
    );
  };
  return {
    id,
    at,
    View,
    moves: () => ({ glow: [[T.off, 0.1, 7], [T.back, 1.1, 14], [T.back + 16, 0.8, 24]] }),
    cues: (): Cue[] => [
      { at: T.off, sound: "toggle", event: "the server goes off and the world stops", gain: -2, duck: 5 },
      { at: T.off, sound: "sub", event: "the power is gone", gain: -8 },
      { at: T.order, sound: "pop", event: "the order waits", gain: -4 },
      { at: T.back - 10, to: T.back, sound: "riser", event: "something comes back", gain: -9 },
      { at: T.back, sound: "impact", event: "the server is back", gain: -5, duck: 1.5 },
      { at: T.back + 1, to: T.back + f(1.7), sound: "sweep", event: "colour runs over the island", gain: -3 },
      { at: T.given, sound: "chime", event: "the order is delivered", gain: -3, duck: 1 },
      { at: T.given + 8, sound: "rankup", event: "[MVP] is on the name tag", gain: -6 },
    ],
  };
};
