import { fill, heroOf } from "../core/hero";
import { pick, useLayout, type Layout } from "../core/layout";
import type { Pose } from "../kit/camera";
import { clamp01, go, SETTLE, SWING } from "../kit/ease";
import { Cursor3D, pressed } from "../kit/stage";
import { addPose, mixPose, Surface, type Step } from "../kit/surface";
import type { Scene, SceneProps } from "../kit/world";
import { SALE } from "../parts/demo";
import { COMMAND, commandFace } from "../parts/Form";
import { PACKS, packFace, ROW, rowFace, SHELF, shelfFace, SHOW, SLOT_W, slotX } from "../parts/Shelf";
import type { Cue } from "../Sound";
import { spotOn } from "./Buy";
import { f, nudge, restOf, Says, useT, type From, type FromOf, type Say } from "./common";

// Three packages of another store fly over in a long curve, down past the lens and up again, and become products of a quickshop store. With a command and one click they are on sale.
type Plan = {
  id: string;
  at: number;
  says: readonly Say[];
  // The object before. Without it the scene opens on the packages alone, as large as the frame lets them be.
  from?: FromOf;
  rows: readonly number[];
  shelf: number;
  docks: readonly number[];
  // The beats the three places for them open.
  slots?: readonly number[];
  // Once all are in, the store takes the middle.
  middle?: number;
  command?: { at: number; type: number; every: number; show: number };
  opens?: boolean;
};
const FLY = 24;

const layoutOf = (L: Layout) => {
  const H = heroOf(L);
  const k = fill(L, SHELF.w);
  const top = H.y - H.h / 2;
  const rest = restOf(L);
  const big = ROW.big * k;
  const small = ROW.small * k;
  return {
    k,
    big: (i: number): Pose => ({ ...rest, y: top + big / 2 + i * (big + (H.h - 3 * big) / 2) }),
    small: (i: number): Pose => ({ ...rest, y: top + small / 2 + i * (small + 12), z: 40 }),
    shelf: { ...rest, y: top + H.h - (SHELF.h * k) / 2 } as Pose,
    middle: { ...rest, y: H.y } as Pose,
    command: { ...rest, y: top + (COMMAND.h * fill(L, COMMAND.w)) / 2 - 18 } as Pose,
  };
};
// The store with everything on sale, for the scene that follows.
export const shelfLeft = (shown: boolean) => (L: Layout): From => {
  const P = layoutOf(L);
  return { face: shelfFace(P.k, { there: [true, true, true], shown: shown ? [1, 1, 1] : [0, 0, 0] }), pose: shown ? P.shelf : P.middle };
};

