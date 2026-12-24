// Usage: node scripts/render.mjs [CompositionId ...] [--no-music] [--draft]
// Renders into out/launch and masters the sound to -14 LUFS with a true peak of at most -1 dBTP. No ids: every film.
// --draft: half size into out/draft, for checking.
import { bundle } from "@remotion/bundler";
import { getCompositions, renderMedia } from "@remotion/renderer";
import { execFileSync, spawnSync } from "child_process";
import { mkdirSync, rmSync } from "fs";
import path from "path";
import { webpackFilm } from "./webpack-film.cjs";

const args = process.argv.slice(2);
const music = !args.includes("--no-music");
const ids = args.filter((a) => !a.startsWith("--"));
const draft = args.includes("--draft");
const OUT = draft ? "out/draft" : "out/launch";
mkdirSync(OUT, { recursive: true });

const nameOf = (id) => {
  const main = /^Main-(.+)$/.exec(id);
  const name = main ? `quickshop-final-launch-${main[1]}` : id.toLowerCase().replace(/^short/, "short-");
  return music ? name : `${name}-no-music`;
};

// The render and its first encode push the sound back by two AAC frames.
const DELAY = 2048 / 48000;
const TARGET = "I=-14:TP=-1.3:LRA=11";
const master = (from, to, seconds) => {
  const pass = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", from, "-af", `loudnorm=${TARGET}:print_format=json`, "-f", "null", "-"], { encoding: "utf8" }).stderr;
  const m = JSON.parse(pass.slice(pass.lastIndexOf("{"), pass.lastIndexOf("}") + 1));
  const measured = `measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`;
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", from, "-map", "0:v", "-map", "0:a", "-c:v", "copy", "-af", `loudnorm=${TARGET}:${measured},aresample=48000,atrim=start=${DELAY},asetpts=PTS-STARTPTS,apad`, "-c:a", "aac", "-b:a", "320k", "-t", String(seconds), "-map_metadata", "-1", "-movflags", "+faststart", "-fflags", "+bitexact", to]);
};

const serveUrl = process.env.BUNDLE ?? (await bundle({ entryPoint: path.resolve("src/index.ts"), webpackOverride: webpackFilm }));
const all = await getCompositions(serveUrl);
for (const composition of all.filter((c) => !ids.length || ids.includes(c.id))) {
  const inputProps = { ...composition.props, music };
  const raw = path.join(OUT, `.${composition.id}.mp4`);
  const started = Date.now();
  let shown = 0;
  await renderMedia({
    serveUrl,
    composition: { ...composition, props: inputProps },
    inputProps,
    codec: "h264",
    crf: draft ? 20 : 16,
    scale: draft ? 0.5 : 1,
    pixelFormat: "yuv420p",
    colorSpace: "bt709",
    imageFormat: "jpeg",
    jpegQuality: 95,
    audioCodec: "aac",
    audioBitrate: "320k",
    enforceAudioTrack: true,
    concurrency: 2,
    timeoutInMilliseconds: 240000,
    outputLocation: raw,
    onProgress: ({ progress }) => {
      if (progress >= shown + 0.2) console.log(composition.id, `${Math.round((shown = progress) * 100)}%`);
    },
  });
  const file = path.join(OUT, `${nameOf(composition.id)}.mp4`);
  master(raw, file, composition.durationInFrames / composition.fps);
  rmSync(raw);
  console.log(`${file} in ${Math.round((Date.now() - started) / 1000)} s`);
}
