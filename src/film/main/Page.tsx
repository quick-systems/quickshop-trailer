import { f, useT } from "../brand/kit";
import { flight, glow, shine, stand, v3, type Leg } from "../brand/set";
import { Shop } from "../brand/shop";
import { roomOf, Space } from "../brand/space";
import { aim } from "../gl/orbit";
import { clamp01, decay, go, pop } from "../kit/ease";

// The whole store page as one tall slab. The camera goes down along it while its products come up one by one, and then steps back until most of it stands there.
export const PAGE = { cards: [f(0.75), f(1.25), f(2), f(2.5), f(3.25), f(3.75)], down: f(1.75), low: f(3.25), whole: f(5), near: f(7) };
const T = PAGE;
const CSS = { w: 434, head: 104, card: 262, gap: 14, pad: 16, zoom: 2 };
const HIGH = CSS.head + 3 * CSS.card + 2 * CSS.gap + CSS.pad;
const FACE = { w: CSS.w * CSS.zoom, h: HIGH * CSS.zoom, r: 44, dense: 1.6 };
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

const LOOK = `
.qs-net,.qs-sub,.qs-toolbar,.qs-tabs,.qs-redeem,.qs-index,.qs-featured-title,.qs-card-desc,.qs-card-was,.qs-badges{display:none!important}
.qs-section:not(.qs-section-products),.qs-section-products>*:not(:has(.qs-card)):not(.qs-grid){display:none!important}
.qs-section{margin:0!important;padding:0!important}
.qs-wrap{padding:0 ${CSS.pad}px!important;max-width:none!important}
.qs-header{height:${CSS.head}px!important;padding:0!important;margin:0!important;min-height:0!important;display:flex!important;align-items:center;justify-content:center;border:0!important}
.qs-brand{display:flex!important;flex-direction:row!important;align-items:center;justify-content:center;gap:14px;padding:0!important}
.qs-logo{width:56px!important;height:56px!important;margin:0!important}
.qs-title{font-size:38px!important;line-height:1!important;margin:0!important}
.qs-grid{display:grid!important;grid-template-columns:1fr 1fr!important;gap:${CSS.gap}px!important;margin:0!important;padding:0!important}
.qs-card{height:${CSS.card}px!important;display:flex!important;flex-direction:column;box-sizing:border-box;margin:0!important;animation:none!important}
.qs-card-media{flex:1 1 0!important;min-height:0;height:auto!important;aspect-ratio:auto!important}
.qs-card-media img{scale:1.2}
.qs-card-body{flex:none!important;padding:10px 14px 14px!important;display:block!important}
.qs-card-name{font-size:22px!important;letter-spacing:-.02em!important;line-height:1.1!important;margin:0!important;white-space:nowrap}
.qs-card-price{font-size:26px!important;letter-spacing:-.03em!important;line-height:1.1!important;margin:3px 0 9px!important}
.qs-buy{margin:0!important;padding:0!important}
.qs-btn{font-size:18px!important;height:42px!important;border-radius:12px!important;width:100%;display:flex!important;align-items:center!important;justify-content:center!important;line-height:1!important;padding:0!important}
`;
export const Page: React.FC = () => {
  const t = useT();
  const come = T.cards
    .map((at, i) => {
      const p = pop(t, at - 3, 14);
      return p >= 0.999 ? "" : `.qs-card:nth-child(${i + 1}){opacity:${clamp01(go(t, at - 3, 6)).toFixed(3)}!important;transform:translateY(${(90 * (1 - p)).toFixed(1)}px) scale(${(0.8 + 0.2 * p).toFixed(4)})!important}`;
    })
    .join("");
  return (
    <Space
      room={room}
      under={[500, 690]}
      faces={{
        page: (
          <div style={{ width: CSS.w, height: HIGH, zoom: CSS.zoom, background: "#0b1316" }}>
            <Shop w={CSS.w} h={HIGH} theme="aurora" css={LOOK + come} />
          </div>
        ),
      }}
    />
  );
};
