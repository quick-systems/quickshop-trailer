import { Img, staticFile } from "remotion";
import { fill, heroOf } from "../core/hero";
import { pick, useLayout, type Layout } from "../core/layout";
import themes from "../generated/themes.json";
import type { Pose } from "../kit/camera";
import { clamp01, go, SETTLE, SWING } from "../kit/ease";
import { onPlane, Plane3D } from "../kit/plane";
import { mixPose, Surface, type Face } from "../kit/surface";
import type { Scene, SceneProps } from "../kit/world";
import { PAGE } from "../parts/StorePage";
import type { Cue } from "../Sound";
import { f, nudge, restOf, Says, useT, type From, type FromOf, type Say } from "./common";

// One store changes its look on the beat, then steps back and is one of all the themes there are.
type Plan = { id: string; at: number; says: readonly Say[]; from: FromOf; wears: readonly { theme: string; at: number }[]; back: number; wave: number };
const ALL = Object.keys(themes);
export const THEMES = ALL.length;
const FIRST = "aurora";

const large = (theme: string) => staticFile(`themes/${theme}.jpg`);
const picture = (src: string, style?: React.CSSProperties) => <Img key={src} src={src} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 0", ...style }} />;
const faceOf = (L: Layout, node: React.ReactNode): Face => ({ w: PAGE.w, h: PAGE.h, scale: fill(L, PAGE.w), radius: 44, bg: "#0b1316", node });
// The store as the scene leaves it: the look the films have had all along.
export const themeLeft = (L: Layout): From => ({ face: faceOf(L, picture(large(FIRST))), pose: restOf(L) });

// Which theme hangs where. Every place takes the one whose nearest copy is the furthest away, so none shows twice at once.
// Rows run against each other, so two of them can be up to three places closer than they are drawn.
const DEALT = new Map<string, string[]>();
const deal = (rows: number, cols: number, fixed: Record<number, string>) => {
  const key = `${rows}/${cols}/${JSON.stringify(fixed)}`;
  const known = DEALT.get(key);
  if (known) return known;
  const at = (i: number) => [Math.floor(i / cols), i % cols];
  const far = (a: number, b: number) => {
    const [[r, c], [q, d]] = [at(a), at(b)];
    return Math.hypot(r - q, Math.max(0, Math.abs(c - d) - ((r - q) % 2 ? 3 : 0)));
  };
  const free = ALL.filter((x) => !Object.values(fixed).includes(x));
  const names: string[] = [];
  Object.entries(fixed).forEach(([i, name]) => (names[Number(i)] = name));
  const middle = Math.floor((rows * cols) / 2);
  const order = Array.from({ length: rows * cols }, (_, i) => i).filter((i) => !fixed[i]).sort((a, b) => far(a, middle) - far(b, middle) || a - b);
  order.forEach((i, n) => {
    const score = (x: string) => Math.min(99, ...names.flatMap((name, k) => (name === x ? [far(i, k)] : [])));
    const turn = [...free.slice((n * 8) % free.length), ...free.slice(0, (n * 8) % free.length)];
    names[i] = turn.reduce((best, x) => (score(x) > score(best) ? x : best));
  });
  DEALT.set(key, names);
  return names;
};

const GAP = 30;
const wallOf = (L: Layout) => pick(L, { rows: 5, cols: 9, w: 372, lean: { x: 60, y: 10, z: 0, rx: 14, ry: -16, rz: -7, scale: 1 } }, { rows: 7, cols: 7, w: 400, lean: { x: 0, y: 120, z: 0, rx: 16, ry: -12, rz: -7, scale: 1 } });

