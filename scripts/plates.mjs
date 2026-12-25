// Pictures of every theme's storefront for the scene of themes. Usage: node scripts/plates.mjs [theme ...]
// public/themes/<theme>.jpg (1110x1066) and public/themes/<theme>-small.jpg (590x567, for the wall)
import { bundle } from "@remotion/bundler";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";
import { execFileSync } from "child_process";
import { mkdirSync, readFileSync } from "fs";
import path from "path";
import { CHROME } from "./probe.mjs";
import { webpackFilm } from "./webpack-film.cjs";

const themes = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(JSON.parse(readFileSync("src/film/generated/themes.json", "utf8")));
mkdirSync("public/themes", { recursive: true });
const serveUrl = process.env.BUNDLE ?? (await bundle({ entryPoint: path.resolve("src/index.ts"), webpackOverride: webpackFilm }));
const browser = await openBrowser("chrome", CHROME);
for (const theme of themes) {
  const inputProps = { theme };
  const composition = await selectComposition({ serveUrl, id: "Plate", inputProps, puppeteerInstance: browser });
  const output = `public/themes/${theme}.jpg`;
  await renderStill({ ...CHROME, serveUrl, composition, inputProps, output, imageFormat: "jpeg", jpegQuality: 90, puppeteerInstance: browser, overwrite: true });
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", output, "-vf", "scale=590:-1:flags=lanczos", "-q:v", "3", `public/themes/${theme}-small.jpg`]);
}
await browser.close({ silent: true });
console.log(`${themes.length} themes`);
