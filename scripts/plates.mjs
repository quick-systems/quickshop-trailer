// Pictures of every theme's storefront for the scene of themes. Usage: node scripts/plates.mjs [tall|wide|board [theme or language ...]]
// public/themes/<theme>-tall-small.jpg and -wide-small.jpg for the wall of a 9:16 and a 16:9 film, and the same without -small, frame sized, for the themes that fill the frame.
import { bundle } from "@remotion/bundler";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";
import { execFileSync } from "child_process";
import { mkdirSync, readFileSync, rmSync } from "fs";
import path from "path";
import { CHROME } from "./probe.mjs";
import { webpackFilm } from "./webpack-film.cjs";

const [only, ...names] = process.argv.slice(2);
const LANGUAGES = ["en", "pl", "de", "ja", "fr", "es", "pt"];
const themes = names.length ? names : Object.keys(JSON.parse(readFileSync("src/film/generated/themes.json", "utf8")));
mkdirSync("public/themes", { recursive: true });
const serveUrl = process.env.BUNDLE ?? (await bundle({ entryPoint: path.resolve("src/index.ts"), webpackOverride: webpackFilm }));
const browser = await openBrowser("chrome", CHROME);
// The ones a store wears by itself fill the frame, so they are kept large as well.
const LARGE = { tall: ["aurora", "blocky", "daylight", "neon", "confetti", "kingdom", "concrete", "grove", "sakura"], wide: ["aurora", "blocky", "daylight", "neon"] };
// public/boards/<language>.jpg: one store in each of a few languages, for the wheel of short 11.
if (!only || only === "board") {
  mkdirSync("public/boards", { recursive: true });
  for (const locale of only && names.length ? names : LANGUAGES) {
    const inputProps = { locale };
    const composition = await selectComposition({ serveUrl, id: "Board", inputProps, puppeteerInstance: browser });
    await renderStill({ ...CHROME, serveUrl, composition, inputProps, output: `public/boards/${locale}.jpg`, imageFormat: "jpeg", jpegQuality: 90, puppeteerInstance: browser, overwrite: true });
  }
}
for (const shape of only ? [only].filter((s) => s !== "board") : ["tall", "wide"])
  for (const theme of themes) {
    const inputProps = { theme, shape };
    const composition = await selectComposition({ serveUrl, id: `Plate-${shape}`, inputProps, puppeteerInstance: browser });
    const output = `public/themes/${theme}-${shape}.jpg`;
    await renderStill({ ...CHROME, serveUrl, composition, inputProps, output, imageFormat: "jpeg", jpegQuality: 88, puppeteerInstance: browser, overwrite: true });
    execFileSync("ffmpeg", ["-v", "error", "-y", "-i", output, "-vf", `scale=${shape === "tall" ? 480 : 800}:-1:flags=lanczos`, "-q:v", "3", `public/themes/${theme}-${shape}-small.jpg`]);
    if (!LARGE[shape].includes(theme)) rmSync(output);
  }
await browser.close({ silent: true });
console.log(only === "board" ? "boards" : `${themes.length} themes`);
