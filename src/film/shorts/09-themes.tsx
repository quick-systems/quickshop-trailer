import * as THREE from "three";
import { staticFile } from "remotion";
import { f, shortOf, useT, type Scene } from "../brand/kit";
import { flight, glow, mark, mixOrbit, px, shine, stand, sway, v3 } from "../brand/set";
import { roomOf, Space } from "../brand/space";
import { HAIR, Panel, Swap } from "../brand/ui";
import { aim, type Orbit } from "../gl/orbit";
import { clamp01, decay, go, mix, SETTLE, SURGE } from "../kit/ease";
import themes from "../generated/themes.json";

// One store fills the frame and changes its look on the beat, an edge of light running over it every time. Then the camera falls back and it is one window among all of them, in three rows that walk past each other, slowly enough to know every one of them.
const THEMES = Object.keys(themes);
const WORN = ["aurora", "nebula", "neon", "blocky", "cyber", "realm"] as const;
const LOOKS = WORN.map((_, i) => (i ? f(0.25 + i) : -99));
// The wall: the camera falls back, windows light up on the beat, and it comes around twice.
const T = { out: f(6.25), lit: [f(7.5), f(8.5), f(9.5), f(10.5), f(12), f(13), f(14)], near: f(10.5), last: f(13) };
// A window shows the top of a store: as wide as the picture, and this much of its height.
const HIGH = 1.16;
const PART = HIGH / (16 / 9);
const GAP = 0.09;
const COLS = 9;
const ROWS = 3;
const MID = 1;
// The windows that light up one after the other: row and column.
const LIT = [[0, 0], [2, 0], [1, 1], [0, -1], [2, 1], [1, -1], [0, 1]] as const;

const large = (name: string) => `${name}-tall`;
const small = (name: string) => `${name}-tall-small`;
const files = Object.fromEntries([...THEMES.map(small), ...WORN.map(large)].map((n) => [n, staticFile(`themes/${n}.jpg`)]));
const windowLook = () =>
  new THREE.ShaderMaterial({
    uniforms: { a: { value: null }, b: { value: null }, wipe: { value: 0 }, light: { value: 1 }, hot: { value: 0 } },
    vertexShader: "varying vec2 vUv; varying float vZ; void main(){ vUv = uv; vec4 p = modelViewMatrix * vec4(position, 1.0); vZ = -p.z; gl_Position = projectionMatrix * p; }",
    fragmentShader: `uniform sampler2D a; uniform sampler2D b; uniform float wipe; uniform float light; uniform float hot; varying vec2 vUv; varying float vZ;
    void main(){
      vec2 p = (vUv - 0.5) * vec2(1.0, ${HIGH.toFixed(3)}); vec2 q = abs(p) - vec2(0.5, ${(HIGH / 2).toFixed(3)}) + 0.045;
      float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.045;
      if (d > 0.0) discard;
      vec2 at = vec2(vUv.x, 1.0 - (1.0 - vUv.y) * ${PART.toFixed(4)});
      float s = vUv.x * 0.7 + (1.0 - vUv.y) * 0.3;
      float edge = mix(-0.08, 1.08, wipe) - s;
      vec3 c = mix(texture2D(a, at).rgb, texture2D(b, at).rgb, step(0.0, edge));
      float beam = wipe > 0.001 && wipe < 0.999 ? exp(-abs(edge) * 260.0) * 1.6 + exp(-abs(edge) * 30.0) * 0.32 : 0.0;
      float rim = smoothstep(-0.009, -0.0015, d);
      gl_FragColor = vec4(c * light + vec3(0.72, 0.42, 1.0) * beam + mix(vec3(0.5, 0.45, 0.62), vec3(0.75, 0.45, 1.0), hot) * rim * (0.25 * light + 0.9 * hot), 1.0);
    }`,
    side: THREE.DoubleSide,
  });

