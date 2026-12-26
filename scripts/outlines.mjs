// Takes the letters the 3D words are made of out of the headline font. Usage: node scripts/outlines.mjs
// Writes src/film/gl/type.json: outlines of Geist SemiBold (SIL Open Font License) in the form three's FontLoader reads.
import { writeFileSync } from "fs";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789$€£%.,:;-+/!?&'_{}()[]>✓ ";
const css = await (await fetch("https://fonts.googleapis.com/css2?family=Geist:wght@600", { headers: { "User-Agent": "Mozilla/4.0" } })).text();
const v = new DataView(await (await fetch(/url\(([^)]+)\)/.exec(css)[1])).arrayBuffer());
const [u8, u16, i16, u32] = [(o) => v.getUint8(o), (o) => v.getUint16(o), (o) => v.getInt16(o), (o) => v.getUint32(o)];
const table = Object.fromEntries(Array.from({ length: u16(4) }, (_, i) => [String.fromCharCode(...[0, 1, 2, 3].map((k) => u8(12 + i * 16 + k))), u32(12 + i * 16 + 8)]));
const unit = u16(table.head + 18);
const long = i16(table.head + 50);
const metrics = u16(table.hhea + 34);
const place = (g) => table.glyf + (long ? u32(table.loca + 4 * g) : 2 * u16(table.loca + 2 * g));
const width = (g) => u16(table.hmtx + 4 * Math.min(g, metrics - 1));

const maps = Array.from({ length: u16(table.cmap + 2) }, (_, i) => table.cmap + u32(table.cmap + 4 + i * 8 + 4));
const four = maps.find((o) => u16(o) === 4);
const glyphOf = (code) => {
  const n = u16(four + 6);
  for (let i = 0; i < n; i += 2) {
    if (code > u16(four + 14 + i)) continue;
    const start = u16(four + 16 + n + i);
    if (code < start) return 0;
    const at = four + 16 + 3 * n + i;
    const delta = u16(four + 16 + 2 * n + i);
    const g = u16(at) ? u16(at + u16(at) + 2 * (code - start)) : code;
    return g ? (g + delta) & 0xffff : 0;
  }
  return 0;
};

const contoursOf = (g) => {
  let o = place(g);
  if (place(g + 1) === o) return [];
  const n = i16(o);
  o += 10;
  if (n < 0) {
    const all = [];
    for (let more = true; more; ) {
      const flags = u16(o);
      const part = u16(o + 2);
      const [dx, dy] = flags & 1 ? [i16(o + 4), i16(o + 6)] : [v.getInt8(o + 4), v.getInt8(o + 5)];
      o += flags & 1 ? 8 : 6;
      let m = [1, 0, 0, 1];
      const f = () => i16((o += 2) - 2) / 16384;
      if (flags & 8) m = ((s) => [s, 0, 0, s])(f());
      else if (flags & 64) m = [f(), 0, 0, f()];
      else if (flags & 128) m = [f(), f(), f(), f()];
      all.push(...contoursOf(part).map((c) => c.map((p) => ({ x: p.x * m[0] + p.y * m[2] + dx, y: p.x * m[1] + p.y * m[3] + dy, on: p.on }))));
      more = Boolean(flags & 32);
    }
    return all;
  }
  const ends = Array.from({ length: n }, (_, i) => u16(o + 2 * i));
  o += 2 * n;
  o += 2 + u16(o);
  const count = ends[n - 1] + 1;
  const flags = [];
  while (flags.length < count) {
    const f = u8(o++);
    flags.push(f);
    if (f & 8) for (let r = u8(o++); r > 0; r--) flags.push(f);
  }
  const axis = (short, same) => {
    let at = 0;
    return flags.map((f) => {
      if (f & short) at += f & same ? u8(o++) : -u8(o++);
      else if (!(f & same)) at += i16((o += 2) - 2);
      return at;
    });
  };
  const xs = axis(2, 16);
  const ys = axis(4, 32);
  return ends.map((end, i) => Array.from({ length: end - (i ? ends[i - 1] : -1) }, (_, k) => ((j) => ({ x: xs[j], y: ys[j], on: Boolean(flags[j] & 1) }))((i ? ends[i - 1] + 1 : 0) + k)));
};

// Two curve points in a row have a corner point half way between them.
const listOf = (points) => {
  const all = points.flatMap((p, i) => {
    const q = points[(i + 1) % points.length];
    return p.on || q.on ? [p] : [p, { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, on: true }];
  });
  const first = all.findIndex((p) => p.on);
  return [...all.slice(first), ...all.slice(0, first), all[first]];
};

