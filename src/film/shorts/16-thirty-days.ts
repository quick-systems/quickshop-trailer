import type { Film } from "../kit/film";
import { clamp, fall, go, hit, IN, mix, path, pop, SURGE, typed } from "../kit/ease";
import { box, text } from "../kit/paint";
import { fill, isle, merge, type Spot } from "../gl/blocks";
import { stand } from "../gl/things";
import { bought, crowd, paid } from "../parts/props";
import { FREE } from "../kit/words";

// A calendar stands in the desert behind Milo. Thirty pages fly off it in a second, and the last one takes his rank with it.
const [RIP, END] = [4.5, 7] as const;
const day = (b: number) => (b < RIP ? 1 : b < END ? 1 + Math.floor(29 * clamp((b - RIP) / (END - RIP - 0.15))) : b < 16.3 ? 30 : 1);
const cactus = (x: number, z: number, h: number): Spot[] => [...fill([x, 1, z], [x, h, z], "cactus"), [x + 1, h - 1, z, "cactus"], [x + 1, h, z, "cactus"]];
export const short16: Film = {
  id: "short-16-thirty-days",
  beats: 26,
  card: 20,
  ink: () => "#3a2006",
  wow: RIP,
  result: END,
  drop: END,
  hits: [[0.7, 0.6], [2.5, 0.4], [END, 0.9], [14.4, 0.6]],
  studio: { wall: "#ecc98a", lamps: ["#ffffff", "#ffe3ad", "#ffd08a"], power: 0.75 },
  sky: { top: "#f3b765", low: "#fdeccb" },
  says: [
    { at: -0.15, to: 4.4, rows: ["This VIP", "lasts 30 days."] },
    { at: 7.1, to: 10.6, rows: ["Time's up.", "Gone."] },
    { at: 10.7, to: 14.3, rows: ["Removed for you."], y: 520, size: 112 },
    { at: 9, to: 14.3, rows: ["Needs LuckPerms"], kind: "line", size: 58, y: 700, weight: 720, plate: "rgba(255,255,255,.7)" },
    { at: 14.4, to: 20, rows: ["Sell it", "again."] },
    { at: 14.5, to: 20, rows: FREE, kind: "line", y: 696, plate: "rgba(255,255,255,.7)" },
  ],
  end: { rows: ["Sell", "timed ranks."], button: "Start for free", fee: FREE, from: { x: 500, y: 1330, w: 800, h: 130, r: 20, fill: "#0b0912" }, flood: ["#fff3d6", "#f0b766"] },
  events: [
    { b: 0.7, what: "[VIP] slams down over Milo", learn: "he has a rank" },
    { b: 2.5, what: "a calendar lands behind him: day 1", learn: "the rank has a clock" },
    { b: 4.5, what: "the pages start to rip off and fly past", learn: "time runs" },
    { b: 5.8, what: "the pages have passed day 15", learn: "half of it is over" },
    { b: 7, what: "day 30 is there and [VIP] breaks apart", learn: "the rank ends on its own" },
    { b: 9, what: "the blocks of the rank lie in the sand", learn: "Milo is a normal player again" },
    { b: 10.7, what: "a console drops in and types addtemp vip 30d", learn: "LuckPerms was told how long" },
    { b: 12.6, what: "the console shows Expired with a red dot", learn: "nobody had to remove it" },
    { b: 14.4, what: "a new order lands: VIP rank, $4.99, Paid", learn: "he buys it again" },
    { b: 16.3, what: "the blocks fly up into [VIP], the calendar is back on day 1", learn: "thirty new days" },
    { b: 18.2, what: "the chat names the purchase", learn: "a second sale of the same rank" },
  ],
  cues: [
    [0.7, "impact", -1], [2.5, "thud", 4], ...Array.from({ length: 15 }, (_, i) => [RIP + 0.16 * i, "tick", 2 + i * 0.35, i % 2 ? 0.3 : -0.3] as const), [RIP + 0.4, "swell", 2, 0, END], [END, "impact", 2], [END + 0.03, "crumble", 3, 0, 8.8], [10.7, "thud", 1], ...[0, 1, 2, 3, 4, 5, 6].map((i) => [11 + i * 0.14, "key", 1] as const), [12.6, "toggle", 4], [14.4, "impact", -4], [14.45, "chime", 1], [16.3, "rankup", 2], [18.2, "pop", 2], [20, "logo", 2], [23.7, "click", 2],
  ],
  build: (kit) => {
    kit.key.color.set("#fff0d0");
    kit.key.intensity = 2.1;
    kit.fill.color.set("#fff1d9");
    kit.fill.groundColor.set("#c98f45");
    kit.fill.intensity = 0.95;
    const land = kit.world(merge(isle(7, 4, "sand", "cut", 6), cactus(5, -3, 3), fill([4, 1, 1], [5, 1, 2], "cut"), [[5, 2, 1, "cut"]]));
    const milo = kit.person("Milo");
    const vip = kit.crumbs("[VIP]", 116, { ink: "#0f9a55", rough: 0.3, glow: 0.12 }, { rows: 20, deep: 4 });
    const draw = (c: Parameters<typeof box>[0], n: number) => {
      box(c, 0, 0, 620, 640, 40, "#fffdf7");
      box(c, 0, 0, 620, 150, 40, "#e0452f");
      box(c, 0, 90, 620, 60, 0, "#e0452f");
      text(c, "Day", 310, 108, { size: 88, weight: 740, align: "center" });
      text(c, String(n), 310, 520, { size: 380, weight: 800, align: "center", ink: "#3a2006", story: true });
    };
    const calendar = kit.card(620, 640, (c, b) => draw(c, day(b)), { r: 40, d: 0.7, edge: "#c9a878", metal: 0, state: day });
    // Ten sheets that are used three times each.
    const pages = Array.from({ length: 10 }, (_, i) => {
      const turnOf = (b: number) => Math.max(0, Math.floor((day(b) - 1 - i) / 10));
      return kit.card(620, 640, (c, b) => draw(c, i + 1 + 10 * (b < RIP || b > 9 ? 0 : turnOf(b))), { r: 40, d: 0.05, edge: "#fffdf7", metal: 0, dense: 1, state: (b) => (b < RIP || b > 9 ? 0 : turnOf(b)) });
    });
    const at = (n: number) => RIP + ((END - RIP - 0.15) * n) / 29;
    const wall = kit.card(860, 420, (c, b) => {
      box(c, 0, 0, 860, 420, 44, "#1d1409");
      text(c, "LuckPerms", 50, 90, { size: 56, weight: 700, ink: "#ffcf80", story: true });
      const words = typed(b, 10.9, "addtemp vip 30d", 0.09);
      text(c, `> ${words}`, 50, 212, { size: 74, weight: 640, font: "mono", ink: "#fff1d9", story: true });
      const p = go(b, 12.6, 0.4);
      if (p > 0) {
        box(c, 46, 276, 768, 104, 28, `rgba(224,69,47,${0.9 * p})`);
        text(c, "Expired", 430, 350, { size: 68, weight: 740, align: "center", story: true });
      }
    }, { r: 44, d: 0.3, edge: "#4a3214", state: (b) => (b < 10.8 ? 0 : b > 13.2 ? 1 : b) });
    const bill = paid(kit, { who: "Milo", what: "VIP rank", price: "$4.99" }, 840, 440);
    const line = bought(kit, "Milo", "VIP rank", "#58e08f");
    kit.burst({ at: 0.7, n: 36, inks: ["#0f9a55", "#ffffff"], from: [-2.15, 0.35, 2.6], power: 8, size: 0.2, wide: 1.6, seed: 2 });
    kit.burst({ at: 16.3, n: 40, inks: ["#0f9a55", "#ffffff", "#ffc53a"], from: [-2.15, 0.35, 2.6], power: 8, size: 0.2, wide: 1.6, seed: 3 });
    const cam = path({ y: 0.2, dist: 17, yaw: -12, pitch: 6, roll: 0 }, [[0, { yaw: 5, dist: 16.2 }, 2.4], [2.4, { yaw: -4, dist: 17.6 }, 1.6], [4.4, { yaw: 9, dist: 16.4, pitch: 9 }, 2.4], [7, { yaw: -7, pitch: 5, dist: 17 }, 2.2, SURGE], [10.5, { yaw: 5 }, 2.4], [14.2, { yaw: -6, dist: 16.4 }, 2], [16.2, { yaw: 5 }, 3]]);
    crowd(kit, [milo], [vip], (s, y) => {
      stand(vip, { x: -0.4, y: y + 8.7, z: 0.6, ry: 10 * Math.sin(s), s: s < 1 ? 0 : 1 });
      vip.put(() => ({}));
    });
    return (b) => {
      const y0 = -4.1;
      stand(land, { x: -0.4, y: y0 - 0.5, z: -0.8, ry: 4 });
      stand(milo, { x: -2.15, y: y0, z: 2, s: 1.75, ry: 7 * Math.sin(b * 0.7) });
      milo.pose({ squash: 0.22 * hit(b, 0.7, 0.7) + 0.18 * hit(b, 16.5, 0.6), head: { x: b > END && b < 9 ? 0.4 * go(b, 7.6, 0.5) : b >= 9 && b < 14 ? 0.4 * (1 - go(b, 10, 0.6)) : 0, y: b > 4.6 && b < 7 ? 0.25 * Math.sin(b * 9) : 0 } });
      const drop = 13 * fall(b, 2.5, 1, 0.02);
      const lie = b > 10.4 && b < 16 ? go(b, 10.3, 0.6) * (1 - go(b, 15.6, 0.7)) : 0;
      stand(calendar, { x: 2.0, y: -1.0 + drop, z: -0.6 - 1 * lie, rz: -2 + 2 * hit(b, END, 0.8), s: b < 1.5 || b >= 20.7 ? 0 : 0.74 * (1 + 0.05 * hit(b, END, 0.7)) });
      pages.forEach((o, i) => {
        // The youngest of its three turns that has begun.
        const n = [i + 20, i + 10, i].find((k) => k < 29 && b >= at(k));
        const t = n === undefined || b < RIP ? 9 : b - at(n);
        const q = t / 1.1;
        const side = i % 2 ? 1 : -1;
        stand(o, { x: 2 * (1 - q) + side * (2.2 + (i % 3) * 1.3) * q * q * 2.4, y: -1.0 + 3.2 * q - 2.4 * q * q + (i % 4) * 0.4 * q, z: -0.2 + 15 * q * q, rx: -70 * q, rz: side * 60 * q, ry: side * 40 * q, s: q >= 1 ? 0 : 0.72 + 0.3 * q });
      });
      const high = 0.35;
      const t = b - END;
      const up = clamp((b - 15.5) / 0.8);
      vip.position.set(-2.15, high, 2.6 + (b < 2 ? 8 * fall(b, 0.7, 0.9, 0.01) : 0));
      vip.put((h, n) => {
        if (t <= 0) return { x: h.x + (b > RIP ? 0.03 * Math.sin(b * 50 + n) * go(b, RIP, 2.4) : 0) };
        // It falls into the sand in front of him and lies there until it is bought again.
        const late = Math.max(0, t - 0.55 * h.u - 0.2 * h.r);
        const floor = y0 - high + 0.1 + 0.9 * h.r * Math.max(0, 1 - Math.abs(h.x) / 2.6);
        const x = h.x * mix(1, 0.62, Math.min(1, late)) + (h.r - 0.5) * 0.7 * Math.min(1, late);
        const y = Math.max(floor, h.y + 0.8 * late - 5.5 * late * late);
        const z = h.z + 1.3 * Math.min(1, late) * ((h.r * 7) % 1);
        const q = clamp(up * 1.6 - 0.6 * h.r);
        const e = q * q * (3 - 2 * q);
        return { x: mix(x, h.x, e), y: mix(y, h.y, e) + 1.2 * Math.sin(Math.PI * e), z: mix(z, h.z, e), rx: 5 * Math.min(1, late) * (1 - e) * h.r, ry: 4 * Math.min(1, late) * (1 - e) };
      });
      vip.rotation.y = 0.25 * hit(b, 0.7, 1.8);
      const out = go(b, 14, 0.5, IN);
      stand(wall, { x: -0.4, y: -0.7 + 13 * fall(b, 10.7, 0.8, 0.015) - 12 * out, z: 3.2, rx: 3, s: b < 9.9 || out >= 1 ? 0 : 0.86 });
      const off = go(b, 15.6, 0.6, IN);
      stand(bill, { x: -0.4 - 13 * off, y: -1.0, z: 3 + 8 * fall(b, 14.4, 0.6, 0.01), rz: -2, s: b < 13.8 || off >= 1 ? 0 : 0.86 });
      stand(line, { x: mix(11, -0.4, pop(b, 18.2, 0.6)), y: -2.05, z: 3.4, rz: -2, s: b < 18.1 || b >= 20 ? 0 : 0.82 });
      const c = cam(b);
      return { ...c, focus: c.dist - 2, blur: 0.04, bloom: 0.02 };
    };
  },
};