const room = roomOf<never, string>(
  {} as Record<never, never>,
  ({ scene, camera, picture }) => {
    const looks = new Map(
      Object.keys(files).map((name) => {
        const map = new THREE.Texture(picture(name));
        map.colorSpace = THREE.SRGBColorSpace;
        map.anisotropy = 16;
        map.minFilter = THREE.LinearMipmapLinearFilter;
        map.needsUpdate = true;
        return [name, map];
      }),
    );
    const W = 10;
    const plane = new THREE.PlaneGeometry(W, W * HIGH);
    // Every theme hangs in one of the rows; the one that filled the frame is in the middle.
    const last = WORN[WORN.length - 1];
    const rest = THEMES.filter((n) => n !== last);
    const order = Array.from({ length: ROWS }, (_, row) => rest.filter((__, i) => i % ROWS === row));
    order[MID] = [...order[MID].slice(0, 2), last, ...order[MID].slice(2)];
    // Bright pages are held back a little, so that the wall stays as dark as the room.
    const calm = (name: string) => {
      const c = document.createElement("canvas");
      [c.width, c.height] = [8, 8];
      const to = c.getContext("2d")!;
      to.drawImage(picture(small(name)), 0, 0, 480, 480 * HIGH, 0, 0, 8, 8);
      const d = to.getImageData(0, 0, 8, 8).data;
      let sum = 0;
      for (let i = 0; i < d.length; i += 4) sum += (d[i] + d[i + 1] + d[i + 2]) / 765;
      return Math.min(1, 0.4 / (sum / 64));
    };
    const all = order.flatMap((names, row) =>
      Array.from({ length: COLS }, (_, i) => {
        const col = i - (COLS - 1) / 2;
        const name = names[(col + 2 + names.length * 4) % names.length];
        const mesh = mark(new THREE.Mesh(plane, windowLook()), W, W * HIGH);
        mesh.material.uniforms.a.value = mesh.material.uniforms.b.value = looks.get(small(name));
        scene.add(mesh);
        return { mesh, row, col, calm: calm(name) };
      }),
    );
    const hero = all.find((c) => c.row === MID && c.col === 0)!;
    const halo = glow(46, 40, "#7c2fe0", 0.3, 2);
    halo.position.z = -5;
    scene.add(halo);
    const near: Orbit = { at: v3(0, 0, 0), dist: 15.6, yaw: 0, pitch: 0, x: -10, y: 300 };
    const legs = [
      { at: T.out, to: { at: v3(0, 0, 0), dist: 37, yaw: -19, pitch: 8, roll: 2, x: 0, y: 290 }, by: { yaw: 0.32, dist: -0.0012 } },
      { at: T.near - 4, to: { at: v3(0, -1.5, 0), dist: 32, yaw: 17, pitch: -4, roll: -1.5, x: 0, y: 270 }, by: { yaw: -0.36, dist: -0.0012 }, long: 26 },
      { at: T.last - 4, to: { at: v3(0, 0, 0), dist: 36, yaw: -15, pitch: 6, roll: 1.5, x: 0, y: 290 }, by: { yaw: 0.4, dist: -0.002 }, long: 26 },
    ];
    // Rows walk left, right, left, and never end: what leaves on one side comes back on the other.
    const step = W * (1 + GAP);
    const run = (t: number) => 0.15 * Math.max(0, t - T.out);
    const spot = (t: number, row: number, col: number): [number, number, number] => {
      const x = col * step + (row % 2 ? 1 : -1) * run(t) ;
      const span = COLS * step;
      return [((((x + span / 2) % span) + span) % span) - span / 2, (MID - row) * W * (HIGH + GAP), 0];
    };
    return {
      pose: (t) => {
        const back = go(t, T.out - 3, 24, (x) => (x < 0.14 ? -0.02 * Math.sin((x / 0.14) * Math.PI) : 1 - (1 - (x - 0.14) / 0.86) ** 3.6));
        const now = LOOKS.filter((at) => t >= at).length - 1;
        const kick = decay(t, LOOKS[Math.max(1, now)], 12) * (now > 0 ? 1 : 0);
        const side = now % 2 ? 1 : -1;
        // While the store changes its look the camera is thrown a little to the other side every time.
        const first: Orbit = { ...near, yaw: side * mix(-1, 1, go(t, now > 0 ? LOOKS[now] - 1 : -14, 16, SURGE)) * 11 + side * 0.18 * (t - Math.max(0, LOOKS[now])), pitch: 4 * Math.sin(t * 0.05), dist: near.dist * (1 - 0.0014 * t) * (1 + 0.05 * kick) * (1 + 0.2 * (1 - go(t, -6, 24, (x) => 1 - (1 - x) ** 1.8))) };
        const o = mixOrbit(first, flight(t, legs), back);
        aim(camera, o);
        const u = hero.mesh.material.uniforms;
        u.a.value = looks.get(large(WORN[Math.max(0, now - 1)]));
        u.b.value = looks.get(large(WORN[now]));
        u.wipe.value = now > 0 ? go(t, LOOKS[now] - 1, 10, SETTLE) : 1;
        for (const { mesh, row, col, calm } of all) {
          mesh.position.set(...spot(t, row, col));
          const self = mesh === hero.mesh;
          const n = LIT.findIndex(([r, c]) => r === row && c === col);
          const chosen = n < 0 || t < T.lit[n] - 3 ? 0 : go(t, T.lit[n] - 3, 6) * mix(0.35, 1, decay(t, T.lit[n] + 6, 22));
          mesh.visible = self || back > 0.001;
          mesh.position.z = 1.6 * chosen;
          mesh.material.uniforms.light.value = self ? mix(1, 0.86, back) : mix(mix(0.2, 0.8, back) * calm, 1, chosen);
          mesh.material.uniforms.hot.value = self ? 0.55 * back * (1 - go(t, T.lit[0] - 5, 8)) : 0.9 * chosen;
        }
        const reach = o.dist;
        halo.power.value = 0.3 + 0.2 * kick;
        return { focus: reach, aperture: 0.02, x: o.x, y: o.y, bloom: 0.05 };
      },
    };
  },
  { pictures: files },
);

