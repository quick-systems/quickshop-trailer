// Reading check. Usage: node scripts/read.mjs [CompositionId ...]
// Headlines: at most 6 words, on screen for at least 1 s and 0.3 s a word, never longer than 6 s unchanged. Conditions and fees: at least 2.5 s.
// The narrator has finished a line before the next one starts.
// A short has at most 28 words to read before the card at the end; words on cards, the tagline and the legal line do not count.
// Sizes: lines and words on cards that the story needs at least 40 px, the legal line 30 px. Everything a viewer reads stands inside the safe area.
import { renderFrames } from "@remotion/renderer";
import { CHROME, frameOf, open, secondsOf } from "./films.mjs";

const { serveUrl, films } = await open(process.argv.slice(2));
const wordsIn = (rows) => rows.join(" ").split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
let bad = 0;
for (const composition of films) {
  const { id, props, width } = composition;
  const { sheet } = props;
  const faults = [];
  const short = id.startsWith("short-");
  const once = new Map();
  console.log(`\n${id}`);
  for (const s of sheet.says) {
    const words = wordsIn(s.rows);
    const head = s.kind !== "line";
    const has = (frameOf(Math.min(s.to, sheet.card)) - frameOf(Math.max(0, s.at))) / 30;
    const need = head ? 1 + 0.3 * words : 2.5;
    const wrong = [has < need - 0.017 && "SHORT", head && words > 6 && "WORDS", head && has > 6 && "LONG", (s.size ?? (head ? 124 : 44)) < 40 && "SMALL"].filter(Boolean);
    once.set(s.rows.join(" ").replace("*", ""), words);
    faults.push(...wrong);
    console.log(`${wrong.length ? "x" : " "} ${secondsOf(Math.max(0, s.at)).toFixed(2).padStart(5)} ${head ? "head" : "line"} ${words} words, needs ${need.toFixed(2)} has ${has.toFixed(2)}  ${s.rows.join(" ")} ${wrong.join(" ")}`);
  }
  const all = [...once.values()].reduce((a, b) => a + b, 0);
  if (short && all > 28) faults.push(`${all} words`);
  if (id.startsWith("short") && wordsIn(sheet.end.rows) > 5) faults.push("benefit line");
  sheet.lines.forEach((l, i) => {
    const rest = secondsOf((sheet.lines[i + 1]?.at ?? sheet.beats) - l.at - l.long);
    if (rest < 0.2) faults.push(`"${l.text}" ends ${rest.toFixed(2)} s before the next line`);
  });
  const card = secondsOf(sheet.beats - sheet.card);
  if (card < 4.5 || card > 6.5) faults.push(`card ${card.toFixed(2)} s`);
  // The sizes on the frame: the pages tell them without drawing the 3D world.
  const seen = [];
  const inputProps = { ...props, take: { read: true } };
  await renderFrames({
    ...CHROME, serveUrl, composition: { ...composition, props: inputProps }, inputProps, imageFormat: "jpeg", jpegQuality: 1, scale: 0.1, outputDir: null, muted: true, concurrency: 1, everyNthFrame: 2,
    onFrameBuffer: () => undefined, onStart: () => undefined, onFrameUpdate: () => undefined,
    onBrowserLog: ({ text, type }) => {
      if (text.startsWith("@ui")) seen.push(JSON.parse(text.slice(3)));
      else if (type === "error") console.log("browser:", text.slice(0, 300));
    },
  });
  const cards = new Map();
  const [L, R, T, B] = width === 1920 ? [90, 1830, 50, 1040] : [58, 942, 218, 1482];
  const out = new Set();
  for (const { f, list, stood } of seen) {
    if (f >= frameOf(sheet.card)) continue;
    for (const { card: n, px } of list) cards.set(n, [...(cards.get(n) ?? []), px]);
    for (const s of stood) if (s.l < L || s.r > R || s.t < T || s.b > B) out.add(`${s.text} (${Math.round(s.l)}-${Math.round(s.r)}, ${Math.round(s.t)}-${Math.round(s.b)})`);
  }
  for (const [n, sizes] of cards) {
    // As large as it is for a third of a second at its largest.
    const px = sizes.sort((a, b) => b - a)[Math.min(sizes.length - 1, 5)];
    if (px < 40) faults.push(`card ${n} ${px} px`);
  }
  if (out.size) faults.push(`outside: ${[...out].join(", ")}`);
  console.log(`  ${all} words, smallest words on cards ${[...cards.values()].map((s) => Math.round(s[Math.min(s.length - 1, 5)])).join(" ")} px, card ${card.toFixed(2)} s: ${faults.length ? `FAIL ${faults.join("; ")}` : "all pass"}`);
  bad += faults.length;
}
process.exit(bad ? 1 : 0);
