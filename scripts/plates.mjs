// Pictures of every theme's storefront for the scene of themes. Usage: node scripts/plates.mjs [tall|wide [theme ...]]
// public/themes/<theme>-tall-small.jpg and -wide-small.jpg for the wall of a 9:16 and a 16:9 film, and the same without -small, frame sized, for the themes that fill the frame.
import { bundle } from "@remotion/bundler";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";
import { execFileSync } from "child_process";
import { mkdirSync, readFileSync, rmSync } from "fs";
import path from "path";
import { CHROME } from "./probe.mjs";
import { webpackFilm } from "./webpack-film.cjs";

const [only, ...names] = process.argv.slice(2);
const themes = names.length ? names : Object.keys(JSON.parse(readFileSync("src/film/generated/themes.json", "utf8")));
mkdirSync("public/themes", { recursive: true });
const serveUrl = process.env.BUNDLE ?? (await bundle({ entryPoint: path.resolve("src/index.ts"), webpackOverride: webpackFilm }));
const browser = await openBrowser("chrome", CHROME);
// The four the store wears one after the other fill the frame, so they are kept large as well.
const LARGE = ["aurora", "blocky", "daylight", "neon"];
for (const shape of only ? [only] : ["tall", "wide"])
  for (const theme of themes) {
    const inputProps = { theme, shape };
    const composition = await selectComposition({ serveUrl, id: `Plate-${shape}`, inputProps, puppeteerInstance: browser });
    const output = `public/themes/${theme}-${shape}.jpg`;
    await renderStill({ ...CHROME, serveUrl, composition, inputProps, output, imageFormat: "jpeg", jpegQuality: 88, puppeteerInstance: browser, overwrite: true });
    execFileSync("ffmpeg", ["-v", "error", "-y", "-i", output, "-vf", `scale=${shape === "tall" ? 480 : 800}:-1:flags=lanczos`, "-q:v", "3", `public/themes/${theme}-${shape}-small.jpg`]);
    if (!LARGE.includes(theme)) rmSync(output);
  }
await browser.close({ silent: true });
console.log(`${themes.length} themes`);
