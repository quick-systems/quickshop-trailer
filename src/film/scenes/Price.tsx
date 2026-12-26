import * as THREE from "three";
import { sans } from "../core/fonts";
import { pick, useLayout, type Layout } from "../core/layout";
import { accent } from "../core/ui";
import { GlLayer } from "../gl/Layer";
import { lampsTo } from "../gl/studio";
import { aim, type Held, type Orbit } from "../gl/world";
import { zero as glass } from "../gl/zero";
import { FOCAL } from "../kit/camera";
import { decay, go, mix } from "../kit/ease";
import { Surface } from "../kit/surface";
import type { Scene, SceneProps } from "../kit/world";
import type { Cue } from "../Sound";
import { f, Says, useT, type FromOf, type Say } from "./common";

// What it costs: "$0" as a block of glass the camera goes around while light travels through it, and under it the two things that belong to it.
// What was there before turns its edge to the lens, and what comes out of the turn is the figure. It leaves the same way.
type Plan = { id: string; at: number; says: readonly Say[]; from: FromOf; zero: number; fee: number; note: readonly number[]; notes: readonly string[]; light?: readonly number[] };

const placeOf = (L: Layout) => pick(L, { x: 372, y: -168, size: 456, low: 226, month: 112, fee: 100, note: 44 }, { x: -35, y: -196, size: 452, low: 196, month: 142, fee: 120, note: 46 });
export const OUT = 7;
// Where the figure is when it stands on its edge, for what comes out of the turn.
export const zeroLeft = (L: Layout): Held => ({ x: L.W / 2 + placeOf(L).x, y: L.H / 2 + placeOf(L).y, size: placeOf(L).size * 0.92 });

export const priceScene = ({ id, at, says, from, zero, fee, note, notes, light = [] }: Plan): Scene => {
  const T = { zero: f(zero), fee: f(fee), notes: note.map(f) };
  const View: React.FC<SceneProps> = ({ len }) => {
    const t = useT();
    const L = useLayout();
    const P = placeOf(L);
    const gone = go(t, len - 9, 6, (x) => x);
    const orbitAt = (now: number): Orbit => {
      const come = go(now, OUT, T.zero - OUT + 6, (x) => 1 - (1 - x) ** 3.4);
      const out = go(now, len - OUT, OUT, (x) => x * x);
      const away = FOCAL / P.size;
      const round = go(now, T.zero - 4, len - T.zero + 4, (x) => x);
      return {
        at: new THREE.Vector3(mix(-0.3, 0, come), mix(-0.05, 0, come), 0),
        dist: mix(away * 1.04, away * (1.05 - 0.1 * round), come) * (1 + 0.012 * Math.sin((now - T.zero) * 0.8) * decay(now, T.zero, 14)),
        yaw: mix(88, 26, come) - 50 * round - 78 * out,
        pitch: mix(2, 9, come) - 4 * round,
        roll: mix(-7, 0, come),
        x: P.x * mix(0.94, 1, come),
        y: P.y + 34 * (1 - come),
      };
    };
    const pose = (now: number) => {
      const set = glass();
      const orbit = orbitAt(now);
      aim(set.camera, orbit);
      // Light goes through it as it arrives, and again on the beats that follow.
      const runs = [OUT - 2, ...light.map(f)];
      const start = [...runs].reverse().find((r) => now >= r) ?? runs[0];
      set.run.uBand.value = mix(-1.5, 1.6, go(now, start, 40, (x) => x));
      set.run.uRun.value = 1;
      set.looks.forEach((m) => lampsTo(m, set.camera, 0.1, -0.5 + 0.016 * now, 0));
      return { focus: orbit.dist, aperture: 0.045 + 0.07 * (1 - go(now, OUT, T.zero - OUT + 4)), x: orbit.x, y: orbit.y, bloom: 0.14 };
    };
    const text = (size: number, top: number, at: number, style: React.CSSProperties, words: string) => (
      <div style={{ position: "absolute", left: L.W / 2 + P.x - 600, width: 1200, top: L.H / 2 + top - size * 0.6, textAlign: "center", zIndex: 9000, opacity: go(t, at, 9, (x) => x) * (1 - gone), transform: `translateY(${(1 - go(t, at, 12)) * 30}px)` }}>
        <span data-word="" style={{ display: "inline-block", fontFamily: sans, fontSize: size, lineHeight: 1.2, whiteSpace: "nowrap", ...style }}>{words}</span>
      </div>
    );
    const before = from(L);
    const turn = go(t, 0, OUT, (x) => x * x);
    return (
      <>
        {t < OUT ? <Surface steps={[{ at: -99, ...before }]} move={{ x: (P.x - (before.pose.x ?? 0)) * turn, y: (P.y - (before.pose.y ?? 0)) * turn, z: 260 * turn, ry: (90 - (before.pose.ry ?? 0)) * turn }} track="gone" over={400} fast shadow /> : null}
        {t >= OUT ? <GlLayer z={2} shot={() => glass().shot} aim={(shot) => (shot.pose = pose)} opacity={t < len ? 1 : 0} /> : null}
        {text(P.month, P.low, T.zero, { fontWeight: 700, letterSpacing: "-0.045em", color: "#fff" }, "a month")}
        {text(P.fee, P.low + P.month * 0.6 + P.fee * 0.66, T.fee, { fontWeight: 700, letterSpacing: "-0.045em", ...accent }, "5% per sale")}
        {notes.map((n, i) => (
          <div key={n} style={{ display: "contents" }}>{text(P.note, P.low + P.month * 0.6 + P.fee * 1.42 + P.note * (0.9 + i * 1.32), T.notes[i], { fontWeight: 550, letterSpacing: "-0.03em", color: "rgba(255,255,255,0.88)" }, n)}</div>
        ))}
        <Says says={says} len={len - 3} />
      </>
    );
  };
  return {
    id,
    at,
    View,
    moves: () => ({ yaw: [[0, 0, 6]], pitch: [[0, 0, 6]], zoom: [[0, 1, 6]], x: [[0, 0, 6]], y: [[0, 0, 6]], z: [[0, 0, 6]], glow: [[0, 0.6, 8], [T.zero, 1.05, 10]] }),
    cues: (len): Cue[] => [
      { at: 0, to: T.zero, sound: "whoosh", event: "it turns over and is the figure", gain: -2 },
      { at: OUT, to: OUT + 40, sound: "sweep", event: "light travels through the glass", gain: -5 },
      { at: T.zero, sound: "impact", event: "$0 a month stands", gain: -4, duck: 1.5 },
      ...light.map((b): Cue => ({ at: f(b), to: f(b) + 40, sound: "sweep", event: "light travels through it again", gain: -7 })),
      { at: T.fee, sound: "tick", event: "5% per sale", gain: 0 },
      { at: len - OUT, to: len, sound: "whoosh", event: "it turns its edge to the lens", gain: -7 },
    ],
  };
};
