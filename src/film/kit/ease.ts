import { Easing } from "remotion";

// The curves of the films. All times are beats.
export type Ease = (x: number) => number;
export const OUT: Ease = (x) => 1 - (1 - x) ** 4;
export const IN: Ease = (x) => x ** 3;
export const BOTH: Ease = Easing.bezier(0.5, 0, 0.15, 1);
// A camera on its way: thrown off at once, and a long way to slow down.
export const SURGE: Ease = Easing.bezier(0.3, 0.02, 0.06, 1);

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a: number, b: number, p: number) => a + (b - a) * p;
export const go = (b: number, at: number, long = 1, ease: Ease = OUT) => ease(clamp((b - at) / long));
// A spring that goes a little past its place.
export const pop = (b: number, at: number, long = 1) => {
  const x = (b - at) / long;
  return x <= 0 ? 0 : x > 1.4 ? 1 : 1 - Math.exp(-8 * x) * Math.cos(9 * x);
};
// 1 at the hit, then it dies away.
export const hit = (b: number, at: number, long = 1) => (b < at ? 0 : Math.exp((-5 * (b - at)) / long));
// How high something still is that lands at `at` after falling for `long`, with one small bounce.
export const fall = (b: number, at: number, long = 0.8, bounce = 0.05) => {
  const x = (b - at + long) / long;
  if (x <= 1) return 1 - Math.max(0, x) ** 2.2;
  const y = (b - at) / 0.5;
  return y < 1 ? bounce * 4 * y * (1 - y) : 0;
};
// There between two beats.
export const during = (b: number, from: number, to = 1e6) => b >= from && b < to;

// A list of places in time: at each beat it sets off for the next one. What a place leaves out stays as it was.
export type Key<S> = readonly [beat: number, to: Partial<S>, long?: number, ease?: Ease | "pop"];
export const path = <S extends Record<string, number>>(first: S, keys: readonly Key<S>[] = []) => {
  const names = Object.keys(first) as (keyof S)[];
  return (b: number): S => {
    const now = { ...first };
    for (const [at, to, long = 1, ease = SURGE] of keys) {
      if (b <= at) break;
      const p = ease === "pop" ? pop(b, at, long) : go(b, at, long, ease);
      for (const n of names) if (to[n] !== undefined) now[n] = mix(now[n], to[n] as number, p) as S[keyof S];
    }
    return now;
  };
};
export const track = (first: number, keys: readonly (readonly [beat: number, to: number, long?: number, ease?: Ease | "pop"])[]) => {
  const p = path({ v: first }, keys.map(([b, v, l, e]) => [b, { v }, l, e] as const));
  return (b: number) => p(b).v;
};
// The same numbers in every render.
export const dice = (seed: number) => {
  let s = (seed * 2654435761 + 1013904223) >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
};
export const typed = (b: number, at: number, text: string, every = 0.125) => text.slice(0, Math.max(0, Math.floor((b - at) / every + 1e-6)));
