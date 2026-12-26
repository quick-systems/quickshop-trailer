import * as THREE from "three";
import type { Product } from "../core/store";
import { f, Headline, useT, type Short } from "../brand/kit";
import { flight, glow, px, shine, solid, stand, v3, wire, type Leg } from "../brand/set";
import { PRODUCT, ProductCard } from "../brand/shop";
import { roomOf, Space } from "../brand/space";
import { rendererOf, type Lensing } from "../gl/engine";
import { aim } from "../gl/orbit";
import { clamp01, decay, go, mix, SURGE } from "../kit/ease";

// A price as large as the frame is cut in two and a lower one hits its place. It turns out to be the price on a product of the store, whose clock runs out, and then the old price is back.
const T = { cut: f(1.5), slam: f(2.5), card: f(4.35), run: f(6.5), half: f(8.5), over: f(10.5), near: f(13) };
const SOLO = { x: 0, y: 0, roll: 0 };
const LEGS: Leg[] = [
  { at: -20, to: { ...SOLO, at: v3(0, 0, 0), dist: 16.8, yaw: -27, pitch: 6, roll: -2 }, by: { yaw: 0.6, dist: -0.0028 } },
  { at: T.cut - 1, to: { ...SOLO, at: v3(0, 0, 0), dist: 16.2, yaw: 9, pitch: -3, roll: 4 }, by: { yaw: -0.5, dist: 0.001 }, long: 12 },
  { at: T.slam - 4, to: { ...SOLO, at: v3(0, 0, 0), dist: 17, yaw: -13, pitch: 4 }, by: { yaw: 0.6, dist: -0.0024 }, long: 11 },
  { at: T.card - 4, to: { ...SOLO, at: v3(0, 0, 0), dist: 17, yaw: 20, pitch: 6 }, by: { yaw: -1.1, dist: -0.002 }, long: 18 },
  { at: T.run - 3, to: { ...SOLO, at: v3(0, 0, 0), dist: 16.6, yaw: -18, pitch: -3 }, by: { yaw: 1.05, dist: -0.002 }, long: 18 },
  { at: T.half - 3, to: { ...SOLO, at: v3(0, 0, 0), dist: 16.2, yaw: 17, pitch: 6 }, by: { yaw: -1.1, dist: -0.002 }, long: 18 },
  { at: T.over - 3, to: { ...SOLO, at: v3(0, 0, 0), dist: 16.8, yaw: -20, pitch: 5 }, by: { yaw: 1.4, dist: -0.002, pitch: -0.12 }, long: 18 },
  { at: T.near - 3, to: { ...SOLO, at: v3(0, 0, 0), dist: 16.3, yaw: 18, pitch: -3 }, by: { yaw: -1.4, dist: -0.002, pitch: 0.12 }, long: 18 },
];
const HIGH = 242;
const SPOT = px(506, 1070);
const SHEET = { ...PRODUCT, dense: 2 };
// Where the price is on the product card, in px of the card.
const PRICE = { x: 262, y: 482 };

