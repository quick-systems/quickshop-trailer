import type { Film } from "../kit/film";
import { clamp, fall, go, hit, mix, path, pop } from "../kit/ease";
import { box, down, text, tick } from "../kit/paint";
import { stand } from "../gl/things";
import { bought, crowd, tag } from "../parts/props";
import { FREE } from "../kit/words";
import { SKINS } from "../parts/ui";

// Eight keys fall on the total. Every one of them dents it, and the last one breaks it down to $7.99.
const CODE = "SPRING20";
const KEYS = [0.6, 1.1, 1.6, 2.1, 2.6, 3.1, 4.5, 5.6] as const;
const LAST = KEYS[7];
const s = { ...SKINS.mint, r: 40 };
export const short14: Film = {
  id: "short-14-reward",
  beats: 26,
  card: 20,
  ink: () => "#06302a",
  wow: 4.5,
  result: 6.4,
  drop: LAST,
  hits: [...KEYS.slice(0, 7).map((k): [number, number] => [k, 0.28]), [LAST, 1], [12.1, 0.5]],
  studio: { wall: "#a9ecd2", lamps: ["#ffffff", "#ffffff", "#c9ffe9"], power: 0.75 },
  sky: { top: "#5fe3b4", low: "#d3fbea" },
  says: [
    { at: -0.15, to: 4.4, rows: ["Your rank code:", "SPRING20."], size: 112 },
    { at: 5.7, to: 9.9, rows: ["20% off."], y: 540, size: 180 },
    { at: 10, to: 14.6, rows: ["Percentage codes:", "on the Free plan."], size: 98 },
    { at: 14.7, to: 20, rows: ["Bring them", "back."] },
    { at: 10.1, to: 20, rows: FREE, kind: "line", y: 690, plate: "rgba(255,255,255,.75)" },
  ],
  end: { rows: ["Reward", "your players."], button: "Start for free", fee: FREE, from: { x: 500, y: 1130, w: 800, h: 200, r: 60, fill: "#0f9d7a" }, flood: ["#eafff6", "#7fe5c1"] },
  events: [
    { b: 0.6, what: "a key with an S slams onto the total of $9.99", learn: "a code is being typed" },
    { b: 2.1, what: "SPRI is in the box, the total is dented and tilted", learn: "every letter works on the price" },
    { b: 3.1, what: "SPRING is in the box, a crack runs through the total", learn: "it is about to give" },
    { b: 4.5, what: "the 2 lands, the crack goes all the way", learn: "one key is missing" },
    { b: 5.6, what: "the 0 lands and the $9.99 breaks", learn: "the code is complete" },
    { b: 6.4, what: "$7.99 stands there, the 9.99 is crossed out", learn: "the buyer saves two dollars" },
    { b: 8.3, what: "the pay button is pressed and turns green", learn: "he pays the lower price" },
    { b: 10.1, what: "the page drops away and Rook lands", learn: "the buyer is a player" },
    { b: 12.1, what: "[MVP] lands over him", learn: "same rank, better price" },
    { b: 14.2, what: "a ticket with SPRING20 swings in", learn: "the owner made this code" },
    { b: 16, what: "the ticket shows: 20% off, 50 uses max", learn: "a code can have a limit" },
    { b: 18, what: "a stamp with 1 of 50 lands on it", learn: "the store counts every use" },
  ],
  cues: [
    ...KEYS.slice(0, 7).map((b, i) => [b, "enter", 4 + i * 0.4, i % 2 ? 0.2 : -0.2] as const), ...KEYS.slice(0, 7).map((b) => [b + 0.02, "thud", -3] as const), [4.7, "swell", 2, 0, LAST], [LAST, "impact", 2], [LAST + 0.02, "crumble", 1, 0, 6.8], [6.4, "chime", 2], [8.3, "click", 5], [8.35, "chime", 0], [10.2, "thud", 1], [12.1, "rankup", 1], [14.2, "pop", 1], [16, "snap", 3], [18, "thud", 4], [20, "logo", 2], [23.7, "click", 2],
  ],
  build: (kit) => {
    kit.key.intensity = 1.9;
    kit.fill.color.set("#f2fffa");
    kit.fill.groundColor.set("#7ad9b6");
    kit.fill.intensity = 1.05;
    const typedAt = (b: number) => KEYS.filter((k) => b >= k).length;
    const till = kit.card(860, 640, (c, b) => {
      box(c, 0, 0, 860, 640, 48, "#ffffff");
      text(c, "MVP rank", 52, 100, { size: 72, weight: 700, ink: s.ink, story: true });
      const n = typedAt(b);
      const ok = b >= LAST;
      box(c, 48, 142, 764, 144, 30, ok ? "#d6f8ea" : "#f1fbf7", ok ? "#0f9d7a" : "#9fdcc6", 7);
      text(c, CODE.slice(0, n), 84, 246, { size: 92, weight: 720, font: "mono", ink: s.ink, story: true });
      if (!ok && n < 8) box(c, 92 + n * 92 * 0.6 * 0.955, 168, 8, 92, 4, "#0f9d7a");
      if (ok) tick(c, 746, 214, 42, go(b, LAST, 0.5));
      const paid = b >= 8.3;
      const press = b < 8.3 ? go(b, 8, 0.3) : hit(b, 8.3, 0.8);
      box(c, 48 + 8 * press, 470 + 6 * press, 764 - 16 * press, 130 - 12 * press, 36, paid ? "#17a862" : "#0f9d7a");
      text(c, paid ? "Paid" : ok ? "Pay $7.99" : "Pay $9.99", 430, 560, { size: 76, weight: 740, align: "center", story: true });
    }, { r: 48, d: 0.4, edge: "#c4e8dc", metal: 0, state: (b) => `${typedAt(b)}|${b > LAST - 0.1 && b < LAST + 0.6 ? b : 0}|${b > 7.9 && b < 9.4 ? b : b > 9}` });
    const caps = [...CODE].map((k) => kit.card(230, 230, (c) => {
      box(c, 0, 0, 230, 230, 46, down(c, 0, 230, "#9a4bf0", "#6d22cf"));
      text(c, k, 115, 166, { size: 150, weight: 800, align: "center" });
    }, { r: 46, d: 0.9, edge: "#4b159a", metal: 0.1 }));
    const full = kit.crumbs("$9.99", 230, { ink: "#06302a", rough: 0.35 }, { rows: 20, deep: 3 });
    const cut = kit.letters("$7.99", 250, { ink: "#0f9d7a", rough: 0.25, metal: 0.2, env: 1.1 }, { depth: 0.4 });
    const was = kit.card(330, 130, (c, b) => {
      text(c, "$9.99", 165, 98, { size: 104, weight: 640, ink: "#3e6e63", align: "center", story: true });
      box(c, 6, 60, 318 * go(b, 6.5, 0.4), 12, 6, "#e0364e");
    }, { r: 1, d: 0.01, edge: "#5fe3b4", shadow: false, state: (b) => (b < 6.4 ? 0 : b > 7 ? 1 : b) });
    was.visible = false;
    const rook = kit.person("Rook");
    const mvp = tag(kit, "MVP", 130, "#f0a400", 0.15);
    const line = bought(kit, "Rook", "MVP rank", "#ffc53a");
    const ticket = kit.card(860, 520, (c, b) => {
      box(c, 0, 0, 860, 520, 50, down(c, 0, 520, "#8b3fe8", "#5b1fc0"));
      for (let i = 0; i < 12; i++) box(c, 620, 24 + i * 41, 8, 22, 4, "rgba(255,255,255,.45)");
      text(c, CODE, 54, 160, { size: 98, weight: 760, font: "mono", story: true });
      const p = go(b, 15.9, 0.4);
      if (p > 0) {
        c.globalAlpha = p;
        text(c, "20% off", 54, 318, { size: 112, weight: 800, ink: "#b8ffe2", story: true });
        text(c, "50 uses max", 54, 442, { size: 84, weight: 680, ink: "#e6d4ff", story: true });
        c.globalAlpha = 1;
      }
    }, { r: 50, d: 0.3, edge: "#4b159a", metal: 0.1, state: (b) => (b < 15.8 ? 0 : b > 16.4 ? 1 : b) });
    const stamp = kit.card(330, 230, (c) => {
      box(c, 0, 0, 330, 230, 50, "#ffffff");
      text(c, "1/50", 165, 150, { size: 118, weight: 800, ink: "#0f9d7a", align: "center", story: true });
    }, { r: 50, d: 0.3, edge: "#c4e8dc", metal: 0 });
    KEYS.forEach((at, i) => kit.burst({ at, n: i === 7 ? 80 : 12, inks: ["#8b3fe8", "#ffffff", "#0f9d7a"], from: [-0.4, i === 7 ? -3.4 : -1.4, 1.6], power: i === 7 ? 13 : 6, size: i === 7 ? 0.26 : 0.17, wide: 2, seed: 2 + i }));
    kit.burst({ at: 12.1, n: 40, inks: ["#ffc53a", "#ffffff"], from: [-0.4, 1.4, 1.6], power: 8, size: 0.2, wide: 1, seed: 12 });
    kit.ground(-6.6, 0.16);
    const cam = path({ y: 0, dist: 17.4, yaw: -13, pitch: 5, roll: 0 }, [[0, { yaw: 7, dist: 16.6 }, 4.4], [4.5, { dist: 15.6, yaw: 0 }, 1.1], [5.6, { yaw: -7, dist: 17.2 }, 1.8], [8, { yaw: 5, dist: 16.8 }, 2], [10, { yaw: -6 }, 2.2], [14, { yaw: 7 }, 1.6], [16.6, { yaw: -4 }, 3]]);
    crowd(kit, [rook], [mvp], (q, y) => stand(mvp, { x: -0.4, y: y + 8.7, z: 0.6, ry: 10 * Math.sin(q), s: q < 1 ? 0 : 0.72 }));
    return (b) => {
      const n = typedAt(b);
      const dent = Math.max(0, ...KEYS.map((k) => hit(b, k, 0.5)));
      const side = n % 2 ? 1 : -1;
      const drop = go(b, 9.9, 0.7, (v) => v ** 3);
      stand(till, { x: -0.4, y: -0.3 - 0.16 * dent - 15 * drop, z: 0, rz: side * 1.6 * dent, rx: 5 * dent - 30 * drop, s: drop >= 1 ? 0 : 0.98 });
      caps.forEach((o, i) => {
        // Down onto the box, up off it, and away over the shoulder.
        const at = KEYS[i];
        const t = b - at;
        const f = clamp(1 + t / 0.5);
        const x = -3.3 + i * 0.83;
        const off = Math.max(0, t);
        const way = i % 2 ? 1 : -1;
        stand(o, { x: x + way * 3.4 * off, y: t < 0 ? mix(0.8, 0.1, f ** 2) : 0.1 + 5.4 * off - 6.2 * off * off, z: t < 0 ? mix(9.5, 0.7, f ** 2) : 0.7 + 3.2 * off, rx: t < 0 ? -18 * (1 - f) : 160 * off, rz: way * 120 * off, s: f <= 0 || off > 1.7 ? 0 : 1 });
      });
      const crack = clamp((n - 3) / 4) * (b < LAST ? 1 : 0);
      full.position.set(-0.4, -4.55 - 0.2 * dent, 0.6);
      full.rotation.z = side * 0.035 * dent - 0.012 * Math.min(n, 7);
      full.visible = b < LAST + 1.5;
      full.put((h) => {
        const t = b - LAST;
        const line_ = h.x * 0.5 + 0.35 * Math.sin(h.y * 5);
        const part = line_ > 0 ? 1 : -1;
        if (t < 0) return { x: h.x + part * 0.13 * crack, y: h.y - 0.12 * part * crack, z: h.z + 0.3 * crack * (h.r > 0.9 ? 1 : 0) };
        const k = 1 - Math.exp(-3.4 * t);
        const q = 1 - clamp((t - 0.6) / 0.8);
        return q <= 0 ? null : { x: h.x * (1 + 0.6 * k) + (h.r - 0.5) * 4 * k, y: h.y * (1 + 0.6 * k) + (((h.r * 7) % 1) - 0.3) * 3 * k - 2.4 * t * t, z: h.z + (((h.r * 13) % 1) - 0.1) * 5 * k, rx: 7 * k * h.r, ry: 6 * k, s: q };
      });
      stand(cut, { x: -0.4, y: -4.55 - 15 * drop, z: 0.8 + 9 * fall(b, 6.4, 0.6, 0.01), ry: 12 * hit(b, 6.4, 2), s: b < 5.8 || drop >= 1 ? 0 : 1 });
      const f = 12 * fall(b, 10.6, 0.8, 0.02);
      const aside = go(b, 14, 0.7);
      stand(rook, { x: -0.4, y: -4.4 + f - 11 * aside, z: 0.6, s: b < 9.8 || aside >= 1 ? 0 : 2.35, ry: 10 * Math.sin(b * 0.8) });
      rook.pose({ squash: 0.22 * hit(b, 10.6, 0.7) + 0.18 * hit(b, 12.1, 0.6), head: { x: b > 11.1 && b < 12.1 ? -0.45 : 0 } });
      stand(mvp, { x: -0.4, y: 1.35 + 9 * fall(b, 12.1, 0.6, 0.02) - 12 * aside, z: 1, ry: 16 * hit(b, 12.1, 2), s: b < 11.5 || aside >= 1 ? 0 : 0.95 });
      stand(line, { x: mix(-11, -0.4, pop(b, 12.4, 0.6)) + 13 * aside, y: -3.3, z: 2.8, rz: -2, s: b < 12.3 || aside >= 1 ? 0 : 0.84 });
      const in_ = pop(b, 14.1, 0.8);
      stand(ticket, { x: mix(12, -0.4, in_), y: -1.25, z: 0.6, rz: -3 + 16 * (1 - in_), ry: 40 * (1 - in_), s: b < 14 || b >= 20.7 ? 0 : 0.98 - 0.03 * hit(b, 18, 0.6) });
      stand(stamp, { x: 2.4, y: -2.35, z: 1.1 + 8 * fall(b, 18, 0.5, 0.01), rz: 8, s: b < 17.5 || b >= 20.7 ? 0 : 0.86 });
      const c = cam(b);
      return { ...c, blur: 0.04, bloom: 0.02 };
    };
  },
};
