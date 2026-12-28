import { Img, staticFile } from "remotion";
import { f, shortOf } from "../brand/kit";
import { openingOf } from "../brand/open";
import { BAR, Browser } from "../brand/shop";
import { stageOf, type Thing } from "../brand/stage";
import { Tag } from "../brand/ui";
import { go, SETTLE } from "../kit/ease";
import themes from "../generated/themes.json";

// One store at one address puts on another look with every beat, an edge of light running over it. Then it is one window among all of them.
const ALL = Object.keys(themes);
const WORN = ["sakura", "neon", "blocky", "daylight", "cyber", "realm"] as const;
const T = { looks: [1.4, 3.4, 5.4, 7.4, 9.4], wall: 12.6 };
const W = 868;
const H = 860;
const Worn: React.FC<{ t: number }> = ({ t }) => {
  const now = T.looks.filter((b) => t >= f(b)).length;
  const p = now ? go(t, f(T.looks[now - 1]), 11, SETTLE) : 1;
  const edge = -18 + 136 * p;
  const page = (name: string, style?: React.CSSProperties) => <Img src={staticFile(`themes/${name}-tall.jpg`)} alt="" style={{ position: "absolute", left: 0, top: BAR, width: W, height: (W * 16) / 9, ...style }} />;
  return (
    <Browser h={H} rows={1} card={1}>
      {now ? page(WORN[now - 1]) : null}
      {page(WORN[now], { clipPath: p < 1 ? `polygon(0 0, ${edge + 18}% 0, ${edge - 18}% 100%, 0 100%)` : undefined })}
      {p < 1 ? <div style={{ position: "absolute", left: 0, right: 0, top: BAR, bottom: 0, background: `linear-gradient(100deg, transparent ${edge - 16}%, rgba(192,132,252,.6) ${edge - 1}%, #fff ${edge}%, transparent ${edge + 2}%)` }} /> : null}
    </Browser>
  );
};
// The wall behind: every theme there is, in rows that go past each other.
const TILE = { w: 420, h: 500, r: 26 };
const COLS = 6;
const wall = Object.fromEntries(
  ALL.map((name, i): [string, Thing] => {
    const row = Math.floor(i / COLS);
    const x = 506 + ((i % COLS) - (COLS - 1) / 2) * 460 + (row % 2 ? 180 : -60);
    const way = row % 2 ? 1 : -1;
    return [`t ${name}`, { keys: [[0, { x, y: 1090 + (row - 1.5) * 545, z: -9 - 0.6 * (i % 3), ry: 0 }], [T.wall - 0.6, { x: x + way * 40 }, { long: 24 }], [T.wall + 1, { x: x + way * 330 }, { long: 150, ease: (p) => p }]], on: [T.wall - 0.8], light: [[0, 0], [T.wall - 0.4 + (i % 5) * 0.14, 0.72], [T.wall + 2 + ((i * 7) % 11), 1], [T.wall + 3.4 + ((i * 7) % 11), 0.72]] }];
  }),
);
// `steve` puts a player with a new rank before the wall; without him nothing covers it.
const looksOf = (steve: boolean) => stageOf({
  faces: { store: { w: W, h: H, r: 34, dense: 1.6 }, ...Object.fromEntries(ALL.map((name) => [`t ${name}`, { ...TILE, dense: 1, still: true }])), ...(steve ? { tag: { w: 420, h: 96, r: 16, d: 0.06 } } : {}) },
  ...(steve ? { players: { steve: "Steve" }, ground: { land: [2, 1, 2] as [number, number, number] } } : {}),
  draw: (t) => ({ store: <Worn t={t} />, ...(steve ? { tag: <Tag /> } : {}), ...Object.fromEntries(ALL.map((name) => [`t ${name}`, <Img key={name} src={staticFile(`themes/${name}-tall-small.jpg`)} alt="" style={{ width: TILE.w, height: (TILE.w * 16) / 9 }} />])) }),
  things: {
    store: { keys: [[0, { x: 506, y: 1140 }], ...T.looks.map((b, i) => [b - 0.1, { ry: i % 2 ? -5 : 5 }, { long: 18 }] as const), [T.wall - 0.7, { x: 506, y: 1090, z: -8.4, ry: 0, s: 0.72 }, { long: 24 }]], light: [[0, 1]] },
    ...wall,
    ...(steve ? {
      land: { keys: [[0, { x: 506, y: 2400, z: 0.6, s: 1.2 }], [T.wall - 0.3, { y: 1660 }, { long: 20 }]], on: [T.wall - 0.4], sway: 8 },
      steve: { keys: [[0, { x: 506, y: 2400, z: 0.7, s: 1.6 }], [T.wall - 0.3, { y: 1660 }, { long: 20 }]], on: [T.wall - 0.4], cheer: [T.wall + 1], sway: 7 },
      tag: { keys: [[0, { x: 506, y: 2000, z: 0.9 }], [T.wall - 0.3, { y: 1266 }, { long: 20 }]], on: [T.wall - 0.4], shine: [T.wall + 1.4] },
    } : {}),
  },
  camera: [
    [0, { ax: 506, ay: 1090, x: -34, y: 130, yaw: -6, pitch: 3 }, { yaw: 0.05 }],
    [T.wall - 0.7, { yaw: 9, pitch: 6, roll: 2 }, { yaw: -0.09, long: 26 }],
  ],
  hits: [...T.looks, T.wall],
  cues: [...T.looks.map((at) => ({ at, to: at + 0.8, sound: "sweep" as const, event: "another theme", gain: -4 })), { at: T.wall - 0.6, to: T.wall + 0.6, sound: "whoosh", event: "back to all of them", gain: -2 }, { at: T.wall + 0.4, sound: "impact", event: "the wall", gain: -5 }],
});
export const looks = looksOf(true);

