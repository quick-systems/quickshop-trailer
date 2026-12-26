import { heroOf } from "../core/hero";
import { pick, useLayout, type Layout } from "../core/layout";
import { GlLayer } from "../gl/Layer";
import { lampsTo } from "../gl/studio";
import { bench, placeOf, put, type Held } from "../gl/world";
import { see, useCamera, type Pose } from "../kit/camera";
import { ATTACK, clamp01, decay, go, mix, SETTLE, SWING } from "../kit/ease";
import { onPlane } from "../kit/plane";
import { Shade } from "../kit/stage";
import { Sheets, Surface, type Part } from "../kit/surface";
import type { Scene, SceneProps } from "../kit/world";
import { FULL, fullCard, fullFace, type Item } from "../parts/StorePage";
import type { Cue } from "../Sound";
import { f, restOf, Says, useT, type FromOf, type Say } from "./common";

// A whole store bursts out of the rank, layer by layer. The camera flies between the layers, and on the beat they snap together into one page.
type Plan = {
  id: string;
  at: number;
  says: readonly Say[];
  items: readonly Item[];
  // What the page grows out of. Without it the rank of the scene before is still in front of the lens.
  from?: FromOf;
  // The beat everything is in its place.
  built: number;
  // The first frame of a film shows the layers in the air instead of nothing.
  opens?: boolean;
  // Beats on which the cards of the finished page rise towards the lens, one after the other.
  lifts?: readonly number[];
};

export const storeOf = (L: Layout): { scale: number; pose: Pose } => ({ scale: pick(L, 1.88, 2), pose: { ...restOf(L), x: heroOf(L).x + pick(L, 24, 0), y: pick(L, 0, 108) } });
export const pageOf = (L: Layout, items: readonly Item[], css?: string) => fullFace(items, storeOf(L).scale, css);
// Where a card of the page is in the world, and how large.
export const slotOf = (L: Layout, i: number, pose = storeOf(L).pose): Pose => {
  const c = fullCard(i);
  const { scale } = storeOf(L);
  return { ...pose, ...onPlane({ ...pose, scale: (pose.scale ?? 1) * scale }, FULL.w, FULL.h, c.x + c.w / 2, c.y + c.h / 2) };
};
// Where the rank is when the scene before hands it over.
export const gemLeft = (L: Layout): Held => ({ x: L.W / 2 + storeOf(L).pose.x!, y: L.H / 2 + pick(L, 0, 100), size: pick(L, 330, 380), ry: -200 });

// The picture of the rank on a card, and the sign of the store: middle and height, in px of the page.
const artOf = (i: number) => ({ x: fullCard(i).x + fullCard(i).w / 2, y: fullCard(i).y + 41, size: 46 });
const LOGO = { x: 105, y: FULL.head / 2, size: 34 };

const card = (i: number) => `.qs-card:nth-child(${i + 1})`;
// How the layers hang in the air, from the page they belong to. The ones close to the lens are far out of focus.
const LAYERS: readonly (Part & { late: number })[] = [
  { show: `${card(3)}`, hide: `${card(3)} .qs-card-media`, x: 40, y: 150, z: -330, ry: -24, late: 0 },
  { show: `${card(0)}`, hide: `${card(0)} .qs-card-media`, x: -60, y: 40, z: -160, ry: 24, late: 1 },
  { show: ".qs-tabs", x: 20, y: 30, z: 90, ry: -14, late: 1 },
  { show: `${card(3)} .qs-card-media`, x: 10, y: 200, z: 30, ry: -18, late: 2 },
  { show: `${card(1)}`, hide: `${card(1)} .qs-card-media`, x: 150, y: -50, z: 110, ry: -26, late: 2 },
  { show: `${card(0)} .qs-card-media`, x: -40, y: -10, z: 210, ry: 24, late: 3 },
  { show: `${card(2)}`, hide: `${card(2)} .qs-card-media`, x: -40, y: 80, z: 260, ry: 28, late: 3 },
  { show: ".qs-header", x: 0, y: 40, z: 330, rx: -16, ry: 10, late: 4 },
  { show: `${card(1)} .qs-card-media`, x: 90, y: -110, z: 420, ry: -24, late: 4 },
  { show: `${card(2)} .qs-card-media`, x: -90, y: 150, z: 620, ry: 30, late: 5 },
];

