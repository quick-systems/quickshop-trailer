import { fill } from "../core/hero";
import { useLayout, type Layout } from "../core/layout";
import { clamp01, go, SETTLE, SWING, track } from "../kit/ease";
import { Sheets, Surface, type Part } from "../kit/surface";
import type { Scene, SceneProps } from "../kit/world";
import { PAGE, scrollTo, storeFace, type Item } from "../parts/StorePage";
import type { Cue } from "../Sound";
import { f, restOf, Says, swing, useT, type FromOf, type Say } from "./common";

// A store page puts itself together, sheet by sheet, and then runs past its products.
type Plan = {
  id: string;
  at: number;
  says: readonly Say[];
  items: readonly Item[];
  from?: FromOf;
  // The beat the last sheet is in its place.
  built: number;
  // Beats at which the page moves on to a card.
  runs?: readonly { at: number; to: number }[];
  // The first frame of a film shows the page half built instead of nothing.
  opens?: boolean;
};

const PIECES = [".qs-header", ".qs-card:nth-child(1) .qs-card-media", ".qs-card:nth-child(1) .qs-card-name", ".qs-card:nth-child(1) .qs-card-price", ".qs-card:nth-child(1) .qs-btn"];
const WAYS = [{ y: 40, rx: 58 }, { x: -190, ry: 34 }, { x: -230, ry: 24 }, { x: 250, ry: -24 }, { y: 250, rx: -46 }];
export const pageOf = (L: Layout, items: readonly Item[], scroll: number, css?: string) => storeFace({ items, scroll, css }, fill(L, PAGE.w));

export const storeScene = ({ id, at, says, items, from, built, runs = [], opens }: Plan): Scene => {
  const start = opens ? -22 : 4;
  const step = (f(built) - 11 - start) / (PIECES.length - 1);
  // The picture comes right behind the name of the store, so the page is never an empty slab.
  const lands = PIECES.map((_, i) => Math.round(start + (i === 1 ? 0.5 : i) * step) + 11);
  const View: React.FC<SceneProps> = ({ len }) => {
    const t = useT();
    const L = useLayout();
    const rest = restOf(L);
    const scroll = track(t, 0, runs.map((r) => [f(r.at) - 7, scrollTo(r.to), 15, SWING] as const));
    const run = runs.reduce((v, r) => v + Math.sin(Math.PI * go(t, f(r.at) - 7, 15, (x) => x)), 0);
    const face = pageOf(L, items, scroll);
    const parts = PIECES.map((show, i): Part => {
      const p = go(t, lands[i] - 11, 13);
      const way = WAYS[i];
      return p >= 1 ? { show } : { show, x: (way.x ?? 0) * (1 - p), y: (way.y ?? 0) * (1 - p), z: 620 * (1 - p), rx: (way.rx ?? 0) * (1 - p), ry: (way.ry ?? 0) * (1 - p), opacity: clamp01(p * 2.2) };
    });
    const pose = { ...rest, y: (rest.y ?? 0) + swing(t, len, 10), z: -90 * run, rx: 3 + 5 * run, ry: (rest.ry ?? 0) + swing(t, len, 9) };
    const first = from?.(L);
    // What was there before grows into the empty page, and the real one comes up on it: same place, same size, no seam.
    const real = first ? go(t, 11, 6, (x) => x) : 1;
    const sweep = go(t, f(built) + 6, 30, SETTLE);
    return (
      <>
        {first && real < 1 ? <Surface steps={[{ at: -99, ...first }, { at: 0, frames: 13, face: { ...face, node: null }, pose }]} shadow track="store" /> : null}
        <Sheets name={id} face={face} pose={pose} parts={parts} shadow card mirror={first ? go(t, 13, 12) : go(t, 4, 14)} sweep={sweep} track="store" opacity={real} />
        <Says says={says} len={len} first={opens} />
      </>
    );
  };
  return {
    id,
    at,
    View,
    moves: (len) => ({
      zoom: opens ? [[-30, 1.12, 1], [-12, 1, 34], [f(built), 1.045, len - f(built), SETTLE]] : [[0, 0.95, 10, SWING], [10, 1.02, f(built), SETTLE], ...runs.map((r) => [f(r.at) - 7, 1.03, 15, SWING] as const)],
      yaw: opens ? [[-30, -26, 1], [-12, 8, 40, SETTLE], [f(built), -4, len - f(built), SETTLE]] : [[0, 14, 14, SWING], [14, -7, f(built), SETTLE], ...runs.map((r, i) => [f(r.at) - 7, i % 2 ? -6 : 8, 22, SWING] as const)],
      pitch: opens ? [[-30, 14, 1], [-12, 2, 34], [f(built), -2, 40, SETTLE]] : [[0, -6, 12, SWING], [12, 3, f(built), SETTLE], ...runs.map((r, i) => [f(r.at) - 7, i % 2 ? 4 : -3, 22, SWING] as const)],
    }),
    cues: () => [
      ...lands.map((l, i): Cue => ({ at: Math.max(0, l - 3), sound: i === lands.length - 1 ? "thud" : "tick", event: `store page: part ${i + 1} is in its place`, gain: i === lands.length - 1 ? -7 : -1, pan: [0, -0.2, -0.2, 0.2, 0][i] })),
      { at: f(built) + 6, to: f(built) + 34, sound: "sweep", event: "light runs over the store", gain: -5 },
      ...runs.map((r): Cue => ({ at: f(r.at) - 6, to: f(r.at) + 7, sound: "whoosh", event: "page moves on to the next product", gain: -9 })),
    ],
  };
};
