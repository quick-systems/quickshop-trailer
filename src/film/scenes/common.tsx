import { useCurrentFrame } from "remotion";
import { heroOf } from "../core/hero";
import { pick, useLayout, type Layout } from "../core/layout";
import type { Pose } from "../kit/camera";
import { go, SETTLE, SWING } from "../kit/ease";
import { Line, OUT } from "../kit/line";
import type { Face } from "../kit/surface";
import { beat } from "../kit/time";

export const f = (b: number) => Math.round(beat(b));

// A headline of a scene. Sizes are for 16:9 and 9:16, times are beats of the scene; without them it stays from the first frame to the last.
export type Say = {
  rows: readonly string[];
  size: readonly [wide: number, tall: number];
  scale?: readonly number[];
  at?: number;
  out?: number;
  // The next scene says the same: it stays where it is, and there it has been all along.
  stays?: boolean;
  stood?: boolean;
  notes?: readonly { text: string; size: number; gap?: number; dim?: boolean; at?: number }[];
};
export const Says: React.FC<{ says: readonly Say[]; len: number; first?: boolean; plain?: number }> = ({ says, len, first, plain }) => {
  const L = useLayout();
  return (
    <>
      {says.map(({ rows, size, scale, at, out, stays, stood, notes }) => (
        <Line key={rows.join()} rows={rows} size={pick(L, ...size)} scale={scale} plain={plain} at={stood ? -99 : at === undefined ? (first ? -9 : 1) : f(at)} out={stays ? undefined : out === undefined ? len - OUT : f(out) - OUT} notes={notes?.map((n) => ({ ...n, at: n.at === undefined ? undefined : f(n.at) }))} />
      ))}
    </>
  );
};

// How the object of a scene stands when one scene hands it to the next. Whatever it does in between, it begins and ends like this.
export const restOf = (L: Layout): Pose => ({ x: heroOf(L).x, y: heroOf(L).y, z: 0, rx: 3, ry: pick(L, -9, -7), rz: 0 });
// A swing out of that pose and back into it, in time with the scene.
export const swing = (t: number, len: number, size: number, turns = 1) => size * Math.sin(Math.PI * turns * 2 * Math.min(1, Math.max(0, t / len)));
// Up and back down again around a frame.
export const nudge = (t: number, at: number, up = 5, down = 14) => go(t, at - up, up, SWING) * (1 - go(t, at, down, SETTLE));

// What the scene before leaves on the frame for the next one to start from.
export type From = { face: Face; pose: Pose };
export type FromOf = (L: Layout) => From;
export const useT = useCurrentFrame;
