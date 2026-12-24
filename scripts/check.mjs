// Usage: node scripts/check.mjs <CompositionId> [from-to]
// Runs a film without taking pictures and lists panels that touch a headline, objects cut by the frame, and stretches where nothing moves.
import { bundle } from "@remotion/bundler";
import { selectComposition } from "@remotion/renderer";
import path from "path";
import { CHROME, momentsOf, probe } from "./probe.mjs";
import { takeSlot } from "./slots.mjs";
import { webpackFilm } from "./webpack-film.cjs";

const [id, range] = process.argv.slice(2);
await takeSlot();
const serveUrl = process.env.BUNDLE ?? (await bundle({ entryPoint: path.resolve("src/index.ts"), webpackOverride: webpackFilm }));
const composition = await selectComposition({ serveUrl, id, ...CHROME });
const { frames, cues } = await probe(serveUrl, composition, range ? range.split("-").map(Number) : null);
const seen = Object.values(frames);
const runs = [];
for (const { f, issues } of seen)
  for (const text of issues) {
    const last = runs.findLast((r) => r.text === text);
    if (last && last.to === f - 1) last.to = f;
    else runs.push({ text, from: f, to: f });
  }
for (const { text, from, to } of runs) console.log(`${from}-${to} ${text}`);
let still = 0;
for (const { f, move } of [...seen, { f: -1, move: 9 }]) {
  if (Math.abs(move) < 0.25) still++;
  else {
    if (still > 6) console.log(`still for ${still} frames before ${f}`);
    still = 0;
  }
}
console.log(`${seen.length} frames, ${momentsOf(seen).flat().length} moments, ${cues.length} cues`);
