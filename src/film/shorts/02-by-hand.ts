import * as THREE from "three";
import type { Film } from "../kit/film";
import { dice, fall, go, hit, IN, mix, path, pop, SURGE, typed } from "../kit/ease";
import { box, text, tick } from "../kit/paint";
import { fill, isle, lookOf, merge, tree } from "../gl/blocks";
import { stand } from "../gl/things";
import { chat, chatWide, order } from "../parts/ui";
import { FREE } from "../kit/words";

// Night: an order, a keyboard and nobody at it. The command types itself and the day breaks.
const LINES = ["lp user Milo", "parent add vip"];
export const short02: Film = {
  id: "short-02-by-hand",
  beats: 28,
  card: 22,
  ink: (b) => (b < 10.3 ? "#ffffff" : "#2b1500"),
  wow: 7.2,
  result: 12,
  hits: [[0.8, 0.35], [2.1, 0.6], [10, 0.9], [12, 0.9], [15.8, 0.4], [17.6, 0.4]],
  studio: { wall: "#20283f", lamps: ["#fff3da", "#ffb454", "#6f8cff"] },
  sky: { top: "#04081a", low: "#101f4d" },
  says: [
    { at: -0.15, to: 3.7, rows: ["Someone", "bought a rank."] },
    { at: 3.75, to: 7.2, rows: ["Who runs", "the command?"], size: 118 },
    { at: 12.05, to: 15.7, rows: ["The plugin", "did it."] },
    { at: 15.8, to: 21.4, rows: ["Stop typing", "rank commands."], size: 116 },
    { at: 16.2, to: 22, rows: FREE, kind: "line", y: 696, plate: "rgba(255,255,255,.82)" },
  ],
  end: { rows: ["Let the plugin", "do it."], size: 118, button: "Start for free", fee: FREE, from: { x: 520, y: 890, w: 700, h: 170, r: 40, fill: "#ffffff" }, flood: ["#26388f", "#0a1238"], ink: "#ffffff" },
  events: [
    { b: 0.8, what: "the clock on the wall jumps from 02:13 to 02:14", learn: "it is the middle of the night" },
    { b: 2.1, what: "a paid order for $4.99 drops in", learn: "a player bought a rank" },
    { b: 3.7, what: "the lens falls back to a dark room with a bed", learn: "the admin is asleep" },
    { b: 5.6, what: "three Zs pop up over the sleeper", learn: "nobody will type it" },
    { b: 7.2, what: "the order dives into the screen and the screen lights up", learn: "something else takes the order" },
    { b: 8.4, what: "the first line of the command is there under the name quickshop plugin", learn: "the command writes itself" },
    { b: 10, what: "Enter goes down and the walls burst open to daylight", learn: "the command ran" },
    { b: 12, what: "[VIP] lands on Milo in the sun", learn: "he has his rank" },
    { b: 13.9, what: "the chat names the purchase", learn: "the server saw it" },
    { b: 15.8, what: "Ava gets MVP", learn: "it works for the next order too" },
    { b: 17.6, what: "Juno gets LEGEND", learn: "and for the one after it" },
    { b: 19.4, what: "the lens flies back to the bed, now in the sun", learn: "the owner slept through all of it" },
    { b: 21, what: "a message pops up over the sleeper: 3 ranks delivered", learn: "nothing is left to do by hand" },
  ],
  cues: [
    [0.8, "tick", 8], [2.1, "thud", 1], [3.7, "sweep", 0, 0, 5], [5.6, "pop", -6], [7.2, "toggle", 3], ...Array.from({ length: 14 }, (_, i) => [7.7 + i * 0.155, "key", 3 + (i % 3)] as const), [8.6, "swell", 2, 0, 10],
    [10, "enter", 6], [10, "impact", 0], [12, "impact", -2], [12.05, "rankup", 2], [13.9, "pop", 0], [15.8, "thud", 1], [15.85, "chime", -1], [17.6, "thud", 1], [17.65, "chime", -1], [19.2, "thud", -2], [21, "chime", 0], [22, "logo", 2], [25.7, "click", 2],
  ],
  build: (kit) => {
    const { key, fill: soft } = kit;
    const walls = kit.world(merge(fill([-6, 0, -4], [6, 13, -4], (x, y) => ((x * 3 + y * 5) % 11 === 0 ? "stone" : "dark")), fill([-6, 0, -3], [-6, 13, 1], "dark"), fill([6, 0, -3], [6, 13, 1], "dark")));
    const floor = kit.world(merge(isle(15, 2, "grass", "stone", 8), fill([-6, 0, -4], [6, 0, 2], "plank"), fill([-5, 1, -3], [-1, 1, -2], "pale"), fill([1, 1, -2], [5, 1, -1], (x) => (x === 1 ? "white" : "red")), tree(-9, -3, 5), tree(10, -6, 6), tree(4, -9, 6), tree(-4, -10, 5)));
    walls.position.y = floor.position.y = -0.5;
    const rook = kit.person("Rook");
    rook.sleep(true);
    const cover = kit.add(new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.75, 1.75), lookOf("red")));
    cover.position.set(3.95, 1.55, -1.45);
    cover.castShadow = cover.receiveShadow = true;
    const face = "#ff6a3d";
    const [clock, next] = ["02:13", "02:14"].map((n) => kit.letters(n, 235, { ink: face, glow: 1.1, rough: 0.5, env: 0.3 }, { depth: 0.16 }));
    next.each.slice(0, 4).forEach((o) => (o.visible = false));
    const lamp = new THREE.PointLight(face, 60, 12, 1.6);
    lamp.position.set(0, 6, -1.6);
    const glow = new THREE.PointLight("#8fb4ff", 0, 14, 1.4);
    glow.position.set(-2.4, 2.2, 1.2);
    const moon = new THREE.PointLight("#9db8ff", 0, 9, 1.2);
    moon.position.set(1.6, 4.4, 2.6);
    kit.scene.add(lamp, glow, moon);
    const bill = kit.card(760, 440, (c) => order(c, 760, 440, { who: "Milo", what: "VIP rank", price: "$4.99", state: "Paid" }), { edge: "#dfe5f2", metal: 0.1 });
    const screen = kit.card(520, 330, (c, b) => {
      const on = go(b, 7.2, 0.25);
      box(c, 0, 0, 520, 330, 18, on > 0 ? "#0d1430" : "#07080d");
      if (!on) return;
      box(c, 0, 0, 520, 60, 0, "#1c2756");
      text(c, "quickshop plugin", 24, 43, { size: 34, weight: 640, ink: "#a9bdf5" });
      const all = typed(b, 7.6, LINES.join("\n"), 0.085);
      const [one = "", two = ""] = all.split("\n");
      text(c, "> " + one, 24, 142, { size: 54, weight: 640, font: "mono", story: true });
      text(c, two ? "  " + two : "", 24, 214, { size: 54, weight: 640, font: "mono", ink: "#8ff0c0", story: true });
      if (b < 10) box(c, (two ? 90 : 84) + (two || one).length * 30.6, two ? 172 : 100, 24, 52, 4, "#ffffff");
      else box(c, 24, 250, 472, 56, 12, "#1fbf6b");
      if (b >= 10) text(c, "Done", 260, 292, { size: 42, weight: 720, align: "center" });
    }, { state: (b) => (b < 7 ? 0 : b > 11 ? 1 : b), r: 18, dense: 3, gloss: 0 });
    const stand_ = kit.world([[0, 0, 0, "screen"]]);
    const keys = kit.world(fill([0, 0, 0], [11, 0, 3], (x, _, z) => ((x + z) % 5 === 0 ? "violet" : "white")));
    const zs = [0, 1, 2].map((i) => kit.letters("Z", 50 + i * 18, { ink: "#b9c8ff", glow: 0.5 }));
    const [milo, ava, juno] = (["Milo", "Ava", "Juno"] as const).map((n) => kit.person(n));
    const mvp = kit.letters("[VIP]", 140, { ink: "#0c9a55", metal: 0.2, rough: 0.26, glow: 0.2 }, { depth: 0.36 });
    const vip = kit.letters("[MVP]", 74, { ink: "#6d22cf", metal: 0.2, rough: 0.3, glow: 0.12 }, { depth: 0.36 });
    const legend = kit.letters("[LEGEND]", 60, { ink: "#f0523a", metal: 0.2, rough: 0.3, glow: 0.12 }, { depth: 0.36 });
    const words = [["Milo", "#ffffff"], ["bought", "#b9b3c9"], ["VIP rank", "#58e08f"]] as const;
    const line = kit.card(chatWide(null, words, 120), 120, (c) => chat(c, chatWide(c, words, 120), 120, words), { r: 18 });
    const log = kit.card(800, 190, (c) => {
      box(c, 0, 0, 800, 190, 46, "#ffffff");
      tick(c, 104, 95, 54, 1);
      text(c, "3 ranks delivered", 190, 119, { size: 70, weight: 720, ink: "#17131f", story: true });
    }, { r: 46, edge: "#ffffff", metal: 0 });
    const [OX, OZ] = [0, 8];
    kit.burst({ at: 10, n: 110, inks: ["#ffd36b", "#ffffff", "#ff9d3c"], from: [-2, 4, -2], power: 16, size: 0.3, wide: 4, seed: 6 });
    kit.burst({ at: 12, n: 60, inks: ["#0c9a55", "#ffffff", "#ff9d3c"], from: [OX, 5, OZ], power: 8, size: 0.2, seed: 7 });
    kit.burst({ at: 15.8, n: 30, inks: ["#8b3fe8", "#ffffff"], from: [OX - 2.6, 4.2, OZ - 1], power: 6, size: 0.16, seed: 8 });
    kit.burst({ at: 17.6, n: 30, inks: ["#f0523a", "#ffffff"], from: [OX + 2.6, 4.2, OZ - 1], power: 6, size: 0.16, seed: 9 });
    const cam = path({ x: 0.8, y: 5.6, z: -3, dist: 14.5, yaw: 5, pitch: 0, roll: 0 }, [
      [0, { dist: 13.4, yaw: -2 }, 3.4],
      [3.6, { x: 2.7, y: 2.9, z: -1.2, dist: 9.4, yaw: -12, pitch: 9 }, 1.2, SURGE],
      [5.2, { dist: 8.2, yaw: 2 }, 1.8],
      [7.0, { x: -2.3, y: 3.3, z: -2, dist: 10.4, yaw: -8, pitch: 6 }, 1.2, SURGE],
      [8.4, { dist: 9, yaw: 5, pitch: 10 }, 1.8],
      [10, { x: 0, y: 4.0, z: 4, dist: 26, yaw: 10, pitch: 10 }, 1.3, SURGE],
      [11.3, { x: 0.4, y: 3.7, z: OZ, dist: 14.4, yaw: -4, pitch: 3 }, 0.9, SURGE],
      [12.6, { yaw: 9, dist: 13.4 }, 2.6],
      [15.4, { yaw: -5, dist: 16, y: 3.7 }, 1.2],
      [17.2, { yaw: 6 }, 2],
      [19.0, { x: 3.0, y: 3.6, z: -1.2, dist: 11, yaw: -14, pitch: 9 }, 1.1, SURGE],
      [20.2, { yaw: 0 }, 2.4],
    ]);
    const r = dice(4);
    const beats = Array.from({ length: 48 }, () => r());
    kit.finale([rook, ...zs], (s) => {
      stand(rook, { x: -0.8, y: -20.0 + 6 * pop(s, 0.8, 0.8), s: 4, ry: 16, rz: 5 + 2 * Math.sin(s) });
      rook.pose({ head: { x: -0.05, z: 0.12 + 0.05 * Math.sin(s * 1.4) } });
      zs.forEach((z, i) => stand(z, { x: 1.3 + i * 1.1, y: -7.4 + i * 0.65 + 0.12 * Math.sin(s * 2 + i), z: 1, rz: -12, s: 1.3 * pop(s, 1.3 + i * 0.35, 0.5) }));
    });
    return (b) => {
      const day = go(b, 10, 1.3);
      kit.sky({ top: "#04081a", low: "#101f4d" }, { top: "#ffa51f", low: "#fff0c2" }, day);
      key.color.set(day > 0.02 ? "#ffe2ae" : "#6d8cff");
      key.intensity = mix(1.5, 2.1, day) + 0.8 * hit(b, 10, 1.4);
      soft.color.set(day > 0.02 ? "#ffffff" : "#7f9dff");
      soft.intensity = mix(0.75, 0.8, day);
      kit.env(mix(0.4, 0.85, day));
      lamp.intensity = 26 * (b < 4 ? 1 : 0.2) * (1 - day);
      moon.intensity = 34 * (1 - day);
      glow.intensity = (b > 7.2 ? 22 : 0) * (1 - day);
      // The walls stay until Enter goes down, then every block flies its own way.
      const open = b - 10;
      walls.visible = open < 2.4;
      walls.put(open <= 0 ? "whole" : b, open <= 0 ? undefined : (h) => {
        const t = Math.max(0, open - 0.35 * h.r);
        const k = 1 - Math.exp(-2.2 * t);
        const out = h.z < -3.5 ? [h.x * 0.5, 3 + 5 * h.r, -13] : [Math.sign(h.x) * 14, 3 + 6 * h.r, h.z];
        return { x: h.x + out[0] * k, y: h.y + out[1] * k - 2 * t * t, z: h.z + out[2] * k, rx: 5 * t * h.r, rz: 4 * t * (h.r - 0.5), s: 1 - go(open, 1.2 + h.r, 0.8, IN) };
      });
      const flip = go(b, 0.55, 0.25, IN);
      const gone = b > 4.1 ? 0 : 1;
      // The digits hang on the back wall.
      stand(clock, { x: 0.3, y: 6.0, z: -3.3, s: gone });
      stand(next, { x: 0.3, y: 6.0, z: -3.3, s: gone });
      const [three, four] = [clock.each[4], next.each[4]];
      three.position.y = -2.4 * flip;
      three.rotation.x = 1.2 * flip;
      three.visible = b < 0.75;
      four.position.y = 2.8 * fall(b, 0.8, 0.3, 0.04);
      four.visible = b > 0.5;
      // The order: it falls in, waits, and goes into the screen.
      const dive = go(b, 6.6, 0.6, IN);
      const wait = go(b, 3.4, 0.35, IN);
      stand(bill, { x: b < 5 ? 0.8 : mix(2.6, -2.3, dive), y: b < 5 ? 4.1 + 9 * fall(b, 2.1, 0.7, 0.03) - 8 * wait : mix(4.2, 3.2, dive), z: b < 5 ? 0 : mix(1.2, -2.1, dive), rz: b < 5 ? -4 + 10 * fall(b, 2.1, 0.7, 0) : 0, ry: 200 * dive, s: b < 1.3 || b > 7.2 || (b > 3.9 && b < 6.5) ? 0 : b < 5 ? 0.68 : mix(0.42, 0.06, dive) });
      const lie = b < 12;
      stand(rook, { x: 4.6, y: 1.72, z: -1.35, rz: 90, s: 1.65 });
      rook.pose({ head: { z: 0.06 * Math.sin(b * 1.4) } });
      rook.visible = cover.visible = lie || b > 0;
      cover.scale.y = 1 + 0.06 * Math.sin(b * 1.4);
      zs.forEach((z, i) => {
        const p = pop(b, 5.6 + i * 0.22, 0.5);
        stand(z, { x: 1.7 + i * 0.7, y: 2.9 + i * 0.62 + 0.12 * Math.sin(b * 2 + i), z: -0.6, rz: -12, s: b > 5.6 && (b < 9.8 || b > 18.9) ? p : 0 });
      });
      const desk = 1 - go(b, 11, 0.5, IN);
      stand(screen, { x: -2.4, y: 3.25, z: -2.3, rx: -4, s: desk });
      stand(stand_, { x: -2.4, y: 1.4, z: -2.6, s: 0.7 * desk });
      stand(keys, { x: -4.05, y: 1.14, z: -1.75, s: 0.3 * desk });
      const busy = b > 7.6 && b < 10.2;
      keys.put(busy ? Math.floor(b * 26) : "up", (h, n) => ({ y: h.y - (busy && Math.floor((b - 7.6) / 0.085 + beats[n % 48] * 16) % 16 === 0 ? 0.55 : 0), s: 0.86 }));
      // The morning, and three buyers in front of the house.
      const out = b > 10.4;
      const drop = (at: number, y: number) => (b < at - 0.6 ? 0 : y);
      stand(milo, { x: OX, y: 0, z: OZ, s: out ? 2 : 0, ry: -10 + 14 * go(b, 12, 2) });
      milo.pose({ squash: 0.22 * hit(b, 12, 0.7), head: { x: b < 12 ? -0.45 : 0.1 * Math.sin(b), y: 0.3 * Math.sin(b * 0.8) }, armL: { x: 0.2 * Math.sin(b * 1.7) }, armR: { x: b > 13.9 ? -2.4 * pop(b, 13.9, 0.6) * (1 - go(b, 15.4, 0.4)) : 0 } });
      const side = go(b, 14.9, 0.9, SURGE);
      stand(ava, { x: OX - mix(9, 2.75, side), y: 0, z: OZ - 1, s: out ? 1.85 : 0, ry: 14 });
      ava.pose({ walk: side < 1 ? b * 9 : undefined, squash: 0.2 * hit(b, 15.8, 0.7), head: { x: b < 15.8 ? -0.3 : 0 } });
      stand(juno, { x: OX + mix(9, 2.75, go(b, 16.4, 0.9, SURGE)), y: 0, z: OZ - 1, s: out ? 1.85 : 0, ry: -14 });
      juno.pose({ walk: b > 16.4 && b < 17.3 ? b * 9 : undefined, squash: 0.2 * hit(b, 17.6, 0.7), head: { x: b < 17.6 ? -0.3 : 0 } });
      const bob = 0.05 * Math.sin(b * 1.7);
      stand(mvp, { x: OX, y: 4.95 + bob + 9 * fall(b, 12, 0.7, 0.03), z: OZ + 0.3, ry: 14 * hit(b, 12, 2), s: drop(12, 1) * mix(1, 0.62, go(b, 15.1, 0.6)) });
      stand(vip, { x: OX - 2.75, y: 4.2 + bob + 9 * fall(b, 15.8, 0.6, 0.03), z: OZ - 0.7, s: drop(15.8, 1) });
      stand(legend, { x: OX + 2.75, y: 4.2 - bob + 9 * fall(b, 17.6, 0.6, 0.03), z: OZ - 0.7, s: drop(17.6, 1) });
      const say = pop(b, 13.9, 0.6);
      stand(line, { x: OX + mix(-9, 0, say) - 9 * go(b, 15.4, 0.4, IN), y: 0.9, z: OZ + 2, s: b < 13.8 || b > 15.8 ? 0 : 0.82 });
      stand(log, { x: 3.0, y: 4.45, z: 0.4, rz: -3, s: b < 21 || b >= 22 ? 0 : 0.62 * pop(b, 21, 0.45) });
      // The lens flies through where they stand.
      if (b > 19.15) for (const o of [milo, ava, juno, mvp, vip, legend]) o.visible = false;
      const c = cam(b);
      return { ...c, py: b < 3.6 ? -10 : 60 * go(b, 11.3, 0.8) * (1 - go(b, 19, 1)), blur: 0.05, bloom: 0.12 + 0.16 * hit(b, 10, 1.3) };
    };
  },
};
