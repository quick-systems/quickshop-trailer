import { f } from "../brand/kit";
import { flight, glow, shine, stand, v3, type Leg } from "../brand/set";
import { pageHigh, StorePage } from "../brand/shop";
import { roomOf, Space } from "../brand/space";
import { aim } from "../gl/orbit";
import { decay } from "../kit/ease";

// The whole store page as one tall slab. The camera goes down along it while its products come up one by one, and then steps back until most of it stands there.
export const PAGE = { cards: [f(0.75), f(1.25), f(2), f(2.5), f(3.25), f(3.75)], down: f(1.75), low: f(3.25), whole: f(5), near: f(7) };
const T = PAGE;
const CARD = 262;
const FACE = { w: 868, h: pageHigh(3, CARD), r: 44, dense: 1.6 };
const TALL = FACE.h / 100;
const X = -0.34;

const room = roomOf({ page: FACE }, ({ scene, camera, card }) => {
  const page = card("page");
  const back = glow(34, 34, "#7c2fe0", 0.34, 2);
  const beside = glow(9, 22, "#0f9f84", 0.2, 2);
  scene.add(back, beside, page);
  const legs: Leg[] = [
    { at: -20, to: { at: v3(X, TALL / 2 - 4, 0), dist: 15.4, yaw: 25, pitch: 7, roll: 2, x: 0, y: 110 }, by: { yaw: -0.5, dist: -0.0014, along: [0, -0.006, 0] } },
    { at: T.down - 4, to: { at: v3(X, 0.6, 0), dist: 15, yaw: -21, pitch: 3, roll: 0, x: 0, y: 110 }, by: { yaw: 0.5, dist: -0.0012, along: [0, -0.012, 0] }, long: 20 },
    { at: T.low - 4, to: { at: v3(X, -4.6, 0), dist: 14.6, yaw: 19, pitch: -4, roll: 0, x: 0, y: 110 }, by: { yaw: -0.5, dist: -0.0012, along: [0, -0.012, 0] }, long: 20 },
    { at: T.whole - 4, to: { at: v3(X, 4, 0), dist: 24, yaw: -30, pitch: 8, roll: 0, x: -34, y: 100 }, by: { yaw: 0.62, dist: -0.0018 }, long: 22 },
    { at: T.near - 3, to: { at: v3(X, 4, 0), dist: 22.6, yaw: 23, pitch: 5, roll: 0, x: -34, y: 116 }, by: { yaw: -0.8, dist: -0.0022 }, long: 22 },
  ];
  return {
    floor: -TALL / 2 - 0.35,
    gloss: 0.3,
    pose: (t) => {
      const o = flight(t, legs);
      aim(camera, o);
      stand(page, { x: X });
      shine(page, t, [T.cards[1], T.low, T.whole + 6, T.near + 4], 26);
      page.front.own.value = 0.94 + 0.14 * decay(t, T.whole + 6, 18);
      back.position.set(X + 4 * Math.sin(t * 0.07), o.at.y * 0.6, -5);
      back.power.value = 0.34 + 0.28 * Math.max(decay(t, T.whole + 6, 24), decay(t, T.near + 4, 24));
      beside.position.set(X + 5.4 * Math.cos(t * 0.05), o.at.y * 0.8, -2.4);
      return { focus: o.dist, aperture: 0.07, x: o.x, y: o.y, bloom: 0.07 };
    },
  };
});

export const Page: React.FC = () => <Space room={room} under={[500, 690]} faces={{ page: <StorePage rows={3} card={CARD} at={T.cards} /> }} />;
