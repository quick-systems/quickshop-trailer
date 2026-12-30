// What the narrator says, as subtitles. Usage: node scripts/captions.mjs [CompositionId ...] writes out/final/<id>.srt for each film.
import { mkdirSync, writeFileSync } from "fs";
import { open, secondsOf } from "./films.mjs";

const time = (s) => {
  const ms = Math.round(s * 1000);
  const two = (n) => String(n).padStart(2, "0");
  return `${two(Math.floor(ms / 3600000))}:${two(Math.floor(ms / 60000) % 60)}:${two(Math.floor(ms / 1000) % 60)},${String(ms % 1000).padStart(3, "0")}`;
};
mkdirSync("out/final", { recursive: true });
for (const { id, props } of (await open(process.argv.slice(2))).films) {
  const { lines, beats } = props.sheet;
  // A line stays a little longer than it is spoken, but never into the next one.
  const rows = lines.map((l, i) => {
    const from = secondsOf(l.at);
    const next = secondsOf(lines[i + 1]?.at ?? beats) - 0.05;
    return `${i + 1}\n${time(from)} --> ${time(Math.min(next, from + Math.max(1, secondsOf(l.long) + 0.4)))}\n${l.text}\n`;
  });
  writeFileSync(`out/final/${id}.srt`, rows.join("\n"));
  console.log(id, rows.length, "lines");
}
