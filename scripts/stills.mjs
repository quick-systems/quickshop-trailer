// Usage: node scripts/stills.mjs <CompositionId> <outdir> <frames> [scale] [cols]
//   frames: "0,30,60" or "start-end/step". Renders JPEGs with one bundle and one browser and tiles them into sheet.jpg.
// Set BUNDLE to a folder to reuse an existing bundle.
import { bundle } from "@remotion/bundler";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";
import { execFileSync } from "child_process";
import { mkdirSync } from "fs";
import path from "path";
import { CHROME } from "./probe.mjs";
import { takeSlot } from "./slots.mjs";
import { webpackFilm } from "./webpack-film.cjs";

const [id, out, list, scaleArg = "0.5", colsArg = "4"] = process.argv.slice(2);
const frames = list.split(",").flatMap((part) => {
  const m = /^(\d+)-(\d+)(?:\/(\d+))?$/.exec(part);
  if (!m) return [Number(part)];
  const all = [];
  for (let f = Number(m[1]); f <= Number(m[2]); f += Number(m[3] ?? 1)) all.push(f);
  return all;
});
mkdirSync(out, { recursive: true });

await takeSlot();

const serveUrl = process.env.BUNDLE ?? (await bundle({ entryPoint: path.resolve("src/index.ts"), webpackOverride: webpackFilm }));
const browser = await openBrowser("chrome", CHROME);
const onBrowserLog = (log) => log.type === "error" && console.log("browser:", log.text.slice(0, 400));
const composition = await selectComposition({ serveUrl, id, puppeteerInstance: browser, onBrowserLog });
const files = [];
for (const frame of frames.filter((f) => f < composition.durationInFrames)) {
  const file = path.join(out, `f${String(frame).padStart(4, "0")}.jpg`);
  await renderStill({ serveUrl, composition, frame, output: file, imageFormat: "jpeg", jpegQuality: 85, scale: Number(scaleArg), puppeteerInstance: browser, overwrite: true, onBrowserLog });
  files.push(file);
}
await browser.close({ silent: true });

if (files.length > 1) {
  const cols = Math.min(Number(colsArg), files.length);
  const rows = Math.ceil(files.length / cols);
  const args = ["-v", "error", "-y"];
  for (const f of files) args.push("-i", f);
  const cell = composition.width > composition.height ? Math.min(640, Math.floor(1920 / cols)) : Math.min(360, Math.floor(1900 / cols));
  const chain = files.map((f, i) => `[${i}]scale=${cell}:-2,setsar=1[v${i}]`).join(";");
  const layout = files.map((_, i) => `${i % cols ? Array(i % cols).fill("w0").join("+") : "0"}_${i >= cols ? Array(Math.floor(i / cols)).fill("h0").join("+") : "0"}`).join("|");
  execFileSync("ffmpeg", [...args, "-filter_complex", `${chain};${files.map((_, i) => `[v${i}]`).join("")}xstack=inputs=${files.length}:layout=${layout}:fill=black`, path.join(out, "sheet.jpg")]);
  console.log(`${files.length} frames, ${rows} rows`);
}
