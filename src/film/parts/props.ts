import type * as THREE from "three";
import { clamp, go, hit, mix, pop, SURGE, type Ease } from "../kit/ease";
import type { Kit } from "../kit/film";
import { box, text, type Ctx } from "../kit/paint";
import { PRESS } from "../kit/words";
import type { Name, Person } from "../gl/cast";
import { stand, type Card } from "../gl/things";
import { chat, chatWide, order, type SKINS } from "./ui";

// Things that more than one film needs.
export const TAG = { VIP: "#0fa35b", MVP: "#f5ab00", LEGEND: "#f0432a" } as const;
export type Rank = keyof typeof TAG;
export const tag = (kit: Kit, rank: Rank, high: number, ink: string = TAG[rank], glow = 0.2) => kit.letters(`[${rank}]`, high, { ink, metal: 0.25, rough: 0.24, glow, env: 1.1 }, { depth: 0.36 });
// The same on a dark plate, for places where the land behind it is busy.
export const plated = (kit: Kit, words: string, high: number, ...look: [Parameters<Kit["letters"]>[2], Parameters<Kit["letters"]>[3]?]) => {
  const word = kit.letters(words, high, ...look);
  const [w, h] = [Math.round(word.wide * 100 + high * 0.6), Math.round(high * 1.75)];
  const back = kit.card(w, h, (c) => plate(c, w, h, 14, "#17131f"), { r: 14, d: 0.1, metal: 0 });
  word.add(back);
  back.position.z = -0.32;
  return word;
};
// A line of the chat that names a purchase.
export const bought = (kit: Kit, who: Name, what: string, ink: string, h = 128): Card => {
  const words = [[who, "#ffffff"], ["bought", "#b9b3c9"], [what, ink]] as const;
  return kit.card(chatWide(null, words, h), h, (c) => chat(c, chatWide(c, words, h), h, words), { r: 18 });
};
export const paid = (kit: Kit, what: { who: string; what: string; price: string; s?: (typeof SKINS)[keyof typeof SKINS] }, w = 780, h = 440) =>
  kit.card(w, h, (c) => order(c, w, h, { ...what, state: "Paid" }), { edge: "#ffffff", metal: 0 });
// A round label with a few words on it.
export const label = (kit: Kit, words: string, { size = 84, fill = "#ffffff", ink = "#17131f", state }: { size?: number; fill?: string; ink?: string; state?: (b: number) => string } = {}) => {
  const w = Math.round(kit.wide(state ? words : words, size) + size * 1.2);
  return kit.card(w, size * 1.9, (c, b) => (box(c, 0, 0, w, size * 1.9, size, fill), text(c, state ? state(b) : words, w / 2, size * 1.29, { size, weight: 760, ink, align: "center", story: true })), { r: size, edge: fill, metal: 0, state });
};
type At = { x: number; y: number; z?: number };
// The way of a thing that is thrown: from one place to another over a bow.
export const thrown = (b: number, at: number, long: number, from: At, to: At, bow = 3, ease: Ease = SURGE) => {
  const p = go(b, at, long, ease);
  const q = go(b, at, long, (v) => v);
  return { x: mix(from.x, to.x, p), y: mix(from.y, to.y, p) + bow * Math.sin(Math.PI * q), z: mix(from.z ?? 0, to.z ?? 0, p), p };
};
// Rolls from one number to the next.
export const rolled = (b: number, at: number, long: number, from: number, to: number) => mix(from, to, go(b, at, long));
export const usd = (v: number) => `$${v.toFixed(2)}`;
// Heads under the card at the end. They come up one after the other and leap when the button is pressed.
export const crowd = (kit: Kit, people: readonly Person[], more: readonly THREE.Object3D[] = [], also?: (s: number, y: number) => void) =>
  kit.finale([...people, ...more], (s) => {
    const n = people.length;
    const size = n > 2 ? 3.4 : 4;
    let y = 0;
    people.forEach((p, i) => {
      const leap = Math.max(0, Math.sin(clamp((s - PRESS - 0.12 * i) / 0.9) * Math.PI));
      const off = i - (n - 1) / 2;
      y = (n > 2 ? -13 : -15) + 0.5 * leap - 7 * (1 - pop(s, 0.8 + 0.16 * i, 0.8));
      stand(p, { x: -0.4 + off * (n > 2 ? 3.1 : 4.2), y, z: -0.6 * Math.abs(off), s: size, ry: -14 * off + 8 * Math.sin(s * 1.1 + i) });
      p.pose({ head: { x: -0.1, y: 0.1 * Math.sin(s * 1.7 + i) }, squash: 0.1 * hit(s, PRESS + 0.9, 0.5) });
    });
    also?.(s, y);
  });
export const plate = (c: Ctx, w: number, h: number, r: number, fill: string) => box(c, 0, 0, w, h, r, fill);
