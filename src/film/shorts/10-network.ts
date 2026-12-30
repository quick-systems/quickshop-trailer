import type { Film } from "../kit/film";
import { clamp, fall, go, hit, IN, mix, path, pop, SURGE } from "../kit/ease";
import { box, text, tick } from "../kit/paint";
import { fill, isle, merge, tree, type BlockName, type Spot } from "../gl/blocks";
import { stand, v3 } from "../gl/things";
import { bought, crowd, label, tag } from "../parts/props";
import { PAID } from "../kit/words";
import { button, SKINS } from "../parts/ui";

// One store at the top, three servers below it. The order runs down all three ways, and one server answers.
const RUN = [4.6, 7.4] as const;
const ISLES = [{ x: -5.6, name: "Survival" }, { x: 0, name: "SkyBlock" }, { x: 5.6, name: "Creative" }] as const;
const Y = -13;
const rock = (top: BlockName, under: BlockName, more: Spot[], seed: number) => merge(isle(3, 3, top, under, seed), more);
const red = { ...SKINS.night, bg: "#1d0a10", act: "#8b3fe8" };
export const short10: Film = {
  id: "short-10-network",
  beats: 27,
  card: 21,
  dark: true,
  wow: 4.6,
  result: 7.4,
  hits: [[0.8, 0.6], [2.8, 0.3], [7.4, 0.9], [9.2, 0.6], [15, 0.4], [15.5, 0.4], [16, 0.5]],
  studio: { wall: "#7a1020", lamps: ["#ffffff", "#ffd9c9", "#ff7a7a"], power: 0.75 },
  sky: { top: "#b3122b", low: "#4a0613", spot: "#ff5a5a", at: [0.46, 0.5], size: 0.6, power: 0.18 },
  says: [
    { at: -0.15, to: 4.4, rows: ["Three servers.", "One rank store."], size: 116 },
    { at: 7.4, to: 11.4, rows: ["Only SkyBlock", "gets it."] },
    { at: 11.6, to: 16, rows: ["The right server.", "Every time."], size: 114 },
    { at: 16.1, to: 21, rows: ["Plugin on", "every server."] },
    { at: 7.6, to: 21, rows: ["Needs Pro or Network"], kind: "line", size: 58, y: 700, weight: 720, plate: "rgba(40,4,12,.7)" },
  ],
  end: { rows: ["One store", "for all."], button: "Try the store", fee: PAID, from: { x: 500, y: 1150, w: 760, h: 230, r: 60, fill: "#3b0a14" }, flood: ["#d21f3a", "#5c0918"] },
  events: [
    { b: 0.8, what: "a store card lands with three ways running out of it", learn: "one store is tied to several servers" },
    { b: 2.8, what: "Add to cart is pressed on the SkyBlock VIP", learn: "somebody buys a rank for one of them" },
    { b: 4.6, what: "the card bursts into light that runs down three ways", learn: "the order goes out to the servers" },
    { b: 6.4, what: "three islands come into view", learn: "Survival, SkyBlock and Creative" },
    { b: 7.4, what: "the middle island lights up, the other two go dark", learn: "only the right server takes the order" },
    { b: 9.2, what: "[VIP] lands over Milo on SkyBlock", learn: "he has it where he plays" },
    { b: 11, what: "the chat of SkyBlock names it", learn: "delivered in the game" },
    { b: 12.8, what: "a second order runs down and lights up Creative", learn: "another product goes to another server" },
    { b: 14, what: "Ava on Creative gets [MVP]", learn: "every order finds its own server" },
    { b: 16, what: "a violet plugin block has dropped onto each island", learn: "each server needs the plugin" },
    { b: 17.8, what: "all three plugin blocks get a green tick", learn: "all three are tied to the store" },
    { b: 19.5, what: "the third order lights up Survival, Juno has [LEGEND]", learn: "all three sell" },
  ],
  cues: [
    [0.8, "impact", -1], [2.8, "click", 5], [3.4, "swell", 1, 0, 4.6], [4.6, "impact", -1], [4.7, "sweep", 6, 0, 7.2], [7.4, "impact", 0], [7.42, "toggle", 4], [9.2, "rankup", 2], [11, "pop", 2], [12.8, "toggle", 4], [14, "rankup", 0], [15, "thud", 2, -0.3], [15.5, "thud", 2], [16, "thud", 3, 0.3], [17.8, "chime", 2], [19.5, "rankup", 0], [21, "logo", 2], [24.7, "click", 2],
  ],
  build: (kit) => {
    kit.key.color.set("#ffe6da");
    kit.key.intensity = 2;
    kit.fill.color.set("#ff9f9f");
    kit.fill.groundColor.set("#3a0610");
    kit.fill.intensity = 0.7;
    kit.key.position.set(-5, 14, 12);
    const store = kit.card(800, 700, (c, b) => {
      box(c, 0, 0, 800, 700, 50, red.bg);
      text(c, "Blockhaven", 54, 118, { size: 84, weight: 780, story: true });
      box(c, 40, 170, 720, 300, 36, "#34121b");
      text(c, "SkyBlock VIP", 80, 276, { size: 88, weight: 740, story: true });
      text(c, "$4.99", 80, 400, { size: 100, weight: 800, ink: "#d9b8ff", story: true });
      button(c, 40, 506, 720, 154, "Add to cart", red, b < 2.8 ? go(b, 2.5, 0.3) : hit(b, 2.8, 0.9), 78);
    }, { r: 50, d: 0.3, edge: "#3b0a14", state: (b) => (b < 2.4 ? 0 : b < 4 ? b : 1) });
    const isles = [
      kit.world(rock("grass", "stone", [...tree(-2, -1, 2), ...tree(2, -2, 2)], 4)),
      kit.world(rock("sand", "white", [...fill([1, 1, -2], [2, 1, -1], "violet")], 7)),
      kit.world(rock("pale", "dark", [...fill([-2, 1, -2], [-1, 3, -1], "blue"), ...fill([1, 1, -2], [2, 2, -1], "gold"), ...fill([0, 1, -2], [0, 4, -2], "red")], 9)),
    ];
    const names = ISLES.map((i) => label(kit, i.name, { size: 74, fill: "#22060d", ink: "#ffffff" }));
    // A way: a row of blocks from the store down to its island, lit from the top as the order passes.
    const N = 26;
    const ways = ISLES.map(({ x }) =>
      kit.world(Array.from({ length: N }, (_, i): Spot => [Math.round(x * 100 + i), i, 0, "pale"]), { size: 0.42 }),
    );
    const wayAt = (x: number, p: number) => v3(mix(x * 0.16, x, p * p * (3 - 2 * p)), mix(-3.4, Y + 4.8, p), -0.6 * Math.sin(Math.PI * p));
    const lights = ISLES.map(() => kit.glow(3.4, 3.4, "#ffb3a8", 0.4, 2));
    const gems = ISLES.map(() => kit.gem(1.25));
    const people = [kit.person("Juno"), kit.person("Milo"), kit.person("Ava")];
    const tags = [tag(kit, "LEGEND", 84, "#ff8a6a", 0.4), tag(kit, "VIP", 120, "#2fd884", 0.35), tag(kit, "MVP", 104, "#ffc53a", 0.35)];
    const line = bought(kit, "Milo", "VIP rank", "#58e08f", 130);
    const plugs = ISLES.map(() => kit.card(300, 300, (c, b) => {
      box(c, 0, 0, 300, 300, 50, "#8b3fe8");
      const p = go(b, 17.8, 0.5);
      if (p > 0) tick(c, 150, 150, 96, p);
      else text(c, ".jar", 150, 176, { size: 96, weight: 760, align: "center" });
    }, { r: 50, d: 0.9, edge: "#5b1fc0", metal: 0.1, state: (b) => (b > 17.7 && b < 18.5 ? b : b > 18 ? 1 : 0) }));
    ISLES.forEach(({ x }, i) => kit.burst({ at: [19.5, 7.4, 12.8][i], n: 46, inks: ["#ffffff", "#a855f7", "#ffd98a"], from: [x, Y + 1.4, 1.5], power: 9, size: 0.22, wide: 1, seed: 4 + i }));
    kit.burst({ at: 9.2, n: 46, inks: ["#2fd884", "#ffffff"], from: [0, Y + 4.6, 1.8], power: 8, size: 0.2, seed: 9 });
    const cam = path({ x: 0, y: 0.4, dist: 18, yaw: -16, pitch: 7, roll: 0 }, [
      [0, { yaw: -7, dist: 16.4 }, 4.2], [4.3, { y: Y + 3.2, dist: 26, yaw: 5, pitch: 12 }, 3, SURGE], [7.2, { dist: 17, y: Y + 3.1, yaw: -6, pitch: 8 }, 1.6, SURGE], [9.4, { yaw: 4, dist: 16 }, 2.6],
      [12.2, { x: 5.4, yaw: 8, dist: 17 }, 1.2, SURGE], [14.4, { x: 0, dist: 31, yaw: -3, pitch: 15, y: Y + 3.4 }, 1.7, SURGE], [16.6, { yaw: 3 }, 2.4], [18.9, { x: -5.4, dist: 17, yaw: -7, pitch: 8, y: Y + 3.1 }, 1.1, SURGE],
    ]);
    crowd(kit, people);
    return (b) => {
      stand(store, { x: -0.3, y: -0.75, z: 0.6 + 10 * fall(b, 0.8, 1.1, 0.02), rx: -16 * hit(b, 0.8, 1), s: b > 5.4 ? 0 : 1 - go(b, 4.6, 0.8, IN), rz: 3 * hit(b, 2.8, 1) });
      const runs = [[RUN[0], [0, 1, 2]], [11.7, [2]], [18.4, [0]]] as const;
      ISLES.forEach(({ x }, i) => {
        let head = -1;
        let on = 0;
        for (const [at, who] of runs) if ((who as readonly number[]).includes(i) && b >= at) {
          const long = at === RUN[0] ? RUN[1] - RUN[0] : 1.1;
          head = clamp((b - at) / long);
          on = 1 - go(b, at + long, 1.2);
        }
        const move = head >= 0 && head < 1;
        const at = wayAt(x, move ? head : 1);
        stand(gems[i], { x: at.x, y: at.y, z: at.z + 0.7, ry: b * 130, s: move ? 1 : 0 });
        stand(lights[i], { x: at.x, y: at.y, z: at.z + 0.9, s: move ? 1 : 0 });
        const seen = go(b, 0.9, 0.6);
        ways[i].put(b < 21 ? b : "end", (h) => {
          const n = h.y;
          const p = n / (N - 1);
          const w = wayAt(x, p);
          const lit = head >= 0 && p <= head ? 0.55 + 0.45 * on : 0.55;
          const near = move ? Math.max(0, 1 - Math.abs(p - head) * 9) : 0;
          if (b > 7 && p < 0.42 * go(b, 7, 0.6)) return null;
          return { x: w.x, y: w.y, z: w.z, s: seen * (lit + 0.8 * near) * 0.9, ry: 45 * near };
        });
        // The right one comes forward in the light; the others stay small and dark.
        const mine = i === 1 ? go(b, 7.4, 0.5) : i === 2 ? go(b, 12.8, 0.5) : go(b, 19.5, 0.5);
        const no = i === 1 ? 0 : go(b, 7.4, 0.5) * (1 - mine) * (1 - go(b, 14.4, 1));
        stand(isles[i], { x, y: Y - 0.5 - 1.7 * no + 0.3 * hit(b, i === 1 ? 7.4 : i === 2 ? 12.8 : 19.5, 0.8), z: -2.2 * no, s: 0.86 * (1 - 0.3 * no), ry: 10 * Math.sin(b * 0.3 + i) });
        const wide = go(b, 14.4, 1.4) * (1 - go(b, 18.9, 0.8));
        stand(names[i], { x, y: Y - 1.6 - 1.7 * no, z: 3.2 - 2.2 * no, s: (b < 5.6 ? 0 : 0.88 + 0.36 * wide) * (1 - 0.3 * no) });
        const own = i === 1 ? 9.2 : i === 2 ? 14 : 19.9;
        const who = people[i];
        stand(who, { x, y: Y - 1.7 * no, z: 1.3 - 2.2 * no, s: 1.5 * (1 - 0.3 * no), ry: 8 * Math.sin(b * 0.8 + i) });
        who.pose({ squash: 0.2 * hit(b, own, 0.7), head: { x: b > own - 1.4 && b < own ? -0.45 : 0 } });
        stand(tags[i], { x, y: Y + 3.75 + 9 * fall(b, own, 0.6, 0.02), z: 1.7, ry: 16 * hit(b, own, 2), s: b < own - 0.6 ? 0 : 0.92 });
        const drop = [15, 15.5, 16][i];
        stand(plugs[i], { x: x + 1.7, y: Y + 0.95 + 12 * fall(b, drop, 0.8, 0.03), z: 2.4, ry: -14, s: b < drop - 0.8 ? 0 : 0.62 * (1 + 0.25 * hit(b, 17.8, 0.7)) });
      });
      const say = pop(b, 11, 0.6);
      stand(line, { x: mix(-10, 0, say) - 12 * go(b, 12.4, 0.5, IN), y: Y + 0.35, z: 4, s: b < 10.9 || b > 13 ? 0 : 0.74 });
      const c = cam(b);
      return { ...c, x: c.x + 0.35, z: 0, blur: 0.05, bloom: 0.06 + 0.1 * hit(b, 7.4, 1.4) };
    };
  },
};
