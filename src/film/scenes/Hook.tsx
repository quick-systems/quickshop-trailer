import * as THREE from "three";
import { pick, useLayout, type Layout } from "../core/layout";
import { GlLayer } from "../gl/Layer";
import { lampsTo } from "../gl/studio";
import { sinkTo } from "../gl/isle";
import { aim, FEET, placeOf, put, world, type Held, type Orbit } from "../gl/world";
import { clamp01, go, mix, SETTLE, SWING, track } from "../kit/ease";
import { Shade } from "../kit/stage";
import { FOCAL } from "../kit/camera";
import type { Scene, SceneProps } from "../kit/world";
import type { Cue } from "../Sound";
import { f, Says, useT, type Say } from "./common";

// The first seconds: so close to the rank that it fills the frame, then the camera shoots back and there is a player on his server, who reaches for it. It goes on around them and comes closer.
// At the end the camera goes back into the stone, which stays in front of the lens for the next scene.
// Over his shoulder, clear of his face.
const GEM = FEET.clone().add(new THREE.Vector3(1.32, 2.5, 0.3));
const SIZE = 0.86;
const BACK = 1.15;
const YAW_HOME = -26;
export const centreOf = (L: Layout) => pick(L, { x: 348, y: 40 }, { x: -35, y: 278 });
export const farOf = (L: Layout) => pick(L, 20, 17.6);
const nearOf = (L: Layout) => pick(L, 11.5, 10.6);

const orbitAt = (L: Layout, t: number, len: number): Orbit => {
  const out = go(t, f(BACK), 24, (x) => 1 - (1 - x) ** 4.2);
  const into = go(t, len - f(1.5), f(1.5), (x) => x ** 3);
  const c = centreOf(L);
  const push = go(t, f(BACK) + 12, len - f(BACK) - 12, (x) => x * x * (3 - 2 * x));
  const off = Math.exp(mix(Math.log(farOf(L)), Math.log(nearOf(L)), push));
  const dist = Math.exp(mix(mix(Math.log(0.7 + 0.004 * t), Math.log(off), out), Math.log(3.2), into));
  // The closer the camera comes, the more it looks at the player instead of the island, so both stay under the headline.
  const wide = new THREE.Vector3(mix(0, FEET.x + 0.3, push), GEM.y + SIZE / 2 - (pick(L, 400, 470) * off) / FOCAL, mix(0, FEET.z, push));
  // The rank stays where it is on the frame while the camera goes back, and everything else opens around it.
  const open = clamp01((dist - 0.9) / (off - 0.9));
  return {
    at: GEM.clone().add(new THREE.Vector3(-0.03 + 0.004 * t, 0.02 + 0.002 * t, 0).multiplyScalar(1 - out)).lerp(wide, open),
    dist,
    yaw: mix(-66 + 0.45 * t, YAW_HOME, go(t, f(BACK) - 4, 58, (x) => 1 - (1 - x) ** 3.2)) + 38 * go(t, f(BACK) + 10, len - f(BACK) - 10, (x) => x) + 20 * into,
    pitch: mix(4, 15, out) * (1 - 0.7 * into),
    x: c.x * open,
    y: c.y * open,
  };
};

