// Usage: node scripts/beat-grid.mjs "public/ODESZA - Loyal.mp3" [dropSec] [fromSec] [toSec]
import { execFileSync } from "child_process";

const [path = "public/ODESZA - Loyal.mp3", dropArg = "48.09", fromArg = "34", toArg = "90"] = process.argv.slice(2);
const RATE = 22050;
const raw = execFileSync("ffmpeg", ["-v", "error", "-i", path, "-ac", "1", "-ar", String(RATE), "-f", "f32le", "-"], {
  maxBuffer: 1 << 30,
});
const x = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4);
const duration = x.length / RATE;

const lowpass = (s, fc) => {
  const a = Math.exp((-2 * Math.PI * fc) / RATE);
  const o = new Float32Array(s.length);
  let y = 0;
  for (let i = 0; i < s.length; i++) o[i] = y = (1 - a) * s[i] + a * y;
  return o;
};
const low = lowpass(lowpass(x, 150), 150);

const HOP = 64;
const fps = RATE / HOP;
const F = Math.floor(x.length / HOP);
const level = new Float32Array(F);
for (let f = 0; f < F; f++) {
  let sum = 0;
  for (let i = 0; i < HOP; i++) sum += x[f * HOP + i] ** 2;
  level[f] = Math.sqrt(sum / HOP);
}
const onset = new Float32Array(F);
for (let f = 3; f < F; f++) onset[f] = Math.max(0, Math.log(1e-5 + level[f]) - Math.log(1e-5 + level[f - 3]));

const dft = (bpm, t0, t1) => {
  const w = (2 * Math.PI * bpm) / 60 / fps;
  let re = 0;
  let im = 0;
  for (let f = Math.floor(t0 * fps); f < Math.floor(t1 * fps); f++) {
    re += onset[f] * Math.cos(w * f);
    im -= onset[f] * Math.sin(w * f);
  }
  return Math.hypot(re, im);
};

let best = { base: 0, score: -1 };
for (let base = 15; base <= 20; base += 0.0005) {
  let score = 0;
  for (let k = 2; k <= 12; k++) score += dft(k * base, 20, Math.min(200, duration - 1));
  if (score > best.score) best = { base, score };
}
const bpm = best.base * 8;
const beatSec = 60 / bpm;
console.log(`duration ${duration.toFixed(2)}s`);
console.log(`BPM      ${bpm.toFixed(3)} (bar period ${(60 / best.base).toFixed(4)}s), ${((30 * 60) / bpm).toFixed(4)} frames per beat @30fps`);

const drop = Number(dropArg);
const rms = (s, t0, t1) => {
  const a = Math.max(0, Math.floor(t0 * RATE));
  const b = Math.min(s.length, Math.floor(t1 * RATE));
  let q = 0;
  for (let i = a; i < b; i++) q += s[i] * s[i];
  return Math.sqrt(q / Math.max(1, b - a));
};
const rows = [];
for (let t = drop - Math.floor(drop / beatSec) * beatSec; t + beatSec * 4 <= duration; t += beatSec * 4) {
  rows.push({ t, full: rms(x, t, t + beatSec * 4), low: rms(low, t, t + beatSec * 4) });
}
const peak = { full: Math.max(...rows.map((r) => r.full)), low: Math.max(...rows.map((r) => r.low)) };
const bar = (v) => "▁▂▃▄▅▆▇█"[Math.min(7, Math.floor(v * 8))];
console.log("\nbar levels, beats counted from the drop ([PH] = 32-beat phrase)");
for (const r of rows) {
  const b = Math.round((r.t - drop) / beatSec);
  console.log(
    `${r.t.toFixed(2).padStart(7)}s  b${String(b).padStart(4)} ${b % 32 === 0 ? "[PH]" : "    "}  full ${bar(r.full / peak.full)} ${(r.full / peak.full).toFixed(2)}  sub ${bar(r.low / peak.low)} ${(r.low / peak.low).toFixed(2)}`,
  );
}

const W = 6;
const smooth = new Float32Array(F);
for (let f = W; f < F; f++) {
  let s = 0;
  for (let k = 0; k < W; k++) s += level[f - k];
  smooth[f] = s / W;
}
const rise = new Float32Array(F);
for (let f = 20; f < F; f++) rise[f] = Math.max(0, smooth[f] - smooth[f - 20]) / (smooth[f - 20] + 0.02);

console.log(`\nhits ${fromArg}s..${toArg}s as [beatFromDrop, strength] for theme.ts`);
const hits = [];
for (let f = Math.floor(Number(fromArg) * fps); f < Math.floor(Number(toArg) * fps); f++) {
  let isPeak = rise[f] > 1.3;
  for (let k = -40; k <= 40 && isPeak; k++) if (k && rise[f + k] >= rise[f]) isPeak = false;
  if (isPeak) hits.push([Math.round(((f / fps - drop) / beatSec) * 4) / 4, Number(rise[f].toFixed(2))]);
}
console.log(hits.map(([b, s]) => `[${b}, ${s}]`).join(", "));
