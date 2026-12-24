import { Easing, interpolate, spring } from "remotion";
import { FPS } from "./time";

type Ease = (x: number) => number;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// The film's curves. ATTACK arrives, RELEASE leaves, SWING carries the camera from one place to the next, SETTLE is a calm move.
export const ATTACK: Ease = Easing.bezier(0.16, 1, 0.3, 1);
export const RELEASE: Ease = Easing.bezier(0.7, 0, 0.84, 0);
export const SWING: Ease = Easing.bezier(0.76, 0, 0.14, 1);
export const SETTLE: Ease = Easing.bezier(0.45, 0, 0.2, 1);

export const mix = (a: number, b: number, p: number) => a + (b - a) * p;
export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const go = (t: number, at: number, frames: number, ease: Ease = ATTACK) => interpolate(t, [at, at + frames], [0, 1], { ...clamp, easing: ease });
export const come = (t: number, at: number, frames = 16) => go(t, at, frames, ATTACK);
export const leave = (t: number, at: number, frames = 8) => go(t, at, frames, RELEASE);
// Small objects only: a quick spring with a slight overshoot.
export const pop = (t: number, at: number, frames = 16) => (t <= at ? 0 : spring({ frame: t - at, fps: FPS, config: { damping: 13, stiffness: 190, mass: 0.7 }, durationInFrames: frames }));
// 0 to 1 at once, then fades: impacts, flashes, shakes.
export const decay = (t: number, at: number, frames: number) => (t < at ? 0 : Math.exp((-4 * (t - at)) / frames));

// A value over time: each stop is reached at its frame, `frames` long, on its own curve. Between moves it creeps on by `drift` per frame.
export type Stop = readonly [at: number, value: number, frames?: number, ease?: Ease];
export const track = (t: number, first: number, stops: readonly Stop[]) => stops.reduce((v, [at, to, frames = 16, ease = ATTACK]) => mix(v, to, go(t, at, frames, ease)), first);
