import * as THREE from "three";
import { f, shortOf, useT } from "../brand/kit";
import { bodyOf, decal, flight, glow, itemOf, mark, polished, px, shine, solid, stand, sway, v3, type Leg } from "../brand/set";
import { roomOf, Space } from "../brand/space";
import { ART, GREEN, HAIR, ItemArt, itemFile, Mono, Panel, Swap } from "../brand/ui";
import { rendererOf } from "../gl/engine";
import { aim } from "../gl/orbit";
import { clamp01, decay, go, mix, pop, SURGE } from "../kit/ease";

// The letters of a code stand on a black mirror. The order behind them gets cheaper, turns over, and its other side is a voucher that is torn open for a free rank.
const WORD = "THANKS";
const KEYS = [-34, -31, -28, -25, -14, -9];
const T = { rise: -8, drop: f(1.75), flip: f(5), tear: f(7.75), near: f(10.25), last: f(13) };
const FLOOR = px(0, 1500).y;
const SHEET = { w: 868, h: 650, r: 50 };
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
      { at: -20, to: { at: v3(-0.5, FLOOR + 2.1, 0), dist: 14.6, yaw: -30, pitch: 5, roll: -2, x: 0, y: 120 }, by: { yaw: 0.7, dist: 0.0022, along: [0.022, 0, 0] } },
      { at: T.rise - 4, to: { at: v3(0, -0.9, 0), dist: 17, yaw: 15, pitch: 7, roll: 0, x: 0, y: 84 }, by: { yaw: -1.05, dist: -0.002 }, long: 18 },
      { at: T.drop - 3, to: { at: v3(0, -0.9, 0), dist: 16.7, yaw: -16, pitch: 3, roll: 0, x: 0, y: 92 }, by: { yaw: 0.95, dist: -0.002 }, long: 18 },
      { at: T.flip - 3, to: { at: v3(0, -0.8, 0), dist: 16.8, yaw: 17, pitch: 5, roll: 0, x: 0, y: 80 }, by: { yaw: -1.1, dist: -0.002 }, long: 20 },
      { at: T.tear - 3, to: { at: v3(0, -0.8, 0), dist: 16.4, yaw: -16, pitch: -2, roll: 0, x: 0, y: 84 }, by: { yaw: 1.05, dist: -0.002 }, long: 18 },
      { at: T.near - 3, to: { at: v3(0, -0.8, 0), dist: 15.9, yaw: 14, pitch: 4, roll: 0, x: 0, y: 90 }, by: { yaw: -1.05, dist: -0.002 }, long: 18 },
      { at: T.last - 3, to: { at: v3(0, -0.8, 0), dist: 16.4, yaw: -15, pitch: 6, roll: 0, x: 0, y: 84 }, by: { yaw: 1.05, dist: -0.002 }, long: 18 },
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
        const middle = px(506, mix(1004, 1132, last));
        order.visible = t >= T.rise - 2 && turn < 0.5;
        stand(order, { x: middle.x, y: middle.y - 3 * (1 - up) + bob, z: -1.6 - 26 * (1 - up) + 2 * Math.sin(Math.PI * turn), rx: -30 * (1 - up), ry: 180 * turn });
        order.front.own.value = 0.92 + 0.3 * decay(t, T.drop + 2, 20);
        shine(order, t, [T.rise + 8, T.drop + 2, T.drop + f(1.5)]);
        const torn = go(t, T.tear, 20, (k) => 1 - (1 - k) ** 2.2);
        const pull = decay(t, T.tear - 5, 9);
        ticket.visible = turn >= 0.5;
        stand(ticket, { x: middle.x, y: middle.y + bob + 0.3, z: -0.2 + 2 * Math.sin(Math.PI * turn), ry: 180 * turn - 180, rz: -4 * last + 2 * pull + 1.5 * Math.sin(t * 0.09), s: 1.2 });
        stand(main, { x: 0, y: TICKET.stub / 200 });
        stand(stub, { x: 1.5 * torn, y: -TICKET.h / 200 - 1.1 * torn - 7 * torn ** 2, z: 1.4 * torn, rz: -36 * torn, rx: 44 * torn, ry: 18 * torn });
        const free = pop(t, T.tear + 2, 16);
        gem.visible = t >= T.tear + 2 && free > 0.01;
        const over = v3(middle.x + 0.95, middle.y + 1.7 + 0.7 * free + bob, 1.5 * free + 0.2);
        stand(gem, { x: over.x, y: over.y, z: over.z, ry: 34 * Math.sin((t - T.tear) * 0.09) + 360 * go(t, T.tear + 2, 24) + 360 * go(t, T.near, 22) + 360 * go(t, T.last, 22), rx: -6, s: 0.1 + 2.65 * free });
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