export const hookScene = ({ id = "hook", says, leaves }: { id?: string; says: readonly Say[]; leaves: (L: Layout) => Held }): Scene => {
  const View: React.FC<SceneProps> = ({ len }) => {
    const t = useT();
    const L = useLayout();
    const pose = (now: number) => {
      const { shot, camera, isle, gem, coin } = world();
      const orbit = orbitAt(L, now, len);
      aim(camera, orbit);
      coin.visible = false;
      isle.root.visible = true;
      gem.visible = true;
      const into = go(now, len - f(1.5), f(1.5), (x) => x ** 3);
      const hold = 0.05 * Math.sin(now * 0.11);
      const seen = go(now, f(BACK) + 4, 18, SWING);
      // The stone stays in front of the lens and the whole place falls away under it.
      shot.floor = sinkTo(isle.root, 9 * go(now, len - 11, 11, (x) => x ** 2.4));
      isle.steve.position.y = FEET.y;
      isle.ring.uDrain.value = 0;
      isle.head.rotation.set(-0.34 * seen + hold * 0.6, 0.5 * seen, 0);
      isle.armL.rotation.set(0.1 * hold, 0, -0.06);
      isle.armR.rotation.set(-0.25 * seen, 0, mix(0.06, 2.3 + 1.6 * hold, seen));
      isle.ring.uPower.value = 0;
      isle.ring.uTrail.value = 0;
      isle.flash.position.copy(GEM);
      isle.flash.intensity = 1.6 * (1 - go(now, len - 13, 11, (x) => x));
      const dim = 1 - 0.7 * go(now, len - 13, 12, (x) => x);
      isle.lamp.intensity = 4.2 * dim;
      isle.back.intensity = 5 * dim;
      isle.cold.intensity = 1.6 * dim;
      isle.sky.intensity = 0.7 * dim;
      isle.skin.forEach((m) => (m.emissiveIntensity = 0));
      const turn = track(now, -64, [[f(BACK) - 2, -34, 22], [f(BACK) + 16, 30, len - f(BACK) - f(1.5) - 16, SETTLE], [len - f(1.5), 0, f(1.4), SETTLE]]);
      gem.position.copy(GEM).setY(GEM.y + hold);
      gem.quaternion.setFromEuler(new THREE.Euler(0, ((orbit.yaw * go(now, len - f(1.5), f(1.2)) + turn) * Math.PI) / 180, 0));
      gem.scale.setScalar(SIZE);
      if (into > 0) {
        const to = placeOf(camera, orbit, L.W, L.H, { depth: 3.2, ...leaves(L) });
        const p = go(now, len - f(1.5), f(1.5), SWING);
        put(gem, { position: gem.position.clone().lerp(to.position, p), quaternion: gem.quaternion.clone().slerp(to.quaternion, p), scale: mix(SIZE, to.scale, p) });
      }
      // The lamps run along the edges while the camera is close.
      lampsTo(gem.look, camera, 0.2, mix(-1.5, 0.5, go(now, -4, f(BACK) + 14, (x) => x)) + 0.01 * now, 0);
      gem.look.envMapIntensity = mix(0.8, 0.3, go(now, f(BACK), 10));
      gem.look.own.value = mix(0.15, 0.36, go(now, f(BACK), 14));
      gem.edge.uBand.value = mix(-0.7, 0.75, go(now, -7, f(BACK) + 9, (x) => x));
      gem.edge.uRun.value = 0.7 * (1 - go(now, f(BACK) + 2, 8));
      gem.edge.uEdge.value = mix(0.22, 0.2, go(now, f(BACK), 14));
      const close = 1 - go(now, f(BACK), 10, SETTLE);
      return { focus: camera.position.distanceTo(gem.position) - 0.24 * close, aperture: mix(0.01, 0.022, go(now, f(BACK), 16)) + 0.05 * into, x: orbit.x, y: orbit.y, bloom: 0.14 };
    };
    return (
      <>
        <GlLayer shot={() => world().shot} aim={(shot) => (shot.pose = pose)} />
        <Shade on={1 - 0.75 * go(t, f(BACK) + 6, 20, SETTLE) - 0.25 * go(t, len - 8, 8)} reach={mix(pick(L, 1.15, 1.36), 1, go(t, f(BACK) + 2, 14, SETTLE))} />
        <Says says={says} len={len - f(0.35)} first />
      </>
    );
  };
  return {
    id,
    at: 0,
    View,
    moves: () => ({ glow: [[-30, 0.35, 1], [f(BACK), 0.8, 20]] }),
    cues: (len): Cue[] => [
      { at: 0, to: f(BACK), sound: "swell", event: "light runs over the rank", gain: -6 },
      { at: f(BACK), to: f(BACK) + 20, sound: "whoosh", event: "the camera shoots back", gain: 1 },
      { at: f(2), sound: "impact", event: "the island is there", gain: -9 },
      { at: len - f(1.5), to: len, sound: "whoosh", event: "the camera goes into the rank", gain: -3 },
    ],
  };
};
