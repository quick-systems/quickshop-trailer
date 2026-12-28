// Reading check. Usage: node scripts/read.mjs <CompositionId ...>  (no ids: every film)
// Lists every text a viewer has to read, with its words, the time it needs and the time it stands sharp, whole and still.
// Needed: 1 s and 0.3 s for each word that is on screen while the text is, except for words that had all the time they need before the text came. Exits with 1 if a text falls short, is too small or is cut off.
import { bundle } from "@remotion/bundler";
import { getCompositions, renderFrames } from "@remotion/renderer";
import { mkdirSync, writeFileSync } from "fs";
import path from "path";
import { CHROME } from "./probe.mjs";
import { webpackFilm } from "./webpack-film.cjs";

const args = process.argv.slice(2);
const ids = args.filter((a) => !a.startsWith("--"));
const SMALLEST = 28;
// How far a text may move from one frame to the next, in px: a headline not at all, a page in the room as far as the slow camera carries it.
// The end card of a short stands six seconds, however much is on it.
const CARD = 5.9;
const STILL = { headline: 0.05, line: 0.05, ui: 0.5 };
const wordsIn = (text) => text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const serveUrl = process.env.BUNDLE ?? (await bundle({ entryPoint: path.resolve("src/index.ts"), webpackOverride: webpackFilm }));
const all = await getCompositions(serveUrl, CHROME);
let bad = 0;
mkdirSync("out/read", { recursive: true });
for (const composition of all.filter((c) => c.durationInFrames > 1 && (!ids.length || ids.includes(c.id)))) {
  const { id, durationInFrames: count, fps } = composition;
  const inputProps = { ...composition.props, take: { read: true } };
  const frames = [];
  await renderFrames({
    ...CHROME, serveUrl, composition: { ...composition, props: inputProps }, inputProps, imageFormat: "jpeg", jpegQuality: 1, scale: 0.1, outputDir: null, muted: true, concurrency: 2,
    onFrameBuffer: () => undefined, onStart: () => undefined, onFrameUpdate: () => undefined,
    onBrowserLog: ({ text, type }) => {
      if (text.startsWith("@read")) {
        const { f, words } = JSON.parse(text.slice(5));
        frames[f] = words;
      } else if (type === "error") console.log("browser:", text.slice(0, 300));
    },
  });
  // One run of a text: the same words, sharp and whole, moving no further than they may.
  const runs = [];
  let open = [];
  for (let f = 0; f < count; f++) {
    const next = [];
    for (const w of frames[f] ?? []) {
      if (w.clear < 0.93) continue;
      const before = open.find((r) => r.text === w.text && r.kind === w.kind && !next.includes(r) && Math.max(Math.abs(r.last.x - w.x), Math.abs(r.last.y - w.y), Math.abs(r.last.x + r.last.w - w.x - w.w), Math.abs(r.last.y + r.last.h - w.y - w.h)) <= STILL[w.kind]);
      if (before) {
        Object.assign(before, { to: f, last: w, px: Math.min(before.px, w.px), cut: before.cut || w.cut });
        next.push(before);
      } else {
        const run = { text: w.text, kind: w.kind, from: f, to: f, first: w, last: w, px: w.px, cut: w.cut };
        runs.push(run);
        next.push(run);
      }
    }
    open = next;
  }
  // The longest run of every appearance counts; short ones before and after it are its way in and out.
  // On its way a text may stand still for a moment, where it turns: that is no appearance of its own.
  const best = [];
  // Letters that are typed and sums that count are read when they are done: a state that another text replaces at the same place within a few frames is none.
  // A frame or two that happen to be sharp in the middle of a change of scene are none either.
  const passing = (r) => r.to - r.from < 2 || r.to - r.from < 6 && runs.some((o) => o !== r && o.text !== r.text && o.kind === r.kind && o.from > r.to && o.from - r.to < 8 && Math.abs(o.first.y - r.last.y) < 60 && Math.min(Math.abs(o.first.x - r.last.x), Math.abs(o.first.x + o.first.w - r.last.x - r.last.w)) < 60);
  for (const r of runs.filter((r) => !passing(r)).filter((r) => r.to - r.from >= 6 || !runs.some((o) => o.text === r.text && o.kind === r.kind && o.to - o.from >= 30 && Math.min(Math.abs(o.from - r.to), Math.abs(r.from - o.to)) < 60))) {
    const same = best.find((b) => b.text === r.text && b.kind === r.kind && r.from - b.to < 20);
    if (!same) best.push(r);
    else if (r.to - r.from > same.to - same.from) best[best.indexOf(same)] = r;
  }
  // Whether a text was read before a frame: it stood for as long as it and everything that came no later than it takes.
  const count_ = (list) => list.reduce((n, b) => n + wordsIn(b.text), 0);
  const readBy = (b, f) => f - b.from >= fps * (1 + 0.3 * count_(best.filter((o) => o.from <= b.from && o.to >= b.from)));
  const rows = best.map((r) => {
    // New words come one after the other: what counts is the fullest frame.
    let together = 0;
    for (let f = r.from; f <= r.to; f++) together = Math.max(together, count_(best.filter((b) => b.from <= f && b.to >= f && (b === r || !readBy(b, r.from)))));
    const card = id.startsWith("short-") && r.to === count - 1;
    const need = card ? CARD : 1 + 0.3 * together;
    const has = (r.to - r.from + 1) / fps;
    const fault = [has < need && "SHORT", r.px < SMALLEST && "SMALL", r.cut && "CUT"].filter(Boolean).join(" ");
    return { from: (r.from / fps).toFixed(2), kind: r.kind, text: r.text, words: wordsIn(r.text), together, need: need.toFixed(2), has: has.toFixed(2), px: Math.round(r.px), fault };
  });
  const faults = rows.filter((r) => r.fault).length;
  bad += faults;
  console.log(`\n${id}: ${(count / fps).toFixed(1)} s, ${rows.length} texts, ${faults ? `${faults} FAIL` : "all pass"}`);
  for (const r of rows) console.log(`${r.fault ? "x" : " "} ${r.from.padStart(5)} ${r.kind.padEnd(8)} words ${String(r.words).padStart(2)} of ${String(r.together).padStart(2)}  needs ${r.need} has ${r.has.padStart(5)}  ${String(r.px).padStart(3)} px  ${r.text} ${r.fault}`);
  writeFileSync(`out/read/${id}.json`, JSON.stringify(rows, null, 1));
}
process.exit(bad ? 1 : 0);
