import type { Film, Place } from "./film";
import { BOTH, clamp, go, hit, mix, pop, SURGE } from "./ease";
import { across, box, down, nameOf, nameWide, text, VIOLET, wide, type Ctx } from "./paint";

// What stands over a film: the name, the headlines, the card at the end and the legal line.
// A headline is a few words that hit on their beat. A line is a condition or a fee in small type.
// `y` is the baseline of the first row, `x` the middle or the left edge.
export type Say = { at: number; to: number; rows: readonly string[]; kind?: "head" | "line"; size?: number; x?: number; y?: number; align?: "left" | "center"; ink?: string; hot?: string; weight?: number; plate?: string };
export type CardAtEnd = {
  rows: readonly string[];
  button: "Start for free" | "Try the store";
  fee: readonly string[];
  // The last object of the film on the frame. The button grows out of it.
  from: { x: number; y: number; w: number; h: number; r: number; fill: string };
  // The flat colour that runs out from it over the frame, in the middle and at the edge.
  flood: readonly [string, string];
  ink?: string;
  size?: number;
};
export const LEGAL = ["Not an official Minecraft product.", "Not approved by or associated with Mojang or Microsoft."];
export const TAGLINE = "Web store for Minecraft servers";
export const FREE = ["Free plan: 5% per sale + Stripe fees"];
export const PAID = ["Needs Pro or Network", "Pro $12/month + 1.5% + Stripe fees"];
export const ADDRESS = "quickshop.kotelek.dev";
// The legal line stands for the last 4.5 seconds.
export const LEGAL_BEATS = 10.6;
export const PRESS = 3.7;

// Where the headlines and lines of the last frame stand, for the reading check.
export const stood: { text: string; l: number; r: number; t: number; b: number }[] = [];
// The colour has covered the frame this long after the card starts. From then on it gives way to the scene behind it, where the hero of the film is.
export const FLOOD = 0.75;
const LINE_UP = 1.0;
const at = (c: Ctx, x: number, y: number, k: number, draw: () => void) => {
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  c.translate(-x, -y);
  draw();
  c.restore();
};
const said = (c: Ctx, b: number, s: Say, ink: string, { tall }: Place) => {
  if (b < s.at || b >= s.to) return;
  const head = s.kind !== "line";
  const size = s.size ?? (head ? 124 : 44);
  const align = s.align ?? (tall ? "center" : "left");
  const x = s.x ?? (tall ? 500 : 110);
  const y = s.y ?? (tall ? (head ? 478 : 1360) : 420);
  for (const [i, row] of s.rows.entries()) {
    const w = wide(c, row.replace("*", ""), { size, weight: s.weight ?? (head ? 760 : 560), tight: head ? -0.045 : -0.015 });
    const l = align === "center" ? x - w / 2 : x;
    stood.push({ text: row, l, r: l + w, t: y + i * size * LINE_UP - size * 0.75, b: y + i * size * LINE_UP + size * 0.2 });
  }
  const middle = y + ((s.rows.length - 1) * size * LINE_UP) / 2 - size * 0.35;
  s.rows.forEach((row, i) => {
    // It stands sharp from the third frame on. Nothing of it moves after that.
    const p = pop(b, s.at + (head ? i * 0.08 : 0), 0.55);
    if (p <= 0) return;
    const gone = go(b, s.to - 0.1, 0.1, (v) => v);
    const [star, words] = [row.startsWith("*"), row.replace("*", "")];
    at(c, align === "center" ? x : x + 200, middle, (head ? mix(1.28, 1, p) : mix(0.9, 1, p)) * (1 + 0.06 * gone), () => {
      c.globalAlpha = clamp(p * 2.4) * (1 - gone);
      const type = { size, weight: s.weight ?? (head ? 760 : 560), tight: head ? -0.045 : -0.015, align } as const;
      const yy = y + i * size * LINE_UP;
      if (s.plate) {
        const w = wide(c, words, type);
        box(c, (align === "center" ? x - w / 2 : x) - size * 0.55, yy - size * 1.02, w + size * 1.1, size * 1.44, size * 0.72, s.plate);
      }
      text(c, words, x, yy, { ...type, ink: star ? (s.hot ?? ink) : (s.ink ?? ink) });
    });
  });
  c.globalAlpha = 1;
};

const name = (c: Ctx, b: number, film: Film, ink: string, { tall, W }: Place) => {
  const p = go(b, film.card - 0.1, 0.8, SURGE);
  const [h, big] = tall ? [60, 78] : [54, 70];
  const size = mix(h, big, p);
  const [x, y] = tall ? [62, 222] : [110, 72];
  const to = (tall ? 500 : W / 2) - nameWide(c, big) / 2;
  nameOf(c, mix(x, to, p), mix(y, tall ? 268 : 118, p), size, ink);
  if (p < 0.5) {
    c.globalAlpha = 1 - 2 * p;
    text(c, TAGLINE, x + 2, y + h + (tall ? 52 : 50), { size: tall ? 43 : 41, weight: 560, tight: -0.015, ink });
    c.shadowColor = "transparent";
    c.shadowBlur = 0;
    c.globalAlpha = 1;
  }
};

