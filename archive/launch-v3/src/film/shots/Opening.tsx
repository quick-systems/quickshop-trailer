import { useMemo } from "react";
import { AbsoluteFill, staticFile, useCurrentFrame } from "remotion";
import { useLayout } from "../core/layout";
import { Storefront } from "../core/store";
import { Viewport } from "../core/viewport";
import { ChatBox, ConsoleBox, ServerLine } from "../island/chat";
import { anchorsOf } from "../island/view";
import { MEADOW } from "../island/voxel";
import { useTrack } from "../kit/blur";
import { Camera, useCamera, type Lens } from "../kit/camera";
import { clamp01, come, decay, go, leave, mix, pop, RELEASE, SETTLE, SWING, track } from "../kit/ease";
import { useMarks } from "../kit/marks";
import { onPlane, Plane3D } from "../kit/plane";
import { Cursor3D, flip, Flyer, Impact, Island3D, pressed, shake, Stage, useIslandPose, type IslandPose } from "../kit/stage";
import { KineticText, type Word } from "../kit/text";
import { beat, hit } from "../kit/time";
import type { Cue } from "../Sound";
import { Film } from "../state";

// Twenty beats: type the camera dives through, an island that flips into a store,
// a purchase whose diamond is the next shot's delivery. Beat 16 is the drop.

const GAP = 2300;
const WORDS: { lines: Word[][]; size: number; tilt: number }[] = [
  { lines: [[["Your", -1]], [["server", -1]]], size: 292, tilt: 0 },
  { lines: [[["deserves", -1]]], size: 212, tilt: 7 },
  { lines: [[["a real", -1]]], size: 330, tilt: -7 },
  { lines: [[["store.", -1, "accent"]]], size: 322, tilt: 0 },
];
const ISLE = -4 * GAP;
const GOAL = ISLE - 4200;
const DROP = Math.round(beat(16));
const CLICK = Math.round(beat(13));
const MACRO = hit(11.5);
const PAID = Math.round(beat(14));
const LANDS = "lp user Steve parent add mvp";
// Typed word by word: letters run, spaces take a breath.
const TYPED = [...LANDS].reduce<number[]>((at, c, i) => [...at, i ? at[i - 1] + (LANDS[i - 1] === " " ? 1.05 : 0.3 + 0.1 * ((i * 7) % 3)) : CLICK + 11], []).map(Math.round);
const ENTER = Math.round(TYPED[TYPED.length - 1]) + 2;

const PAGE = { w: 390, h: 860 };
const X = -35;

const STORE_CSS = `.shot-store .qs-store.qs-store.qs-store>.qs-layer .qs-fab{display:none!important}`;

const lensAt = (t: number, focus: { x: number; y: number; z: number }): Lens => {
  const near = go(t, MACRO, 18, SETTLE) * (1 - go(t, CLICK + 4, 18, SWING));
  const s = shake(t, DROP, 20);
  const z = track(t, 0, [
    [hit(1), -GAP, 13],
    [hit(2), -GAP * 2, 13],
    [hit(3), -GAP * 3, 13],
    [hit(4), ISLE, 18],
    [DROP - 13, GOAL, 13, SWING],
  ]);
  const base = track(t, 0.84, [[-3, 1, 16], [hit(4), 1.02, 20], [hit(8), 1, 16], [DROP - 2, 1.12, 12], [DROP + 10, 1.02, 60, SETTLE]]) + 0.0005 * t;
  return {
    x: mix(0, focus.x, near) + s.x,
    y: mix(0, focus.y - 30, near) + s.y,
    z: mix(z, focus.z, near),
    zoom: mix(base, 1.3, near),
    yaw: track(t, -7, [[-3, 3, 30, SETTLE], [hit(1), -5, 26], [hit(2), 5, 26], [hit(3), -3, 26], [hit(4), 16, 50], [hit(8), 7, 20], [MACRO, 21, 30, SETTLE], [hit(13) + 5, -9, 26, SWING], [DROP - 8, -26, 12, SWING], [DROP + 2, 6, 90, SETTLE]]) + 0.03 * t,
    pitch: track(t, 4, [[hit(1), -3, 26], [hit(3), 2, 26], [hit(4), 5, 40], [hit(8), 0, 20], [MACRO, 8, 30, SETTLE], [hit(13) + 5, 2, 24, SWING], [DROP - 4, 6, 16]]),
    roll: track(t, -4, [[-3, 0, 24], [hit(1), 2, 20], [hit(2), -2, 20], [hit(3), 0, 20], [MACRO, -4, 26, SETTLE], [hit(13) + 5, 0, 24, SWING]]),
  };
};

