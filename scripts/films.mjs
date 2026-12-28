// What every script needs: the films in one bundle, the browser that draws them, and their timing.
import { bundle } from "@remotion/bundler";
import { getCompositions } from "@remotion/renderer";
import path from "path";
import { webpackFilm } from "./webpack-film.cjs";

// The GPU draws a frame many times faster than the software renderer, with the same picture.
export const CHROME = { chromiumOptions: { gl: "angle" }, timeoutInMilliseconds: 600000 };
export const FPS = 30;
export const BEAT = (60 / 140) * FPS;
export const frameOf = (b) => Math.round(b * BEAT);
export const secondsOf = (b) => (b * BEAT) / FPS;

// Set BUNDLE to a folder to use a bundle that is there already.
export const open = async (ids = []) => {
  const serveUrl = process.env.BUNDLE ?? (await bundle({ entryPoint: path.resolve("src/index.ts"), webpackOverride: webpackFilm }));
  const all = (await getCompositions(serveUrl, CHROME)).filter((c) => c.durationInFrames > 1);
  const unknown = ids.filter((id) => !all.some((c) => c.id === id));
  if (unknown.length) throw new Error(`No film ${unknown.join(", ")}`);
  return { serveUrl, films: ids.length ? all.filter((c) => ids.includes(c.id)) : all };
};
