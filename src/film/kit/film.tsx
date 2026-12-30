import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { AbsoluteFill, staticFile, useDelayRender, useVideoConfig } from "remotion";
import { develop, FOV, type Shot } from "../gl/engine";
import { aim } from "../gl/orbit";
import { personOf, type Name } from "../gl/cast";
import { worldOf, type Spot } from "../gl/blocks";
import { burstOf, cardOf, coinOf, crumbsOf, gemOf, glowOf, lettersOf, mark, ringOf, studio, type BurstPlan, type Card, type Studio } from "../gl/things";
import { pictureOf } from "../gl/pictures";
import { shutterOf, useFrame, type Take } from "./blur";
import { dice, go, hit } from "./ease";
import { inkThere, wide, type Ctx } from "./paint";
import { clockOf } from "./clock";
import { BEAT, frameOf } from "./time";
import { FLOOD, overlay, stood, type CardAtEnd, type Say } from "./words";
import type { Cue } from "./sound";

// A film is a list of what it says, what happens and when, and one function that puts everything in its place at a beat.
export type Happening = {
  b: number;
  // What is different on the screen, and what the viewer knows now.
  what: string;
  learn: string;
};
export type Place = { W: number; H: number; tall: boolean };
export type Aim = { x?: number; y?: number; z?: number; dist?: number; yaw?: number; pitch?: number; roll?: number; px?: number; py?: number; blur?: number; focus?: number; bloom?: number };
type Sky = { top: string; low: string; spot?: string; at?: readonly [number, number]; size?: number; power?: number };
export type Kit = Place & {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  add: <T extends THREE.Object3D>(o: T) => T;
  card: (...a: Parameters<typeof cardOf>) => Card;
  letters: typeof lettersOf;
  crumbs: typeof crumbsOf;
  person: typeof personOf;
  world: (spots: readonly Spot[], more?: { size?: number }) => ReturnType<typeof worldOf>;
  gem: typeof gemOf;
  coin: typeof coinOf;
  glow: typeof glowOf;
  burst: (p: BurstPlan) => ReturnType<typeof burstOf>;
  ring: typeof ringOf;
  group: () => THREE.Group;
  // How wide words are in the type of the films.
  wide: (words: string, size: number, weight?: number) => number;
  picture: (name: string) => HTMLImageElement;
  // The light of the scene.
  key: THREE.DirectionalLight;
  fill: THREE.HemisphereLight;
  sky: (s: Sky, other?: Sky, p?: number) => void;
  env: (power: number) => void;
  // A ground that only shows shadows, at this height.
  ground: (y: number, dark?: number) => THREE.Mesh;
  // What stays under the words of the card at the end: the hero of the film, below the legal line. `place` gets the beats since the card.
  finale: (heroes: readonly THREE.Object3D[], place: (s: number) => void) => void;
};
export type Film = {
  id: string;
  // Length in beats, and the beat the card at the end starts on.
  beats: number;
  card: number;
  wide?: boolean;
  events: readonly Happening[];
  // The beat the big moment starts on, and the one its result is there.
  wow: number;
  result: number;
  // The beat the drop of the music lands on, if it is not the start of the big moment.
  drop?: number;
  // The one freeze a film may have, from beat to beat.
  freeze?: readonly [number, number];
  hits?: readonly (readonly [beat: number, power: number])[];
  says: readonly Say[];
  end: CardAtEnd;
  cues: readonly Cue[];
  // White words on a dark film, or the colour of the words by beat.
  dark?: boolean;
  ink?: (b: number) => string;
  legal?: string;
  // Files of public that have to be there before the first frame.
  pictures?: Readonly<Record<string, string>>;
  studio: Studio;
  sky: Sky;
  mirror?: { y: number; gloss: number; satin?: number };
  build: (kit: Kit) => (b: number) => Aim;
  over?: (c: Ctx, b: number, place: Place) => void;
};

const skyOf = () => {
  const u = { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, spot: { value: new THREE.Color() }, at: { value: new THREE.Vector2() }, size: { value: 1 }, ratio: { value: 1 } };
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }", fragmentShader: "uniform vec3 top; uniform vec3 low; uniform vec3 spot; uniform vec2 at; uniform float size; uniform float ratio; varying vec2 vUv; void main(){ float d = length((vUv - at) * vec2(ratio, 1.0)) / size; gl_FragColor = vec4(mix(low, top, smoothstep(0.0, 1.0, vUv.y)) + spot * exp(-d * d * 3.0), 1.0); }" }),
  );
  m.frustumCulled = false;
  m.renderOrder = -1000;
  const [a, b] = [new THREE.Color(), new THREE.Color()];
  const put = (s: Sky, o: Sky = s, p = 0) => {
    const ink = (to: THREE.Color, from: string, next: string, k = 1, l = 1) => to.copy(a.set(from).multiplyScalar(k)).lerp(b.set(next).multiplyScalar(l), p);
    ink(u.top.value, s.top, o.top);
    ink(u.low.value, s.low, o.low);
    ink(u.spot.value, s.spot ?? "#000000", o.spot ?? "#000000", s.power ?? 1, o.power ?? 1);
    const [f, g] = [s.at ?? [0.5, 0.55], o.at ?? [0.5, 0.55]];
    u.at.value.set(f[0] + (g[0] - f[0]) * p, f[1] + (g[1] - f[1]) * p);
    u.size.value = (s.size ?? 0.6) + ((o.size ?? 0.6) - (s.size ?? 0.6)) * p;
  };
  return Object.assign(m, { put, ratio: (r: number) => (u.ratio.value = r) });
};

