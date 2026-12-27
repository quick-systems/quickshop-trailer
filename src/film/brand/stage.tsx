import * as THREE from "three";
import { useT, f, type Scene } from "./kit";
import { blend, flight, polished, glow, itemOf, mark, mixOrbit, px, shine, solid, stand, v3, type Glow, type Leg, type Panel, type Stand } from "./set";
import { roomOf, Space, type Build, type FacePlan } from "./space";
import { ART, itemFile, type ItemId } from "./ui";
import { faceFile, playerOf, type Player, type PlayerName } from "./players";
import { loaded, textureOf } from "../gl/pictures";
import { aim, type Orbit } from "../gl/orbit";
import { clamp01, decay, go, pop, SETTLE, SURGE } from "../kit/ease";
import type { Cue } from "../Sound";

// A scene told as a list: what is in the room, and at which beat each thing goes where. The camera goes through its own list and never quite rests, and what has to be read faces it.
// Places are in px of the 9:16 frame, turns in degrees, depth in units of 100 px. What a place leaves out stays as it was.
type Ease = (x: number) => number;
type Key = readonly [beat: number, to: Stand, how?: { long?: number; ease?: Ease; pop?: boolean; arc?: number; lift?: number }];
export type Thing = {
  keys: readonly Key[];
  // From and to which beat it is there. Without it, always.
  on?: readonly [number, number?];
  // Rides on another thing: its places are then px from the middle of that thing.
  with?: string;
  // Turns in degrees per frame, and how far it floats up and down in units.
  spin?: number;
  sway?: number;
  float?: number;
  // How bright a panel, a player or the ground is, by beat, and when light runs over a panel.
  light?: readonly (readonly [number, number])[];
  shine?: readonly number[];
  // The arms of a player go up at these beats.
  cheer?: readonly number[];
  walk?: readonly [number, number];
};
export type View = Partial<Orbit> & { ax?: number; ay?: number; az?: number };
export type Shot = readonly [beat: number, to: View, by?: Leg["by"] & { long?: number; ease?: Ease }];
type More = { scene: THREE.Scene; camera: THREE.PerspectiveCamera; things: Record<string, THREE.Object3D> } & Pick<Parameters<Build<string, string>>[0], "map" | "card">;

export type StagePlan = {
  faces: Record<string, FacePlan & { back?: string }>;
  draw: (t: number) => Record<string, React.ReactNode>;
  items?: Record<string, ItemId>;
  players?: Record<string, PlayerName>;
  // Ground of the game, in blocks: how many wide, high and deep. Its middle is the middle of its top.
  ground?: Record<string, readonly [number, number, number]>;
  words?: Record<string, { text: string; high: number; wash?: readonly [string, string] }>;
  things: Record<string, Thing>;
  camera: readonly Shot[];
  // The beats the light answers to.
  hits: readonly number[];
  cues: readonly (Omit<Cue, "at" | "to"> & { at: number; to?: number; early?: number })[];
  floor?: number;
  gloss?: number;
  lamp?: string;
  aperture?: number;
  under?: readonly [number, number];
  clear?: boolean;
  more?: (kit: More) => (t: number, o: Orbit) => void;
};

const level = (list: NonNullable<Thing["light"]>, t: number) => list.reduce((v, [k, to], i) => (i ? v + (to - v) * go(t, f(k), 10, SETTLE) : to), 1);