export const themesScene = ({ id, at, says, from, wears, back, wave }: Plan): Scene => {
  const T = { wears: wears.map((w) => f(w.at)), back: f(back), wave: f(wave) };
  const last = wears[wears.length - 1].theme;
  const View: React.FC<SceneProps> = ({ len }) => {
    const t = useT();
    const L = useLayout();
    const H = heroOf(L);
    const rest = restOf(L);
    const W = wallOf(L);
    const h = (W.w * PAGE.h) / PAGE.w;
    const K = H.w / W.w;
    const inAt = len - 11;
    const q = go(t, T.back, 17, SWING) * (1 - go(t, inAt, 11, SWING));
    const pulseOf = T.wears.reduce((v, a) => v + nudge(t, a, 5, 13), 0);

    // The looks lie over each other; each new one is uncovered by an edge of light.
    const looks = wears.map((w, i) => {
      const p = go(t, T.wears[i] - 5, 10, SWING);
      return p <= 0 ? null : (
        <div key={w.theme}>
          {picture(large(w.theme), { clipPath: `inset(0 0 0 ${(100 - 100 * p).toFixed(2)}%)` })}
          {p < 1 ? <div style={{ position: "absolute", top: 0, bottom: 0, left: `${100 - 100 * p}%`, width: 5, marginLeft: -2, background: "#fff", boxShadow: "0 0 26px 8px rgba(255,255,255,.65)" }} /> : null}
        </div>
      );
    });
    const store = faceOf(L, <>{picture(large(FIRST))}{looks}</>);

    // Rows run against each other from the moment the store steps back.
    const run = 5.2 * Math.max(0, t - T.back) + 60 * go(t, T.back, 24);
    const [r0, c0] = [Math.floor(W.rows / 2), Math.floor(W.cols / 2)];
    const cellAt = (r: number, c: number) => ({ x: (c - c0) * (W.w + GAP) + (r % 2 === r0 % 2 ? 1 : -1) * run, y: (r - r0) * (h + GAP) });
    // The way back in ends on the card that is closest to the middle by then.
    const total = 5.2 * (len - T.back) + 60;
    const home = { r: r0 - 1, c: c0 + Math.round(total / (W.w + GAP)) };
    const locked = (cell: { x: number; y: number }): Pose => {
      const off = onPlane({ ...rest, x: 0, y: 0, z: 0, scale: K }, 0, 0, cell.x, cell.y);
      return { ...rest, x: H.x - off.x, y: H.y - off.y, z: -off.z, scale: K };
    };
    const target = t < inAt ? locked(cellAt(r0, c0)) : locked(cellAt(home.r, home.c));
    const wall = mixPose(target, { ...W.lean, ry: (W.lean.ry ?? 0) + 14 * go(t, T.back, len - T.back, (x) => x) }, q);
    const front = go(t, T.wave - 4, 34, (x) => x) * 3000 - 1500;
    const names = deal(W.rows, W.cols, { [r0 * W.cols + c0]: last, [home.r * W.cols + home.c]: FIRST });
    const cells = t < T.back ? null : Array.from({ length: W.rows * W.cols }, (_, i) => {
      const [r, c] = [Math.floor(i / W.cols), i % W.cols];
      const spot = cellAt(r, c);
      const own = names[i];
      const p = onPlane(wall, 0, 0, spot.x, spot.y);
      const reach = Math.max(L.W, L.H) * 0.5 + W.w * (wall.scale ?? 1);
      if (Math.abs(p.x) > L.W / 2 + W.w * (wall.scale ?? 1) || Math.abs(p.y) > reach) return null;
      const mine = (t < inAt ? r === r0 && c === c0 : r === home.r && c === home.c);
      const lit = Math.exp(-(((p.x + p.y * 0.4 - front) / 260) ** 2));
      const shade = mine ? 0.32 * q * (1 - 0.8 * lit) : 0.34 * (1 - 0.85 * lit);
      return (
        <Plane3D key={i} {...wall} {...p} w={W.w} h={h} radius={22} opacity={mine ? 1 : clamp01((q - 0.15) * 1.7)} over={mine ? 8 : 0} track={mine ? "wall" : undefined} style={{ overflow: "hidden", boxShadow: "0 0 0 1.5px rgba(255,255,255,.16)" }} fast>
          {picture(mine && q < 0.6 ? large(own) : staticFile(`themes/${own}-small.jpg`))}
          <div style={{ position: "absolute", inset: 0, background: "#050507", opacity: shade }} />
        </Plane3D>
      );
    });
    const veil = pick(L, "linear-gradient(90deg, rgba(5,5,7,.96) 0, rgba(5,5,7,.96) 41%, rgba(5,5,7,.3) 54%, rgba(5,5,7,0) 66%)", "linear-gradient(180deg, rgba(5,5,7,.98) 0, rgba(5,5,7,.98) 40%, rgba(5,5,7,.4) 44%, rgba(5,5,7,0) 51%)");
    return (
      <>
        {t < T.back ? <Surface steps={[{ at: -99, ...from(L) }, { at: 0, frames: 13, face: store, pose: rest }]} move={{ z: 90 * pulseOf, ry: 9 * Math.sin(Math.min(1, t / T.back) * Math.PI * 4), rx: -3 * pulseOf }} shadow card mirror={go(t, 6, 14) * (1 - go(t, T.back - 6, 6))} track="store" /> : cells}
        <div style={{ position: "absolute", inset: 0, zIndex: 9000, background: veil, opacity: clamp01(q * 6) }} />
        <Says says={says} len={len} />
      </>
    );
  };
  return {
    id,
    at,
    View,
    moves: (len) => ({
      yaw: [[0, 6, 14, SWING], ...T.wears.map((a, i) => [a - 5, i % 2 ? 6 : -6, 16, SWING] as const), [T.back, 0, 16, SWING], [len - 11, 0, 11, SWING]],
      pitch: [[0, 0, 14, SWING], ...T.wears.map((a, i) => [a - 5, i % 2 ? -3 : 3, 16, SWING] as const), [T.back, 0, 16, SWING]],
      zoom: [[0, 1, 12, SWING], [12, 1.03, T.back - 12, SETTLE], [T.back, 1, 16, SWING], [T.back + 18, 1.06, Math.max(12, len - T.back - 32), SETTLE], [len - 11, 1, 11, SWING]],
      glow: [[T.back, 0.4, 16], [len - 11, 1, 11]],
    }),
    cues: (len): Cue[] => [
      ...T.wears.flatMap((a, i): Cue[] => [{ at: a - 5, to: a + 6, sound: "whoosh", event: `the store puts on ${wears[i].theme}`, gain: -5, pan: i % 2 ? 0.2 : -0.2 }, { at: a, sound: "thud", event: "on the beat", gain: -6 }]),
      { at: T.back, to: T.back + 17, sound: "whoosh", event: "the store steps back into the wall of themes", gain: -2, pan: "camera" },
      { at: T.wave - 4, to: T.wave + 30, sound: "sweep", event: "light runs over the wall", gain: -3 },
      { at: len - 11, to: len, sound: "whoosh", event: "one of them comes forward", gain: -4, pan: "wall" },
    ],
  };
};
