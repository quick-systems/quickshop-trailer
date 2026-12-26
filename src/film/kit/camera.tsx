import { createContext, useContext } from "react";
import { useVideoConfig } from "remotion";

// One virtual camera over a 3D stage. World units are pixels of the frame at the point the camera looks at, with zoom 1.
// `open` is how wide the lens is: what stands before or behind the distance `focus` (1 is the target) gets that much softer.
// The camera orbits its target, so a move in on a button is a new target and a larger zoom.
export type Lens = { x: number; y: number; z: number; zoom: number; yaw: number; pitch: number; roll: number; open: number; focus: number };
export const HOME_LENS: Lens = { x: 0, y: 0, z: 0, zoom: 1, yaw: 0, pitch: 0, roll: 0, open: 26, focus: 1 };
export const FOCAL = 1700;

// Row-major 4x4.
export type M4 = readonly number[];
const mul = (a: M4, b: M4): M4 => Array.from({ length: 16 }, (_, i) => [0, 1, 2, 3].reduce((s, k) => s + a[(i >> 2) * 4 + k] * b[k * 4 + (i & 3)], 0));
const rad = Math.PI / 180;
export const move = (x: number, y: number, z: number): M4 => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z, 0, 0, 0, 1];
const scale = (s: number): M4 => [s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, 0, 0, 0, 1];
const rotX = (a: number): M4 => ((c, s) => [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0, 0, 0, 0, 1])(Math.cos(a * rad), Math.sin(a * rad));
const rotY = (a: number): M4 => ((c, s) => [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0, 0, 0, 0, 1])(Math.cos(a * rad), Math.sin(a * rad));
const rotZ = (a: number): M4 => ((c, s) => [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1])(Math.cos(a * rad), Math.sin(a * rad));
const chain = (...m: M4[]) => m.reduce(mul);

export type Pose = { x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number; scale?: number };
export const modelOf = ({ x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, scale: s = 1 }: Pose): M4 => chain(move(x, y, z), rotY(ry), rotX(rx), rotZ(rz), scale(s));

export const viewOf = (lens: Lens, W: number, H: number): M4 =>
  chain(move(W / 2, H / 2, 0), [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, -1 / FOCAL, 1], move(0, 0, FOCAL - FOCAL / lens.zoom), rotZ(lens.roll), rotX(-lens.pitch), rotY(lens.yaw), move(-lens.x, -lens.y, -lens.z));

type View = { lens: Lens; m: M4; W: number; H: number };
const Context = createContext<View | null>(null);
export const useCamera = () => {
  const v = useContext(Context);
  if (!v) throw new Error("Outside of a Camera");
  return v;
};

// Where a point of the world lands on the frame; k is its size there, 0 or less when it is behind the lens.
export const see = (m: M4, x: number, y: number, z: number) => {
  const w = m[12] * x + m[13] * y + m[14] * z + m[15];
  return { x: (m[0] * x + m[1] * y + m[2] * z + m[3]) / w, y: (m[4] * x + m[5] * y + m[6] * z + m[7]) / w, k: 1 / w, w };
};
// Blur in px of the frame for something that far away. Around the focus there is room to move, so a panel that sways stays sharp.
export const softness = ({ open, focus }: Lens, w: number) => Math.min(34, open * Math.max(0, Math.abs(1 - focus / Math.max(0.12, w)) - 0.11));
// The stacking order of something that far from the lens; always over the backdrop.
export const layer = (w: number) => Math.round(w <= 4 ? 5000 - w * 1000 : 4000 / w);
export const matrixOf = (view: M4, model: M4) => mul(view, model);
// The depth row is dropped: planes are ordered by z-index and never cut into each other.
export const cssMatrix = (m: M4) => `matrix3d(${[m[0], m[4], 0, m[12], m[1], m[5], 0, m[13], 0, 0, 1, 0, m[3], m[7], 0, m[15]].map((v) => +v.toFixed(7)).join(",")})`;

export const Camera: React.FC<{ lens: Partial<Lens>; children: React.ReactNode }> = ({ lens, children }) => {
  const { width: W, height: H } = useVideoConfig();
  const full = { ...HOME_LENS, ...lens };
  return <Context.Provider value={{ lens: full, m: viewOf(full, W, H), W, H }}>{children}</Context.Provider>;
};
