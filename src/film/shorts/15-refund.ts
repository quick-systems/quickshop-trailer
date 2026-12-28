import type { Film } from "../kit/film";
import { clamp, fall, go, hit, IN, mix, path, pop } from "../kit/ease";
import { box, down, text, tick } from "../kit/paint";
import { fill, isle, merge } from "../gl/blocks";
import { stand } from "../gl/things";
import { bought, crowd, label, tag, usd } from "../parts/props";
import { FREE } from "../kit/words";
import { button, field, SKINS } from "../parts/ui";

// The purchase lies along one line: the game, the payment, the buyer's card. The lens runs along it backwards.
const [GAME, PAY, BANK]: number[] = [0, -15, -30];
const BACK = 4.5;
const smooth = (v: number) => v * v * (3 - 2 * v);
const night = { ...SKINS.night, r: 36 };
export const short15: Film = {
  id: "short-15-refund",
  beats: 26.4,
  card: 20.4,
  dark: true,
  wow: BACK,
  result: 7.2,
  freeze: [3.6, 4.4],
  hits: [[0.7, 0.6], [2.6, 0.4], [7.2, 1], [12.8, 0.5], [14.7, 0.35], [18.4, 0.6]],
  studio: { wall: "#10081f", lamps: ["#ffffff", "#b77cff", "#7c3aed"] },
  sky: { top: "#07040d", low: "#1c0e38", spot: "#6d28d9", at: [0.46, 0.42], size: 0.5, power: 0.6 },
  says: [
    { at: -0.15, to: 4.4, rows: ["Wrong purchase?", "Rewind."], size: 106 },
    { at: 7.2, to: 9.1, rows: ["He's refunded."], y: 520, size: 116 },
    { at: 9.2, to: 13.9, rows: ["The rank stays until you remove it.", "Stripe keeps its fee."], kind: "line", size: 50, y: 510, weight: 700 },
    { at: 14.5, to: 18.2, rows: ["We return", "our 5%."] },
    { at: 18.4, to: 20.4, rows: ["Fixed."], y: 530, size: 150 },
    { at: 14.7, to: 18.3, rows: FREE, kind: "line", y: 690 },
  ],
  end: { rows: ["Refund in", "one click."], button: "Start for free", fee: FREE, from: { x: 500, y: 1270, w: 800, h: 130, r: 20, fill: "#0b0912" }, flood: ["#4a1f9e", "#0f0722"] },
  events: [
    { b: 0.7, what: "the order slams in under Milo: LEGEND rank, $19.99", learn: "he has bought the wrong thing" },
    { b: 2.6, what: "the Refund button is pressed", learn: "the owner gives the money back" },
    { b: 4.5, what: "everything starts to run backwards", learn: "the purchase is being undone" },
    { b: 5.9, what: "the green Paid turns back into a Pay button, the name is erased", learn: "the payment is taken back" },
    { b: 7.2, what: "$19.99 slams onto Milo's bank card", learn: "he has his money" },
    { b: 9, what: "back in the game, [LEGEND] is still over Milo", learn: "a refund does not take the rank away" },
    { b: 11, what: "a small slab with the Stripe fee stays on the order", learn: "that part does not come back" },
    { b: 12.8, what: "Remove is pressed and [LEGEND] falls apart", learn: "the owner removes the rank" },
    { b: 14.7, what: "a violet +$1.00 lands in Your Stripe", learn: "quickshop gives its fee back" },
    { b: 16.6, what: "the chat says that Milo bought the MVP rank", learn: "he buys the right one" },
    { b: 18.4, what: "[MVP] lands over Milo", learn: "now he has what he wanted" },
  ],
  cues: [
    [0.7, "impact", -1], [2.6, "click", 6], [2.65, "thud", 0], [BACK, "snap", 2], [BACK, "sweep", 6, 0, 7.1], ...[0, 1, 2, 3].map((i) => [5.7 + i * 0.16, "key", 3] as const), [7.2, "impact", 1], [7.24, "chime", 3], [9, "whoosh", -4], [11, "thud", 0], [12.8, "click", 4], [12.85, "crumble", 2, 0, 14.4], [14.7, "chime", 1], [16.6, "pop", 2], [18.4, "impact", -3], [18.42, "rankup", 2], [21, "logo", 2], [24.7, "click", 2],
  ],
  build: (kit) => {
    kit.key.color.set("#eadcff");
    kit.key.intensity = 1.9;
    kit.fill.color.set("#9572f2");
    kit.fill.groundColor.set("#190d33");
    kit.fill.intensity = 0.8;
    const land = kit.world(merge(isle(5, 4, "pale", "brick", 11), fill([-1, 1, -4], [1, 1, -4], "violet"), [[-4, 1, 1, "lamp"], [4, 1, 1, "lamp"]]));
    const milo = kit.person("Milo");
    const legend = kit.crumbs("[LEGEND]", 112, { ink: "#ff6a4d", rough: 0.3, glow: 0.3 }, { rows: 18, deep: 3 });
    const mvp = tag(kit, "MVP", 140, "#ffc53a", 0.35);
    const bill = kit.card(860, 500, (c, b) => {
      box(c, 0, 0, 860, 500, 46, "#ffffff");
      text(c, "LEGEND rank", 50, 112, { size: 78, weight: 740, ink: "#17131f", story: true });
      text(c, "$19.99", 810, 112, { size: 78, weight: 760, ink: "#17131f", align: "right", story: true });
      const back = b >= 7;
      box(c, 46, 158, 768, 116, 26, back ? "#efe6ff" : "#def6e8");
      if (!back) tick(c, 108, 216, 34, 1);
      text(c, back ? "Refunded" : "Paid", back ? 84 : 164, 240, { size: 66, weight: 700, ink: back ? "#6d22cf" : "#0f7a44", story: true });
      const out = b >= 12.8;
      const press = back ? (out ? hit(b, 12.8, 0.9) : go(b, 12.5, 0.3)) : b < 2.6 ? go(b, 2.3, 0.3) : hit(b, 2.6, 0.9);
      button(c, 46, 310, 768, 146, back ? (out ? "Rank removed" : "Remove rank") : "Refund", { ...SKINS.day, act: back && out ? "#8a80a0" : "#8b3fe8" }, press, 74);
    }, { r: 46, d: 0.3, edge: "#e6dcff", metal: 0, state: (b) => (b < 2.2 ? 0 : b < 3.6 ? b : b < 7 ? 1 : b < 12.4 ? 2 : b < 13.8 ? b : 3) });
    const line = bought(kit, "Milo", "MVP rank", "#ffc53a");
    // Halfway: the payment, which runs backwards.
    const sheet = kit.card(800, 760, (c, b) => {
      box(c, 0, 0, 800, 760, 50, night.bg);
      text(c, "Total", 56, 124, { size: 76, weight: 620, ink: night.soft });
      text(c, "$19.99", 744, 126, { size: 96, weight: 780, align: "right", story: true });
      const left = Math.max(0, 4 - Math.max(0, Math.floor((b - 5.7) / 0.16)));
      field(c, 50, 190, 700, 150, "Milo".slice(0, left), night, { on: true, caret: b > 5.7 });
      const paid = b < 5.9;
      box(c, 50, 400, 700, 280, 48, paid ? down(c, 400, 280, "#25cf78", "#12a45a") : "#635bff");
      if (paid) tick(c, 230, 540, 78, 1, "rgba(255,255,255,.25)");
      text(c, paid ? "Paid" : "Pay $19.99", paid ? 340 : 400, 584, { size: paid ? 130 : 104, weight: 780, align: paid ? "left" : "center", story: true });
    }, { r: 50, d: 0.3, edge: "#3a2f55", state: (b) => (b < 5.6 ? 0 : b > 6.6 ? 1 : b) });
    const bank = kit.card(860, 540, (c, b) => {
      box(c, 0, 0, 860, 540, 48, down(c, 0, 540, "#5a5f78", "#2b2e40"));
      box(c, 60, 70, 130, 100, 20, "#ffd27a");
      text(c, "Milo's card", 806, 140, { size: 62, weight: 640, align: "right" });
      const p = go(b, 7.2, 0.8);
      text(c, `+${usd(19.99 * p)}`, 430, 372, { size: 170, weight: 800, align: "center", ink: "#8ff0c0", story: true });
      text(c, "•••• 4242", 60, 484, { size: 56, weight: 560, ink: "#c9cde0" });
    }, { r: 48, d: 0.3, edge: "#6a6f8a", metal: 0.4, state: (b) => (b < 7.2 ? 0 : b > 8.2 ? 1 : b) });
    const money = kit.letters("$19.99", 210, { ink: "#ffd66b", metal: 0.4, rough: 0.2, glow: 0.25, env: 1.2 }, { depth: 0.4 });
    // Two arrows of blocks that point the way the film runs.
    const arrow = (at: number) => kit.world(fill([0, -3, 0], [3, 3, 0], (x, y) => (Math.abs(y) <= 3 - x ? "violet" : null)).map(([x, y, z, k]) => [at - x, y, z, k] as const), { size: 0.96 });
    const arrows = [arrow(0), arrow(4)];
    const fee = label(kit, "Stripe fee: kept", { size: 66, fill: "#ffffff", ink: "#4c45c9" });
    const stripe = kit.card(860, 240, (c) => {
      box(c, 0, 0, 860, 240, 50, "#ffffff");
      text(c, "Your Stripe", 54, 150, { size: 78, weight: 720, ink: "#4c45c9", story: true });
      text(c, "+$1.00", 806, 152, { size: 100, weight: 800, ink: "#0f8a4c", align: "right", story: true });
    }, { r: 50, d: 0.3, edge: "#e6dcff", metal: 0 });
    kit.burst({ at: 7.2, n: 80, inks: ["#ffd66b", "#8ff0c0", "#ffffff"], from: [BANK - 0.4, -1.2, 1.4], power: 13, size: 0.25, wide: 3, seed: 3 });
    kit.burst({ at: 14.7, n: 36, inks: ["#a855f7", "#ffffff"], from: [-0.4, -2.6, 2.6], power: 8, size: 0.2, wide: 3, seed: 4 });
    kit.burst({ at: 18.4, n: 50, inks: ["#ffc53a", "#ffffff", "#a855f7"], from: [-0.4, 2, 2], power: 9, size: 0.22, wide: 1, seed: 5 });
    const cam = path({ x: GAME, y: 0, dist: 16.4, yaw: 10, pitch: 5, roll: 0 }, [
      [0, { yaw: -4, dist: 15.8 }, 3.6], [BACK, { x: PAY, yaw: -16, dist: 18 }, 1.3, smooth], [5.9, { x: BANK, yaw: 10, dist: 16.8, pitch: 4 }, 1.2, smooth], [7.3, { yaw: 3 }, 1.6],
      [8.4, { x: GAME, yaw: -8, dist: 16.6, pitch: 6 }, 1.0, smooth], [10, { yaw: 5 }, 2.8], [12.7, { yaw: -5, dist: 15.8 }, 2], [16.4, { yaw: 5, dist: 16.4 }, 3],
    ]);
    crowd(kit, [milo], [mvp], (s, y) => stand(mvp, { x: -0.4, y: y + 8.7, z: 0.6, ry: 10 * Math.sin(s), s: s < 1 ? 0 : 0.66 }));
    return (b) => {
      const y0 = -3.1;
      stand(land, { x: -0.4, y: y0 - 0.5, z: -3, ry: -5 });
      stand(milo, { x: -0.4, y: y0, z: -0.6, s: 2.1, ry: 5 * Math.sin(b * 0.6) });
      const no = b < 4.4 ? Math.sin(b * 7) * 0.45 * go(b, 0.9, 0.4) : 0;
      milo.pose({ head: { y: no, x: b > 17.4 && b < 18.4 ? -0.45 : 0 }, squash: 0.22 * hit(b, 18.4, 0.7) });
      const t = b - 12.8;
      legend.position.set(-0.4, 1.95, 0);
      legend.visible = t < 1.8;
      legend.put((h) => {
        if (t <= 0) return { y: h.y + 0.05 * Math.sin(b * 2 + h.x) };
        const late = Math.max(0, t - 0.5 * h.u);
        const s = 1 - clamp((late - 0.6) / 0.7);
        return s <= 0 ? null : { x: h.x + (h.r - 0.5) * 3 * late, y: h.y + 1.2 * late - 6.5 * late * late, z: h.z + 3 * late * ((h.r * 7) % 1), rx: 7 * late, ry: 5 * late * h.r, s };
      });
      const gone = go(b, 14, 0.5, IN);
      stand(bill, { x: -0.4, y: -3.25 - 9 * gone, z: 3.4 + (b < 2 ? 8 * fall(b, 0.7, 1, 0.01) : 0), s: gone >= 1 ? 0 : 0.8, rx: -5, rz: 2 * hit(b, 2.6, 0.8) });
      const f = smooth(clamp((b - 11) / 0.4));
      stand(fee, { x: 1.15, y: -2.92, z: 3.8 + 6 * (1 - f), rz: 0, s: b < 11 || b > 14.3 ? 0 : 0.6 * (1 - gone) });
      const run = smooth(clamp((b - BACK) / 2.6));
      stand(money, { x: mix(GAME + 1, BANK - 0.4, run), y: 0.4 + 2.2 * Math.sin(Math.PI * run) - 1.4 * run, z: 3.4 - 1.6 * run, ry: -24 * Math.sin(Math.PI * run), s: b < BACK || b > 7.2 ? 0 : 0.95 });
      arrows.forEach((o, i) => stand(o, { x: mix(PAY + 7, BANK + 5, smooth(clamp((b - BACK) / 2.3))) + i * 0.2, y: 3.4, z: -5, s: b < BACK || b > 7.6 ? 0 : 0.9 }));
      stand(sheet, { x: PAY - 0.4, y: -1.1, z: 0, ry: 12 * Math.sin(b), s: b < 4 || b > 9.6 ? 0 : 1 });
      stand(bank, { x: BANK - 0.4, y: -1.2 - 0.3 * hit(b, 7.2, 0.7), z: 0.4, rx: 14 * hit(b, 7.2, 0.9), rz: -3, s: b < 5 || b > 9.6 ? 0 : 1 });
      const p = pop(b, 14.3, 0.6);
      const off = go(b, 16.3, 0.5, IN);
      stand(stripe, { x: mix(12, -0.4, p) - 13 * off, y: -1.75, z: 3, s: b < 14.2 || off >= 1 ? 0 : 0.86 * (1 + 0.05 * hit(b, 14.7, 0.7)) });
      stand(line, { x: mix(12, -0.4, pop(b, 16.6, 0.6)), y: -2.15, z: 3, rz: -2, s: b < 16.5 || b >= 20.4 ? 0 : 0.84 });
      stand(mvp, { x: -0.4, y: 1.95 + 9 * fall(b, 18.4, 0.6, 0.02), z: 0, ry: 16 * hit(b, 18.4, 2), s: b < 17.8 || b >= 22 ? 0 : 0.95 });
      const c = cam(b);
      return { ...c, blur: 0.05, focus: c.dist - 1, bloom: 0.08 + 0.1 * hit(b, 7.2, 1.4) };
    };
  },
};
