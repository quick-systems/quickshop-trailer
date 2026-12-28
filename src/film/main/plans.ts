import type { Shot } from "../kit/reel";
import { fall, go, hit, IN, path, pop } from "../kit/ease";
import { box, text, tick } from "../kit/paint";
import { stand } from "../gl/things";

// The three plans as three heavy slabs, each with a block for every server a store may have.
const PLANS = [
  { name: "Free", price: "$0", fee: "5% per sale", servers: 1, fill: "#ffffff", ink: "#17131f", block: "#8b3fe8", at: 0.7 },
  { name: "Pro", price: "$12", fee: "1.5% per sale", servers: 5, fill: "#8b3fe8", ink: "#ffffff", block: "#ffffff", at: 4.2 },
  { name: "Network", price: "$29", fee: "0% per sale", servers: 14, fill: "#17131f", ink: "#ffffff", block: "#c9a4ff", at: 7.8 },
] as const;
const LAST = 11.4;
export const plans: Shot["film"] = {
  dark: true,
  studio: { wall: "#1a0c36", lamps: ["#ffffff", "#c9a4ff", "#7c3aed"], power: 0.9 },
  sky: { top: "#2a0f63", low: "#5b21b6", spot: "#a855f7", at: [0.5, 0.45], size: 0.6, power: 0.35 },
  hits: [[0.7, 0.6], [4.2, 0.6], [7.8, 0.7], [LAST, 0.5], [12.7, 0.3]],
  events: [
    { b: 0.7, what: "a white slab lands: Free, $0, 5% per sale", learn: "what it costs to start" },
    { b: 2.5, what: "one block drops onto the slab", learn: "Free is for one server" },
    { b: 4.2, what: "a violet slab lands under it: Pro, $12, 1.5% per sale", learn: "a lower fee for a monthly price" },
    { b: 6, what: "five blocks drop onto it", learn: "Pro is for a few servers" },
    { b: 7.8, what: "a black slab lands: Network, $29, 0% per sale", learn: "no quickshop fee at all" },
    { b: 9.6, what: "a whole row of blocks drops onto it", learn: "Network is for many servers" },
    { b: LAST, what: "Free comes forward, the other two fall away", learn: "that is where to begin" },
    { b: 12.7, what: "a green tick lands on the Free slab", learn: "this one is chosen" },
  ],
  cues: [...PLANS.map((p) => [p.at, "impact", -1] as const), [2.5, "pop", 0], [6, "pop", 1], [6.1, "pop", 1], [6.2, "pop", 1], [9.6, "pop", 1], [9.7, "pop", 1], [9.8, "pop", 1], [9.9, "pop", 1], [LAST, "thud", 4], [LAST + 0.02, "chime", 1], [12.7, "pop", 2]],
  build: (kit) => {
    kit.key.intensity = 1.9;
    kit.fill.color.set("#d9c4ff");
    kit.fill.groundColor.set("#2a0f63");
    const rows = PLANS.map((p, i) => ({
      ...p,
      slab: kit.card(1040, 250, (c) => {
        box(c, 0, 0, 1040, 250, 48, p.fill);
        text(c, p.name, 48, 116, { size: 96, weight: 780, ink: p.ink, story: true });
        text(c, p.price, i ? 802 : 992, 116, { size: 108, weight: 800, ink: p.ink, align: "right", story: true });
        if (i) text(c, "/month", 992, 114, { size: 56, weight: 600, ink: p.ink, align: "right", story: true });
        text(c, p.fee, 992, 208, { size: 62, weight: 660, ink: p.ink, align: "right", story: true });
      }, { r: 48, d: 0.8, edge: p.fill, metal: 0.1 }),
      blocks: Array.from({ length: p.servers }, () => kit.card(58, 58, (c) => box(c, 0, 0, 58, 58, 12, p.block), { r: 12, d: 0.5, edge: p.block, metal: 0.1 })),
    }));
    const done = kit.card(190, 190, (c) => {
      box(c, 0, 0, 190, 190, 95, "#17b06b");
      tick(c, 95, 95, 92, 1, "rgba(255,255,255,0)");
    }, { r: 95, d: 0.35, edge: "#0b7a42", metal: 0.1 });
    PLANS.forEach((p, i) => kit.burst({ at: p.at, n: 34, inks: [p.fill, "#c9a4ff"], from: [-0.4, 1.25 - 2.13 * i, 1], power: 9, size: 0.2, wide: 3.6, seed: 5 + i }));
    const cam = path({ y: 0, dist: 17.8, yaw: 14, pitch: 6, roll: 0 }, [[0, { yaw: 5, dist: 17 }, 3], [4, { yaw: -8 }, 2.6], [7.6, { yaw: 8, dist: 17.8 }, 2.6], [LAST - 0.2, { yaw: -3, dist: 16.4 }, 1.6]]);
    return (b) => {
      const pick = go(b, LAST, 0.7);
      rows.forEach(({ slab, blocks, at }, i) => {
        const y = 1.25 - 2.13 * i;
        const off = i ? 13 * go(b, LAST + 0.1 * (2 - i), 0.8, IN) : 0;
        const nudge = 0.16 * (rows[i + 1] ? hit(b, rows[i + 1].at, 0.6) : 0);
        const [Y, Z, s] = [y - off - nudge - (i ? 0 : 1.9 * pick), 9 * fall(b, at, 0.9, 0.01) + (i ? 0 : 1.2 * pick), b < at - 0.9 || off > 12.9 ? 0 : 0.8];
        stand(slab, { x: -0.4, y: Y, z: Z, rx: 9 * hit(b, at, 0.8), rz: off * 1.5, s });
        blocks.forEach((o, n) => {
          const p = pop(b, at + 1.8 + Math.min(n, 13) * 0.05, 0.5);
          const [col, row] = [n % 7, Math.floor(n / 7)];
          stand(o, { x: -4 + col * 0.5, y: Y - (i === 2 ? 0.34 : 0.48) - row * 0.42, z: Z + 0.55 + 3 * (1 - p), ry: 90 * (1 - p), s: s && p > 0 ? p * (i === 2 ? 0.64 : 0.76) : 0 });
        });
      });
      const ok = pop(b, 12.7, 0.5);
      stand(done, { x: -0.75, y: -0.5, z: 2.6, rz: -8, s: b < 12.55 ? 0 : 1.9 - 1.1 * Math.min(1.2, ok) });
      const c = cam(b);
      return { ...c, blur: 0.03, bloom: 0.03 };
    };
  },
};
