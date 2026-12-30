import type { Film } from "../kit/film";
import { box, text } from "../kit/paint";
import { RANK } from "../parts/ui";
import { FREE } from "../kit/words";
import { isle, merge } from "../gl/blocks";
import { stand } from "../gl/things";

// The picture of the wide trailer on YouTube: the offer on the left, the rank for sale on the right. It has to be read at the size of a stamp.
// The corner at the bottom right stays free, YouTube puts the length there.
export const thumbnail: Film = {
  id: "thumbnail",
  wide: true,
  beats: 2,
  card: 1.9,
  dark: true,
  wow: 1,
  result: 1,
  events: [],
  cues: [],
  studio: { wall: "#1a0b3a", lamps: ["#f4e9ff", "#a855f7", "#7c3aed"] },
  sky: { top: "#2a0f63", low: "#5b1fc0", spot: "#a855f7", at: [0.72, 0.5], size: 0.6, power: 0.8 },
  says: [
    { at: -9, to: 1.8, rows: ["SELL", "RANKS"], size: 316, x: 96, y: 470 },
    { at: -9, to: 1.8, rows: ["on your server"], size: 138, x: 104, y: 945, ink: "#ffd257" },
  ],
  end: { rows: [], button: "Start for free", fee: FREE, from: { x: 0, y: 0, w: 1, h: 1, r: 0, fill: "#ffffff" }, flood: ["#2a1257", "#0b0616"] },
  build: (kit) => {
    kit.key.color.set("#fff2e0");
    kit.key.intensity = 2.5;
    kit.fill.color.set("#c9b4ff");
    kit.fill.groundColor.set("#3a1a80");
    kit.fill.intensity = 1.1;
    kit.env(0.9);
    const land = kit.world(merge(isle(5, 4, "grass", "stone", 4), [[4, 1, -2, "violet"], [3, 1, -3, "violet"], [3, 2, -3, "lamp"]]));
    const milo = kit.person("Milo");
    const rank = kit.letters("[MVP]", 210, { ink: RANK.MVP, metal: 0.35, rough: 0.24, glow: 0.6, env: 1.5 }, { depth: 0.4 });
    const price = kit.card(400, 180, (c) => (box(c, 0, 0, 400, 180, 90, "#ffffff"), text(c, "$9.99", 200, 126, { size: 116, weight: 800, ink: "#1a1030", align: "center" })), { r: 90, edge: "#ffffff", metal: 0 });
    return () => {
      stand(land, { x: 0, y: -7.6, s: 1.55, ry: -8 });
      stand(milo, { x: 0, y: -6.05, s: 3, ry: -16 });
      milo.pose({ head: { x: -0.08, y: -0.15 }, armL: { x: -2.7, z: -0.25 }, armR: { x: -2.7, z: 0.25 } });
      stand(rank, { x: 0, y: 2.35, z: 0.5, ry: -10, s: 0.86 });
      stand(price, { x: 1.35, y: -2.7, z: 2.6, rz: -8, ry: -8, s: 0.92 });
      return { dist: 16, yaw: 0, pitch: 3, y: -0.6, px: 500, blur: 0, bloom: 0.12 };
    };
  },
};