const there = new Map<string, HTMLImageElement>();
const load = async (file: string) => void (there.has(file) || there.set(file, await pictureOf(staticFile(file))));

type Stage = { shot: Shot; cards: Card[]; busy: (b: number) => boolean; paint: (b: number) => void };
const stageOf = (film: Film, W: number, H: number): Stage => {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 160);
  const sky = skyOf();
  sky.ratio(W / H);
  sky.put(film.sky);
  scene.add(sky);
  scene.environment = studio(film.studio);
  const key = new THREE.DirectionalLight("#ffffff", 2.4);
  key.position.set(-6, 12, 11);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 0.5, far: 50 });
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.03;
  const fill = new THREE.HemisphereLight("#ffffff", "#8890a8", 0.9);
  scene.add(key, key.target, fill);
  const cards: Card[] = [];
  const bursts: ReturnType<typeof burstOf>[] = [];
  const rings: ReturnType<typeof ringOf>[] = [];
  const add = <T extends THREE.Object3D>(o: T) => (scene.add(o), o);
  let last: { heroes: readonly THREE.Object3D[]; place: (s: number) => void } | null = null;
  const away: THREE.Object3D[] = [];
  const kit: Kit = {
    finale: (heroes, place) => void (last = { heroes, place }),
    W, H, tall: H > W, scene, camera, add, key, fill,
    card: (...a) => (cards.push(add(cardOf(...a))), cards[cards.length - 1]),
    letters: (...a) => add(lettersOf(...a)),
    crumbs: (...a) => add(crumbsOf(...a)),
    person: (n: Name) => add(personOf(n)),
    world: (...a) => add(worldOf(...a)),
    gem: (...a) => add(gemOf(...a)),
    coin: (...a) => add(coinOf(...a)),
    glow: (...a) => add(glowOf(...a)),
    burst: (p) => (bursts.push(add(burstOf(p))), bursts[bursts.length - 1]),
    ring: (...a) => (rings.push(add(ringOf(...a))), rings[rings.length - 1]),
    group: () => add(new THREE.Group()),
    wide: (words, size, weight = 760) => wide(document.createElement("canvas").getContext("2d")!, words, { size, weight }),
    picture: (name) => there.get(film.pictures![name])!,
    sky: sky.put,
    env: (p) => void (scene.environmentIntensity = p),
    ground: (y, dark = 0.3) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(120, 120).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: dark }));
      m.position.y = y;
      m.receiveShadow = true;
      return add(m);
    },
  };
  const put = film.build(kit);
  const { from } = clockOf(film);
  const hits = film.hits ?? [];
  // Every hit shakes the lens: a few quick swings that die away, never the same way twice.
  const shake = (b: number) =>
    hits.reduce(
      (v, [at, power], i) => {
        const k = power * 27 * hit(b, at, 1.1);
        if (k < 0.2) return v;
        const r = dice(i + 3);
        const [p, q] = [r() * 6, r() * 6];
        return { x: v.x + k * Math.sin((b - at) * 17 + p) * 0.7, y: v.y + k * Math.cos((b - at) * 21 + q * 0.2), roll: v.roll + 0.018 * k * Math.sin((b - at) * 15 + q) };
      },
      { x: 0, y: 0, roll: 0 },
    );
  const corners = () => {
    const list: (THREE.Vector3 | null)[] = [];
    // What is hidden keeps its place in the list, so two moments can be compared.
    scene.traverse((o) => {
      const size = o.userData.mark as [number, number] | undefined;
      if (!size) return;
      let on = true;
      for (let p: THREE.Object3D | null = o; p; p = p.parent) on &&= p.visible;
      if (!on) list.push(null, null, null, null);
      else for (const [x, y] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) list.push(new THREE.Vector3((x * size[0]) / 2, (y * size[1]) / 2, 0).applyMatrix4(o.matrixWorld));
    });
    return list;
  };
  const shot: Shot = {
    scene, camera, lamp: key,
    marks: corners,
    floor: film.mirror?.y, gloss: film.mirror?.gloss, satin: film.mirror?.satin,
    pose: (t) => {
      const b = from(t / BEAT);
      for (const o of away.splice(0)) o.visible = true;
      if (last && b >= film.card + FLOOD) {
        for (const o of scene.children) if (o.visible && o !== sky && !(o as THREE.Light).isLight && !last.heroes.includes(o)) {
          o.visible = false;
          away.push(o);
        }
        sky.put({ top: film.end.flood[1], low: film.end.flood[1], spot: film.end.flood[0], power: 0.35, at: [0.46, 0.5], size: 0.7 });
        key.intensity = 2;
        key.color.set("#ffffff");
        fill.intensity = 0.95;
        scene.environmentIntensity = 0.8;
        last.place(b - film.card);
        aim(camera, { at: new THREE.Vector3(0, 0, 0), dist: 17, yaw: 0, pitch: 0, roll: 0, x: 0, y: 0 });
        return { focus: 17, aperture: 0, x: 0, y: 0, bloom: 0.04 };
      }
      const { x = 0, y = 0, z = 0, dist = 17, yaw = 0, pitch = 0, roll = 0, px = 0, py = 0, blur = 0.05, focus = dist, bloom = 0.1 } = put(b);
      for (const one of bursts) one.run(b);
      for (const one of rings) one.run(b);
      // The same for the whole frame, so a shake never smears what is read.
      const s = shake(from(Math.floor(t + 0.5) / BEAT));
      aim(camera, { at: new THREE.Vector3(x, y, z), dist, yaw, pitch, roll: roll + s.roll, x: 0, y: 0 });
      return { focus, aperture: blur, x: px + s.x, y: py + s.y, bloom };
    },
  };
  return { shot, cards, busy: (b) => bursts.some((o) => o.run(b)), paint: (b) => cards.forEach((c) => c.paint(b)) };
};
void mark;