type Ground = THREE.Group & { lit: (v: number) => void };
const SIDES = [0.42, 0.55, 0.92, 0.2, 0.74, 0.4];
const groundOf = ([w, h, d]: readonly [number, number, number]): Ground => {
  const g = new THREE.Group();
  const looks = ["grass_side", "grass_side", "grass_top", "dirt", "grass_side", "grass_side"].map((name, i) => polished({ map: textureOf(name), roughness: 0.9, clearcoat: 0, envMapIntensity: 0.4 }, SIDES[i]));
  const under = SIDES.map((own) => polished({ map: textureOf("dirt"), roughness: 0.9, clearcoat: 0, envMapIntensity: 0.4 }, own));
  const box = new THREE.BoxGeometry(1, 1, 1);
  for (let i = 0; i < w; i++)
    for (let j = 0; j < h; j++)
      for (let k = 0; k < d; k++) {
        const b = new THREE.Mesh(box, j ? under : looks);
        b.position.set(i - (w - 1) / 2, -j - 0.5, k - (d - 1) / 2);
        g.add(b);
      }
  return mark(Object.assign(g, { lit: (v: number) => [...looks, ...under].forEach((m, i) => (m.own.value = SIDES[i % 6] * v)) }), w, 1);
};

const placed = (s: Stand): Stand => ({ ...s, x: ((s.x ?? 506) - 540) / 100, y: (960 - (s.y ?? 1060)) / 100 });
const riding = (s: Stand): Stand => ({ ...s, x: (s.x ?? 0) / 100, y: -(s.y ?? 0) / 100 });

