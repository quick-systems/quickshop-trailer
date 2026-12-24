// The film's sounds, all synthesised here. Tonal ones sit on F sharp, the root of the track, with its second and fifth, so they fit major and minor bars alike.
// Each voice gets a generator of its own (r) and returns { L, R, hall, room, lead }: hall and room are how much goes into each reverb,
// lead is the time in seconds from the start of the sound to the moment that belongs on the cue.
import { clamp, drive, env, filter, gain, layer, noise, osc, peak, reverse, saw, shape } from "./dsp.mjs";

const NOTE = { "F#1": 46.25, "C#2": 69.3, "F#2": 92.5, "C#3": 138.59, "F#3": 185, "G#3": 207.65, "C#4": 277.18, "F#4": 369.99, "G#4": 415.3, "C#5": 554.37, "F#5": 739.99, "G#5": 830.61, "C#6": 1108.73, "F#6": 1479.98, "C#7": 2217.46 };
const mono = (x, more = {}) => ({ L: x, R: x, hall: 0, room: 0, lead: 0, ...more });
const vary = (r, by) => 1 + (r() * 2 - 1) * by;

// Weight below everything: a sine that falls onto the root and rings out.
const low = (sec, from, to, fall, decay) => drive(osc(sec, (t) => to + (from - to) * Math.exp(-t / fall), (t) => env(t, 0.003, decay) * clamp((sec - t) / 0.2)), 1.6);
// The part of a hit that a phone can play: a short knock over an octave above the root, driven until it growls.
const knock = (r, hz, decay) => drive(osc(decay * 7, (t) => hz * (1 + 1.4 * Math.exp(-t / 0.012)), (t) => env(t, 0.0012, decay)), 4.5);
// The skin of a hit: a few milliseconds of bright noise.
const crack = (r, hz, decay) => shape(filter(noise(0.12, r), "band", hz, 0.8), (t) => env(t, 0.0004, decay));
const air = (sec, r, from, to, fall, decay) => shape(filter(noise(sec, r), "band", (t) => to + (from - to) * Math.exp(-t / fall), 0.6), (t) => env(t, 0.002, decay));

// Bars of glass and metal: partials slightly off the harmonic row, each dying at its own pace, a little apart in the two ears.
const bell = (r, hz, sec, bright = 1) => {
  const parts = [[1, 1, 1], [2.003, 0.42 * bright, 0.6], [3.01, 0.2 * bright, 0.36], [4.17, 0.13 * bright, 0.22], [5.43, 0.08 * bright, 0.14], [0.5, 0.1, 0.8]];
  return [-1, 1].map((side) => layer(...parts.map(([m, g, d]) => [osc(sec, () => hz * m * (1 + side * 0.0009 * m), (t) => g * env(t, 0.0015, (sec / 4.6) * d), r())])));
};
const chord = (r, notes, bright = 1) => {
  const parts = notes.map(([name, at, g, sec]) => [bell(r, NOTE[name] * vary(r, 0.0006), sec, bright), at, g]);
  return [0, 1].map((c) => layer(...parts.map(([x, at, g], i) => [x[c], at, g * (1 + (c ? 1 : -1) * 0.22 * (i % 2 ? 1 : -1))])));
};

