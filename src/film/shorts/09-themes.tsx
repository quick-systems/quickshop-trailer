import * as THREE from "three";
import { staticFile } from "remotion";
import { f, Headline, type Short } from "../brand/kit";
import { glow, mark, mixOrbit, v3 } from "../brand/set";
import { roomOf, Space } from "../brand/space";
import { aim, type Orbit } from "../gl/orbit";
import { decay, go, mix, SETTLE, SURGE, SWING } from "../kit/ease";
import themes from "../generated/themes.json";

// One store fills the frame and changes its look on the beat, an edge of light running over it every time. Then the camera falls back and it is one window among all of them, in rows that run past each other.
const THEMES = Object.keys(themes);
const WORN = ["aurora", "nebula", "neon", "blocky", "cyber", "realm"] as const;
const LOOKS = WORN.map((_, i) => (i ? f(0.25 + i) : -99));
// The wall: the camera falls back, is thrown to one window, to another one, and back out.
const T = { out: f(6.3), one: f(9.75), two: f(11.75), all: f(13.75), end: f(16.25) };
// A window shows the top of a store: as wide as the picture, and this much of its height.
const HIGH = 1.16;
const PART = HIGH / (16 / 9);
const GAP = 0.09;
const COLS = 11;
const ROWS = 5;
const MID = 2;
// The two windows the camera goes to: their place in the second and in the fourth row.
const ONE = -4;
const TWO = 1;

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
    const order = Array.from({ length: ROWS }, (_, row) => rest.filter((__, i) => (i * 3) % ROWS === row));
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
    const wide: Orbit = { at: v3(0, 0, 0), dist: 50, yaw: -26, pitch: 15, roll: 5, x: 0, y: 300 };
    const across: Orbit = { at: v3(0, 0, 0), dist: 46, yaw: 24, pitch: -10, roll: -4, x: 0, y: 300 };
    const windowAt = (t: number, row: number, col: number) => v3(...spot(t, row, col));
    // Rows run left, right, left, and never end: what leaves on one side comes back on the other.
    const step = W * (1 + GAP);
    const run = (t: number) => 0.19 * step * 0.32 * Math.max(0, t - T.out - 3) + 1.5 * step * go(t, T.out + 3, 26);
    const spot = (t: number, row: number, col: number): [number, number, number] => {
      const x = col * step + (row % 2 ? 1 : -1) * run(t) + (row % 2 ? W * 0.5 : 0);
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
        const since = Math.max(0, t - T.out);
        const close = (row: number, col: number, at: number, yaw: number): Orbit => ({ at: windowAt(t, row, col), dist: 19 * Math.exp(-0.004 * (t - at)), yaw: yaw + (yaw > 0 ? -0.4 : 0.4) * (t - at), pitch: 3, roll: 0, x: -34, y: 110 });
        let o = mixOrbit(first, { ...wide, yaw: wide.yaw + 0.35 * since, dist: wide.dist * Math.exp(-0.0018 * since) }, back);
        o = mixOrbit(o, close(1, ONE, T.one, -16), go(t, T.one - 5, 13, SWING));
        o = mixOrbit(o, close(3, TWO, T.two, 16), go(t, T.two - 5, 13, SWING));
        o = mixOrbit(o, { ...across, yaw: across.yaw - 0.4 * (t - T.all), dist: across.dist * Math.exp(-0.002 * (t - T.all)) }, go(t, T.all - 5, 15, SWING));
        aim(camera, o);
        const u = hero.mesh.material.uniforms;
        u.a.value = looks.get(large(WORN[Math.max(0, now - 1)]));
        u.b.value = looks.get(large(WORN[now]));
        u.wipe.value = now > 0 ? go(t, LOOKS[now] - 1, 10, SETTLE) : 1;
        const near1 = go(t, T.one - 3, 8) * (1 - go(t, T.two - 5, 8));
        const near2 = go(t, T.two - 3, 8) * (1 - go(t, T.all - 5, 8));
        for (const { mesh, row, col, calm } of all) {
          mesh.position.set(...spot(t, row, col));
          const self = mesh === hero.mesh;
          const chosen = row === 1 && col === ONE ? near1 : row === 3 && col === TWO ? near2 : 0;
          mesh.visible = self || back > 0.001;
          const rest = mix(0.2, 0.94, back) * calm * mix(1, 0.6, Math.min(1, mesh.position.length() / 40)) * (1 - 0.45 * Math.max(near1, near2));
          mesh.material.uniforms.light.value = self ? mix(1, 0.6, Math.max(near1, near2)) : mix(rest, 1, chosen);
          mesh.material.uniforms.hot.value = self ? 0.55 * back * (1 - go(t, T.one - 5, 8)) : 0.8 * chosen;
        }
        const reach = o.dist;
        halo.power.value = 0.3 + 0.2 * kick;
        return { focus: reach, aperture: mix(0.02, 0.14, back), x: o.x, y: o.y, bloom: 0.05 };
      },
    };
  },
  { pictures: files },
);

export const ThemeWall: React.FC = () => <Space room={room} faces={{} as Record<never, never>} under={[540, 710]} />;

const View: Short["View"] = ({ end }) => (
  <>
    <ThemeWall />
    <Headline rows={["23 themes.", "Make it yours."]} at={-11} out={end - 8} />
  </>
);

export const themesWall: Short = {
  id: "short-09-themes",
  beats: 16.25,
  note: "Some themes need Pro.",
  hits: [...LOOKS.slice(1), T.out + 12, T.one, T.two, T.all],
  out: { kind: "whip", dir: 1, late: 1 },
  View,
  cues: () => [
    ...LOOKS.slice(1).map((at, i) => ({ at, to: at + 12, sound: "sweep" as const, event: `the store wears ${WORN[i + 1]}`, gain: -3 })),
    { at: T.out - 3, to: T.out + 20, sound: "whoosh", event: "the camera falls back to all the themes", gain: 0 },
    { at: T.out + 13, sound: "sub", event: "the wall stands", gain: -5 },
    ...[T.one, T.two, T.all].map((at) => ({ at: at - 5, to: at + 8, sound: "whoosh" as const, event: "the camera is thrown on", gain: -4 })),
    ...[T.one, T.two].map((at) => ({ at, sound: "toggle" as const, event: "one theme lights up", gain: -4 })),
  ],
};
