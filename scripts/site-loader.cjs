// Prepares a file of ../quickshop for the film, in memory only:
//   fetch(...)                        ->  a request that never answers, so nothing outside the frame decides a picture
//   src={logo.src}                    ->  the copy in public/site, since the site root is not served here
//   function Part()                   ->  exported, so a scene can place one card of a page on its own

module.exports = function (source) {
  const code = source
    .replace(/(?<![\w.])fetch\(/g, "filmFetch(")
    .replace(/src=\{logo\.src\}/g, "src={filmAsset(logo.src)}")
    .replace(/^function ([A-Z]\w*)\(/gm, "export function $1(");
  const names = [/filmFetch\(/.test(code) && "filmFetch"].filter(Boolean);
  if (/filmAsset\(/.test(code)) names.push("filmAsset");
  if (!names.length) return code;
  const line = `import { ${names.join(", ")} } from "@film/state";\n`;
  return /^\s*["']use client["'];?/.test(code) ? code.replace(/^\s*["']use client["'];?/, (d) => `${d}\n${line}`) : line + code;
};
