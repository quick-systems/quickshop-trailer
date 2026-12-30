// Usage: node scripts/render.mjs [CompositionId ...] [--no-music] [--sound-only]
// Renders into out/final, with the sound at -14 LUFS and a true peak below -1 dB. No ids: every film.
// --no-music writes <id>-sfx-only.mp4 instead: the same picture with the effects alone, without needing the music.
// The narrator speaks if every line of the film is recorded, see scripts/narration.mjs. --no-voice leaves them out.
// --sound-only keeps the picture of the last render.
import { renderFrames } from "@remotion/renderer";
import { execFileSync, spawn } from "child_process";
import { once } from "events";
import { existsSync, mkdirSync, writeFileSync } from "fs";
import path from "path";
import { CHROME, frameOf, open } from "./films.mjs";
import { mixdown } from "./sound/mix.mjs";
import { playsOf, TRACKS } from "./music.mjs";
import { takesOf } from "./narration.mjs";

const args = process.argv.slice(2);
const ids = args.filter((a) => !a.startsWith("--"));
const song = !args.includes("--no-music");
const { serveUrl, films } = await open(ids);
const missing = song ? [...new Set(films.map((f) => TRACKS[playsOf(f.id)[0]]))].filter((t) => !existsSync(t.file)) : [];
if (missing.length) {
  console.error(["The music is not part of this repository. Render with --no-music, or get:", ...missing.map((t) => `  "${t.title}" by ${t.author} from ${t.source} as ${t.file}`)].join("\n"));
  process.exit(1);
}
const [OUT, WORK, CUES] = ["out/final", "out/work", "out/cues"];
for (const dir of [OUT, WORK, CUES, "public/sound"]) mkdirSync(dir, { recursive: true });

const BT709 = ["-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-color_range", "tv"];
// The engine adds up the moments of a frame by itself, so every page is one frame and goes straight to the encoder.
const picture = async (composition, file) => {
  const encoder = spawn("ffmpeg", ["-v", "error", "-y", "-f", "image2pipe", "-c:v", "mjpeg", "-r", String(composition.fps), "-i", "-", "-vf", "scale=in_range=pc:out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int,format=yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-profile:v", "high", ...BT709, file], { stdio: ["pipe", "inherit", "inherit"] });
  const closed = once(encoder, "close");
  const waiting = new Map();
  let next = 0;
  let shown = 0;
  await renderFrames({
    ...CHROME, serveUrl, composition, inputProps: { ...composition.props, take: {} }, imageFormat: "jpeg", jpegQuality: 97, outputDir: null, muted: true,
    // Every page holds a whole 3D world: PAGES=1 for a computer that is short of memory.
    concurrency: Number(process.env.PAGES ?? 2),
    onStart: () => undefined,
    onBrowserLog: (log) => log.type === "error" && console.log("browser:", log.text.slice(0, 300)),
    onFrameUpdate: (done) => {
      if (done < (shown + 0.25) * composition.durationInFrames) return;
      shown = done / composition.durationInFrames;
      console.log(composition.id, `${Math.round(shown * 100)}%`);
    },
    // The pages finish out of order.
    onFrameBuffer: async (buffer, i) => {
      waiting.set(i, buffer);
      for (; waiting.has(next); next++) {
        const ready = encoder.stdin.write(waiting.get(next));
        waiting.delete(next);
        if (!ready) await once(encoder.stdin, "drain");
      }
    },
  });
  encoder.stdin.end();
  const [code] = await closed;
  if (code || next !== composition.durationInFrames) throw new Error(`${composition.id}: ${next} of ${composition.durationInFrames} frames, encoder ended with ${code}`);
};
const join = (video, audio, seconds, file) =>
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", video, "-i", audio, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "320k", "-t", String(seconds), "-map_metadata", "-1", "-movflags", "+faststart", "-fflags", "+bitexact", file]);

for (const composition of films) {
  const { id, durationInFrames: count, fps, props } = composition;
  const started = Date.now();
  const cues = props.sheet.cues.map(([at, sound, gain = 0, pan = 0, to]) => ({ at: frameOf(at), sound, gain, pan, to: to === undefined ? undefined : frameOf(to) }));
  const lines = args.includes("--no-voice") ? [] : takesOf(id, props.sheet.lines.map((l) => ({ ...l, at: frameOf(l.at) })));
  if (!lines.length) console.log(id, "without a narrator");
  const sound = mixdown({ id, cues, count, song, lines, wow: props.sheet.drop ?? props.sheet.wow });
  const columns = Object.keys(sound.sheet[0]);
  writeFileSync(path.join(CUES, `${id}-cues.csv`), [columns, ...sound.sheet.map((row) => columns.map((c) => row[c]))].map((row) => row.join(",")).join("\n") + "\n");
  if (song) console.log(id, `mix ${sound.full.lufs} LUFS, peak ${sound.full.peak} dB, master gain ${sound.volume.toFixed(1)} dB`);
  const video = path.join(WORK, `${id}.mp4`);
  if (!args.includes("--sound-only") || !existsSync(video)) await picture(composition, video);
  if (song) join(video, sound.full.file, count / fps, path.join(OUT, `${id}.mp4`));
  else join(video, sound.alone.file, count / fps, path.join(OUT, `${id}-sfx-only.mp4`));
  console.log(`${id} in ${Math.round((Date.now() - started) / 1000)} s`);
}
