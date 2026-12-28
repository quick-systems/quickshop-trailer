// Pictures of every theme's storefront for the films that show many of them at once. Usage: node scripts/plates.mjs [theme ...]
// public/themes/<theme>-tall-small.jpg for all of them, and the same without -small, frame sized, for the ones that are shown large.
import { bundle } from "@remotion/bundler";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";
import { execFileSync } from "child_process";
import { mkdirSync, readFileSync, rmSync } from "fs";
import path from "path";
import { CHROME } from "./films.mjs";
import { webpackFilm } from "./webpack-film.cjs";

const names = process.argv.slice(2);
const themes = names.length ? names : Object.keys(JSON.parse(readFileSync("src/film/generated/themes.json", "utf8")));
mkdirSync("public/themes", { recursive: true });
const serveUrl = process.env.BUNDLE ?? (await bundle({ entryPoint: path.resolve("src/index.ts"), webpackOverride: webpackFilm }));
const browser = await openBrowser("chrome", CHROME);
const LARGE = ["blocky", "neon", "sakura", "kingdom", "cyber", "aurora", "forge", "realm"];
for (const theme of themes) {
  const inputProps = { theme };
  const composition = await selectComposition({ serveUrl, id: "Plate", inputProps, puppeteerInstance: browser });
  const output = `public/themes/${theme}-tall.jpg`;
  await renderStill({ ...CHROME, serveUrl, composition, inputProps, output, imageFormat: "jpeg", jpegQuality: 88, puppeteerInstance: browser, overwrite: true });
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", output, "-vf", "scale=540:-1:flags=lanczos", "-q:v", "3", `public/themes/${theme}-tall-small.jpg`]);
  if (!LARGE.includes(theme)) rmSync(output);
}
await browser.close({ silent: true });
console.log(`${themes.length} themes`);
