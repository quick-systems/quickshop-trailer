// Usage: node scripts/stills.mjs <CompositionId> <outdir> <frames> [scale] [cols]
//   frames: "0,30,60" or "start-end/step". Renders JPEGs with one bundle and one browser and tiles them into sheet.jpg.
// A single scene is bundled on its own: "Checkout-main-9x16" is src/film/scenes/Checkout.tsx, its preview "main", 1080x1920.
// Any other id comes from src/Root.tsx. Set BUNDLE to a folder to reuse an existing bundle.
import { bundle } from "@remotion/bundler";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";
import { execFileSync } from "child_process";
import { existsSync, mkdirSync, rmSync, statSync, writeFileSync } from "fs";
import path from "path";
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

// At most two of these at a time: the machine has 8 GB.
const slots = [0, 1].map((i) => `/tmp/quickshop-stills-${i}`);
let slot;
while (!slot) {
  for (const dir of slots) {
    if (existsSync(dir) && Date.now() - statSync(dir).mtimeMs > 6 * 60e3) rmSync(dir, { recursive: true, force: true });
    try {
      mkdirSync(dir);
      slot = dir;
      break;
    } catch {
      // Taken.
    }
  }
  if (!slot) await new Promise((r) => setTimeout(r, 1500));
}
process.on("exit", () => rmSync(slot, { recursive: true, force: true }));
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => process.exit(1));

const scene = /^(\w+)-(\w+)-(16x9|9x16)$/.exec(id);
let entryPoint = path.resolve("src/index.ts");
if (scene && existsSync(`src/film/scenes/${scene[1]}.tsx`)) {
  mkdirSync("src/film/generated/entries", { recursive: true });
  entryPoint = path.resolve(`src/film/generated/entries/${scene[1]}.tsx`);
  writeFileSync(entryPoint, `import { registerRoot } from "remotion";\nimport { sceneRoot } from "../../SceneRoot";\nimport * as scene from "../../scenes/${scene[1]}";\nregisterRoot(sceneRoot(${JSON.stringify(scene[1])}, scene));\n`);
}
const serveUrl = process.env.BUNDLE ?? (await bundle({ entryPoint, webpackOverride: webpackFilm }));
const browser = await openBrowser("chrome");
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
