import * as THREE from "three";
import { f, Headline, Quiet, useT, type Short } from "../brand/kit";
import { cellsOf, decal, drawnPixels, flight, glow, mark, pin, shine, stand, v3, type Cells, type Leg } from "../brand/set";
import { roomOf, Space } from "../brand/space";
import { Command } from "../brand/ui";
import { aim } from "../gl/orbit";
import { clamp01, decay, go, mix, SETTLE, SURGE } from "../kit/ease";

// The tag of a player, made of the pixels it has in the game, stands in front of a tunnel of thirty days. The camera goes through all of them, and at the last one the rank comes apart.
const T = { typed: f(1.5), go: f(4.5), last: f(10.5), gone: f(11.5), near: f(13.5) };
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

const room = roomOf(
  { days: { ...PLATE, dense: 1, still: true }, command: { w: 880, h: 224, r: 40, dense: 2.2 } },
  ({ scene, camera, card, map }) => {
    scene.fog = new THREE.Fog("#050507", 12, 29);
    const plates = Array.from({ length: DAYS }, (_, i) => {
      const plate = decal(PLATE.w / COLS, PLATE.h / ROWS, map("days"));
      const uv = plate.geometry.attributes.uv;
      const [col, row] = [i % COLS, Math.floor(i / COLS)];
      for (let k = 0; k < uv.count; k++) uv.setXY(k, (col + uv.getX(k)) / COLS, 1 - (row + 1 - uv.getY(k)) / ROWS);
      const turn = (i * 137.5 * Math.PI) / 180;
      const base = { x: Math.cos(turn) * 6.2, y: Math.sin(turn) * 5.4, z: -7 - i * STEP };
      stand(plate, { ...base, ry: -Math.cos(turn) * 34, rx: Math.sin(turn) * 34, s: 0.95 });
      scene.add(plate);
      return { plate, z: base.z };
    });
    const vip = dots("[VIP]", (c, j) => (c === "[" || c === "]" ? "#8b7aa8" : j < 3 ? "#d8b4fe" : j < 5 ? "#c084fc" : "#a855f7"));
    const steve = dots("Steve", (_, j) => (j > 5 ? "#c9c6d4" : "#ffffff"));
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
      { at: T.near - 3, to: { at: still, dist: 14.4, yaw: -24, pitch: -4, roll: 0, x: -30, y: 90 }, by: { yaw: 1.7, dist: -0.006, pitch: 0.15 }, long: 18 },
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
        pin(command, camera, lens, { x: 506, y: 1372 + 460 * gone, depth: lens.dist * 0.94, k: 1, ry: 9 - 0.32 * t, rx: -5 + 50 * gone });
        const reach = camera.position.distanceTo(tag.position);
        return { focus: reach, aperture: 0.1, x: lens.x, y: lens.y, bloom: 0.08 };
      },
    };
  },
);

export const ThirtyDays: React.FC = () => {
  const t = useT();
  return (
      <Space
        room={room}
        faces={{
          days: (
            <div style={{ position: "absolute", inset: 0, display: "grid", gridTemplateColumns: `repeat(${COLS}, 1fr)`, gridTemplateRows: `repeat(${ROWS}, 1fr)` }}>
              {Array.from({ length: DAYS }, (_, i) => (
                <div key={i} style={{ position: "relative", margin: 8, borderRadius: 40, background: "#0e0e12", boxShadow: "inset 0 0 0 3px rgba(192,132,252,.42), inset 0 0 50px rgba(168,85,247,.2)", color: "#fff", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", fontFamily: '"Geist Flex", "Geist"' }}>
                  <span style={{ fontSize: 46, fontWeight: 500, color: "rgba(255,255,255,.6)", letterSpacing: "-0.01em" }}>day</span>
                  <span style={{ fontSize: 118, fontWeight: 640, letterSpacing: "-0.05em", lineHeight: 0.95 }}>{i + 1}</span>
                </div>
              ))}
            </div>
          ),
          command: <Command rows={TEXT} n={go(t, -30, T.typed + 30, (x) => x) * (TEXT.join(" ").length + 0.99)} size={52} caret />,
        }}
      />
  );
};

const View: Short["View"] = ({ end }) => (
  <>
    <ThirtyDays />
    <Headline rows={["A VIP rank", "for 30 days."]} at={-11} out={T.last - 8} />
    <Headline rows={["Then it ends", "by itself."]} at={T.last + 1} out={end - 8} />
    <Quiet at={T.gone} out={end - 8} y={1428}>With the LuckPerms plugin.</Quiet>
  </>
);

export const thirtyDays: Short = {
  id: "short-16-thirty-days",
  beats: 16.5,
  hits: [T.typed, T.go, T.last, T.gone, T.near],
  out: { kind: "wave", spot: { x: 506, y: 1010 } },
  View,
  cues: () => [
    ...[0, 4, 8, 12, 16].map((at) => ({ at, sound: "key" as const, event: "the command types itself", gain: -6 })),
    { at: T.go - 3, to: T.last, sound: "riser", event: "thirty days run past", gain: -3 },
    { at: T.last, sound: "impact", event: "day 30", gain: -3, duck: 1.5 },
    { at: T.gone, to: T.gone + 40, sound: "sweep", event: "the rank drifts away in pixels", gain: -4 },
    { at: T.near - 3, to: T.near + 12, sound: "whoosh", event: "the camera comes around", gain: -8 },
  ],
};
