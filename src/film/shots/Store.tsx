import { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import { pick, useLayout } from "../core/layout";
import { Camera } from "../kit/camera";
import { decay, go, mix, pop, SETTLE, SWING, track } from "../kit/ease";
import { Headline, type Shot, type ShotProps } from "../kit/reel";
import { Cursor3D, pressed, Stage } from "../kit/stage";
import type { Word } from "../kit/text";
import { beat, hit } from "../kit/time";
import { LiveStore, spotOn, useStoreMarks, type PageSize } from "../parts/LiveStore";
import type { Cue } from "../Sound";
import { openLens, openPage, openPose } from "./World";

const X = -35;

// ---------- The store the island turned into, scrolled from the top to the products ----------

const FROM = Math.round(beat(14));
const Tour: React.FC<ShotProps> = ({ tint, len }) => {
  const t = useCurrentFrame();
  const L = useLayout();
  const { ref, marks } = useStoreMarks();
  const page = openPage(L);
  const pose = openPose(L, t + FROM);
  const scroll = track(t, 0, [[hit(1.4) - 4, Math.max(0, marks.tabs.y - 30), 22, SETTLE], [hit(3) - 4, Math.max(0, marks.card3.y - pick(L, 330, 330)), 22, SETTLE]]);
  // The picture leans in on the prices before the next shot takes over.
  const lean = go(t, hit(4) - 2, 30, SWING);
  const base = openLens(L, t + FROM);
  const focus = spotOn(pose, page, marks.card1, scroll, 0.4, 0.8);
  const lens = { ...base, x: mix(0, focus.x, lean * 0.5), y: mix(0, focus.y, lean * 0.6), z: mix(base.z, focus.z, lean), zoom: base.zoom * mix(1, 1.5, lean) };
  return (
    <Camera lens={lens}>
      <Stage tint={tint}>
        <LiveStore name="page" page={page} inner={ref} {...pose} scroll={scroll} fast={t < 0 || t > len - 6} sweep={go(t, hit(2.6), 34, SETTLE)} />
        <Headline lines={[[["A", 0], ["webstore", 1]], [["for", hit(0.75)], ["Minecraft.", hit(0.75) + 2, "accent"]]]} out={hit(4) - 4} tint={tint} size={pick(L, 112, 124)} />
      </Stage>
    </Camera>
  );
};
const tourCues: Cue[] = [
  ...[1.4, 3].flatMap((k): Cue[] => [
    { at: hit(k) - 4, to: hit(k) + 16, sound: "whoosh", event: "store scrolls", pan: "page-scroll", gain: -2 },
    ...[1, 4, 8].map((d, i): Cue => ({ at: hit(k) + d, sound: "tick", event: "rows pass", gain: -3 * i, pan: 0.2 })),
  ]),
  { at: hit(2.6), to: hit(2.6) + 34, sound: "sweep", event: "light runs over the store", gain: -2 },
  { at: hit(4) - 2, to: hit(4) + 20, sound: "whoosh", event: "camera leans in on the prices", pan: "camera", gain: -2 },
];

// ---------- Search, sort, filter ----------

const QUERY = "key";
const KEYS = [hit(0.8), hit(0.8) + 4, hit(0.8) + 8];
const SORT = Math.round(beat(2));
const FILTER = Math.round(beat(3.5));
const CHANGES = [KEYS[2], SORT, FILTER];
const FIND: PageSize = { w: 620, h: 690 };

// Cards that come up after a change: one after another, from below, turning upright.
const dealt = (t: number, at: number, first: string) =>
  t < at || t > at + 24 ? "" : [1, 2, 3, 4, 5, 6].map((n) => ((p) => `${first} .qs-card:nth-child(${n}){opacity:${Math.min(1, p * 1.6)};transform:perspective(900px) translateY(${(1 - p) * 120}px) rotateX(${(1 - p) * -38}deg);transform-origin:50% 0}`)(go(t, at + (n - 1) * 2, 14))).join("");

const Find: React.FC<ShotProps> = ({ tint, len }) => {
  const t = useCurrentFrame();
  const L = useLayout();
  const { ref, marks } = useStoreMarks();
  const typed = KEYS.filter((at) => t >= at).length;
  const stage = t >= FILTER ? 3 : t >= SORT ? 2 : typed;
  const state = useMemo(
    () => ({ "StorefrontProducts.query": t < SORT ? QUERY.slice(0, typed) : "", "StorefrontProducts.sort": t >= SORT ? "priceAsc" : "featured", "StorefrontProducts.mode": t >= FILTER ? "cat_ranks" : null }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [stage, typed, t >= SORT, t >= FILTER],
  );
  const change = CHANGES.filter((at) => t >= at).pop() ?? -99;
  const hits = CHANGES.reduce((v, at) => v + decay(t, at, 10), 0);
  const pose = { x: pick(L, 372, X), y: pick(L, 10, 255), z: -26 * hits, ry: pick(L, -24, 15) + pick(L, 14, -22) * go(t, hit(0), 70, SETTLE), rx: 7 - 3 * hits, rz: pick(L, 1.5, -1.5), scale: pick(L, 1.22, 1.5) };
  const scroll = Math.max(0, marks.search.y - 26);
  const at = (b: typeof marks.search, u: number, v: number) => spotOn({ ...pose, z: 0 }, FIND, b, scroll, u, v);
  const lens = {
    x: pick(L, 40, 0) * go(t, hit(1.8), 30, SETTLE),
    y: track(t, pick(L, -40, 30), [[hit(1), 0, 30, SETTLE], [hit(3), pick(L, 30, 50), 36, SETTLE]]),
    zoom: track(t, 1.1, [[-4, 1.02, 26], [hit(1.8), 1.07, 26, SETTLE], [hit(3.5), 1, 30, SETTLE]]) + 0.0006 * t,
    yaw: 0.05 * t,
    pitch: track(t, -5, [[-4, 2, 30, SETTLE], [hit(3), 5, 40, SETTLE]]),
    roll: track(t, 2, [[-4, 0, 30, SETTLE], [hit(2), -1.5, 40, SETTLE]]),
  };
  const css = `${dealt(t, change, ".live-find")}
.live-find .qs-search{border-color:color-mix(in srgb, var(--qs-accent, #34d399) ${t < SORT - 6 ? 90 : 0}%, transparent)!important;scale:${1 + 0.02 * decay(t, KEYS[2], 10)}}
.live-find .qs-sort-select{scale:${1 - 0.06 * pressed(t, SORT)}}
.live-find .qs-tab:nth-child(2){scale:${1 - 0.08 * pressed(t, FILTER)}}`;
  return (
    <Camera lens={lens}>
      <Stage tint={tint}>
        <LiveStore name="find" page={FIND} inner={ref} {...pose} state={state} scroll={scroll} css={css} fast={t < 8 || t > len - 7} />
        <Cursor3D from={hit(1.3)} to={FILTER + 14} travel={13} clicks={[SORT, FILTER]} stops={[{ at: 0, ...at(marks.sort, 1.1, 9) }, { at: SORT - 3, ...at(marks.sort, 0.6, 0.6) }, { at: FILTER - 3, ...at(marks.tab1, 0.7, 0.7) }]} />
        <Headline lines={pick(L, FIND_WIDE, FIND_TALL)} tint={tint} size={pick(L, 138, 124)} />
      </Stage>
    </Camera>
  );
};
const FIND_WIDE: Word[][] = [[["Search.", 1]], [["Sort.", hit(2)]], [["Filter.", hit(3.5), "accent"]]];
const FIND_TALL: Word[][] = [[["Search.", 1], ["Sort.", hit(2)]], [["Filter.", hit(3.5), "accent"]]];
const findCues: Cue[] = [
  ...KEYS.map((at, i): Cue => ({ at, sound: "key", event: `types "${QUERY[i]}" into the search`, gain: -3, pan: -0.1 + 0.08 * i })),
  { at: KEYS[2] + 2, sound: "pop", event: "two keys are found", gain: -5 },
  { at: SORT, sound: "click", event: "sort by price", pan: 0.25 },
  ...[2, 4, 6, 8].map((d, i): Cue => ({ at: SORT + d, sound: "tick", event: "cards are dealt again", gain: -2 - i, pan: 0.15 - 0.1 * i })),
  { at: FILTER, sound: "click", event: "category Ranks is picked", pan: -0.1 },
  { at: FILTER + 2, sound: "thud", event: "only ranks stay", gain: -9 },
];

// ---------- Players online, copy IP, top buyers ----------

const NET: PageSize = { w: 480, h: 84 };
const TOP: PageSize = { w: 420, h: 356 };
const COPY = Math.round(beat(2));
const alone = (name: string, keep: string) => `
.live-${name} .qs-store{min-height:0!important;padding:0!important}
.live-${name} .qs-layer,.live-${name} .qs-hero-art{display:none!important}
.live-${name} .qs-wrap{max-width:none!important;padding:0 16px!important;margin:0!important}
${keep}`;
const NET_CSS = alone("net", ".live-net .qs-section,.live-net .qs-brand>*:not(.qs-net){display:none!important}.live-net .qs-header{padding:0!important;margin:0!important}.live-net .qs-net{margin:0!important;height:84px;align-items:center;flex-wrap:nowrap!important}.live-net .qs-net *{white-space:nowrap!important}");
const TOP_CSS = alone("top", ".live-top .qs-header,.live-top .qs-section:not(.qs-section-topBuyers){display:none!important}.live-top .qs-section{padding:20px 0!important;margin:0!important}");

const People: React.FC<ShotProps> = ({ tint, len }) => {
  const t = useCurrentFrame();
  const L = useLayout();
  const { ref, marks } = useStoreMarks();
  const online = Math.round(track(t, 97, [[-4, 128, 44, SETTLE]]));
  const copied = t >= COPY;
  const state = useMemo(() => ({ "StorefrontNetwork.online": online, "StorefrontNetwork.copied": copied }), [online, copied]);
  const net = { x: pick(L, 360, X), y: pick(L, -330, -165), z: 120, ry: pick(L, -14, 9) + 6 * Math.sin(t * 0.05), rx: 6, scale: pick(L, 1.6, 1.62) * (0.7 + 0.3 * pop(t, -6, 18)) };
  const top = { x: pick(L, 390, X), y: pick(L, 148, 345), z: -80, ry: pick(L, -22, 16) + pick(L, 12, -20) * go(t, hit(0), 60, SETTLE), rx: 8, rz: 1, scale: pick(L, 1.72, 2.1) };
  const lens = {
    zoom: track(t, 0.9, [[-6, 1, 26], [hit(2.2), 1.06, 34, SETTLE]]) + 0.0006 * t,
    yaw: track(t, 9, [[-6, 0, 34, SETTLE], [hit(2.2), -5, 40, SETTLE]]),
    pitch: track(t, 7, [[-6, 2, 34, SETTLE], [hit(2), -2, 44, SETTLE]]),
  };
  // The first three, large enough to read.
  const first = 3;
  const row = (n: number) => go(t, hit(0.4) + (first - n) * 6, 16);
  const css = `${TOP_CSS}${[1, 2, 3, 4, 5].map((n) => n > first ? `.live-top .qs-top-card:nth-child(${n}){display:none!important}` : `.live-top .qs-top-card:nth-child(${n}){opacity:${Math.min(1, row(n) * 1.5)};transform:translateX(${(1 - row(n)) * 260}px) scale(${1 + (n === 1 ? 0.05 * decay(t, hit(2.2) + 4, 16) : 0)})}`).join("")}`;
  const mark = spotOn(net, NET, marks.copy, 0, 0.6, 0.6);
  return (
    <Camera lens={lens}>
      <Stage tint={tint}>
        <LiveStore name="top" page={TOP} {...top} css={css} fast={t < 8 || t > len - 7} sweep={go(t, hit(2.2), 30, SETTLE)} />
        <LiveStore name="net" page={NET} inner={ref} {...net} radius={26} state={state} css={`${NET_CSS}.live-net .qs-ip{scale:${1 - 0.06 * pressed(t, COPY)}}`} fast={t < 8 || t > len - 7} />
        <Cursor3D from={hit(1)} to={COPY + 16} travel={13} clicks={[COPY]} stops={[{ at: 0, x: mark.x + 160, y: mark.y + 420, z: mark.z }, { at: COPY - 3, ...mark }]} />
        <Headline lines={[[["Players", 1], ["online.", 3]], [["Top", hit(1.5)], ["buyers.", hit(1.5) + 2, "accent"]]]} tint={tint} size={pick(L, 112, 124)} />
      </Stage>
    </Camera>
  );
};
const peopleCues: Cue[] = [
  ...[2, 7, 12, 18, 25].map((at, i): Cue => ({ at, sound: "tick", event: "players join", gain: -3 - i, pan: 0.2 })),
  ...[2, 8, 14].map((d, i): Cue => ({ at: hit(0.4) + d, sound: "pop", event: `buyer ${3 - i} slides in`, gain: -8 + 2 * i, pan: 0.3 - 0.1 * i })),
  { at: COPY, sound: "click", event: "Copy IP is pressed", pan: 0.3 },
  { at: COPY + 2, sound: "toggle", event: "\"Copied!\"", gain: -4, pan: 0.3 },
];

// ---------- The same store on a desk and in a hand ----------

const DESK: PageSize = { w: 1120, h: 700 };
const HAND: PageSize = { w: 390, h: 800 };
const PHONE = hit(1);
const Screens: React.FC<ShotProps> = ({ tint, len }) => {
  const t = useCurrentFrame();
  const L = useLayout();
  const desk = useStoreMarks();
  const hand = useStoreMarks();
  const p = go(t, PHONE - 4, 20);
  const down = [[hit(1.8) - 3, 1, 24, SETTLE]] as const;
  const s = track(t, 0, down);
  const lens = {
    zoom: track(t, 1.5, [[-7, 1.02, 30], [hit(2), 0.97, 50, SETTLE]]) + 0.0005 * t,
    yaw: track(t, -16, [[-7, -4, 36, SETTLE], [hit(1.6), 9, 60, SETTLE]]),
    pitch: track(t, 9, [[-7, 3, 36, SETTLE], [hit(2), 0, 50, SETTLE]]),
  };
  const out = t < 8 || t > len - 7;
  return (
    <Camera lens={lens}>
      <Stage tint={tint}>
        <LiveStore name="desk" page={DESK} inner={desk.ref} x={pick(L, 330, -20)} y={pick(L, -40, -5)} z={-160} ry={pick(L, -18, 15)} rx={5} scale={pick(L, 0.82, 0.86)} scroll={s * Math.max(0, desk.marks.tabs.y - 40)} fast={out} />
        <LiveStore name="hand" page={HAND} inner={hand.ref} x={pick(L, 575, 175)} y={pick(L, 48, 265) + (1 - p) * 900} z={220} ry={pick(L, -14, -13) - 60 * (1 - p)} rx={5} rz={2 * p + 10 * (1 - p)} scale={pick(L, 0.72, 1.02)} radius={42} scroll={s * Math.max(0, hand.marks.tabs.y - 70)} fast={out || p < 0.97} sweep={go(t, PHONE + 8, 30, SETTLE)} />
        <Headline lines={[[["On", 1], ["every", 3]], [["screen.", hit(1), "accent"]]]} tint={tint} size={pick(L, 138, 150)} />
      </Stage>
    </Camera>
  );
};
const screenCues: Cue[] = [
  { at: PHONE - 4, to: PHONE + 12, sound: "whoosh", event: "phone swings in", pan: "hand" },
  { at: PHONE + 2, sound: "thud", event: "phone stands in front of the desktop", gain: -5, pan: 0.25 },
  { at: hit(1.8) - 3, to: hit(1.8) + 19, sound: "whoosh", event: "both pages scroll", pan: "hand-scroll", gain: -4 },
  ...[3, 7, 12].map((d, i): Cue => ({ at: hit(1.8) + d, sound: "tick", event: "rows pass", gain: -2 - 2 * i, pan: 0.2 })),
];

export const STORE: Shot[] = [
  { id: "store", at: 0, View: Tour, cues: tourCues },
  { id: "find", at: 5, join: "in", View: Find, cues: findCues },
  { id: "people", at: 10, join: "left", View: People, cues: peopleCues },
  { id: "screens", at: 14, join: "up", View: Screens, cues: screenCues },
];
