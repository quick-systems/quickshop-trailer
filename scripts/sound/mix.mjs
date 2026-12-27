// Turns a film's cue sheet and its measured motion into sound: music edit, effects, reverbs, ducking and the master.
import { execFileSync, spawnSync } from "child_process";
import { readFileSync, rmSync } from "fs";
import { clamp, convolve, db, decode, dice, RATE, room, wav } from "./dsp.mjs";
import { voice } from "./voices.mjs";

const FPS = 30;
// The song is not part of the repository.
export const SONG = "public/ODESZA - Loyal.mp3";
// The beat grid and what each film plays of the song: one run of it, [from, to) in track beats. Beat 0 is the first drop.
const map = JSON.parse(readFileSync("src/film/beats.json", "utf8"));
const BEAT = 60 / map.bpm;
const DROP = map.drop;
const MUSIC = 0.62;
// How far the music steps back for a sound at the most, in dB.
const DUCK = 2;
// The master gain each film ends up with when the song is in the mix. Without the song the effects get the same one, so they are as loud as in the full film.
const GAIN = {
  "main-16x9": -4.5,
  "main-9x16": -4.5,
  "short-01-flagship": -4,
  "short-02-by-hand": -4.6,
  "short-03-switch": -5.1,
  "short-04-payouts": -4.3,
  "short-05-start-free": -4,
  "short-06-four-steps": -5,
  "short-07-order-waits": -4.4,
  "short-08-username": -4.4,
  "short-09-themes": -4.1,
  "short-10-network": -4.4,
  "short-11-payments": -4.3,
  "short-12-supporters": -4.6,
  "short-13-weekend-sale": -4.3,
  "short-14-reward": -2.9,
  "short-15-refund": -3.9,
  "short-16-thirty-days": -3.6,
};

export const samplesIn = (frames) => Math.round((frames * RATE) / FPS);

// One run of the song without a cut. The end of a long film fades with its last phrase, a short one with its last beats.
const music = (id, total) => {
  const long = id.startsWith("main");
  const pieces = map.edits[long ? "main" : id];
  if (pieces?.length !== 1) throw new Error(`${id} has ${pieces?.length ?? 0} pieces of music, it has to be one`);
  const [[a, b]] = pieces;
  if (Math.abs((b - a) * BEAT * RATE - total) > RATE / FPS) throw new Error(`${id} is ${(total / RATE).toFixed(2)} s long, its music ${((b - a) * BEAT).toFixed(2)} s`);
  const source = Math.round((DROP + a * BEAT) * RATE);
  const fade = (long ? 1.5 : 0.9) * RATE;
  return decode(SONG).map((side) => Float32Array.from({ length: total }, (_, n) => (side[source + n] ?? 0) * MUSIC * Math.sin((clamp(n / (0.012 * RATE)) * Math.PI) / 2) * Math.sin((clamp((total - n) / fade) * Math.PI) / 2)));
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
    for (let n = Math.max(0, -start); n < v.L.length && start + n < total; n++) {
      const L = v.L[n] * g * Math.SQRT2 * Math.cos(angle);
      const R = v.R[n] * g * Math.SQRT2 * Math.sin(angle);
      const k = start + n;
      dry[0][k] += L;
      dry[1][k] += R;
      hall[0][k] += L * v.hall;
      hall[1][k] += R * v.hall;
      small[0][k] += L * v.room;
      small[1][k] += R * v.room;
    }
    sheet.push({ frame: cue.at, end: cue.to ?? "", time: (cue.at / FPS).toFixed(3), sound: cue.sound, event: cue.event, gain: (20 * Math.log10(g)).toFixed(1), pan: pan.toFixed(2), duck: cue.duck ?? 0 });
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
  for (const { at, to, sound, duck } of cues) {
    if (!duck) continue;
    const rises = sound === "riser" || sound === "swell";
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

const loudness = (file) => {
  const log = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-af", "ebur128=peak=true", "-f", "null", "-"], { encoding: "utf8" }).stderr;
  const last = log.slice(log.lastIndexOf("Summary:"));
  return { lufs: Number(/I:\s+(-?[\d.]+)/.exec(last)[1]), peak: Number(/Peak:\s+(-?[\d.]+)/.exec(last)[1]) };
};
// One gain and one true peak limiter for the whole mix. The effects alone go through the same two, so they sound as they do in the film.
const CEILING = db(-1.8);
const master = (from, to, volume) => execFileSync("ffmpeg", ["-v", "error", "-y", "-i", from, "-af", `volume=${volume}dB,aresample=192000,alimiter=limit=${CEILING}:level=false:attack=3:release=80,aresample=48000`, "-c:a", "pcm_f32le", to]);

// Writes public/sound/<id>.wav and <id>-sfx.wav, or the effects alone when `song` is false.
export const mixdown = ({ id, cues, count, song: withSong = true }) => {
  const total = samplesIn(count);
  const fx = effects(cues, count);
  const alone = `public/sound/${id}-sfx.wav`;
  const raw = `public/sound/.${id}.wav`;
  if (!withSong) {
    wav(raw, ...fx.out);
    master(raw, alone, GAIN[id] ?? -4.2);
    rmSync(raw);
    return { sheet: fx.sheet, alone: { file: alone, ...loudness(alone) } };
  }
  const down = duckOf(cues, total);
  const song = music(id, total).map((x) => x.map((v, n) => v * db(-down[n])));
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
