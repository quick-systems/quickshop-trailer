import type { Film } from "../kit/film";
import { clamp, fall, go, hit, IN, mix, path, pop, SURGE } from "../kit/ease";
import { box, type Ctx } from "../kit/paint";
import { stand } from "../gl/things";
import { bought, label, tag } from "../parts/props";
import { FREE, PRESS } from "../kit/words";

// One slab, one store. Six themes run over it, each in its own way, then the lens pulls back to all of them.
const ALL = ["blocky", "neon", "sakura", "cyber", "kingdom", "forge", "aurora", "concrete", "confetti", "contour", "daylight", "deco", "fjord", "grove", "holo", "ink", "lagoon", "midnight", "nebula", "obsidian", "prism", "raster", "realm"] as const;
const PRO = ["forge", "nebula", "obsidian", "prism", "realm"];
const TURNS = [0.7, 2, 3.2, 4.4, 5.6] as const;
const ROOMS = [["#3f7d25", "#1e4212"], ["#5b0f6e", "#17062b"], ["#d56a8b", "#8e2f4f"], ["#0b5563", "#04161c"], ["#8c1f2b", "#3d0a10"], ["#c2560f", "#3a1404"], ["#4b1f9c", "#140a2c"]] as const;
const W = 860;
const H = 1290;
// The way from one look to the next: over, tile by tile, up, and from the corner.
const swap = (c: Ctx, from: HTMLImageElement, to: HTMLImageElement, p: number, way: number) => {
  const put = (i: HTMLImageElement) => c.drawImage(i, 0, 0, i.width, (i.width * H) / W, 0, 0, W, H);
  put(p >= 1 ? to : from);
  if (p <= 0 || p >= 1) return;
  if (way === 1 || way === 4) {
    const [nx, ny] = [5, 7];
    for (let x = 0; x < nx; x++) for (let y = 0; y < ny; y++) {
      const q = clamp(p * 2 - (way === 1 ? (x + y) / (nx + ny - 2) : Math.hypot(x - 2, y - 3) / 3.7));
      if (q <= 0) continue;
      const [w, h] = [W / nx, H / ny];
      // A tile of the next look grows out of the middle of its place.
      const u = to.width / W;
      const [kw, kh] = [w * q + (q >= 1 ? 1 : 0), h * q + (q >= 1 ? 1 : 0)];
      const [dx, dy] = [(w * (1 - q)) / 2, (h * (1 - q)) / 2];
      c.drawImage(to, (x * w + dx) * u, (y * h + dy) * u, w * q * u, h * q * u, x * w + dx, y * h + dy, kw, kh);
    }
    return;
  }
  c.save();
  c.beginPath();
  if (way === 0) c.rect(0, 0, W * p, H);
  else if (way === 2) c.rect(0, H * (1 - p), W, H);
  else {
    c.moveTo(0, 0);
    c.lineTo(W * 2 * p, 0);
    c.lineTo(0, H * 2 * p);
  }
  c.clip();
  put(to);
  c.restore();
  c.fillStyle = "#ffffff";
  if (way === 0) c.fillRect(W * p - 10, 0, 20, H);
  else if (way === 2) c.fillRect(0, H * (1 - p) - 10, W, 20);
  else {
    c.beginPath();
    c.moveTo(W * 2 * p - 14, 0);
    c.lineTo(W * 2 * p + 14, 0);
    c.lineTo(0, H * 2 * p + 14);
    c.lineTo(0, H * 2 * p - 14);
    c.fill();
  }
};
const LONG = 0.62;
export const short09: Film = {
  id: "short-09-themes",
  beats: 26,
  card: 20,
  dark: true,
  wow: 0.7,
  result: 8.2,
  drop: 7.1,
  hits: [[0.7, 0.35], [2, 0.35], [3.2, 0.35], [4.4, 0.35], [5.6, 0.45], [8.2, 0.7], [12.3, 0.5], [16.3, 0.4]],
  studio: { wall: "#2b2436", lamps: ["#ffffff", "#ffffff", "#c9a4ff"], power: 0.8 },
  sky: { top: ROOMS[0][1], low: ROOMS[0][0] },
  pictures: Object.fromEntries(ALL.flatMap((t, i) => [[t, `themes/${t}-tall-small.jpg`], ...(i < 7 ? [[`${t}-large`, `themes/${t}-tall.jpg`]] : [])])),
  says: [
    { at: -0.15, to: 5.5, rows: ["Your rank store.", "Watch."], size: 112 },
    { at: 8.2, to: 10.1, rows: ["23 themes."], y: 540, size: 150 },
    { at: 10.15, to: 12.25, rows: ["18 free."], y: 540, size: 170 },
    { at: 12.3, to: 15.5, rows: ["5 need Pro."], y: 540, size: 150 },
    { at: 10.2, to: 15.6, rows: FREE, kind: "line", y: 650, plate: "rgba(20,8,44,.72)" },
    { at: 16.3, to: 20, rows: ["Pick yours."], y: 520, size: 140 },
  ],
  end: { rows: ["Pick", "your look."], button: "Try the store", fee: FREE, from: { x: 500, y: 1335, w: 800, h: 130, r: 20, fill: "#0b0912" }, flood: ["#6a2bd0", "#1c0a45"] },
  events: [
    { b: 0.7, what: "the blocky store is wiped away, a neon one is there", learn: "the look of a store can change" },
    { b: 2, what: "tile by tile it turns into a pale pink one", learn: "the products stay the same" },
    { b: 3.2, what: "a dark blue one rises over it", learn: "and again" },
    { b: 4.4, what: "a red and gold one cuts in from the corner", learn: "and again" },
    { b: 5.6, what: "an orange one opens from the middle", learn: "each has its own mood" },
    { b: 7.2, what: "the lens pulls back, the store is one of many", learn: "there are more of them" },
    { b: 8.2, what: "all 23 stand in a wall", learn: "23 themes" },
    { b: 10.2, what: "18 of them jump forward", learn: "these cost nothing extra" },
    { b: 12.3, what: "the other 5 light up with a gold edge", learn: "these need Pro" },
    { b: 14.4, what: "one theme leaves the wall", learn: "you pick one" },
    { b: 16.3, what: "it fills the frame as the finished store", learn: "that is your store now" },
    { b: 18.1, what: "Ava stands in front of it, [VIP] lands over her", learn: "players buy there" },
  ],
  cues: [
    [0.7, "snap", 4], [0.72, "sweep", 0, 0, 1.4], [2, "snap", 4], [3.2, "snap", 4], [4.4, "snap", 4], [5.6, "impact", -4], [6.4, "swell", 0, 0, 7.2], [8.2, "impact", -1], [10.2, "thud", 2], [12.3, "chime", 0], [12.32, "thud", 1], [14.4, "pop", 0], [16.3, "impact", -3], [18.1, "rankup", 0], [20, "logo", 2], [23.7, "click", 2],
  ],
  build: (kit) => {
    kit.key.intensity = 1.5;
    kit.fill.intensity = 1.2;
    const last = TURNS.length;
    const turnOf = (b: number) => TURNS.filter((t) => b >= t - 0.12).length;
    const slab = kit.card(W, H, (c, b) => {
      const n = turnOf(b);
      const large = (i: number) => kit.picture(`${ALL[i]}-large`);
      if (!n) return swap(c, large(0), large(0), 1, 0);
      swap(c, large(n - 1), large(n), clamp((b - TURNS[n - 1] + 0.12) / LONG), n - 1);
    }, { r: 54, d: 0.34, edge: "#17131f", dense: 1.4, metal: 0.1, gloss: 0.2, state: (b) => { const n = turnOf(b); return n && b < TURNS[n - 1] - 0.12 + LONG + 0.05 ? b : n; } });
    // The wall: the store of the start in the middle, the others around it.
    const PLACES: [number, number][] = [];
    [5, 4, 5, 4, 5].forEach((n, row) => { for (let i = 0; i < n; i++) PLACES.push([(i - (n - 1) / 2) * 1.88, (2 - row) * 2.2]); });
    const mid = PLACES.findIndex(([x, y]) => x === 0 && y === 0);
    const order = PLACES.map((p, i) => ({ p, i })).filter(({ i }) => i !== mid).sort((a, z) => Math.hypot(...a.p) - Math.hypot(...z.p));
    const small = ALL.map((t, i) => {
      const place = i === last ? PLACES[mid] : order[i > last ? i - 1 : i].p;
      const pro = PRO.includes(t);
      const o = kit.card(190, 238, (c, b) => {
        const img = kit.picture(t);
        c.save();
        c.beginPath();
        c.roundRect(0, 0, 190, 238, 22);
        c.clip();
        c.drawImage(img, 0, 0, img.width, (img.width * 238) / 190, 0, 0, 190, 238);
        c.restore();
        if (pro && b >= 12.3) box(c, 5, 5, 180, 228, 18, undefined, "#ffc53a", 12);
      }, { r: 22, d: 0.16, dense: 2.6, edge: pro ? "#ffc53a" : "#17131f", metal: 0.1, gloss: 0.2, state: (b) => (pro && b >= 12.3 ? 1 : 0) });
      return { o, place, pro, t, far: Math.hypot(...place) };
    });
    const badge = label(kit, "Pro", { size: 88, fill: "#ffc53a", ink: "#2a1a00" });
    const final = kit.card(W, H, (c) => swap(c, kit.picture("aurora-large"), kit.picture("aurora-large"), 1, 0), { r: 54, d: 0.34, edge: "#17131f", dense: 1.4, metal: 0.1, gloss: 0.2, state: () => 0, back: (c) => swap(c, kit.picture("aurora-large"), kit.picture("aurora-large"), 1, 0) });
    const line = bought(kit, "Ava", "VIP rank", "#58e08f", 140);
    const vip = tag(kit, "VIP", 124, "#2fd884", 0.35);
    const ava = kit.person("Ava");
    kit.burst({ at: 8.2, n: 60, inks: ["#ffffff", "#c9a4ff", "#ffc53a"], from: [-0.4, -1.6, 1], power: 13, size: 0.22, wide: 3, seed: 3 });
    kit.burst({ at: 12.3, n: 40, inks: ["#ffc53a", "#ffffff"], from: [-0.4, -1.6, 1.4], power: 9, size: 0.18, wide: 3, seed: 4 });
    const cam = path({ y: 0, dist: 17.6, yaw: 16, pitch: 5, roll: 0 }, [
      [0, { yaw: 9, dist: 16.6 }, 1.6], [1.9, { yaw: -11, pitch: 3 }, 1.2], [3.1, { yaw: 9, pitch: -3 }, 1.2], [4.3, { yaw: -9, pitch: 4 }, 1.2], [5.5, { yaw: 0, pitch: 0, dist: 14.4 }, 1.1],
      [7.1, { dist: 17, yaw: -12, pitch: 8 }, 1.3, SURGE], [9, { yaw: 4, pitch: 3 }, 3], [12.15, { yaw: -5 }, 2.4], [14.8, { yaw: 0, dist: 16.4 }, 1.6], [17, { yaw: -5 }, 3],
    ]);
    // A handful of themes under the last words. They turn over when the button is pressed.
    const five = ["blocky", "sakura", "aurora", "neon", "kingdom"].map((t) => small.find((s) => s.t === t)!.o);
    kit.finale(five, (s) => five.forEach((o, i) => stand(o, { x: -0.4 + (i - 2) * 1.75, y: -7.35 + 0.35 * Math.cos((i - 2) * 0.8) - 5 * (1 - pop(s, 0.8 + 0.1 * i, 0.8)) + 0.6 * hit(s, PRESS + 0.1 * i, 0.9), z: 0.2 * i, rz: (2 - i) * 5, ry: 360 * go(s, PRESS + 0.1 * i, 1), s: 1 })));
    return (b) => {
      const n = turnOf(b);
      const room = b > 7.1 ? 6 : n;
      const p = b > 7.1 ? go(b, 7.1, 1) : n ? go(b, TURNS[n - 1] - 0.05, 0.6) : 1;
      const was = Math.max(0, room - 1);
      kit.sky({ top: ROOMS[was][1], low: ROOMS[was][0] }, { top: ROOMS[room][1], low: ROOMS[room][0] }, p);
      const kick = TURNS.reduce((v, t, i) => v + (i % 2 ? -1 : 1) * hit(b, t, 0.8), 0);
      const back = go(b, 7.1, 1.1, (v) => v * v * (3 - 2 * v));
      const y0 = -3.35;
      stand(slab, { x: -0.4, y: mix(y0, -2.85, back), z: 0.3 * (1 - back), ry: 7 * kick, rz: 1.6 * kick, s: back >= 1 ? 0 : mix(1, 167 / W, back) * (1 + 0.03 * hit(b, 5.6, 0.6)) });
      const wallY = -2.85;
      const picked = go(b, 14.4, 1.9, SURGE);
      small.forEach(({ o, place, pro, far, t }, i) => {
        const in_ = i === last ? (back >= 1 ? 1 : 0) : pop(b, 7.3 + far * 0.13, 0.7);
        const up = pro ? 0.9 * pop(b, 12.3, 0.6) : 0.7 * hit(b, 10.2 + far * 0.03, 1.6) * (b > 10.2 ? 1 : 0);
        const out = go(b, 15.1 + (6 - far) * 0.07, 0.7, IN);
        const mine = t === "aurora";
        const dim = pro && b > 10.2 && b < 12.3 ? 0.12 : 0;
        stand(o, { x: -0.4 + place[0] * (1 + 0.5 * (1 - in_)) + (mine ? 0 : place[0] * 1.6 * out), y: wallY + place[1] * (1 + 0.5 * (1 - in_)) - (mine ? 0 : 9 * out), z: 6 * (1 - in_) + up, ry: 30 * (1 - in_), rz: mine ? 0 : 20 * out * (i % 2 ? 1 : -1), s: in_ <= 0 || out >= 1 || (mine && b >= 14.4) || b >= 20 ? 0 : (1 - dim) * 0.88 });
      });
      const a = small.find((s) => s.t === "aurora")!.place;
      const rear = go(b, 17.2, 0.8);
      stand(final, { x: -0.4 + a[0] * (1 - picked), y: mix(mix(wallY + a[1], y0, picked), -2.25, rear), z: 0.4 - 6.4 * rear + 2.5 * Math.sin(Math.PI * clamp((b - 14.4) / 1.9)), ry: 360 * picked, s: b < 14.4 || b >= 20.75 ? 0 : mix(190 / W, 1, picked) });
      const tagged = pop(b, 12.5, 0.5) * (1 - go(b, 14.9, 0.4, IN));
      stand(badge, { x: 2.6, y: 0.6, z: 2.4, rz: 8, s: b < 12.5 ? 0 : tagged });
      stand(vip, { x: -0.4, y: 0.45 + 10 * fall(b, 18.1, 0.6, 0.02), z: 1.8, ry: 18 * hit(b, 18.1, 2), s: b < 17.5 || b >= 20.7 ? 0 : 1 });
      stand(line, { x: mix(-11, -0.4, pop(b, 18.2, 0.6)), y: -2.2, z: 3.4, rz: -2, s: b < 18.1 || b >= 20.7 ? 0 : 0.92 });
      stand(ava, { x: -0.4, y: mix(-13, -4.4, pop(b, 17.3, 0.6)), z: 1.8, s: b < 17.2 || b >= 20.7 ? 0 : 1.95, ry: -8 + 8 * Math.sin(b) });
      ava.pose({ squash: 0.2 * hit(b, 18.1, 0.7), head: { x: b < 18.1 ? -0.4 : 0 } });
      const c = cam(b);
      return { ...c, blur: 0.03, bloom: 0.02 };
    };
  },
};
