import { Fragment } from "react";
import { staticFile, useCurrentFrame } from "remotion";
import { StatCard } from "@/components/dash/ui";
import { pick, useLayout } from "../core/layout";
import { Chip, PURPLE, type Tint } from "../core/ui";
import { Viewport } from "../core/viewport";
import { Camera, type Pose } from "../kit/camera";
import { go, mix, pop, SETTLE, SWING, track, type Stop } from "../kit/ease";
import { Plane3D } from "../kit/plane";
import { Headline, type Shot, type ShotProps } from "../kit/reel";
import { Flyer, Stage } from "../kit/stage";
import { beat, hit } from "../kit/time";
import { AVERAGE, DASH, OrdersPanel, ProductsPanel, ReportsPanel, SalesPanel, StoresPanel, TEAM_SIZE, TeamPanel } from "../parts/Dash";
import { SALE } from "../parts/demo";
import type { Cue } from "../Sound";

// One world with six pages of the dashboard in it. The camera whips from page to page on the beat,
// then backs away while the pages close ranks around it.
type Station = {
  at: number;
  words: readonly [string, string];
  plan?: "Pro" | "Network";
  // Where the page stands, in steps of the world's grid, and how it is turned.
  col: number;
  row: number;
  z: number;
  ry: number;
  rx: number;
  // A product that hovers over the page's corner.
  item?: string;
  View: React.FC<{ t: number }>;
};
const at = (b: number) => hit(b);
const ORDER = { in: (i: number) => at(2.8 + i * 0.35), done: (i: number) => at(4.4 + i * 0.35) };
const CARD = (i: number) => at(14 + i * 0.25);
const BAR = (i: number) => at(6.5 + i * 0.4);
const SEAT = (i: number) => at(9.8 + i * 0.35);
const SHOP = (i: number) => at(13.4 + i * 0.45);
const STATIONS: Station[] = [
  { at: 0, words: ["Run it", "all."], col: 0, row: 0, z: 0, ry: -17, rx: 7, View: ({ t }) => <SalesPanel t={t} at={at(0.25)} every={0.5} /> },
  { at: 3, words: ["Every", "order."], col: 1, row: 0.12, z: -260, ry: 15, rx: 8, item: "mvp-rank", View: ({ t }) => <OrdersPanel t={t} at={ORDER.in} done={ORDER.done} paid={SALE.total} /> },
  { at: 6.5, words: ["Every", "report."], plan: "Pro", col: 1.1, row: 1.1, z: 120, ry: -14, rx: -7, View: ({ t }) => <ReportsPanel t={t} at={BAR} /> },
  { at: 10, words: ["Every", "role."], plan: "Network", col: 2.1, row: 1.2, z: -200, ry: 16, rx: 7, View: ({ t }) => <TeamPanel t={t} at={SEAT} /> },
  { at: 13.5, words: ["Every", "store."], plan: "Network", col: 2.2, row: 2.15, z: 160, ry: -15, rx: 6, View: ({ t }) => <StoresPanel t={t} at={SHOP} count={at(13.5)} /> },
];
// The products have no stop of their own: their page joins the others on the wall.
const PAGES: Station[] = [...STATIONS, { at: 99, words: ["Every", "product."], col: 3.2, row: 2.1, z: -120, ry: 14, rx: -6, View: ({ t }) => <ProductsPanel t={t} at={CARD} /> }];
const WALL = 17;
const MOVE = 15;
const LEAD = 7;

