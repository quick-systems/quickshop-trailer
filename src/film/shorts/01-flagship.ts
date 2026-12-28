import type { Film } from "../kit/film";
import { clamp, fall, go, hit, IN, mix, path, pop, SURGE, track } from "../kit/ease";
import { box, text, tick, down } from "../kit/paint";
import { fill, isle, merge } from "../gl/blocks";
import { stand } from "../gl/things";
import { button, chat, chatWide, field, product, RANK, SKINS } from "../parts/ui";
import { FREE, PRESS } from "../kit/words";

// One move of the camera along one rail: the rank in the game, back to the store, and the whole purchase forward again.
const SHOP = 0;
const PAY = 15;
const GAME = 30;
export const short01: Film = {
  id: "short-01-flagship",
  beats: 28.7,
  card: 22.7,
  dark: true,
  wow: 4,
  result: 13,
  freeze: undefined,
  hits: [[0.8, 0.9], [2.2, 0.4], [7, 0.35], [13, 1], [19.2, 0.8], [21, 0.35]],
  studio: { wall: "#0b0616", lamps: ["#f4e9ff", "#a855f7", "#7c3aed"] },
  sky: { top: "#07040d", low: "#140a26", spot: "#4a1d96", at: [0.5, 0.42], size: 0.55, power: 0.75 },
  says: [
    { at: -0.15, to: 3.6, rows: ["Your server", "can sell this."] },
    { at: 3.65, to: 6, rows: ["How?"], size: 190, y: 540 },
    { at: 6.1, to: 10, rows: ["Milo buys MVP."] },
    { at: 13.1, to: 17.8, rows: ["Rank delivered.", "*Automatically."], hot: "#c9a4ff", size: 116 },
    { at: 19.1, to: 22.7, rows: ["No card", "to sign up."] },
    { at: 19.1, to: 22.7, rows: FREE, kind: "line", y: 700 },
  ],
  end: { rows: ["Open your store."], size: 116, button: "Start for free", fee: FREE, from: { x: 540, y: 1130, w: 560, h: 170, r: 85, fill: "#ffffff" }, flood: ["#2a1257", "#0b0616"] },
  events: [
    { b: 0.8, what: "[MVP] slams down over Milo's head", learn: "this is about a rank in a Minecraft server" },
    { b: 2.2, what: "a $9.99 price sticker is stamped on the rank", learn: "the rank is for sale" },
    { b: 4, what: "the rank is ripped off again and everything runs backwards", learn: "we are about to see how it got there" },
    { b: 5.8, what: "a product card with the gem fills the frame", learn: "it starts in a web store" },
    { b: 7, what: "Add to cart is pressed and the gem jumps out", learn: "a player buys it" },
    { b: 8.9, what: "the checkout with the name Milo", learn: "he types his name and pays" },
    { b: 10.4, what: "the checkout turns green with a tick", learn: "$9.99 is paid" },
    { b: 11.8, what: "the gem reaches the island where Milo stands without a rank", learn: "the order goes to the game" },
    { b: 13, what: "the gem bursts into [MVP] over Milo", learn: "the rank is there" },
    { b: 14.8, what: "a line in the chat names the purchase", learn: "everybody on the server sees it" },
    { b: 16.6, what: "Milo leaps, the rank with him", learn: "the buyer is happy" },
    { b: 18.1, what: "a bank card drops in front of everything", learn: "now: what does it cost me" },
    { b: 19.2, what: "the gem smashes the bank card to pieces", learn: "no card is needed to sign up, only a fee per sale" },
    { b: 21, what: "a $0 a month sticker is stamped on the scene", learn: "the plan costs nothing a month" },
  ],
  cues: [
    [0.8, "impact", 0], [2.2, "thud", 0], [3.1, "swell", 0, 0, 4], [5.8, "thud", -4], [7, "click", 2], [7.05, "pop", 0], [8.9, "thud", -3], [9.4, "key", 0], [9.6, "key", 0], [10.4, "chime", 3], [11.6, "swell", 1, 0, 13],
    [13, "impact", 1], [13.05, "rankup", 2], [14.8, "pop", 1], [16.6, "pop", -2], [18.1, "thud", 1], [19.2, "impact", -2], [21, "thud", 2], [22.7, "logo", 2], [26.4, "click", 2],
  ],
  build: (kit) => {
    kit.key.color.set("#d8c6ff");
    kit.key.intensity = 1.5;
    kit.fill.color.set("#7a5be0");
    kit.fill.groundColor.set("#1a0d33");
    kit.fill.intensity = 0.7;
    kit.env(0.75);
    const land = kit.world(merge(isle(5, 4, "grass", "stone", 4), [[-4, 1, -2, "lamp"], [4, 1, -2, "violet"], [3, 1, -3, "violet"], [3, 2, -3, "lamp"], ...fill([-3, 1, -4], [-3, 3, -4], "log"), ...fill([-4, 4, -5], [-2, 5, -3], "leaf")]));
    land.position.set(GAME - 0.4, -7.2, 0);
    land.scale.setScalar(1.55);
    const milo = kit.person("Milo");
    const rank = kit.letters("[MVP]", 184, { ink: RANK.MVP, metal: 0.4, rough: 0.24, glow: 0.5, env: 1.5 }, { depth: 0.36 });
    const sticker = kit.card(330, 150, (c) => (box(c, 0, 0, 330, 150, 75, "#ffffff"), text(c, "$9.99", 165, 105, { size: 94, weight: 780, ink: "#1a1030", align: "center", story: true })), { r: 75, edge: "#ffffff", metal: 0 });
    const zero = kit.card(560, 170, (c) => (box(c, 0, 0, 560, 170, 85, "#ffffff"), text(c, "$0 a month", 280, 116, { size: 92, weight: 780, ink: "#1a1030", align: "center", story: true })), { r: 85, edge: "#ffffff", metal: 0 });
    const night = { ...SKINS.night, act: "#8b3fe8" };
    const shop = kit.card(780, 960, (c, b) => product(c, 780, 960, night, { name: "MVP rank", price: "$9.99", press: b > 6.6 ? (b < 7 ? go(b, 6.7, 0.3) : hit(b, 7, 0.8)) : 0, size: 88 }), { state: (b) => (b > 6.6 && b < 9 ? b : 0) });
    const pay = kit.card(800, 800, (c, b) => {
      box(c, 0, 0, 800, 800, 40, SKINS.day.bg);
      text(c, "Total", 56, 128, { size: 76, weight: 640, ink: SKINS.day.soft, story: true });
      text(c, "$9.99", 744, 128, { size: 92, weight: 780, ink: SKINS.day.ink, align: "right", story: true });
      field(c, 50, 210, 700, 160, "Milo".slice(0, Math.max(0, Math.floor((b - 8.6) / 0.22))), SKINS.day, { on: b < 9.9, hint: "Username", caret: b < 9.9 });
      const p = go(b, 10.2, 0.35, IN);
      button(c, 50, 430, 700, 190, "Pay $9.99", { ...SKINS.day, act: "#635bff" }, b < 10.4 ? go(b, 10, 0.3) : 0, 84);
      if (p > 0) {
        c.save();
        c.beginPath();
        c.arc(400, 525, p * 760, 0, 7);
        c.clip();
        box(c, 0, 0, 800, 800, 40, down(c, 0, 800, "#25cf78", "#12a45a"));
        tick(c, 400, 330, 190, go(b, 10.45, 0.45), "rgba(255,255,255,.18)");
        text(c, "Paid $9.99", 400, 680, { size: 116, weight: 780, align: "center", story: true });
        c.restore();
      }
      text(c, b < 10.2 ? "Paid to your own Stripe" : "", 400, 716, { size: 54, weight: 560, ink: SKINS.day.soft, align: "center" });
    }, { state: (b) => (b < 8.4 ? 0 : b > 12 ? 1 : b), edge: "#dfe5f2", metal: 0.1 });
    const words = [["Milo", "#ffffff"], ["bought", "#b9b3c9"], ["MVP rank", RANK.MVP]] as const;
    const line = kit.card(chatWide(null, words, 128), 128, (c) => chat(c, chatWide(c, words, 128), 128, words), { r: 18 });
    const bank = kit.card(780, 490, (c) => {
      box(c, 0, 0, 780, 490, 46, down(c, 0, 490, "#5d6a86", "#2b3450"));
      box(c, 64, 150, 120, 92, 16, "#f0c66a");
      text(c, "•••• •••• •••• 4242", 64, 350, { size: 62, weight: 600, ink: "#f1f4ff", font: "mono" });
      text(c, "CARD", 716, 108, { size: 60, weight: 760, ink: "#dfe6fb", align: "right" });
    }, { r: 46, edge: "#8390b0" });
    const gem = kit.gem(300);
    const halo = kit.glow(9, 9, "#8b3fe8", 0.5, 2.2);
    const G = GAME - 0.4;
    kit.ring(0.8, "#a86bff", { reach: 9 }).position.set(G, -5.6, 0);
    kit.ring(13, "#ffc53a", { reach: 11 }).position.set(G, -5.6, 0);
    kit.burst({ at: 0.8, n: 40, inks: [RANK.MVP, "#a86bff", "#ffffff"], from: [G, 1.2, 0.6], power: 9, seed: 2 });
    kit.burst({ at: 13, n: 90, inks: [RANK.MVP, "#8b3fe8", "#d9b8ff", "#ffffff"], from: [G, 1.4, 0.8], power: 13, size: 0.28, seed: 3 });
    kit.burst({ at: 7, n: 26, inks: ["#8b3fe8", "#d9b8ff"], from: [SHOP - 0.4, -3.6, 0.6], power: 7, seed: 4 });
    kit.burst({ at: 19.2, n: 120, inks: ["#5d6a86", "#2b3450", "#f0c66a", "#8390b0"], from: [G, -1.2, 4.2], power: 12, size: 0.42, wide: 3, seed: 5 });
    const cam = path({ x: G, y: 0, dist: 15.2, yaw: 0, pitch: 3, roll: 0 }, [
      [0, { dist: 14.4 }, 3.8, SURGE],
      [4, { x: SHOP - 0.0, dist: 17.4, yaw: 0, pitch: 0 }, 1.5, SURGE],
      [6.6, { dist: 16.6, yaw: -7 }, 1.6],
      [7.5, { x: PAY, yaw: 8, dist: 17 }, 1.7, SURGE],
      [9.6, { yaw: -5, dist: 15.6 }, 1.6],
      [11.1, { x: G, yaw: 10, dist: 19, pitch: 8 }, 1.9, SURGE],
      [13, { yaw: 0, dist: 14.6, pitch: 3 }, 0.9],
      [14.6, { yaw: -12, dist: 16.2, pitch: 4 }, 2.4],
      [17.8, { yaw: 4, dist: 21, pitch: 2 }, 1.2],
      [19.2, { yaw: -3, dist: 19 }, 2],
    ]);
    const turn = track(0, [[0.8, 0.5, 0.8], [4, -0.3, 0.6], [11.2, 0.25, 0.5], [13, 0, 0.3], [15.2, -0.5, 0.7]]);
    kit.finale([milo, rank], (s) => {
      const up = pop(s, 0.8, 0.8);
      const jump = Math.max(0, Math.sin(clamp((s - PRESS) / 1) * Math.PI));
      stand(milo, { x: -0.4, y: -21 + 6 * up + 0.5 * jump, s: 4, ry: 10 * Math.sin(s * 1.1) });
      milo.pose({ head: { x: -0.12 }, armL: { x: -2.2 * jump }, armR: { x: -2.2 * jump } });
      stand(rank, { x: -0.4, y: -12.2 + 6 * pop(s, 1, 0.8) + 0.5 * jump, z: 0.6, ry: 12 * Math.sin(s * 1.1), s: 0.72 });
    });
    return (b) => {
      const cut = b >= 17.9;
      const sink = 16 * go(b, 22.4, 1.6, IN);
      // Milo and his land.
      const jump = b > 16.2 && b < 17.4 ? Math.sin(((b - 16.2) / 1.2) * Math.PI) : 0;
      const dent = 0.16 * hit(b, 0.8, 0.7) * (b < 4 ? 1 : 0) + 0.2 * hit(b, 13, 0.8);
      stand(milo, { x: G, y: -5.65 + 1.1 * jump - sink, z: 0, s: 2.75, ry: turn(b) * 28 });
      land.position.y = -7.2 - sink;
      const look = b < 0.8 ? -0.5 * (1 - b) : b > 11.2 && b < 13 ? -0.5 : 0;
      milo.pose({ squash: dent, head: { x: look, y: turn(b) * 0.5 }, armL: { x: 0.15 * Math.sin(b * 2) - 1.4 * jump, z: -0.5 * jump }, armR: { x: -0.15 * Math.sin(b * 2) - 1.4 * jump, z: 0.5 * jump }, legL: -0.5 * jump, legR: 0.4 * jump });
      // The rank: down, off again, and down for good.
      const first = b < 4.1;
      const off = go(b, 4, 0.7, IN);
      const y1 = 1.15 + 9 * fall(b, 0.8, 1.35) * (b < 0.8 ? 1 : 0) - 0.12 * hit(b, 0.8, 0.5) + 11 * off;
      const p2 = pop(b, 13, 0.7);
      if (first || off < 1 && b < 5) stand(rank, { x: G, y: y1, z: 0.4, rx: b < 0.8 ? 40 * (0.8 - b) : 0, ry: -14 + 22 * go(b, 0.8, 2.6) + 60 * off, s: 1 });
      else stand(rank, { x: G + (b > 13 ? 0 : 0), y: 0.95 + 1.1 * jump + 0.05 * Math.sin(b * 1.6) - sink, z: 0.4, ry: -18 * hit(b, 13, 2) + 6 * Math.sin(b * 0.9), s: b < 13 ? 0 : 0.4 + 0.6 * p2 });
      const st = pop(b, 2.15, 0.5);
      stand(sticker, { x: G + 2.3, y: y1 - 2.9, z: 1.6, rz: -9, ry: -8, s: b < 2.05 || b > 4.8 ? 0 : mix(2.6, 1, clamp(st, 0, 1.2)) });
      // The gem, the thing that travels.
      const home = { x: SHOP - 0.4, y: 0.75, z: 1.3 };
      const air = go(b, 7, 1.9, (v) => v);
      const air2 = go(b, 11, 2, (v) => v);
      const spin = b * 52;
      if (b < 4.4 || cut) {
        // It comes from below and goes right through the card.
        const up = go(b, 18.75, 0.45, IN);
        const over = hit(b, 19.2, 1.4);
        stand(gem, { x: G, y: mix(-10, -0.9, up) + 1.6 * over * (b > 19.2 ? 1 - over : 0), z: 4, ry: spin * 2 + 200 * go(b, 19.2, 2), rx: 8, s: b > 18.7 && b < 22.7 ? 1.25 : 0 });
      } else if (b < 7) stand(gem, { ...home, y: home.y + 0.12 * Math.sin(b * 2), ry: spin, rx: 10, s: 1.25 });
      else if (b < 11) stand(gem, { x: mix(home.x, PAY + 2.9, go(b, 7, 1.9, SURGE)), y: mix(home.y, 3.2, air) + 3.4 * Math.sin(Math.PI * air) * (1 - 0.3 * air), z: mix(1.3, 2.4, air), ry: spin * 3, rx: 20, s: mix(1.25, 0.62, air) });
      else stand(gem, { x: mix(PAY + 2.9, G, go(b, 11, 1.9, SURGE)), y: mix(3.2, 1.2, air2) + 3.4 * Math.sin(Math.PI * air2), z: mix(2.4, 0.6, air2), ry: spin * 4, rx: 25, s: b < 13 ? mix(0.62, 1.1, air2) : 0 });
      halo.visible = gem.visible;
      halo.position.copy(gem.position).setZ(gem.position.z - 1.2);
      halo.power.value = 0.5 + 0.5 * hit(b, 7, 1);
      stand(shop, { x: SHOP - 0.4, y: -1.35, ry: 5 - 10 * go(b, 5.4, 3), rx: -2, s: b > 4 && b < 8.2 ? (1 - 0.03 * hit(b, 7, 0.7)) * (1 - go(b, 7.6, 0.5, IN)) : 0 });
      stand(pay, { x: PAY - 0.4, y: -1.4 - 0.5 * hit(b, 8.9, 0.8), ry: -8 + 8 * go(b, 8.4, 2), s: b > 7.2 && b < 12 ? (1 + 0.05 * hit(b, 10.4, 0.8)) * (1 - go(b, 11, 0.5, IN)) : 0 });
      const say = pop(b, 14.8, 0.6);
      stand(line, { x: G + mix(-9, 0, say), y: -4.35, z: 3, s: b < 14.7 || cut ? 0 : 0.98 });
      const st2 = pop(b, 20.95, 0.5);
      stand(zero, { x: G + 0.4, y: -1.7, z: 5.4, rz: -6, s: b < 20.9 ? 0 : mix(2.4, 1, clamp(st2, 0, 1.2)) });
      // The card nobody asks for.
      const f = fall(b, 18.5, 0.8, 0.03);
      stand(bank, { x: G, y: -1.4 + 11 * f, z: 4, rz: -7 + 24 * f, ry: 12 - 10 * go(b, 18.4, 1.6), rx: -4, s: b < 17.6 || b >= 19.2 ? 0 : 1 + 0.06 * go(b, 18.9, 0.3) });
      kit.sky({ top: "#07040d", low: "#140a26", spot: "#4a1d96", at: [0.5, 0.4], size: 0.55, power: 0.75 + 0.9 * Math.max(hit(b, 0.8, 1.6) * (b < 4 ? 1 : 0), hit(b, 13, 2.4), hit(b, 19.2, 1.6)) });
      const c = cam(b);
      return { ...c, y: c.y + 0.6 * jump, focus: b > 18 ? c.dist - 4 : c.dist, blur: b > 18 ? 0.2 : 0.06, bloom: 0.1 + 0.12 * hit(b, 13, 1.6) };
    };
  },
};