export const VOICES = {
  // Big reveals: sub, chest, crack and debris, with a long dark tail.
  impact: (r) => {
    const body = layer(
      [low(1.9, 150 * vary(r, 0.06), NOTE["F#1"], 0.045, 0.42), 0, 1],
      [filter(knock(r, NOTE["F#3"] * vary(r, 0.03), 0.075), "low", 1500), 0, 0.62],
      [crack(r, 2600 * vary(r, 0.15), 0.011), 0, 1.3],
    );
    const side = () => layer([body, 0, 1], [air(1.1, r, 4200, 420, 0.1, 0.17), 0.002, 0.95]);
    return { L: side(), R: side(), hall: 0.34, room: 0.2, lead: 0.002 };
  },
  // Type and panels that land.
  thud: (r) => {
    const x = layer([low(0.6, 170 * vary(r, 0.12), [NOTE["F#1"], NOTE["C#2"] * 0.75, 58][Math.floor(r() * 3)], 0.022, 0.1 * vary(r, 0.15)), 0, 0.8], [filter(knock(r, 165 * vary(r, 0.14), 0.04 * vary(r, 0.2)), "low", 1200), 0, 0.6], [crack(r, 1900 * vary(r, 0.3), 0.009), 0, 1.1], [air(0.3, r, 2200 * vary(r, 0.3), 260, 0.03, 0.05), 0, 0.6]);
    return mono(x, { room: 0.34, hall: 0.07, lead: 0.002 });
  },
  // Weight without a crack, for things that settle.
  sub: (r) => mono(low(1.5, 95 * vary(r, 0.05), NOTE["F#1"], 0.09, 0.36), { hall: 0.1, lead: 0.004 }),
  // Tension: noise that opens, a tone that climbs an octave, a tremolo that hurries. Stops dead on its cue.
  riser: (r, { sec }) => {
    const p = (t) => clamp(t / sec);
    const loud = (t) => p(t) ** 2.4 * clamp((sec - t) / 0.012);
    const beatAt = (t) => 0.62 + 0.38 * Math.sin(2 * Math.PI * (5 * t + (9 * t * t) / sec));
    const side = (d) =>
      layer(
        [shape(filter(noise(sec, r), "band", (t) => 350 * 22 ** p(t), 0.9), (t) => loud(t) * beatAt(t)), 0, 0.7],
        [filter(layer(...["F#3", "C#4"].flatMap((n) => [0.994, 1.006].map((k) => [saw(sec, (t) => NOTE[n] * 2 ** (p(t) ** 1.6) * (k + d), (t) => loud(t), r())]))), "low", (t) => 300 + 5200 * p(t) ** 2, 0.9), 0, 0.16],
        [osc(sec, (t) => NOTE["F#1"] * (1 + p(t)), (t) => 0.5 * loud(t)), 0, 0.6],
      );
    return { L: side(-0.0015), R: side(0.0015), hall: 0.2, room: 0, lead: sec };
  },
  // A reverb tail played backwards: it breathes in and is gone at the cue.
  swell: (r, { sec }) => {
    const [L, R] = [0, 1].map(() => {
      const tail = layer([shape(filter(noise(sec, r), "band", (t) => 5200 * Math.exp((-2.6 * t) / sec) + 260, 0.6), (t) => Math.exp((-4.2 * t) / sec)), 0, 0.8], ...["F#4", "C#5", "G#5"].map((n) => [osc(sec, () => NOTE[n] * vary(r, 0.003), (t) => Math.exp((-5 * t) / sec), r()), 0, 0.12]));
      return shape(reverse(tail), (t) => clamp((sec - t) / 0.006));
    });
    return { L, R, hall: 0.12, room: 0, lead: sec };
  },
  // Moving air. Loudness, colour and place follow the measured speed of the thing on screen.
  whoosh: (r, { sec, speed = (p) => Math.sin(Math.PI * p) }) => {
    const v = (t) => speed(clamp(t / sec));
    const tone = 1.2 * vary(r, 0.18);
    const side = () =>
      layer(
        [shape(filter(noise(sec, r), "band", (t) => (260 + 2300 * v(t) ** 1.3) * tone, 1.1), (t) => v(t) ** 1.15), 0, 1],
        [shape(filter(noise(sec, r), "low", (t) => 110 + 190 * v(t), 0.9), (t) => v(t) ** 1.4), 0, 1.5],
        [shape(filter(noise(sec, r), "high", 5200 * vary(r, 0.12), 0.7), (t) => v(t) ** 2.6), 0, 0.17],
      );
    const fade = (x) => shape(x, (t) => Math.sin((Math.PI / 2) * clamp(t / (0.3 * sec))) ** 2 * clamp((sec - t) / (0.2 * sec)));
    return { L: fade(side()), R: fade(side()), hall: 0.1, room: 0.12, lead: 0 };
  },
  // Light running over glass.
  sweep: (r, { sec }) => {
    const p = (t) => clamp(t / sec);
    const glow = (t) => Math.sin(Math.PI * p(t)) ** 1.6;
    const side = (d) => layer([shape(filter(noise(sec, r), "band", (t) => 3200 + 6200 * p(t) + d, 5), glow), 0, 0.8], ...["F#6", "C#7"].map((n, i) => [osc(sec, () => NOTE[n] * (1 + d * 1e-6), (t) => glow(t) * (0.6 + 0.4 * Math.sin(2 * Math.PI * (7 + i * 2) * t)), r()), 0, 0.1]));
    return { L: side(-180), R: side(180), hall: 0.5, room: 0, lead: 0 };
  },
  // Mouse button down and up.
  click: (r) => {
    const k = vary(r, 0.07);
    const x = layer(
      [crack(r, 3900 * k, 0.0032), 0, 1],
      [osc(0.05, () => 1750 * k, (t) => env(t, 0.0004, 0.004)), 0, 0.5],
      [osc(0.07, () => 230 * k, (t) => env(t, 0.0008, 0.011)), 0, 0.55],
      [crack(r, 5100 * k, 0.0026), 0.074, 0.5],
      [osc(0.04, () => 2300 * k, (t) => env(t, 0.0004, 0.003)), 0.074, 0.25],
    );
    return mono(x, { room: 0.26, lead: 0.001 });
  },
  // One key of a keyboard: the cap, the bottom of its travel, a trace of spring. No two alike.
  key: (r) => {
    const k = vary(r, 0.2);
    const x = layer([crack(r, 3000 * k, 0.0028 * vary(r, 0.3)), 0, 0.6 * vary(r, 0.3)], [osc(0.05, () => 310 * k, (t) => env(t, 0.0006, 0.008)), 0.004, 0.7], [crack(r, 1250 * k, 0.006), 0.004, 0.7], [osc(0.05, () => 4100 * k, (t) => env(t, 0.0005, 0.005)), 0.002, 0.06]);
    return mono(x, { room: 0.2, lead: 0.004 });
  },
  enter: (r) => {
    const x = layer([crack(r, 2300, 0.005), 0, 0.8], [osc(0.12, () => 165, (t) => env(t, 0.0008, 0.02)), 0.003, 1], [crack(r, 800, 0.012), 0.003, 0.9], [crack(r, 3400, 0.003), 0.085, 0.35]);
    return mono(x, { room: 0.32, lead: 0.003 });
  },
  // A notch while a list runs past.
  tick: (r) => mono(layer([osc(0.03, () => 2100 * vary(r, 0.05), (t) => env(t, 0.0004, 0.0035)), 0, 0.6], [crack(r, 5600, 0.0016), 0, 0.5]), { room: 0.16, lead: 0.001 }),
  // A switch: it snaps over and answers one step higher.
  toggle: (r) => {
    const x = layer([crack(r, 2700, 0.003), 0, 0.7], [osc(0.09, () => NOTE["F#5"], (t) => env(t, 0.001, 0.016)), 0, 0.5], [crack(r, 3600, 0.003), 0.055, 0.8], [osc(0.14, () => NOTE["C#6"], (t) => env(t, 0.001, 0.028)), 0.055, 0.6]);
    return mono(x, { room: 0.3, lead: 0.055 });
  },
  // Small things that appear.
  pop: (r) => {
    const k = vary(r, 0.08);
    const x = layer([osc(0.16, (t) => k * (380 + 620 * (1 - Math.exp(-t / 0.018))), (t) => env(t, 0.002, 0.026)), 0, 1], [crack(r, 3200, 0.002), 0, 0.22], [osc(0.1, () => 190 * k, (t) => env(t, 0.001, 0.014)), 0, 0.5]);
    return mono(x, { room: 0.34, hall: 0.06, lead: 0.002 });
  },
  // Money has arrived: two bells a fifth apart.
  chime: (r) => {
    const [L, R] = chord(r, [["F#5", 0, 0.8, 1.3], ["C#6", 0.085, 1, 1.9], ["F#6", 0.085, 0.24, 1.2]]);
    return { L, R, hall: 0.3, room: 0.12, lead: 0.0015 };
  },
  // The rank: a run up over two octaves that opens into light.
  rankup: (r) => {
    const run = [["F#4", 0, 0.7, 1.1], ["C#5", 0.07, 0.75, 1.2], ["F#5", 0.14, 0.8, 1.4], ["G#5", 0.21, 0.8, 1.5], ["C#6", 0.28, 1, 2.4], ["F#5", 0.28, 0.5, 2.4], ["F#6", 0.28, 0.4, 1.8]];
    const [a, b] = chord(r, run, 1.25);
    const dust = Array.from({ length: 16 }, (_, i) => [bell(r, NOTE[["C#6", "F#6", "C#7"][Math.floor(r() * 3)]] * (r() < 0.4 ? 2 : 1), 0.4, 0.5), 0.3 + i * 0.05 * vary(r, 0.6), 0.1 * (1 - i / 20), r()]);
    const [L, R] = [a, b].map((x, c) => layer([x, 0, 1], ...dust.map(([y, at, g, p]) => [y[c], at, g * (c ? p : 1 - p) * 2])));
    return { L, R, hall: 0.42, room: 0.1, lead: 0.0015 };
  },
  // The beacon: a wide open fifth that swells and thins out, with air around it.
  beam: (r, { sec }) => {
    const loud = (t) => clamp(t / 0.05) * Math.exp((-3.2 * t) / sec) * clamp((sec - t) / 0.2);
    const side = (d) =>
      layer(
        [filter(layer(...["F#2", "F#3", "C#4", "F#4"].flatMap((n) => [1 - d, 1 + d * 1.7].map((k) => [saw(sec, () => NOTE[n] * k, loud, r())]))), "low", (t) => 420 + 2600 * Math.exp((-4 * t) / sec), 0.8), 0, 0.2],
        [shape(filter(noise(sec, r), "band", (t) => 1500 + 3500 * Math.exp((-3 * t) / sec), 0.7), loud), 0, 0.35],
      );
    return { L: side(0.0028), R: side(-0.0034), hall: 0.35, room: 0, lead: 0 };
  },
  // The name: root and fifth over soft weight.
  logo: (r) => {
    const [a, b] = chord(r, [["F#4", 0, 0.8, 2.2], ["C#5", 0.012, 0.7, 2.2], ["F#5", 0.024, 0.6, 2.4], ["G#5", 0.036, 0.35, 2], ["C#6", 0.05, 0.3, 1.8]], 0.7);
    const under = low(1.4, 110, NOTE["F#1"] * 2, 0.03, 0.3);
    return { L: layer([a, 0, 1], [under, 0, 0.9]), R: layer([b, 0, 1], [under, 0, 0.9]), hall: 0.4, room: 0.1, lead: 0.002 };
  },
};

// Peak of each sound in the mix, before the gain of its cue.
export const LEVEL = { impact: 0.8, thud: 0.5, sub: 0.45, riser: 0.55, swell: 0.3, whoosh: 0.42, sweep: 0.12, click: 0.42, key: 0.17, enter: 0.32, tick: 0.13, toggle: 0.3, pop: 0.26, chime: 0.34, rankup: 0.4, beam: 0.3, logo: 0.36 };
export const voice = (name, r, options) => {
  const v = VOICES[name](r, options);
  const k = LEVEL[name] / Math.max(peak(v.L), peak(v.R));
  return { ...v, L: gain(v.L, k), R: gain(v.R, k) };
};