const View: React.FC<ShotProps> = ({ tint = PURPLE }) => {
  const t = useCurrentFrame();
  const L = useLayout();
  const grid = pick(L, { x: 2300, y: 1500 }, { x: 1550, y: 2150 });
  const S = pick(L, 2.24, 2.58);
  const rest = pick(L, { x: 400, y: 24 }, { x: -35, y: 118 });
  const wall = go(t, at(WALL) - 4, 26, SWING);
  const last = STATIONS[STATIONS.length - 1];
  const centre = { x: last.col * grid.x, y: last.row * grid.y, z: last.z };
  const cols = pick(L, 3, 2);
  const place = (s: Station, i: number) => {
    const n = PAGES.length / cols;
    const slot = { x: centre.x + ((i % cols) - (cols - 1) / 2) * DASH.w * S * 1.08, y: centre.y + (Math.floor(i / cols) - (n - 1) / 2) * DASH.h * S * 1.08, z: centre.z };
    return { x: mix(s.col * grid.x, slot.x, wall), y: mix(s.row * grid.y, slot.y, wall), z: mix(s.z, slot.z, wall), ry: mix(s.ry, 0, wall), rx: mix(s.rx, 0, wall) };
  };
  const stops = (value: (s: Station) => number): Stop[] => STATIONS.slice(1).map((s) => [at(s.at) - LEAD, value(s), MOVE, SWING]);
  // It backs off a little on the way and creeps closer once it is there.
  const leap = STATIONS.slice(1).reduce((v, s) => v + go(t, at(s.at) - LEAD, 8, SETTLE) * (1 - go(t, at(s.at) + 1, 16, SETTLE)), 0);
  const now = STATIONS.reduce((n, s, i) => (t >= at(s.at) ? i : n), 0);
  const inside = go(t, at(STATIONS[now].at), 110, SETTLE);
  const lens = {
    x: track(t, STATIONS[0].col * grid.x, stops((s) => s.col * grid.x)) - rest.x * mix(1, 0.98, wall) - pick(L, 545, 0) * wall,
    y: track(t, STATIONS[0].row * grid.y, stops((s) => s.row * grid.y)) - rest.y - pick(L, 0, 540) * wall,
    z: track(t, STATIONS[0].z, stops((s) => s.z)),
    zoom: mix((1 - 0.2 * leap) * (track(t, pick(L, 1.1, 1.14), [[-6, 1, 28, SETTLE]]) + 0.05 * inside), pick(L, 0.43, 0.385) + 0.0004 * (t - at(WALL)), wall),
    yaw: mix(track(t, pick(L, -16, -24), [[-6, 5, 40, SETTLE], ...STATIONS.slice(1).map((s, i): Stop => [at(s.at) - LEAD, i % 2 ? 5 : -5, 24, SETTLE])]) + 0.27 * (t - at(STATIONS[now].at)) * (now % 2 ? -1 : 1), pick(L, 18, 12) - 0.2 * (t - at(WALL)), wall),
    pitch: mix(track(t, 10, [[-6, 1, 40, SETTLE], [at(6.5) - LEAD, 4, 24, SETTLE], [at(10) - LEAD, -2, 24, SETTLE]]), pick(L, 9, 14), wall),
    roll: mix(track(t, 5, [[-6, 0, 34, SETTLE]]), pick(L, -3, -4), wall),
  };
  return (
    <Camera lens={lens}>
      <Stage tint={tint}>
        {PAGES.map((s, i) => {
          const next = STATIONS[i + 1]?.at ?? 99;
          if (wall === 0 && (t < at(s.at) - LEAD - 1 || t > at(next) + MOVE)) return null;
          const here = t >= at(s.at) + 5 && t < at(next) - LEAD;
          const pose = place(s, i);
          const near = go(t, at(s.at) + (i ? 0 : 9), 18) * (1 - go(t, at(next) - LEAD, 8)) * (1 - wall);
          return (
            <Fragment key={s.at}>
              {near > 0 ? <Depth pose={pose} near={near} scale={S} item={s.item} name={`item${i}`} stat={!i} tint={tint} /> : null}
              <Plane3D {...pose} scale={S} w={DASH.w} h={DASH.h} crisp={3} radius={16} shadow card track={`page${i}`} fast={!here} sweep={here ? go(t, at(s.at) + 6, 30, SETTLE) : i === 0 && wall > 0.98 ? go(t, at(WALL) + 22, 26, SETTLE) : undefined} style={{ background: "#0b0a10" }}>
                <s.View t={t} />
              </Plane3D>
            </Fragment>
          );
        })}
        {STATIONS.map((s, i) => {
          const next = STATIONS[i + 1];
          const out = at(next?.at ?? WALL) - LEAD - 1;
          const stays = [STATIONS[i - 1]?.words[0] === s.words[0], next?.words[0] === s.words[0]] as const;
          const badge = s.plan ? ([STATIONS[i - 1]?.plan === s.plan, next?.plan === s.plan] as const) : undefined;
          return t >= at(s.at) && t < (stays[1] ? at(next.at) : out + 10) ? <Title key={s.at} words={s.words} from={at(s.at) - (i ? 2 : 0)} out={out} plan={s.plan} tint={tint} stays={stays} badge={badge} /> : null;
        })}
        {t >= at(WALL) ? <Title words={["One", "dashboard."]} from={at(WALL) + pick(L, 5, 12)} tint={tint} size={pick(L, 118, 142)} /> : null}
      </Stage>
    </Camera>
  );
};

