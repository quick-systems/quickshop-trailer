import * as THREE from "three";
import type { Product } from "../core/store";
import { f, shortOf, useT } from "../brand/kit";
import { cellsOf, decal, drawnPixels, flight, glow, mark, pin, px, shine, stand, sway, v3, type Cells, type Leg } from "../brand/set";
import { PRODUCT, ProductCard } from "../brand/shop";
import { roomOf, Space } from "../brand/space";
import { Command } from "../brand/ui";
import { aim } from "../gl/orbit";
import { clamp01, decay, go, mix, SETTLE, SURGE } from "../kit/ease";

// The tag of a player, made of the pixels it has in the game, stands in front of a tunnel of thirty days. The camera goes through all of them, and at the last one the rank comes apart.
const T = { typed: f(1.5), go: f(3.75), last: f(9.25), gone: f(10), near: f(12.5) };
const DAYS = 30;
const STEP = 3.1;
const PLATE = { w: 1500, h: 1250 };
const [COLS, ROWS] = [6, 5];
const TEXT = ["lp user {player}", "parent addtemp vip 30d"];

// Letters of the game's own proportions, seven dots high.
const FONT: Record<string, string[]> = {
  V: ["1...1", "1...1", "1...1", "1...1", ".1.1.", ".1.1.", "..1.."],
  I: ["111", ".1.", ".1.", ".1.", ".1.", ".1.", "111"],
  P: ["1111.", "1...1", "1...1", "1111.", "1....", "1....", "1...."],
  S: [".1111", "1....", "1....", ".111.", "....1", "....1", "1111."],
  t: [".1.", ".1.", "111", ".1.", ".1.", ".1.", "..1"],
  e: [".....", ".....", ".111.", "1...1", "11111", "1....", ".1111"],
  v: [".....", ".....", "1...1", "1...1", "1...1", ".1.1.", "..1.."],
  "[": ["111", "1..", "1..", "1..", "1..", "1..", "111"],
  "]": ["111", "..1", "..1", "..1", "..1", "..1", "111"],
};
const dots = (word: string, ink: (char: string, j: number) => string, thick = 1.2, own = 0.95): Cells => {
  const cols = [...word].reduce((w, c) => w + FONT[c][0].length + 1, -1);
  const picture = drawnPixels(cols, 7, (c) => {
    let x = 0;
    for (const char of word) {
      FONT[char].forEach((row, j) =>
        [...row].forEach((dot, i) => {
          if (dot !== "1") return;
          c.fillStyle = ink(char, j);
          c.fillRect(x + i, j, 1, 1);
        }),
      );
      x += FONT[char][0].length + 1;
    }
  });
  return cellsOf(picture, { thick, own });
};

// One sheet with all the days on it, cut into thirty plates.
const calendar = (map: THREE.Texture) =>
  Array.from({ length: DAYS }, (_, i) => {
    const plate = decal(PLATE.w / COLS, PLATE.h / ROWS, map);
    const uv = plate.geometry.attributes.uv;
    const [col, row] = [i % COLS, Math.floor(i / COLS)];
    for (let k = 0; k < uv.count; k++) uv.setXY(k, (col + uv.getX(k)) / COLS, 1 - (row + 1 - uv.getY(k)) / ROWS);
    return plate;
  });
const RANK = (c: string, j: number) => (c === "[" || c === "]" ? "#8b7aa8" : j < 3 ? "#d8b4fe" : j < 5 ? "#c084fc" : "#a855f7");
const NAME = (_: string, j: number) => (j > 5 ? "#c9c6d4" : "#ffffff");

