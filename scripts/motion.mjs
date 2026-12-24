// Motion check. Usage: node scripts/motion.mjs file.mp4 [...]
// Each frame at 1/8 size in grey against the one before: a mean difference below 0.25 counts as near-still.
import { execFileSync } from "child_process";
import path from "path";

const LIMIT = 0.25;
for (const file of process.argv.slice(2)) {
  const [w, h, frames] = execFileSync("ffprobe", ["-v", "error", "-select_streams", "v", "-count_packets", "-show_entries", "stream=width,height,nb_read_packets", "-of", "csv=p=0", file], { encoding: "utf8" }).trim().split(",").map(Number);
  const W = Math.round(w / 8);
  const H = Math.round(h / 8);
  const raw = execFileSync("ffmpeg", ["-v", "error", "-i", file, "-vf", `scale=${W}:${H}:flags=area,format=gray`, "-f", "rawvideo", "-"], { maxBuffer: 1 << 30 });
  const size = W * H;
  const diff = [];
  const dark = [];
  for (let f = 0; f < raw.length / size; f++) {
    let d = 0;
    let bright = 0;
    for (let i = 0; i < size; i++) {
      const v = raw[f * size + i];
      if (v > 110) bright++;
      if (f) d += Math.abs(v - raw[(f - 1) * size + i]);
    }
    if (f) diff.push(d / size);
    // Without a bright letter or picture anywhere there is nothing to look at.
    if (bright / size < 0.002) dark.push(f);
  }
  const still = diff.map((d) => d < LIMIT);
  let run = 0;
  let best = [0, 0];
  still.forEach((s, i) => {
    run = s ? run + 1 : 0;
    if (run > best[0]) best = [run, i + 2 - run];
  });
  const share = (100 * still.filter(Boolean).length) / still.length;
  const median = [...diff].sort((a, b) => a - b)[diff.length >> 1];
  console.log(`${path.basename(file)}: ${frames} frames, near-still ${share.toFixed(1)}%, longest run ${best[0]} from frame ${best[1]}, median change ${median.toFixed(2)}, empty frames ${dark.length ? dark.join(",") : "none"}`);
}
