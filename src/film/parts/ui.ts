import { box, down, text, tick, wide, type Ctx } from "../kit/paint";
import { blendInk } from "../gl/pictures";

// Pieces of the store, drawn large enough for a phone: the words of the real pages, in the colours of a theme.
export type Skin = { bg: string; art: readonly [string, string]; ink: string; soft: string; act: string; on: string; line: string; r: number };
export const SKINS = {
  night: { bg: "#15111f", art: ["#3a1f73", "#1b1233"], ink: "#ffffff", soft: "#b9aed6", act: "#8b3fe8", on: "#ffffff", line: "#3a2f55", r: 40 },
  day: { bg: "#ffffff", art: ["#dfe9ff", "#f6f9ff"], ink: "#12182b", soft: "#5f6b86", act: "#2456e6", on: "#ffffff", line: "#dbe3f3", r: 36 },
  gold: { bg: "#241a08", art: ["#7a5510", "#2e2009"], ink: "#fff3d6", soft: "#e2c78c", act: "#ffc53a", on: "#2a1a00", line: "#5a4315", r: 24 },
  mint: { bg: "#ffffff", art: ["#c9f5e3", "#effcf6"], ink: "#06302a", soft: "#3e6e63", act: "#0f9d7a", on: "#ffffff", line: "#c4e8dc", r: 44 },
  rose: { bg: "#fff6f8", art: ["#ffd3e0", "#fff0f4"], ink: "#43142a", soft: "#8d5670", act: "#d6336c", on: "#ffffff", line: "#f3cbd8", r: 48 },
} satisfies Record<string, Skin>;

export const button = (c: Ctx, x: number, y: number, w: number, h: number, words: string, s: Skin, press = 0, size = h * 0.42) => {
  const [a, b] = [x + w / 2, y + h / 2];
  c.save();
  c.translate(a, b);
  c.scale(1 - 0.05 * press, 1 - 0.1 * press);
  c.translate(-a, -b);
  box(c, x, y, w, h, Math.min(s.r, h / 2), press > 0.3 ? blendInk(s.act, "#ffffff", 0.25 * press) : s.act);
  text(c, words, a, b + size * 0.35, { size, weight: 680, ink: s.on, align: "center", story: true });
  c.restore();
};
// A product as the store shows it. The room for its picture stays empty: the thing itself stands in front of it.
export const product = (c: Ctx, w: number, h: number, s: Skin, { name, price, act = "Add to cart", press = 0, was, size = 84 }: { name: string; price: string; act?: string; press?: number; was?: string; size?: number }) => {
  box(c, 0, 0, w, h, s.r, s.bg);
  const pad = w * 0.06;
  const foot = size * 4.1;
  box(c, pad, pad, w - 2 * pad, h - foot - pad * 1.6, s.r * 0.7, down(c, pad, h - foot, ...s.art));
  const y = h - foot + size * 0.72;
  text(c, name, pad * 1.2, y, { size, weight: 700, ink: s.ink, story: true });
  text(c, price, w - pad * 1.2, y, { size, weight: 760, ink: s.act === "#ffc53a" ? s.act : s.ink, align: "right", story: true });
  if (was) {
    const k = wide(c, price, { size, weight: 760 });
    text(c, was, w - pad * 1.2 - k - 30, y, { size: size * 0.62, weight: 560, ink: s.soft, align: "right" });
  }
  button(c, pad, h - size * 2.1 - pad, w - 2 * pad, size * 2.1, act, s, press, size * 0.8);
};
export const field = (c: Ctx, x: number, y: number, w: number, h: number, words: string, s: Skin, { on = false, hint = "", caret = false, font = "sans" as "sans" | "mono" } = {}) => {
  box(c, x, y, w, h, s.r * 0.6, blendInk(s.bg, s.ink.startsWith("#f") ? "#ffffff" : "#8f9ab8", 0.1), on ? s.act : s.line, on ? 7 : 4);
  const size = h * 0.46;
  const type = { size, weight: 620, font } as const;
  text(c, words || hint, x + h * 0.32, y + h / 2 + size * 0.35, { ...type, ink: words ? s.ink : s.soft, story: true });
  if (caret) box(c, x + h * 0.34 + wide(c, words, type) + 6, y + h * 0.24, 6, h * 0.52, 3, s.act);
};
// A line of the game's chat.
export const chat = (c: Ctx, w: number, h: number, parts: readonly (readonly [string, string])[], size = h * 0.5) => {
  box(c, 0, 0, w, h, 18, "rgba(9,7,16,1)");
  let x = h * 0.4;
  for (const [words, ink] of parts) {
    const type = { size, weight: 700, ink, story: true } as const;
    text(c, words, x, h / 2 + size * 0.36, type);
    x += wide(c, words, type) + size * 0.26;
  }
};
export const chatWide = (c: Ctx | null, parts: readonly (readonly [string, string])[], h: number) => {
  const own = c ?? document.createElement("canvas").getContext("2d")!;
  return parts.reduce((x, [words]) => x + wide(own, words, { size: h * 0.5, weight: 700 }) + h * 0.13, h * 0.8 - h * 0.13);
};
export const RANK = { MVP: "#ffc53a", VIP: "#58e08f", LEGEND: "#ff7f5c" } as const;
// A paid order, the thing that travels through many films.
export const order = (c: Ctx, w: number, h: number, { who, what, price, state, ink = "#1fbf6b", s = SKINS.day, done = 1 }: { who: string; what: string; price: string; state: string; ink?: string; s?: Skin; done?: number }) => {
  box(c, 0, 0, w, h, s.r, s.bg);
  const u = h / 10;
  text(c, what, u * 1.2, u * 2.9, { size: u * 2, weight: 740, ink: s.ink, story: true });
  text(c, price, w - u * 1.2, u * 2.9, { size: u * 2, weight: 740, ink: s.ink, align: "right", story: true });
  text(c, who, u * 1.2, u * 5.15, { size: u * 1.65, weight: 600, ink: s.soft, story: true });
  box(c, u * 0.9, u * 6.3, w - u * 1.8, u * 2.8, u * 0.7, blendInk(s.bg, ink, 0.16));
  if (done > 0) tick(c, u * 2.5, u * 7.7, u * 0.85, done, ink);
  text(c, state, u * 3.8, u * 8.3, { size: u * 1.65, weight: 700, ink: blendInk(ink, s.ink, s.bg === "#ffffff" ? 0.25 : 0), story: true });
};