const room = roomOf(
  { days: { ...PLATE, dense: 1, still: true }, command: { w: 880, h: 224, r: 40, dense: 2.2 } },
  ({ scene, camera, card, map }) => {
    scene.fog = new THREE.Fog("#050507", 12, 29);
    const plates = calendar(map("days")).map((plate, i) => {
      const turn = (i * 137.5 * Math.PI) / 180;
      const base = { x: Math.cos(turn) * 6.2, y: Math.sin(turn) * 5.4, z: -7 - i * STEP };
      stand(plate, { ...base, ry: -Math.cos(turn) * 34, rx: Math.sin(turn) * 34, s: 0.95 });
      scene.add(plate);
      return { plate, z: base.z };
    });
    const [vip, steve] = [dots("[VIP]", RANK), dots("Steve", NAME)];
    const tag = new THREE.Group();
    const size = 1.46;
    tag.add(vip, steve);
    const halo = mark(glow(16, 9, "#8b3ff0", 0.5, 2.1), 1, 1);
    const command = card("command");
    scene.add(tag, halo, command);
    const end = -6 - DAYS * STEP;
    const still = v3(0, 0, 0);
    const legs: Leg[] = [
      { at: -20, to: { at: still, dist: 14.6, yaw: -44, pitch: 12, roll: 0, x: -30, y: 40 }, by: { yaw: 0.72, pitch: -0.12, dist: -0.001 } },
      { at: T.go - 2, to: { at: still, dist: 13.8, yaw: 14, pitch: -5, roll: 0, x: -30, y: 90 }, by: { yaw: -0.3, pitch: 0.1 }, long: 24 },
      { at: T.last - 5, to: { at: still, dist: 14.4, yaw: 20, pitch: 6, roll: 0, x: -30, y: 110 }, by: { yaw: -1.1, dist: -0.003 }, long: 16 },
      { at: T.near - 3, to: { at: still, dist: 14.4, yaw: -24, pitch: -4, roll: 0, x: -30, y: 90 }, by: { yaw: 0.95, dist: -0.006, pitch: 0.15 }, long: 18 },
    ];
    return {
      pose: (t) => {
        const p = go(t, T.go, T.last - T.go, (x) => (x < 0.55 ? 0.5 * (x / 0.55) ** 2.4 : 1 - 0.5 * ((1 - x) / 0.45) ** 2.4));
        const speed = go(t + 1, T.go, T.last - T.go, (x) => (x < 0.55 ? 0.5 * (x / 0.55) ** 2.4 : 1 - 0.5 * ((1 - x) / 0.45) ** 2.4)) - p;
        const z = mix(0, end, p);
        const lens = { ...flight(t, legs), at: v3(0, 0, z), roll: 26 * p - 26 * go(t, T.last - 12, 20, SETTLE) + 200 * speed };
        aim(camera, lens);
        const tilt = 5 * Math.sin(t * 0.09);
        stand(tag, { x: 0, y: 0.1 * Math.sin(t * 0.07), z, ry: tilt - 6 + 20 * speed * 10, rx: -3, s: size * (1 + 0.06 * decay(t, T.last, 18)) });
        // While the rank is there both words share the middle, after that the name has it alone.
        const left = go(t, T.gone + 5, 18, SURGE);
        stand(vip, { x: 0, y: 0.72 });
        stand(steve, { x: 0, y: mix(-0.72, 0, left), s: 1 + 0.16 * left });
        vip.put((n, home) => {
          const { i } = vip.homes[n];
          const own = T.gone + i * 0.45 + ((n * 7) % 5) * 0.8;
          const q = clamp01((t - own) / 44);
          if (q >= 1) return null;
          if (q <= 0) return { x: home.x, y: home.y, z: home.z };
          const a = n * 2.399;
          const e = 1 - (1 - q) ** 2.2;
          return { x: home.x + (0.7 + 1.2 * ((n * 13) % 7) / 7) * e + 0.35 * Math.cos(a) * e, y: home.y + (0.5 + 1.5 * ((n * 17) % 9) / 9) * e * e + 0.3 * Math.sin(a) * e, z: home.z + 1.8 * Math.sin(a * 1.7) * e, rx: 300 * e, ry: 240 * e, s: 1 - q ** 1.6 };
        });
        halo.position.set(2.2 * Math.sin(t * 0.08), 0.3, z - 1.1);
        halo.quaternion.copy(camera.quaternion);
        halo.power.value = 0.34 + 0.8 * decay(t, T.last, 20) - 0.18 * left;
        plates.forEach(({ plate, z: at }) => {
          const away = camera.position.z - at;
          plate.visible = away > 1.4 && away < 46 && t < T.last + 10;
          plate.look.own.value = 1.15 * clamp01((away - 1.4) / 5) * (1 - go(t, T.last, 10, (x) => x));
          plate.look.opacity = 1 - go(t, T.last, 10, (x) => x);
        });
        const gone = go(t, T.go - 3, 9, (x) => x * x);
        shine(command, t, [T.typed, T.typed + f(1.5)]);
        command.visible = gone < 1;
        pin(command, camera, lens, { x: 506, y: 1390 + 460 * gone, depth: lens.dist * 0.94, k: 1, ry: 9 - 0.32 * t, rx: -5 + 50 * gone });
        const reach = camera.position.distanceTo(tag.position);
        return { focus: reach, aperture: 0.1, x: lens.x, y: lens.y, bloom: 0.08 };
      },
    };
  },
);