// The type is drawn with lines that cross inside a corner. A browser fills that well and a solid letter does not, so a contour like that is made of short straight lines and the small loop at each crossing is cut off.
const straight = (list, STEPS = 10) => {
  const out = [];
  for (let i = 0; i < list.length - 1; i++) {
    if (!list[i].on) continue;
    out.push([list[i].x, list[i].y]);
    const [a, q, b] = [list[i], list[i + 1], list[i + 2]];
    if (!q.on) for (let n = 1; n < STEPS; n++) out.push(["x", "y"].map((k) => ((1 - n / STEPS) ** 2 * a[k] + 2 * (n / STEPS) * (1 - n / STEPS) * q[k] + (n / STEPS) ** 2 * b[k])));
  }
  return out;
};
const crossing = (p) => {
  for (let a = 0; a < p.length; a++)
    for (let b = a + 2; b < p.length; b++) {
      if ((b + 1) % p.length === a) continue;
      const [[x1, y1], [x2, y2], [x3, y3], [x4, y4]] = [p[a], p[a + 1], p[b], p[(b + 1) % p.length]];
      const d = (x2 - x1) * (y4 - y3) - (y2 - y1) * (x4 - x3);
      if (!d) continue;
      const u = ((x3 - x1) * (y4 - y3) - (y3 - y1) * (x4 - x3)) / d;
      const w = ((x3 - x1) * (y2 - y1) - (y3 - y1) * (x2 - x1)) / d;
      if (u >= 0 && u <= 1 && w >= 0 && w <= 1) return { a, b, at: [x1 + u * (x2 - x1), y1 + u * (y2 - y1)] };
    }
  return null;
};
const area = (p) => Math.abs(p.reduce((sum, [x, y], i) => sum + x * p[(i + 1) % p.length][1] - y * p[(i + 1) % p.length][0], 0) / 2);
const clean = (p) => {
  for (let hit = crossing(p); hit; hit = crossing(p)) {
    const inside = [hit.at, ...p.slice(hit.a + 1, hit.b + 1)];
    const rest = [...p.slice(0, hit.a + 1), hit.at, ...p.slice(hit.b + 1)];
    p = (area(inside) > area(rest) ? inside : rest).filter(([x, y], i, all) => Math.hypot(x - all[(i + 1) % all.length][0], y - all[(i + 1) % all.length][1]) > 0.5);
  }
  return p;
};

// The bar of a dollar sign is drawn over its S. Two such contours become the one that goes around both, with the holes that are left in it.
const inside = ([x, y], p) => p.reduce((on, [x1, y1], i) => {
  const [x2, y2] = p[(i + 1) % p.length];
  return y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1 ? !on : on;
}, false);
const cuts = (p, q) =>
  p.flatMap((a, i) => {
    const b = p[(i + 1) % p.length];
    const hits = q.flatMap((c, k) => {
      const e = q[(k + 1) % q.length];
      const d = (b[0] - a[0]) * (e[1] - c[1]) - (b[1] - a[1]) * (e[0] - c[0]);
      if (!d) return [];
      const u = ((c[0] - a[0]) * (e[1] - c[1]) - (c[1] - a[1]) * (e[0] - c[0])) / d;
      const w = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / d;
      return u > 0 && u < 1 && w >= 0 && w < 1 ? [u] : [];
    });
    return [a, ...hits.sort((m, n) => m - n).map((u) => [a[0] + u * (b[0] - a[0]), a[1] + u * (b[1] - a[1])])];
  });
const key = (p) => p.map((n) => n.toFixed(3)).join();
const around = (a, b) => {
  const [p, q] = [cuts(a, b), cuts(b, a)];
  if (p.length === a.length) return null;
  const next = new Map();
  for (const [mine, other] of [[p, b], [q, a]])
    mine.forEach((from, i) => {
      const to = mine[(i + 1) % mine.length];
      if (!inside([(from[0] + to[0]) / 2, (from[1] + to[1]) / 2], other)) next.set(key(from), [from, key(to)]);
    });
  const loops = [];
  while (next.size) {
    const loop = [];
    for (let at = next.keys().next().value; next.has(at); ) {
      const [point, to] = next.get(at);
      next.delete(at);
      loop.push(point);
      at = to;
    }
    loops.push(loop);
  }
  return loops;
};
const drawn = ([first, ...others]) => `m ${first.join(" ")} ${[...others, first].map((p) => `l ${p.join(" ")}`).join(" ")}`;
const merged = (contours) => {
  if (contours.length !== 2) return null;
  const [a, b] = contours.map((c) => straight(listOf(c), 28));
  return around(a, b)?.map(drawn).join(" ");
};

const outline = (points) => {
  const list = listOf(points);
  const lines = straight(list);
  if (crossing(lines)) {
    return drawn(clean(lines));
  }
  let out = `m ${list[0].x} ${list[0].y}`;
  for (let i = 1; i < list.length; i++) {
    if (list[i].on) out += ` l ${list[i].x} ${list[i].y}`;
    else out += ` q ${list[i + 1].x} ${list[i + 1].y} ${list[i].x} ${list[i++].y}`;
  }
  return out;
};

const glyphs = {};
for (const c of LETTERS) {
  const g = glyphOf(c.codePointAt(0));
  if (g) glyphs[c] = { ha: width(g), o: (merged(contoursOf(g)) ?? contoursOf(g).map(outline).join(" ")).replace(/-?\d+\.\d+/g, (x) => String(Number(Number(x).toFixed(1)))) };
}
writeFileSync("src/film/gl/type.json", JSON.stringify({ familyName: "Geist", resolution: unit, ascender: 1005, descender: -295, underlineThickness: 50, underlinePosition: -100, boundingBox: { xMin: 0, xMax: unit, yMin: -295, yMax: 1005 }, glyphs }));
console.log(`${Object.keys(glyphs).length} of ${LETTERS.length} letters, missing ${[...LETTERS].filter((c) => !glyphs[c]).join("")}`);
