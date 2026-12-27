import * as THREE from "three";
import type { Product } from "../core/store";
import { f, shortOf, useT } from "../brand/kit";
import { flight, glow, itemOf, px, shine, solid, stand, sway, v3, wire, type Leg } from "../brand/set";
import { PRODUCT, ProductCard } from "../brand/shop";
import { roomOf, Space } from "../brand/space";
import { ART, itemFile, Panel } from "../brand/ui";
import { rendererOf, type Lensing } from "../gl/engine";
import { aim } from "../gl/orbit";
import { clamp01, decay, go, mix, SURGE } from "../kit/ease";

// A price as large as the frame is cut in two, the halves fly off, and a lower one hits the empty place. It turns out to be the price on a product of the store, whose clock runs out, and then the old price is back.
const T = { cut: f(1.5), slam: f(2.9), card: f(4.75), run: f(6.75), half: f(8.5), over: f(10.5), near: f(13) };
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
// Before that the price stands alone under what it is for.
const WORDS = px(506, 1262);
const THING = { x: px(506, 0).x, y: px(0, 868).y, z: 0.2, s: 4 };
const SHEET = { ...PRODUCT, dense: 2 };
// Where the price is on the product card, in px of the card.
const PRICE = { x: 262, y: 482 };

const room = roomOf({ card: SHEET }, ({ scene, camera, card, picture }) => {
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
  const gem = itemOf(picture("gem"), ART["mvp-rank"]);
  scene.add(back, burst, ...halves.map((h) => h.word), fresh, blade, product, gem);
  const spot = v3(SPOT.x + (PRICE.x - SHEET.w / 2) / 100, SPOT.y + (SHEET.h / 2 - PRICE.y) / 100, 0.3);
  const made = {
    floor: WORDS.y - HIGH / 200 - 0.03,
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
      burst.position.copy(WORDS).z = -0.8;
      burst.power.value = 1.2 * hit;
      made.gloss = 0.3 * (1 - go(t, T.card - 8, 8));
      // The halves slide apart along the cut and are out of the frame before the new price is there.
      const away = clamp01((t - T.cut - 3) / 8);
      for (const { word, plane, side } of halves) {
        word.visible = away < 1;
        const apart = 0.34 * go(t, T.cut, 5) + 0.1 * clamp01((t - T.cut) / 12);
        const e = away ** 1.6;
        stand(word, { x: WORDS.x + 0.34 + side * (apart * Math.cos(tilt) + 17 * e), y: WORDS.y + side * (apart * Math.sin(tilt) + 0.6 * e), z: -4 * e, rz: side * -16 * e, ry: side * 40 * e, s: 1 });
        word.updateMatrixWorld();
        plane.set(way.clone().multiplyScalar(side), 0).applyMatrix4(word.matrixWorld);
        word.look.own.value = 0.94 + 0.5 * decay(t, T.cut, 14);
      }
      blade.position.copy(WORDS);
      blade.at.value = t < T.cut - 5 ? -1 : go(t, T.cut - 5, 8, (x) => x * x) * 1.6;
      blade.power.value = 3 * (1 - go(t, T.cut + 1, 7));
      blade.rest.value = 0;
      blade.visible = t >= T.cut - 5 && t < T.cut + 9;
      // The new price comes from behind the lens, stops dead, and later goes down to its place on the card.
      const come = go(t, T.slam - 7, 7, (x) => x ** 1.6);
      const small = 0.305;
      const settle = -0.05 * Math.sin((t - T.slam) * 0.7) * decay(t, T.slam, 14);
      stand(fresh, { x: mix(WORDS.x + 0.34, spot.x, out), y: mix(WORDS.y, spot.y, out), z: mix(15 * (1 - come), spot.z, out) + 2.4 * Math.sin(Math.PI * out), rx: -30 * (1 - come), ry: 8 * (1 - out) - 6 * Math.sin(Math.PI * out), s: mix(1 + settle, small, out) });
      fresh.visible = t >= T.slam - 7 && out < 0.985;
      fresh.look.own.value = 0.96 + 0.5 * hit;
      // What it is for hops when the price changes, and then takes its place in the picture of the card.
      gem.visible = out < 0.985;
      stand(gem, { x: THING.x, y: mix(THING.y, SPOT.y + SHEET.h / 200 - 1.62, out) + 0.5 * Math.sin(Math.PI * clamp01((t - T.slam) / 11)) + 0.06 * Math.sin(t * 0.1), z: THING.z + 1.6 * Math.sin(Math.PI * out), ry: 24 * Math.sin(t * 0.08 + 0.6) * (1 - out) + 360 * go(t, T.slam - 2, 20), s: mix(THING.s, 2.5, out) });
      const up = go(t, T.card - 3, 16, SURGE);
      product.visible = t >= T.card - 3;
      shine(product, t, [T.card + 9, T.run, T.half, T.over, T.near]);
      stand(product, { x: SPOT.x, y: SPOT.y - 1.2 * (1 - up), z: -24 * (1 - up) - 0.1 * over, rx: -34 * (1 - up) });
      product.front.own.value = 0.92 + 0.22 * over;
      return { focus: o.dist, aperture: 0.06, x: o.x, y: o.y, bloom: 0.08 + 0.16 * hit };
    },
  };
  return made;
}, { pictures: { gem: itemFile("mvp-rank") } });

