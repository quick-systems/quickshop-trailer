// Motion check. Usage: node scripts/motion.mjs [--end=51] [--list] file.mp4 [...]
// Each frame at 108 x 192 in grey against the one before: a mean difference below 0.6 of 255 counts as still. The card at the end is left out.
import { execFileSync } from "child_process";
import path from "path";

const LIMIT = 0.6;
const args = process.argv.slice(2);
const END = Number(args.find((a) => a.startsWith("--end="))?.slice(6) ?? 51);
export const changes = (file) => {
  const [w, h] = execFileSync("ffprobe", ["-v", "error", "-select_streams", "v", "-show_entries", "stream=width,height", "-of", "csv=p=0", file], { encoding: "utf8" }).trim().split(",").map(Number);
  const [W, H] = w > h ? [192, 108] : [108, 192];
  const raw = execFileSync("ffmpeg", ["-v", "error", "-i", file, "-vf", `scale=${W}:${H}:flags=area,format=gray`, "-f", "rawvideo", "-"], { maxBuffer: 1 << 30 });
  const size = W * H;
  const diff = [0];
  const empty = [];
  for (let f = 0; f < raw.length / size; f++) {
    let [d, bright] = [0, 0];
    for (let i = 0; i < size; i++) {
      const v = raw[f * size + i];
      if (v > 90) bright++;
      if (f) d += Math.abs(v - raw[(f - 1) * size + i]);
    }
    if (f) diff.push(d / size);
    // Without a bright letter or picture anywhere there is nothing to look at.
    if (bright < 25) empty.push(f);
  }
  return { diff, empty };
};
for (const file of args.filter((a) => !a.startsWith("--"))) {
  const { diff, empty } = changes(file);
  const until = diff.length - END;
  const runs = [];
  let [still, run] = [0, 0];
  for (let f = 1; f <= until; f++) {
    if (f < until && diff[f] < LIMIT) (run++, still++);
    else {
      if (run > 6) runs.push(`${f - run}-${f - 1}`);
      run = 0;
    }
  }
  const longest = Math.max(0, ...runs.map((r) => r.split("-").map(Number)).map(([a, b]) => b - a + 1));
  console.log(`${path.basename(file)}: ${(diff.length / 30).toFixed(2)} s, still ${((100 * still) / (until - 1)).toFixed(1)}%, longest ${(longest / 30).toFixed(2)} s, runs ${runs.join(" ") || "none"}, empty ${empty.join(",") || "none"}`);
  if (args.includes("--list")) for (let f = 0; f < diff.length; f += 15) console.log(String(f).padStart(4), diff.slice(f, f + 15).map((d) => d.toFixed(2).padStart(5)).join(" "));
}