const card = (c: Ctx, b: number, film: Film, ink: string, { tall, W, H }: Place) => {
  const { rows, button, fee, from, flood, size = tall ? 124 : 118 } = film.end;
  const s = b - film.card;
  if (s < 0) return;
  const reach = Math.hypot(W, H);
  const run_ = go(s, -0.05, 0.75, (v) => v ** 1.7);
  const wash = c.createRadialGradient(from.x, from.y, 0, from.x, from.y, reach * 0.62);
  wash.addColorStop(0, flood[0]);
  wash.addColorStop(1, flood[1]);
  c.fillStyle = wash;
  c.globalAlpha = 1 - go(s, FLOOD, 0.5, (v) => v);
  c.beginPath();
  c.roundRect(from.x - from.w / 2 - reach * run_, from.y - from.h / 2 - reach * run_, from.w + 2 * reach * run_, from.h + 2 * reach * run_, from.r + reach * run_);
  c.fill();
  c.globalAlpha = 1;
  const X = tall ? 500 : W / 2;
  const L = tall ? { head: 540 + (rows.length < 2 ? size * 0.5 : 0), by: 910, bw: 760, bh: 184, url: 1120, fee: 1206, step: 62 } : { head: 330 + (rows.length < 2 ? size * 0.5 : 0), by: 620, bw: 640, bh: 150, url: 768, fee: 844, step: 56 };
  rows.forEach((row, i) => {
    const p = pop(s, 0.15 + i * 0.1, 0.6);
    if (p <= 0) return;
    at(c, X, L.head + 40, mix(1.3, 1, p), () => {
      c.globalAlpha = clamp(p * 2.4);
      text(c, row, X, L.head + i * size, { size, weight: 760, tight: -0.045, align: "center", ink });
    });
  });
  c.globalAlpha = 1;
  // The last object becomes the button, and the button is pressed.
  const p = pop(s, 0, 0.95);
  const q = clamp(go(s, 0, 0.5, BOTH));
  const press = s > PRESS ? hit(s, PRESS, 0.9) : go(s, PRESS - 0.2, 0.2);
  const [w, h] = [mix(from.w, L.bw, p), mix(from.h, L.bh, p)];
  const [x, y] = [mix(from.x, X, go(s, 0, 0.7)), mix(from.y, L.by, go(s, 0, 0.7))];
  at(c, x, y, 1 - 0.06 * press, () => {
    c.shadowColor = "rgba(90,20,190,.55)";
    c.shadowBlur = 60 * q;
    c.shadowOffsetY = 22 * q;
    box(c, x - w / 2, y - h / 2, w, h, mix(from.r, h / 2, q), from.fill);
    c.shadowColor = "transparent";
    c.globalAlpha = q;
    box(c, x - w / 2, y - h / 2, w, h, mix(from.r, h / 2, q), down(c, y - h / 2, h, ...VIOLET));
    c.globalAlpha = 1;
    const run = go(s, PRESS, 1.1);
    if (run > 0 && run < 1) {
      c.save();
      box(c, x - w / 2, y - h / 2, w, h, h / 2);
      c.clip();
      const at_ = x - w / 2 - 200 + run * (w + 400);
      c.fillStyle = across(c, at_ - 130, 260, "rgba(255,255,255,0)", "rgba(255,255,255,.5)", "rgba(255,255,255,0)");
      c.fillRect(at_ - 130, y - h / 2, 260, h);
      c.restore();
    }
    const l = go(s, 0.3, 0.3);
    if (l > 0) {
      c.globalAlpha = l;
      text(c, button, x, y + h * 0.13, { size: h * 0.4, weight: 680, align: "center", tight: -0.03 });
      c.globalAlpha = 1;
    }
  });
  const u = pop(s, 0.5, 0.5);
  if (u > 0) at(c, X, L.url, mix(0.85, 1, u), () => {
    c.globalAlpha = clamp(u * 2);
    text(c, ADDRESS, X, L.url, { size: tall ? 66 : 62, weight: 680, align: "center", ink });
  });
  const v = pop(s, 0.75, 0.5);
  if (v > 0) fee.forEach((row, i) => at(c, X, L.fee, mix(0.9, 1, v), () => {
    c.globalAlpha = clamp(v * 2) * 0.94;
    text(c, row, X, L.fee + i * L.step, { size: tall ? 46 : 44, weight: 560, tight: -0.015, align: "center", ink });
  }));
  c.globalAlpha = 1;
};

export const overlay = (c: Ctx, b: number, film: Film, place: Place) => {
  stood.length = 0;
  const { tall, W } = place;
  const ink = film.ink ? film.ink(b) : film.dark ? "#ffffff" : "#15101f";
  const late = b >= film.card;
  for (const s of film.says) said(c, b, late ? { ...s, to: Math.min(s.to, film.card) } : s, ink, place);
  if (late) card(c, b, film, film.end.ink ?? ink, place);
  name(c, b, film, late ? (film.end.ink ?? ink) : ink, place);
  const legal = b - (film.beats - LEGAL_BEATS);
  if (legal >= 0) {
    c.globalAlpha = clamp(legal * 3) * 0.9;
    const own = late ? (film.end.ink ?? ink) : (film.legal ?? ink);
    // Over a scene the small type stands on a soft plate.
    if (!late) {
      const light = parseInt(own.slice(1, 3), 16) > 128;
      box(c, tall ? 58 : W / 2 - 700, tall ? 1384 : 966, tall ? 884 : 1400, tall ? 100 : 62, 26, light ? "rgba(8,5,16,.62)" : "rgba(255,255,255,.72)");
    }
    if (tall) LEGAL.forEach((row, i) => text(c, row, 500, 1426 + i * 40, { size: 31, weight: 500, tight: -0.01, align: "center", ink: own }));
    else text(c, LEGAL.join(" "), W / 2, 1008, { size: 31, weight: 500, tight: -0.01, align: "center", ink: own });
    c.globalAlpha = 1;
  }
};
