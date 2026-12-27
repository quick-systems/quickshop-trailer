// Reads the soundtrack and writes src/film/beats.json: beat grid, bars, their loudness and colour, and how alike bars are.
// Usage: node scripts/beat-map.mjs
import { execFileSync } from "child_process";
import { writeFileSync } from "fs";

const SONG = "public/ODESZA - Loyal.mp3";
const RATE = 22050;
const BPM = 140.02;
const BEAT = 60 / BPM;
// The first drop. Bars are counted from it.
const DROP = 48.085;

const raw = execFileSync("ffmpeg", ["-v", "error", "-i", SONG, "-ac", "1", "-ar", String(RATE), "-f", "f32le", "-"], { maxBuffer: 1 << 30 });
const x = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4);
const duration = x.length / RATE;

const N = 2048;
const HOP = 512;
const win = Float32Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N));
const fft = (re, im) => {
  for (let i = 1, j = 0; i < N; i++) {
    let bit = N >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) [re[i], re[j]] = [re[j], re[i]];
  }
  for (let len = 2; len <= N; len <<= 1) {
    const a = (-2 * Math.PI) / len;
    for (let i = 0; i < N; i += len)
      for (let k = 0; k < len / 2; k++) {
        const c = Math.cos(a * k);
        const s = Math.sin(a * k);
        const p = i + k;
        const q = p + len / 2;
        const tr = re[q] * c - im[q] * s;
        const ti = re[q] * s + im[q] * c;
        re[q] = re[p] - tr;
        im[q] = im[p] - ti;
        re[p] += tr;
        im[p] += ti;
      }
  }
};

const F = Math.floor((x.length - N) / HOP);
const hz = RATE / N;
const BANDS = [[25, 120], [120, 400], [400, 2000], [2000, 9000]];
const rows = [];
let last = null;
for (let f = 0; f < F; f++) {
  const re = new Float64Array(N);
  const im = new Float64Array(N);
  for (let i = 0; i < N; i++) re[i] = x[f * HOP + i] * win[i];
  fft(re, im);
  const mag = new Float64Array(N / 2);
  for (let i = 0; i < N / 2; i++) mag[i] = Math.hypot(re[i], im[i]);
  const band = BANDS.map(([a, b]) => {
    let s = 0;
    for (let i = Math.ceil(a / hz); i < b / hz; i++) s += mag[i] ** 2;
    return s;
  });
  const chroma = new Float64Array(12);
  for (let i = Math.ceil(110 / hz); i < 2000 / hz; i++) chroma[((Math.round(12 * Math.log2((i * hz) / 440)) % 12) + 12) % 12] += mag[i];
  let flux = 0;
  if (last) for (let i = 0; i < N / 2; i++) flux += Math.max(0, Math.log1p(mag[i]) - Math.log1p(last[i]));
  last = mag;
  rows.push({ t: (f * HOP + N / 2) / RATE, band, chroma, flux });
}

const span = (a, b) => rows.filter((r) => r.t >= a && r.t < b);
const mean = (l) => l.reduce((s, v) => s + v, 0) / Math.max(1, l.length);
const db = (v) => 10 * Math.log10(v + 1e-9);
const firstBeat = -Math.floor(DROP / BEAT);
const lastBeat = Math.floor((duration - DROP) / BEAT);
const at = (beat) => DROP + beat * BEAT;

const beats = [];
for (let b = firstBeat; b <= lastBeat; b++) {
  const hit = Math.max(0, ...span(at(b) - 0.045, at(b) + 0.06).map((r) => r.flux));
  beats.push({ beat: b, hit });
}
const top = Math.max(...beats.map((b) => b.hit));

