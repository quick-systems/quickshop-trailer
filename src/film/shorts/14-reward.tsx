import * as THREE from "three";
import { f, Headline, useT, type Short } from "../brand/kit";
import { decal, flight, glow, hold, itemOf, px, shine, solid, stand, v3, type Leg } from "../brand/set";
import { roomOf, Space } from "../brand/space";
import { ART, HAIR, ItemArt, itemFile, Mono, Panel, Swap } from "../brand/ui";
import { rendererOf } from "../gl/engine";
import { aim } from "../gl/orbit";
import { clamp01, decay, go, mix, pop, SURGE, SWING } from "../kit/ease";

// The letters of a code come down on a black mirror one by one. The order behind them gets cheaper, turns over, and its other side is a voucher that is torn open for a free rank.
const WORD = "THANKS";
const KEYS = [-30, -28, -26, -9, f(0.5) - 7, f(1.5) - 7];
const T = { rise: f(2.4), drop: f(4.5), flip: f(7.5), tear: f(10.5), near: f(13) };
const END_AT = f(15.5);
const FLOOR = px(0, 1500).y;
const SHEET = { w: 868, h: 560, r: 48 };
const TICKET = { w: 560, h: 600, stub: 176 };
const HIGH = 130;
// Every letter takes its part of one gradient over the whole word.
const shade = (i: number) => `#${new THREE.Color("#c084fc").lerp(new THREE.Color("#f3e8ff"), i / WORD.length).getHexString()}`;

