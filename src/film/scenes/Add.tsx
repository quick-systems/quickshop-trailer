import { Img } from "remotion";
import { fill, heroOf } from "../core/hero";
import { pick, useLayout, type Layout } from "../core/layout";
import { useCamera, type Pose } from "../kit/camera";
import { clamp01, go, mix, SETTLE, SWING, track } from "../kit/ease";
import { Edge, facing } from "../kit/plane";
import { Cursor3D, pressed, Shade } from "../kit/stage";
import { addPose, mixPose, Surface, type Face } from "../kit/surface";
import type { Scene, SceneProps } from "../kit/world";
import { EMERALD } from "../parts/emerald";
import { FIELD, fieldsFace } from "../parts/Form";
import { CARD, cardFace, miniFace, type Item } from "../parts/StorePage";
import type { Cue } from "../Sound";
import { spotOn } from "./Buy";
import { f, nudge, restOf, Says, swing, useT, type Say } from "./common";
import { pageOf, slotOf, storeOf } from "./Store";

// The owner adds a rank. The lens goes from field to field while they are filled in; then the finished card rises out of the form, turns once around itself in the light and takes its place in the store.
type Plan = { id: string; at: number; says: readonly Say[]; before: readonly Item[]; after: readonly Item[]; slot: number; name: number; price: number; art: number; add: number; dock: number };
const NAME = "MVP rank";
const PRICE = "9.99";
const EVERY = 2;
const ROWS = [0, 1, 2, 3];
const SIDE = "#22383f";

const backFace = (scale: number): Face => ({
  ...CARD,
  scale,
  radius: 40,
  bg: "#0f1a1e",
  node: (
    <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", background: "radial-gradient(circle at 50% 46%, rgba(52,211,166,.24), transparent 62%)", boxShadow: "inset 0 0 0 2px rgba(126,227,196,.3)", borderRadius: 40 / scale }}>
      <Img src={EMERALD} style={{ width: 118, height: 118 }} />
    </div>
  ),
});

