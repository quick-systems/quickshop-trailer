import * as THREE from "three";
import { fill, heroOf } from "../core/hero";
import { pick, useLayout, type Layout } from "../core/layout";
import { GlLayer } from "../gl/Layer";
import { lampsTo } from "../gl/studio";
import { sinkTo } from "../gl/isle";
import { aim, FEET, placeOf, put, seen, world, type Orbit } from "../gl/world";
import { FOCAL, type Pose } from "../kit/camera";
import { clamp01, decay, go, mix, SWING, track } from "../kit/ease";
import { Surface, type Step } from "../kit/surface";
import type { Scene, SceneProps } from "../kit/world";
import { CHAT, chatFace, consoleFace } from "../parts/Messages";
import { RankTag } from "../parts/RankTag";
import type { Cue } from "../Sound";
import { coinOf, showCoin } from "./Buy";
import { f, nudge, Says, useT, type From, type Say } from "./common";
import { centreOf, farOf } from "./Hook";

// The check turns over and is the rank. The camera falls with it from high above the server, time almost stands still over the player's head,
// and then it hits: a ring of light runs over the island while the camera goes half way around him, and his name turns over to his rank.
// With a console the plugin runs its command first and the name turns when that is done.
type Plan = { id: string; at: number; says: readonly Say[]; land: number; flip?: number; chat?: number; console?: { at: number; flip: number }; stays?: boolean };

const barOf = (L: Layout): Pose => ({ x: heroOf(L).x, y: pick(L, 350, 434), z: 60, rx: 0, ry: 0 });
export const barScale = (L: Layout) => fill(L, CHAT.w) * pick(L, 1.04, 1);
// The message as this scene leaves it.
export const barLeft = (L: Layout): From => ({ face: chatFace(barScale(L)), pose: barOf(L) });
// The camera once it has gone around him: it goes on turning and comes closer to him, frame after frame since the hit, for as long as it is needed.
export const TAG = [92, 104] as const;
export const HEADROOM = 2.28;
export const holdAt = (L: Layout, s: number): Orbit => {
  const c = centreOf(L);
  const dist = mix(farOf(L), pick(L, 11, 10), 1 - Math.exp(-Math.max(0, s - f(2)) / 62));
  // The name over his head keeps its height on the frame.
  return { at: new THREE.Vector3(0, FEET.y + HEADROOM - (pick(L, 330, 408) * dist) / FOCAL, 0).lerp(new THREE.Vector3(FEET.x, FEET.y + HEADROOM - (pick(L, 330, 408) * dist) / FOCAL, FEET.z), clamp01((farOf(L) - dist) / 6)), dist, yaw: -44 + 0.3 * Math.max(0, s), pitch: 15 - 4 * (1 - Math.exp(-Math.max(0, s - f(2)) / 90)), x: c.x, y: c.y };
};

const HEAD = 2.0;
const HIGH = 46;
const SIZE = 1.05;

