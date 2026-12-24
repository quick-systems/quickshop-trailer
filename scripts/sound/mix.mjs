// Turns a film's cue sheet and its measured motion into sound: music edit, effects, reverbs, ducking and the master.
import { execFileSync, spawnSync } from "child_process";
import { readFileSync, rmSync } from "fs";
import { clamp, convolve, db, decode, dice, RATE, room, wav } from "./dsp.mjs";
import { voice } from "./voices.mjs";

const FPS = 30;
// The song is not part of the repository.
export const SONG = "public/ODESZA - Loyal.mp3";
// The beat grid and what each film plays of the song: pieces of [from, to) in track beats. Beat 0 is the first drop.
const map = JSON.parse(readFileSync("src/film/beats.json", "utf8"));
const BEAT = 60 / map.bpm;
const DROP = map.drop;
const MUSIC = 0.62;
const FADE = 0.09;
// The master gain each film ends up with when the song is in the mix. Without the song the effects get the same one, so they are as loud as in the full film.
const GAIN = { "main-16x9": -4.2, "main-9x16": -4.2, "short-01-flagship": -3.6, "short-02-delivery": -2, "short-03-switch": -4.4, "short-04-setup": -5.1, "short-05-themes": -4.6, "short-06-payouts": -3.7, "short-07-network": -4.2, "short-08-pricing": -4.5 };

export const samplesIn = (frames) => Math.round((frames * RATE) / FPS);

const music = (id, total) => {
  const song = decode(SONG);
  const pieces = map.edits[id.startsWith("main") ? "main" : id];
  let at = 0;
  const parts = pieces.map(([a, b], i) => {
    const from = Math.round(at * BEAT * RATE);
    at += b - a;
    return { from, to: i === pieces.length - 1 ? total : Math.round(at * BEAT * RATE), source: Math.round((DROP + a * BEAT) * RATE) - from };
  });
  const fade = Math.round(FADE * RATE);
  return song.map((side) => {
    const o = new Float32Array(total);
    parts.forEach((p, i) => {
      const last = i === parts.length - 1;
      for (let n = i ? p.from - fade : 0; n < (last ? total : p.to); n++) {
        const rise = i ? clamp((n - p.from + fade) / fade) : clamp(n / (0.012 * RATE));
        const fall = last ? clamp((total - n) / (0.9 * RATE)) : clamp((p.to - n) / fade);
        o[n] += (side[p.source + n] ?? 0) * MUSIC * Math.sin((rise * Math.PI) / 2) * Math.sin((fall * Math.PI) / 2);
      }
    });
    return o;
  });
};

// Where a tracked thing is and how fast it moves, frame by frame. Growing towards the lens counts as speed as well.
const motionOf = (frames, name, a, b, width) => {
  const rows = [];
  for (let f = Math.floor(a); f <= Math.ceil(b); f++) {
    const now = frames[f]?.track[name];
    rows.push(now ? { x: now[0][0], dx: now[1][0] - now[0][0], speed: Math.hypot(now[1][0] - now[0][0], now[1][1] - now[0][1]) + 540 * Math.abs(Math.log(Math.max(1e-3, now[1][2]) / Math.max(1e-3, now[0][2]))) } : { x: rows[rows.length - 1]?.x ?? width / 2, dx: 0, speed: 0 });
  }
  const at = (list, p) => {
    const i = clamp(p, 0, 1) * (list.length - 1);
    const k = Math.min(list.length - 2, Math.floor(i));
    return list.length < 2 ? list[0] : list[k] + (list[k + 1] - list[k]) * (i - k);
  };
  const smooth = rows.map((r, i) => (rows[Math.max(0, i - 1)].speed + 2 * r.speed + rows[Math.min(rows.length - 1, i + 1)].speed) / 4);
  const top = Math.max(...smooth, 1e-6);
  let place;
  if (name === "camera") {
    // The world sweeps past from one side to the other, as far as the camera turns.
    const way = rows.reduce((s, r) => s + 2 * r.dx, 0);
    const reach = Math.sign(way) * Math.min(0.75, Math.abs(way) / 420);
    const sum = [];
    smooth.reduce((s, v, i) => (sum[i] = s + v), 0);
    place = sum.map((s) => reach * ((2 * s) / (sum[sum.length - 1] || 1) - 1));
  } else place = rows.map((r) => clamp((r.x / width) * 2 - 1, -1, 1) * 0.8);
  return { top, speed: (p) => at(smooth, p) / top, pan: (p) => at(place, p) };
};

export const effects = (cues, frames, count, width) => {
  const total = samplesIn(count);
  const bus = () => [new Float32Array(total), new Float32Array(total)];
  const dry = bus();
  const hall = bus();
  const small = bus();
  const sheet = [];
  cues.forEach((cue, i) => {
    const r = dice(i + 11);
    const sec = cue.to === undefined ? undefined : (cue.to - cue.at) / FPS;
    const motion = typeof cue.pan === "string" ? motionOf(frames, cue.pan, cue.at, cue.to ?? cue.at + 1, width) : null;
    // Nothing measured, nothing to follow: the voice keeps its own curve.
    const v = voice(cue.sound, r, { sec, speed: motion?.top > 1 ? motion.speed : undefined });
    // A faster move is a louder one.
    const size = cue.sound === "whoosh" && motion ? clamp((motion.top / 70) ** 0.35, 0.55, 1.25) : 1;
    const g = db(cue.gain ?? 0) * size;
    const start = Math.round((cue.at / FPS - (sec === undefined ? v.lead : 0)) * RATE);
    for (let n = Math.max(0, -start); n < v.L.length && start + n < total; n++) {
      const pan = motion ? motion.pan(sec ? n / RATE / sec : 0) : (cue.pan ?? 0);
      const angle = ((clamp(pan, -1, 1) + 1) * Math.PI) / 4;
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
    const pans = motion ? [motion.pan(0), motion.pan(1)] : [cue.pan ?? 0];
    sheet.push({ frame: cue.at, end: cue.to ?? "", time: (cue.at / FPS).toFixed(3), sound: cue.sound, event: cue.event, gain: (20 * Math.log10(g)).toFixed(1), pan: pans.map((p) => p.toFixed(2)).join(" to "), duck: cue.duck ?? 0 });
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
      const v = duck * (t < full ? (t - a) / (full - a) : Math.exp(-Math.max(0, t - full - hold) / 0.2));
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
export const mixdown = ({ id, cues, frames, count, width, song: withSong = true }) => {
  const total = samplesIn(count);
  const fx = effects(cues, frames, count, width);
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