// What gives a page its depth: two empty pages behind it and something small that hovers in front of its corner.
const STAT = { w: 150, h: 84 };
const STAT_CSS = ".dash-stat .font-mono{font-size:12px;letter-spacing:.02em;white-space:nowrap;color:rgb(255 255 255/.6)}.dash-stat .qs-rise{padding:14px}.dash-stat .mt-3{margin-top:4px;font-size:26px}";
const Depth: React.FC<{ pose: Required<Pick<Pose, "x" | "y" | "z" | "rx" | "ry">>; near: number; scale: number; item?: string; name: string; stat: boolean; tint: Tint }> = ({ pose, near, scale, item, name, stat, tint }) => {
  const t = useCurrentFrame();
  const L = useLayout();
  const corner = { x: pose.x + DASH.w * scale * pick(L, 0.28, 0.29), y: pose.y - DASH.h * scale * pick(L, 0.43, 0.49) + 8 * Math.sin(t * 0.09), z: pose.z + 210 };
  return (
    <>
      {[2, 1].map((n) => (
        <Plane3D key={n} {...pose} x={pose.x + 30 * n * near} y={pose.y + 26 * n * near} z={pose.z - 190 * n * near} scale={scale} w={DASH.w} h={DASH.h} radius={16} opacity={0.75 * near} style={{ background: `linear-gradient(160deg, color-mix(in srgb, ${tint.b} ${26 - n * 8}%, #0b0a10), #0b0a10 70%)`, boxShadow: `inset 0 0 0 1px rgba(255,255,255,${0.2 - n * 0.05})` }}>
          {null}
        </Plane3D>
      ))}
      {item ? <Flyer track={name} src={staticFile(`site/items/${item}.png`)} at={corner} size={92 * near} spin={2.6 * t} glow={0.4 * near} tint={tint} /> : null}
      {stat ? (
        <Plane3D {...corner} ry={-8} rx={6} scale={pick(L, 2.15, 1.9) * near} w={STAT.w} h={STAT.h} crisp={2.5} radius={14} shadow track="average" style={{ background: "#15121d" }}>
          <Viewport width={STAT.w} height={STAT.h} className="dash-stat">
            <style>{STAT_CSS}</style>
            <StatCard label="Average order" value={AVERAGE} />
          </Viewport>
        </Plane3D>
      ) : null}
    </>
  );
};