const Calendar: React.FC = () => (
  <div style={{ position: "absolute", inset: 0, display: "grid", gridTemplateColumns: `repeat(${COLS}, 1fr)`, gridTemplateRows: `repeat(${ROWS}, 1fr)` }}>
    {Array.from({ length: DAYS }, (_, i) => (
      <div key={i} style={{ position: "relative", margin: 8, borderRadius: 40, background: "#0e0e12", boxShadow: "inset 0 0 0 3px rgba(192,132,252,.42), inset 0 0 50px rgba(168,85,247,.2)", color: "#fff", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", fontFamily: '"Geist Flex", "Geist"' }}>
        <span style={{ fontSize: 46, fontWeight: 500, color: "rgba(255,255,255,.6)", letterSpacing: "-0.01em" }}>day</span>
        <span style={{ fontSize: 118, fontWeight: 640, letterSpacing: "-0.05em", lineHeight: 0.95 }}>{i + 1}</span>
      </div>
    ))}
  </div>
);
const ThirtyDays: React.FC = () => {
  const t = useT();
  return (
      <Space
        room={room}
        faces={{
          days: <Calendar />,
          command: <Command rows={TEXT} n={go(t, -30, T.typed + 30, (x) => x) * (TEXT.join(" ").length + 0.99)} size={52} caret />,
        }}
      />
  );
};

// The name without its rank, over the product that brings it. One press, the pixels fly up out of the card, and thirty new days start to turn around it.
const B = { press: f(1.75), built: f(4), ring: f(4.75), near: f(7), last: f(9.5) };
const SHOP = { ...PRODUCT, dense: 1.6 };
const SCALE = 0.67;
const again = roomOf({ card: SHOP, days: { ...PLATE, dense: 1, still: true } }, ({ scene, camera, card, map }) => {
  scene.fog = new THREE.Fog("#050507", 17, 30);
  const shop = card("card");
  const [vip, steve] = [dots("[VIP]", RANK), dots("Steve", NAME)];
  const ring = calendar(map("days"));
  const back = glow(28, 24, "#7c2fe0", 0.36, 2.1);
  const halo = glow(15, 6, "#a855f7", 0, 2);
  scene.add(back, halo, shop, vip, steve, ...ring);
  const place = px(506, 1134);
  const over = px(506, 738);
  const orbit = px(506, 1488);
  const from = v3(place.x, place.y + 1.3, 0.4);
  const legs = sway([0, B.press, B.built, B.near, B.last], { dist: 16.7, yaw: 17, pitch: 5 });
  return {
    pose: (t) => {
      const o = flight(t, legs);
      aim(camera, o);
      const press = decay(t, B.press, 12);
      const done = decay(t, B.built, 18);
      stand(shop, { ...place, z: -0.45 * press, rx: 4 * press, s: SCALE });
      shine(shop, t, [2, B.press + 3, B.near, B.last]);
      // First the name has the middle for itself, then it makes room for the rank before it.
      const room = go(t, B.press + 4, 14, SURGE);
      const hop = 0.25 * Math.sin(Math.PI * clamp01((t - B.built) / 12));
      const size = 1.02;
      stand(steve, { x: over.x + mix(0, 1.95, room), y: over.y + hop, z: 0.6, s: mix(1.5, size, room), ry: 5 * Math.sin(t * 0.09) });
      stand(vip, { x: over.x - 2.12, y: over.y + hop, z: 0.6, s: size, ry: 5 * Math.sin(t * 0.09) });
      vip.put((n, home) => {
        const { i } = vip.homes[n];
        const own = B.press + 3 + i * 0.75 + ((n * 7) % 5) * 0.9;
        const q = clamp01((t - own) / 13);
        if (q <= 0) return null;
        if (q >= 1) return { x: home.x, y: home.y, z: home.z };
        const e = 1 - (1 - q) ** 2.4;
        const a = n * 2.399;
        const start = { x: from.x - (over.x - 2.12), y: from.y - over.y, z: 0 };
        const swirl = Math.sin(Math.PI * e);
        return { x: mix(start.x, home.x, e) + 0.9 * Math.cos(a) * swirl, y: mix(start.y, home.y, e) + 0.4 * Math.sin(a) * swirl, z: mix(start.z, home.z, e) + 1.6 * swirl, rx: 340 * (1 - e), ry: 260 * (1 - e), s: 0.4 + 0.6 * e };
      });
      vip.look.own.value = 0.95 + 0.7 * done;
      halo.position.set(over.x, over.y, -0.4);
      halo.power.value = 0.3 * room + 1 * done;
      ring.forEach((plate, i) => {
        const come = go(t, B.ring - 4 + 0.7 * i, 14);
        const a = ((i / DAYS) * 360 - 1.5 * (t - B.ring)) * (Math.PI / 180);
        plate.visible = come > 0;
        stand(plate, { x: orbit.x + 6.4 * Math.sin(a) * (0.4 + 0.6 * come), y: orbit.y + 1.1 * (1 - Math.cos(a)) - 3 * (1 - come), z: 5.6 * Math.cos(a) - 5, ry: (a * 180) / Math.PI, s: 0.46 * come });
        plate.look.own.value = 0.95 * (0.25 + 0.75 * clamp01(0.5 + 0.5 * Math.cos(a)));
      });
      back.position.set(4 * Math.sin(t * 0.09), 0, -8);
      back.power.value = 0.34 + 0.4 * done;
      return { focus: o.dist, aperture: 0.06, x: o.x, y: o.y, bloom: 0.08 + 0.06 * done };
    },
  };
});
const only = (list: Product[]) => list.filter((p) => p.id === "prod_vip").map((p) => ({ ...p, description: "", compareAtLabel: null }));
const Again: React.FC = () => {
  const t = useT();
  const press = decay(t, B.press, 12);
  return <Space room={again} faces={{ days: <Calendar />, card: <ProductCard products={only} css={`.qs-btn{transform:scale(${(1 - 0.05 * press).toFixed(3)})!important;filter:brightness(${(1 + 0.5 * press).toFixed(2)})!important}`} /> }} />;
};

export const short16 = shortOf({
  id: "short-16-thirty-days",
  out: { kind: "wave", spot: { x: 506, y: 1010 } },
  parts: [
    {
      id: "days",
      Act: ThirtyDays,
      at: 0,
      says: [
        { rows: ["A VIP rank", "for 30 days."], out: 8.6 },
        { rows: ["Then it ends", "by itself."], at: 9.4 },
      ],
      note: { text: "Works with the LuckPerms plugin.", at: 9.4, y: 1404, size: 52 },
      hits: [T.typed, T.go, T.last, T.gone, T.near],
      cues: [
        ...[0, 4, 8, 12, 16].map((at) => ({ at, sound: "key" as const, event: "the command types itself", gain: -6 })),
        { at: T.go - 3, to: T.last, sound: "riser", event: "thirty days run past", gain: -3 },
        { at: T.last, sound: "impact", event: "day 30", gain: -3, duck: 1.5 },
        { at: T.gone, to: T.gone + 40, sound: "sweep", event: "the rank drifts away in pixels", gain: -4 },
        { at: T.near - 3, to: T.near + 12, sound: "whoosh", event: "the camera comes around", gain: -8 },
      ],
    },
    {
      id: "again",
      Act: Again,
      at: 16,
      way: { kind: "whip", dir: 1 },
      says: [{ rows: ["They can buy", "it again."] }],
      hits: [B.press, B.built, B.ring, B.near, B.last],
      cues: [
        { at: B.press, sound: "click", event: "Add to cart", gain: 0 },
        { at: B.press + 3, to: B.built, sound: "sweep", event: "the rank builds itself again", gain: -3 },
        { at: B.built, sound: "rankup", event: "VIP Steve", gain: -2, duck: 1.5 },
        { at: B.ring - 4, to: B.ring + 16, sound: "whoosh", event: "thirty new days start to turn", gain: -5 },
        ...[B.near, B.last].map((at) => ({ at: at - 3, to: at + 12, sound: "whoosh" as const, event: "the camera comes around", gain: -8 })),
      ],
    },
  ],
});
