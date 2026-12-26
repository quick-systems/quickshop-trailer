import * as THREE from "three";
import { Img, staticFile } from "remotion";
import { pick, useLayout, type Layout } from "../core/layout";
import { GlLayer } from "../gl/Layer";
import { aim, type Orbit } from "../gl/world";
import { loadWall, THEMES as ALL, wall, wallReady, WORN } from "../gl/wall";
import { FOCAL } from "../kit/camera";
import { decay, go, mix, SETTLE, SWING } from "../kit/ease";
import { Shade } from "../kit/stage";
import { Surface, type Face } from "../kit/surface";
import type { Scene, SceneProps } from "../kit/world";
import type { Cue } from "../Sound";
import { f, Says, useT, type From, type FromOf, type Say } from "./common";

// One store fills the frame and changes its look on the beat. Then the camera goes back in one long move, the store is one of a whole wall of them, and it glides along the rows until it goes into another one.
type Plan = { id: string; at: number; says: readonly Say[]; from: FromOf; wears: readonly { theme: string; at: number }[]; back: number; wave: number };
export const THEMES = ALL.length;
const IN = 15;
const shapeOf = (L: Layout) => pick(L, "wide", "tall") as "wide" | "tall";

// The store with its first look, as large as the frame.
export const themeLeft = (L: Layout): From => ({
  face: { w: L.W, h: L.H, scale: 1, radius: 0, bg: "#0b1316", node: <Img src={staticFile(`themes/${WORN[0]}-${shapeOf(L)}.jpg`)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} /> } satisfies Face,
  pose: { x: 0, y: 0, z: 0 },
});