const room = roomOf(
  { order: SHEET, ticket: { w: TICKET.w, h: TICKET.h, r: 0, dense: 2 }, stub: { w: TICKET.w, h: TICKET.stub, r: 0, dense: 2 } },
  ({ scene, camera, card, map, picture }) => {
    scene.fog = new THREE.Fog("#050507", 20, 46);
    const letters = [...WORD].map((c, i) => solid(c, HIGH, { wash: [shade(i), shade(i + 1)], depth: 0.6, bevel: 0.022 }));
    // They go through the mirror, not into the room below it.
    rendererOf().localClippingEnabled = true;
    letters.forEach((l) => (l.look.clippingPlanes = [new THREE.Plane(v3(0, 1, 0), -FLOOR)]));
    const wide = letters.reduce((w, l) => w + l.width, 0) + 0.15 * (WORD.length - 1);
    let x = -0.02 - wide / 2;
    const homes = letters.map((l) => {
      const at = x + l.width / 2;
      x += l.width + 0.15;
      return at;
    });
    const order = card("order");
    const ticket = new THREE.Group();
    const [main, stub] = [decal(TICKET.w, TICKET.h, map("ticket")), decal(TICKET.w, TICKET.stub, map("stub"))];
    ticket.add(main, stub);
    const gem = itemOf(picture("gem"), ART["vip-rank"]);
    const back = glow(24, 20, "#7c2fe0", 0.4, 2.1);
    const halo = glow(9, 9, "#a855f7", 0, 2.1);
    scene.add(back, ...letters, order, ticket, halo, gem);
    const legs: Leg[] = [
      { at: -20, to: { at: v3(-0.9, FLOOR + 1.3, 0), dist: 10.9, yaw: -34, pitch: 4, roll: -2, x: 0, y: 150 }, by: { yaw: 0.7, dist: 0.0092, along: [0.022, 0, 0] } },
      { at: T.rise - 4, to: { at: v3(0, -0.9, 0), dist: 17, yaw: 15, pitch: 7, roll: 0, x: 0, y: 84 }, by: { yaw: -1.05, dist: -0.002 }, long: 18 },
      { at: T.drop - 3, to: { at: v3(0, -0.9, 0), dist: 16.4, yaw: -16, pitch: 3, roll: 0, x: 0, y: 92 }, by: { yaw: 0.95, dist: -0.002 }, long: 18 },
      { at: T.flip - 3, to: { at: v3(0, -0.8, 0), dist: 16.8, yaw: 17, pitch: 5, roll: 0, x: 0, y: 80 }, by: { yaw: -1.1, dist: -0.002 }, long: 20 },
      { at: T.tear - 3, to: { at: v3(0, -0.8, 0), dist: 16.4, yaw: -16, pitch: -2, roll: 0, x: 0, y: 84 }, by: { yaw: 1.05, dist: -0.002 }, long: 18 },
      { at: T.near - 3, to: { at: v3(0, -0.8, 0), dist: 15.9, yaw: 14, pitch: 4, roll: 0, x: 0, y: 90 }, by: { yaw: -1.05, dist: -0.002 }, long: 18 },
    ];
    return {
      floor: FLOOR,
      gloss: 0.45,
      pose: (t) => {
        const boom = go(t, T.rise - 4, 18, SURGE);
        const last = go(t, T.flip - 3, 20, SURGE);
        const kick = Math.max(...KEYS.map((k) => decay(t, k + 7, 8)));
        const o = flight(t, legs);
        aim(camera, { ...o, at: o.at.clone().add(v3(0, -0.05 * kick, 0)) });
        letters.forEach((l, i) => {
          const at = KEYS[i];
          const drop = clamp01((t - at) / 7);
          // When the order turns over, the letters sink through the mirror.
          const sink = go(t, T.flip - 7 + i, 9, (k) => k * k);
          l.visible = t >= at && sink < 1;
          stand(l, { x: homes[i], y: FLOOR + HIGH / 200 + 0.03 + 7 * (1 - drop) ** 1.6 - 3 * sink, z: 1.2 + 0.1 * (i % 2), ry: -16 * (1 - drop) + 5 * Math.sin(i * 2.1), rz: 9 * (1 - drop) * (i % 2 ? 1 : -1) });
          l.look.own.value = 0.94 + 0.4 * decay(t, at + 7, 12) + 0.6 * decay(t, T.drop, 18);
        });
        const up = go(t, T.rise - 2, 16, SURGE);
        const turn = go(t, T.flip - 2, 19, SURGE);
        const bob = 0.06 * Math.sin(t * 0.06);
        const middle = px(506, mix(965, 1120, last));
        order.visible = t >= T.rise - 2 && turn < 0.5;
        stand(order, { x: middle.x, y: middle.y - 3 * (1 - up) + bob, z: -1.6 - 26 * (1 - up) + 2 * Math.sin(Math.PI * turn), rx: -30 * (1 - up), ry: 180 * turn });
        order.front.own.value = 0.92 + 0.3 * decay(t, T.drop + 2, 20);
        shine(order, t, [T.rise + 8, T.drop + 2, T.drop + f(1.5)]);
        const torn = go(t, T.tear, 20, (k) => 1 - (1 - k) ** 2.2);
        const pull = decay(t, T.tear - 5, 9);
        ticket.visible = turn >= 0.5;
        stand(ticket, { x: middle.x, y: middle.y + bob + 0.3, z: -0.2 + 2 * Math.sin(Math.PI * turn), ry: 180 * turn - 180, rz: -4 * last + 2 * pull + 1.5 * Math.sin(t * 0.09), s: 1.12 });
        stand(main, { x: 0, y: TICKET.stub / 200 });
        stand(stub, { x: 1.5 * torn, y: -TICKET.h / 200 - 1.1 * torn - 7 * torn ** 2, z: 1.4 * torn, rz: -36 * torn, rx: 44 * torn, ry: 18 * torn });
        // In the end the ticket stands flat in front of the lens and becomes the button.
        const flat = go(t, END_AT - 10, 9, SWING);
        if (flat > 0) hold(ticket, camera, o, { x: 540, y: 1078 + 88 * 0.98, depth: 12, k: 0.98 }, flat);
        const free = pop(t, T.tear + 2, 16) * (1 - go(t, END_AT - 11, 7, (k) => k * k));
        gem.visible = t >= T.tear + 2 && free > 0.01;
        const over = v3(middle.x + 0.95, middle.y + 1.7 + 0.7 * free + bob, 1.5 * free + 0.2);
        stand(gem, { x: over.x, y: over.y, z: over.z, ry: 34 * Math.sin((t - T.tear) * 0.09) + 360 * go(t, T.tear + 2, 24) + 360 * go(t, T.near, 22), rx: -6, s: 0.1 + 2.65 * free });
        halo.position.copy(over).z -= 0.9;
        halo.power.value = 0.55 * clamp01(free) + 0.8 * decay(t, T.tear + 6, 18);
        back.position.set(4 * Math.sin(t * 0.08), 0.2, -6);
        back.power.value = 0.26 + 0.18 * boom + 0.4 * decay(t, T.drop, 20) + 0.4 * decay(t, T.tear + 4, 24);
        return { focus: o.dist + (boom < 0.5 ? -1 : 0), aperture: mix(0.13, 0.05, boom), x: o.x, y: o.y, bloom: 0.08 };
      },
    };
  },
  { pictures: { gem: itemFile("vip-rank") } },
);

// Paper with holes where it is torn: `foot` for the part whose lower edge has them, otherwise the upper one.
const holes = (foot: boolean) => {
  const y = foot ? "100%" : "0%";
  return `radial-gradient(circle at 50% ${y}, transparent 10px, #000 11px) 0 0 / 35px 100%`;
};
const paper: React.CSSProperties = { position: "absolute", inset: 0, color: "#fff", fontFamily: '"Geist Flex", "Geist"', background: "repeating-linear-gradient(118deg, rgba(216,180,254,.07) 0 2px, transparent 2px 15px), linear-gradient(155deg, #5b2a9c, #2b1550 58%, #1a0d2c)" };