const useStore = () => {
  const t = useCurrentFrame();
  const on = t >= hit(8) - 8;
  const { ref, marks } = useMarks(on, {
    vip: (r) => r.querySelectorAll(".qs-card")[0],
    mvp: (r) => r.querySelectorAll(".qs-card")[1],
    art: (r) => r.querySelectorAll(".qs-card")[1]?.querySelector(".qs-card-media img"),
    buy: (r) => r.querySelectorAll(".qs-card")[1]?.querySelector(".qs-buy"),
    tabs: (r) => r.querySelector(".qs-tabs"),
  });
  const mid = (b: { y: number; h: number }) => Math.max(0, b.y + b.h / 2 - PAGE.h * 0.4);
  const scroll = track(t, 0, [[hit(9) - 4, Math.max(0, marks.tabs.y - 190), 22, SETTLE], [hit(10) - 2, mid(marks.vip), 20, SETTLE], [MACRO - 10, mid(marks.mvp), 24, SETTLE]]);
  return { ref, marks, scroll, on };
};

const View: React.FC = () => {
  const t = useCurrentFrame();
  const store = useStore();

  // The island turns on its edge and comes round as the store.
  const f = flip(t, hit(8) + 1, 15);
  const away = go(t, CLICK + 2, 8, RELEASE);
  const page = {
    x: X - 2700 * away,
    y: mix(330, 660, clamp01(f.p * 2 - 1)),
    z: ISLE,
    ry: (f.second ? f.back : -90) - 13 - 40 * away,
    rx: 7,
    rz: 1.5,
    scale: mix(1.7, 2.3, go(t, hit(8), 16)),
  };
  const rest = { ...page, x: X, y: 660, ry: -13, scale: 2.3 };
  const on = (pose: typeof page, b: { x: number; y: number; w: number; h: number }, u = 0.5, v = 0.5) => onPlane(pose, PAGE.w, PAGE.h, b.x + b.w * u, b.y + b.h * v - store.scroll);
  const { mvp, art, buy } = store.marks;
  const focus = on(rest, mvp, 0.5, 0.66);

  return (
    <Camera lens={lensAt(t, focus)}>
      <Stage glow={mix(1, 0.7, away) + 0.6 * decay(t, DROP, 40) + (t >= DROP ? 0.3 : 0)}>
        <FirstIsland f={f} />
        <Type />
        {store.on && away < 1 ? <Page store={store} page={page} visible={f.second} /> : null}
        <Diamond from={on(rest, art)} size={(art.w * 2.3) / 2} />
        <Goal />
        <Cursor3D from={Math.round(beat(11.6))} to={CLICK + 9} clicks={[CLICK]} travel={14} stops={[{ at: 0, ...on(rest, buy, 1.05, 5) }, { at: CLICK - 5, ...on(rest, buy, 0.7, 0.6) }]} />
        <Copy />
      </Stage>
    </Camera>
  );
};

const Type: React.FC = () => {
  const t = useCurrentFrame();
  return (
    <>
      {WORDS.map((w, i) => {
        if ((i && t < hit(i)) || t > hit(i + 1) + 7) return null;
        return (
          <Plane3D key={i} x={X} y={-430} z={-GAP * i} ry={w.tilt} w={1000} h={w.lines.length * w.size} track={`word${i}`}>
            <KineticText lines={w.lines} size={w.size} align="center" leading={0.98} />
          </Plane3D>
        );
      })}
    </>
  );
};

