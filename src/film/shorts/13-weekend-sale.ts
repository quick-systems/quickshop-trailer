import type { Film } from "../kit/film";
import { clamp, fall, go, hit, IN, mix, path, pop } from "../kit/ease";
import { box, text } from "../kit/paint";
import { stand } from "../gl/things";
import { bought, crowd, label, tag } from "../parts/props";
import { PAID } from "../kit/words";

// A clock and a price as wide as the frame. At 18:00 the clock hits the price, and on Sunday it snaps back.
const FRI = 6.2;
const SUN = 14.6;
const smooth = (v: number) => v * v * (3 - 2 * v);
const clockAt = (b: number) => (b < 0.7 ? "17:58" : b < 3 ? "17:59" : b < 10.4 ? "18:00" : b < SUN - 0.9 ? "22:00" : b < SUN ? "23:59" : "00:00");
const dayAt = (b: number) => (b < 10.4 ? "Friday" : b < 12.5 ? "Saturday" : b < SUN ? "Sunday" : "Monday");
export const short13: Film = {
  id: "short-13-weekend-sale",
  beats: 26,
  card: 20,
  dark: true,
  wow: 4.9,
  result: 6.9,
  drop: FRI,
  freeze: [5.1, 5.9],
  hits: [[0.7, 0.35], [3, 0.6], [FRI, 1], [10.4, 0.25], [SUN, 0.8]],
  studio: { wall: "#8a2b5c", lamps: ["#ffffff", "#ffd3e6", "#ffb08a"], power: 0.8 },
  sky: { top: "#5a1d5e", low: "#f0709b", spot: "#ffb48a", at: [0.46, 0.3], size: 0.7, power: 0.35 },
  says: [
    { at: -0.15, to: 5.8, rows: ["Friday, 18:00.", "Watch the price."], size: 114 },
    { at: 6.9, to: 10.3, rows: ["Sale on."], y: 520, size: 160 },
    { at: 10.4, to: 14.5, rows: ["You set it once."], y: 520, size: 118 },
    { at: 14.7, to: 20, rows: ["Sale over.", "By itself."] },
    { at: 7.1, to: 20, rows: ["Needs Pro or Network"], kind: "line", size: 58, y: 690, weight: 720, plate: "rgba(60,12,50,.6)" },
  ],
  end: { rows: ["Plan it", "once."], button: "Try the store", fee: PAID, from: { x: 500, y: 835, w: 640, h: 250, r: 60, fill: "#4a1449" }, flood: ["#c9447d", "#4b1450"] },
  events: [
    { b: 0.7, what: "the clock flips to 17:59", learn: "one minute is left" },
    { b: 1.9, what: "a price tag of $9.99 swings in under it", learn: "this is the price now" },
    { b: 3, what: "the clock hits 18:00", learn: "the time has come" },
    { b: 4.9, what: "the clock lifts off and swings back like a hammer", learn: "something is about to hit the price" },
    { b: 6.2, what: "it smashes the $9.99 to pieces", learn: "the old price is gone" },
    { b: 6.9, what: "the pieces come together as $6.99", learn: "the price dropped by itself" },
    { b: 8.8, what: "Juno lands, the chat names her purchase", learn: "players buy during the sale" },
    { b: 10.4, what: "the day flips to Saturday, [MVP] is over her", learn: "the sale goes on" },
    { b: 12.5, what: "the day flips to Sunday", learn: "the weekend ends" },
    { b: 14.6, what: "the clock flips to 00:00 and the $6.99 snaps back to $9.99", learn: "the sale ends by itself" },
    { b: 16.4, what: "a label with Fri 18:00 to Sun 23:59 clicks on", learn: "both times were planned" },
    { b: 18.2, what: "the label gets a tick", learn: "that was all there was to do" },
  ],
  cues: [
    [0.7, "tick", 7], [1.9, "thud", 0], [3, "impact", -3], [3.02, "tick", 6], [4.9, "swell", 1, 0, FRI], [FRI, "impact", 2], [FRI + 0.03, "crumble", 2, 0, 7.8], [6.9, "chime", 1], [8.8, "thud", 1], [9, "pop", 1], [10.4, "tick", 7], [10.42, "rankup", 0], [12.5, "tick", 7], [SUN, "impact", -1], [SUN + 0.05, "snap", 4], [16.4, "snap", 4], [18.2, "chime", 1], [20, "logo", 2], [23.7, "click", 2],
  ],
  build: (kit) => {
    kit.key.color.set("#ffe9f0");
    kit.key.intensity = 2;
    kit.fill.color.set("#ffc9de");
    kit.fill.groundColor.set("#7a2358");
    kit.fill.intensity = 0.95;
    const flip = (b: number) => Math.max(...[0.7, 3, 10.4, 12.5, SUN - 0.9, SUN].map((t) => hit(b, t, 0.7)));
    const clock = kit.card(860, 330, (c, b) => {
      box(c, 0, 0, 860, 330, 60, "#2a0b30");
      text(c, dayAt(b), 430, 92, { size: 74, weight: 680, ink: "#ffb3d0", align: "center", story: true });
      text(c, clockAt(b), 430, 292, { size: 220, weight: 800, align: "center", ink: "#ffffff", story: true });
    }, { r: 60, d: 0.9, edge: "#5b1c5c", metal: 0.2, state: (b) => `${dayAt(b)}${clockAt(b)}` });
    const [full, cut] = [{ ink: "#ffffff", rough: 0.3 }, { ink: "#ffd042", rough: 0.28, glow: 0.12 }];
    const old = kit.crumbs("$9.99", 204, full, { rows: 22, deep: 4 });
    const sale = kit.crumbs("$6.99", 204, cut, { rows: 22, deep: 4 });
    const again = kit.letters("$9.99", 204, { ink: "#ffffff", rough: 0.3 }, { depth: 0.36 });
    const juno = kit.person("Juno");
    const mvp = tag(kit, "MVP", 100, "#ffd042", 0.35);
    const line = bought(kit, "Juno", "MVP rank", "#ffc53a");
    const plan = kit.card(860, 200, (c, b) => {
      box(c, 0, 0, 860, 200, 44, "#ffffff");
      text(c, "Fri 18:00", 46, 126, { size: 72, weight: 760, ink: "#4a1449", story: true });
      text(c, "to", 420, 124, { size: 52, weight: 600, ink: "#a0568a", align: "center" });
      text(c, "Sun 23:59", 814, 126, { size: 72, weight: 760, ink: "#4a1449", align: "right", story: true });
      const p = go(b, 18.2, 0.4);
      if (p > 0) box(c, 8, 8, 844, 184, 38, undefined, `rgba(23,168,98,${p})`, 14);
    }, { r: 44, d: 0.3, edge: "#ffd9ea", metal: 0, state: (b) => (b < 18.1 ? 0 : b > 18.8 ? 1 : b) });
    const done = label(kit, "Done", { size: 72, fill: "#17a862", ink: "#ffffff" });
    const what = label(kit, "MVP rank", { size: 62, fill: "#2a0b30", ink: "#ffffff" });
    kit.burst({ at: 3, n: 30, inks: ["#ffffff", "#ffb3d0"], from: [-0.4, 0.1, 1], power: 8, size: 0.2, wide: 3.4, seed: 2 });
    kit.burst({ at: FRI, n: 60, inks: ["#ffd042", "#ffffff", "#8b3fe8"], from: [-0.4, -2.4, 1.4], power: 13, size: 0.26, wide: 3, seed: 3 });
    kit.burst({ at: SUN, n: 40, inks: ["#ffd042", "#ffffff"], from: [-0.4, -2.7, 1.4], power: 10, size: 0.22, wide: 3, seed: 4 });
    kit.ground(-6.6, 0.22);
    const cam = path({ y: 0, dist: 17.8, yaw: 13, pitch: 4, roll: 0 }, [[0, { yaw: 3, dist: 16.4 }, 2.8], [3, { yaw: -7 }, 1.8], [4.9, { yaw: -15, dist: 18.6, pitch: 9 }, 1], [6, { yaw: 7, pitch: 4, dist: 17.2 }, 1.2], [8.6, { yaw: -5, dist: 17.6 }, 2.4], [12.4, { yaw: 5 }, 2], [14.5, { yaw: -6, dist: 16.6 }, 1.6], [16.4, { yaw: 3 }, 3]]);
    crowd(kit, [juno], [mvp], (s, y) => stand(mvp, { x: -0.4, y: y + 8.7, z: 0.6, ry: 10 * Math.sin(s), s: s < 1 ? 0 : 0.92 }));
    return (b) => {
      const kick = flip(b);
      // The clock stands over the price; before the hit it draws back, and it comes down on it.
      const draw = go(b, 4.9, 0.5);
      const swing = b < 5.9 ? 0 : clamp((b - 5.9) / 0.3) ** 2;
      const back = go(b, FRI + 0.1, 0.9);
      const high = mix(0.6, 1.25, go(b, 15.6, 0.7));
      const y = b < FRI ? mix(high + 1.1 * draw, -1.4, swing) : mix(-1.4, high, back);
      stand(clock, { x: -0.4, y: y - 0.12 * kick + (b < 0.7 ? 0 : 0), z: mix(0, 2.4, draw) * (1 - back), rx: -34 * draw * (1 - swing) + 26 * swing * (1 - back) - 7 * kick, s: b >= 20 ? 0 : (1 - 0.27 * go(b, 15.6, 0.7)) * (1 + 0.035 * kick) });
      const shown = go(b, 1.6, 0.6);
      const low = -3.0;
      old.position.set(-0.4, low, 0);
      old.visible = b > 1.5 && b < FRI + 1.6;
      old.rotation.set(0, 0, 0);
      old.put((h) => {
        if (b < FRI) return { y: h.y - 7 * (1 - smooth(shown)) - 0.14 * hit(b, 3, 0.6), rz: 0 };
        const t = b - FRI;
        const k = 1 - Math.exp(-3.2 * t);
        const s = 1 - clamp((t - 0.7) / 0.9);
        return s <= 0 ? null : { x: h.x * (1 + 0.5 * k) + (h.r - 0.5) * 4 * k, y: h.y * (1 + 0.5 * k) - 2.4 * k * ((h.r * 7) % 1) - 1.6 * t * t, z: h.z + (((h.r * 13) % 1) - 0.2) * 5 * k, rx: 8 * k * h.r, ry: 6 * k, s };
      });
      stand(what, { x: -0.4, y: low - 1.8 - 7 * (1 - smooth(shown)) - 7 * go(b, 8, 0.6, IN), z: 0.3, s: b < 1.5 || b > 8.6 ? 0 : 1 });
      sale.position.set(-0.4, low, 0.2);
      const snap = go(b, SUN, 0.8);
      sale.visible = b > FRI + 0.05 && b < SUN + 0.8;
      const small = b > 8.6 ? go(b, 8.4, 0.8) * (1 - go(b, 12.9, 0.8)) : 0;
      sale.put((h) => {
        const t = clamp((b - FRI - 0.05 - 0.3 * h.u) / 0.6);
        const q = smooth(t);
        if (t <= 0) return null;
        return { x: mix(h.x * 2 + (h.r - 0.5) * 5, h.x, q) * (1 + 1.4 * snap), y: mix(h.y - 3 + 5 * ((h.r * 7) % 1), h.y, q) - 5 * snap * h.r, z: mix(4 * h.r, h.z, q) + 5 * snap * ((h.r * 13) % 1), rx: 5 * (1 - q) + 6 * snap, s: q * (1 - snap) };
      });
      sale.scale.setScalar(1 - 0.42 * small);
      sale.position.x = -0.4 - 1.95 * small;
      stand(again, { x: -0.4, y: low - 0.1 * hit(b, SUN, 0.6) + 2.0 * go(b, 15.6, 0.7), z: 0.2 + 8 * fall(b, SUN, 0.45, 0.01), s: b < SUN - 0.45 || b >= 20 ? 0 : 1 - 0.16 * go(b, 15.6, 0.7) });
      const f = 12 * fall(b, 8.8, 0.7, 0.02) + 13 * go(b, 13, 0.7, IN);
      stand(juno, { x: 2.15, y: -5.4 + f, z: 1, s: b < 8.1 || b > 13.8 ? 0 : 1.6, ry: -16 + 8 * Math.sin(b) });
      juno.pose({ squash: 0.24 * hit(b, 8.8, 0.7) + 0.16 * hit(b, 10.4, 0.6), armR: { x: -1.2 * go(b, 11, 0.4) * (1 - go(b, 12, 0.5)) } });
      stand(mvp, { x: 2.15, y: -1.6 + 9 * fall(b, 10.4, 0.5, 0.02) + 13 * go(b, 13, 0.7, IN), z: 1.3, ry: 16 * hit(b, 10.4, 2), s: b < 9.9 || b > 13.8 ? 0 : 0.72 });
      stand(line, { x: mix(-11, -0.4, pop(b, 9, 0.6)) - 13 * go(b, 12.6, 0.6, IN), y: -5.6, z: 2, rz: -2, s: b < 8.9 || b > 13.4 ? 0 : 0.82 });
      const p = pop(b, 16.4, 0.6);
      stand(plan, { x: -0.4, y: mix(-11, -3.0, p), z: 0.8, s: b < 16.3 || b >= 20.7 ? 0 : 1 + 0.04 * hit(b, 18.2, 0.7) });
      stand(done, { x: 2.7, y: -1.95, z: 1.6, rz: 7, s: b < 18.2 || b >= 20.7 ? 0 : 0.8 * pop(b, 18.2, 0.5) });
      const c = cam(b);
      return { ...c, blur: 0.04, bloom: 0.03 };
    };
  },
};
