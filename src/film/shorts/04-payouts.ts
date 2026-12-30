import type { Film } from "../kit/film";
import { clamp, fall, go, hit, IN, mix, path, pop, track } from "../kit/ease";
import { box, text, tick } from "../kit/paint";
import { stand } from "../gl/things";
import { bought, crowd, label, tag, usd } from "../parts/props";
import { FREE } from "../kit/words";


// A price as tall as the frame is made of blocks. Five of a hundred break off, the rest falls into the owner's Stripe.
const total = track(0, [[10.6, 9.49, 0.7], [14.5, 14.23, 0.5], [16.4, 33.22, 0.6]]);
const smooth = (v: number) => v * v * (3 - 2 * v);
export const short04: Film = {
  id: "short-04-payouts",
  beats: 26,
  card: 20,
  dark: true,
  wow: 4.2,
  result: 7.2,
  hits: [[0.8, 0.9], [4.2, 1], [10.6, 0.7], [14.5, 0.35], [16.4, 0.5]],
  studio: { wall: "#0b5c3b", lamps: ["#ffffff", "#d6ffe9", "#8bf0bd"], power: 0.9 },
  sky: { top: "#0a7a4c", low: "#22b877", spot: "#7dffc1", at: [0.46, 0.45], size: 0.5, power: 0.16 },
  says: [
    { at: -0.15, to: 4.1, rows: ["You sell a", "$9.99 rank."], size: 124 },
    { at: 7.2, to: 12.3, rows: ["$9.49 to", "your Stripe."] },
    { at: 7.3, to: 12.6, rows: ["Before Stripe's fee"], kind: "line", size: 58, y: 700, weight: 680 },
    { at: 14.6, to: 20, rows: ["Your money.", "Your Stripe."] },
  ],
  end: { rows: ["Get paid", "directly."], button: "Start for free", fee: FREE, from: { x: 500, y: 1120, w: 800, h: 350, r: 44, fill: "#ffffff" }, flood: ["#16a367", "#075a38"] },
  events: [
    { b: 0.8, what: "the price of $9.99 slams down", learn: "this is one sale" },
    { b: 1.5, what: "one corner of it turns violet and shakes", learn: "a small part belongs to somebody else" },
    { b: 2.9, what: "the violet corner breaks loose", learn: "that part is taken off" },
    { b: 4.2, what: "the price bursts and the violet part flies off", learn: "the sale is being split" },
    { b: 5.7, what: "the violet blocks become $0.50, quickshop, 5%", learn: "that is all quickshop takes on Free" },
    { b: 7.2, what: "the white blocks become $9.49", learn: "the rest is the owner's" },
    { b: 8.9, what: "a safe called Your Stripe comes up", learn: "where the money goes" },
    { b: 10.6, what: "$9.49 drops into the safe and its number runs up", learn: "it goes straight there" },
    { b: 12.7, what: "Milo comes up with [MVP] over him and the chat names it", learn: "the buyer has what he paid for" },
    { b: 14.5, what: "$4.74 falls in, the safe shows $14.23", learn: "the next sale works the same" },
    { b: 16.4, what: "$18.99 falls in, the safe shows $33.22", learn: "it adds up in the owner's account" },
    { b: 18.4, what: "a green tick lands on the safe", learn: "all of it is with the owner" },
  ],
  cues: [
    [0.8, "impact", 1], [1.5, "snap", -2], [2.9, "snap", 2], [3.2, "swell", 0, 0, 4.2], [4.2, "impact", 0], [4.25, "crumble", 2, 0, 6.6], [5.7, "pop", 2], [7.2, "thud", 2], [8.9, "thud", 1], [10.6, "impact", -3], [10.65, "chime", 3], [12.7, "rankup", 0], [14.5, "chime", 0], [16.4, "chime", 2], [18.4, "toggle", 4], [20, "logo", 2], [23.7, "click", 2],
  ],
  build: (kit) => {
    kit.key.intensity = 2;
    kit.fill.color.set("#eafff4");
    kit.fill.groundColor.set("#0a6b43");
    kit.fill.intensity = 1;
    const white = { ink: "#fbfff9", rough: 0.35, env: 0.8 };
    const violet = { ink: "#8b3fe8", rough: 0.3, env: 1, glow: 0.25 };
    const price = kit.crumbs("$9.99", 222, white, { rows: 22, deep: 4 });
    const chip = kit.crumbs("$9.99", 222, violet, { rows: 22, deep: 4 });
    const rest = kit.crumbs("$9.49", 222, white, { rows: 22, deep: 4 });
    const fee = kit.crumbs("$0.50", 170, violet, { rows: 16, deep: 3 });
    rest.visible = fee.visible = false;
    const restHomes = rest.homes;
    // The top right corner of the last figure is a twentieth of the price.
    const edge = Math.max(...price.homes.map((h) => h.x));
    const near = price.homes.map((h) => Math.hypot(edge - h.x, 1.1 - h.y)).sort((a, z) => a - z)[Math.round(price.homes.length * 0.05)];
    const small = (h: { x: number; y: number }) => Math.hypot(edge - h.x, 1.1 - h.y) <= near;
    const who = label(kit, "quickshop 5%", { size: 60, fill: "#8b3fe8", ink: "#ffffff" });
    const safe = kit.card(860, 380, (c, b) => {
      box(c, 0, 0, 860, 380, 48, "#ffffff");
      text(c, "Your Stripe", 56, 118, { size: 76, weight: 700, ink: "#4c45c9", story: true });
      text(c, usd(total(b)), 56, 296, { size: 156, weight: 800, ink: "#0c2b1f", story: true });
      const p = go(b, 18.4, 0.5);
      if (p > 0) tick(c, 720, 110, 74 * Math.min(1, pop(b, 18.4, 0.5)), p);
    }, { r: 48, d: 0.5, edge: "#e6efe9", metal: 0, state: (b) => `${total(b).toFixed(2)}|${b > 18.3 && b < 19 ? b : b > 18.3}` });
    const more = [["$4.74", 14.5], ["$18.99", 16.4]].map(([w, at]) => ({ at: at as number, o: kit.letters(w as string, 170, { ink: "#fbfff9", rough: 0.3 }, { depth: 0.4 }) }));
    const milo = kit.person("Milo");
    const mvp = tag(kit, "MVP", 104, "#ffc53a", 0.3);
    const line = bought(kit, "Milo", "MVP rank", "#ffc53a");
    kit.burst({ at: 0.8, n: 40, inks: ["#ffffff", "#bff5d9"], from: [-0.4, -2.6, 1], power: 10, size: 0.24, wide: 4, seed: 3 });
    kit.burst({ at: 4.2, n: 60, inks: ["#8b3fe8", "#c9a4ff", "#ffffff"], from: [2.6, 0.4, 1], power: 11, size: 0.22, seed: 4 });
    kit.burst({ at: 10.6, n: 50, inks: ["#ffffff", "#bff5d9", "#635bff"], from: [-0.4, -1.2, 1], power: 9, size: 0.2, wide: 3, seed: 5 });
    const floor = kit.ground(-6.2, 0.25);
    const cam = path({ y: 0, dist: 17.4, yaw: 11, pitch: 5, roll: 0 }, [[0, { yaw: -5, dist: 16.4 }, 4], [4.2, { yaw: 12, dist: 18.6, pitch: 8 }, 1.2], [6.6, { yaw: -5, dist: 17, pitch: 4 }, 2.2], [10.4, { yaw: 6, dist: 16.6 }, 2], [12.6, { yaw: -6, dist: 17.4 }, 2.6], [15.6, { yaw: 5 }, 2.6]]);
    crowd(kit, [milo], [mvp], (s, y) => stand(mvp, { x: -0.4, y: y + 8.7, z: 0.6, ry: 10 * Math.sin(s), s: s < 1 ? 0 : 0.9 }));
    return (b) => {
      const y0 = -0.6;
      const near0 = 8.5 * fall(b, 0.8, 1.15, 0.02);
      const shiver = b > 1.5 && b < 4.2 ? 0.05 + 0.05 * go(b, 1.5, 2.6) : 0;
      price.position.set(-0.4, y0, near0);
      chip.position.set(-0.4, y0, near0);
      price.visible = b < 8.95 + 1.8;
      chip.visible = b > 1.5 && b < 6;
      const burst = b - 4.2;
      if (b < 4.2) {
        price.put((h) => (b > 1.5 && small(h) ? null : {}));
        const out = pop(b, 1.5, 0.5) * 0.35 + pop(b, 2.9, 0.5) * 0.6;
        chip.put((h, n) => (small(h) ? { x: h.x + out + shiver * Math.sin(b * 40 + n), y: h.y + out + shiver * Math.cos(b * 37), z: h.z + out } : null));
      } else {
        // Every white block flies out, and comes back as the smaller number.
        const drop = go(b, 9.7, 0.9, IN);
        price.put((h, n) => {
          if (small(h)) return null;
          const to = restHomes[Math.floor((n / price.homes.length) * restHomes.length)];
          const k = 1 - Math.exp(-3 * burst);
          const back = smooth(clamp((b - 5.4 - 0.7 * h.u - 0.25 * h.r) / 0.9));
          const [X, Y, Z] = [h.x * (1 + 0.3 * k) + (h.r - 0.5) * 1.5 * k, h.y * (1 + 0.5 * k) + (((h.r * 7) % 1) - 0.4) * 1.7 * k - 0.35 * burst ** 2, h.z + (((h.r * 13) % 1) - 0.3) * 5 * k];
          return { x: mix(X, to.x * 0.88, back), y: mix(Y, to.y * 0.88, back) - 7 * drop, z: mix(Z, to.z, back), rx: 6 * k * (1 - back) * h.r, ry: 5 * k * (1 - back), s: drop >= 1 ? 0 : mix(1, 0.88, back) };
        });
        chip.put((h, n) => {
          if (!small(h)) return null;
          const k = smooth(clamp(burst / 1.5));
          return { x: mix(h.x, 0 + 1.6 * (h.r - 0.5), k), y: mix(h.y, -3.0 + 0.8 * (((n * 7) % 10) / 10 - 0.5), k) + 1.4 * Math.sin(Math.PI * k), z: h.z + 2 * Math.sin(Math.PI * k), rx: 9 * k, ry: 7 * k * h.r, s: 1.2 };
        });
      }
      // What quickshop keeps, up in the corner, and gone when the money moves on.
      const come = clamp((b - 5.2) / 0.9);
      const leave = go(b, 8.4, 0.6, IN);
      fee.visible = b > 5.2 && b < 9.1;
      fee.position.set(-0.4, -3.45 - 6 * leave, 0.6);
      if (fee.visible) fee.put((h) => ({ x: mix(0.7 + 3 * (h.r - 0.5), h.x, smooth(come)), y: mix(2 * (((h.r * 9) % 1) - 0.5), h.y, smooth(come)), rx: 5 * (1 - come), s: come }));
      stand(who, { x: -0.4, y: -5.15 - 6 * leave, z: 0.8, s: b < 5.7 || b > 9.1 ? 0 : pop(b, 5.7, 0.5) });
      const up = pop(b, 8.7, 0.8);
      const bump = 0.35 * hit(b, 10.6, 0.7) + 0.16 * hit(b, 14.5, 0.6) + 0.2 * hit(b, 16.4, 0.6);
      stand(safe, { x: -0.4, y: mix(-11, -3.1, up) + 1.5 * go(b, 14, 0.8) - bump, z: 1.4, rx: -3, s: b < 8.6 ? 0 : 0.94 });
      for (const { at, o } of more) {
        const p = clamp((b - at + 0.9) / 0.9);
        stand(o, { x: -0.4 + (at > 15 ? 1.6 : -1.8) * (1 - p), y: mix(9, -0.8, p ** 2), z: 0.2, rz: (at > 15 ? -16 : 14) * (1 - p), s: p <= 0 || p >= 1 ? 0 : 1 });
      }
      const jump = pop(b, 12.6, 0.7);
      const gone = go(b, 14, 0.5, IN);
      stand(milo, { x: -0.4, y: mix(-6, -1.35, jump) - 6 * gone, z: 0.2, s: b < 12.5 || b > 14.6 ? 0 : 1.75, ry: -8 + 10 * Math.sin(b) });
      milo.pose({ armR: { x: b < 14 ? -2.5 * go(b, 12.9, 0.4) : 0, z: 0.25 * Math.sin(b * 5) }, head: { x: -0.08 } });
      stand(mvp, { x: -0.4, y: mix(-5, 2.8, jump) - 8 * gone, z: 0.5, s: b < 12.5 || b > 14.4 ? 0 : 0.86, ry: 16 * hit(b, 12.7, 2) });
      stand(line, { x: mix(-10, -0.4, pop(b, 12.8, 0.6)) + 14 * gone, y: -0.75, z: 2.6, s: b < 12.7 || b > 14.6 ? 0 : 0.86 });
      floor.visible = b < 20;
      const c = cam(b);
      return { ...c, blur: 0.05, bloom: 0.03 };
    };
  },
};

