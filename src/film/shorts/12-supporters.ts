import type { Film } from "../kit/film";
import { fall, go, hit, IN, mix, path, pop, track } from "../kit/ease";
import { box, text } from "../kit/paint";
import { stand } from "../gl/things";
import { label, bought, crowd, tag, usd } from "../parts/props";
import { FREE } from "../kit/words";
import type { Name } from "../gl/cast";

// Three heavy slabs with a name and a sum each, and the players stand on their own. Milo's goes through Ava's.
const sum = track(39.98, [[4.4, 59.97, 1.8, (v) => v]]);
const HIT = 6.6;
const ROW = { Ava: 0, Milo: 1, Rook: 2 } as const;
const yOf = (n: number) => -0.7 - 2.4 * n;
const INK = ["#ffc53a", "#dfe5f2", "#e29a62"] as const;
export const short12: Film = {
  id: "short-12-supporters",
  beats: 26,
  card: 20,
  dark: true,
  wow: 4.4,
  result: 6.6,
  drop: 6.6,
  hits: [[0.8, 0.7], [2.4, 0.3], [HIT, 1], [8.4, 0.5], [15.4, 0.5]],
  studio: { wall: "#b8450a", lamps: ["#ffffff", "#ffe2b8", "#ffb469"], power: 0.75 },
  sky: { top: "#f26a12", low: "#b23a05", spot: "#ffd08a", at: [0.46, 0.5], size: 0.6, power: 0.2 },
  says: [
    { at: -0.15, to: 4.3, rows: ["Ava is your", "#1 buyer."] },
    { at: 6.6, to: 9.9, rows: ["Milo takes it."], y: 520, size: 132 },
    { at: 10, to: 15.3, rows: ["Show who supports", "your server."], size: 98 },
    { at: 15.4, to: 20, rows: ["Top buyers.", "On your store."], size: 118 },
    { at: 15.4, to: 20, rows: FREE, kind: "line", y: 690, plate: "rgba(90,26,0,.55)" },
  ],
  end: { rows: ["Thank your", "top buyers."], button: "Try the store", fee: FREE, from: { x: 500, y: 1100, w: 800, h: 200, r: 50, fill: "#ffc53a" }, flood: ["#ff8a24", "#a53404"] },
  events: [
    { b: 0.8, what: "a slab with Ava, $49.97 and a 1 lands on two others", learn: "this is a list of who paid the most" },
    { b: 1.6, what: "a sign with Top buyers pops up", learn: "the sums are what players have paid" },
    { b: 2.4, what: "Milo's slab shakes and Ava looks down", learn: "the second one is after her" },
    { b: 4.4, what: "Milo's sum starts to run up", learn: "he has bought something" },
    { b: 5.5, what: "his sum passes hers, his slab takes off", learn: "he has paid more than she has" },
    { b: 6.6, what: "his slab smashes hers off the first place", learn: "the order of the list changes" },
    { b: 8.4, what: "Ava's slab lands below with a 2", learn: "she is second now" },
    { b: 10.2, what: "a white [LEGEND] lands over Milo", learn: "the rank he bought" },
    { b: 12.2, what: "the chat names his purchase", learn: "the server sees it too" },
    { b: 14.2, what: "the three slabs drop out of the picture", learn: "that was the game, now the store" },
    { b: 15.4, what: "the page lands in front with Top buyers on it", learn: "this is where players see it" },
    { b: 17.2, what: "Rook's sum jumps and he takes the second place", learn: "it goes on by itself" },
    { b: 18.8, what: "Milo's sum jumps to $64.96", learn: "he defends his place" },
  ],
  cues: [
    [0.8, "impact", -1], [1.6, "pop", 0], [2.4, "crumble", -3, 0, 3.2], ...[0, 1, 2, 3, 4, 5].map((i) => [4.4 + i * 0.2, "tick", 3 + i * 0.5] as const), [5.5, "swell", 2, 0, 6.6], [6.6, "impact", 2], [6.62, "crumble", 2, 0, 8], [8.4, "thud", 3], [10.2, "rankup", 2], [12.2, "pop", 2], [14.2, "down", 0], [15.4, "impact", -4], [17.2, "snap", 3], [18.8, "chime", 1], [20, "logo", 2], [23.7, "click", 2],
  ],
  build: (kit) => {
    kit.key.color.set("#fff1dc");
    kit.key.intensity = 2;
    kit.fill.color.set("#ffe0c0");
    kit.fill.groundColor.set("#8a2c04");
    kit.fill.intensity = 0.95;
    const slab = (who: Name, of: (b: number) => number, moving: (b: number) => boolean) => kit.card(860, 220, (c, b) => {
      const lead = who === "Milo" ? b >= HIT : who === "Ava" ? b < HIT : false;
      box(c, 0, 0, 860, 220, 46, lead ? "#ffc53a" : "#fff7ee");
      text(c, who, 60, 144, { size: 112, weight: 780, ink: "#3a1600", story: true });
      text(c, usd(of(b)), 806, 144, { size: 104, weight: 780, ink: lead ? "#3a1600" : "#a84a10", align: "right", story: true });
    }, { r: 46, d: 1.5, edge: who === "Rook" ? "#e9cfb8" : "#f0b96a", metal: 0.1, state: (b) => `${of(b).toFixed(2)}|${b >= HIT}|${moving(b) ? b : 0}` });
    const slabs = { Ava: slab("Ava", () => 49.97, () => false), Milo: slab("Milo", sum, (b) => b > 4.4 && b < 6.3), Rook: slab("Rook", () => 14.97, () => false) };
    const people = { Ava: kit.person("Ava"), Milo: kit.person("Milo"), Rook: kit.person("Rook") };
    const ones = kit.letters("1", 260, { ink: "#ffc53a", metal: 0.5, rough: 0.2, glow: 0.2, env: 1.3 }, { depth: 0.4 });
    const legend = tag(kit, "LEGEND", 100, "#ffffff", 0.25);
    const line = bought(kit, "Milo", "LEGEND rank", "#ffb08f", 124);
    const sign = label(kit, "Top buyers", { size: 54, fill: "#3a1600", ink: "#ffffff" });
    // The same list on the page of the store.
    const page = kit.card(860, 690, (c, b) => {
      box(c, 0, 0, 860, 690, 52, "#241108");
      text(c, "Top buyers", 54, 108, { size: 84, weight: 780, story: true });
      const up = go(b, 17.2, 0.5);
      const glow = b > 18.8 ? hit(b, 18.8, 3) : 0;
      const rows = [["Milo", mix(59.97, 64.96, go(b, 18.6, 0.4)), 0], ["Ava", 49.97, 1 + up], ["Rook", b < 16.9 ? 14.97 : mix(14.97, 54.95, go(b, 16.9, 0.4)), 2 - up]] as const;
      for (const [who, v, n] of [...rows].reverse()) {
        const y = 146 + n * 176;
        box(c, 40, y, 780, 158, 34, n === 0 ? "#ffc53a" : "#43210f");
        if (n === 0 && glow) box(c, 40, y, 780, 158, 34, `rgba(255,255,255,${0.8 * glow})`);
        const place = Math.round(n);
        text(c, String(place + 1), 84, y + 108, { size: 92, weight: 800, ink: n === 0 ? "#3a1600" : INK[place], story: true });
        text(c, who, 180, y + 106, { size: 84, weight: 720, ink: n === 0 ? "#3a1600" : "#fff3e4", story: true });
        text(c, usd(v), 784, y + 106, { size: 80, weight: 760, ink: n === 0 ? "#3a1600" : "#ffd9a8", align: "right", story: true });
      }
    }, { r: 52, d: 0.4, edge: "#5a2a10", metal: 0.1, state: (b) => (b < 16.8 ? 0 : b > 21 ? 1 : b) });
    kit.burst({ at: 0.8, n: 40, inks: ["#ffc53a", "#fff7ee"], from: [-0.4, yOf(0) - 1.1, 1.2], power: 9, size: 0.22, wide: 4, seed: 2 });
    kit.burst({ at: HIT, n: 110, inks: ["#ffc53a", "#fff7ee", "#ff8a24", "#7a2a00"], from: [-0.4, yOf(0), 1.4], power: 15, size: 0.34, wide: 3.4, seed: 5 });
    kit.burst({ at: 10.2, n: 40, inks: ["#ffffff", "#ffc53a"], from: [-0.4, 2.8, 2], power: 7, size: 0.2, wide: 1.6, seed: 6 });
    kit.ground(-6.9, 0.25);
    const cam = path({ y: 0.4, dist: 18.4, yaw: 20, pitch: 9, roll: 0 }, [[0, { yaw: 9, dist: 17.2 }, 2.2], [2.4, { yaw: -10, pitch: 6 }, 3.2], [6, { yaw: 9, dist: 18.4, pitch: 10 }, 1.2], [8.4, { yaw: -6, dist: 17.4 }, 3], [11.6, { yaw: 5 }, 2.2], [13.8, { yaw: 0, y: 0, dist: 17.4, pitch: 3 }, 1.6], [16, { yaw: -7 }, 3]]);
    crowd(kit, [people.Ava, people.Milo, people.Rook]);
    return (b) => {
      const shake = b > 2.4 && b < HIT ? (0.03 + 0.06 * go(b, 4.4, 2)) * (b > 3.4 && b < 4.4 ? 0.3 : 1) : 0;
      const back = go(b, 5.5, 0.55);
      const climb = b < HIT ? 0 : 1;
      const away = go(b, 14.1, 0.95, IN);
      const milo = {
        x: -0.4 + shake * Math.sin(b * 43),
        y: b < HIT - 0.5 ? yOf(1) - 0.7 * back : climb ? yOf(0) + 0.5 * hit(b, HIT, 0.8) : mix(yOf(1) - 0.7, yOf(0) - 0.6, ((b - HIT + 0.5) / 0.5) ** 2),
        z: 0.2 + 1.8 * back * (1 - go(b, 8.4, 0.8)),
      };
      const thrown = b - HIT;
      const hang = Math.min(1, Math.max(0, thrown) / 1.8);
      const ava = thrown < 0 ? { x: -0.4, y: yOf(0) + 9 * fall(b, 0.8, 0.9, 0.02), z: 0, rz: 0, rx: 0 } : { x: -0.4 + 3.4 * Math.sin(Math.PI * hang), y: mix(yOf(0), yOf(1), hang * hang) + 5 * Math.sin(Math.PI * hang), z: -3.2 * Math.sin(Math.PI * hang), rz: -26 * Math.sin(Math.PI * hang), rx: 360 * hang };
      const all = [["Ava", ava], ["Milo", { ...milo, rz: 0, rx: 0 }], ["Rook", { x: -0.4, y: yOf(2), z: 0, rz: 0, rx: 0 }]] as const;
      for (const [who, at] of all) {
        const n = ROW[who];
        const down = 14 * go(b, 14 + 0.08 * n, 0.8, IN);
        stand(slabs[who], { ...at, y: at.y - down, s: away >= 1 ? 0 : 1 });
        const p = people[who];
        // They stand at the right end of their slab, and a little behind it.
        const flying = who === "Ava" && thrown > 0 && hang < 1;
        const hop = who === "Ava" && thrown > 0 ? 1.6 * Math.sin(Math.PI * hang) : 0;
        stand(p, { x: at.x + (who === "Milo" ? 0 : who === "Ava" ? (thrown < 0 ? 0 : mix(0, 3, hang)) : -3), y: at.y + 1.1 + hop - down, z: at.z - 0.2, s: away >= 1 ? 0 : who === "Milo" || (who === "Ava" && b < HIT) ? 1.15 : 0.62, ry: who === "Ava" && flying ? 500 * hang : 12 * Math.sin(b + n) });
        p.pose({ head: { x: who === "Ava" && b > 2.4 && b < HIT ? 0.55 : 0 }, squash: who === "Milo" ? 0.25 * hit(b, HIT, 0.8) : who === "Ava" ? 0.25 * hit(b, 0.8, 0.7) + 0.2 * hit(b, 8.4, 0.6) : 0, armL: flying ? { x: -2.4, z: 0.6 } : undefined, armR: flying ? { x: -2.4, z: -0.6 } : undefined, lean: who === "Milo" && b > 5.5 && b < HIT ? 0.2 : 0 });
      }
      people.Milo.visible &&= b > 2.2;
      if (b < 2.4) people.Rook.visible = false;
      stand(ones, { x: b < HIT ? 3.4 : 3.4, y: yOf(0) + 1.7 + 10 * fall(b, b < HIT ? 0.8 : 8.4, 0.8, 0.02) - 14 * go(b, 14, 0.8, IN), z: 1.2, ry: 20 * hit(b, 0.8, 2) - 12, s: (b >= HIT && b < 7.6) || away >= 1 ? 0 : 0.8 });
      stand(legend, { x: -0.4, y: 3.05 + 9 * fall(b, 10.2, 0.6, 0.02) - 14 * go(b, 14, 0.8, IN), z: 0.6, ry: 16 * hit(b, 10.2, 2), s: b < 9.6 || away >= 1 ? 0 : 0.6 });
      stand(line, { x: mix(-11, -0.4, pop(b, 12.2, 0.6)) + 14 * go(b, 14, 0.6, IN), y: -4.7, z: 2.6, rz: -2, s: b < 12.1 || b > 14.7 ? 0 : 0.86 });
      stand(sign, { x: -2.7, y: yOf(0) + 1.85, z: 0.9, rz: 3, s: b < 1.6 ? 0 : pop(b, 1.6, 0.5) * (1 - go(b, 5.9, 0.4, IN)) });
      const come = 13 * fall(b, 15.4, 0.85, 0.015);
      stand(page, { x: -0.4, y: -1.1 + come, z: 0.6, rx: -14 * hit(b, 15.4, 1), s: b < 14.55 || b >= 20.75 ? 0 : 0.94 });
      const c = cam(b);
      return { ...c, blur: 0.04, bloom: 0.02 };
    };
  },
};