// The page keeps one stage: the machine has not the memory for eighteen.
let kept: { id: string; stage: Stage } | null = null;
const free = (stage: Stage) =>
  stage.shot.scene.traverse((o) => {
    const m = o as THREE.Mesh;
    m.geometry?.dispose();
    for (const one of [m.material].flat()) {
      for (const v of Object.values(one ?? {})) if (v instanceof THREE.Texture) v.dispose();
      one?.dispose();
    }
  });
const stageFor = (film: Film, W: number, H: number) => {
  if (kept?.id !== film.id) {
    if (kept) free(kept.stage);
    kept = { id: film.id, stage: stageOf(film, W, H) };
  }
  return kept.stage;
};

export const framesOf = (film: Film) => frameOf(clockOf(film).beats);
export const FilmView: React.FC<{ film: Film; take?: Take }> = ({ film, take }) => {
  const f = useFrame();
  const { width: W, height: H } = useVideoConfig();
  const paper = useRef<HTMLCanvasElement>(null);
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  const place = useMemo(() => ({ W, H, tall: H > W }), [W, H]);
  useLayoutEffect(() => {
    const handle = delayRender(`${film.id} ${f}`);
    let gone = false;
    (async () => {
      await Promise.all([inkThere(), ...Object.values(film.pictures ?? {}).map(load)]);
      if (gone) return;
      const stage = stageFor(film, W, H);
      const { t, span, least, most } = shutterOf(f, take);
      const b = clockOf(film).from(f / BEAT);
      stage.paint(b);
      const c = paper.current!.getContext("2d")!;
      c.setTransform(1, 0, 0, 1, 0, 0);
      if (take?.read) c.fillRect(0, 0, W, H);
      else c.drawImage(develop(stage.shot, { W, H, t, span, least: stage.busy(b) ? Math.max(least, take?.draft ? 8 : 36) : least, most }), 0, 0);
      film.over?.(c, b, place);
      overlay(c, b, film, place);
      if (take?.read) measure(stage, f, W, H);
    })()
      .then(() => continueRender(handle))
      .catch(cancelRender);
    return () => {
      gone = true;
      continueRender(handle);
    };
  }, [film, f, W, H, place, take, delayRender, continueRender, cancelRender]);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <canvas ref={paper} width={W} height={H} style={{ width: W, height: H }} />
    </AbsoluteFill>
  );
};

// How large the smallest words that count are on every card of this frame.
const measure = ({ shot, cards }: Stage, f: number, W: number, H: number) => {
  shot.pose(f);
  const { camera, scene } = shot;
  camera.fov = FOV(H);
  camera.aspect = W / H;
  camera.updateProjectionMatrix();
  scene.updateMatrixWorld();
  const list = cards.flatMap((card, i) => {
    let on = Number.isFinite(card.story);
    for (let o: THREE.Object3D | null = card; o; o = o.parent) on &&= o.visible;
    if (!on) return [];
    const p = [[-1, 0], [1, 0], [0, 1], [0, -1]].map(([x, y]) => new THREE.Vector3((x * card.w) / 2, (y * card.h) / 2, 0.1).applyMatrix4(card.matrixWorld).project(camera)).map((v) => [(v.x * W) / 2, (v.y * H) / 2, v.z]);
    if (p.some((v) => v[2] > 1)) return [];
    const k = Math.min(Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]) / (card.w * 100), Math.hypot(p[3][0] - p[2][0], p[3][1] - p[2][1]) / (card.h * 100));
    if (Math.abs(p[0][0] + p[1][0]) > W || Math.abs(p[2][1] + p[3][1]) > H) return [];
    return [{ card: i, px: +(card.story * k).toFixed(1), x: Math.round(W / 2 + (p[0][0] + p[1][0]) / 2), y: Math.round(H / 2 - (p[2][1] + p[3][1]) / 2) }];
  });
  console.log(`@ui${JSON.stringify({ f, list, stood })}`);
};
export { go };
