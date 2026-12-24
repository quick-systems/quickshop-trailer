// Pictures of every theme's storefront for the walls and the fast restyles. Usage: node scripts/plates.mjs [theme or theme@palette ...]
// public/plates/<theme>-phone.jpg (1110x1974), <theme>-wide.jpg (1920x1200) and <theme>-card.jpg (960x720, twice its size on the wall of themes)
import { bundle } from "@remotion/bundler";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";
import { mkdirSync, readFileSync } from "fs";
import path from "path";
import { CHROME } from "./probe.mjs";
import { webpackFilm } from "./webpack-film.cjs";

const themes = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(JSON.parse(readFileSync("src/film/generated/themes.json", "utf8")));
mkdirSync("public/plates", { recursive: true });
const serveUrl = process.env.BUNDLE ?? (await bundle({ entryPoint: path.resolve("src/index.ts"), webpackOverride: webpackFilm }));
const browser = await openBrowser("chrome", CHROME);
for (const theme of themes)
  for (const kind of theme.includes("@") ? ["phone"] : ["phone", "wide", "card"]) {
    const [id, palette] = theme.split("@");
    const inputProps = { theme: id, palette };
    const composition = await selectComposition({ serveUrl, id: `Plate-${kind}`, inputProps, puppeteerInstance: browser });
    const output = `public/plates/${theme}-${kind}.jpg`;
    await renderStill({ ...CHROME, serveUrl, composition, inputProps, output, imageFormat: "jpeg", jpegQuality: 88, puppeteerInstance: browser, overwrite: true });
  }
await browser.close({ silent: true });
console.log(`${themes.length} themes`);
