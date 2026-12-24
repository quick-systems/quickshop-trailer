import { Easing, interpolate, spring } from "remotion";

export const FPS = 30;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const OUT = Easing.bezier(0.22, 1, 0.36, 1);
export const IN_OUT = Easing.bezier(0.65, 0, 0.35, 1);

export const ramp = (t: number, from: number, to: number, a = 0, b = 1, easing: (x: number) => number = IN_OUT) => interpolate(t, [from, to], [a, b], { ...clamp, easing });
export const mix = (a: number, b: number, p: number) => a + (b - a) * p;

// The one entrance of the film: settles without overshoot in about half a second.
export const enter = (t: number, at = 0, frames = 16) => (t < at ? 0 : spring({ frame: t - at, fps: FPS, config: { damping: 200 }, durationInFrames: frames }));
export const leave = (t: number, at: number, frames = 7) => interpolate(t, [at, at + frames], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });

// Text as it is typed: how many characters stand at frame t.
export const typed = (text: string, t: number, at: number, every = 2) => text.slice(0, Math.max(0, Math.floor((t - at) / every) + 1));
