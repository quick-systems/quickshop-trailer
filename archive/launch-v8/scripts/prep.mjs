// Builds everything the film takes from the product repositories, read-only:
//   src/film/generated/site.css      the site's own stylesheets, compiled by the site's own Tailwind
//   src/film/generated/themes.json   every published theme (definition and css)
//   public/site/*                    the site's demo pictures, logo and player heads
// Viewport breakpoints become container queries, so a component lays itself out for the frame it is placed in.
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
for (const name of ["Steve", "Alex", "Notch", "Herobrine", "Jeb_"]) {
  const file = path.join(pub, "heads", `${name}.png`);
  if (existsSync(file)) continue;
  const res = await fetch(`https://mc-heads.net/avatar/${name}/128`);
  if (res.ok) writeFileSync(file, Buffer.from(await res.arrayBuffer()));
}
console.log(`site.css ${(readFileSync(path.join(out, "site.css")).length / 1024).toFixed(0)} KB, ${Object.keys(themes).length} themes`);
