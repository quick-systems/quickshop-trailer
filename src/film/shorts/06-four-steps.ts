import type { Film } from "../kit/film";
import { clamp, fall, go, hit, mix, path, pop, SURGE, typed } from "../kit/ease";
import { box, text, tick, type Ctx } from "../kit/paint";
import { fill, merge, tree } from "../gl/blocks";
import { stand } from "../gl/things";
import { bought, crowd, tag } from "../parts/props";
import { FREE } from "../kit/words";
import { button, field, SKINS } from "../parts/ui";

// Four steps fall out of the sky, one on top of the other. Milo runs up as they land, and the store on the last one lights up.
const FALLS = [0.8, 6.2, 9.8, 13.2] as const;
const DONE = [5.2, 8.6, 12, 15.4] as const;
const STEP = (i: number) => ({ x: i % 2 ? 0.9 : -1.5, y: -3.6 + 3.9 * i, z: -1.7 * i });
const day = { ...SKINS.day, r: 28 };
export const short06: Film = {
  id: "short-06-four-steps",
  beats: 31,
  card: 25,
  ink: () => "#0e2140",
  wow: 6.2,
  result: 16.3,
  hits: [[0.8, 0.8], [6.2, 0.7], [9.8, 0.7], [13.2, 0.7], [17.4, 0.9], [21.2, 0.4]],
  studio: { wall: "#a9c9ee", lamps: ["#ffffff", "#fff4d6", "#cfe4ff"], power: 0.7 },
  sky: { top: "#4fa3f7", low: "#d9f0ff" },
  says: [
    { at: -0.15, to: 3.6, rows: ["Sell ranks", "in four moves."] },
    { at: 3.7, to: 6.7, rows: ["Create a store."], y: 520, size: 118 },
    { at: 6.8, to: 10.2, rows: ["Add the plugin."], y: 520, size: 118 },
    { at: 10.3, to: 13.6, rows: ["Connect Stripe."], y: 520, size: 118 },
    { at: 13.7, to: 17.2, rows: ["Add a rank."], y: 520, size: 118 },
    { at: 17.4, to: 22.6, rows: ["Open."], y: 540, size: 180 },
    { at: 17.6, to: 25, rows: FREE, kind: "line", y: 640, size: 48, weight: 680, plate: "rgba(255,255,255,.85)" },
  ],
  end: { rows: ["Four steps.", "Free plan."], button: "Start for free", fee: FREE, from: { x: 500, y: 1270, w: 800, h: 120, r: 18, fill: "#0b0912" }, flood: ["#e9f6ff", "#8cc6ff"] },
  events: [
    { b: 0.8, what: "a huge step with a 1 lands and Milo is thrown up", learn: "this is the first move" },
    { b: 2.4, what: "Milo comes down on the step", learn: "he is on his way" },
    { b: 3.8, what: "a form opens over the step and the name types itself", learn: "a store starts with a name" },
    { b: 5.2, what: "the form gets a green tick", learn: "step one is done" },
    { b: 6.2, what: "step 2 lands above him and he jumps up", learn: "the next move" },
    { b: 7.6, what: "the plugin with a masked key opens", learn: "the server gets a plugin and a key" },
    { b: 8.6, what: "green tick number two", learn: "step two is done" },
    { b: 9.8, what: "step 3 lands and he jumps up", learn: "the next move" },
    { b: 11.1, what: "a card with a Connect Stripe button opens", learn: "the payouts are next" },
    { b: 12, what: "the Stripe button is pressed and turns green", learn: "money goes to the owner's own account" },
    { b: 13.2, what: "step 4 lands and he jumps up", learn: "the last move" },
    { b: 14.4, what: "a card with the MVP rank for $9.99 opens", learn: "this is what will be sold" },
    { b: 15.4, what: "the MVP rank with its command gets a tick", learn: "there is something to sell" },
    { b: 17.4, what: "a whole shop stands on top and its windows light up", learn: "the store is open" },
    { b: 19.3, what: "Ava runs in and the chat names her purchase", learn: "a player buys" },
    { b: 21.2, what: "[MVP] lands over Ava", learn: "she has the rank" },
    { b: 23.2, what: "the sign over the door turns to Open", learn: "it goes on without any more steps" },
  ],
  cues: [
    ...FALLS.flatMap((b, i) => [[b, "impact", i ? -3 : 0], [b + 0.05, "thud", 2]] as const), [2.4, "pop", 0], [3.8, "pop", -2], ...[0, 1, 2, 3, 4, 5].map((i) => [4 + i * 0.16, "key", 2] as const),
    ...DONE.map((b) => [b, "chime", 0] as const), [7.6, "pop", 0], [16.2, "swell", 1, 0, 17.4], [17.4, "impact", 1], [17.45, "toggle", 4], [19.3, "pop", 2], [21.2, "rankup", 2], [23.2, "toggle", 4], [25, "logo", 2], [28.7, "click", 2],
  ],
  build: (kit) => {
    kit.key.intensity = 2;
    kit.key.color.set("#fff3d9");
    kit.fill.color.set("#dcefff");
    kit.fill.groundColor.set("#9bb7d8");
    kit.fill.intensity = 0.95;
    const kinds = ["plank", "stone", "pale", "gold"] as const;
    const steps = kinds.map((k, i) => {
      const w = kit.world(merge(fill([-4, -2, -2], [4, 0, 2], (_, y) => (y === 0 ? "grass" : y === -1 ? "dirt" : k)), i ? [] : tree(-4, -2, 4)));
      const n = kit.letters(String(i + 1), 190, { ink: "#ffffff", rough: 0.3, glow: 0.25 }, { depth: 0.3 });
      const m = kit.letters(String(i + 1), 206, { ink: "#5b1fc0", rough: 0.4 }, { depth: 0.2 });
      return { w, n, m };
    });
    const frame = (c: Ctx, title: string, b: number, done: number) => {
      box(c, 0, 0, 760, 400, 40, "#ffffff");
      text(c, title, 44, 92, { size: 62, weight: 740, ink: "#12182b", story: true });
      const p = pop(b, done, 0.45);
      if (p > 0) tick(c, 690, 72, 42 * p, go(b, done, 0.35));
    };
    const cards = [
      kit.card(760, 400, (c, b) => (frame(c, "Store name", b, DONE[0]), field(c, 40, 140, 680, 116, typed(b, 4, "Blockhaven", 0.1), day, { on: b < 5, caret: b < 5 }), button(c, 40, 276, 680, 98, "Create", day, hit(b, 5.1, 0.8), 54)), { state: (b) => (b > 3.6 && b < 6 ? b : b > 5 ? 1 : 0), edge: "#ffffff", metal: 0 }),
      kit.card(760, 400, (c, b) => (frame(c, "quickshop.jar", b, DONE[1]), text(c, "Your key", 44, 176, { size: 46, weight: 560, ink: "#5f6b86" }), field(c, 40, 206, 680, 130, "••••••••••••".slice(0, Math.max(0, Math.floor((b - 7.8) / 0.06))), day, { on: true, font: "mono" })), { state: (b) => (b > 7.4 && b < 9.4 ? b : b > 9 ? 1 : 0), edge: "#ffffff", metal: 0 }),
      kit.card(760, 400, (c, b) => (frame(c, "Your payouts", b, DONE[2]), button(c, 40, 170, 680, 160, b < 12 ? "Connect Stripe" : "Connected", { ...day, act: b < 12 ? "#635bff" : "#17a862" }, b < 12 ? go(b, 11.7, 0.3) : hit(b, 12, 0.8), 74)), { state: (b) => (b > 11.5 && b < 12.8 ? b : b > 12 ? 1 : 0), edge: "#ffffff", metal: 0 }),
      kit.card(760, 400, (c, b) => {
        frame(c, "MVP rank", b, DONE[3]);
        text(c, "$9.99", 44, 186, { size: 84, weight: 800, ink: "#2456e6", story: true });
        box(c, 40, 226, 680, 134, 24, "#12141d");
        text(c, typed(b, 14.4, "+ rank command", 0.045), 74, 312, { size: 62, weight: 640, font: "mono", ink: "#8ff0c0", story: true });
      }, { state: (b) => (b > 14.3 && b < 16 ? b : b > 15 ? 1 : 0), edge: "#ffffff", metal: 0 }),
    ];
    const TOP = STEP(3);
    const shop = kit.world(merge(
      fill([-3, 1, -2], [3, 4, 0], (x, y, z) => (Math.abs(x) === 3 || z === -2 || z === 0 ? (z === 0 && x === 0 && y < 3 ? null : z === 0 && (x === -2 || x === 2) && y === 2 ? "lamp" : "pale") : null)),
      fill([-4, 5, -3], [4, 5, 1], "violet"), fill([-3, 6, -2], [3, 6, 0], "violet"),
    ));
    const sign = kit.card(430, 130, (c, b) => (box(c, 0, 0, 430, 130, 26, b < 23.2 ? "#2a1553" : "#17a862"), text(c, b < 23.2 ? "Blockhaven" : "Open", 215, 88, { size: 70, weight: 760, align: "center" })), { r: 26, edge: "#2a1553", state: (b) => (b < 23.2 ? 0 : 1) });
    const [milo, ava] = [kit.person("Milo"), kit.person("Ava")];
    const mvp = tag(kit, "MVP", 88, "#ffc53a", 0.35);
    const line = bought(kit, "Ava", "MVP rank", "#ffc53a");
    FALLS.forEach((at, i) => kit.burst({ at, n: 36, inks: ["#6fc24c", "#93653f", "#ffffff"], from: [STEP(i).x, STEP(i).y - 0.4, STEP(i).z + 2], power: 8, size: 0.22, wide: 3, seed: 3 + i }));
    kit.burst({ at: 17.4, n: 70, inks: ["#8b3fe8", "#ffd98a", "#ffffff"], from: [TOP.x, TOP.y + 4, TOP.z + 1], power: 11, size: 0.24, wide: 3, seed: 9 });
    kit.burst({ at: 21.2, n: 30, inks: ["#ffc53a", "#ffffff"], from: [TOP.x - 1.6, TOP.y + 3.4, TOP.z + 2], power: 6, size: 0.18, seed: 10 });
    const eye = (i: number) => ({ x: STEP(i).x * 0.35, y: STEP(i).y + 3.4, z: STEP(i).z });
    const cam = path({ ...eye(0), dist: 14.6, yaw: -14, pitch: 7 }, [
      [0, { dist: 16, yaw: -6 }, 3.6], [3.6, { yaw: 8, pitch: 5 }, 2.4],
      [5.9, { ...eye(1), yaw: -9, pitch: 8, dist: 16.4 }, 1.5, SURGE], [7.6, { yaw: -2, pitch: 5 }, 2],
      [9.5, { ...eye(2), yaw: 10, pitch: 8 }, 1.5, SURGE], [11.2, { yaw: 3, pitch: 5 }, 2],
      [12.9, { ...eye(3), yaw: -10, pitch: 8 }, 1.5, SURGE], [14.6, { yaw: -2, pitch: 5 }, 2],
      [16.6, { y: TOP.y + 3.1, dist: 19, yaw: 13, pitch: 7 }, 1.6, SURGE], [18.8, { yaw: -4, dist: 16.8 }, 3], [22.6, { yaw: 4, dist: 17.6 }, 2.4],
    ]);
    crowd(kit, [milo, ava]);
    // Where Milo stands, and when he sets off for the next step.
    const JUMPS = [[0.8, 0], [6.25, 1], [9.85, 2], [13.25, 3]] as const;
    return (b) => {
      steps.forEach(({ w, n, m }, i) => {
        const at = STEP(i);
        const f = fall(b, FALLS[i], 0.8, 0.02);
        const y = at.y + (i ? 15 : 10) * f - 0.16 * hit(b, FALLS[i], 0.6);
        const s = b < FALLS[i] - 0.8 ? 0 : 0.86;
        stand(w, { x: at.x, y: y - 0.43, z: at.z, s, rz: 6 * f });
        stand(n, { x: at.x + (i % 2 ? 2.5 : -2.5), y: y - 1.1, z: at.z + 2.4, s, rz: 6 * f });
        stand(m, { x: at.x + (i % 2 ? 2.5 : -2.5), y: y - 1.1, z: at.z + 2.3, s, rz: 6 * f });
      });
      const OPEN = [3.7, 7.5, 10.9, 14.2];
      cards.forEach((card, i) => {
        const p = pop(b, OPEN[i], 0.6) * (1 - go(b, (FALLS[i + 1] ?? 16.4) - 0.3, 0.4));
        stand(card, { x: STEP(i).x * 0.35 - 0.1, y: STEP(i).y + 4.4, z: STEP(i).z + 0.8, ry: -8 * (1 - go(b, OPEN[i], 2)), rx: -3, s: p * 0.98 });
      });
      let [x, y, z, air] = [STEP(0).x + 0.6, STEP(0).y - 0.4, STEP(0).z + 1.5, 0];
      for (const [at, i] of JUMPS) {
        if (b < at) break;
        const long = i ? 1.1 : 1.6;
        const q = clamp((b - at) / long);
        const to = { x: STEP(i).x + (i % 2 ? -1.2 : 1.2), y: STEP(i).y, z: STEP(i).z + 1.5 };
        [x, y, z] = [mix(x, to.x, q), mix(y, to.y, q) + (i ? 1.6 : 2.6) * Math.sin(Math.PI * q), mix(z, to.z, q)];
        air = q < 1 ? Math.sin(Math.PI * q) : 0;
      }
      const lands = Math.max(...JUMPS.map(([at, i]) => hit(b, at + (i ? 1.1 : 1.6), 0.5)));
      const top = b > 16.4;
      const aside = go(b, 16.5, 0.8);
      stand(milo, { x: x + (top ? 2.0 * aside + 0.9 * aside : 0), y, z: z + 0.7 * aside, s: 1.35, ry: 10 * Math.sin(b * 0.9) - 14 * aside });
      milo.pose({ squash: 0.2 * lands, walk: top && aside < 1 ? b * 9 : undefined, armL: { x: -1.3 * air }, armR: { x: -1.3 * air }, legL: -0.7 * air, legR: 0.5 * air, head: { x: b < 0.8 ? -0.5 : 0 } });
      // The shop is built from the floor up.
      const on = b > 16.3;
      shop.visible = on;
      if (on) shop.put(b < 18.6 ? b : "whole", b < 18.6 ? (h) => {
        const p = pop(b, 16.3 + 0.11 * h.y + 0.2 * h.r, 0.6);
        return p <= 0 ? null : { y: h.y + 7 * (1 - clamp(p, 0, 1.1)), s: Math.min(1, p) };
      } : undefined);
      shop.position.set(TOP.x - 0.6, TOP.y - 0.35, TOP.z - 0.6);
      shop.scale.setScalar(0.74);
      stand(sign, { x: TOP.x - 0.6, y: TOP.y + 3.95, z: TOP.z + 0.9, s: 0.72 * pop(b, 17.4, 0.5) * (1 + 0.12 * hit(b, 23.2, 0.8)) });
      const run = go(b, 18.3, 1, SURGE);
      stand(ava, { x: mix(TOP.x - 7, TOP.x - 1.9, run), y: TOP.y, z: TOP.z + 2, s: b < 18.2 ? 0 : 1.35, ry: 40 * (1 - run) + 8 });
      ava.pose({ walk: run < 1 ? b * 9 : undefined, squash: 0.2 * hit(b, 21.2, 0.7), head: { x: b > 19.6 && b < 21.2 ? -0.4 : 0 } });
      stand(mvp, { x: TOP.x - 1.9, y: TOP.y + 3.05 + 8 * fall(b, 21.2, 0.6, 0.03), z: TOP.z + 2.3, s: b < 20.6 ? 0 : 0.84, ry: 16 * hit(b, 21.2, 2) });
      const say = pop(b, 19.3, 0.6);
      stand(line, { x: mix(-10, eye(3).x - 0.4, say), y: TOP.y + 0.7, z: TOP.z + 3.6, s: b < 19.2 || b >= 25 ? 0 : 0.84 });
      const c = cam(b);
      return { ...c, focus: c.dist - 0.8, blur: 0.06, bloom: 0.05 + 0.08 * hit(b, 17.4, 1.5) };
    };
  },
};
