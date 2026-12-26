import * as THREE from "three";
import { staticFile } from "remotion";
import themes from "../generated/themes.json";
import { GlLayer } from "../gl/Layer";
import { bodyOf, daylight, faceOf, mixOrbit, once, pack, setOf, shade, v3 } from "../gl/set";
import { glossy } from "../gl/studio";
import { aim, type Orbit } from "../gl/world";
import { clamp01, decay, go, mix, SWING } from "../kit/ease";
import type { Scene, SceneProps } from "../kit/world";
import { useT } from "../scenes/common";
import type { Cue } from "../Sound";
import { DAY, EndCard, f, Ground, Tags, Title, type Way } from "./kit";

// One store on a column with four sides. Every quarter turn dresses it in another theme, until the column opens into three rings with all of them, running left, right and left. One is taken out.
const ALL = Object.keys(themes);
const N = ALL.length;
const WORN = ["blocky", "neon", "confetti", "kingdom", "concrete", "grove", "aurora"];
// The one that is taken out of the rings.
const PICK = "sakura";
const RATIO = 1.41;
// The plates are taller than a side, which shows the top of each.
const CROP = (RATIO * 9) / 16;
const pictures = pack(Object.fromEntries([...ALL.map((t) => [`${t}-small`, staticFile(`themes/${t}-tall-small.jpg`)]), ...[...WORN, PICK].map((t) => [t, staticFile(`themes/${t}-tall.jpg`)])]));

const GAP = 0.09;
const R = ((1 + GAP) * N) / (2 * Math.PI);
const ROWS = [1, 0, -1] as const;
const Y = RATIO / 2 + 0.05;
const paper = once(() => new THREE.MeshPhysicalMaterial({ color: "#f3f2f6", roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.25, envMap: daylight(), envMapIntensity: 0.62 }));
const cut = (g: THREE.BufferGeometry) => {
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - CROP + uv.getY(i) * CROP);
  return g;
};
const look = (map: THREE.Texture) => glossy({ map, roughness: 0.4, clearcoat: 0.55, clearcoatRoughness: 0.1, envMapIntensity: 0.3 }, 0.8);

const set = setOf((scene, lamp) => {
  scene.add(new THREE.HemisphereLight("#ffffff", "#d8d5e2", 1.1), shade(0.36));
  lamp.position.set(-4, 8, 7);
  lamp.intensity = 1.6;
  // The column: a white block with a picture let into each side.
  const column = new THREE.Group();
  const block = new THREE.Mesh(bodyOf(1.1, 1.1, RATIO + 0.1, 0.07).rotateX(-Math.PI / 2), paper());
  block.castShadow = block.receiveShadow = true;
  column.add(block);
  const face = cut(faceOf(1, RATIO, 0.045));
  const sides = [0, 1, 2, 3].map((i) => {
    const m = new THREE.Mesh(face, look(pictures.of(WORN[i])));
    m.position.set(Math.sin((i * Math.PI) / 2) * 0.553, 0, Math.cos((i * Math.PI) / 2) * 0.553);
    m.rotation.y = (i * Math.PI) / 2;
    column.add(m);
    return m;
  });
  scene.add(column);
  // The rings. Every one holds each theme once; the middle one starts with the theme the column wears last.
  const last = WORN[WORN.length - 1];
  const rest = ALL.filter((t) => t !== last);
  const front = (Math.round(TOTAL) * 5) % rest.length;
  const from = rest.indexOf(PICK);
  [rest[front], rest[from]] = [rest[from], rest[front]];
  const body = bodyOf(1.05, RATIO + 0.05, 0.06, 0.06);
  const looks = new Map(ALL.map((t) => [t, look(pictures.of(t === last || t === PICK ? t : `${t}-small`))]));
  const tiles = ROWS.flatMap((row) =>
    Array.from({ length: N }, (_, i) => {
      const place = i - (N - 1) / 2;
      const k = (((place + 13 * row) % N) + N) % N;
      const theme = k === 0 ? last : rest[(k * 5) % rest.length];
      const g = new THREE.Group();
      const b = new THREE.Mesh(body, paper());
      b.castShadow = b.receiveShadow = true;
      const a = new THREE.Mesh(face, looks.get(theme)!);
      a.position.z = 0.034;
      g.add(b, a);
      scene.add(g);
      return { g, row, place, theme };
    }),
  );
  return { column, sides, tiles, marks: () => [[-0.5, -1], [0.5, -1], [0.5, 1], [-0.5, 1]].map(([x, y]) => v3(x, y * RATIO * 0.5, 0.56).applyMatrix4(column.matrixWorld)).concat(tiles.filter((t) => t.g.visible && Math.abs(t.place) < 3).map((t) => t.g.position.clone())) };
});

