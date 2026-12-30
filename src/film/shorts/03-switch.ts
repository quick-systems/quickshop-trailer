import type { Film } from "../kit/film";
import { clamp, fall, go, hit, IN, mix, path, pop } from "../kit/ease";
import { box, down, text, tick } from "../kit/paint";
import { stand } from "../gl/things";
import { crowd, bought, rolled, tag, thrown, usd } from "../parts/props";
import { button, SKINS } from "../parts/ui";

// Four plain products come loose from a plain page, turn over in the air and land in a store of their own.
const GOODS = [["VIP rank", "$4.99"], ["MVP rank", "$9.99"], ["LEGEND rank", "$19.99"], ["Flame trail", "$2.99"]] as const;
const PLACES = [[-2.6, 0.75], [1.8, 0.75], [-2.6, -2.35], [1.8, -2.35]] as const;
const LAND = [8.6, 9.1, 9.6, 10.1] as const;
const PRO = ["Pro $12/month + 1.5% + Stripe fees"];
export const short03: Film = {
  id: "short-03-switch",
  beats: 26,
  card: 20,
  ink: () => "#12131c",
  wow: 7.6,
  result: 10.1,
  hits: [[0.8, 0.5], [3.8, 0.9], [5.9, 0.4], [10.1, 0.5], [14.3, 0.3], [16.2, 0.5]],
  studio: { wall: "#dfe4f0", lamps: ["#ffffff", "#ffffff", "#e9ddff"] },
  sky: { top: "#ffffff", low: "#e3e7f1" },
  says: [
    { at: -0.15, to: 3.7, rows: ["Ranks on Tebex", "or CraftingStore?"], size: 100 },
    { at: 3.8, to: 6.4, rows: ["Pro: 1.5% fee."], y: 520 },
    { at: 6.45, to: 9.8, rows: ["Paid to", "your Stripe."] },
    { at: 3.9, to: 7.5, rows: ["$12/month + Stripe fees"], kind: "line", size: 58, y: 690, weight: 680 },
    { at: 9.9, to: 12.3, rows: ["Bring your", "products."] },
    { at: 12.4, to: 20, rows: ["You add commands.", "You handle taxes and disputes."], kind: "line", size: 58, y: 520, weight: 720 },
  ],
  end: { rows: ["Your store.", "Your Stripe."], button: "Try the store", fee: PRO, from: { x: 500, y: 1255, w: 800, h: 190, r: 40, fill: "#17131f" }, flood: ["#ffffff", "#d9d3ee"] },
  events: [
    { b: 0.8, what: "four products are torn loose from a plain page", learn: "these are the products of a store somewhere else" },
    { b: 2.3, what: "the plain page drops away", learn: "the old page is not needed" },
    { b: 3.8, what: "1.5% slams in and pushes the products aside", learn: "the fee on Pro" },
    { b: 5.9, what: "a sale lands in a card called Your Stripe", learn: "$9.99 becomes $9.84 before Stripe's fee" },
    { b: 7.6, what: "a violet store rises and the products take off", learn: "they move somewhere" },
    { b: 8.7, what: "the first product turns over and lands in the store", learn: "a plain product gets the look of the store" },
    { b: 10.1, what: "the last of the four lands", learn: "the whole catalogue is there" },
    { b: 12.2, what: "a command snaps onto every product", learn: "that part is the owner's work" },
    { b: 14.3, what: "Add to cart is pressed on the VIP rank", learn: "a player buys in the new store" },
    { b: 16.2, what: "[VIP] lands over Ava and the chat names it", learn: "it reached the game" },
    { b: 18.1, what: "her payment runs up to $4.92 in Your Stripe", learn: "the money went to the owner" },
  ],
  cues: [
    [0.8, "snap", 4], [0.85, "thud", 0], [2.3, "down", -3], [3.8, "impact", 0], [5.9, "chime", 1], [6.6, "swell", 0, 0, 7.6], ...LAND.map((b, i) => [b, "thud", 1 + i * 0.6, i % 2 ? 0.3 : -0.3] as const), [12.2, "snap", 2], [12.4, "snap", 0], [14.3, "click", 5], [16.2, "rankup", 2], [18.1, "chime", 2], [20, "logo", 2], [23.7, "click", 2],
  ],
  build: (kit) => {
    kit.key.intensity = 1.6;
    kit.fill.intensity = 1.1;
    const page = kit.card(960, 800, (c) => {
      box(c, 0, 0, 960, 800, 14, "#cfd3dc");
      box(c, 0, 0, 960, 76, 14, "#b4bac6");
      [0, 1, 2].forEach((i) => box(c, 28 + i * 40, 26, 24, 24, 12, "#8d94a3"));
    }, { r: 14, edge: "#b4bac6", metal: 0 });
    const shop = kit.card(960, 860, (c, b) => {
      box(c, 0, 0, 960, 860, 44, down(c, 0, 860, "#2a1553", "#140b26"));
      const lit = go(b, 10.9, 0.4);
      text(c, "Blockhaven", 60, 100, { size: 74, weight: 780, ink: lit ? "#ffffff" : "#8d7bb5", story: true });
      box(c, 720, 46, 180, 72, 36, lit ? "#8b3fe8" : "#3a2566");
      text(c, "Store", 810, 98, { size: 46, weight: 680, align: "center" });
    }, { r: 44, edge: "#2a1553", state: (b) => (b < 10.8 ? 0 : b > 11.4 ? 1 : b) });
    const night = { ...SKINS.night, r: 30 };
    const cards = GOODS.map(([name, price], i) =>
      kit.card(410, 286, (c) => {
        box(c, 0, 0, 410, 286, 10, "#f4f5f8", "#aab0bd", 5);
        text(c, name, 30, 84, { size: 56, weight: 560, ink: "#4a4f5c", tight: -0.045 });
        text(c, price, 30, 152, { size: 56, weight: 560, ink: "#4a4f5c" });
        box(c, 30, 190, 350, 70, 6, "#9aa1b0");
        text(c, "Buy", 205, 240, { size: 46, weight: 600, align: "center" });
      }, {
        r: 26, edge: "#3b2470", dense: 2, state: (b) => (b < 11.9 ? 0 : b < 13 ? b : i ? 1 : b < 16 ? b : 2),
        back: (c, b) => {
          box(c, 0, 0, 410, 286, 26, down(c, 0, 286, "#4b2a94", "#24124a"));
          text(c, name, 28, 78, { size: 56, weight: 720, tight: -0.045, story: true });
          text(c, price, 28, 146, { size: 58, weight: 760, ink: "#d9b8ff", story: true });
          const p = pop(b, 12.1 + i * 0.1, 0.5);
          if (p > 0) {
            box(c, 222, 96, 166 * Math.min(1, p), 64, 14, "#0d0718");
            text(c, i === 3 ? "/trail" : "/rank", 305, 142, { size: 42, weight: 600, font: "mono", ink: "#8ff0c0", align: "center" });
          }
          button(c, 24, 178, 362, 86, "Add to cart", night, i ? 0 : b < 14.3 ? go(b, 14, 0.3) : hit(b, 14.3, 0.9), 46);
        },
      }));
    const rate = kit.letters("1.5%", 320, { ink: "#8b3fe8", metal: 0.25, rough: 0.2, glow: 0.12, env: 1.2 }, { depth: 0.34 });
    const stripe = kit.card(860, 200, (c, b) => {
      box(c, 0, 0, 860, 200, 46, "#17131f");
      tick(c, 104, 100, 50, 1, "#635bff");
      text(c, "Your Stripe", 176, 122, { size: 62, weight: 700, story: true });
      text(c, `+${usd(b < 12 ? 9.84 : rolled(b, 18, 0.6, 0, 4.92))}`, 820, 124, { size: 76, weight: 780, ink: "#8ff0c0", align: "right", story: true });
    }, { r: 46, edge: "#17131f", state: (b) => (b < 12 ? 0 : b < 18 ? 2 : b > 18.8 ? 1 : b) });
    const ava = kit.person("Ava");
    const vip = tag(kit, "VIP", 128);
    const line = bought(kit, "Ava", "VIP rank", "#58e08f", 132);
    kit.burst({ at: 3.8, n: 60, inks: ["#8b3fe8", "#c9a4ff", "#17131f"], from: [-0.4, -1.4, 1], power: 11, size: 0.26, seed: 3 });
    kit.burst({ at: 10.1, n: 40, inks: ["#8b3fe8", "#c9a4ff", "#ffffff"], from: [-0.4, -1, 1], power: 9, size: 0.2, wide: 3, seed: 4 });
    kit.ground(-7, 0.12);
    const cam = path({ y: 0, dist: 17.2, yaw: -9, pitch: 4, roll: -2 }, [[0, { dist: 16.2, yaw: 5, roll: 0 }, 3.6], [3.7, { yaw: -8, dist: 17 }, 2], [7.4, { yaw: 14, pitch: 8, dist: 19 }, 1.4], [9.2, { yaw: 0, pitch: 2, dist: 17.4 }, 1.6], [12, { yaw: -7 }, 2.4], [14.2, { yaw: 5, dist: 16.8 }, 3], [17.6, { yaw: -2 }, 2]]);
    crowd(kit, [ava]);
    return (b) => {
      const drop = go(b, 2.2, 0.9, IN);
      stand(page, { x: -0.4, y: -0.75 - 12 * drop, z: -0.2, rx: -40 * drop, rz: 2 * hit(b, 0.8, 0.8) + 14 * drop, s: b < 3.2 ? 1 : 0 });
      const rise = pop(b, 7.5, 0.9);
      const sink = go(b, 15.3, 0.7, IN);
      stand(shop, { x: -0.4, y: mix(-13, -0.95, rise) - 13 * sink, z: -0.35, rx: -30 * sink, s: b > 7.4 && sink < 1 ? 0.95 : 0 });
      cards.forEach((card, i) => {
        const [x, y] = PLACES[i];
        const loose = pop(b, 0.75 + i * 0.06, 0.7);
        const side = i % 2 ? 1 : -1;
        const float = Math.sin(b * 1.7 + i * 2);
        const push = go(b, 3.7, 0.8);
        const away = { x: side * 6.6, y: i < 2 ? 1.6 : -4.6, z: -1.5 };
        const from = { x: mix(x, away.x, push), y: mix(y, away.y, push), z: mix(0.1 + 1.6 * loose, away.z, push) };
        const at = LAND[i];
        const { x: X, y: Y, z: Z, p } = thrown(b, at - 1.1, 1.1, from, { x: x, y: y - 0.55, z: 0.1 }, i < 2 ? 1.6 : 2.4, (v) => v * v * (3 - 2 * v));
        const turn = go(b, at - 1, 1, (v) => v * v * (3 - 2 * v));
        const press = i ? 0 : hit(b, 14.3, 0.9);
        stand(card, { x: X, y: Y + 0.14 * float * loose * (1 - p) - 13 * sink, z: Z + 2.6 * Math.sin(Math.PI * p) + (i ? 0 : 0.7 * go(b, 13.6, 0.5) * (1 - go(b, 15.4, 0.6))), rz: side * 7 * loose * (1 - p), rx: (i < 2 ? -8 : 10) * loose * (1 - p), ry: 180 * turn + side * 9 * loose * (1 - p), s: (1 - 0.18 * push * (1 - p)) * (1 + 0.1 * hit(b, at, 0.6) - 0.05 * press) * (i ? 1 : 1 + 0.08 * go(b, 13.6, 0.5) * (1 - go(b, 15.4, 0.6))) });
      });
      const small = go(b, 5.6, 0.7);
      const out = go(b, 7.4, 0.5, IN);
      stand(rate, { x: -0.4, y: mix(-1.2, 0.1, small) + 12 * fall(b, 3.8, 0.6, 0.03) - 0, z: 1.2, ry: 16 * hit(b, 3.8, 2) - 5, s: b < 3.2 || b > 8 ? 0 : (1 - 0.14 * small) * (1 - out) });
      const back = go(b, 17.4, 0.7);
      stand(stripe, { x: -0.4 + 14 * out * (1 - (b > 16 ? 1 : 0)), y: b > 16 ? -2.4 - 6 * (1 - back) : -2.9 - 9 * fall(b, 5.9, 0.6, 0.03), z: 1.8, rz: b > 16 ? 0 : -2, s: b < 5.3 || (b > 8 && b < 17.3) || b >= 20 ? 0 : 1 + 0.06 * hit(b, 18.1, 0.8) });
      const say = pop(b, 16.2, 0.6);
      stand(line, { x: mix(9, -0.4, say) - 14 * go(b, 17.5, 0.6, IN), y: -2.4, z: 2, rz: -2, s: b < 16.1 || b > 18.2 ? 0 : 0.95 });
      const up = pop(b, 15.7, 0.7);
      stand(ava, { x: -0.4, y: mix(-12, -2.6, clamp(up, 0, 1.2)), z: 0, s: b < 15.6 || b > 21 ? 0 : 2.05, ry: -10 + 12 * Math.sin(b * 0.8) });
      stand(vip, { x: -0.4, y: 2.35 + 9 * fall(b, 16.2, 0.6, 0.02), z: 0.4, s: b < 15.6 || b > 21 ? 0 : 1, ry: 16 * hit(b, 16.2, 2) });
      ava.pose({ armR: { x: -2.6 * go(b, 16.4, 0.4), z: 0.25 * Math.sin(b * 5) }, head: { x: -0.1 } });
      const c = cam(b);
      return { ...c, blur: 0.05, bloom: 0.02 };
    };
  },
};

