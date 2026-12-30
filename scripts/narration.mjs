// What the narrator says is in src/film/narration.json, each line with the beat of the story it starts on. Their takes are not part of the repository:
// they belong into public/voice as <film>-<n>.mp3, counted from 1, with both trailers under `main`.
// Usage: node scripts/narration.mjs measures the takes and writes their lengths to src/film/generated/narration.json. The films wait for them, so render after it.
import { execFileSync } from "child_process";
import { existsSync, readFileSync, writeFileSync } from "fs";
import { pathToFileURL } from "url";

const LINES = "src/film/narration.json";
const LENGTHS = "src/film/generated/narration.json";
const read = (file) => JSON.parse(readFileSync(file, "utf8"));
const nameOf = (id) => (id.startsWith("main") ? "main" : id);
export const fileOf = (id, i) => `public/voice/${nameOf(id)}-${i + 1}.mp3`;
export const linesOf = () => Object.entries(read(LINES)).flatMap(([id, list]) => list.map(([, text], i) => ({ id, i, text, file: fileOf(id, i) })));

export const measure = () => {
  const known = existsSync(LENGTHS) ? read(LENGTHS) : {};
  const out = {};
  for (const { id, i, text, file } of linesOf()) {
    if (!existsSync(file)) continue;
    const seconds = Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file], { encoding: "utf8" }));
    (out[id] ??= [])[i] = { text, seconds: +seconds.toFixed(3) };
  }
  for (const id of Object.keys(out)) if (out[id].length !== read(LINES)[id].length || out[id].includes(undefined)) throw new Error(`${id}: some lines are not recorded`);
  writeFileSync(LENGTHS, JSON.stringify({ ...known, ...out }, null, 1) + "\n");
  return out;
};
// The takes of a film for the mix, or none if one of them is missing or belongs to another text.
export const takesOf = (id, lines) => {
  const known = read(LENGTHS)[nameOf(id)] ?? [];
  const takes = lines.map((l, i) => ({ at: l.at, file: fileOf(id, i), seconds: known[i]?.text === l.text ? known[i].seconds : 0 }));
  return takes.every((t) => t.seconds && existsSync(t.file)) ? takes : [];
};
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const out = measure();
  console.log(Object.entries(out).map(([id, l]) => `${id}: ${l.length} lines, ${l.reduce((a, t) => a + t.seconds, 0).toFixed(1)} s`).join("\n") || "No takes in public/voice");
}