export const addScene = ({ id, at, says, before, after, slot, name, price, art, add, dock }: Plan): Scene => {
  const T = { name: f(name), price: f(price), art: f(art), add: f(add), dock: f(dock) };
  const rise = T.add + 5;
  const flight = T.dock - 14;
  const typed = (text: string, t: number, from: number) => text.slice(0, Math.max(0, Math.floor((t - from) / EVERY) + 1));
  const smallOf = (L: Layout) => pick(L, 1.95, 1.9);
  const View: React.FC<SceneProps> = ({ len }) => {
    const t = useT();
    const L = useLayout();
    const { m } = useCamera();
    const H = heroOf(L);
    const rest = restOf(L);
    const store = storeOf(L);
    const k = fill(L, FIELD.w);
    // A number field shows nothing for "9.", so the point arrives together with the digit after it.
    const [n, p] = [typed(NAME, t, T.name), typed(PRICE, t, T.price).replace(/\.$/, "")];
    // Which field is in front of the lens. The others stand behind it, above and below, out of focus.
    const step = track(t, 0, [[T.price - 13, 1, 11, SWING], [T.art - 13, 2, 11, SWING], [T.add - 20, 3, 11, SWING]]);
    const come = go(t, 2, 16);
    const sink = go(t, T.add + 3, 13, (x) => x ** 1.8);
    const kicks = nudge(t, T.name, 4, 12) + nudge(t, T.price, 4, 12) + nudge(t, T.art + 1, 4, 14) + nudge(t, T.add + 1, 3, 10);
    const rowPose = (i: number): Pose => {
      const d = i - step;
      const near = Math.min(1, Math.abs(d));
      return { ...rest, x: (rest.x ?? 0) - pick(L, 40, 0), y: H.y + d * pick(L, 330, 344) * (1 - sink), z: mix(pick(L, -50, 130) + 50 * kicks * (1 - near), -430 - 160 * Math.max(0, Math.abs(d) - 1), near) - 1300 * (1 - come) - 700 * sink, rx: (rest.rx ?? 0) - 24 * d * (1 - sink) + 70 * sink, ry: (rest.ry ?? 0) + 5 * Math.sin(t * 0.045 + i * 0.4) + 30 * (1 - come) };
    };
    const faces = ROWS.map((i) => fieldsFace(k, { step: i, name: n, price: p, art: go(t, T.art, 7), press: pressed(t, T.add) }));

    // The finished card, up out of the form, once around, and into its place.
    const small = smallOf(L);
    const up = go(t, rise, 20);
    const turn = go(t, rise + 7, flight - rise - 9, (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2));
    const air: Pose = { ...rest, y: H.y + pick(L, 0, 10) + 210 * (1 - up) + 8 * Math.sin((t - rise) * 0.12), z: -420 + 610 * up, rx: 80 * (1 - up) + 4, ry: (rest.ry ?? 0) + 360 * turn };
    const fly = go(t, flight, 14, SWING);
    const card = cardFace(after[slot], small);
    const mini = miniFace(after, slot, store.scale);

    // The store comes back with its first place free.
    const back = go(t, flight - 16, 26, SETTLE);
    const settled = go(t, T.dock, 12);
    const shelf = addPose(store.pose, { z: -1250 * (1 - back) - 90 * nudge(t, T.dock + 2, 3, 18), ry: 34 * (1 - back) + swing(t - T.dock, len - T.dock, 5), rx: 8 * (1 - back) + 5 * nudge(t, T.dock + 2, 3, 18) });
    const own = `.page .qs-card:nth-child(${slot + 1})`;
    const page = pageOf(L, after, t < T.dock ? `${own}{background:rgba(126,227,196,.1)!important;border:2px dashed rgba(126,227,196,.7)!important;box-shadow:none!important}${own} *{opacity:0!important}` : "");
    const place = slotOf(L, slot, shelf);
    const pose = fly > 0 ? { ...mixPose({ ...air, ry: rest.ry }, place, fly), z: mix(air.z ?? 0, place.z ?? 0, fly) + 170 * Math.sin(Math.PI * fly) } : air;
    const front = facing(m, pose);
    const [w, h] = [mix(CARD.w * small, mini.w * mini.scale, fly), mix(CARD.h * small, mini.h * mini.scale, fly)];
    const button = rowPose(3);
    const there = t >= rise && t < T.dock;
    const gone = go(t, 0, 13, SWING);
    return (
      <>
        {gone < 1 ? <Surface steps={[{ at: -99, face: pageOf(L, before), pose: store.pose }]} move={{ z: -1500 * gone, ry: -50 * gone, y: -120 * gone }} opacity={1 - go(t, 5, 7, (x) => x)} shadow fast track="old" /> : null}
        {t >= flight - 16 ? <Surface steps={[{ at: -99, face: page, pose: shelf }]} opacity={clamp01(back * 3)} shadow card={t >= T.dock} mirror={settled * (1 - go(t, len - 11, 10))} sweep={go(t, T.dock + 1, 32, SETTLE)} fast={back < 1} track="store" /> : null}
        {t >= 2 && sink < 1
          ? ROWS.map((i) => {
              const d = Math.abs(i - step);
              return d < 1.75 ? <Surface key={i} steps={[{ at: -99, face: faces[i], pose: rowPose(i) }]} opacity={clamp01((1.75 - d) / 0.5) * clamp01(come * 3) * (1 - go(t, T.add + 9, 7, (x) => x)) * mix(1, 0.62, Math.min(1, d))} shadow soft={d < 0.35 && sink <= 0 && come >= 1 ? 0 : undefined} card={d < 0.5} fast={come < 1 || sink > 0 || d > 0.02} track={`field${i}`} over={d < 0.5 ? 30 : 0} /> : null;
            })
          : null}
        {there ? (
          <>
            {fly < 0.6 ? <Edge pose={pose} w={w} h={h} radius={mix(40, 16 * mini.scale, fly)} depth={34 * (1 - fly)} colour={SIDE} opacity={clamp01(up * 6)} /> : null}
            {front ? <Surface steps={[{ at: -99, face: card }, { at: flight, frames: 14, face: mini, solid: true }]} move={pose} shadow soft={0} opacity={clamp01(up * 6)} sweep={go(t, rise + 7 + (flight - rise - 9) * 0.56, 24, SETTLE)} fast track="card" over={40} /> : <Surface steps={[{ at: -99, face: backFace(small) }]} move={{ ...pose, ry: (pose.ry ?? 0) + 180 }} shadow fast track="card" over={40} sweep={go(t, rise + 9, 26, (x) => x)} />}
          </>
        ) : null}
        <Shade on={0.75 * go(t, 4, 10) * (1 - go(t, flight - 10, 14))} />
        <Cursor3D from={T.add - 15} to={T.add + 8} clicks={[T.add]} stops={[{ at: 0, ...spotOn(button, faces[3], FIELD.w * 0.96, FIELD.h * 1.7) }, { at: T.add - 3, ...spotOn(button, faces[3], FIELD.w * 0.74, FIELD.h * 0.6) }]} />
        <Says says={says} len={len} />
      </>
    );
  };
  return {
    id,
    at,
    View,
    moves: (len) => ({
      open: [[0, 58, 10], [T.dock - 4, 26, 10]],
      yaw: [[0, -14, 14, SWING], [14, -6, Math.max(8, T.price - 28), SETTLE], [T.price - 14, 14, 16, SWING], [T.price + 4, 7, T.art - T.price - 18, SETTLE], [T.art - 14, -13, 16, SWING], [T.art + 4, -7, 24, SETTLE], [T.add - 20, 9, 18, SWING], [rise, -12, flight - rise, SETTLE], [flight, 0, 16, SWING], [T.dock + 4, 6, Math.max(12, (len - T.dock) * 0.5), SETTLE], [len - 14, 0, 14, SWING]],
      pitch: [[0, 7, 16, SWING], [T.price - 14, -5, 16, SWING], [T.art - 14, 6, 16, SWING], [T.add - 20, -4, 18, SWING], [rise, 5, 26, SETTLE], [flight, 0, 18, SWING]],
      // A macro of whatever is being typed; the fields come closer as they fill up.
      zoom: [[0, 1.02, 10, SWING], [T.name - 2, 1.13, T.price - T.name - 12, SETTLE], [T.price - 13, 1.02, 10, SWING], [T.price - 2, 1.13, T.art - T.price - 12, SETTLE], [T.art - 13, 1.02, 10, SWING], [T.art - 2, 1.13, 20, SETTLE], [T.add - 20, 1.04, 12, SWING], [T.add - 8, 1.12, 9, SETTLE], [T.add + 2, 1, 14, SWING], [flight - 14, 1.05, 14, SETTLE], [flight, 1, 14, SWING], [T.dock + 3, 1.04, Math.max(12, len - T.dock - 14), SETTLE], [len - 10, 1, 10, SWING]],
      glow: [[0, 0.7, 14], [rise, 1.2, 14], [T.dock, 1, 20]],
    }),
    cues: (): Cue[] => [
      { at: 1, to: 15, sound: "whoosh", event: "the lens goes into the form", gain: -6 },
      ...[0, 2, 4, 6].map((i): Cue => ({ at: T.name + i * EVERY, sound: "key", event: "the name is typed", gain: -2, pan: 0.03 * i })),
      { at: T.price - 13, to: T.price - 3, sound: "whoosh", event: "on to the price", gain: -11 },
      ...[0, 1, 2, 3].map((i): Cue => ({ at: T.price + i * EVERY, sound: "key", event: "the price is typed", gain: -2, pan: 0.03 * i })),
      { at: T.art - 13, to: T.art - 3, sound: "whoosh", event: "on to the picture", gain: -11 },
      { at: T.art, sound: "pop", event: "the picture is there", gain: -2 },
      { at: T.add, sound: "click", event: "Add product is pressed", gain: 0, pan: 0.1 },
      { at: rise, to: rise + 18, sound: "whoosh", event: "the card rises out of the form", gain: -4 },
      { at: rise + 10, to: flight, sound: "sweep", event: "it turns in the light", gain: -4 },
      { at: flight, to: T.dock, sound: "whoosh", event: "the card flies into the store", gain: -3, pan: "card" },
      { at: T.dock, sound: "thud", event: "it is in its place", gain: -1 },
    ],
  };
};