// `stays`: the first word is already there from the page before, and waits for the next one. `badge` says the same of the plan.
type Stays = readonly [before: boolean, after: boolean];
const Title: React.FC<{ words: readonly [string, string]; from: number; out?: number; plan?: string; tint?: Tint; stays?: Stays; badge?: Stays; size?: number }> = ({ words, from, out = 1e6, plan, tint, stays = [false, false], badge = [false, false], size: own }) => {
  const t = useCurrentFrame();
  const L = useLayout();
  const size = own ?? pick(L, 150, 142);
  const y = pick(L, L.H / 2 - size * 1.15, L.top);
  return (
    <>
      <Headline y={y} size={size} out={stays[1] ? undefined : out} tint={tint} lines={[[[words[0], stays[0] ? -1 : from]]]} />
      <Headline y={y + size} size={size} out={out} tint={tint} lines={[[[words[1], from + 4, "accent"]]]} />
      {plan ? (
        <div style={{ position: "absolute", zIndex: 8000, left: pick(L, L.left, L.right), top: pick(L, y + size * 2.3, L.top + 22), opacity: badge[1] ? 1 : 1 - go(t, out + 2, 5), transform: `translateX(${pick(L, 0, -100)}%) scale(${badge[0] ? 1 : pop(t, from + 3, 12)})`, transformOrigin: pick(L, "0 50%", "100% 50%") }}>
          <Chip size={pick(L, 34, 40)} tone="pro">{plan}</Chip>
        </div>
      ) : null}
    </>
  );
};

const cues: Cue[] = [
  { at: 1, sound: "sub", event: "\"Run it all.\"", gain: -6, duck: 1.5 },
  ...[0, 3, 6, 9, 12, 15].map((d, i): Cue => ({ at: at(0.25) + 3 + d, sound: "tick", event: "bars of the month rise", gain: -2 + i * 0.6, pan: -0.4 + i * 0.16 })),
  { at: at(0.25) + 23, sound: "pop", event: "total stands at $621.72", gain: -2 },
  ...STATIONS.slice(1).map((s, i): Cue => ({ at: at(s.at) - LEAD, to: at(s.at) + MOVE - LEAD + 3, sound: "whoosh", event: `camera whips to "${s.words.join(" ")}"`, pan: "camera", gain: -(i % 2) })),
  ...STATIONS.slice(1).map((s): Cue => ({ at: Math.round(beat(s.at)) + 2, sound: "thud", event: `page "${s.words.join(" ")}" stands`, gain: -6 })),
  ...[0, 1, 2, 3, 4].map((i): Cue => ({ at: ORDER.in(i) + 2, sound: "tick", event: "an order falls in", gain: -i * 0.7, pan: 0.35 - i * 0.12 })),
  ...[0, 1, 2, 3, 4].map((i): Cue => ({ at: ORDER.done(i), sound: i === 4 ? "chime" : "toggle", event: i === 4 ? "last order turns to Delivered" : "order turns to Delivered", gain: i === 4 ? -6 : -3, pan: 0.2 })),
  ...[0, 1, 2, 3].map((i): Cue => ({ at: BAR(i), to: BAR(i) + 12, sound: "sweep", event: "report bar runs out", gain: -1 - i, pan: 0.1 + i * 0.1 })),
  ...Array.from({ length: TEAM_SIZE }, (_, i): Cue => ({ at: SEAT(i) + 2, sound: "tick", event: "a teammate takes their seat", gain: -1, pan: i % 2 ? 0.3 : -0.3 })),
  ...[0, 1, 2].map((i): Cue => ({ at: SHOP(i) + 3, sound: "pop", event: "a store joins the overview", gain: -3, pan: [-0.2, 0, 0.2][i] })),
  { at: at(WALL) - 4, to: at(WALL) + 22, sound: "whoosh", event: "camera backs away, the pages close ranks", pan: "camera", gain: 2 },
  { at: Math.round(beat(WALL + 0.75)), sound: "impact", event: "\"One dashboard.\"", gain: -8, duck: 2 },
  { at: at(WALL) + 22, to: at(WALL) + 48, sound: "sweep", event: "light runs over the first page", gain: -2 },
];

// 21 beats.
export const DASHBOARD: Shot[] = [{ id: "dashboard", at: 0, join: "right", View, cues }];
