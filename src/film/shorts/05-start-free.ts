import type { Film } from "../kit/film";
import { clamp, fall, go, hit, IN, mix, path, pop, SURGE, track } from "../kit/ease";
import { box, text, across } from "../kit/paint";
import { stand } from "../gl/things";
import { chat, chatWide } from "../parts/ui";
import { FREE, PRESS } from "../kit/words";
import * as THREE from "three";

// A zero as big as the frame. It rolls away, becomes the knob of a slider, and three columns show what each plan costs at that many sales.
const PLANS = [
  { name: "Free plan", how: "5% of sales", range: "under about $340", fixed: 0, part: 0.05 },
  { name: "Pro plan", how: "$12 + 1.5%", range: "up to about $1,130", fixed: 12, part: 0.015 },
  { name: "Network", how: "$29 + 0%", range: "above that", fixed: 29, part: 0 },
] as const;
const MOST = 2000;
const money = (v: number) => `$${Math.round(v).toLocaleString("en-US")}`;
const sales = track(100, [[6, 200, 1.2], [7.4, 700, 0.8], [9.3, 1600, 0.8], [11.1, 100, 0.7, SURGE]]);
const cost = (i: number, b: number) => PLANS[i].fixed + PLANS[i].part * sales(b);
// The plan that costs the least at the sales of this beat: always the one that is lit.
const best = (b: number) => PLANS.reduce((a, _, i) => (cost(i, b) < cost(a, b) ? i : a), 0);
// The beats the light jumps to another plan.
const JUMPS = [5.8, ...Array.from({ length: 1200 }, (_, i) => 5.8 + i * 0.005).filter((b) => best(b) !== best(b - 0.005))];
const since = (b: number) => JUMPS.filter((at) => at <= b).pop() ?? 5.8;
export const short05: Film = {
  id: "short-05-start-free",
  beats: 26.4,
  card: 20.4,
  wow: 5.8,
  result: 9.5,
  hits: [[0.8, 1], [2.2, 0.4], [7.6, 0.4], [9.5, 0.4], [14.6, 1], [18.3, 0.6]],
  studio: { wall: "#c98a14", lamps: ["#ffffff", "#fff1c9", "#ffd98a"], power: 0.9 },
  sky: { top: "#ffb71f", low: "#ffd566", spot: "#ffe9a6", at: [0.46, 0.45], size: 0.5, power: 0.25 },
  says: [
    { at: -0.15, to: 3.2, rows: ["Sell ranks.", "Pay $0 a month?"], size: 108 },
    { at: 2.2, to: 5.7, rows: ["5% per sale + Stripe fees"], kind: "line", size: 58, y: 1405, weight: 700, plate: "#2a1b02", ink: "#ffffff" },
    { at: 5.9, to: 11.2, rows: ["Cheapest plan", "lights up."] },
    { at: 11.4, to: 16.2, rows: ["Start on Free."], y: 520, size: 136 },
    { at: 11.6, to: 20.4, rows: ["5% per sale + Stripe fees"], kind: "line", size: 58, y: 620, weight: 680 },
    { at: 16.4, to: 20.4, rows: ["Sell your first rank."], y: 520, size: 96 },
  ],
  end: { rows: ["$0 a month."], size: 140, button: "Start for free", fee: FREE, from: { x: 500, y: 1290, w: 800, h: 110, r: 18, fill: "#0b0912" }, flood: ["#ffd566", "#ffb71f"] },
  events: [
    { b: 0.8, what: "a rolling zero slams down around Milo, next to a dollar sign", learn: "the price is $0" },
    { b: 2.2, what: "the fee is stamped under it", learn: "there is a fee for every sale" },
    { b: 4.3, what: "the zero rolls off with Milo in it and the dollar sign tips over", learn: "there is more to compare" },
    { b: 5.9, what: "three columns grow, Free is lit, the zero is the knob of a slider", learn: "what each plan costs depends on sales" },
    { b: 7.6, what: "the light jumps to Pro at about $340", learn: "Pro wins with more sales" },
    { b: 9.5, what: "the light jumps to Network at about $1,130", learn: "Network wins above that" },
    { b: 11.3, what: "the slider is thrown back and Free lights up again", learn: "a new store starts here" },
    { b: 13, what: "the columns of Pro and Network are knocked over", learn: "no need to pay for a plan yet" },
    { b: 14.6, what: "the giant $0 slams down where the columns were", learn: "it costs nothing a month to open" },
    { b: 16.4, what: "Milo jumps out through the zero", learn: "here comes a buyer" },
    { b: 18.3, what: "[VIP] lands over Milo and the chat names the purchase", learn: "he paid and has his rank" },
  ],
  cues: [
    [0.8, "impact", 1], [2.2, "thud", 2], [4.3, "down", 0], [5.9, "thud", 0], [6.9, "swell", -3, 0, 7.6], [7.6, "chime", 1], [8.8, "swell", -3, 0, 9.5], [9.5, "chime", 1], [11.3, "toggle", 4], [13, "snap", 4], [13.3, "thud", 2], [13.7, "swell", 0, 0, 14.6],
    [14.6, "impact", 1], [16.4, "pop", 2], [18.3, "rankup", 3], [18.35, "thud", 2], [20.4, "logo", 2], [24.1, "click", 2],
  ],
  build: (kit) => {
    kit.key.intensity = 2.1;
    kit.key.color.set("#fff6df");
    kit.fill.groundColor.set("#e59a10");
    kit.fill.intensity = 1.1;
    const BASE = -2.3;
    const floor = kit.ground(BASE, 0.2);
    const gold = { ink: "#ff8f00", metal: 0.25, rough: 0.2, env: 1, glow: 0.05 };
    const [sign, zero] = [kit.letters("$", 560, gold, { depth: 0.3 }), kit.letters("0", 560, gold, { depth: 0.3 })];
    const milo = kit.person("Milo");
    const vip = kit.letters("[VIP]", 118, { ink: "#0c9a55", metal: 0.2, rough: 0.26, glow: 0.2 }, { depth: 0.36 });
    const words = [["Milo", "#ffffff"], ["bought", "#b9b3c9"], ["VIP rank", "#58e08f"]] as const;
    const line = kit.card(chatWide(null, words, 128), 128, (c) => chat(c, chatWide(c, words, 128), 128, words), { r: 18 });
    kit.burst({ at: 18.3, n: 46, inks: ["#0c9a55", "#ffffff", "#ffae0d"], from: [0.9, 1.3, 4.4], power: 8, size: 0.2, seed: 8 });
    const knob = kit.letters("0", 120, { ink: "#1f1400", rough: 0.25 }, { depth: 0.4 });
    const cols = PLANS.map(() => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshPhysicalMaterial({ color: "#fff7e2", roughness: 0.35, clearcoat: 0.6, envMapIntensity: 0.7 }));
      m.castShadow = m.receiveShadow = true;
      return kit.add(m);
    });
    const tags = PLANS.map(({ name, how, range }, i) =>
      kit.card(286, 330, (c, b) => {
        const on = best(b) === i;
        box(c, 0, 0, 286, 330, 30, on ? "#7a2be6" : "#2a1b02");
        text(c, name, 143, 74, { size: 58, weight: 760, align: "center", story: true });
        text(c, money(cost(i, b)), 143, 180, { size: 104, weight: 800, align: "center", ink: on ? "#ffffff" : "#ffd36b", story: true });
        const [a, z] = on ? [range.split(" ").slice(0, -1).join(" "), range.split(" ").slice(-1)[0]] : [how, ""];
        text(c, a, 143, z ? 244 : 262, { size: on ? 44 : 45, weight: 640, align: "center", story: true });
        text(c, z, 143, 296, { size: 50, weight: 740, align: "center", story: true });
      }, { r: 30, edge: "#2a1b02", metal: 0.2, state: (b) => `${best(b)}|${Math.round(sales(b))}` }),
    );
    const rail = kit.card(880, 236, (c, b) => {
      box(c, 0, 0, 880, 236, 44, "#fffaf0");
      text(c, "Monthly sales", 50, 82, { size: 56, weight: 640, ink: "#6b4a08", story: true });
      text(c, money(sales(b)), 830, 86, { size: 76, weight: 800, ink: "#1f1400", align: "right", story: true });
      box(c, 50, 122, 780, 20, 10, "#eedcae");
      box(c, 50, 122, Math.max(20, 780 * clamp(sales(b) / MOST)), 20, 10, across(c, 50, 780, "#a75cff", "#7a2be6"));
      text(c, "quickshop fee + plan price, Stripe fees extra", 440, 213, { size: 43, weight: 600, ink: "#6b4a08", align: "center", tight: -0.045, story: true });
    }, { r: 44, edge: "#fffaf0", metal: 0, state: (b) => Math.round(sales(b)) });
    kit.burst({ at: 0.8, n: 44, inks: ["#ffffff", "#ffae0d", "#7a2be6"], from: [0.2, -2.6, 1], power: 10, size: 0.26, seed: 3 });
    kit.burst({ at: 14.6, n: 70, inks: ["#ffffff", "#ffae0d", "#7a2be6"], from: [-0.4, -3, 3], power: 13, size: 0.3, wide: 3, seed: 5 });
    [5.9, 7.6, 9.5].forEach((at, i) => kit.burst({ at, n: 20, inks: ["#7a2be6", "#ffffff"], from: [-3.25 + 2.85 * i, 1.4, 1], power: 6, size: 0.18, seed: 11 + i }));
    const cam = path({ x: 0, y: 0, dist: 16.4, yaw: 10, pitch: 3, roll: 0 }, [[0, { yaw: -7, dist: 15.6 }, 4], [4.5, { yaw: 9, pitch: 5, dist: 17.6 }, 1.3], [5.9, { yaw: -8 }, 1.7], [7.5, { yaw: 7 }, 1.9], [9.4, { yaw: -7 }, 1.8], [11.1, { yaw: 5, dist: 16, pitch: 3 }, 1.8], [14.6, { yaw: -5, dist: 15.2 }, 3], [18.3, { yaw: 4 }, 2]]);
    const level = (i: number, b: number) => 0.3 + 0.024 * cost(i, b);
    kit.finale([sign, zero, milo], (s) => {
      stand(milo, { x: 1.5, y: -14 + 4.1 * pop(s, 1.7, 0.7), z: -0.2, s: 1.5 });
      milo.pose({ head: { x: -0.1 } });
      const in_ = go(s, 0.8, 1.2);
      stand(sign, { x: mix(-14, -2.6, in_), y: -8.9, rz: 160 * (1 - in_), ry: -6 + 8 * Math.sin(s), s: 1 });
      stand(zero, { x: mix(14, 1.4, in_), y: -8.9, rz: -200 * (1 - in_) - 360 * go(s, PRESS, 1.6), ry: 0, s: 1 });
    });
    return (b) => {
      // The hero: the zero comes in as a wheel.
      const inn = go(b, -1.1, 1.9, IN);
      const back = b >= 13.8;
      const drop = fall(b, 14.6, 0.7, 0.03);
      const off = go(b, 4.1, 1.3, IN);
      const zeroX = 1.55;
      const tap = 0.12 * hit(b, 18.3, 0.7);
      if (!back) {
        stand(sign, { x: -2.35 - 0.35 * hit(b, 0.8, 0.8), y: -1.0 - 8 * off, z: 0, rz: 3 * hit(b, 0.8, 1) + 80 * off, ry: -6, s: b < 5.6 ? 1 : 0 });
        stand(zero, { x: mix(11, zeroX, inn) + 0.3 * hit(b, 0.8, 0.8) + 11 * off, y: -1.0, z: 0.1, rz: -360 * (1 - inn) * 0.9 - 300 * off, ry: -6, s: b < 5.6 ? 1 : 0 });
      } else {
        stand(sign, { x: -2.08, y: -1.5 + 12 * drop, z: 3.4, ry: 6, s: 0.7 });
        stand(zero, { x: 1.0, y: -1.5 + 12 * drop - tap, z: 3.5, ry: 6, s: 0.7 });
      }
      // Milo: first the zero comes down around him, at the end he jumps out through it.
      const hop = b > 0.1 && b < 0.9 ? Math.sin(((b - 0.1) / 0.8) * Math.PI) : 0;
      const leap = go(b, 15.9, 0.9, (v) => v);
      if (b < 6) stand(milo, { x: zeroX + 0.15 + 11 * off, y: mix(-3.8, -2.95, go(b, 0.3, 0.5)) + 0.8 * hop, z: 0, s: b < 5.4 ? 1.55 : 0, ry: -16, rz: -300 * off });
      else stand(milo, { x: 1.02, y: mix(-6, -3.05, leap) + 3.4 * Math.sin(Math.PI * leap) - tap, z: mix(-1, 4.3, leap), s: b < 15.9 || b >= 20.4 ? 0 : 1.28, ry: 6 - 12 * go(b, 16.8, 2) });
      const free = hop + (leap < 1 ? Math.sin(Math.PI * leap) : 0);
      milo.pose({ squash: 0.2 * hit(b, 0.85, 0.7) + 0.18 * hit(b, 16.8, 0.6) + 0.16 * hit(b, 18.3, 0.7), head: { x: b < 1.4 ? -0.35 : b > 17 && b < 18.3 ? -0.4 : 0, y: b > 1.4 && b < 4 ? 0.7 * Math.sin((b - 1.4) * 2.2) : 0 }, armL: { x: -1.1 * free }, armR: { x: -1.1 * free + (b > 18.6 ? -2.4 * go(b, 18.6, 0.4) : 0) } });
      stand(vip, { x: 0.9, y: 1.25 + 9 * fall(b, 18.3, 0.6, 0.03), z: 4.2, ry: 18 * hit(b, 18.3, 1.6), s: b < 17.7 || b >= 20.4 ? 0 : 1 });
      const say = pop(b, 18.35, 0.6);
      stand(line, { x: mix(-9, -0.25, say), y: -1.6, z: 5.4, rz: 2, s: b < 18.3 || b >= 20.4 ? 0 : 0.66 });
      // The columns: as high as what the plan costs at these sales.
      const on = best(b);
      const flat = 1 - go(b, 14.5, 0.3);
      cols.forEach((m, i) => {
        const rise = pop(b, 5.2 + i * 0.22, 0.8);
        const high = Math.max(0.01, level(i, b) * rise * flat);
        // The other two are knocked over when they are not needed.
        const over = i ? go(b, 12.8 + i * 0.16, 0.9, IN) : 0;
        const x = -3.25 + 2.85 * i + 7 * over;
        m.visible = b > 5.1 && b < 14.9 && over < 1;
        m.position.set(x, BASE + high / 2 - 3 * over, 0);
        m.rotation.z = -1.5 * over;
        m.scale.set(2.5, high, 1.6);
        const from = since(b);
        const k = on === i ? pop(b, from, 0.7) : i === best(from - 0.02) ? 1 - go(b, from, 0.3) : 0;
        const lit = on === i ? 1 : 0;
        const look = m.material as THREE.MeshPhysicalMaterial;
        look.color.set(lit ? "#8b3fe8" : "#fff3d2");
        look.emissive.set("#8b3fe8");
        look.emissiveIntensity = lit * (0.35 + 0.8 * hit(b, from, 1.2));
        const up = k;
        stand(tags[i], { x, y: BASE + high + 1.75 + 0.25 * up - 4 * over, z: 0.3 + 0.9 * up, rz: -80 * over, ry: 14 * hit(b, from, 0.9) * lit, s: m.visible ? clamp(rise, 0, 1.1) * (0.88 + 0.14 * up) * flat : 0 });
      });
      const r = pop(b, 5.5, 0.8);
      const away = 9 * go(b, 12.9, 0.8, IN);
      stand(rail, { x: -0.4, y: -3.8 - 5 * (1 - r) - away, z: 1.6, rx: -6, s: b > 5.4 && b < 13.8 ? 0.94 : 0 });
      stand(knob, { x: -0.4 + 0.94 * (-3.9 + 7.8 * clamp(sales(b) / MOST)), y: -3.9 - 5 * (1 - r) - away, z: 1.95, rz: -sales(b) * 0.6, s: b > 5.4 && b < 13.8 ? 0.58 : 0 });
      floor.visible = b < 20.4;
      const c = cam(b);
      return { ...c, focus: back ? c.dist - 3 : c.dist, blur: back ? 0.16 : 0.05, bloom: 0.03 };
    };
  },
};