// The turns come quicker towards the end.
const TURNS = [2, 4, 6, 7.5, 8.5, 9.5].map(f);
const T = { open: f(9.75), run: f(10.5), slow: f(16), pick: f(17), end: f(20) };
const turned = (t: number) => TURNS.reduce((v, a, i) => v + go(t, a - (i < 3 ? 9 : 7), i < 3 ? 15 : 11, SWING), 0);
// How far a ring has gone round, in tiles. The outer two run one way and the middle one the other.
const ran = (t: number) => {
  const s = Math.max(0, t - T.run);
  const stop = T.pick - T.run;
  const up = 16;
  const speed = 0.062;
  const at = (x: number) => (x < up ? (speed * x * x) / (2 * up) : speed * (x - up / 2));
  const brake = f(1.5);
  if (s < stop - brake) return at(s);
  const u = clamp01((s - (stop - brake)) / brake);
  return at(stop - brake) + speed * brake * (u - u ** 3 + u ** 4 / 2);
};
const TOTAL = ran(T.pick);
const MIDDLE = Math.round(TOTAL) - TOTAL;

const poseAt = (now: number) => {
  const s = set();
  const n = turned(now);
  const k = Math.round(n);
  // Only two sides are ever seen, so the ones behind are dressed while nobody looks.
  s.sides.forEach((m, i) => {
    const near = k + ((((i - k + 1) % 4) + 4) % 4) - 1;
    const theme = WORN[Math.min(WORN.length - 1, Math.max(0, near))];
    m.material.map = pictures.of(theme);
  });
  const bump = TURNS.reduce((v, a) => v + decay(now, a, 11) * Math.sin((now - a) * 0.8), 0);
  s.column.position.set(0, Y + 0.02, 0);
  s.column.rotation.y = -n * (Math.PI / 2) + 0.03 * bump + 0.05 * Math.sin(now * 0.05) * (1 - go(now, T.open - 12, 10));
  const fan = go(now, T.open, 24, SWING);
  s.column.visible = fan <= 0.0001;
  const off = 13 * go(now, T.end - 9, 11, (x) => x ** 2);
  const out = go(now, T.pick, 14, SWING);
  s.tiles.forEach(({ g, row, place }) => {
    g.visible = fan > 0.0001;
    if (!g.visible) return;
    const way = row === 0 ? -1 : 1;
    // The middle ring stops with one theme right at the front.
    const turn = way * (ran(now) + MIDDLE * go(now, T.pick - f(1.5), f(1.5)));
    const at = ((((place + turn + N / 2) % N) + N) % N) - N / 2;
    // Out of one place, like a hand of cards; the outer rows come from behind the middle one.
    const angle = (at * 2 * Math.PI * fan) / N;
    const r = R;
    const high = row * (RATIO + 0.13) * go(now, T.open + 2 + (row ? 3 : 0), 22, SWING);
    const picked = row === 0 && Math.abs(at) < 0.5 && now >= T.pick - 1 ? out : 0;
    const deep = Math.abs(place) * 0.012 * (1 - fan) + (row ? 0.4 * (1 - fan) : 0);
    g.position.set(Math.sin(angle) * r + way * off, Y + 0.02 + high + 0.42 * picked, 0.56 - r - deep + Math.cos(angle) * r + 2.75 * picked);
    g.rotation.y = angle - 0.12 * picked * Math.cos((now - T.pick) * 0.05);
  });
  const near: Orbit = { at: v3(0, Y, 0), dist: 3.5 - 0.12 * go(now, 0, T.open, (x) => x), yaw: mix(-7, 7, go(now, 0, T.open, (x) => x)), pitch: 4, x: -35, y: 142 };
  const far: Orbit = { at: v3(0, Y, 0.4), dist: 6.4 - 0.2 * go(now, T.run, T.pick - T.run, (x) => x), yaw: 7 * Math.sin((now - T.open) * 0.03), pitch: 2, x: -35, y: 360 };
  const pick: Orbit = { ...far, yaw: 0 };
  const orbit = mixOrbit(mixOrbit(near, far, go(now, T.open - 3, 28, SWING)), pick, go(now, T.pick - 6, 22, SWING));
  aim(s.camera, orbit);
  const focus = mix(orbit.dist - 0.56, orbit.dist + orbit.at.z - 0.6, go(now, T.open, 24));
  return { focus: mix(focus, orbit.dist + 0.4 - 0.59 - 2.75, out), aperture: mix(0.035, 0.09, out), x: orbit.x, y: orbit.y, bloom: 0.01 };
};