export const themesScene = ({ id, at, says, from, wears, back, wave }: Plan): Scene => {
  const T = { wears: wears.map((w) => f(w.at)), back: f(back), wave: f(wave) };
  const GROW = 13;
  const View: React.FC<SceneProps> = ({ len }) => {
    const t = useT();
    const L = useLayout();
    const shape = shapeOf(L);
    const full = FOCAL / L.W;
    const pose = (now: number) => {
      const w = wall(shape);
      const dive = go(now, len - IN, IN, SWING);
      const out = go(now, T.back, f(3.4), (x) => (x < 0.24 ? 0.34 * (x / 0.24) ** 2.2 : 1 - 0.66 * ((1 - x) / 0.76) ** 3));
      const s = Math.max(0, now - T.back);
      // Rows run against each other all the time the wall is seen.
      w.lay(0.0062 * s + 0.35 * go(now, T.back, 40, SETTLE));
      const target = w.middle.mesh.position.clone();
      const home = w.home.mesh.position;
      // Close up the lens wanders over the page, a different part of it for every look.
      const n = T.wears.filter((a) => now >= a - 5).length;
      // Side by side with a headline the page keeps to the right of it. The third number is how much of the page's width is seen.
      const spots = pick(L, [[-0.265, 0, 0.95], [-0.18, -0.056, 0.8], [-0.245, 0, 0.98], [-0.4, -0.056, 0.8]], [[-0.06, -0.16, 0.7], [-0.09, -0.2, 0.7], [-0.1, 0.045, 0.7], [0, -0.14, 0.82]]);
      const start = n ? T.wears[n - 1] - 5 : GROW - 2;
      // The first move carries on from the page growing, so the headline finds its side empty.
      const p = n ? go(now, start, 18, SWING) : go(now, start, pick(L, 12, 24), pick(L, SETTLE, SWING));
      const [a, b] = [n ? spots[n - 1] : [0, 0, spots[0][2]], spots[n]];
      const close = go(now, GROW - 2, 24, SETTLE) * (1 - go(now, T.back - 2, 16, SWING));
      // The page stays right of the headline until it is far enough away.
      const aside = go(now, GROW - 2, 24, SETTLE) * (1 - go(now, T.back + 6, 26, SWING));
      const hit = T.wears.reduce((v, x) => v + (now >= x ? decay(now, x, 12) : go(now, x - 5, 5, (y) => y * y)), 0);
      const near = full * (1 - (1 - mix(a[2], b[2], p) + 0.0011 * Math.max(0, now - start)) * close + 0.05 * hit * close);
      const glide = go(now, T.back + 10, len - T.back - IN, (x) => x);
      const far = full * pick(L, 4.5, 4.35) * (1 - 0.16 * glide);
      const dist = Math.exp(mix(mix(Math.log(near), Math.log(far), out), Math.log(full), dive));
      const drift = new THREE.Vector3(mix(a[0], b[0], p) * aside * pick(L, 1 + 1.2 * out, 1), mix(a[1], b[1], p) * close, 0);
      const path = target.clone().add(new THREE.Vector3(mix(-0.5, 1.9, glide), mix(-0.5, 0.9, glide) * w.ratio, 0));
      const orbit: Orbit = {
        at: target.clone().lerp(path, out).add(drift).lerp(home, dive),
        dist,
        yaw: (mix(0, mix(-30, 24, glide), out) + 5 * Math.sin((now - GROW) * 0.05) * close) * (1 - dive),
        pitch: (mix(0, mix(16, -7, glide), out) - 3 * close * Math.sin((now - GROW) * 0.037)) * (1 - dive),
        roll: mix(0, mix(-9, 5, glide), out) * (1 - dive),
        x: 0,
        y: 0,
      };
      aim(w.camera, orbit);
      const front = mix(-7, 9, go(now, T.wave - 4, 44, (x) => x));
      for (const c of w.cells) {
        const u = c.mesh.material.uniforms;
        const main = c === w.middle;
        const at = c.mesh.position;
        const lit = Math.exp(-(((at.x - target.x + (at.y - target.y) * 0.35 - front) / 1.1) ** 2));
        const own = main ? 1 - out * 0.12 : c === w.home ? mix(0.86, 1, dive) : 0.86;
        u.light.value = mix(own, own * 1.22, lit);
        u.glow.value = 0.035 * lit;
        u.round.value = 0.045 * (main ? out : c === w.home ? 1 - dive : 1);
        c.mesh.visible = main || now > T.back - 1;
        if (c === w.home) u.a.value = u.b.value = w.picture(c.theme);
      }
      const u = w.middle.mesh.material.uniforms;
      u.a.value = w.picture(n > 1 ? wears[n - 2].theme : WORN[0]);
      u.b.value = w.picture(n ? wears[n - 1].theme : WORN[0]);
      u.wipe.value = n ? go(now, T.wears[n - 1] - 5, 10, SWING) : 1;
      return { focus: dist, aperture: 0.052 * full * (0.4 + 2.4 * out) * (1 - dive), bloom: 0.03 };
    };
    const grown = themeLeft(L);
    const veil = go(t, 5, 10) * (1 - go(t, len - 9, 9));
    return (
      <>
        {t < GROW ? <Surface steps={[{ at: -99, ...from(L) }, { at: 0, frames: GROW - 1, face: grown.face, pose: grown.pose }]} fast over={300} track="store" /> : <GlLayer z={2} shot={() => wall(shape).shot} aim={(shot) => (shot.pose = pose)} there={() => wallReady(shape)} load={() => loadWall(shape)} />}
        <Shade on={veil} strength={1.04} reach={pick(L, 1.06, mix(1.16, 1.42, go(t, T.back - 6, 14)))} />
        <Says says={says} len={len} />
      </>
    );
  };
  return {
    id,
    at,
    View,
    moves: () => ({
      open: [[0, 0, 4]],
      ...Object.fromEntries((["yaw", "pitch", "x", "y", "z"] as const).map((k) => [k, [[0, 0, 11, SWING]]])),
      zoom: [[0, 1, 11, SWING]],
      glow: [[0, 0.2, 12]],
    }),
    cues: (len): Cue[] => [
      { at: 0, to: 13, sound: "whoosh", event: "the store fills the frame", gain: -3 },
      ...T.wears.flatMap((a, i): Cue[] => [{ at: a - 5, to: a + 6, sound: "whoosh", event: `the store puts on ${wears[i].theme}`, gain: -5, pan: i % 2 ? 0.2 : -0.2 }, { at: a, sound: "thud", event: "on the beat", gain: -4 }]),
      { at: T.back, to: T.back + f(2), sound: "whoosh", event: "the camera goes back and there is a wall of themes", gain: 0 },
      { at: T.back + 3, sound: "impact", event: "the wall is there", gain: -9 },
      { at: T.wave - 4, to: T.wave + 34, sound: "sweep", event: "light runs over the wall", gain: -5 },
      { at: len - IN, to: len, sound: "whoosh", event: "the camera goes into one of them", gain: -2 },
    ],
  };
};