export const arriveScene = ({ id, at, says, land, flip = land + 1.6, chat, console: log, stays }: Plan): Scene => {
  const T = { land: f(land), slow: f(land - 1.45), dive: f(0.55), flip: f(log?.flip ?? flip), chat: chat === undefined ? 1e6 : f(chat), log: log ? f(log.at) : chat === undefined ? 1e6 : f(chat) };
  // How high the rank is over the ground at the player's feet: a fall, a moment that hardly passes, and the hit.
  const heightAt = (t: number) => {
    const fall = go(t, T.dive, T.slow - T.dive, (x) => (x < 0.42 ? 0.5 * (x / 0.42) ** 2.6 : 1 - 0.5 * ((1 - x) / 0.58) ** 3.4));
    const wait = go(t, T.slow - 5, T.land - 3 - T.slow + 5, (x) => x);
    const hit = go(t, T.land - 3, 3, (x) => x * x);
    return mix(mix(HIGH, HEAD + 1.45, fall) - 0.5 * wait, 1.2, hit);
  };
  const orbitAt = (L: Layout, t: number): Orbit => {
    const fall = go(t, T.dive, T.slow - T.dive, (x) => (x < 0.42 ? 0.5 * (x / 0.42) ** 2.6 : 1 - 0.5 * ((1 - x) / 0.58) ** 3.4));
    const level = go(t, f(0.9), T.slow - f(0.9) + 6, SWING);
    const wide = go(t, T.land, f(1.9), (x) => 1 - (1 - x) ** 3.4);
    const around = go(t, T.land - 1, f(3.1), (x) => (x < 0.3 ? 0.36 * (x / 0.3) ** 1.5 : 1 - 0.64 * ((1 - x) / 0.7) ** 2.6));
    const c = centreOf(L);
    const h = heightAt(Math.min(t, T.land - 3));
    const wait = go(t, T.slow - 5, T.land - T.slow + 5, (x) => x);
    const hold = holdAt(L, t - T.land);
    return {
      at: new THREE.Vector3(FEET.x, FEET.y + h - 0.55, FEET.z).lerp(hold.at, wide),
      dist: mix(mix(6, 5.4 - 1.5 * wait, level), hold.dist, wide),
      yaw: hold.yaw + 180 * (1 - around) + 38 * (1 - fall) + 24 * wait * (1 - wide),
      pitch: mix(mix(87, 20, level), hold.pitch, wide),
      roll: -5 * Math.sin(Math.PI * fall),
      x: c.x,
      y: mix(mix(coinOf(L).y - L.H / 2, pick(L, 0, 120), level), c.y, wide) + pick(L, 20, 64) * (wait * (1 - wide) + wide * (1 - go(t, T.land + f(0.8), f(1.6), SWING))) + 26 * Math.sin((t - T.land) * 1.5) * decay(t, T.land, 12),
    };
  };
  const View: React.FC<SceneProps> = ({ len }) => {
    const t = useT();
    const L = useLayout();
    // Unless the next scene stays here, the whole place falls away and leaves the message behind.
    const fall = (now: number) => (stays ? 0 : go(now, len - 12, 12, (x) => x ** 2.4));
    const pose = (now: number) => {
      const { shot, camera, isle, gem, coin } = world();
      const orbit = orbitAt(L, now);
      aim(camera, orbit);
      const flipped = go(now, 0, f(0.5), (x) => x * x);
      const over = go(now, f(0.5), f(0.75), (x) => 1 - (1 - x) ** 2.4);
      const spot = coinOf(L);
      const middle = { x: L.W / 2 + orbit.x, y: L.H / 2 + orbit.y - pick(L, 40, 90) * go(now, f(0.5), f(1)) };
      coin.visible = now < f(0.5);
      if (coin.visible) {
        coin.wave.uDeep.value = 0;
        coin.wave.uRipple.value = 0;
        showCoin(coin, camera, L, orbit, { x: mix(spot.x, middle.x, flipped * 0.4), y: mix(spot.y, middle.y, flipped * 0.4), size: spot.r * (1 - 0.16 * flipped), ry: 90 * flipped, depth: 6 }, 1, now);
      }
      // The stone comes out of the turn of the check, then it is part of the world.
      gem.visible = !coin.visible && now < T.land;
      const h = heightAt(now);
      const free = go(now, f(0.7), f(1.1), SWING);
      const spin = -90 + 90 * over + 360 * go(now, f(1.1), T.slow - f(1.1), (x) => 1 - (1 - x) ** 2) + 2.2 * Math.max(0, now - T.slow);
      const held = placeOf(camera, orbit, L.W, L.H, { x: mix(spot.x, middle.x, 0.4 + 0.6 * over), y: mix(spot.y, middle.y, 0.4 + 0.6 * over), size: spot.r * 2 * 0.84 * (1 - 0.18 * over), ry: spin, depth: 6 });
      const own = {
        position: new THREE.Vector3(FEET.x, FEET.y + h, FEET.z),
        quaternion: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (orbit.yaw * Math.PI) / 180, 0)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (spin * Math.PI) / 180, 0))),
        scale: SIZE * (1 - 0.55 * go(now, T.land - 3, 3, (x) => x * x)),
      };
      put(gem, { position: held.position.lerp(own.position, free), quaternion: held.quaternion.slerp(own.quaternion, free), scale: mix(held.scale, own.scale, free) });
      lampsTo(gem.look, camera, 0.2, 0.5 + 0.035 * now, 0);

      gem.look.envMapIntensity = 0.3;
      gem.look.own.value = 0.36;
      gem.edge.uEdge.value = 0.25;
      gem.edge.uBand.value = mix(-0.8, 0.8, go(now, T.slow - 4, T.land - T.slow + 2, (x) => x));
      gem.edge.uRun.value = now > T.slow - 6 ? 0.7 : 0;
      const after = now - T.land;
      const up = go(now, T.dive, T.slow - T.dive, (x) => x);
      const hit = after >= 0 ? decay(now, T.land, 20) : 0;
      isle.root.visible = true;
      shot.floor = sinkTo(isle.root, 14 * fall(now));
      isle.ring.uDrain.value = 0;
      isle.root.position.y -= 0.22 * (after > 0 ? Math.sin(after * 0.45) * decay(now, T.land, 26) : 0);
      isle.head.rotation.set(track(now, -0.62, [[T.land, 0.1, 10], [T.land + 12, 0.02, 24]]), 0, 0);
      // He takes it with open arms and lets them down again.
      const reach = track(now, 0, [[T.slow - 4, 0.3, 26], [T.land, 2.45, 6], [T.land + f(1.3), 0.05, 13, SWING], ...(chat === undefined ? [] : [[T.chat - 2, 2.2, 9, SWING], [T.chat + 16, 0.05, 16, SWING]] as const)]);
      isle.armL.rotation.set(0, 0, -reach);
      isle.armR.rotation.set(0, 0, reach);
      isle.steve.position.y = FEET.y + (after > 0 ? 0.36 * Math.max(0, Math.sin(Math.min(Math.PI, (after / f(1.5)) * Math.PI))) : 0);
      isle.ring.uRing.value = 0.2 + 7.6 * go(now, T.land, f(2.1), (x) => 1 - (1 - x) ** 1.7);
      isle.ring.uPower.value = after >= 0 ? 0.85 * (1 - go(now, T.land + f(0.9), f(1.3), (x) => x)) : 0;
      isle.ring.uTrail.value = after >= 0 ? 0.2 * decay(now, T.land, 42) : 0;
      isle.skin.forEach((m) => (m.emissiveIntensity = 0.26 * decay(now, T.land, 9) * (after >= 0 ? 1 : 0)));
      isle.flash.position.set(FEET.x, FEET.y + (after >= 0 ? 1.3 : h), FEET.z).add(new THREE.Vector3(Math.sin((orbit.yaw * Math.PI) / 180), 0.2, Math.cos((orbit.yaw * Math.PI) / 180)).multiplyScalar(0.8));
      isle.flash.intensity = after >= 0 ? 3.2 * decay(now, T.land, 16) : 4 * go(now, T.slow - 8, 14);
      isle.lamp.intensity = 4.2 * mix(0.55, mix(1, 0.5, go(now, T.slow - 4, 12) * (after < 0 ? 1 : decay(now, T.land, 20))), up);
      isle.back.intensity = 5;
      isle.cold.intensity = 1.6;
      isle.sky.intensity = 0.7;
      const macro = go(now, T.slow - 10, 12) * (1 - go(now, T.land, 8));
      return { focus: gem.visible ? camera.position.distanceTo(gem.position) : camera.position.distanceTo(FEET), aperture: 0.03 + 0.085 * macro, x: orbit.x, y: orbit.y, bloom: 0.13 - 0.05 * hit };
    };
    const orbit = orbitAt(L, t);
    const head = seen(orbit, FEET.clone().add(new THREE.Vector3(0, HEADROOM, 0)), L.W, L.H);
    const up = go(t, T.log - 7, 15);
    const bar: Step[] = [
      ...(log ? [{ at: -99, face: consoleFace(barScale(L), Math.max(0, Math.floor((t - T.log) * 1.1))), pose: barOf(L) }] : []),
      { at: log ? T.chat - 6 : -99, frames: 11, face: chatFace(barScale(L)), pose: barOf(L) },
    ];
    return (
      <>
        <GlLayer shot={() => world().shot} aim={(shot) => (shot.pose = pose)} />
        <RankTag x={head.x} y={head.y} size={pick(L, ...TAG)} turn={go(t, T.flip - 6, 10, (x) => 1 - (1 - x) ** 2)} open={go(t, T.land + 9, 10)} light={decay(t, T.flip, 16)} opacity={clamp01(go(t, T.land + 9, 3)) * (stays ? 1 : 1 - go(t, len - 12, 5, (x) => x))} />
        {t >= T.log - 7 && t < len ? <Surface steps={bar} move={{ x: 760 * (1 - up), z: 420 * (1 - up) + 50 * nudge(t, T.chat, 4, 14), ry: -58 * (1 - up) + 2.5 * Math.sin((t - T.log) * 0.05), y: -40 * (1 - up) }} opacity={go(t, T.log - 7, 5, (x) => x)} shadow card fast={up < 1} over={5000} track="message" /> : null}
        <Says says={says} len={len} />
      </>
    );
  };
  return {
    id,
    at,
    tail: stays ? 0 : 10,
    View,
    moves: () => ({
      yaw: [[0, 0, 1]],
      pitch: [[0, 0, 1]],
      zoom: [[0, 1, 1]],
      glow: [[0, 0.35, 1], [T.land - 1, 1, 5], [T.land + 6, 0.8, 34]],
    }),
    cues: (): Cue[] => [
      { at: 0, to: f(0.5), sound: "whoosh", event: "the check turns over", gain: -8 },
      { at: f(0.5), sound: "tick", event: "it is the rank", gain: -2 },
      { at: T.dive, to: T.slow, sound: "whoosh", event: "the camera falls with it", gain: 2 },
      { at: T.slow - 2, to: T.land, sound: "riser", event: "time slows down over his head", gain: -5, duck: 3 },
      { at: T.land, sound: "impact", event: "the rank hits the player", gain: -1, duck: 2.5 },
      { at: T.land, sound: "sub", event: "the ground takes it", gain: -4 },
      { at: T.land + 1, to: T.land + f(2.1), sound: "sweep", event: "a ring of light runs over the island", gain: -4 },
      { at: T.flip, sound: "rankup", event: "[MVP] is on the name tag", gain: -2, duck: 1.5 },
      ...(chat === undefined ? [] : [{ at: T.chat, sound: "pop", event: "the server says it in the chat", gain: -4 } as Cue]),
      ...(log ? Array.from({ length: 5 }, (_, i): Cue => ({ at: T.log + i * 3, sound: "key", event: "the command the plugin ran", gain: -5, pan: 0.03 * i })) : []),
    ],
  };
};
