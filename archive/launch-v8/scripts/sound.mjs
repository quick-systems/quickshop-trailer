// Builds public/sound: one sample-accurate music edit per film and the interface sounds, all synthesised here.
// Usage: node scripts/sound.mjs
import { execFileSync } from "child_process";
import { mkdirSync, writeFileSync } from "fs";

const RATE = 48000;
const SONG = "public/ODESZA - Loyal.mp3";
const OUT = "public/sound";
// Beat 0 of the track is its first drop; the second one falls on beat 195.
const BEAT = 60 / 140.02;
const DROP = 48.085;

mkdirSync(OUT, { recursive: true });

const wav = (name, L, R = L) => {
  const n = L.length;
  const b = Buffer.alloc(44 + n * 4);
  b.write("RIFF", 0);
  b.writeUInt32LE(36 + n * 4, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(2, 22);
  b.writeUInt32LE(RATE, 24);
  b.writeUInt32LE(RATE * 4, 28);
  b.writeUInt16LE(4, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) {
    b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i])) * 32767), 44 + i * 4);
    b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i])) * 32767), 46 + i * 4);
  }
  writeFileSync(`${OUT}/${name}.wav`, b);
};

// ---------- Music ----------

const raw = execFileSync("ffmpeg", ["-v", "error", "-i", SONG, "-ac", "2", "-ar", String(RATE), "-f", "f32le", "-"], { maxBuffer: 1 << 30 });
const song = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4);

// start: the track beat under frame 0. cuts: [track beat to leave at, beats to jump over].
const EDITS = {
  main: { beats: 210, start: -64, cuts: [[12, 152], [260, 64]] },
  overview: { beats: 70, start: 157, cuts: [[204, 132]] },
  delivery: { beats: 70, start: 155, cuts: [[203, 136]] },
  switch: { beats: 70, start: 0, cuts: [[19, 291]] },
  setup: { beats: 70, start: 195, cuts: [[228, 96]] },
  short: { beats: 35, start: 195, cuts: [[212, 128]] },
};
const FADE = 0.09;
const LEVEL = 0.62;

for (const [name, { beats, start, cuts }] of Object.entries(EDITS)) {
  const total = Math.round((beats * 60 * RATE) / 140);
  const L = new Float32Array(total);
  const R = new Float32Array(total);
  const parts = [];
  let skipped = 0;
  let from = 0;
  for (const [at, jump] of [...cuts, [Infinity, 0]]) {
    const to = at === Infinity ? total : Math.round((at - skipped - start) * BEAT * RATE);
    parts.push({ from, to, source: Math.round((DROP + (start + skipped) * BEAT) * RATE) });
    skipped += jump;
    from = to;
  }
  const fade = Math.round(FADE * RATE);
  parts.forEach((p, i) => {
    const a = i ? p.from - fade : 0;
    const b = i < parts.length - 1 ? p.to : total;
    for (let n = a; n < b; n++) {
      const rise = i ? Math.min(1, (n - a) / fade) : Math.min(1, n / (0.012 * RATE));
      const fall = i < parts.length - 1 ? Math.min(1, (p.to - n) / fade) : Math.min(1, (total - n) / (0.9 * RATE));
      const g = LEVEL * Math.sin((rise * Math.PI) / 2) * Math.sin((fall * Math.PI) / 2);
      const s = (p.source + n) * 2;
      L[n] += (song[s] ?? 0) * g;
      R[n] += (song[s + 1] ?? 0) * g;
    }
  });
  wav(`music-${name}`, L, R);
}

// ---------- Interface sounds ----------

let seed = 7;
const noise = () => {
  seed = (seed * 16807) % 2147483647;
  return (seed / 2147483647) * 2 - 1;
};
const make = (sec, fn) => Float32Array.from({ length: Math.round(sec * RATE) }, (_, i) => fn(i / RATE));
const env = (t, attack, decay) => Math.min(1, t / attack) * Math.exp(-t / decay);
const tone = (t, f) => Math.sin(2 * Math.PI * f * t);
// One pole band: a low pass whose corner follows fc(t), minus a slower one.
const band = (sec, amp, fc) => {
  let a = 0;
  let b = 0;
  return make(sec, (t) => {
    const f = fc(t);
    const x = noise();
    a += (1 - Math.exp((-2 * Math.PI * f) / RATE)) * (x - a);
    b += (1 - Math.exp((-2 * Math.PI * f * 0.35) / RATE)) * (a - b);
    return (a - b) * amp(t);
  });
};
const sum = (...list) => {
  const o = new Float32Array(Math.max(...list.map((l) => l.length)));
  for (const l of list) l.forEach((v, i) => (o[i] += v));
  return o;
};
const at = (sec, x) => {
  const o = new Float32Array(Math.round(sec * RATE) + x.length);
  o.set(x, Math.round(sec * RATE));
  return o;
};
const bell = (f, len, gain) => make(len, (t) => gain * (env(t, 0.003, len * 0.22) * tone(t, f) + 0.35 * env(t, 0.002, len * 0.1) * tone(t, f * 2.01) + 0.12 * env(t, 0.001, len * 0.05) * tone(t, f * 3.98)));

const SFX = {
  click: sum(band(0.05, (t) => 2.6 * env(t, 0.0006, 0.006), () => 4200), make(0.07, (t) => 0.4 * env(t, 0.001, 0.014) * tone(t, 210)), at(0.055, band(0.04, (t) => 1.2 * env(t, 0.0006, 0.005), () => 5200))),
  key: sum(band(0.04, (t) => 1.6 * env(t, 0.0008, 0.007), () => 2600), make(0.04, (t) => 0.12 * env(t, 0.001, 0.01) * tone(t, 330))),
  tick: make(0.05, (t) => 0.3 * env(t, 0.0008, 0.009) * tone(t, 1850)),
  pop: make(0.14, (t) => 0.5 * env(t, 0.003, 0.03) * Math.sin(2 * Math.PI * (420 * t + 900 * t * t))),
  whoosh: band(0.5, (t) => 1.5 * Math.sin(Math.PI * Math.min(1, t / 0.5)) ** 2.4, (t) => 500 + 2600 * Math.sin(Math.PI * Math.min(1, t / 0.5))),
  chime: sum(bell(1046.5, 1.1, 0.3), at(0.07, bell(1568, 1.2, 0.26))),
  success: sum(bell(784, 1, 0.28), at(0.08, bell(1046.5, 1.1, 0.28)), at(0.16, bell(1568, 1.5, 0.3))),
  beam: sum(
    make(1.6, (t) => 0.85 * env(t, 0.004, 0.34) * Math.sin(2 * Math.PI * (44 * t + 5.5 * (1 - Math.exp(-t * 14))))),
    band(1.4, (t) => 1.5 * env(t, 0.004, 0.26), (t) => 700 + 5200 * Math.exp(-t * 5)),
    at(0.03, bell(523.25, 1.6, 0.16)),
    at(0.05, bell(1568, 1.7, 0.1)),
  ),
};
for (const [name, x] of Object.entries(SFX)) wav(name, x);
console.log(`${Object.keys(EDITS).length} music edits, ${Object.keys(SFX).length} sounds`);