// Each row from the other side, like the rings before it.
const slide: Way = (_, t, i) => ({ transform: `translateX(${((1 - go(t, i * 1.2, 15, (x) => 1 - (1 - x) ** 4)) * (i % 2 ? 1000 : -1000)).toFixed(1)}px)` });

const View: React.FC<SceneProps> = () => {
  const t = useT();
  return (
    <>
      <Ground colour="linear-gradient(180deg, #f5f4f8 0%, #e6e4ec 55%, #cfccd9 100%)" />
      {t < T.end + 6 ? <GlLayer z={2} shot={() => set().shot} aim={(shot) => (shot.pose = poseAt)} there={pictures.there} load={pictures.load} /> : null}
      <Title rows={["23 themes.", "*Pick yours.*"]} size={160} out={T.end - 9} tone={DAY} />
      <Tags y={594} out={T.run} tone={DAY} fill="#fff">Demo store</Tags>
      <Tags y={594} at={T.run + 5} out={T.end - 9} tone={DAY} fill="#fff">{["Some need Pro", "Demo store"]}</Tags>
      <EndCard at={T.end - 2} way={slide} tone={DAY} />
    </>
  );
};

export const themesShort: Scene[] = [
  {
    id: "themes",
    at: 0,
    View,
    cues: (): Cue[] => [
      ...TURNS.flatMap((a, i): Cue[] => [
        { at: a - 9, to: a + 4, sound: "whoosh", event: "a quarter turn", gain: -6, pan: 0.2 },
        { at: a, sound: "thud", event: `the store wears ${WORN[i + 1]}`, gain: -1 },
        { at: a, sound: "click", event: "the column stops", gain: -5 },
      ]),
      { at: T.open - 6, to: T.open + 3, sound: "riser", event: "the column is about to open", gain: -7 },
      { at: T.open + 2, to: T.open + 30, sound: "whoosh", event: "it opens into three rings", gain: 0 },
      { at: T.open + 10, sound: "impact", event: "all the themes are there", gain: -4, duck: 1.5 },
      ...Array.from({ length: 11 }, (_, i): Cue => ({ at: Math.round(T.run + f(1) + (i * f(1)) / 2), sound: "tick", event: "the rings run", gain: -8, pan: i % 2 ? 0.4 : -0.4 })),
      { at: T.pick, sound: "click", event: "one is picked", gain: 0 },
      { at: T.pick + 1, to: T.pick + 14, sound: "swell", event: "it comes forward", gain: -6 },
      { at: T.end - 9, to: T.end + 5, sound: "whoosh", event: "the rings run off", gain: -3 },
      ...[0, 1, 2, 3, 4].map((i): Cue => ({ at: T.end + 5 + Math.round(i * 1.2), sound: "tick", event: "a line of the last card arrives", gain: -5, pan: i % 2 ? 0.4 : -0.4 })),
      { at: T.end + 2, sound: "logo", event: "the name", gain: -3, duck: 2 },
    ],
  },
];