const FirstIsland: React.FC<{ f: ReturnType<typeof flip> }> = ({ f }) => {
  const t = useCurrentFrame();
  const { lens } = useCamera();
  if (!f.first) return null;
  // While the words fly past, the island keeps ahead of the lens and closes in with every beat.
  const ahead = track(t, 560, [[hit(1), 480, 13], [hit(2), 380, 13], [hit(3), 260, 13], [hit(4), 0, 18]]);
  const at: IslandPose = { x: 0, y: track(t, 600, [[hit(4), 290, 24]]), z: Math.max(ISLE, lens.z - ahead), size: 1.92, yaw: track(t, -64, [[-3, -44, 26], [hit(1), -26, 24], [hit(2), -8, 24], [hit(3), 6, 24], [hit(4), 24, 44], [hit(7), 70, 30, SWING]]), pitch: track(t, 30, [[hit(4), 20, 40]]) };
  return <Island3D at={at} track="island" light={0.75} turn={f.out} tag={t < hit(4) ? undefined : { name: "Steve", size: 42 }} />;
};

const Page: React.FC<{ store: ReturnType<typeof useStore>; page: Parameters<typeof onPlane>[0]; visible: boolean }> = ({ store, page, visible }) => {
  const t = useCurrentFrame();
  const tracked = useTrack();
  const added = t >= CLICK;
  const settled = t > hit(8) + 10 && t < CLICK + 2;
  const state = useMemo(() => ({ "StorefrontProducts.cart": added ? { prod_mvp: 1 } : {} }), [added]);
  const press = 1 - 0.07 * pressed(t, CLICK);
  return (
    <div style={{ opacity: visible ? undefined : 0 }}>
      <style>{`${STORE_CSS}.shot-store .qs-card:nth-child(2) .qs-buy{scale:${press}}${t > CLICK + 2 ? ".shot-store .qs-card:nth-child(2) .qs-card-media img{opacity:0}" : ""}`}</style>
      <div {...tracked("scroll", 540, -store.scroll * 2.3, 1)} />
      <Plane3D {...page} track="page" card fast={!settled} w={PAGE.w} h={PAGE.h} crisp={3} radius={26} shadow sweep={go(t, hit(8) + 3, 30, SETTLE)}>
        <Viewport width={PAGE.w} height={PAGE.h} scroll={store.scroll} style={{ borderRadius: 26 }}>
          <div ref={store.ref} className="shot-store">
            <Film state={state}>
              <Storefront theme="aurora" hide={HIDE} />
            </Film>
          </div>
        </Viewport>
      </Plane3D>
    </div>
  );
};
const HIDE: ("motd" | "buyers")[] = ["motd"];

const GOAL_POSE = (t: number): IslandPose => ({ x: X, y: 330, z: GOAL, size: 1.76, yaw: -30 + 0.35 * (t - DROP) + 34 * go(t, DROP - 12, 44), pitch: 19 });

const Diamond: React.FC<{ from: { x: number; y: number; z: number }; size: number }> = ({ from, size }) => {
  const t = useCurrentFrame();
  const goal = GOAL_POSE(t);
  const { pose } = useIslandPose(goal);
  const { feet } = anchorsOf(pose, MEADOW);
  const chest = { x: goal.x + (feet.x * goal.size) / pose.s, y: goal.y + ((feet.y - 110) * goal.size) / pose.s, z: GOAL };
  const { lens } = useCamera();
  if (t < CLICK + 2 || t >= DROP) return null;
  const up = go(t, CLICK + 2, 22, SWING);
  const dive = go(t, DROP - 13, 13, RELEASE);
  const hang = { x: X, y: -70 + 14 * Math.sin((t - CLICK) * 0.12), z: ISLE + 250 };
  const a = { x: mix(from.x, hang.x, up) + 190 * Math.sin(Math.PI * up), y: mix(from.y, hang.y, up) - 40 * Math.sin(Math.PI * up), z: mix(from.z, hang.z, up) };
  const at = { x: mix(a.x, chest.x, dive), y: mix(a.y, chest.y, dive) - 260 * Math.sin(Math.PI * dive), z: t < DROP - 13 ? a.z : lens.z + mix(250, 0, dive) };
  return <Flyer track="diamond" src={staticFile("site/items/mvp-rank.png")} at={at} size={mix(mix(size, 700, up), 230, dive)} spin={-360 * up + 34 * Math.sin((t - CLICK) * 0.09) + 360 * dive} glow={0.55 * up} over={1500} />;
};

