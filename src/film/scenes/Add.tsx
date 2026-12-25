import { fill, heroOf } from "../core/hero";
import { pick, useLayout } from "../core/layout";
import type { Pose } from "../kit/camera";
import { clamp01, go, mix, SETTLE, SWING, track } from "../kit/ease";
import { Rank3D } from "../kit/item";
import { onPlane } from "../kit/plane";
import { Cursor3D, pressed } from "../kit/stage";
import { mixPose, Surface } from "../kit/surface";
import type { Scene, SceneProps } from "../kit/world";
import { FIELD, fieldsFace, SLOT } from "../parts/Form";
import { CARD, cardFace, PAGE, scrollTo, topOf, type Item } from "../parts/StorePage";
import type { Cue } from "../Sound";
import { spotOn } from "./Buy";
import { f, nudge, restOf, Says, swing, useT, type Say } from "./common";
import { pageOf } from "./Store";

// The owner adds a rank: what goes into the form is on the card at the same moment. One click, and the card takes its place in the store.
type Plan = { id: string; at: number; says: readonly Say[]; before: readonly Item[]; after: readonly Item[]; slot: number; name: number; price: number; art: number; add: number; dock: number };
const NAME = "MVP rank";
const PRICE = "9.99";
const EVERY = 2;

export const addScene = ({ id, at, says, before, after, slot, name, price, art, add, dock }: Plan): Scene => {
  const T = { name: f(name), price: f(price), art: f(art), add: f(add), dock: f(dock) };
  const typed = (text: string, t: number, from: number) => text.slice(0, Math.max(0, Math.floor((t - from) / EVERY) + 1));
  const View: React.FC<SceneProps> = ({ len }) => {
    const t = useT();
    const L = useLayout();
    const H = heroOf(L);
    const rest = restOf(L);
    // The card stands over the form, together as high as the hero's place.
    const small = pick(L, 1.6, 1.68);
    const k = fill(L, FIELD.w);
    const gap = 26;
    const [cardH, formH] = [CARD.h * small, FIELD.h * k];
    const top = H.y - (cardH + gap + formH) / 2 - pick(L, 20, 14);
    const up: Pose = { ...rest, y: top + cardH / 2, z: 40, rx: 4, ry: pick(L, -9, -7) };
    // A number field shows nothing for "9.", so the point arrives together with the digit after it.
    const [n, p] = [typed(NAME, t, T.name), typed(PRICE, t, T.price).replace(/\.$/, "")];
    // It appears in the form, and from there it goes on the card.
    const [leaves, lands] = [T.art + 6, T.art + 16];
    const has = t >= lands;
    const step = track(t, 0, [[T.price - 13, 1, 10, SWING], [T.art - 13, 2, 10, SWING], [T.add - 22, 3, 10, SWING]]);
    const item: Item = { id: "mvp", name: n, price: p && `$${p}`, art: has };
    const blank = (when: boolean, s: string, w: number) => (when ? `.page ${s}{min-width:${w}px;height:32px;border-radius:9px;background:rgba(255,255,255,.1)!important}` : "");
    const fly = go(t, T.dock - 13, 13, SWING);
    const css = `${blank(!n, ".qs-card-name", 150)}${blank(!p, ".qs-card-price", 88)}.page .qs-btn{font-size:${mix(29, 25, fly).toFixed(2)}px!important}.page .qs-card-media img{scale:${(1.15 * (1 + 0.12 * nudge(t, lands + 4, 4, 14))).toFixed(4)}}`;
    const card = cardFace(item, small, css);
    const form: Pose = { ...rest, y: top + cardH + gap + formH / 2 + 900 * (1 - go(t, 3, 13)) + 1000 * go(t, T.add + 5, 10, (x) => x ** 2), z: 40, rx: 2 };
    const fields = fieldsFace(k, { step, name: n, price: p, art: go(t, T.art, 7), press: pressed(t, T.add) });
    const kicks = nudge(t, T.name, 4, 12) + nudge(t, T.price, 4, 12) + nudge(t, lands + 1, 4, 14);
    const live: Pose = { ...up, z: 40 + 70 * kicks, ry: (up.ry ?? 0) + 6 * Math.sin(t * 0.05), rx: 4 - 5 * kicks };

    // The store comes back with its first place free, the card flies in, and from there on it is a card of the page.
    const back = go(t, T.add + 5, 16, SWING);
    const y = scrollTo(slot);
    const page = pageOf(L, after, y, `.page .qs-card:nth-child(${slot + 1}){${t < T.dock ? "background:rgba(126,227,196,.1)!important;border:4px dashed rgba(126,227,196,.7)!important;box-shadow:none!important" : ""}}${t < T.dock ? `.page .qs-card:nth-child(${slot + 1}) *{visibility:hidden!important}` : ""}`);
    const shelf: Pose = { ...rest, z: -800 * (1 - back) - 60 * nudge(t, T.dock + 3, 4, 16), ry: (rest.ry ?? 0) + 26 * (1 - back) + swing(t - T.dock, len - T.dock, 6), rx: 3 + 10 * (1 - back) };
    const place = onPlane({ ...shelf, scale: page.scale }, PAGE.w, PAGE.h, PAGE.w / 2, topOf(slot) - y + PAGE.card / 2);
    const toPage: Pose = { ...shelf, ...place, scale: page.scale / small };
    const flight = { ...mixPose(live, toPage, fly), z: mix(live.z ?? 0, place.z, fly) + 260 * Math.sin(Math.PI * fly) };
    const slotAt = spotOn(form, fields, SLOT.x, SLOT.y);
    const media = spotOn(live, card, CARD.w / 2, 82);
    // It lifts off the one in the form without a seam: same place, same size, same tilt.
    const hop = go(t, leaves, lands - leaves, SWING);
    const old = pageOf(L, before, scrollTo(before.length - 1));
    return (
      <>
        {t > T.add + 4 ? <Surface steps={[{ at: -99, face: page }]} move={shelf} opacity={clamp01((back - 0.2) * 2.5)} shadow card mirror={t < T.dock ? back * (1 - go(t, T.dock - 13, 10)) : go(t, T.dock, 12)} fast={back < 1} track="store" /> : null}
        {t < T.dock ? <Surface steps={[{ at: -99, face: old, pose: rest }, { at: 0, frames: 13, face: card, pose: fly > 0 ? flight : live }]} shadow card mirror={1 - go(t, 0, 8)} fast={fly > 0} track="card" over={20} /> : null}
        {t < T.add + 16 ? <Surface steps={[{ at: -99, face: fields, pose: form }]} shadow card fast={t < 16 || t > T.add + 5} track="form" over={30} /> : null}
        {t >= leaves && hop < 1 ? <Rank3D x={mix(slotAt.x, media.x, hop)} y={mix(slotAt.y, media.y, hop)} z={mix(slotAt.z, media.z, hop) + 3 + 260 * Math.sin(Math.PI * hop)} size={mix(288, 361, hop)} rx={mix(form.rx ?? 0, live.rx ?? 0, hop)} spin={mix(form.ry ?? 0, 360 + (live.ry ?? 0), hop)} over={500} /> : null}
        <Cursor3D from={T.add - 15} to={T.add + 8} clicks={[T.add]} stops={[{ at: 0, ...spotOn(form, fields, FIELD.w * 1.02, FIELD.h * 1.5) }, { at: T.add - 3, ...spotOn(form, fields, FIELD.w * 0.76, FIELD.h * 0.58) }]} />
        <Says says={says} len={len} />
      </>
    );
  };
  return {
    id,
    at,
    View,
    moves: (len) => ({
      yaw: [[0, -8, 16, SWING], [T.price - 14, 7, 22, SWING], [T.art - 14, -6, 22, SWING], [T.add - 20, 5, 20, SWING], [T.add + 5, -9, 16, SWING], [T.dock, 0, Math.max(16, len - T.dock), SETTLE]],
      pitch: [[0, 4, 16, SWING], [T.price - 14, -3, 22, SWING], [T.art - 14, 3, 22, SWING], [T.add + 5, -4, 16, SWING], [T.dock, 0, 22, SETTLE]],
      zoom: [[0, 1, 14, SWING], [14, 1.03, T.add - 30, SETTLE], [T.add - 14, 1.05, 14, SETTLE], [T.add + 4, 0.98, 12, SWING], [T.dock + 2, 1.03, Math.max(14, len - T.dock), SETTLE]],
    }),
    cues: (): Cue[] => [
      { at: 5, to: 16, sound: "whoosh", event: "the form comes up", gain: -8 },
      ...[0, 2, 4, 6].map((i): Cue => ({ at: T.name + i * EVERY, sound: "key", event: "the name is typed", gain: -2, pan: 0.03 * i })),
      ...[0, 1, 2, 3].map((i): Cue => ({ at: T.price + i * EVERY, sound: "key", event: "the price is typed", gain: -2, pan: 0.03 * i })),
      { at: T.art, sound: "tick", event: "the picture is chosen", gain: -2 },
      { at: T.art + 15, sound: "pop", event: "the picture is on the card", gain: -3 },
      { at: T.add, sound: "click", event: "Add product is pressed", gain: 0, pan: 0.1 },
      { at: T.dock - 12, to: T.dock, sound: "whoosh", event: "the card flies into the store", gain: -4, pan: "card" },
      { at: T.dock, sound: "thud", event: "it is in its place", gain: -4 },
    ],
  };
};
