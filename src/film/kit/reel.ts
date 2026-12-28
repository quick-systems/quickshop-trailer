import * as THREE from "three";
import { clamp, go } from "./ease";
import type { Aim, Film, Happening, Kit } from "./film";
import type { Cue } from "./sound";
import { studio } from "../gl/things";

// A long film out of shots. Each shot is a scene with its own beats and its own light; the lens whips from one to the next.
export type Shot = {
  film: Pick<Film, "events" | "hits" | "cues" | "studio" | "sky" | "build" | "pictures" | "ink" | "dark">;
  // The part of the scene that is shown, in its own beats, and a stretch of it that is left out.
  from: number;
  to: number;
  without?: readonly [number, number];
  // What the first frame of the shot changes.
  open: Omit<Happening, "b">;
  // Things of the scene that are not told or not heard here.
  mute?: readonly number[];
  // In 16:9: how much further to the right it stands, and how much further away.
  side?: number;
  far?: number;
  more?: (kit: Kit) => (b: number) => void;
};
type Placed = Shot & { at: number; end: number; toFilm: (b: number) => number; toShot: (b: number) => number };
export const placed = (shots: readonly Shot[]): Placed[] => {
  let at = 0;
  return shots.map((s) => {
    const cut = s.without ? s.without[1] - s.without[0] : 0;
    const start = at;
    at += s.to - s.from - cut;
    const seam = s.without ? start + s.without[0] - s.from : Infinity;
    return {
      ...s, at: start, end: at,
      toFilm: (b) => start + b - s.from - (s.without && b >= s.without[1] ? cut : 0),
      toShot: (b) => b - start + s.from + (b >= seam ? cut : 0),
    };
  });
};
const inside = (s: Shot, b: number) => b > s.from + 0.05 && b < s.to - 0.05 && !(s.without && b >= s.without[0] && b < s.without[1]) && !s.mute?.includes(b);

export const reelOf = (list: readonly Placed[]) => ({
  events: list.flatMap((s, i) => [...(i ? [{ b: s.at, ...s.open }] : []), ...s.film.events.filter((e) => inside(s, e.b)).map((e) => ({ ...e, b: s.toFilm(e.b) }))]),
  hits: list.flatMap((s) => (s.film.hits ?? []).filter(([b]) => inside(s, b)).map(([b, p]) => [s.toFilm(b), p] as const)),
  cues: list.flatMap((s, i) => [
    ...(i ? [[s.at - 0.3, "whoosh", -3] as Cue] : []),
    ...s.film.cues.filter(([b]) => inside(s, b)).map(([b, v, g, p, to]): Cue => (to === undefined ? [s.toFilm(b), v, g, p] : [s.toFilm(b), v, g, p, Math.min(s.end, s.toFilm(to))])),
  ]),
  pictures: Object.assign({}, ...list.map((s) => s.film.pictures ?? {})) as Record<string, string>,
  build: (kit: Kit) => {
    const shots = list.map((s) => {
      const group = kit.group();
      const own = <T extends THREE.Object3D>(o: T) => (group.add(o), o);
      const key = new THREE.DirectionalLight("#ffffff", 2.4);
      key.position.copy(kit.key.position);
      const fill = new THREE.HemisphereLight("#ffffff", "#8890a8", 0.9);
      const sub: Kit = {
        ...kit, key, fill, add: own,
        card: (...a) => own(kit.card(...a)),
        letters: (...a) => own(kit.letters(...a)),
        crumbs: (...a) => own(kit.crumbs(...a)),
        person: (...a) => own(kit.person(...a)),
        world: (...a) => own(kit.world(...a)),
        gem: (...a) => own(kit.gem(...a)),
        coin: (...a) => own(kit.coin(...a)),
        glow: (...a) => own(kit.glow(...a)),
        burst: (p) => own(kit.burst({ ...p, at: inside(s, p.at) ? s.toFilm(p.at) : 1e6 })),
        ring: (at, ...a) => own(kit.ring(inside(s, at) ? s.toFilm(at) : 1e6, ...a)),
        group: () => own(new THREE.Group()),
        ground: (...a) => own(kit.ground(...a)),
        finale: () => {},
      };
      // The pictures on the cards are painted at the beat of the shot, not of the film.
      sub.card = (w, h, draw, plan = {}) => {
        const t = (b: number) => s.toShot(clamp(b, s.at, s.end));
        const { back, state } = plan;
        return own(kit.card(w, h, (c, b) => draw(c, t(b)), { ...plan, ...(back ? { back: (c, b) => back(c, t(b)) } : {}), ...(state ? { state: (b) => state(t(b)) } : {}) }));
      };
      const put = s.film.build(sub);
      const more = s.more?.(sub);
      return { s, group, key, fill, put, more, air: studio(s.film.studio) };
    });
    return (b: number): Aim => {
      const now = Math.max(0, shots.filter(({ s }) => b >= s.at).length - 1);
      shots.forEach((o, i) => void (o.group.visible = i === now));
      const { s, key, fill, put, more, air } = shots[now];
      const t = s.toShot(Math.min(b, s.end));
      kit.sky(s.film.sky);
      kit.scene.environment = air;
      const aim = put(t);
      more?.(t);
      kit.key.color.copy(key.color);
      kit.key.intensity = key.intensity;
      kit.key.position.copy(key.position);
      kit.fill.color.copy(fill.color);
      kit.fill.groundColor.copy(fill.groundColor);
      kit.fill.intensity = fill.intensity;
      // Out to one side at full speed, in from the other.
      const out = now < shots.length - 1 ? clamp((b - s.end + 0.32) / 0.32) ** 2 : 0;
      const into = now ? 1 - go(b, s.at, 0.6) : 0;
      const slide = kit.W * (kit.tall ? 0.95 : 0.7) * (into - out);
      return kit.tall
        ? { ...aim, px: (aim.px ?? 0) + slide }
        : { ...aim, px: (aim.px ?? 0) + 420 + (s.side ?? 0) + slide, py: (aim.py ?? 0) - 95, dist: (aim.dist ?? 17) * (s.far ?? 1.04), focus: (aim.focus ?? aim.dist ?? 17) + ((s.far ?? 1.04) - 1) * (aim.dist ?? 17) };
    };
  },
});
