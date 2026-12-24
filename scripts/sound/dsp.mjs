// The parts every sound is built from. Signals are Float32Arrays at 48 kHz.
import { execFileSync } from "child_process";
import { writeFileSync } from "fs";

export const RATE = 48000;
const TAU = 2 * Math.PI;
export const db = (v) => 10 ** (v / 20);
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// Each cue gets its own generator, so repeats differ and every run is the same.
export const dice = (seed) => {
  let s = (seed * 2654435761 + 1013904223) >>> 0;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
};

export const make = (sec, fn) => Float32Array.from({ length: Math.max(1, Math.round(sec * RATE)) }, (_, i) => fn(i / RATE, i));
export const noise = (sec, r) => make(sec, () => r() * 2 - 1);
export const env = (t, attack, decay) => (t < attack ? t / attack : Math.exp(-(t - attack) / decay));

// A sine whose pitch follows hz(t).
export const osc = (sec, hz, amp, phase = 0) => {
  let p = phase;
  return make(sec, (t) => {
    p += hz(t) / RATE;
    return Math.sin(TAU * p) * amp(t);
  });
};
export const saw = (sec, hz, amp, phase = 0) => {
  let p = phase;
  return make(sec, (t) => {
    const step = hz(t) / RATE;
    p = (p + step) % 1;
    // PolyBLEP keeps the edge from aliasing.
    const edge = p < step ? 2 * (p / step) - (p / step) ** 2 - 1 : p > 1 - step ? ((p - 1) / step) ** 2 + 2 * ((p - 1) / step) + 1 : 0;
    return (2 * p - 1 - edge) * amp(t);
  });
};

// State variable filter whose corner may move: "low", "band" or "high".
export const filter = (x, kind, hz, q = 0.707) => {
  const at = typeof hz === "function" ? hz : () => hz;
  const y = new Float32Array(x.length);
  let a = 0;
  let b = 0;
  let g = 0;
  const k = 1 / q;
  for (let i = 0; i < x.length; i++) {
    if (i % 16 === 0) g = Math.tan((Math.PI * clamp(at(i / RATE), 15, RATE * 0.45)) / RATE);
    const a1 = 1 / (1 + g * (g + k));
    const v3 = x[i] - b;
    const v1 = a1 * a + g * a1 * v3;
    const v2 = b + g * a1 * a + g * g * a1 * v3;
    a = 2 * v1 - a;
    b = 2 * v2 - b;
    y[i] = kind === "low" ? v2 : kind === "band" ? v1 * k : x[i] - k * v1 - v2;
  }
  return y;
};
export const shape = (x, fn) => x.map((v, i) => v * fn(i / RATE));
export const drive = (x, amount) => x.map((v) => Math.tanh(v * amount) / Math.tanh(amount));
export const gain = (x, g) => x.map((v) => v * g);
export const reverse = (x) => Float32Array.from(x).reverse();
export const peak = (x) => x.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
export const level = (x, to = 1) => gain(x, to / (peak(x) || 1));
export const layer = (...parts) => {
  const o = new Float32Array(Math.max(...parts.map(([x, at = 0]) => Math.round(at * RATE) + x.length)));
  for (const [x, at = 0, g = 1] of parts) {
    const n = Math.round(at * RATE);
    for (let i = 0; i < x.length; i++) o[n + i] += x[i] * g;
  }
  return o;
};

const fft = (re, im) => {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let size = 2; size <= n; size <<= 1) {
    const half = size >> 1;
    const cos = new Float64Array(half);
    const sin = new Float64Array(half);
    for (let k = 0; k < half; k++) {
      cos[k] = Math.cos((-TAU * k) / size);
      sin[k] = Math.sin((-TAU * k) / size);
    }
    for (let s = 0; s < n; s += size)
      for (let k = 0; k < half; k++) {
        const a = s + k;
        const b = a + half;
        const x = re[b] * cos[k] - im[b] * sin[k];
        const y = re[b] * sin[k] + im[b] * cos[k];
        re[b] = re[a] - x;
        im[b] = im[a] - y;
        re[a] += x;
        im[a] += y;
      }
  }
};
export const convolve = (x, ir) => {
  let n = 1;
  while (n < x.length + ir.length) n <<= 1;
  const [ar, ai, br, bi] = Array.from({ length: 4 }, () => new Float64Array(n));
  ar.set(x);
  br.set(ir);
  fft(ar, ai);
  fft(br, bi);
  for (let i = 0; i < n; i++) {
    const re = ar[i] * br[i] - ai[i] * bi[i];
    ai[i] = -(ar[i] * bi[i] + ai[i] * br[i]);
    ar[i] = re;
  }
  fft(ar, ai);
  return Float32Array.from({ length: x.length }, (_, i) => ar[i] / n);
};
// A room as decaying noise; its high end dies first.
export const room = (sec, bright, seed, gap = 0.012) => {
  const r = dice(seed);
  const raw = noise(sec, r);
  const dark = filter(raw, "low", (t) => bright * Math.exp((-3 * t) / sec) + 300);
  const y = shape(filter(dark, "high", 160), (t) => (t < gap ? 0 : Math.min(1, (t - gap) / 0.004) * Math.exp((-6.9 * (t - gap)) / sec)));
  return gain(y, 1 / Math.sqrt(y.reduce((s, v) => s + v * v, 0)));
};

export const wav = (file, L, R) => {
  const n = L.length;
  const b = Buffer.alloc(44 + n * 8);
  b.write("RIFF", 0);
  b.writeUInt32LE(36 + n * 8, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(3, 20);
  b.writeUInt16LE(2, 22);
  b.writeUInt32LE(RATE, 24);
  b.writeUInt32LE(RATE * 8, 28);
  b.writeUInt16LE(8, 32);
  b.writeUInt16LE(32, 34);
  b.write("data", 36);
  b.writeUInt32LE(n * 8, 40);
  for (let i = 0; i < n; i++) {
    b.writeFloatLE(L[i], 44 + i * 8);
    b.writeFloatLE(R[i], 48 + i * 8);
  }
  writeFileSync(file, b);
};
export const decode = (file, filters = "anull") => {
  const raw = execFileSync("ffmpeg", ["-v", "error", "-i", file, "-af", filters, "-ac", "2", "-ar", String(RATE), "-f", "f32le", "-"], { maxBuffer: 1 << 30 });
  const x = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
  return [0, 1].map((c) => Float32Array.from({ length: x.length / 2 }, (_, i) => x[i * 2 + c]));
};
