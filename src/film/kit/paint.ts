import { getInfo } from "@remotion/google-fonts/Geist";
import { staticFile } from "remotion";
import { fontsThere, mono, sans } from "../core/fonts";
import { pictureOf } from "../gl/pictures";

// Everything flat is drawn on a canvas: the headlines over a film and the cards inside it.
const FLEX = "Geist Flex";
let there: Promise<unknown> | null = null;
let logo: HTMLImageElement | null = null;
export const inkThere = () =>
  (there ??= (async () => {
    const face = new FontFace(FLEX, `url(${getInfo().fonts.normal["600"].latin})`, { weight: "100 900" });
    document.fonts.add(face);
    await Promise.all([face.load(), fontsThere(), document.fonts.load(`600 40px ${mono}`, "abc")]);
    logo = await pictureOf(staticFile("site/logo.png"));
  })());

export type Ctx = CanvasRenderingContext2D;
export type Type = { size: number; weight?: number; ink?: string | CanvasGradient; font?: "sans" | "mono"; tight?: number; align?: "left" | "center" | "right"; story?: boolean };
// The smallest words of a card that the story needs, so a check can tell how large they are on the frame.
export const smallest = { px: Infinity };
const set = (c: Ctx, { size, weight = 600, ink = "#fff", font = "sans", tight = font === "mono" ? -0.03 : -0.035, align = "left" }: Type) => {
  c.font = `${weight} ${size}px ${font === "mono" ? mono : `"${FLEX}", ${sans}`}`;
  c.letterSpacing = `${(tight * size).toFixed(2)}px`;
  c.fillStyle = ink;
  c.textAlign = align;
  c.textBaseline = "alphabetic";
};
export const text = (c: Ctx, words: string, x: number, y: number, type: Type) => {
  set(c, type);
  if (type.story && words.trim()) smallest.px = Math.min(smallest.px, type.size);
  c.fillText(words, x, y);
};
export const wide = (c: Ctx, words: string, type: Type) => {
  set(c, type);
  return c.measureText(words).width;
};
export const box = (c: Ctx, x: number, y: number, w: number, h: number, r: number, fill?: string | CanvasGradient, line?: string, thick = 3) => {
  c.beginPath();
  c.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2)));
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (line) {
    c.strokeStyle = line;
    c.lineWidth = thick;
    c.stroke();
  }
};
export const down = (c: Ctx, y: number, h: number, ...stops: string[]) => {
  const g = c.createLinearGradient(0, y, 0, y + h);
  stops.forEach((s, i) => g.addColorStop(i / Math.max(1, stops.length - 1), s));
  return g;
};
export const across = (c: Ctx, x: number, w: number, ...stops: string[]) => {
  const g = c.createLinearGradient(x, 0, x + w, 0);
  stops.forEach((s, i) => g.addColorStop(i / Math.max(1, stops.length - 1), s));
  return g;
};
export const tick = (c: Ctx, x: number, y: number, r: number, p = 1, disc = "#1fbf6b", ink = "#fff") => {
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fillStyle = disc;
  c.fill();
  const way = [[-0.42, 0.04], [-0.1, 0.36], [0.46, -0.3]].map(([a, b]) => [x + a * r, y + b * r]);
  c.strokeStyle = ink;
  c.lineWidth = r * 0.2;
  c.lineCap = c.lineJoin = "round";
  c.beginPath();
  c.moveTo(way[0][0], way[0][1]);
  const [one, two] = [Math.min(1, p / 0.35), Math.max(0, (p - 0.35) / 0.65)];
  c.lineTo(way[0][0] + (way[1][0] - way[0][0]) * one, way[0][1] + (way[1][1] - way[0][1]) * one);
  if (two > 0) c.lineTo(way[1][0] + (way[2][0] - way[1][0]) * two, way[1][1] + (way[2][1] - way[1][1]) * two);
  if (p > 0) c.stroke();
};
export const VIOLET = ["#9a4bf0", "#6d22cf"] as const;
// The pill of the logo, without the empty room around it.
export const LOGO = 497 / 208;
export const pill = (c: Ctx, x: number, y: number, h: number) => c.drawImage(logo!, 7, 153, 498, 208, x, y, h * LOGO, h);
// The name with its mark. `x` is its left edge.
export const nameOf = (c: Ctx, x: number, y: number, h: number, ink: string) => {
  pill(c, x, y, h);
  text(c, "quickshop", x + h * LOGO + h * 0.28, y + h * 0.75, { size: h * 0.86, weight: 640, ink });
};
export const nameWide = (c: Ctx, h: number) => h * LOGO + h * 0.28 + wide(c, "quickshop", { size: h * 0.86, weight: 640 });