const room = roomOf({ card: SHEET }, ({ scene, camera, card }) => {
  rendererOf().localClippingEnabled = true;
  const tilt = 0.32;
  const way = v3(-Math.sin(tilt), Math.cos(tilt), 0);
  const halves = [1, -1].map((side) => {
    const word = solid("$9.99", HIGH, { wash: ["#e4d6fd", "#ffffff"], depth: 0.5 });
    const plane = new THREE.Plane();
    word.look.clippingPlanes = [plane];
    word.look.side = THREE.DoubleSide;
    return { word, plane, side };
  });
  const fresh = solid("$6.99", HIGH, { depth: 0.5 });
  const blade = wire(new THREE.LineCurve3(v3(-9, -9 * Math.tan(tilt), 0.7), v3(9, 9 * Math.tan(tilt), 0.7)), { r: 0.05, colour: "#e9d5ff", long: 0.7 });
  const back = glow(26, 22, "#7c2fe0", 0.4, 2.1);
  const burst = glow(30, 16, "#c084fc", 0, 1.8);
  const product = card("card");
  scene.add(back, burst, ...halves.map((h) => h.word), fresh, blade, product);
  const spot = v3(SPOT.x + (PRICE.x - SHEET.w / 2) / 100, SPOT.y + (SHEET.h / 2 - PRICE.y) / 100, 0.3);
  const made = {
    floor: SPOT.y - HIGH / 200 - 0.03,
    gloss: 0.3,
    pose: (t: number): Lensing => {
      const hit = decay(t, T.slam, 13);
      const out = go(t, T.card - 4, 17, SURGE);
      const over = decay(t, T.over, 16);
      const shake = hit * 0.14;
      const o = flight(t, LEGS);
      aim(camera, { ...o, at: v3(shake * Math.sin(t * 2.9), shake * Math.cos(t * 3.7), 0), dist: o.dist * (1 + 0.05 * hit + 0.02 * over) });
      back.position.set(SPOT.x + 4.8 * Math.sin(t * 0.11), SPOT.y + 1.2 * Math.sin(t * 0.06), -4);
      back.power.value = 0.32 + 0.5 * hit + 0.35 * over;
      burst.position.copy(SPOT).z = -0.8;
      burst.power.value = 1.2 * hit;
      made.gloss = 0.3 * (1 - go(t, T.card - 8, 8));
      // The halves slide apart along the cut and hang there for a moment. The new price knocks them out to both sides.
      const away = clamp01((t - T.slam + 3) / 8);
      for (const { word, plane, side } of halves) {
        word.visible = away < 1;
        const apart = 0.34 * go(t, T.cut, 5) + 0.1 * clamp01((t - T.cut) / 12);
        const e = away ** 1.6;
        stand(word, { x: SPOT.x + 0.34 + side * (apart * Math.cos(tilt) + 17 * e), y: SPOT.y + side * (apart * Math.sin(tilt) + 0.6 * e), z: -4 * e, rz: side * -16 * e, ry: side * 40 * e, s: 1 });
        word.updateMatrixWorld();
        plane.set(way.clone().multiplyScalar(side), 0).applyMatrix4(word.matrixWorld);
        word.look.own.value = 0.94 + 0.5 * decay(t, T.cut, 14);
      }
      blade.position.copy(SPOT);
      blade.at.value = t < T.cut - 5 ? -1 : go(t, T.cut - 5, 8, (x) => x * x) * 1.6;
      blade.power.value = 3 * (1 - go(t, T.cut + 1, 7));
      blade.rest.value = 0;
      blade.visible = t >= T.cut - 5 && t < T.cut + 9;
      // The new price comes from behind the lens, stops dead, and later goes down to its place on the card.
      const come = go(t, T.slam - 7, 7, (x) => x ** 1.6);
      const small = 0.305;
      const settle = -0.05 * Math.sin((t - T.slam) * 0.7) * decay(t, T.slam, 14);
      stand(fresh, { x: mix(SPOT.x + 0.34, spot.x, out), y: mix(SPOT.y, spot.y, out), z: mix(15 * (1 - come), spot.z, out) + 2.4 * Math.sin(Math.PI * out), rx: -30 * (1 - come), ry: 8 * (1 - out) - 6 * Math.sin(Math.PI * out), s: mix(1 + settle, small, out) });
      fresh.visible = t >= T.slam - 7 && out < 0.985;
      fresh.look.own.value = 0.96 + 0.5 * hit;
      const up = go(t, T.card - 3, 16, SURGE);
      product.visible = t >= T.card - 3;
      shine(product, t, [T.card + 9, T.run, T.half, T.over, T.near]);
      stand(product, { x: SPOT.x, y: SPOT.y - 1.2 * (1 - up), z: -24 * (1 - up) - 0.1 * over, rx: -34 * (1 - up) });
      product.front.own.value = 0.92 + 0.22 * over;
      return { focus: o.dist, aperture: 0.06, x: o.x, y: o.y, bloom: 0.08 + 0.16 * hit };
    },
  };
  return made;
});

const ENDS = "2027-01-04T00:00:00.000Z";
const pinned = (on: boolean) => (list: Product[]) => {
  const p = list.find((q) => q.id === "prod_mvp")!;
  return [{ ...p, description: "", ...(on ? { percentOff: 30, priceLabel: "$6.99", compareAtLabel: "$9.99", sale: { percent: 30, price: null, endsAt: ENDS, countdown: true } } : { priceLabel: "$9.99", compareAtLabel: null, sale: null }) }] as Product[];
};
const [SALE, FULL] = [pinned(true), pinned(false)];

export const WeekendSale: React.FC = () => {
  const t = useT();
  const DAY = 86400000;
  const left = 2 * DAY + 6 * 3600000;
  // First by the second, then the whole weekend at once.
  const now = Date.parse(ENDS) - (t < T.run ? left - Math.floor(Math.max(0, t - T.card) / 15) * 1000 : Math.max(0, left * (1 - go(t, T.run, T.over - T.run - 1, (x) => (x < 0.5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2)))));
  return (
      <Space
        room={room}
        faces={{
          card: (
            <ProductCard products={t < T.over ? SALE : FULL} state={{ now, seconds: true }} css={`.qs-card-price{opacity:${t < T.card + 12 ? 0 : 1}!important}`} />
          ),
        }}
      />
  );
};

const View: Short["View"] = ({ end }) => (
  <>
    <WeekendSale />
    <Headline rows={["Weekend sale?", "Set it once."]} at={-11} out={T.over - 7} />
    <Headline rows={["The price returns", "by itself."]} at={T.over} out={end - 12} />
  </>
);

export const weekendSale: Short = {
  id: "short-13-weekend-sale",
  beats: 15.5,
  note: "Scheduled sales need Pro.",
  hits: [T.cut, T.slam, T.card + 8, T.run, T.half, T.over, T.near],
  out: { kind: "back" },
  View,
  cues: () => [
    { at: T.cut - 5, to: T.cut + 4, sound: "whoosh", event: "a blade of light cuts the price", gain: 0 },
    { at: T.slam, sound: "impact", event: "the new price hits its place", gain: 1, duck: 2 },
    { at: T.card - 4, to: T.card + 12, sound: "whoosh", event: "it goes down to its product", gain: -3 },
    { at: T.run, to: T.over, sound: "riser", event: "the weekend runs through its clock", gain: -5 },
    ...[0, 1, 2, 3].map((n) => ({ at: T.run + f(n), sound: "tick" as const, event: "the clock runs", gain: -6 })),
    { at: T.over, sound: "chime", event: "the old price is back", gain: -2 },
    { at: T.near - 3, to: T.near + 12, sound: "whoosh", event: "the camera comes around", gain: -8 },
  ],
};