// The flight between the layers hardly slows down until they pull together.
const GLIDE = (x: number) => 1 - (1 - x) ** 1.35;
export const storeScene = ({ id, at, says, items, from, built, opens, lifts = [] }: Plan): Scene => {
  const snap = f(built);
  const mvp = items.findIndex((item) => item === "mvp");
  const gem = !from && !opens;
  const View: React.FC<SceneProps> = ({ len }) => {
    const t = useT();
    const L = useLayout();
    const { m } = useCamera();
    const { pose: rest, scale } = storeOf(L);
    const spread = pick(L, 1.15, 1);
    const landed = t >= snap || !gem;
    const face = pageOf(L, items, landed ? "" : mvp < 0 ? ".page .qs-logo{opacity:0!important}" : `.page ${card(mvp)} .qs-card-media img{opacity:0!important}`);
    const burst = opens ? 1 : go(t, gem ? 1 : 2, 20, ATTACK);
    const joined = (late: number) => go(t, snap - 14 + late, 13 - late, (x) => x ** 2.6);
    const back = 460 * (1 - joined(3));
    const hit = t < snap ? 0 : Math.sin((t - snap) * 0.55) * decay(t, snap, 16);
    const pose: Pose = { ...rest, z: -back - 90 * hit, rx: (rest.rx ?? 0) + 5 * hit };
    const loose = LAYERS.map(({ late, ...way }, i): Part => {
      const p = joined(late);
      if (p >= 1) return { show: way.show, hide: way.hide };
      // In the air every layer goes on drifting, each at its own pace.
      const air = (1 - p) * burst;
      const drift = Math.max(0, t) * 0.0045 + 0.05 * Math.sin(t * 0.05 + i * 1.7);
      const start = 1 - burst;
      const row = /child\((\d)/.exec(way.show);
      const c = row ? fullCard(Number(row[1]) - 1) : { x: 0, w: FULL.w, y: way.show === ".qs-tabs" ? FULL.head : 0, h: 50 };
      return {
        show: way.show,
        hide: way.hide,
        x: spread * (way.x ?? 0) * air * (1 + drift) - (c.x + c.w / 2 - FULL.w / 2) * scale * start,
        y: (way.y ?? 0) * air * (1 + drift) - (c.y + c.h / 2 - FULL.h / 2) * scale * start,
        z: (way.z ?? 0) * air * (1 + drift) + back - 1500 * start,
        rx: (way.rx ?? 0) * air + 40 * start,
        ry: (way.ry ?? 0) * air * (1 + 2 * drift) - (i % 2 ? 1 : -1) * 70 * start,
        opacity: clamp01(burst * 5),
      };
    });
    const flat = joined(5) >= 1;
    const risen = lifts.map((b, i): Part => {
      const p = go(t, f(b) - 3, 8, SETTLE) * (1 - go(t, f(b) + 6, 17, SWING));
      return { show: card([0, 1, 3, 2][i % 4]), x: (i === 1 || i === 2 ? 12 : -12) * p, y: -16 * p, z: 210 * p, rx: 7 * p, ry: (i === 1 || i === 2 ? -9 : 9) * p };
    });
    const first = from?.(L);
    const empty = { ...face, node: null };
    const real = first ? go(t, 5, 6, (x) => x) : opens ? 1 : go(t, 3, 10, (x) => x);

    // The rank hangs in the middle of it and goes into its picture, or turns over into the sign of the store.
    const to = mvp < 0 ? LOGO : artOf(mvp);
    const spot = onPlane({ ...pose, scale: (pose.scale ?? 1) * scale }, FULL.w, FULL.h, to.x, to.y);
    const end = see(m, spot.x, spot.y, spot.z);
    const held = (now: number) => {
      const set = bench();
      set.camera.position.set(0, 0, 0);
      set.camera.quaternion.identity();
      set.camera.updateMatrixWorld();
      set.coin.visible = false;
      set.gem.visible = true;
      const g = gemLeft(L);
      const p = go(now, snap - 13, 13, (x) => x ** 2.2);
      const turn = (g.ry ?? 0) + 200 * go(now, 0, snap - 13, SETTLE) + (mvp < 0 ? 450 : 360 + (rest.ry ?? 0)) * p;
      put(set.gem, placeOf(set.camera, null, L.W, L.H, { x: mix(g.x, end.x, p), y: mix(g.y, end.y, p) - 60 * Math.sin(Math.PI * p), size: mix(g.size * (1 - 0.12 * go(now, 0, 14, SETTLE)), to.size * scale * end.k, p), ry: turn, rx: mix(0, -(rest.rx ?? 0), p) }));
      set.gem.look.envMapIntensity = 0.3;
      set.gem.look.own.value = 0.36;
      set.gem.edge.uEdge.value = 0.2;
      set.gem.edge.uRun.value = 0.5 * Math.sin(Math.PI * go(now, 0, snap - 8, (x) => x));
      set.gem.edge.uBand.value = mix(-0.8, 0.8, go(now, 2, snap - 12, (x) => x));
      lampsTo(set.gem.look, set.camera, 0.2, 0.5 + 0.02 * now, 0);
      return { focus: 6, aperture: 0, bloom: 0.12 };
    };
    const sign = mvp < 0 && gem && t >= snap ? go(t, snap, 6, (x) => 1 - (1 - x) ** 2) : 1;
    const shown = sign < 1 ? pageOf(L, items, `.page .qs-logo{transform:scaleX(${Math.max(0.04, sign).toFixed(3)})!important}`) : face;
    return (
      <>
        {first && real < 1 ? <Surface steps={[{ at: -99, ...first }, { at: 0, frames: 10, face: empty, pose }]} shadow track="store" /> : null}
        <Sheets name={id} face={shown} pose={pose} parts={flat ? risen : loose} shadow card={flat} mirror={go(t, snap, 14) * (1 - go(t, len - 11, 10))} sweep={go(t, snap + 1, 34, SETTLE)} track="store" opacity={real} />
        {gem && t < snap ? <GlLayer z={t < snap - 7 ? 4002 : 4400} shot={() => bench().shot} aim={(shot) => (shot.pose = held)} /> : null}
        <Shade on={(opens ? 1 : go(t, 2, 10)) * (1 - go(t, snap - 1, 10))} />
        <Says says={says} len={len} first={opens} />
      </>
    );
  };
  return {
    id,
    at,
    View,
    moves: (len) => ({
      open: [[opens ? -30 : 0, 42, 1], [snap - 6, 26, 8]],
      zoom: [...(opens ? ([[-30, 1.62, 1], [-29, 1.08, snap + 16, GLIDE]] as const) : ([[0, 1.3, 14, ATTACK], [14, 1.12, Math.max(8, snap - 24), GLIDE]] as const)), [snap - 11, 1, 12, (x) => x ** 2.4], [snap + 3, 1.05, Math.max(14, len - snap - 14), SETTLE], [len - 10, 1, 10, SWING]],
      z: [...(opens ? [] : ([[4, 190, Math.max(10, snap - 14), GLIDE]] as const)), [snap - 11, 0, 11, (x) => x ** 2.4]],
      yaw: [...(opens ? ([[-30, -34, 1], [-29, 30, snap + 18, GLIDE]] as const) : ([[0, -26, 12, ATTACK], [8, 27, Math.max(12, snap - 18), GLIDE]] as const)), [snap - 11, 0, 12, (x) => x ** 2.4], [snap + 2, 10, Math.max(12, (len - snap) * 0.5), SETTLE], [snap + 2 + (len - snap) * 0.5, -2, Math.max(12, (len - snap) * 0.45), SETTLE]],
      pitch: [...(opens ? ([[-30, 14, 1], [-29, -11, snap + 18, GLIDE]] as const) : ([[0, 10, 12, ATTACK], [8, -10, Math.max(12, snap - 18), GLIDE]] as const)), [snap - 11, 0, 12, (x) => x ** 2.4], [snap + 2, -3, Math.max(12, len - snap - 14), SETTLE], [len - 12, 0, 12, SWING]],
      glow: [[0, 0.7, 10], [snap - 1, 1.5, 4], [snap + 4, 1, 26]],
    }),
    cues: (): Cue[] => [
      ...(opens ? [] : [{ at: 0, to: 20, sound: "whoosh", event: "the store bursts into its layers", gain: -1 } as Cue]),
      ...(opens ? [] : [{ at: 16, to: Math.max(24, snap - 8), sound: "sweep", event: "the camera flies between them", gain: -8 } as Cue]),
      { at: snap - 14, to: snap, sound: "riser", event: "they pull together", gain: -7 },
      { at: snap, sound: "impact", event: "one page", gain: -3, duck: 1.5 },
      ...lifts.map((b, i): Cue => ({ at: f(b), sound: "tick", event: "a product rises out of the page", gain: -2, pan: i === 1 || i === 2 ? 0.15 : -0.15 })),
      { at: snap + 2, to: snap + 34, sound: "sweep", event: "light runs over the store", gain: -7 },
    ],
  };
};
