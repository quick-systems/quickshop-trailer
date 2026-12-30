// Turns a film's cue sheet and its measured motion into sound: music edit, effects, reverbs, ducking and the master.
import { execFileSync, spawnSync } from "child_process";
import { rmSync } from "fs";
import { clamp, convolve, db, decode, dice, RATE, room, wav } from "./dsp.mjs";
import { voice } from "./voices.mjs";
import { BPM, playsOf, TRACKS } from "../music.mjs";

const FPS = 30;
const MUSIC = 0.62;
// How far the music steps back for a sound at the most, in dB.
const DUCK = 2;
// The master gain a film ends up with when the song is in the mix, within 0.1 dB of each other because every piece starts from the same level. Without the song the effects get the same one, so they are as loud as in the full film.
const GAIN = -3.8;

// How loud the narrator is before the master, in LUFS, and how far the music and the effects step back while they speak, in dB.
const NARRATOR = -9;
const UNDER = { song: 11, fx: 4 };

export const samplesIn = (frames) => Math.round((frames * RATE) / FPS);

// One run of a piece of music without a cut, with its drop on beat `wow` of the film, brought to the tempo of the films. The end of a long film fades with its last phrase, a short one with its last beats.
const music = (id, total, wow) => {
  const [name, drop] = playsOf(id);
  // Whole beats, so the drums stay on the grid of the picture.
  const from = drop - Math.round(wow);
  const { file, bpm, first, beats } = TRACKS[name];
  const long = id.startsWith("main");
  const source = Math.round(((first * bpm) / BPM + (from * 60) / BPM) * RATE);
  const fade = (long ? 1.5 : 0.9) * RATE;
  const sides = decode(file, bpm === BPM ? "anull" : `aresample=${RATE},asetrate=${Math.round((RATE * BPM) / bpm)},aresample=${RATE}`);
  if (source < 0 || from + (total / RATE) * (BPM / 60) > beats + 0.1) throw new Error(`${id} plays more of ${name} than there is`);
  // Every piece is mastered at a level of its own. The part that is played counts, and the effects are weighed against the same level in every film.
  const { lufs } = loudness(file, ["-ss", String(((source / RATE) * BPM) / bpm), "-t", String(total / RATE)]);
  const level = MUSIC * db(-6 - lufs);
  return sides.map((side) => Float32Array.from({ length: total }, (_, n) => side[source + n] * level * Math.sin((clamp(n / (0.012 * RATE)) * Math.PI) / 2) * Math.sin((clamp((total - n) / fade) * Math.PI) / 2)));
};

export const effects = (cues, count) => {
  const total = samplesIn(count);
  const bus = () => [new Float32Array(total), new Float32Array(total)];
  const dry = bus();
  const hall = bus();
  const small = bus();
  const sheet = [];
  cues.forEach((cue, i) => {
    const r = dice(i + 11);
    const sec = cue.to === undefined ? undefined : (cue.to - cue.at) / FPS;
    const v = voice(cue.sound, r, { sec });
    const g = db(cue.gain ?? 0);
    const pan = cue.pan ?? 0;
    const angle = ((clamp(pan, -1, 1) + 1) * Math.PI) / 4;
    const start = Math.round((cue.at / FPS - (sec === undefined ? v.lead : 0)) * RATE);
    for (let n = Math.max(0, -start); n < Math.max(v.L.length, v.R.length) && start + n < total; n++) {
      const L = (v.L[n] ?? 0) * g * Math.SQRT2 * Math.cos(angle);
      const R = (v.R[n] ?? 0) * g * Math.SQRT2 * Math.sin(angle);
      const k = start + n;
      dry[0][k] += L;
      dry[1][k] += R;
      hall[0][k] += L * v.hall;
      hall[1][k] += R * v.hall;
      small[0][k] += L * v.room;
      small[1][k] += R * v.room;
    }
    sheet.push({ frame: cue.at, end: cue.to ?? "", time: (cue.at / FPS).toFixed(3), sound: cue.sound, event: cue.event, gain: (20 * Math.log10(g)).toFixed(1), pan: pan.toFixed(2) });
  });
  const wet = [0, 1].map((c) => {
    const h = convolve(hall[c], room(2.1, 5200, 3 + c, 0.018));
    const s = convolve(small[c], room(0.5, 8200, 7 + c, 0.006));
    return dry[c].map((x, n) => x + h[n] + s[n]);
  });
  // The end of the film is the end of every tail.
  const out = wet.map((x) => x.map((v, n) => v * clamp((total - n) / (0.35 * RATE))));
  return { out, sheet: sheet.sort((a, b) => a.frame - b.frame) };
};

