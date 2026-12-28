// Usage: node scripts/render.mjs [CompositionId ...] [--no-music] [--sound-only] [--preview]
// Renders into out/final, with the sound at -14 LUFS and a true peak below -1 dB. No ids: every film.
// --no-music writes <id>-sfx-only.mp4 instead: the same picture with the effects alone, without needing the song.
// --sound-only keeps the picture of the last render.
// --preview renders at half the size into out/preview.
import { bundle } from "@remotion/bundler";
import { getCompositions, renderFrames } from "@remotion/renderer";
import { execFileSync, spawn } from "child_process";
import { once } from "events";
import { existsSync, mkdirSync, writeFileSync } from "fs";
import path from "path";
import { CHROME, momentsOf, probe } from "./probe.mjs";
import { mixdown } from "./sound/mix.mjs";
import { playsOf, TRACKS } from "./music.mjs";
import { webpackFilm } from "./webpack-film.cjs";

const args = process.argv.slice(2);
const ids = args.filter((a) => !a.startsWith("--"));
const song = !args.includes("--no-music");
// Without ids every film is rendered, so every piece is needed.
const needed = ids.length ? ids.map((id) => TRACKS[playsOf(id)[0]]) : Object.values(TRACKS);
const missing = song ? [...new Set(needed)].filter((t) => !existsSync(t.file)) : [];
if (missing.length) {
  console.error(["The music is not part of this repository. Render with --no-music, or get:", ...missing.map((t) => `  "${t.title}" by ${t.author} from ${t.source} as ${t.file}`)].join("\n"));
  process.exit(1);
}
const preview = args.includes("--preview");
const scale = preview ? 0.5 : 1;
const OUT = preview ? "out/preview" : "out/final";
const WORK = preview ? "out/preview/work" : "out/work";
const CUES = "out/cues";
for (const dir of [OUT, WORK, CUES, "public/sound"]) mkdirSync(dir, { recursive: true });

const BT709 = ["-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-color_range", "tv"];
// Every frame is the mean of its moments, added up with 16 bits so dark gradients do not band.
// The moments go from the browser through one decoder and one encoder without touching the disk.
const picture = async (serveUrl, composition, moments, file) => {
  const { fps } = composition;
  const [width, height] = [composition.width * scale, composition.height * scale];
  const size = width * height * 3;
  const times = moments.flatMap((list, f) => list.map((d) => f + d));
  const decoder = spawn("ffmpeg", ["-v", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-i", "-", "-vf", "format=rgb24", "-fps_mode", "passthrough", "-f", "rawvideo", "-"], { stdio: ["pipe", "pipe", "inherit"] });
  const encoder = spawn("ffmpeg", ["-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb48le", "-s", `${width}x${height}`, "-r", String(fps), "-i", "-", "-vf", "scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int,format=yuv420p", "-c:v", "libx264", "-preset", "medium", "-crf", "16", ...BT709, file], { stdio: ["pipe", "inherit", "inherit"] });

  const closed = once(encoder, "close");

  // The tabs finish out of order. A tab waits here while the decoder is behind, or a slow computer piles up
  // gigabytes of moments and the pipe breaks.
  const waiting = new Map();
  let next = 0;
  let drained = null;
  const feed = async (buffer, i) => {
    waiting.set(i, buffer);
    for (; waiting.has(next); next++) {
      if (!decoder.stdin.write(waiting.get(next))) drained ??= once(decoder.stdin, "drain").then(() => (drained = null));
      waiting.delete(next);
    }
    await drained;
  };

  const averaged = (async () => {
    const sum = new Uint32Array(size);
    let at = 0;
    let taken = 0;
    let frame = 0;
    for await (const chunk of decoder.stdout) {
      for (let i = 0; i < chunk.length; ) {
        const step = Math.min(size - at, chunk.length - i);
        for (let k = 0; k < step; k++) sum[at + k] += chunk[i + k];
        at += step;
        i += step;
        if (at < size) continue;
        at = 0;
        if (++taken < moments[frame].length) continue;
        const share = 257 / taken;
        const out = new Uint16Array(size);
        for (let k = 0; k < size; k++) out[k] = sum[k] * share + 0.5;
        sum.fill(0);
        taken = 0;
        frame++;
        if (!encoder.stdin.write(Buffer.from(out.buffer))) await once(encoder.stdin, "drain");
      }
    }
    encoder.stdin.end();
    if (frame !== moments.length) throw new Error(`${composition.id}: ${frame} of ${moments.length} frames averaged`);
  })();

  const inputProps = { ...composition.props, take: { times } };
  let shown = 0;
  await renderFrames({
    ...CHROME,
    serveUrl,
    composition: { ...composition, durationInFrames: times.length, props: inputProps },
    inputProps,
    imageFormat: "jpeg",
    jpegQuality: 97,
    scale,
    outputDir: null,
    muted: true,
    // PAGES=2 for a computer that is short of memory: every page holds the whole 3D world.
    concurrency: Number(process.env.PAGES ?? 3),
    onStart: () => undefined,
    onFrameUpdate: (done) => {
      if (done < (shown + 0.25) * times.length) return;
      shown = done / times.length;
      console.log(composition.id, `${Math.round(shown * 100)}%`);
    },
    onFrameBuffer: feed,
  });
  decoder.stdin.end();
  await averaged;
  const [code] = await closed;
  if (code) throw new Error(`Encoder ended with ${code}`);
};

const join = (video, audio, seconds, file) =>
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", video, "-i", audio, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "320k", "-t", String(seconds), "-map_metadata", "-1", "-movflags", "+faststart", "-fflags", "+bitexact", file]);

const serveUrl = process.env.BUNDLE ?? (await bundle({ entryPoint: path.resolve("src/index.ts"), webpackOverride: webpackFilm }));
const all = await getCompositions(serveUrl, CHROME);
for (const composition of all.filter((c) => c.durationInFrames > 1 && (!ids.length || ids.includes(c.id)))) {
  const { id, durationInFrames: count, fps } = composition;
  const started = Date.now();
  const { frames, cues } = await probe(serveUrl, composition);
  const moments = momentsOf(frames);

  const sound = mixdown({ id, cues, count, song });
  const columns = Object.keys(sound.sheet[0]);
  writeFileSync(path.join(CUES, `${id}-cues.csv`), [columns, ...sound.sheet.map((row) => columns.map((c) => row[c]))].map((row) => row.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(",")).join("\n") + "\n");
  if (song) console.log(id, `mix ${sound.full.lufs} LUFS, peak ${sound.full.peak} dB, master gain ${sound.volume.toFixed(1)} dB`);
  console.log(id, `effects alone ${sound.alone.lufs} LUFS, peak ${sound.alone.peak} dB`);

  const video = path.join(WORK, `${id}.mp4`);
  if (!args.includes("--sound-only") || !existsSync(video)) {
    console.log(id, `${count} frames from ${moments.flat().length} moments`);
    await picture(serveUrl, composition, moments, video);
  }
  if (song) join(video, sound.full.file, count / fps, path.join(OUT, `${id}.mp4`));
  else join(video, sound.alone.file, count / fps, path.join(OUT, `${id}-sfx-only.mp4`));
  console.log(`${id} in ${Math.round((Date.now() - started) / 1000)} s`);
}
