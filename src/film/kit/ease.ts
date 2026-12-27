import { Easing, interpolate, spring } from "remotion";
import { FPS } from "./time";

type Ease = (x: number) => number;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// The film's curves. ATTACK arrives, RELEASE leaves, SETTLE is a calm move.
export const ATTACK: Ease = Easing.bezier(0.16, 1, 0.3, 1);
export const RELEASE: Ease = Easing.bezier(0.7, 0, 0.84, 0);
export const SETTLE: Ease = Easing.bezier(0.45, 0, 0.2, 1);

// A camera on its way: thrown off at once, and a long way to slow down.
export const SURGE: Ease = Easing.bezier(0.3, 0.02, 0.06, 1);

export const mix = (a: number, b: number, p: number) => a + (b - a) * p;
export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const go = (t: number, at: number, frames: number, ease: Ease = ATTACK) => interpolate(t, [at, at + frames], [0, 1], { ...clamp, easing: ease });
// A quick spring that goes less than 3% past its place.
export const pop = (t: number, at: number, frames = 16) => (t <= at ? 0 : spring({ frame: t - at, fps: FPS, config: { damping: 17.6, stiffness: 190, mass: 0.7 }, durationInFrames: frames }));
// 0 to 1 at once, then fades: impacts, flashes, shakes.
export const decay = (t: number, at: number, frames: number) => (t < at ? 0 : Math.exp((-4 * (t - at)) / frames));
// How many letters of a text are there while it is typed, one every few frames.
export const typed = (t: number, at: number, text: string, every = 2) => text.slice(0, Math.max(0, Math.floor((t - at) / every)));