const ThemeWall: React.FC = () => <Space room={room} faces={{} as Record<never, never>} under={[540, 710]} />;

export const themesWall: Scene = {
  Act: ThemeWall,
  hits: [...LOOKS.slice(1), T.out + 12, ...T.lit],
  cues: [
    ...LOOKS.slice(1).map((at, i) => ({ at, to: at + 12, sound: "sweep" as const, event: `the store wears ${WORN[i + 1]}`, gain: -3 })),
    { at: T.out - 3, to: T.out + 20, sound: "whoosh", event: "the camera falls back to all the themes", gain: 0 },
    { at: T.out + 13, sound: "sub", event: "the wall stands", gain: -5 },
    ...T.lit.map((at, i) => ({ at, sound: "toggle" as const, event: "one theme lights up", gain: -5, pan: 0.3 * LIT[i][1] })),
    ...[T.near, T.last].map((at) => ({ at: at - 4, to: at + 16, sound: "whoosh" as const, event: "the camera comes around", gain: -6 })),
  ],
};

// One week of one store. It is cut into slats, like a blind, and every day they turn over to another look.
const DAYS = [
  { day: "Mon", wears: "realm" },
  { day: "Tue", wears: "cyber" },
  { day: "Wed", wears: "daylight" },
  { day: "Thu", wears: "nebula" },
  { day: "Fri", wears: "blocky" },
  { day: "Sat", wears: "aurora" },
  { day: "Sun", wears: "neon" },
] as const;
const DAWN = [-99, f(1.5), f(3), f(4.5), f(6), f(7.5), f(9)];
const SLATS = 7;
const STORE = { w: 8.68, h: 6.1 };
const week = roomOf(
  { days: { w: 868, h: 236, r: 46, dense: 2 } },
  ({ scene, camera, card, picture }) => {
    const looks = DAYS.map(({ wears }) => {
      const map = new THREE.Texture(picture(wears));
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 16;
      map.minFilter = THREE.LinearMipmapLinearFilter;
      map.needsUpdate = true;
      return map;
    });
    const image = picture("aurora");
    const part = (STORE.h / STORE.w) * (image.width / image.height);
    const wide = STORE.w / SLATS;
    const slats = Array.from({ length: SLATS }, (_, i) => {
      const plane = new THREE.PlaneGeometry(wide - 0.03, STORE.h);
      const uv = plane.attributes.uv;
      for (let k = 0; k < uv.count; k++) uv.setXY(k, (i + uv.getX(k)) / SLATS, 1 - (1 - uv.getY(k)) * part);
      const face = new THREE.MeshBasicMaterial({ map: looks[0], side: THREE.DoubleSide });
      const body = new THREE.Mesh(new THREE.BoxGeometry(wide - 0.03, STORE.h, 0.1), new THREE.MeshBasicMaterial({ color: "#1c1230" }));
      body.position.z = -0.06;
      const slat = mark(new THREE.Group(), wide, STORE.h);
      slat.add(new THREE.Mesh(plane, face), body);
      return Object.assign(slat, { face });
    });
    const days = card("days");
    const back = glow(28, 24, "#7c2fe0", 0.4, 2.1);
    const edge = glow(12, 9, "#a855f7", 0, 1.9);
    scene.add(back, edge, ...slats, days);
    const mid = px(506, 984);
    const legs = sway([0, DAWN[2], DAWN[4], DAWN[6]], { dist: 16.7, yaw: 17, pitch: 5, side: -1 });
    return {
      pose: (t) => {
        const o = flight(t, legs);
        aim(camera, o);
        const now = DAWN.filter((k) => t >= k - 6).length - 1;
        const hit = decay(t, DAWN[now], 16);
        slats.forEach((slat, i) => {
          const p = now ? go(t, DAWN[now] - 6 + 1.4 * i, 13, SURGE) : 1;
          const old = p < 0.5;
          // The old face turns away to its edge, and from there the new one comes around.
          stand(slat, { x: mid.x + (i - (SLATS - 1) / 2) * wide, y: mid.y, z: 0.9 * Math.sin(Math.PI * p), ry: old ? 180 * p : 180 * p - 180 });
          slat.face.map = looks[old ? now - 1 : now];
          slat.face.color.setScalar((DAYS[old ? now - 1 : now].wears === "daylight" ? 0.8 : 1) * (0.42 + 0.58 * Math.abs(Math.cos(Math.PI * p))));
        });
        stand(days, { ...px(506, 1418), z: 0.5 + 0.2 * hit });
        shine(days, t, DAWN.slice(1));
        edge.position.set(mid.x, mid.y, -1);
        edge.power.value = 0.3 + 1.1 * Math.max(0, Math.sin(Math.PI * clamp01((t - DAWN[Math.max(1, now)] + 6) / 20)));
        back.position.set(4 * Math.sin(t * 0.09), 0, -5);
        back.power.value = 0.36 + 0.25 * hit;
        return { focus: o.dist, aperture: 0.05, x: o.x, y: o.y, bloom: 0.06 };
      },
    };
  },
  { pictures: Object.fromEntries(DAYS.map(({ wears }) => [wears, staticFile(`themes/${wears}-tall.jpg`)])) as Record<(typeof DAYS)[number]["wears"], string> },
);
const titled = (name: string) => name[0].toUpperCase() + name.slice(1);
const Week: React.FC = () => {
  const t = useT();
  const at = DAWN.slice(1);
  // The light under the days walks on with every dawn.
  const walked = at.reduce((n, k) => n + go(t, k - 4, 9, SURGE), 0);
  return (
    <Space
      room={week}
      faces={{
        days: (
          <Panel r={46} hot={0.5 + 0.5 * Math.max(...at.map((k) => decay(t, k, 16)))}>
            <div style={{ position: "absolute", left: 46, right: 46, top: 28, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <Swap of={DAYS.map(({ wears }) => titled(wears))} at={at} w={480} h={88} style={{ fontSize: 76, fontWeight: 620, letterSpacing: "-0.05em" }} />
              <span style={{ fontSize: 44, fontWeight: 500, letterSpacing: "-0.025em", color: "rgba(255,255,255,.62)" }}>your theme</span>
            </div>
            <div style={{ position: "absolute", left: 28, right: 28, bottom: 26, height: 74, borderRadius: 24, background: "#050507", boxShadow: `inset 0 0 0 2px ${HAIR}` }}>
              <div style={{ position: "absolute", left: 4 + walked * 115.4, top: 4, width: 112, bottom: 4, borderRadius: 21, background: "#7c3aed" }} />
              {DAYS.map(({ day }, i) => (
                <span key={day} style={{ position: "absolute", left: 4 + i * 115.4, width: 112, top: 0, lineHeight: "74px", textAlign: "center", fontSize: 40, fontWeight: 580, letterSpacing: "-0.03em", color: Math.abs(walked - i) < 0.5 ? "#fff" : "rgba(255,255,255,.55)" }}>{day}</span>
              ))}
            </div>
          </Panel>
        ),
      }}
    />
  );
};

export const short09 = shortOf({
  id: "short-09-themes",
  note: "Some themes need Pro.",
  out: { kind: "whip", dir: 1, late: 1 },
  parts: [
    { id: "wall", ...themesWall, at: 0, says: [{ rows: ["23 themes.", "Make it yours."] }] },
    {
      id: "week",
      Act: Week,
      at: 16,
      way: { kind: "back", spot: { x: 506, y: 1180 } },
      says: [{ rows: ["Change it", "any day."] }],
      hits: DAWN.slice(1),
      cues: DAWN.slice(1).flatMap((at, i) => [
        { at: at - 6, to: at + 10, sound: "sweep" as const, event: "the slats turn over", gain: -4 },
        { at, sound: "toggle" as const, event: `it is ${DAYS[i + 1].day}, and the store wears ${DAYS[i + 1].wears}`, gain: -3 },
      ]),
    },
  ],
});