export const Reward: React.FC = () => {
  const t = useT();
  const on = go(t, T.drop - 6, 8);
  return (
      <Space
        room={room}
        faces={{
          order: (
            <Panel r={48} hot={0.5 * on}>
              <div style={{ position: "absolute", left: 52, right: 52, top: 48, display: "flex", alignItems: "center", gap: 34 }}>
                <ItemArt id="mvp-rank" h={132} />
                <div style={{ flex: 1, fontSize: 60, fontWeight: 610, letterSpacing: "-0.045em" }}>MVP rank</div>
                <div style={{ fontSize: 48, fontWeight: 540, letterSpacing: "-0.035em", color: "rgba(255,255,255,.62)" }}>$9.99</div>
              </div>
              <div style={{ position: "absolute", left: 52, right: 52, top: 216, height: 2, background: HAIR }} />
              <div style={{ position: "absolute", left: 54, right: 54, top: 244, display: "flex", justifyContent: "space-between", fontSize: 44, fontWeight: 540, letterSpacing: "-0.03em", color: "#d8b4fe", opacity: 0.25 + 0.75 * on }}>
                <span>Code {WORD}</span>
                <span>{on > 0.4 ? "-20%" : ""}</span>
              </div>
              <div style={{ position: "absolute", left: 54, right: 54, bottom: 38, display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
                <span style={{ fontSize: 44, fontWeight: 480, letterSpacing: "-0.025em", color: "rgba(255,255,255,.62)", paddingBottom: 26 }}>Total</span>
                <Swap of={["$9.99", "$7.99"]} at={[T.drop]} w={500} h={176} right style={{ fontSize: 158, fontWeight: 620, letterSpacing: "-0.055em" }} />
              </div>
            </Panel>
          ),
          ticket: (
            <div style={{ ...paper, borderRadius: "44px 44px 0 0", boxShadow: "inset 0 3px 0 rgba(233,213,255,.5), inset 3px 0 0 rgba(192,132,252,.4), inset -3px 0 0 rgba(192,132,252,.4)", WebkitMask: holes(true), mask: holes(true) }}>
              <div style={{ position: "absolute", left: 48, top: 44, fontSize: 38, fontWeight: 520, letterSpacing: "-0.02em", color: "rgba(233,213,255,.75)" }}>Voucher</div>
              <div style={{ position: "absolute", left: 46, bottom: 60 }}>
                <div style={{ fontSize: 108, fontWeight: 640, letterSpacing: "-0.055em", lineHeight: 1 }}>VIP rank</div>
                <div style={{ fontSize: 50, fontWeight: 520, letterSpacing: "-0.03em", color: "#d8b4fe", marginTop: 12 }}>No payment needed</div>
              </div>
            </div>
          ),
          stub: (
            <div style={{ ...paper, background: "linear-gradient(155deg, #3a1c66, #1a0d2c)", borderRadius: "0 0 44px 44px", boxShadow: "inset 0 -3px 0 rgba(192,132,252,.4), inset 3px 0 0 rgba(192,132,252,.4), inset -3px 0 0 rgba(192,132,252,.4)", WebkitMask: holes(false), mask: holes(false), display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Mono size={49} colour="#e9d5ff" style={{ fontWeight: 600 }}>VCH-9F3A1C7B20DE</Mono>
            </div>
          ),
        }}
      />
  );
};

const View: Short["View"] = ({ end }) => (
  <>
    <Reward />
    <Headline rows={["Reward your", "community."]} at={-11} out={T.flip - 5} />
    <Headline rows={["Or give a rank", "for free."]} at={T.flip + 2} out={end - 8} />
  </>
);

export const reward: Short = {
  id: "short-14-reward",
  beats: 15.5,
  hits: [KEYS[4] + 7, KEYS[5] + 7, T.rise + 8, T.drop, T.flip + 6, T.tear, T.near],
  out: { kind: "morph", rect: { x: 540, y: 1078, w: 549, h: 588, r: 44 } },
  View,
  cues: () => [
    ...KEYS.slice(4).map((at, i) => ({ at: at + 7, sound: "thud" as const, event: `the letter ${WORD[i + 4]} lands`, gain: -3 })),
    { at: T.rise - 4, to: T.rise + 12, sound: "whoosh", event: "the order comes up behind the code", gain: -3 },
    { at: T.drop, sound: "chime", event: "the price goes down", gain: -2 },
    { at: T.flip - 2, to: T.flip + 14, sound: "whoosh", event: "the order turns over and is a voucher", gain: -2 },
    { at: T.tear, sound: "pop", event: "the voucher is torn open", gain: -1 },
    { at: T.tear + 4, sound: "rankup", event: "a free rank", gain: -3, duck: 1.5 },
    { at: T.near - 3, to: T.near + 12, sound: "whoosh", event: "the camera comes around", gain: -8 },
  ],
};
