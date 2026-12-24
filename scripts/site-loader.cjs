// Prepares a file of ../quickshop for the film, in memory only:
//   const [x, setX] = useState(init)  ->  useFilmState("File", "x", init): a scene can set any state per frame
//   fetch(...)                        ->  a request that never answers, so nothing outside the frame decides a picture
//   src={logo.src}                    ->  the copy in public/site, since the site root is not served here
//   function Part()                   ->  exported, so a scene can place one card of a page on its own
const path = require("path");

module.exports = function (source) {
  const file = this.resourcePath;
  const base = path.basename(file).replace(/\.\w+$/, "");
  const scope = base === "page" ? path.basename(path.dirname(file)).replace(/^\[(.+)\]$/, "shop") : base;
  let code = source.replace(/const \[(\w+)(\s*,\s*\w+)?\]\s*=\s*useState\(/g, (_, name, set = "") => `const [${name}${set}] = useFilmState(${JSON.stringify(scope)}, ${JSON.stringify(name)}, `);
  const film = code !== source;
  code = code
    .replace(/(?<![\w.])fetch\(/g, "filmFetch(")
    .replace(/src=\{(`\/api\/avatar\/[^`]+`)\}/g, (_, url) => `src={filmAsset(${url.replace("/api/avatar/", "/heads/")})}`)
    .replace(/src=\{logo\.src\}/g, "src={filmAsset(logo.src)}")
    .replace(/^function ([A-Z]\w*)\(/gm, "export function $1(");
  const names = [film && "useFilmState", /filmFetch\(/.test(code) && "filmFetch"].filter(Boolean);
  if (/filmAsset\(/.test(code)) names.push("filmAsset");
  if (!names.length) return code;
  const line = `import { ${names.join(", ")} } from "@film/state";\n`;
  return /^\s*["']use client["'];?/.test(code) ? code.replace(/^\s*["']use client["'];?/, (d) => `${d}\n${line}`) : line + code;
};