export const short09 = shortOf({
  id: "short-09-themes",
  theme: "sakura",
  hook: ["23 themes", "for your store."],
  open: openingOf({
    window: [[0, { x: 506, y: 1164 }]],
    faces: Object.fromEntries(["neon", "blocky", "realm", "cyber"].map((name) => [name, { w: 480, h: 720, r: 28, dense: 1.4, still: true }])),
    draw: () => Object.fromEntries(["neon", "blocky", "realm", "cyber"].map((name) => [name, <Img key={name} src={staticFile(`themes/${name}-tall.jpg`)} alt="" style={{ width: 480, height: 853 }} />])),
    things: {
      neon: { keys: [[0, { x: 60, y: 1240, z: -4, ry: 28 }], [3, { x: -60 }, { long: 90 }]], light: [[0, 0.8]] },
      blocky: { keys: [[0, { x: 960, y: 1240, z: -4, ry: -28 }], [3, { x: 1080 }, { long: 90 }]], light: [[0, 0.8]] },
      realm: { keys: [[0, { x: 860, y: 1770, z: 1.6, ry: -16, rz: -4, s: 0.8 }], [4, { y: 1710 }, { long: 40 }]], float: 0.08 },
      cyber: { keys: [[0, { x: 150, y: 1810, z: 1.2, ry: 16, rz: 4, s: 0.8 }], [5, { y: 1760 }, { long: 40 }]], float: 0.08 },
    },
    camera: [[0, { ax: 506, ay: 1100, y: 140, x: -34, yaw: 7, pitch: 4 }, { yaw: -0.07 }]],
  }),
  body: [
    {
      id: "looks",
      ...looksOf(false),
      long: 25,
      way: { kind: "through", spot: { x: 506, y: 1140 }, solid: true },
      says: [{ rows: ["Same store.", "New look."], sub: "Change it any time." }, { rows: ["18 themes", "are free."], sub: "Premium themes need Pro.", at: T.wall }],
    },
  ],
  out: { kind: "back", spot: { x: 506, y: 1040 } },
});
