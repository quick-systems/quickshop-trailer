import type { Film } from "../kit/film";
import { clamp, fall, go, hit, IN, mix, path, pop, SURGE } from "../kit/ease";
import { box, down, text, tick, type Ctx } from "../kit/paint";
import { fill, isle, merge } from "../gl/blocks";
import { stand } from "../gl/things";
import { crowd, tag } from "../parts/props";
import { FREE } from "../kit/words";

// Six ways to pay lie on the table like cards. They turn over one by one; one is chosen and becomes a tick as tall as the frame.
const WAYS = ["Card", "Apple Pay", "Google Pay", "Link", "BLIK", "iDEAL"] as const;
const FLIPS = [0.7, 1.4, 2.1, 3, 3.4, 3.8] as const;
const HUES = [["#ffffff", "#e9e4f6"], ["#1c1c22", "#0b0b0f"], ["#ffffff", "#dfe9ff"], ["#2ee58a", "#0fae60"], ["#ff4f7b", "#c4164a"], ["#ffb13a", "#e87a00"]] as const;
const DARK = [false, true, false, true, true, true];
const SPOT = (i: number) => ({ x: i % 2 ? 1.85 : -2.65, y: 1.15 - 2.35 * Math.floor(i / 2) });
export const short11: Film = {
  id: "short-11-payments",
  beats: 26,
  card: 20,
  dark: true,
  wow: 5.2,
  result: 7.2,
  hits: [[0.7, 0.3], [1.4, 0.3], [2.1, 0.3], [5.4, 0.4], [7.2, 1], [12.8, 0.6]],
  studio: { wall: "#120a26", lamps: ["#ffffff", "#b77cff", "#6d28d9"] },
  sky: { top: "#07040d", low: "#190b33", spot: "#6d28d9", at: [0.46, 0.45], size: 0.55, power: 0.55 },
  says: [
    { at: -0.15, to: 5, rows: ["Card? Apple Pay?", "Google Pay?"], size: 106 },
    { at: 7.2, to: 9.6, rows: ["Paid."], y: 540, size: 190 },
    { at: 9.7, to: 14.8, rows: ["Depends on your Stripe account", "and the buyer's country."], kind: "line", size: 52, y: 520, weight: 680 },
    { at: 15, to: 20, rows: ["Buyers pay", "their way."] },
  ],
  end: { rows: ["Let them pay", "their way."], button: "Try the store", fee: FREE, from: { x: 500, y: 1180, w: 760, h: 230, r: 60, fill: "#8b3fe8" }, flood: ["#3c1a80", "#0e0620"] },
  events: [
    { b: 0.7, what: "the first tile turns over: Card", learn: "these are ways to pay" },
    { b: 1.4, what: "the second one turns over: Apple Pay", learn: "phones work too" },
    { b: 2.1, what: "the third one turns over: Google Pay", learn: "and the other phones" },
    { b: 3.8, what: "Link, BLIK and iDEAL turn over", learn: "and what people use at home" },
    { b: 5.4, what: "Apple Pay is pressed, the others fall away", learn: "the buyer picks one" },
    { b: 7.2, what: "the tile has turned into a giant green tick", learn: "it is paid" },
    { b: 9.1, what: "the tick opens onto Milo on an island", learn: "the payment belongs to a player" },
    { b: 11, what: "the tick turns over behind him and reads $9.99", learn: "that is what he paid" },
    { b: 12.8, what: "[MVP] lands over him", learn: "he has his rank" },
    { b: 14.7, what: "Juno lands with a BLIK tile that turns into a tick", learn: "another buyer pays another way" },
    { b: 16.4, what: "[VIP] lands over her", learn: "it works the same" },
    { b: 18.2, what: "Ava lands with Google Pay ticked and [LEGEND]", learn: "and once more" },
  ],
  cues: [
    ...FLIPS.map((b, i) => [b, "snap", 3, i % 2 ? 0.25 : -0.25] as const), [5.4, "click", 5], [5.9, "swell", 1, 0, 7.2], [7.2, "impact", 1], [7.22, "chime", 3], [9.1, "sweep", 2, 0, 10], [11, "thud", 1], [12.8, "rankup", 1], [12.82, "impact", -4], [14.7, "thud", 1], [16.4, "rankup", -1], [18.2, "chime", 1], [20, "logo", 2], [23.7, "click", 2],
  ],
  build: (kit) => {
    kit.key.color.set("#eee2ff");
    kit.key.intensity = 1.9;
    kit.fill.color.set("#9c7bff");
    kit.fill.groundColor.set("#1a0e36");
    kit.fill.intensity = 0.75;
    const face = (i: number, w: number, h: number, size: number, done?: number) => {
      const front = (c: Ctx, b: number) => {
        const ok = done ? go(b, done, 0.5) : 0;
        box(c, 0, 0, w, h, 44, ok > 0 ? down(c, 0, h, "#2ee58a", "#0fa35b") : down(c, 0, h, ...HUES[i]));
        if (ok > 0) return void tick(c, w / 2, h / 2, h * 0.36, ok, "rgba(255,255,255,.25)");
        text(c, WAYS[i], w / 2, h / 2 + size * 0.36, { size, weight: 740, align: "center", ink: DARK[i] ? "#ffffff" : "#17131f", story: true });
      };
      // Face down until all are open. After that both sides are the same, so a tile may spin.
      return kit.card(w, h, (c, b) => {
      if (b > 5) return front(c, b);
      box(c, 0, 0, w, h, 44, down(c, 0, h, "#8b3fe8", "#5b1fc0"));
      text(c, "?", w / 2, h / 2 + 58, { size: 170, weight: 800, align: "center", ink: "#e3cfff" });
    }, {
      r: 44, d: 0.3, edge: "#4b159a", metal: 0.1, state: (b) => (done && b > done - 0.1 && b < done + 0.8 ? b : done && b > done ? -1 : b > 5 ? -2 : -3),
      back: front,
      });
    };
    const tiles = WAYS.map((_, i) => face(i, 420, 210, 78));
    const giant = kit.card(860, 860, (c, b) => {
      box(c, 0, 0, 860, 860, 430, down(c, 0, 860, "#38ef98", "#0c9a53"));
      tick(c, 430, 430, 400, go(b, 6.7, 0.7, (v) => v), "rgba(255,255,255,0)");
    }, { r: 430, d: 0.8, edge: "#0b7a42", metal: 0.2, gloss: 0.6, state: (b) => (b < 6.6 ? 0 : b < 7.6 ? b : 1), back: (c) => {
      box(c, 0, 0, 860, 860, 430, down(c, 0, 860, "#38ef98", "#0c9a53"));
      text(c, "$9.99", 430, 520, { size: 250, weight: 800, align: "center" });
    } });
    const land = kit.world(merge(isle(6, 4, "violet", "dark", 5), fill([-2, 1, -5], [2, 1, -5], "gold"), [[-5, 1, 0, "lamp"], [5, 1, 1, "lamp"], [-3, 1, -5, "lamp"], [3, 1, -5, "lamp"]]));
    const [milo, juno, ava] = [kit.person("Milo"), kit.person("Juno"), kit.person("Ava")];
    const [mvp, vip, legend] = [tag(kit, "MVP", 116, "#ffc53a", 0.35), tag(kit, "VIP", 76, "#2fd884", 0.4), tag(kit, "LEGEND", 54, "#ff7f5c", 0.4)];
    const theirs = [face(4, 300, 170, 84, 15.6), face(2, 380, 170, 68, 18.4)];
    const halo = kit.glow(17, 17, "#2ee58a", 0.55, 2);
    kit.burst({ at: 7.2, n: 80, inks: ["#2ee58a", "#ffffff", "#8b3fe8"], from: [-0.4, -1.2, 2], power: 14, size: 0.26, wide: 2, seed: 3 });
    kit.burst({ at: 12.8, n: 50, inks: ["#ffc53a", "#ffffff", "#a855f7"], from: [-0.4, 1.8, 2.8], power: 9, size: 0.22, wide: 1, seed: 4 });
    const cam = path({ x: 0, y: 0, dist: 18, yaw: 14, pitch: 16, roll: 0 }, [[0, { yaw: -6, dist: 16.6, pitch: 9 }, 4.6], [5, { yaw: 6, dist: 16.2, pitch: 4 }, 1.6], [7, { yaw: -6, dist: 16.8 }, 2], [9, { yaw: 7, pitch: 7, dist: 16.6 }, 1.6], [12.4, { yaw: -5, dist: 15.8 }, 2], [14.5, { yaw: 4, dist: 18.6, pitch: 8 }, 1.6], [17.2, { yaw: -3 }, 2.8]]);
    crowd(kit, [juno, milo, ava]);
    return (b) => {
      const pick = go(b, 5.3, 1, SURGE);
      tiles.forEach((o, i) => {
        const at = SPOT(i);
        const turn = clamp((b - FLIPS[i] + 0.35) / 0.55);
        const t = turn * turn * (3 - 2 * turn);
        const lift = Math.sin(Math.PI * turn);
        const mine = i === 1;
        const out = mine ? 0 : go(b, 5.5 + i * 0.05, 0.9, IN);
        const spin = mine ? go(b, 5.9, 1.3, (v) => v * v) : 0;
        stand(o, { x: mine ? mix(at.x, -0.4, pick) : at.x + (i % 2 ? 2 : -2) * out, y: mine ? mix(at.y, -1.2, pick) : at.y - 13 * out, z: 1.6 * lift + (mine ? 2.4 * pick : 0), ry: 180 * t + 720 * spin, rz: (i % 2 ? 40 : -40) * out, rx: 50 * out, s: (b > 6.95 && mine) || out >= 1 ? 0 : (1 - 0.08 * hit(b, 5.4, 0.7) * (mine ? 1 : 0)) * mix(1, 1.5, mine ? spin : 0) });
      });
      const born = pop(b, 6.9, 0.7);
      const leave = go(b, 9.1, 1.1, (v) => v * v * (3 - 2 * v));
      const behind = b > 9.1;
      stand(giant, { x: -0.4, y: mix(-1.2, 0.75, leave) - 0.2 * hit(b, 11, 0.6), z: mix(1.4, -7, leave), ry: 40 * hit(b, 7.2, 1) + 180 * go(b, 10.4, 0.8), s: b < 6.9 || b > 12.8 ? 0 : born * mix(1, 0.68, leave) * (1 - go(b, 12.2, 0.6, IN)) });
      halo.position.set(-0.4, -1, -1.5);
      halo.visible = b > 6.9 && b < 9.6;
      halo.power.value = 0.7 * hit(b, 7.1, 4);
      const rise = go(b, 8.8, 1.2, SURGE);
      const y0 = -4.2;
      stand(land, { x: -0.4, y: mix(-17, y0 - 0.5, rise), z: 0, s: behind || b > 8.8 ? 1 : 0, ry: -6 });
      const third = go(b, 14.2, 0.8);
      stand(milo, { x: -0.4, y: mix(-17, y0, rise), z: 2, s: b < 8.8 ? 0 : 1.95, ry: 9 * Math.sin(b * 0.7) });
      milo.pose({ squash: 0.22 * hit(b, 12.8, 0.7), head: { x: b > 11.6 && b < 12.8 ? -0.45 : 0 } });
      stand(mvp, { x: -0.4, y: 1.05 + 0.75 * third + 10 * fall(b, 12.8, 0.6, 0.02), z: 2.6, ry: 16 * hit(b, 12.8, 2), s: b < 12.2 ? 0 : mix(1, 0.86, third) });
      ([[juno, -3.4, 14.7, vip, 16.4, 0], [ava, 2.6, 17.4, legend, 18.9, 1]] as const).forEach(([who, x, at, rank, own, n]) => {
        const f = 12 * fall(b, at, 0.7, 0.02);
        stand(who, { x, y: y0 + f, z: 1, s: b < at - 0.7 ? 0 : 1.7, ry: n ? -14 : 14 });
        who.pose({ squash: 0.22 * hit(b, at, 0.7) + 0.16 * hit(b, own, 0.6) });
        stand(rank, { x, y: y0 + 4.0 + 8 * fall(b, own, 0.5, 0.02), z: 1.4, s: b < own - 0.5 ? 0 : 1 });
        const up = pop(b, at + 0.25, 0.6);
        stand(theirs[n], { x, y: y0 + 0.9 + f, z: 2.5, ry: 180 + 360 * go(b, n ? 18.1 : 15.4, 0.6), s: b < at + 0.2 ? 0 : 0.72 * up });
      });
      const c = cam(b);
      return { ...c, focus: c.dist - (b > 9.4 ? 2 : 0), blur: 0.06, bloom: 0.06 + 0.1 * hit(b, 7.2, 1.5) };
    };
  },
};