const Goal: React.FC = () => {
  const t = useCurrentFrame();
  const at = GOAL_POSE(t);
  const { pose } = useIslandPose(at);
  const { feet } = anchorsOf(pose, MEADOW);
  if (t < DROP - 13) return null;
  const y = at.y + (feet.y * at.size) / pose.s;
  const x = at.x + (feet.x * at.size) / pose.s;
  const beacon = t < DROP ? 0 : 0.62 + 0.55 * decay(t, DROP, 26);
  const ranked = t >= DROP;
  return (
    <>
      <Island3D at={at} track="goal" spec={MEADOW} beacon={beacon} reach={400 + 1700 * decay(t, DROP, 15)} light={ranked ? 1 : 0.55} tag={{ name: "Steve", rank: ranked ? "MVP" : undefined, size: 46, pop: ranked ? 0.6 + 0.4 * pop(t, DROP, 18) : 1 }} />
      <Impact at={DROP} x={x} y={y} z={GOAL} size={420} over={-1} flat={71} />
    </>
  );
};

// Type and panels that stay with the frame instead of the world.
const Copy: React.FC = () => {
  const t = useCurrentFrame();
  const L = useLayout();
  const shown = TYPED.filter((at) => at <= t).length;
  const con = come(t, CLICK + 9, 9);
  const conOut = leave(t, DROP - 11, 8);
  const chat = pop(t, hit(18), 18);
  return (
    <AbsoluteFill style={{ zIndex: 8000 }}>
      {t > hit(4) && t < hit(8.4) ? <KineticText style={{ position: "absolute", left: L.left, top: L.top }} size={92} out={hit(7)} lines={[[["Your", beat(4.3)], ["server", beat(4.5)], ["deserves", beat(4.7)]], [["a", beat(5)], ["real", beat(5.1)], ["store.", beat(5.3), "accent"]]]} /> : null}
      {t > hit(8) && t < hit(12) ? <KineticText style={{ position: "absolute", left: L.left, top: L.top }} size={124} leading={1} out={MACRO - 8} lines={[[["A", hit(8) + 1], ["webstore", hit(8) + 2]], [["for", hit(8) + 4], ["Minecraft.", hit(8) + 5, "accent"]]]} /> : null}
      {t >= PAID - 2 && t < DROP ? <KineticText style={{ position: "absolute", left: L.left, top: L.top - 8 }} mode="slam" out={DROP - 11} size={188} leading={0.98} lines={[[["Paid.", PAID - 2, "accent"]]]} /> : null}
      {con > 0 && conOut < 1 ? (
        <div data-card="console" style={{ position: "absolute", left: L.left, top: 1190, opacity: con * clamp01(3 - 3 * conOut), transform: `translateY(${(1 - con) * 120 + conOut * 620}px)` }}>
          <ConsoleBox w={236} scale={L.w / 236} rows={[{ text: LANDS, shown, done: go(t, ENTER, 5) }]} />
        </div>
      ) : null}
      {t >= DROP - 1 ? (
        <KineticText style={{ position: "absolute", left: L.left, top: L.top - 8 }} mode="slam" size={188} leading={0.98} lines={[[["Delivered.", DROP - 1]], [["In", hit(17)], ["game.", hit(17) + 3, "accent"]]]} />
      ) : null}
      {t >= hit(18) ? (
        <div data-card="chat" style={{ position: "absolute", left: L.left, top: 1330, opacity: clamp01(chat * 2), transform: `scale(${0.7 + 0.3 * chat})`, transformOrigin: "50% 100%" }}>
          <ChatBox w={262} scale={L.w / 262}>
            <ServerLine player="Steve" product="MVP rank" />
          </ChatBox>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

// Every sound of the film and the event it belongs to.
const cues: Cue[] = [
  { at: 0, sound: "impact", event: "\"Your server\" fills the frame", gain: -5, duck: 2 },
  ...[1, 2, 3].flatMap((k): Cue[] => [
    { at: hit(k) - 3, to: hit(k) + 11, sound: "whoosh", event: `camera dives through word ${k}`, pan: "camera", gain: -1 },
    { at: Math.round(beat(k)), sound: "thud", event: `word ${k + 1} lands`, gain: -2, pan: [0, -0.15, 0.15][k - 1] },
  ]),
  { at: hit(4) - 3, to: hit(4) + 20, sound: "whoosh", event: "camera pulls up at the island", pan: "camera" },
  { at: Math.round(beat(4)), sound: "sub", event: "island in place", gain: -5, duck: 2 },
  { at: Math.round(beat(6.2)), to: Math.round(beat(8)), sound: "swell", event: "island winds up for its turn", gain: -4, pan: "island" },
  { at: hit(8) - 7, to: hit(8) + 9, sound: "whoosh", event: "island flips into the store", pan: "camera", gain: 2 },
  { at: Math.round(beat(8)), sound: "impact", event: "store stands", gain: -4, duck: 3 },
  { at: hit(8) + 3, to: hit(8) + 33, sound: "sweep", event: "light runs over the store" },
  ...[9, 10].flatMap((k): Cue[] => [
    { at: hit(k) - 4, to: hit(k) + 16, sound: "whoosh", event: "store scrolls", pan: "scroll", gain: -2 },
    ...[1, 3, 6].map((d, i): Cue => ({ at: hit(k) + d, sound: "tick", event: "rows pass", gain: -3 * i, pan: 0.2 })),
  ]),
  { at: MACRO - 2, to: MACRO + 20, sound: "whoosh", event: "camera leans in on the MVP rank", pan: "camera" },
  { at: CLICK, sound: "click", event: "Add to cart is pressed", pan: 0.15 },
  { at: CLICK + 2, sound: "pop", event: "counter turns to 1", gain: -3, pan: 0.1 },
  { at: CLICK + 2, to: CLICK + 13, sound: "whoosh", event: "store is swept off to the left", pan: "page" },
  { at: PAID, sound: "chime", event: "\"Paid.\"", duck: 2 },
  { at: PAID, sound: "thud", event: "\"Paid.\" lands", gain: -5 },
  // One key per word.
  ...TYPED.flatMap((at, i): Cue[] => (i === 0 || LANDS[i - 1] === " " ? [{ at, sound: "key", event: `types "${LANDS.slice(i).split(" ")[0]}"`, gain: -5, pan: 0.22 * Math.sin(i * 2.4) }] : [])),
  { at: ENTER, sound: "enter", event: "command is sent", pan: 0.2 },
  { at: Math.round(beat(14.1)), to: DROP, sound: "riser", event: "tension before the drop", duck: 1.5 },
  { at: DROP - 20, to: DROP, sound: "swell", event: "diamond is drawn to Steve", pan: "diamond" },
  { at: DROP - 13, to: DROP + 3, sound: "whoosh", event: "camera dives after the diamond", pan: "camera", gain: 2 },
  { at: DROP, sound: "impact", event: "diamond hits Steve, \"Delivered.\"", gain: 0.5, duck: 4 },
  { at: DROP, to: DROP + 60, sound: "beam", event: "beacon stands over the island" },
  { at: DROP + 3, sound: "rankup", event: "[MVP] tag opens", duck: 2 },
  { at: Math.round(beat(17)), sound: "thud", event: "\"In game.\" lands", gain: -3, duck: 1.5 },
  { at: Math.round(beat(18)), sound: "pop", gain: 3, event: "chat line opens", pan: -0.1 },
];

export const Opening = { View, cues };