const Reward: React.FC = () => {
  const t = useT();
  const on = go(t, T.drop - 6, 8);
  return (
      <Space
        room={room}
        faces={{
          order: (
            <Panel r={48} hot={0.5 * on}>
              <div style={{ position: "absolute", left: 52, right: 52, top: 48, display: "flex", alignItems: "center", gap: 34 }}>
                <ItemArt id="mvp-rank" h={158} />
                <div style={{ flex: 1, fontSize: 68, fontWeight: 610, letterSpacing: "-0.045em" }}>MVP rank</div>
                <div style={{ fontSize: 56, fontWeight: 540, letterSpacing: "-0.035em", color: "rgba(255,255,255,.62)" }}>$9.99</div>
              </div>
              <div style={{ position: "absolute", left: 52, right: 52, top: 244, height: 2, background: HAIR }} />
              <div style={{ position: "absolute", left: 54, right: 54, top: 276, display: "flex", justifyContent: "space-between", fontSize: 54, fontWeight: 560, letterSpacing: "-0.03em", color: "#d8b4fe", opacity: 0.25 + 0.75 * on }}>
                <span>Code {WORD}</span>
                <span>{on > 0.4 ? "-20%" : ""}</span>
              </div>
              <div style={{ position: "absolute", left: 54, right: 54, bottom: 40, display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
                <span style={{ fontSize: 52, fontWeight: 480, letterSpacing: "-0.025em", color: "rgba(255,255,255,.62)", paddingBottom: 30 }}>Total</span>
                <Swap of={["$9.99", "$7.99"]} at={[T.drop]} w={560} h={204} right style={{ fontSize: 184, fontWeight: 620, letterSpacing: "-0.055em" }} />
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

// The same code in the owner's hands. It gets a number of uses and a last day, and under it stands one block for every use. The hundredth closes it.
const USES = 100;
const [COLS, ROWS] = [10, 10];
const L = { max: f(0.75), ends: f(2), fill: [f(3.5), f(4.5), f(5.5), f(6.5), f(7.5), f(8.25)], full: f(9), near: f(10.25) };
const WAVES = [0, 9, 24, 43, 64, 83, 100];
const usedAt = (i: number) => {
  const n = WAVES.findIndex((w, k) => i >= w && i < WAVES[k + 1]);
  return L.fill[n] + ((i - WAVES[n]) / (WAVES[n + 1] - WAVES[n])) * 8;
};
const limits = roomOf({ code: { w: 868, h: 376, r: 48 } }, ({ scene, camera, card }) => {
  const code = card("code");
  const look = polished({ color: "#ffffff", roughness: 0.3 }, 0.62, 0.5);
  const [wide, high] = [8.68 / COLS, 4.3 / ROWS];
  const blocks = mark(new THREE.InstancedMesh(bodyOf(wide - 0.12, high - 0.1, 0.42, 0.07), look, USES), 8.68, 4.3);
  blocks.frustumCulled = false;
  const back = glow(28, 24, "#7c2fe0", 0.36, 2.1);
  const lamp = glow(14, 8, "#a855f7", 0, 2);
  scene.add(back, lamp, code, blocks);
  const middle = px(506, 1306);
  const one = new THREE.Object3D();
  const [dark, lit, spent] = [new THREE.Color("#1d1728"), new THREE.Color("#a855f7"), new THREE.Color("#4a3a63")];
  const tone = new THREE.Color();
  const legs = sway([0, L.ends, L.fill[1], L.fill[4], L.near], { dist: 16.8, yaw: 17, pitch: 7, side: -1 });
  return {
    pose: (t) => {
      const o = flight(t, legs);
      aim(camera, o);
      const full = decay(t, L.full, 18);
      stand(code, { ...px(506, 862), z: 0.5 * full + 0.2 * Math.max(decay(t, L.max, 12), decay(t, L.ends, 12)) });
      shine(code, t, [L.max, L.ends, L.full, L.near]);
      code.front.own.value = 0.94 + 0.4 * full;
      stand(blocks, middle);
      const over = go(t, L.full + 4, 12);
      for (let i = 0; i < USES; i++) {
        const [col, row] = [i % COLS, Math.floor(i / COLS)];
        const at = usedAt(i);
        const on = go(t, at, 4);
        const jump = Math.sin(Math.PI * clamp01((t - at + 3) / 10));
        const wave = Math.sin(Math.PI * clamp01((t - L.full - 0.6 * (col + row)) / 12)) + 0.7 * Math.sin(Math.PI * clamp01((t - L.near - 0.7 * (COLS - col + row)) / 14));
        const rise = go(t, -8 + 0.5 * (col + row), 12);
        one.position.set((col - (COLS - 1) / 2) * wide, ((ROWS - 1) / 2 - row) * high, 1.1 * jump + 0.7 * wave - 5 * (1 - rise));
        one.rotation.set(-0.7 * jump, 0, 0);
        one.updateMatrix();
        blocks.setMatrixAt(i, one.matrix);
        blocks.setColorAt(i, tone.copy(dark).lerp(lit, on).lerp(spent, 0.75 * over).multiplyScalar(1 + 0.9 * jump + 0.5 * wave));
      }
      blocks.instanceMatrix.needsUpdate = true;
      blocks.instanceColor!.needsUpdate = true;
      const now = L.fill.filter((k) => t >= k).length;
      lamp.position.set(middle.x, middle.y + 2.2 - 0.75 * now, -0.6);
      lamp.power.value = (now ? 0.3 + 0.5 * decay(t, L.fill[now - 1], 14) : 0.1) * (1 - 0.6 * over) + 0.9 * full;
      back.position.set(4 * Math.sin(t * 0.09), 0, -5);
      back.power.value = 0.34 + 0.3 * full;
      return { focus: o.dist, aperture: 0.05, x: o.x, y: o.y, bloom: 0.08 };
    },
  };
});
const typed = (text: string, t: number, at: number) => text.slice(0, Math.max(0, Math.floor((t - at + 6) / 2.2)));
const Limits: React.FC = () => {
  const t = useT();
  const used = Array.from({ length: USES }, (_, i) => usedAt(i)).filter((at) => t >= at + 1).length;
  const full = t >= L.full;
  const field = (label: string, value: string, at: number) => (
    <div style={{ flex: 1, height: 158, borderRadius: 34, background: "#050507", boxShadow: `inset 0 0 0 3px ${t >= at - 6 && t < at + 14 ? "#a855f7" : HAIR}`, padding: "20px 30px", boxSizing: "border-box" }}>
      <div style={{ fontSize: 40, fontWeight: 480, letterSpacing: "-0.02em", lineHeight: 1.1, color: "rgba(255,255,255,.62)" }}>{label}</div>
      <div style={{ fontSize: 70, fontWeight: 620, letterSpacing: "-0.05em", lineHeight: 1.1 }}>{typed(value, t, at)}</div>
    </div>
  );
  return (
    <Space
      room={limits}
      faces={{
        code: (
          <Panel r={48} hot={0.4 + 0.6 * decay(t, L.full, 20)}>
            <div style={{ position: "absolute", left: 46, right: 46, top: 32, height: 118, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <Mono size={82} colour="#e9d5ff" style={{ fontWeight: 640, letterSpacing: "-0.03em" }}>{WORD}</Mono>
              <span style={{ fontSize: 58, fontWeight: 600, letterSpacing: "-0.045em", fontVariantNumeric: "tabular-nums", color: full ? "#d8b4fe" : GREEN }}>{full ? "Used up" : used ? `${used} used` : "Active"}</span>
            </div>
            <div style={{ position: "absolute", left: 36, right: 36, bottom: 34, display: "flex", gap: 24 }}>
              {field("Max uses", "100", L.max)}
              {field("Ends", "Jan 31", L.ends)}
            </div>
          </Panel>
        ),
      }}
    />
  );
};

export const short14 = shortOf({
  id: "short-14-reward",
  out: { kind: "morph", rect: { x: 496, y: 866, w: 892, h: 404, r: 48 } },
  parts: [
    {
      id: "reward",
      Act: Reward,
      at: 0,
      says: [
        { rows: ["Reward your", "community."], out: 4.6 },
        { rows: ["Or give a rank", "for free."], at: 5.3 },
      ],
      hits: [T.drop, T.flip + 6, T.tear, T.near, T.last],
      cues: [
        { at: 0, sound: "thud", event: "the last letter stands", gain: -4 },
        { at: T.drop, sound: "chime", event: "the price goes down", gain: -2 },
        { at: T.flip - 2, to: T.flip + 14, sound: "whoosh", event: "the order turns over and is a voucher", gain: -2 },
        { at: T.tear, sound: "pop", event: "the voucher is torn open", gain: -1 },
        { at: T.tear + 4, sound: "rankup", event: "a free rank", gain: -3, duck: 1.5 },
        ...[T.near, T.last].map((at) => ({ at: at - 3, to: at + 12, sound: "whoosh" as const, event: "the camera comes around", gain: -8 })),
      ],
    },
    {
      id: "limits",
      Act: Limits,
      at: 16,
      way: { kind: "through", spot: { x: 506, y: 1080 }, solid: true },
      says: [{ rows: ["Set a limit", "and an end."] }],
      hits: [L.max, L.ends, ...L.fill, L.full, L.near],
      cues: [
        ...[L.max, L.ends].flatMap((at) => [0, 3, 6].map((d) => ({ at: at - 3 + d, sound: "key" as const, event: "a value is typed", gain: -4 }))),
        ...L.fill.flatMap((at, i) => [0, 4].map((d) => ({ at: at + d, sound: "pop" as const, event: "more uses", gain: -7 + 0.5 * i }))),
        { at: L.full, sound: "impact", event: "the hundredth use closes the code", gain: -2, duck: 2 },
        { at: L.near, to: L.near + 16, sound: "sweep", event: "a wave runs over the blocks", gain: -6 },
      ],
    },
  ],
});
