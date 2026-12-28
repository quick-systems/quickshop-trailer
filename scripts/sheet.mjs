// Frames of rendered films on one picture, with the second under each. Usage: node scripts/sheet.mjs <out.jpg> <file.mp4 ...> [--per 2] [--from 0] [--to 99] [--cols 8] [--cell 196]
// Every film starts on a row of its own with its number in front, in the order given.
import { execFileSync } from "child_process";
import path from "path";

const args = process.argv.slice(2);
const opt = (name, other) => (args.includes(`--${name}`) ? Number(args[args.indexOf(`--${name}`) + 1]) : other);
const [per, from, to, cols, cell] = [opt("per", 2), opt("from", 0), opt("to", 99), opt("cols", 8), opt("cell", 196)];
const out = args[0];
const films = args.slice(1).filter((a) => a.endsWith(".mp4"));
const run = (...a) => execFileSync("ffmpeg", ["-v", "error", "-y", ...a], { maxBuffer: 1 << 30 });
// Digits of 5 x 7 points, so no font is needed.
const DOTS = { 0: "01110100011001110101110011000101110", 1: "00100011000010000100001000010001110", 2: "01110100010000100110010001000011111", 3: "11110000010000101110000010000111110", 4: "00010001100101010010111110001000010", 5: "11111100001111000001000011000101110", 6: "00110010001000011110100011000101110", 7: "11111000010001000100010000100001000", 8: "01110100011000101110100011000101110", 9: "01110100011000101111000010001001100", ".": "00000000000000000000000000110001100", s: "00000000000111110000011100000111110", "#": "01010010101111101010111110101001010", " ": "0".repeat(35) };
const high = films[0].includes("16x9") ? Math.round((cell * 9) / 16) : Math.round((cell * 16) / 9);
const foot = 26;
const rows = films.map((file) => {
  const raw = run("-ss", String(from), "-t", String(to - from), "-i", file, "-vf", `select='isnan(prev_selected_t)+gt(floor(t*${per}+0.01)\\,floor(prev_selected_t*${per}+0.01))',scale=${cell - 6}:${high}:flags=lanczos`, "-fps_mode", "passthrough", "-f", "rawvideo", "-pix_fmt", "rgb24", "-");
  const size = (cell - 6) * high * 3;
  return Array.from({ length: Math.min(Math.floor(raw.length / size), Math.round((to - from) * per)) }, (_, i) => raw.subarray(i * size, (i + 1) * size));
});
const lines = rows.reduce((n, r) => n + Math.ceil(r.length / cols), 0);
const [W, H] = [cols * cell, lines * (high + foot)];
const page = Buffer.alloc(W * H * 3, 40);
const write = (words, x, y, k, ink) => {
  [...words].forEach((c, n) => [...DOTS[c]].forEach((on, i) => {
    if (on === "1") for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) page.set(ink, ((y + Math.floor(i / 5) * k + b) * W + x + n * 6 * k + (i % 5) * k + a) * 3);
  }));
};
let line = 0;
rows.forEach((frames, n) => {
  frames.forEach((f, i) => {
    const [x, y] = [(i % cols) * cell + 3, (line + Math.floor(i / cols)) * (high + foot)];
    for (let r = 0; r < high; r++) f.copy(page, ((y + r) * W + x) * 3, r * (cell - 6) * 3, (r + 1) * (cell - 6) * 3);
    if (films.length > 1) write(`#${n + 1}`, x + 2, y + high + 5, 2, [255, 200, 60]);
    write(`${(from + i / per).toFixed(per > 2 ? 2 : 1)}s`, x + (films.length > 1 ? 44 : 2), y + high + 5, 2, [255, 255, 255]);
  });
  line += Math.ceil(frames.length / cols);
});
execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", `${W}x${H}`, "-i", "-", "-q:v", "2", out], { input: page, maxBuffer: 1 << 30 });
console.log(`${path.basename(out)}: ${W}x${H}, ${films.length} films, ${rows.reduce((a, r) => a + r.length, 0)} frames`);
