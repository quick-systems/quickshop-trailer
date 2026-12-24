// Builds everything the film takes from the product repositories, read-only:
//   src/film/generated/site.css      the site's own stylesheets, compiled by the site's own Tailwind
//   src/film/generated/themes.json   every published theme (definition and css)
//   public/site/*                    the site's demo pictures, logo and player heads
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
mkdirSync(path.join(pub, "heads"), { recursive: true });
copyFileSync(path.join(site, "public/logo.png"), path.join(pub, "logo.png"));
for (const f of readdirSync(path.join(site, "public/demo/items"))) copyFileSync(path.join(site, "public/demo/items", f), path.join(pub, "items", f));
for (const name of ["Alex"]) {
  const file = path.join(pub, "heads", `${name}.png`);
  if (existsSync(file)) continue;
  const res = await fetch(`https://mc-heads.net/avatar/${name}/128`);
  if (res.ok) writeFileSync(file, Buffer.from(await res.arrayBuffer()));
}

// The other people of the demo store have faces drawn here: eight by eight pixels, one letter each.
const FACES = {
  Steve: { colours: { h: "3b2616", H: "4a311d", s: "b98a6b", S: "a87a5c", w: "ffffff", e: "4c3d92", m: "8a5a42", b: "5b3a26" }, rows: ["hhHhhhHh", "hHhhhHhh", "hsssssSh", "ssssssss", "swessews", "SssmmssS", "ssbSSbss", "ssbbbbss"] },
  Herobrine: { colours: { h: "2a1b10", H: "382516", s: "a97c60", S: "986c52", w: "ffffff", e: "ffffff", m: "7c4f3a", b: "4d3020" }, rows: ["hhHhhhHh", "hHhhhHhh", "hsssssSh", "ssssssss", "swessews", "SssmmssS", "ssbSSbss", "ssbbbbss"] },
  Kai: { colours: { h: "d8a24a", H: "c08a36", s: "e9b98f", S: "d9a478", w: "ffffff", e: "2f6fb0", m: "a8644a" }, rows: ["hhHhhHhh", "hHhhhhHh", "hhhHhhhh", "hsssshhh", "swesseWs", "sssSSsss", "ssmmmmss", "sSssssSs"] },
  Zuri: { colours: { h: "3a1f1a", H: "52302a", s: "8a5638", S: "774a30", w: "ffffff", e: "3f8f4f", m: "5c2f24" }, rows: ["hHhhhhHh", "hhhHHhhh", "hhsssshh", "hssssssh", "hwesseWh", "hssSSssh", "Hssmmssh", "hhssssHh"] },
};
for (const [name, { colours, rows }] of Object.entries(FACES)) {
  const pixels = Buffer.from([...rows.join("")].flatMap((c) => [...Buffer.from(colours[c] ?? colours[c.toLowerCase()], "hex")]));
  execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "8x8", "-i", "-", "-vf", "scale=128:128:flags=neighbor", "-frames:v", "1", path.join(pub, "heads", `${name}.png`)], { input: pixels });
}
console.log(`site.css ${(readFileSync(path.join(out, "site.css")).length / 1024).toFixed(0)} KB, ${Object.keys(themes).length} themes`);
