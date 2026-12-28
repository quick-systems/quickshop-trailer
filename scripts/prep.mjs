// Builds everything the film takes from the product repositories, read-only:
//   src/film/generated/site.css      the site's own stylesheets, compiled by the site's own Tailwind
//   src/film/generated/themes.json   every published theme (definition and css)
//   public/site/*                    the site's logo, and the pictures of the demo products, which are drawn here
// Viewport breakpoints become container queries, so a component lays itself out for the frame it is placed in.
import { execFileSync } from "child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "fs";
import { createRequire } from "module";
import path from "path";
import { toContainer } from "./container-css.cjs";

const root = path.resolve(import.meta.dirname, "..");
const site = path.resolve(root, "../quickshop");
const themesDir = path.resolve(root, "../quickshop-themes/themes");
const out = path.join(root, "src/film/generated");
mkdirSync(out, { recursive: true });

const require = createRequire(path.join(site, "package.json"));
const postcss = require("postcss");
const tailwind = require("@tailwindcss/postcss");

const read = (file) => readFileSync(path.join(site, file), "utf8");
const entry = `${read("src/app/globals.css")}\n${read("src/app/motion.css")}\n${read("src/components/home/home.css")}\n@source "${path.join(root, "src/film")}";`;
const { css } = await postcss([tailwind({ base: site, optimize: false })]).process(entry, { from: path.join(site, "src/app/globals.css") });

// Relative to site.css, so the file works in any checkout that has quickshop next to it.
const fonts = path.relative(out, path.join(site, "public/fonts"));
const dev = css
  .replace(/url\((["']?)\/fonts\//g, (_, q) => `url(${q}${fonts}/`)
  // Smooth scrolling and the reveal-on-scroll states belong to the live page, not to a rendered frame.
  .replace(/scroll-behavior:\s*smooth/g, "scroll-behavior: auto");
writeFileSync(path.join(out, "site.css"), toContainer(dev));

const themes = {};
for (const id of readdirSync(themesDir).sort()) {
  const file = path.join(themesDir, id, "theme.json");
  if (!existsSync(file)) continue;
  const style = path.join(themesDir, id, "style.css");
  const theme = JSON.parse(readFileSync(file, "utf8"));
  themes[id] = existsSync(style) ? { ...theme, customCss: readFileSync(style, "utf8") } : theme;
}
writeFileSync(path.join(out, "themes.json"), JSON.stringify(themes));

const pub = path.join(root, "public/site");
mkdirSync(path.join(pub, "items"), { recursive: true });
copyFileSync(path.join(site, "public/logo.png"), path.join(pub, "logo.png"));

// The pictures of the demo products are drawn here: sixteen by sixteen pixels, one letter each, a dot for nothing.
const ITEMS = {
  "vip-rank": {
    inks: { o: "0a3d22", G: "3fe08a", g: "1fb866", d: "0f8447", w: "ffffff" },
    rows: ["", "..oooooooooooo", "..oGGGGGggggdo", "..oGwGGGgggwdo", "..oGwwGGggwwdo", "..oGGwwGgwwddo", "..oGGGwwwwgddo", "..oGGGGwwggddo", "...oGGGGgggdo", "...oGGGGggddo", "....oGGGgddo", ".....oGGgdo", "......oGdo", ".......oo"],
  },
  "mvp-rank": {
    inks: { o: "2b0b5c", L: "d9bcff", w: "ffffff", l: "b27bff", v: "8b3fe8", d: "6a24c4", D: "4b159a" },
    rows: ["", "", "...oooooooooo", "..oLLwwllvvddo", ".oLLwwllllvvddo", "oLLLwllllllvdddo", "oooooooooooooooo", ".oLLlllvvvvddDo", "..oLLlllvvvdDo", "...oLLllvvdDo", "....oLllvdDo", ".....oLlvDo", "......oLDo", ".......oo"],
  },
  "legend-rank": {
    inks: { o: "5c2500", y: "ffe07a", Y: "ffb71f", d: "d17f00", r: "f0432a" },
    rows: ["", "", "o......oo......o", "yo....oyYo....oY", "yyo..oyyYYo..oYY", "yYyooyyyYYYooYYY", "yYYyyyyyYYYYYYYd", "yYrrYyyYYYYrrYdd", "yYrrYYrrrrYrrYdd", "yYYYYYrrrrYYYYdd", "oyyyyYYYYYYddddo", "oooooooooooooooo", "oYyyyyYYYYYddddo", "oooooooooooooooo"],
  },
  "particle-trail": {
    inks: { o: "6e1206", R: "f0432a", O: "ff8a2a", Y: "ffd042", W: "fff6d6" },
    rows: ["", ".......oo", "......oRo", "......oRRo", ".....oRRRo..o", "..o..oROORo.Ro", "..Ro.oROORRoRo", "..RRooROOORRRo", "..oRRROOYOORRo", "..oRROOYYYORRo", "..oRROYYYYOORo", "..oRROYWWYYORo", "...oROYWWWYRo", "....oRYWWYRo", ".....oooooo"],
  },
};
for (const [name, { inks, rows }] of Object.entries(ITEMS)) {
  const dots = Array.from({ length: 16 }, (_, y) => (rows[y] ?? "").padEnd(16, ".")).join("");
  if (dots.length !== 256) throw new Error(`${name} has a row that is too long`);
  const pixels = Buffer.from([...dots].flatMap((c) => (c === "." ? [0, 0, 0, 0] : [...Buffer.from(inks[c], "hex"), 255])));
  execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", "16x16", "-i", "-", "-vf", "pad=26:26:5:5:color=0x00000000,scale=208:208:flags=neighbor", "-frames:v", "1", path.join(pub, "items", `${name}.png`)], { input: pixels });
}
console.log(`site.css ${(readFileSync(path.join(out, "site.css")).length / 1024).toFixed(0)} KB, ${Object.keys(themes).length} themes`);