export const stageOf = (plan: StagePlan): Scene => {
  const names = Object.keys(plan.things);
  const missing = names.filter((n) => !(n in plan.faces) && !(n in (plan.items ?? {})) && !(n in (plan.players ?? {})) && !(n in (plan.ground ?? {})) && !(n in (plan.words ?? {})));
  if (missing.length) throw new Error(`Nothing to show for ${missing.join(", ")}`);
  const roads = Object.fromEntries(
    names.map((n) => {
      const { keys, with: on } = plan.things[n];
      let last: Stand = {};
      return [n, keys.map(([beat, to, how = {}]) => ({ at: f(beat), to: (on ? riding : placed)((last = { ...last, ...to })), how }))];
    }),
  );
  const at = (n: string, t: number): Stand =>
    roads[n].slice(1).reduce((now, { at: k, to, how }) => {
      const long = how.long ?? 16;
      const p = how.pop ? pop(t, k, long) : go(t, k, long, how.ease ?? SURGE);
      if (p <= 0) return now;
      const s = blend(now, to, p);
      const over = Math.sin(Math.PI * clamp01(p));
      return { ...s, z: (s.z ?? 0) + (how.arc ?? 0) * over, y: (s.y ?? 0) + (how.lift ?? 0) * over };
    }, roads[n][0].to);
  const legs = plan.camera.map(([beat, { ax = 540, ay = 960, az = 0, ...to }, { long, ease, ...by } = {}], i): Leg => ({ at: i ? f(beat) : -40, to: { at: px(ax, ay, az), dist: 17, yaw: 0, pitch: 0, roll: 0, x: 0, y: 0, ...to }, by, long: long ?? 22, ease }));
  const hits = plan.hits.map(f);

  const room = roomOf<string, string>(
    plan.faces,
    ({ scene, camera, card, map, picture }) => {
      const things: Record<string, THREE.Object3D> = {};
      const back = glow(26, 24, plan.lamp ?? "#7c2fe0", 0.4, 2.1);
      scene.add(back);
      const halos: [string, Glow][] = [];
      for (const n of names) {
        const word = plan.words?.[n];
        if (plan.items?.[n]) {
          things[n] = itemOf(picture(n), ART[plan.items[n]]);
          const halo = glow(5, 5, "#8b3ff0", 0.3, 2.1);
          halos.push([n, halo]);
          scene.add(halo);
        } else if (plan.players?.[n]) things[n] = playerOf(plan.players[n], plan.players[n] === "Steve" ? undefined : picture(`face ${n}`));
        else if (plan.ground?.[n]) things[n] = groundOf(plan.ground[n]);
        else if (word) things[n] = solid(word.text, word.high, { wash: word.wash });
        else {
          const behind = plan.faces[n].back;
          things[n] = card(n, behind ? { back: map(behind) } : {});
        }
        if (!things[n].userData.mark) mark(things[n], 1, 1);
        scene.add(things[n]);
      }
      const more = plan.more?.({ scene, camera, things, map, card });
      const home = new THREE.Matrix4();
      return {
        floor: plan.floor === undefined ? undefined : px(0, plan.floor).y,
        gloss: plan.gloss ?? 0.35,
        pose: (t) => {
          const o = flight(t, legs);
          aim(camera, o);
          for (const n of names) {
            const plan_ = plan.things[n];
            const it = things[n];
            const s = at(n, t);
            it.visible = (!plan_.on || (t >= f(plan_.on[0]) && (plan_.on[1] === undefined || t < f(plan_.on[1])))) && (s.s ?? 1) > 0.004;
            if (!it.visible) continue;
            const float = (plan_.float ?? 0) * Math.sin(t * 0.09 + n.length);
            stand(it, { ...s, y: (s.y ?? 0) + float, ry: (s.ry ?? 0) + (plan_.spin ?? 0) * t + (plan_.sway ?? 0) * Math.sin(t * 0.07 + n.length) });
            if (plan_.with) {
              const on = things[plan_.with];
              it.visible = on.visible;
              on.updateMatrix();
              it.updateMatrix();
              home.multiplyMatrices(on.matrix, it.matrix).decompose(it.position, it.quaternion, it.scale);
            }
            if ("front" in it) {
              const p = it as Panel;
              p.front.own.value = 0.94 * level(plan_.light ?? [[0, 1]], t);
              if (plan_.shine) shine(p, t, plan_.shine.map(f), 24);
            }
            if ("lit" in it && plan_.light) (it as Ground).lit(level(plan_.light, t));
            if ("armL" in it) {
              const p = it as Player;
              if (plan_.light) p.light(level(plan_.light, t));
              const up = (plan_.cheer ?? []).reduce((v, k) => Math.max(v, go(t, f(k), 7) * (1 - go(t, f(k + 5), 12))), 0);
              const step = plan_.walk && t > f(plan_.walk[0]) && t < f(plan_.walk[1]) ? 0.6 * Math.sin(t * 0.55) : 0;
              const idle = 0.05 * Math.sin(t * 0.08);
              p.armL.rotation.set(step, 0, -(2.4 + 0.3 * Math.sin(t * 0.42)) * up - idle - 0.04);
              p.armR.rotation.set(-step, 0, (2.4 + 0.3 * Math.sin(t * 0.42)) * up + idle + 0.04);
              p.legL.rotation.x = -step;
              p.legR.rotation.x = step;
              p.head.rotation.y = 0.12 * Math.sin(t * 0.06);
              it.position.y += up * 0.18 * Math.abs(Math.sin(t * 0.21));
            }
          }
          for (const [n, halo] of halos) {
            const it = things[n];
            halo.visible = it.visible;
            halo.position.copy(it.position).z -= 0.9;
            halo.quaternion.copy(camera.quaternion);
            halo.scale.setScalar(it.scale.x * 0.6);
          }
          const hit = Math.max(0, ...hits.map((k) => decay(t, k, 18)));
          back.position.set(4 * Math.sin(t * 0.07), o.at.y + 0.6, o.at.z - 6);
          back.power.value = 0.34 + 0.34 * hit;
          more?.(t, o);
          return { focus: o.dist, aperture: plan.aperture ?? 0.05, x: o.x, y: o.y, bloom: 0.07 + 0.08 * hit };
        },
      };
    },
    { wait: loaded, pictures: { ...Object.fromEntries(Object.entries(plan.items ?? {}).map(([n, id]) => [n, itemFile(id)])), ...Object.fromEntries(Object.entries(plan.players ?? {}).filter(([, who]) => who !== "Steve").map(([n, who]) => [`face ${n}`, faceFile(who)])) } },
  );
  const Act: React.FC = () => <Space room={room} faces={plan.draw(useT())} under={plan.under} clear={plan.clear} />;
  return { Act, hits, cues: plan.cues.map(({ at: a, to, early = 0, ...c }) => ({ ...c, at: f(a) - early, to: to === undefined ? undefined : f(to) })) };
};
export { mixOrbit, v3 };