const bars = [];
for (let b = Math.ceil(firstBeat / 4) * 4; b + 4 <= lastBeat; b += 4) {
  const s = span(at(b), at(b + 4));
  bars.push({
    beat: b,
    time: +at(b).toFixed(3),
    level: +db(mean(s.map((r) => r.band.reduce((p, v) => p + v, 0)))).toFixed(1),
    sub: +db(mean(s.map((r) => r.band[0]))).toFixed(1),
    mid: +db(mean(s.map((r) => r.band[2]))).toFixed(1),
    air: +db(mean(s.map((r) => r.band[3]))).toFixed(1),
    hit: +(beats.find((q) => q.beat === b).hit / top).toFixed(2),
    busy: +(mean(s.map((r) => r.flux)) / top).toFixed(3),
    // Pitch per beat, used to compare bars.
    v: [0, 1, 2, 3].flatMap((k) => {
      const q = span(at(b + k), at(b + k + 1));
      const c = Array.from({ length: 12 }, (_, i) => mean(q.map((r) => r.chroma[i])));
      const m = mean(c);
      const l = Math.hypot(...c.map((z) => z - m)) || 1;
      return c.map((z) => (z - m) / l);
    }),
  });
}
const alike = (a, b) => a.v.reduce((s, z, i) => s + z * b.v[i], 0) / 4;
for (const [i, bar] of bars.entries()) {
  let best = [-1, 0];
  bars.forEach((o, j) => {
    if (Math.abs(i - j) < 2) return;
    const s = alike(bar, o) - 0.02 * Math.abs(bar.level - o.level);
    if (s > best[0]) best = [s, o.beat];
  });
  bar.twin = best[1];
  bar.twinScore = +best[0].toFixed(2);
}
for (const b of bars) console.log(`${b.time.toFixed(2).padStart(7)} b${String(b.beat).padStart(4)} lvl ${b.level.toFixed(1).padStart(5)} sub ${b.sub.toFixed(1).padStart(5)} mid ${b.mid.toFixed(1).padStart(5)} air ${b.air.toFixed(1).padStart(5)} hit ${b.hit.toFixed(2)} busy ${b.busy.toFixed(3)} twin b${b.twin} ${b.twinScore}`);
// The song's parts, by the beat they start on.
const sections = [
  [-112, "ambient intro"], [-96, "melody alone"], [-64, "first groove"], [-32, "drums build"], [-8, "breath before the drop"], [0, "drop 1"], [32, "drop 1, second half"],
  [64, "breakdown"], [96, "second verse"], [128, "claps build"], [160, "full build"], [188, "fill"], [196, "drop 2"], [256, "drop 2, new lead"], [320, "last chorus"], [352, "last chord and tail"],
].map(([beat, name]) => ({ beat, time: +at(beat).toFixed(3), name }));

// What each video plays: one run of the song, [from, to) in track beats, from the start of one bar to the start of another. Films that are posted after each other start far apart.
const edits = {
  main: [[188, 348]],
  "short-01-flagship": [[0, 80]],
  "short-02-by-hand": [[196, 280]],
  "short-03-switch": [[96, 192]],
  "short-04-payouts": [[-32, 52]],
  "short-05-start-free": [[256, 340]],
  "short-06-four-steps": [[128, 220]],
  "short-07-order-waits": [[160, 236]],
  "short-08-username": [[32, 108]],
  "short-09-themes": [[208, 284]],
  "short-10-network": [[224, 312]],
  "short-11-payments": [[112, 192]],
  "short-12-supporters": [[272, 352]],
  "short-13-weekend-sale": [[16, 112]],
  "short-14-reward": [[140, 232]],
  "short-15-refund": [[-64, 32]],
  "short-16-thirty-days": [[264, 352]],
};
for (const [name, runs] of Object.entries(edits)) {
  if (runs.length !== 1) throw new Error(`${name} plays ${runs.length} pieces of the song, it has to be one`);
  const [[from, to]] = runs;
  if (from % 4 || to % 4) throw new Error(`${name} does not start and end on a bar`);
}
// The order they are posted in. Neighbours start at least eight bars apart.
const ORDER = ["main", ...["01", "02", "06", "04", "05", "03", "07", "08", "10", "15", "16", "09", "11", "12", "13", "14"].map((n) => Object.keys(edits).find((k) => k.startsWith(`short-${n}`)))];
for (const [i, name] of ORDER.slice(1).entries()) if (Math.abs(edits[name][0][0] - edits[ORDER[i]][0][0]) < 32) throw new Error(`${ORDER[i]} and ${name} start too close to each other`);
const shorts = Object.entries(edits).filter(([n]) => n !== "main");
let worst = [0, ""];
for (const [i, [a, x1]] of shorts.entries())
  for (const [b, x2] of shorts.slice(i + 1)) {
    const same = x1.flatMap((p) => x2.map((q) => Math.max(0, Math.min(p[1], q[1]) - Math.max(p[0], q[0])))).reduce((s, v) => s + v, 0) * BEAT;
    if (same > worst[0]) worst = [same, `${a} and ${b}`];
  }
console.log(`Most music shared by two shorts: ${worst[0].toFixed(2)} s, ${worst[1]}`);
// How alike the openings sound: pitch of the first 16 beats, bar against bar.
const names = Object.keys(edits);
const barAt = (beat) => bars.findLast((x) => x.beat <= beat) ?? bars[0];
for (const [i, a] of names.entries())
  for (const b of names.slice(i + 1)) {
    const s = mean([0, 4, 8, 12].map((k) => alike(barAt(edits[a][0][0] + k), barAt(edits[b][0][0] + k))));
    if (s > 0.75) console.log(`Openings alike: ${a} and ${b} ${s.toFixed(2)}`);
  }
writeFileSync("src/film/beats.json", JSON.stringify({ bpm: BPM, drop: DROP, duration: +duration.toFixed(3), sections, edits, beats: beats.map((b) => ({ beat: b.beat, time: +at(b.beat).toFixed(3), hit: +(b.hit / top).toFixed(2) })), bars: bars.map(({ v, ...b }) => b) }, null, 1));