const duckOf = (cues, total) => {
  const down = new Float32Array(total);
  // The music steps back for the hits and for the breath before one.
  const by = { impact: 2, swell: 1.5, rankup: 1, chime: 1 };
  for (const { at, to, sound } of cues) {
    const duck = by[sound];
    if (!duck) continue;
    const rises = sound === "swell";
    const a = (rises ? at : at - 0.4) / FPS;
    const full = (rises ? to : at) / FPS;
    const hold = rises ? 0 : 0.07;
    for (let n = Math.max(0, Math.floor(a * RATE)); n < total; n++) {
      const t = n / RATE;
      const v = Math.min(DUCK, duck) * (t < full ? (t - a) / (full - a) : Math.exp(-Math.max(0, t - full - hold) / 0.2));
      if (t > full && v < 0.02) break;
      down[n] = Math.max(down[n], v);
    }
  }
  return down;
};

// The lines of the narrator in one track, and how much of the way everything else has stepped back. `lines` are files and the frame each starts on.
const narrate = (lines, total) => {
  const track = new Float32Array(total);
  const under = new Float32Array(total);
  for (const { file, at, seconds } of lines) {
    const gain = db(NARRATOR - loudness(file).lufs);
    const [L, R] = decode(file);
    const start = samplesIn(at);
    for (let n = 0; n < L.length && start + n < total; n++) track[start + n] += ((L[n] + R[n]) / 2) * gain;
    // Out of the way before the first word, and slowly back after the last one.
    const [a, z] = [start - 0.25 * RATE, start + seconds * RATE];
    for (let n = Math.max(0, Math.round(a)); n < Math.min(total, z + 0.7 * RATE); n++) under[n] = Math.max(under[n], n < z ? clamp((n - a) / (0.25 * RATE)) : 1 - (n - z) / (0.7 * RATE));
  }
  return { track, under: under.map((v) => v * v * (3 - 2 * v)) };
};

const loudness = (file, part = []) => {
  const log = spawnSync("ffmpeg", ["-hide_banner", "-nostats", ...part, "-i", file, "-af", "ebur128=peak=true", "-f", "null", "-"], { encoding: "utf8" }).stderr;
  const last = log.slice(log.lastIndexOf("Summary:"));
  return { lufs: Number(/I:\s+(-?[\d.]+)/.exec(last)[1]), peak: Number(/Peak:\s+(-?[\d.]+)/.exec(last)[1]) };
};
// One gain and one true peak limiter for the whole mix. The effects alone go through the same two, so they sound as they do in the film.
const CEILING = db(-2.4);
const master = (from, to, volume) => execFileSync("ffmpeg", ["-v", "error", "-y", "-i", from, "-af", `volume=${volume}dB,aresample=192000,alimiter=limit=${CEILING}:level=false:attack=3:release=80,aresample=48000`, "-c:a", "pcm_f32le", to]);

// Writes public/sound/<id>.wav and <id>-sfx.wav, or the effects alone when `song` is false.
export const mixdown = ({ id, cues, count, wow, lines = [], song: withSong = true }) => {
  const total = samplesIn(count);
  const fx = effects(cues, count);
  const { track, under } = narrate(lines, total);
  fx.out = fx.out.map((x) => x.map((v, n) => v * db(-UNDER.fx * under[n]) + track[n]));
  const alone = `public/sound/${id}-sfx.wav`;
  const raw = `public/sound/.${id}.wav`;
  if (!withSong) {
    wav(raw, ...fx.out);
    master(raw, alone, GAIN);
    rmSync(raw);
    return { sheet: fx.sheet, alone: { file: alone, ...loudness(alone) } };
  }
  const down = duckOf(cues, total);
  const song = music(id, total, wow).map((x) => x.map((v, n) => v * db(-Math.max(down[n], UNDER.song * under[n]))));
  const full = `public/sound/${id}.wav`;
  wav(raw, ...[0, 1].map((c) => song[c].map((v, n) => v + fx.out[c][n])));
  let volume = -14 - loudness(raw).lufs;
  for (let i = 0; i < 4; i++) {
    master(raw, full, volume);
    const miss = -14 - loudness(full).lufs;
    if (Math.abs(miss) < 0.05) break;
    volume += miss;
  }
  wav(raw, ...fx.out);
  master(raw, alone, volume);
  rmSync(raw);
  return { sheet: fx.sheet, full: { file: full, ...loudness(full) }, alone: { file: alone, ...loudness(alone) }, volume, stems: { song, fx: fx.out } };
};
