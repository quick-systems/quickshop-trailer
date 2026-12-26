import { createContext, useContext } from "react";
import * as THREE from "three";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { Easing } from "remotion";
import { go, mix } from "../kit/ease";

// The ways from one picture to the next. Each is one move of the camera: what was there leaves with it, and what comes arrives with it.
// fall: everything drops into one spot. through: the lens flies into a spot. back: it falls back out of one. whip and crane: it is thrown to the side, or up and down.
// turn: the room turns its edge to the lens. morph: one thing stays and becomes the next, the rest goes dark. wave: a ring of light runs over the frame.
export type Kind = "fall" | "through" | "back" | "whip" | "crane" | "turn" | "morph" | "wave";
export type Rect = { x: number; y: number; w: number; h: number; r: number };
// `at` is the frame the next picture takes over, in the time of the room. `spot` is in px of the 9:16 frame. `dir` 1 throws the camera to the right or down. `solid`: there is no hole at the spot, so what the lens would run into is gone just before. `late` is when the card at the end starts to come, in frames from the beat: once what leaves is out from under its words.
export type Way = { kind: Kind; at: number; spot?: { x: number; y: number }; solid?: boolean; dir?: 1 | -1; rect?: Rect; late?: number };
// A room of a long film is there a few frames before its own time starts, and frames never count below zero, so its clock is set ahead by this much.
export const AHEAD = 20;
export const Ahead = createContext(0);
export const useT = () => useCurrentFrame() - useContext(Ahead);

export const Ways = createContext<{ in?: Way; out?: Way }>({});

// Where the picture stands: in 9:16 as it is drawn, in 16:9 to the right of the words.
export type Place = { tall: boolean; k: number; x: number; y: number; button: { x: number; y: number }; W: number; H: number };
export const usePlace = (): Place => {
  const { width: W, height: H } = useVideoConfig();
  const tall = H > W;
  return tall ? { tall, k: 1, x: 0, y: 0, button: { x: 0, y: 118 }, W, H } : { tall, k: 0.96, x: 462, y: -62, button: { x: 0, y: 196 }, W, H };
};
export const useWays = () => useContext(Ways);

export const RUSH = Easing.bezier(0.6, 0, 0.9, 0.35);
export const LAND = Easing.bezier(0.12, 0.85, 0.22, 1);
const fallen = (x: number) => (x < 0.2 ? 1 + 0.02 * Math.sin((x / 0.2) * Math.PI) : 1 - 0.985 * ((x - 0.2) / 0.8) ** 1.8);
// How long a picture takes to leave and to come, and how many frames before the beat it starts.
export const LEAVE = { fall: [5, 12], through: [8, 10], back: [6, 10], whip: [6, 9], crane: [6, 9], turn: [6, 7], morph: [2, 5], wave: [0, 14] } as const satisfies Record<Kind, readonly [number, number]>;
// How many frames before the beat the next picture starts to come. A turn starts edge on, so it starts a little earlier.
const lead = ({ kind }: Way) => (kind === "turn" ? 5 : 3);
export const goneBy = ({ kind, at }: Way) => at - LEAVE[kind][0] + LEAVE[kind][1];

const FIRST: Partial<Record<Kind, number>> = { through: -1, back: 0, whip: 0, crane: -3, turn: -3 };
export const cardAt = ({ kind, at, late }: Way) => at + (late ?? FIRST[kind] ?? 0);

const HEART = new THREE.Vector3(-0.34, -0.7, 0);
const UP = new THREE.Vector3(0, 1, 0);
type View = { x: number; y: number; zoom: number };
// Puts the place on the frame and the ways in and out on top of what the room itself does with its camera. All in px from the middle of the frame.
export const passed = (camera: THREE.PerspectiveCamera, lens: { x?: number; y?: number }, t: number, place: Place, ways: { in?: Way; out?: Way }): View & { rush: boolean } => {
  let v: View = { x: (lens.x ?? 0) * place.k + place.x, y: (lens.y ?? 0) * place.k + place.y, zoom: place.k };
  let rush = false;
  const at = (way: Way) => (way.kind === "fall" ? place.button : { x: ((way.spot?.x ?? 506) - 540) * place.k + place.x, y: ((way.spot?.y ?? 1040) - 960) * place.k + place.y });
  const zoom = (spot: { x: number; y: number }, z: number) => (v = { x: v.x * z + spot.x * (1 - z), y: v.y * z + spot.y * (1 - z), zoom: v.zoom * z });
  const spin = (deg: number) => {
    const q = new THREE.Quaternion().setFromAxisAngle(UP, (deg * Math.PI) / 180);
    camera.position.sub(HEART).applyQuaternion(q).add(HEART);
    camera.quaternion.premultiply(q);
    camera.up.applyQuaternion(q);
    camera.updateMatrixWorld();
  };
  if (ways.out) {
    const { kind, at: when, dir = 1 } = ways.out;
    const [before, long] = LEAVE[kind];
    const p = go(t, when - before, long, (x) => x);
    if (p > 0) {
      rush = kind !== "morph" && kind !== "wave";
      if (kind === "fall") zoom(at(ways.out), fallen(p));
      if (kind === "through") zoom(at(ways.out), Math.exp(Math.log(26) * p ** 1.9));
      if (kind === "back") zoom(at(ways.out), Math.exp(Math.log(0.03) * RUSH(p)));
      if (kind === "whip") v.x -= dir * place.W * 1.45 * RUSH(p);
      if (kind === "crane") v.y -= dir * place.H * 1.15 * RUSH(p);
      if (kind === "turn") spin(-dir * 89 * p ** 1.8);
    }
  }
  if (ways.in) {
    const { kind, at: when, dir = 1 } = ways.in;
    const p = go(t, when - lead(ways.in), 15, LAND);
    if (p < 1) {
      rush = p < 0.97;
      if (kind === "through") zoom(at(ways.in), mix(0.06, 1, p));
      if (kind === "back") zoom(at(ways.in), Math.exp(Math.log(9) * (1 - p)));
      if (kind === "whip") v.x += dir * place.W * 1.45 * (1 - p);
      if (kind === "crane") v.y += dir * place.H * 1.15 * (1 - p);
      if (kind === "turn") spin(dir * 89 * (1 - p));
    }
  }
  return { ...v, rush };
};
// Whether the room is still on the frame.
export const there = (t: number, { in: come, out }: { in?: Way; out?: Way }) => (!come || t >= come.at - lead(come)) && (!out || t < goneBy(out));
export const dimmed = (t: number, out?: Way) => (out?.kind === "morph" ? 1 - go(t, out.at - 2, 5, (x) => x) : out?.solid ? 1 - go(t, out.at - 3, 4, (x) => x) : 1);
