import type { Film } from "../kit/film";
import { clamp, dice, fall, go, hit, IN, mix, path, pop, SURGE } from "../kit/ease";
import * as THREE from "three";
import { fill, isle, merge, tree } from "../gl/blocks";
import { plated } from "../parts/props";
import { stand } from "../gl/things";
import { chat, chatWide, order, RANK } from "../parts/ui";
import { FREE, PRESS } from "../kit/words";

// The land of the server comes apart under a paid order. The order stays where it is until the land is back.
const [OFF, ON] = [0.3, 8];
const [OFF2, ON2] = [16, 19.6];
export const short07: Film = {
  id: "short-07-order-waits",
  beats: 28,
  card: 22,
  ink: () => "#0d1b33",
  wow: 0.3,
  result: 12,
  freeze: [7, 8],
  hits: [[0.3, 0.8], [8, 0.8], [12, 1], [16, 0.5], [19.6, 0.3], [20.4, 0.7]],
  studio: { wall: "#9fb6d6", lamps: ["#ffffff", "#dbe9ff", "#bcd3ff"], power: 0.7 },
  sky: { top: "#8fbdf0", low: "#eaf4ff" },
  says: [
    { at: -0.15, to: 3.7, rows: ["Server off.", "Rank already paid."], size: 100 },
    { at: 3.75, to: 8, rows: ["Is his", "rank gone?"] },
    { at: 12.05, to: 16.35, rows: ["Delivered when", "the server is back."], size: 104 },
    { at: 16.4, to: 22, rows: ["Restart anytime.", "Orders wait."], size: 106 },
    { at: 16.6, to: 22, rows: FREE, kind: "line", y: 682, plate: "rgba(255,255,255,.82)" },
  ],
  end: { rows: ["Paid orders", "wait."], button: "Start for free", fee: FREE, from: { x: 500, y: 1000, w: 700, h: 300, r: 40, fill: "#ffffff" }, flood: ["#ffffff", "#b9d8fb"] },
  events: [
    { b: 0.3, what: "the lamps die and the sky goes grey", learn: "the server went down" },
    { b: 1.4, what: "the edges of the land break off and fall", learn: "the world is gone for now" },
    { b: 3.3, what: "Milo drops out of the picture", learn: "the player is offline too" },
    { b: 5.2, what: "the order alone hangs in the empty sky and turns to Waiting", learn: "the order did not fall with the server" },
    { b: 8, what: "the light comes back and blocks fly up again", learn: "the server is starting" },
    { b: 9.95, what: "the whole land stands and Milo is back on it", learn: "the server is up" },
    { b: 12, what: "the order folds into [LEGEND] and slams down on Milo", learn: "the rank came after the restart" },
    { b: 14, what: "the chat names the purchase", learn: "it is a normal delivery" },
    { b: 16, what: "Ava and Juno come up and the lamps die again", learn: "the next restart" },
    { b: 17.9, what: "two new orders stack up over the land", learn: "players buy while it is off" },
    { b: 19.6, what: "the lamps come back on", learn: "the server is up again" },
    { b: 20.4, what: "the orders burst into [VIP] and [MVP] over their buyers", learn: "both came as soon as the server was back" },
  ],
  cues: [
    [0.3, "down", 3], [0.35, "impact", -3], [0.9, "crumble", 2, 0, 4.6], [3.3, "pop", -4], [5.2, "toggle", 0], [6.2, "swell", 0, 0, 8], [8, "impact", -1], [8.2, "crumble", -4, 0, 10], [9.95, "thud", 0], [11, "swell", -2, 0, 12],
    [12, "impact", 1], [12.05, "rankup", 2], [14, "pop", 1], [16, "down", 2], [17.9, "thud", 0], [18.3, "thud", 0], [19.6, "toggle", 4], [20.4, "chime", 3], [22, "logo", 2], [25.7, "click", 2],
  ],
  build: (kit) => {
    const { key, fill: soft } = kit;
    const land = kit.world(
      merge(
        isle(7, 5, "snow", "stone", 12),
        fill([-5, 1, -5], [-1, 4, -2], (x, y, z) => (x === -5 || x === -1 || z === -5 || z === -2 ? (z === -2 && x === -3 && y < 3 ? null : y === 3 && (x === -4 || x === -2) && z === -2 ? "lamp" : "plank") : null)),
        fill([-6, 5, -6], [0, 5, -1], "snow"),
        fill([-5, 6, -5], [-1, 6, -2], "snow"),
        tree(4, -4, 6, "fir"), tree(6, 0, 4, "fir"), tree(1, -6, 7, "fir"),
        [[5, 1, 3, "lamp"], [-6, 1, 2, "lamp"], [3, 1, -1, "lamp"]],
      ),
    );
    const milo = kit.person("Milo");
    const [ava, juno] = [kit.person("Ava"), kit.person("Juno")];
    const label = (b: number) => (b < 5.2 ? "Paid" : b < 11 ? "Waiting" : "Delivered");
    const bill = kit.card(960, 440, (c, b) => order(c, 960, 440, { who: "Milo", what: "LEGEND rank", price: "$19.99", state: label(b), ink: label(b) === "Waiting" ? "#f09a12" : "#1fbf6b", done: label(b) === "Waiting" ? 0.001 : 1 }), { edge: "#ffffff", metal: 0, state: label });
    const more = ([["Ava", "VIP rank", "$4.99"], ["Juno", "MVP rank", "$9.99"]] as const).map(([who, what, price]) => kit.card(760, 400, (c, b) => order(c, 760, 400, { who, what, price, state: b < 20.4 ? "Waiting" : "Delivered", ink: b < 20.4 ? "#f09a12" : "#1fbf6b", done: b < 20.4 ? 0.001 : go(b, 20.4, 0.4) }), { edge: "#ffffff", metal: 0, state: (b) => (b < 20.4 ? 0 : b < 21 ? b : 1) }));
    const rank = plated(kit, "[LEGEND]", 104, { ink: "#f0432a", metal: 0.25, rough: 0.24, glow: 0.12, env: 1.1 }, { depth: 0.36 });
    const theirs = [plated(kit, "[VIP]", 84, { ink: "#12a35c", metal: 0.2, rough: 0.26, glow: 0.15 }, { depth: 0.36 }), plated(kit, "[MVP]", 84, { ink: "#f2a900", metal: 0.4, rough: 0.26, glow: 0.25 }, { depth: 0.36 })];
    [-3, 3].forEach((x, i) => kit.burst({ at: 20.4, n: 34, inks: [["#12a35c", "#f2a900"][i], "#ffffff"], from: [x, 0.4, 2], power: 7, size: 0.2, seed: 5 + i }));
    const words = [["Milo", "#ffffff"], ["bought", "#b9b3c9"], ["LEGEND", RANK.LEGEND]] as const;
    const line = kit.card(chatWide(null, words, 124), 124, (c) => chat(c, chatWide(c, words, 124), 124, words), { r: 18 });
    // Snow in the air: it stops with the server.
    const r = dice(21);
    const flakes = kit.add(new THREE.InstancedMesh(new THREE.BoxGeometry(0.09, 0.09, 0.09), new THREE.MeshBasicMaterial({ color: "#ffffff" }), 150));
    flakes.frustumCulled = false;
    const homes = Array.from({ length: 150 }, () => [r() * 22 - 11, r() * 20, r() * 16 - 7, r()]);
    const one = new THREE.Object3D();
    kit.burst({ at: 3.3, n: 34, inks: ["#12a594", "#f2c3a0", "#b4532a", "#2d3557"], from: [0, -2.4, 2], power: 5, size: 0.3, seed: 2 });
    kit.burst({ at: 12, n: 80, inks: [RANK.LEGEND, "#ffffff", "#9cc8ff"], from: [0, 0.8, 2.6], power: 11, size: 0.26, seed: 3 });
    kit.ring(12, "#ffffff", { reach: 8, power: 0.6 }).position.set(0, -4.35, 2);
    const cam = path({ x: 0, y: 0.1, dist: 16.5, yaw: -10, pitch: 6, roll: 0 }, [
      [-0.4, { dist: 15.6, yaw: -5 }, 1.4], [1.0, { y: -0.5, dist: 20, yaw: 12, pitch: 12 }, 3.2, SURGE], [4.4, { dist: 15.4, yaw: 0, pitch: 0 }, 1.8, SURGE],
      [8, { dist: 23, yaw: -16, pitch: 14 }, 1.6, SURGE], [10.6, { dist: 16.4, yaw: 0, pitch: 5 }, 1.5, SURGE], [12.4, { yaw: 12, dist: 15.4 }, 3], [15.7, { yaw: -4, dist: 21, pitch: 10 }, 1.3], [19.6, { yaw: 3, dist: 18.6 }, 2],
    ]);
    kit.finale([milo, ava, juno], (s) => {
      [milo, ava, juno].forEach((p, i) => {
        const jump = Math.max(0, Math.sin(clamp((s - PRESS - 0.12 * i) / 0.9) * Math.PI));
        stand(p, { x: -0.4 + [0, -3.1, 3.1][i], y: -19.6 + 6.6 * pop(s, 0.8 + 0.18 * i, 0.8) + 0.5 * jump, z: i ? -0.6 : 0, s: 3.4, ry: [6, 16, -16][i] * Math.cos(s * 0.8) });
        p.pose({ head: { x: -0.1 }, armR: { x: i ? 0 : -2.5 * go(s, 2, 0.4), z: i ? 0 : 0.3 * Math.sin(s * 5) } });
      });
    });
    return (b) => {
      const dark = clamp(go(b, OFF, 0.35) - go(b, ON, 0.5) + go(b, OFF2, 0.3) - go(b, ON2, 0.3));
      kit.sky({ top: "#8fbdf0", low: "#eef6ff" }, { top: "#8e9bb0", low: "#c3ccd9" }, dark);
      key.intensity = mix(1.7, 0.8, dark) + 1.4 * hit(b, ON, 1.2);
      key.color.set("#fff4e2");
      soft.intensity = mix(0.95, 0.75, dark);
      soft.groundColor.set("#c9d9f2");
      kit.env(mix(0.8, 0.5, dark));
      const top = -4.4;
      land.position.set(0, top - 0.5, 0);
      if (b < 0.4 || (b > 11.2 && b < OFF2)) land.put("whole");
      else if (b < ON) {
        // The outside goes first.
        land.put(b, (h) => {
          const t = b - 0.4 - (1 - h.far / 9.5) * 2.6 - 0.5 * h.r;
          if (t <= 0) return h;
          if (t > 2.4) return null;
          return { x: h.x * (1 + 0.1 * t), y: h.y - 5.2 * t * t, z: h.z * (1 + 0.1 * t), rx: 3 * t * (h.r - 0.5), rz: 4 * t * (h.r - 0.4), s: 1 - 0.3 * go(t, 1.4, 1) };
        });
      } else if (b <= 11.2) {
        land.put(b, (h) => {
          const p = pop(b, ON + 0.1 + (h.far / 9.5) * 1.1 + 0.3 * h.r + Math.max(0, h.y) * 0.07, 0.75);
          return p <= 0 ? null : { x: h.x, y: h.y - 9 * (1 - p), z: h.z, ry: 2.5 * (1 - p), s: Math.min(1, 0.3 + 0.7 * p) };
        });
      } else land.put("again");
      const m = { x: 0, z: 2, s: 2.1 };
      const back = pop(b, 9.9, 0.6);
      const step = go(b, 15.7, 0.8);
      stand(milo, { x: 0, y: top, z: m.z, s: b < 3.3 ? m.s : b < 9.7 ? 0 : m.s * back, ry: -10 + 12 * go(b, 12.4, 3) });
      milo.pose({ squash: 0.2 * hit(b, 12, 0.7), head: { x: b < 3.3 || (b > 10 && b < 12) ? -0.42 : 0, y: b < 3.6 ? 0.25 * Math.sin(b * 3) : 0.2 * Math.sin(b) }, armL: { x: 0.2 * Math.sin(b * 1.5) }, armR: { x: -0.2 * Math.sin(b * 1.5), z: b > 12.6 && b < 15 ? 1.1 * Math.sin((b - 12.6) * 1.3) : 0 } });
      stand(ava, { x: -3, y: top, z: 1, ry: 18, s: 1.9 * pop(b, 15.7, 0.5) });
      stand(juno, { x: 3, y: top, z: 1, ry: -18, s: 1.9 * pop(b, 15.9, 0.5) });
      for (const p of [ava, juno]) p.pose({ head: { x: -0.35 }, squash: 0.18 * hit(b, 20.4, 0.7) });
      // The order never moves far: it hangs on nothing.
      const sway = b > 7 && b < 8 ? 0 : 1;
      const fold = go(b, 11.2, 0.8, IN);
      const pull = go(b, 4.2, 1.2, SURGE) - go(b, 8.4, 1);
      const low = 1 - go(b, 2.6, 1.6, SURGE);
      stand(bill, { x: 0, y: mix(0.75, -0.6, pull) - 3.45 * low + 0.08 * Math.sin(Math.min(b, 7) * 1.6) * sway + 1.6 * Math.sin(Math.PI * fold) * (1 - fold), z: 2.6 + 1.6 * low, ry: 6 * Math.sin(Math.min(b, 7) * 0.8) + 540 * fold, rz: -5 * hit(b, OFF, 1.2), s: b >= 12 ? 0 : mix(mix(mix(0.72, 0.62, low), 0.6, go(b, 8.2, 1.4)), 0.3, fold) });
      stand(rank, { x: 0, y: 0.75 + 0.05 * Math.sin(b * 1.7) + step * 1.0, z: 2.5, ry: 20 * hit(b, 12, 2), s: b < 12 ? 0 : mix(0.5 + 0.5 * pop(b, 12, 0.6), 0.62, step) });
      const say = pop(b, 14, 0.6);
      stand(line, { x: mix(-9, 1.0, say) + 9 * go(b, 15.6, 0.4, IN), y: -3.4, z: 5, s: b < 13.9 || b > 16.4 ? 0 : 0.66 });
      more.forEach((o, i) => {
        const at = 17.9 + i * 0.4;
        const part = go(b, 19.8, 0.6, IN);
        stand(o, { x: mix(0, i ? 3 : -3, part), y: mix((i ? 2.1 : -1.55) * 0.62 - 0.5, 0.4, part) + 8 * fall(b, at, 0.6, 0.03), z: mix(5 + i * 0.1, 2, part), rz: i ? 2.5 : -2.5, ry: -4 + 300 * part, s: b < at - 0.6 || b >= 20.4 ? 0 : mix(0.62, 0.14, part) });
      });
      theirs.forEach((o, i) => stand(o, { x: i ? 3 : -3, y: 0.35, z: 1.4, ry: 20 * hit(b, 20.4, 1.6), s: b < 20.4 ? 0 : pop(b, 20.4, 0.6) }));
      rank.visible &&= b < 17.6 || b > 20.4;
      const air = b < OFF ? b : b < ON ? OFF + 0.4 * (1 - Math.exp(-3 * (b - OFF))) : b - ON + OFF;
      homes.forEach(([x, y, z, k], i) => {
        const h = (((y - air * (0.7 + 0.5 * k)) % 20) + 20) % 20;
        one.position.set(x + 0.5 * Math.sin(air * 0.7 + k * 9), h - 7, z);
        one.scale.setScalar(0.6 + 0.9 * k);
        one.updateMatrix();
        flakes.setMatrixAt(i, one.matrix);
      });
      flakes.instanceMatrix.needsUpdate = true;
      const c = cam(b);
      const front = b > 17.6 && b < 20;
      return { ...c, focus: front ? c.dist - 4.5 : c.dist - 2, blur: front ? 0.1 : 0.05, bloom: 0.04 };
    };
  },
};