export const importScene = ({ id, at, says, from, rows, shelf, docks, slots, middle, command, opens }: Plan): Scene => {
  const T = { rows: rows.map((b) => (b < 0 ? -30 : f(b))), shelf: f(shelf), docks: docks.map(f), middle: middle === undefined ? 1e6 : f(middle), command: f(command?.at ?? 0), type: f(command?.type ?? 0), show: f(command?.show ?? 0) };
  const View: React.FC<SceneProps> = ({ len }) => {
    const t = useT();
    const L = useLayout();
    const P = layoutOf(L);
    const landed = T.docks.map((d) => t >= d);
    // They come in as they were and are hidden from there on, until somebody shows them.
    const shown = T.docks.map((d, i) => Math.max(1 - go(t, d + 2, 8), command ? go(t, T.show + 3 + i * 4, 9, SETTLE) : 0));
    const bar = command ? go(t, T.command + 4, 9) * (1 - go(t, T.show + 18, 9)) : 0;
    const badge = T.docks.map((d) => go(t, d + 3, 7));
    const open = slots?.map((b) => go(t, f(b), 9, SETTLE));
    const face = shelfFace(P.k, { there: landed, shown, badge, slots: open, bar, press: command ? pressed(t, T.show) : 0 });
    const bump = T.docks.reduce((v, d) => v + nudge(t, d + 2, 5, 14), 0) + (command ? nudge(t, T.show + 1, 3, 14) : 0);
    const center = go(t, T.middle, 14, SWING) * (command ? 1 - go(t, T.command, 14, SWING) : 1);
    // It hands over to the next scene standing still.
    const calm = 1 - go(t, len - 14, 14, SWING);
    const stand: Pose = { ...mixPose(P.shelf, P.middle, center), z: 70 * center * calm };
    const low: Pose = { ...P.shelf, y: (P.shelf.y ?? 0) + 1100, rx: 40 };
    const steps: Step[] = [{ at: -99, ...(from?.(L) ?? { face, pose: low }) }, { at: T.shelf, frames: 14, face, pose: stand, solid: Boolean(from) }];
    const sway: Pose = { y: 7 * Math.sin(t * 0.09) * calm, z: -90 * bump, rx: 3 * bump, ry: 4 * Math.sin(t * 0.065) * calm };
    const shelfPose = addPose(stand, sway);
    const letters = Math.max(0, Math.floor((t - T.type) / (command?.every ?? 1)) + 1);
    const cmdPose: Pose = { ...P.command, x: (P.command.x ?? 0) + 1150 * (1 - go(t, T.command, 13)) + 1300 * go(t, len - 2, 9, (x) => x * x), ry: (P.command.ry ?? 0) - 40 * (1 - go(t, T.command, 13)), z: 60 };
    const cmd = commandFace(fill(L, COMMAND.w), command ? SALE.command.slice(0, letters) : "");
    return (
      <>
        {t < len && (t >= T.shelf || from) ? <Surface steps={steps} move={sway} shadow card mirror={go(t, T.shelf + 6, 12) * (1 - go(t, len - 8, 8)) * (1 - 0.9 * Math.max(...T.docks.map((d) => nudge(t, d, 5, 12))))} track="shelf" fast={t < T.shelf + 14} /> : null}
        {PACKS.map((p, i) => {
          const dock = T.docks[i];
          if (t >= dock || t < T.rows[i] - 10) return null;
          const come = go(t, T.rows[i] - 10, 12);
          const fly = go(t, dock - FLY, FLY, (x) => (x < 0.5 ? 2 * x * x * (1.5 - x) + 0.0 : 1 - 2 * (1 - x) ** 2 * (0.5 + x)));
          const small = go(t, T.shelf, 14, SWING);
          // Each one shifts a little when its neighbour lands or leaves, so the list never stands still.
          const others = [...T.rows, ...T.docks.map((d) => d - FLY + 3)].reduce((v, a, j) => (j === i || j === i + 3 ? v : v + nudge(t, a, 3, 14)), 0);
          const base = opens ? mixPose(P.big(i), P.small(i), small) : P.small(i);
          const way = i % 2 ? 1 : -1;
          const here: Pose = { ...base, x: (base.x ?? 0) + (opens ? way * 900 : 1100) * (1 - come), z: (base.z ?? 0) + (opens ? 500 : 60) * (1 - come) - 50 * others, ry: (base.ry ?? 0) + (opens ? way : -1) * 40 * (1 - come) + 3 * Math.sin(t * 0.07 + i), rz: way * 8 * (1 - come) };
          const place = spotOn(shelfPose, face, slotX(i) + SLOT_W / 2, SHELF.head + SHELF.card / 2);
          const [a, b] = [here, { ...shelfPose, ...place }];
          // Two points pull the way out to the side and towards the lens; the card leans into the curve like something that flies.
          const side = pick(L, [-1, 1, 1], [-1, 1, -1])[i];
          const bend = (k: "x" | "y" | "z", one: number, two: number) => {
            const [p0, p3, q] = [a[k] ?? 0, b[k] ?? 0, 1 - fly];
            return q ** 3 * p0 + 3 * q * q * fly * (p0 + one) + 3 * q * fly * fly * (p3 + two) + fly ** 3 * p3;
          };
          const arc = Math.sin(Math.PI * fly);
          const pose = fly > 0 ? { ...mixPose(a, b, fly), x: bend("x", side * pick(L, i ? 420 : 90, 380), -side * 460), y: bend("y", 60, pick(L, 330, 360)), z: bend("z", 300, 860), rx: 3 + 46 * arc, ry: (a.ry ?? 0) * (1 - fly) + (b.ry ?? 0) * fly - side * 62 * Math.sin(2 * Math.PI * fly), rz: side * 20 * arc } : here;
          const faces: Step[] = [{ at: -99, face: rowFace(P.k, i, Boolean(opens)) }];
          if (opens) faces.push({ at: T.shelf, frames: 14, face: rowFace(P.k, i, false) });
          faces.push({ at: dock - 15, frames: 12, face: packFace(P.k, i) });
          return <Surface key={p.id} steps={faces} move={pose} shadow card fast={come < 1 || fly > 0} opacity={clamp01(come * 3)} track={`pack${i}`} over={400 + i} />;
        })}
        {command && t >= T.command ? <Surface steps={[{ at: -99, face: cmd, pose: cmdPose }]} shadow card fast={t < T.command + 13 || t > len - 3} track="command" over={500} /> : null}
        {command ? <Cursor3D from={T.show - 16} to={T.show + 10} clicks={[T.show]} stops={[{ at: 0, ...spotOn(shelfPose, face, SHELF.w * 0.9, SHELF.h * 1.1) }, { at: T.show - 3, ...spotOn(shelfPose, face, SHOW.x + 38, SHOW.y + 10) }]} /> : null}
        <Says says={says} len={len} first={opens} />
      </>
    );
  };
  const all = T.docks[2];
  return {
    id,
    at,
    tail: command ? 8 : 0,
    View,
    moves: (len) => ({
      open: [[opens ? -30 : 0, 34, opens ? 1 : 12], [len - 10, 26, 8]],
      yaw: [...(opens ? ([[-30, 16, 1], [-10, -4, 40, SETTLE]] as const) : ([[0, 7, 16, SWING]] as const)), [T.shelf, 7, 18, SWING], ...T.docks.map((d, i) => [d - FLY, i % 2 ? 6 : -6, 20, SWING] as const), [all + 6, 3, 20, SWING], ...(command ? ([[T.command, -6, 18, SWING], [T.show, 0, Math.max(14, len - T.show), SETTLE]] as const) : [])],
      pitch: [...(opens ? ([[-30, 8, 1], [-10, 0, 40, SETTLE]] as const) : []), [T.shelf, 3, 18, SWING], ...T.docks.map((d, i) => [d - FLY, i % 2 ? -3 : 3, 20, SWING] as const), [all + 6, 0, 20, SWING]],
      zoom: [...(opens ? ([[-30, 1.1, 1], [-10, 1, 30, SETTLE], [f(3), 1.03, T.shelf - f(3), SETTLE]] as const) : []), [T.shelf, 1, 14, SWING], [T.shelf + 14, 1.03, Math.max(14, all - T.shelf - 14), SETTLE], [all + 4, 1.02, 16, SETTLE], ...(command ? ([[T.show - 12, 1.045, 14, SETTLE]] as const) : [])],
    }),
    cues: (): Cue[] => [
      ...T.rows.flatMap((r, i): Cue[] => (r < 0 ? [] : [{ at: r, sound: "thud", event: `package ${i + 1} is in the list`, gain: -7, pan: i % 2 ? 0.15 : -0.15 }])),
      ...(slots ?? []).map((b, i): Cue => ({ at: f(b), sound: "tick", event: `place ${i + 1} opens`, gain: -3, pan: (i - 1) * 0.2 })),
      { at: T.shelf, to: T.shelf + 14, sound: "whoosh", event: "the quickshop store comes up", gain: -5 },
      ...T.docks.flatMap((d, i): Cue[] => [{ at: d - FLY, to: d, sound: "whoosh", event: `package ${i + 1} flies over in a curve`, gain: -4, pan: `pack${i}` }, { at: d, sound: "pop", event: "it is a product of the store", gain: -2, pan: (i - 1) * 0.2 }]),
      ...(command
        ? ([
            ...Array.from({ length: 8 }, (_, i): Cue => ({ at: T.type + Math.round((i * SALE.command.length * command.every) / 8), sound: "key", event: "the command is typed", gain: -3, pan: 0.03 * i })),
            { at: T.show, sound: "click", event: "Show is pressed", gain: 0, pan: 0.15 },
            { at: T.show + 5, sound: "chime", event: "the products are on sale", gain: -3, duck: 2 },
          ] as Cue[])
        : []),
    ],
  };
};
