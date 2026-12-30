// Pace check of rendered films. Usage: node scripts/pace.mjs [CompositionId ...] [--no-stills]
// Reads the list of events of every film and its render in out/final, and tells how long it is, the longest time without an event, when the big moment starts and its result is there, and how many frames are calm.
// For every event it puts the frame 3 before and the one 6 after it side by side into out/pace/<id>.jpg: a change that cannot be named from those two is no event.
// `node scripts/pace.mjs file.mp4@6` only counts the calm frames of any film, without its last 6 seconds.
import { execFileSync } from "child_process";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "fs";
import path from "path";
import { frameOf, open, secondsOf } from "./films.mjs";

const args = process.argv.slice(2);
const names = args.filter((a) => !a.startsWith("--"));
const stills = !args.includes("--no-stills");
// Every change gets time to be looked at, and nothing waits for longer than the most.
const GAP = 3.2;
const MEAN = 1;
const CALM = 1.5;
const run = (...a) => execFileSync("ffmpeg", ["-v", "error", "-y", ...a], { maxBuffer: 1 << 30 });
const lengthOf = (file) => Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file], { encoding: "utf8" }));

// Grey pictures of 54 x 96 points, ten a second. A frame that differs from the one before by less than 1.5 of 255 is calm. The card at the end is left out.
export const calm = (file, until) => {
  const [W, H] = file.includes("16x9") ? [96, 54] : [54, 96];
  const raw = run("-i", file, "-vf", `fps=10,scale=${W}:${H}:flags=area,format=gray`, "-f", "rawvideo", "-");
  const size = W * H;
  const count = Math.min(Math.floor(raw.length / size), Math.floor(until * 10));
  let still = 0;
  for (let f = 1; f < count; f++) {
    let d = 0;
    for (let i = 0; i < size; i++) d += Math.abs(raw[f * size + i] - raw[(f - 1) * size + i]);
    if (d / size < CALM) still++;
  }
  return (100 * still) / (count - 1);
};
// How often the whole frame goes from dark to bright or back within one second, at most.
const flashes = (file) => {
  const raw = run("-i", file, "-vf", "scale=8:8:flags=area,format=gray", "-f", "rawvideo", "-");
  const light = Array.from({ length: raw.length / 64 }, (_, f) => raw.subarray(f * 64, f * 64 + 64).reduce((a, b) => a + b, 0) / 64);
  const turns = [];
  let last = light[0];
  let way = 0;
  light.forEach((v, f) => {
    if (Math.abs(v - last) > 26 && Math.sign(v - last) !== way) (turns.push(f), (way = Math.sign(v - last)));
    if (Math.sign(v - last) === way || !way) last = v;
  });
  return { most: Math.max(0, ...turns.map((f) => turns.filter((o) => o >= f && o < f + 30).length)), black: light.flatMap((v, f) => (v < 3 ? [f] : [])) };
};

const loose = names.filter((n) => n.includes(".mp4"));
for (const one of loose) {
  const [file, end = "0"] = one.split("@");
  const long = lengthOf(file);
  console.log(`${path.basename(file)}: ${long.toFixed(1)} s, calm ${calm(file, long - Number(end)).toFixed(1)}%`);
}
if (!names.length || loose.length < names.length) {
  const { films } = await open(names.filter((n) => !loose.includes(n)));
  mkdirSync("out/pace", { recursive: true });
  let bad = 0;
  const all = [];
  for (const { id, props: { sheet }, durationInFrames: count, width } of films) {
    const file = [`out/final/${id}.mp4`, `out/final/${id}-sfx-only.mp4`].find(existsSync);
    if (!file) {
      console.log(`${id}: no render`);
      continue;
    }
    const { events, card, freeze, wow, result } = sheet;
    const marks = [0, ...events.map((e) => e.b), card];
    const gaps = marks.slice(1).map((b, i) => {
      const held = freeze && marks[i] <= freeze[0] && b >= freeze[1] ? freeze[1] - freeze[0] : 0;
      return { at: marks[i], long: secondsOf(b - marks[i] - held) };
    });
    const longest = gaps.reduce((a, b) => (b.long > a.long ? b : a));
    const row = { id, length: +(count / 30).toFixed(1), events: events.length, gap: +longest.long.toFixed(2), mean: +(secondsOf(card) / (events.length + 1)).toFixed(2), gapAt: +secondsOf(longest.at).toFixed(1), wow: +secondsOf(wow).toFixed(1), result: +secondsOf(result).toFixed(1), calm: +calm(file, secondsOf(card)).toFixed(1), ...flashes(file) };
    const short = id.startsWith("short-");
    const faults = [
      longest.long > GAP + 0.005 && `gap ${row.gap} s at ${row.gapAt} s`,
      row.mean < MEAN && `only ${row.mean} s an event`,
      short && row.wow > 8 && "wow too late",
      short && row.result > 13 && "result too late",
      short && (row.length < 17 || row.length > 28) && "length",
      freeze && secondsOf(freeze[1] - freeze[0]) > 1.6 && "freeze too long",
      row.most > 3 && `${row.most} flashes in a second`,
      row.black.length && `black frames ${row.black.join(",")}`,
      Math.abs(lengthOf(file) - count / 30) > 0.1 && "render is older than the film",
    ].filter(Boolean);
    bad += faults.length;
    all.push(row);
    console.log(`${faults.length ? "x" : " "} ${id}: ${row.length} s, ${row.events} events, longest gap ${row.gap} s at ${row.gapAt} s, wow ${row.wow} s, result ${row.result} s, calm ${row.calm}%${row.calm > 35 ? " (warning)" : ""}, flashes ${row.most}${faults.length ? `  FAIL: ${faults.join("; ")}` : ""}`);
    if (!stills) continue;
    // The pairs: before and after, side by side, with the time under them.
    const wide = width === 1920;
    const [cell, cols] = wide ? [300, 3] : [170, 6];
    const frames = events.flatMap(({ b }) => [Math.max(0, frameOf(b) - 3), Math.min(count - 1, frameOf(b) + 6)]);
    const tmp = frames.map((f, i) => {
      const out = `out/pace/.${id}-${i}.jpg`;
      run("-ss", String(f / 30 + 0.001), "-i", file, "-frames:v", "1", "-vf", `scale=${cell}:-2,pad=iw+${i % 2 ? 14 : 2}:ih+14:0:0:0x444444`, "-q:v", "3", out);
      return out;
    });
    const n = cols * 2;
    run(...tmp.flatMap((t) => ["-i", t]), "-filter_complex", `${tmp.map((_, i) => `[${i}]`).join("")}xstack=inputs=${tmp.length}:fill=black:layout=${tmp.map((_, i) => `${Math.floor((i % n) / 2) * (2 * cell + 16) + (i % 2) * (cell + 2)}_${Math.floor(i / n) ? Array(Math.floor(i / n)).fill("h0").join("+") : 0}`).join("|")}`, "-q:v", "3", `out/pace/${id}.jpg`);
    tmp.forEach((t) => rmSync(t));
    writeFileSync(`out/pace/${id}.txt`, events.map((e, i) => `${i + 1}. ${secondsOf(e.b).toFixed(2)} s: ${e.what} -> ${e.learn}`).join("\n") + "\n");
  }
  if (all.length) writeFileSync("out/pace/all.json", JSON.stringify(all, null, 1));
  process.exitCode = bad ? 1 : 0;
}
