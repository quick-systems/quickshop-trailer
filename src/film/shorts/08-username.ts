import type { Film } from "../kit/film";
import { clamp, fall, go, hit, IN, mix, path, pop, SURGE } from "../kit/ease";
import { box, down, text, tick } from "../kit/paint";
import { fill, isle, merge } from "../gl/blocks";
import { stand } from "../gl/things";
import { crowd, tag } from "../parts/props";
import { button, SKINS } from "../parts/ui";
import { FREE } from "../kit/words";
import type { Name } from "../gl/cast";

// Four letters as tall as the frame. They are typed, they lift off, and they come down as the name over Milo's head.
const KEYS = [0.7, 1.4, 2, 2.6] as const;
const smooth = (v: number) => v * v * (3 - 2 * v);
export const short08: Film = {
  id: "short-08-username",
  beats: 26,
  card: 20,
  dark: true,
  wow: 4.6,
  result: 7.4,
  hits: [[0.7, 0.7], [1.4, 0.4], [2, 0.4], [2.6, 0.6], [7.4, 0.7], [12.6, 0.8]],
  studio: { wall: "#0d0719", lamps: ["#ffffff", "#b77cff", "#7c3aed"] },
  sky: { top: "#08040f", low: "#1a0c33", spot: "#5b21b6", at: [0.46, 0.42], size: 0.5, power: 0.7 },
  says: [
    { at: -0.15, to: 4.4, rows: ["No account.", "Just his name."], size: 122 },
    { at: 7.4, to: 11.2, rows: ["A Java username,", "then payment."], size: 108 },
    { at: 12.6, to: 16.8, rows: ["Rank delivered."], y: 520, size: 118 },
    { at: 16.9, to: 20, rows: ["Easy for", "your players."], size: 118 },
  ],
  end: { rows: ["A name", "is enough."], button: "Start for free", fee: FREE, from: { x: 500, y: 1180, w: 700, h: 170, r: 85, fill: "#8b3fe8" }, flood: ["#4a1a9e", "#150830"] },
  events: [
    { b: 0.7, what: "a giant M slams onto a line", learn: "somebody types a name" },
    { b: 2.6, what: "the name Milo is complete", learn: "that is all he types" },
    { b: 4.6, what: "the letters lift off the line and turn in the air", learn: "the name goes somewhere" },
    { b: 6, what: "Milo stands on an island below them", learn: "it is about a player in a game" },
    { b: 7.4, what: "the letters land as the name over his head", learn: "the store knows who he is" },
    { b: 9.2, what: "a sheet with $4.99 and a pay button comes up", learn: "payment is the only other step" },
    { b: 10.8, what: "the button is pressed and turns into Paid", learn: "he paid without an account" },
    { b: 12.6, what: "[VIP] slams down in front of his name", learn: "the rank found him by his name" },
    { b: 14.7, what: "Ava lands beside him with her name", learn: "the next player does the same" },
    { b: 16.3, what: "Juno lands on the other side with her name", learn: "and the next" },
    { b: 18.2, what: "both get a rank in front of their names", learn: "each name gets its own order" },
  ],
  cues: [
    [0.7, "impact", -1], [1.4, "enter", 5], [2, "enter", 5], [2.6, "enter", 7], [2.65, "thud", 1], [4.6, "sweep", 5, 0, 6], [6.2, "swell", 1, 0, 7.4], [7.4, "impact", -1], [9.2, "pop", 1], [10.8, "click", 4], [10.85, "chime", 2], [12.6, "impact", -2], [12.65, "rankup", 2], [14.7, "thud", 1], [16.3, "thud", 1], [18.2, "chime", 1], [20, "logo", 2], [23.7, "click", 2],
  ],
  build: (kit) => {
    kit.key.color.set("#e4d4ff");
    kit.key.intensity = 1.8;
    kit.fill.color.set("#8f6cf0");
    kit.fill.groundColor.set("#1f1040");
    kit.fill.intensity = 0.8;
    const name = kit.letters("Milo", 335, { ink: "#ffffff", rough: 0.25, glow: 0.12, env: 1.1 }, { depth: 0.3 });
    const line = kit.card(860, 34, (c) => box(c, 0, 0, 860, 34, 17, "#a855f7"), { r: 17, edge: "#8b3fe8" });
    const caret = kit.card(34, 420, (c) => box(c, 0, 0, 34, 420, 12, "#c9a4ff"), { r: 12, edge: "#8b3fe8" });
    const land = kit.world(merge(isle(6, 4, "stone", "dark", 7), fill([-1, 1, -5], [1, 1, -5], "violet"), [[-5, 1, 1, "lamp"], [5, 1, 0, "lamp"], [2, 1, -4, "lamp"], [-2, 1, -5, "lamp"]]));
    const [milo, ava, juno] = (["Milo", "Ava", "Juno"] as const).map((n: Name) => kit.person(n));
    const white = { ink: "#ffffff", rough: 0.3, glow: 0.3 };
    const [avaName, junoName] = [kit.letters("Ava", 58, white), kit.letters("Juno", 58, white)];
    const vip = tag(kit, "VIP", 96, "#2fd884", 0.3);
    const [mvp, legend] = [tag(kit, "MVP", 58, "#ffc53a", 0.35), tag(kit, "LEGEND", 44, "#ff6a4d", 0.35)];
    const sheet = kit.card(800, 420, (c, b) => {
      box(c, 0, 0, 800, 420, 44, "#ffffff");
      text(c, "VIP rank", 52, 118, { size: 80, weight: 720, ink: SKINS.day.ink, story: true });
      text(c, "$4.99", 748, 118, { size: 80, weight: 780, ink: SKINS.day.ink, align: "right", story: true });
      const p = b >= 10.8;
      if (p) {
        box(c, 50, 190, 700, 180, 34, down(c, 190, 180, "#25cf78", "#12a45a"));
        tick(c, 236, 280, 56, go(b, 10.85, 0.4), "rgba(255,255,255,.25)");
        text(c, "Paid", 330, 316, { size: 104, weight: 780, story: true });
      } else button(c, 50, 190, 700, 180, "Pay $4.99", { ...SKINS.day, act: "#635bff" }, go(b, 10.5, 0.3), 88);
    }, { r: 44, edge: "#ffffff", metal: 0, state: (b) => (b < 10.4 ? 0 : b > 11.6 ? 1 : b) });
    const halo = kit.glow(14, 9, "#8b3fe8", 0.35, 2);
    KEYS.forEach((at, i) => kit.burst({ at, n: 16, inks: ["#a855f7", "#ffffff"], from: [name.homes[i] - 0.4, -2.3, 0.6], power: 6, size: 0.2, seed: 2 + i }));
    kit.burst({ at: 7.4, n: 40, inks: ["#a855f7", "#ffffff"], from: [-0.4, 0.8, 2.6], power: 8, size: 0.2, wide: 1.6, seed: 8 });
    kit.burst({ at: 12.6, n: 60, inks: ["#2fd884", "#ffffff", "#a855f7"], from: [-0.4, 1.8, 2.8], power: 10, size: 0.24, wide: 1, seed: 9 });
    [-3.3, 2.5].forEach((x, i) => kit.burst({ at: 18.2, n: 26, inks: [["#ffc53a", "#ff6a4d"][i], "#ffffff"], from: [x, 0.8, 1.6], power: 6, size: 0.17, seed: 11 + i }));
    const cam = path({ y: 0, dist: 16.6, yaw: 12, pitch: 4 }, [[0, { yaw: -6, dist: 15.8 }, 4.4], [4.5, { yaw: 10, pitch: 13, dist: 21 }, 1.6, SURGE], [6.4, { yaw: -5, pitch: 4, dist: 16.4 }, 1.4, SURGE], [9, { yaw: 6, dist: 17.2 }, 3], [12.4, { yaw: -6, dist: 15.8 }, 2.2], [14.4, { yaw: 3, dist: 18.4, pitch: 6 }, 1.6], [17.4, { yaw: -4 }, 2.6]]);
    crowd(kit, [milo], [name], (s, y) => {
      stand(name, { x: -0.4, y: y + 8.8, z: 0.6, ry: 8 * Math.sin(s), s: s < 1 ? 0 : 0.32 });
      name.each.forEach((o, i) => (o.position.set(name.homes[i], 0, 0), o.rotation.set(0, 0, 0)));
    });
    return (b) => {
      const fly = go(b, 5.4, 2, (v) => v);
      const p = smooth(fly);

      const scale = mix(1, 0.29, p);
      const down_ = b >= 7.4;
      const third = go(b, 14.2, 0.8);
      const own = { x: -0.4, y: 1.5 + 0.85 * third - 0.12 * hit(b, 7.4, 0.6) - 0.12 * hit(b, 12.6, 0.6), z: 2.6 };
      stand(name, { x: mix(-0.6, own.x + (down_ ? 1.35 * go(b, 12.3, 0.4) : 0), p), y: mix(-0.6, own.y, p) + 1.6 * Math.sin(Math.PI * fly), z: mix(0, own.z, p), s: scale * mix(1, 0.92, third) });
      name.each.forEach((o, i) => {
        const at = KEYS[i];
        const f = fall(b, at, 0.45, 0.02);
        const lift = pop(b, 4.55 + i * 0.12, 0.8) * (1 - p);
        o.visible = b > at - 0.45;
        o.position.set(name.homes[i], (b < at + 0.5 ? 9 * f : 0) + 1.1 * lift + 0.18 * lift * Math.sin(b * 3 + i), 1.4 * lift);
        o.rotation.set(0.3 * lift, 2 * Math.PI * smooth(clamp((b - 5 - i * 0.14) / 1.8)), (i % 2 ? 0.22 : -0.22) * lift);
      });
      const typing = b < 4.6;
      const leave = go(b, 4.8, 0.7, IN);
      stand(line, { x: -0.6, y: -2.95 - 6 * leave - 0.1 * Math.max(...KEYS.map((k) => hit(b, k, 0.4))), s: b < 5.6 ? 1 : 0 });
      const n = KEYS.filter((k) => b >= k - 0.1).length;
      stand(caret, { x: -0.6 + (n ? name.homes[n - 1] + [1.8, 0.75, 0.68, 1.5][n - 1] : -4), y: -0.6, z: 0, s: typing && (b < 2.7 || Math.floor(b * 2) % 2 === 0) ? 1 : 0 });
      halo.position.set(-0.4, -0.4, -2);
      halo.visible = b < 5.4;
      // The game under the letters.
      const rise = go(b, 5, 1.4, SURGE);
      const y0 = -4.1;
      stand(land, { x: -0.4, y: mix(-16, y0 - 0.5, rise), z: 0, s: b < 5 ? 0 : 1, ry: -8 + b * 0.5 });
      stand(milo, { x: -0.4, y: mix(-16, y0, rise), z: 2.2, s: b < 5 ? 0 : 2.15, ry: -8 + 10 * Math.sin(b * 0.5) });
      milo.pose({ squash: 0.2 * hit(b, 7.4, 0.7) + 0.2 * hit(b, 12.6, 0.7), head: { x: b < 7.4 ? -0.5 : b > 11.4 && b < 12.6 ? -0.45 : 0 }, armR: { x: b > 13 && b < 14.6 ? -2.4 * go(b, 13, 0.4) : 0, z: 0.2 * Math.sin(b * 5) } });
      const in_ = pop(b, 9.1, 0.7);
      const out = go(b, 11.7, 0.6, IN);
      stand(sheet, { x: -0.4, y: mix(-11, -2.5, in_) - 9 * out, z: 4.4, rx: -4, s: b < 9 || b > 12.4 ? 0 : 0.7 * (1 + 0.05 * hit(b, 10.8, 0.8)) });
      stand(vip, { x: -1.8, y: own.y + 10 * fall(b, 12.6, 0.6, 0.02), z: 2.7, ry: 14 * hit(b, 12.6, 1.6), s: b < 12 ? 0 : mix(1, 0.92, third) * 0.98 });
      [[ava, -3.3, 14.7, avaName, mvp], [juno, 2.5, 16.3, junoName, legend]].forEach((row, i) => {
        const [who, x, at, own_, rank] = row as [typeof ava, number, number, typeof avaName, typeof mvp];
        const f = fall(b, at, 0.7, 0.02);
        stand(who, { x, y: y0 + 11 * f, z: 1, s: b < at - 0.7 ? 0 : 1.85, ry: i ? -14 : 14 });
        who.pose({ squash: 0.24 * hit(b, at, 0.7) + 0.16 * hit(b, 18.2, 0.6) });
        const q = pop(b, 18.2, 0.5);
        stand(own_, { x, y: y0 + 4.35 + 11 * f, z: 1.3, s: b < at - 0.7 ? 0 : 1 });
        stand(rank, { x, y: y0 + 5.15, z: 1.3, s: b < 18.2 ? 0 : q });
      });
      const c = cam(b);
      return { ...c, x: 0, focus: b > 9 && b < 12 ? c.dist - 3.6 : c.dist - (b > 6 ? 2.2 : 0), blur: 0.06, bloom: 0.09 + 0.08 * hit(b, 12.6, 1.4) };
    };
  },
};
