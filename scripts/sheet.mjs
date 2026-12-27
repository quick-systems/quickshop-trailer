// Contact sheets of a film, two frames for every second. Usage: node scripts/sheet.mjs <CompositionId> <outdir> [perSecond]
// Writes sheet-1.jpg, sheet-2.jpg ... with 14 frames each (16:9: 12). With a file.mp4 instead of an id the frames come from the film.
import { bundle } from "@remotion/bundler";
import { getCompositions, renderFrames } from "@remotion/renderer";
import { execFileSync } from "child_process";
import { mkdirSync, readdirSync, rmSync } from "fs";
import path from "path";
import { CHROME } from "./probe.mjs";
import { webpackFilm } from "./webpack-film.cjs";

const [id, out, per = "2"] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
for (const n of readdirSync(out)) if (/^(sheet|f)-\d+\.jpg$/.test(n)) rmSync(path.join(out, n));
const film = id.endsWith(".mp4");
let wide = id.includes("16x9");
if (film) execFileSync("ffmpeg", ["-v", "error", "-y", "-i", id, "-vf", `fps=${per},scale=${wide ? 620 : 540}:-2`, "-q:v", "3", path.join(out, "f-%05d.jpg")]);
else {
  const serveUrl = process.env.BUNDLE ?? (await bundle({ entryPoint: path.resolve("src/index.ts"), webpackOverride: webpackFilm }));
  const composition = (await getCompositions(serveUrl, CHROME)).find((c) => c.id === id);
  wide = composition.width > composition.height;
  const { writeFileSync } = await import("fs");
  await renderFrames({
    ...CHROME, serveUrl, composition, inputProps: composition.props, imageFormat: "jpeg", jpegQuality: 90, scale: 0.5, outputDir: null, muted: true, concurrency: 1, everyNthFrame: Math.round(composition.fps / Number(per)),
    onStart: () => undefined, onFrameUpdate: () => undefined,
    onBrowserLog: (log) => log.type === "error" && console.log("browser:", log.text.slice(0, 500)),
    onFrameBuffer: (buffer, i) => writeFileSync(path.join(out, `f-${String(i + 1).padStart(5, "0")}.jpg`), buffer),
  });
}
const files = readdirSync(out).filter((n) => /^f-\d+\.jpg$/.test(n)).sort();
const [cols, rows, cell] = (process.env.GRID ?? (wide ? "3,4,620" : "7,2,270")).split(",").map(Number);
const list = files.map((n) => path.join(out, n));
for (let i = 0; i * cols * rows < list.length; i++) {
  const some = list.slice(i * cols * rows, (i + 1) * cols * rows);
  const args = some.flatMap((n) => ["-i", n]);
  const chain = some.map((_, k) => `[${k}]scale=${cell - 6}:-2,setsar=1,pad=iw+6:ih+6:3:3:0x333333[v${k}]`).join(";");
  const layout = some.map((_, k) => `${k % cols ? Array(k % cols).fill("w0").join("+") : "0"}_${k >= cols ? Array(Math.floor(k / cols)).fill("h0").join("+") : "0"}`).join("|");
  execFileSync("ffmpeg", ["-v", "error", "-y", ...args, "-filter_complex", some.length > 1 ? `${chain};${some.map((_, k) => `[v${k}]`).join("")}xstack=inputs=${some.length}:layout=${layout}:fill=black` : chain.replace("[v0]", ""), "-q:v", "3", path.join(out, `sheet-${i + 1}.jpg`)]);
}
for (const n of list) rmSync(n);
console.log(`${files.length} frames, ${Math.ceil(files.length / (cols * rows))} sheets in ${out}`);