const ENDS = "2027-01-04T00:00:00.000Z";
const pinned = (on: boolean) => (list: Product[]) => {
  const p = list.find((q) => q.id === "prod_mvp")!;
  return [{ ...p, description: "", ...(on ? { percentOff: 30, priceLabel: "$6.99", compareAtLabel: "$9.99", sale: { percent: 30, price: null, endsAt: ENDS, countdown: true } } : { priceLabel: "$9.99", compareAtLabel: null, sale: null }) }] as Product[];
};
const [SALE, FULL] = [pinned(true), pinned(false)];

const WeekendSale: React.FC = () => {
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
            <ProductCard products={t < T.over ? SALE : FULL} state={{ now, seconds: true }} css={`.qs-card-price{opacity:${t < T.card + 12 ? 0 : 1}!important}.qs-card-media img{opacity:${t < T.card + 12 ? 0 : 1}!important}`} />
          ),
        }}
      />
  );
};

// Four days as four slabs. A light walks along them, orders drop onto the days of the sale, and on Monday the old price stands there again.
const DAYS = [
  { day: "Fri", price: "$9.99", at: f(0.25), sales: [] },
  { day: "Sat", price: "$6.99", at: f(1.5), sales: [f(2.25), f(2.75), f(3.25), f(4), f(4.5)] },
  { day: "Sun", price: "$6.99", at: f(5), sales: [f(5.5), f(6), f(6.5), f(7), f(7.5)] },
  { day: "Mon", price: "$9.99", at: f(8.25), sales: [] },
] as const;
const slabs = ["s0", "s1", "s2", "s3"] as const;
const SLAB = { w: 206, h: 560, r: 38, d: 0.7, dense: 2.4 };
const NEAR = f(10);
const weekend = roomOf(
  { s0: SLAB, s1: SLAB, s2: SLAB, s3: SLAB },
  ({ scene, camera, card, picture }) => {
    const ground = px(0, 1500).y;
    const top = ground + SLAB.h / 100;
    const at = (i: number) => px(506, 0).x + (i - 1.5) * 2.2;
    const cards = slabs.map((k) => card(k));
    const lamp = glow(9, 13, "#c084fc", 0, 1.9);
    const back = glow(28, 24, "#7c2fe0", 0.3, 2.1);
    const falls = DAYS.flatMap(({ sales }, day) => sales.map((when, n) => ({ day, n, when, gem: itemOf(picture("gem"), ART["mvp-rank"]) })));
    scene.add(back, lamp, ...cards, ...falls.map((x) => x.gem));
    const legs = sway([0, DAYS[1].at, DAYS[2].at, DAYS[3].at, NEAR], { dist: 16.8, yaw: 19, pitch: 6 });
    return {
      floor: ground,
      gloss: 0.4,
      pose: (t) => {
        const o = flight(t, legs);
        aim(camera, o);
        const walk = DAYS.slice(1).reduce((n, d) => n + go(t, d.at - 6, 14, SURGE), 0);
        cards.forEach((slab, i) => {
          const lit = clamp01(1 - Math.abs(walk - i));
          const hit = Math.max(decay(t, DAYS[i].at, 16), 0.6 * Math.max(0, ...DAYS[i].sales.map((k) => decay(t, k, 9))));
          stand(slab, { x: at(i), y: ground + SLAB.h / 200 + 0.02 - 0.06 * hit, z: 0.7 * lit });
          slab.front.own.value = 0.5 + 0.46 * lit + 0.35 * hit;
          slab.body.rim.value = 0.3 + 1.2 * lit;
          shine(slab, t, [DAYS[i].at, NEAR + 2 * i]);
        });
        falls.forEach(({ day, n, when, gem }) => {
          const p = go(t, when - 7, 7, (x) => x * x);
          const [col, row] = n < 2 ? [n ? 0.5 : -0.5, 0] : n < 4 ? [n === 2 ? -0.5 : 0.5, 1] : [0, 2];
          gem.visible = p > 0;
          const bounce = 0.16 * Math.sin(Math.PI * clamp01((t - when) / 7));
          const hop = 0.3 * Math.sin(Math.PI * clamp01((t - NEAR - 2 * (day + n)) / 12));
          stand(gem, { x: at(day) + col, y: top + 0.5 + 0.86 * row + 8 * (1 - p) + bounce + hop, z: 0.7 * clamp01(1 - Math.abs(walk - day)) + 0.12 * (n % 2), ry: 16 * Math.sin(n * 2.3) + 200 * (1 - p) + 360 * go(t, NEAR + 2 * (day + n), 18), s: 1.02 });
        });
        lamp.position.set(at(walk), ground + 3.4, -1.2);
        lamp.power.value = 0.75 + 0.5 * Math.max(...DAYS.map((d) => decay(t, d.at, 18)));
        // It gets dark between one day and the next.
        back.position.set(at(walk) * 0.5, 0, -6);
        back.power.value = 0.42 - 0.28 * Math.sin(Math.PI * (walk % 1));
        return { focus: o.dist, aperture: 0.07, x: o.x, y: o.y, bloom: 0.09 };
      },
    };
  },
  { pictures: { gem: itemFile("mvp-rank") } },
);
const Weekend: React.FC = () => {
  const t = useT();
  return (
    <Space
      room={weekend}
      faces={
        Object.fromEntries(
          DAYS.map(({ day, price, sales, at }, i) => {
            const sale = i === 1 || i === 2;
            const sold = sales.filter((k) => t >= k).length;
            return [
              slabs[i],
              <Panel key={day} r={38} bg={sale ? "linear-gradient(180deg, #2c1650, #150b26)" : "#121217"} hot={sale ? 0.8 : 0.1}>
                <div style={{ position: "absolute", inset: "34px 0 34px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{ fontSize: 88, fontWeight: 640, letterSpacing: "-0.055em", lineHeight: 1 }}>{day}</span>
                  <span style={{ fontSize: 66, fontWeight: 620, letterSpacing: "-0.055em", color: sale ? "#d8b4fe" : "rgba(255,255,255,.86)" }}>{price}</span>
                  <span style={{ height: 96, fontSize: 40, fontWeight: 540, letterSpacing: "-0.03em", lineHeight: 1.15, textAlign: "center", color: "rgba(255,255,255,.7)" }}>
                    {sale ? <><span style={{ fontSize: 56, fontWeight: 620, color: "#fff" }}>{sold}</span><br />sold</> : i === 3 && t < at ? "" : <>full<br />price</>}
                  </span>
                </div>
              </Panel>,
            ];
          }),
        ) as Record<(typeof slabs)[number], React.ReactNode>
      }
    />
  );
};

export const short13 = shortOf({
  id: "short-13-weekend-sale",
  note: "Scheduled sales need Pro.",
  out: { kind: "back" },
  parts: [
    {
      id: "price",
      Act: WeekendSale,
      at: 0,
      says: [
        { rows: ["Weekend sale?", "Set it once."], out: 9.8 },
        { rows: ["The price returns", "by itself."], at: 10.5 },
      ],
      hits: [T.cut, T.slam, T.card + 8, T.run, T.half, T.over, T.near],
      cues: [
        { at: T.cut - 5, to: T.cut + 4, sound: "whoosh", event: "a blade of light cuts the price", gain: 0 },
        { at: T.slam, sound: "impact", event: "the new price hits its place", gain: 1, duck: 2 },
        { at: T.card - 4, to: T.card + 12, sound: "whoosh", event: "it goes down to its product", gain: -3 },
        ...[0, 1, 2, 3].map((n) => ({ at: T.run + f(n), sound: "tick" as const, event: "the clock runs", gain: -6 })),
        { at: T.over, sound: "chime", event: "the old price is back", gain: -2 },
        { at: T.near - 3, to: T.near + 12, sound: "whoosh", event: "the camera comes around", gain: -8 },
      ],
    },
    {
      id: "weekend",
      Act: Weekend,
      at: 16,
      way: { kind: "crane", dir: 1 },
      says: [{ rows: ["Even while", "you are away."] }],
      hits: [...DAYS.map((d) => d.at), ...DAYS.flatMap((d) => [...d.sales]), NEAR],
      cues: [
        ...DAYS.slice(1).map(({ at, day }) => ({ at: at - 5, to: at + 8, sound: "whoosh" as const, event: `it is ${day}`, gain: -5 })),
        ...DAYS.flatMap((d) => d.sales.map((at, i) => ({ at, sound: "pop" as const, event: "one more is sold", gain: -5 + 0.4 * i }))),
        { at: DAYS[3].at, sound: "chime", event: "the full price again", gain: -4 },
        { at: NEAR, to: NEAR + 16, sound: "sweep", event: "everything sold hops once", gain: -7 },
      ],
    },
  ],
});
