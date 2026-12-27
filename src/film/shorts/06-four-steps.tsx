import * as THREE from "three";
import { Img, staticFile } from "remotion";
import { FontAwesomeIcon } from "@/../node_modules/@fortawesome/react-fontawesome";
import { faCheck, faCubes, faPalette, faPlug, faStore } from "@/../node_modules/@fortawesome/free-solid-svg-icons";
import { f, shortOf, useT } from "../brand/kit";
import { bodyOf, flight, glow, mark, polished, px, shine, stand, sway, v3, type Leg } from "../brand/set";
import { roomOf, Space } from "../brand/space";
import { Button, GREEN, HAIR, ItemArt, Mono, Panel, Stripe, Swap, TEAL, type ItemId } from "../brand/ui";
import { product, type ProductId } from "../parts/demo";
import { aim, type Orbit } from "../gl/orbit";
import { clamp01, decay, go, pop, SURGE } from "../kit/ease";

// One flight without a cut past four panels that stand behind each other. Each of them does its step as the camera arrives.
const AT = [f(0.75), f(4.5), f(8.25), f(12)];
const DONE = AT.map((a) => a + 26);
const LIVE = f(14.75);
const FACE = { w: 836, h: 810, r: 50 };
const PLACE = [v3(-0.35, -1.2, 0), v3(4.6, 0.4, -15), v3(-3.8, 2.6, -31), v3(2.2, 3.4, -46)];
const TURN = [10, -24, 24, -9];

const room = roomOf({ a: FACE, b: FACE, c: FACE, d: FACE }, ({ scene, camera, card }) => {
  scene.fog = new THREE.Fog("#050507", 18, 78);
  const cards = (["a", "b", "c", "d"] as const).map((n) => card(n));
  const lights = PLACE.map((p) => Object.assign(glow(17, 15, "#7c2fe0", 0, 2.1)).translateX(p.x).translateY(p.y).translateZ(p.z - 2.8));
  scene.add(...cards, ...lights);
  // Every step is seen from another side: along its left edge, from above, from below, and at last straight on.
  const front = (i: number, more: Partial<Orbit>): Orbit => ({ at: PLACE[i].clone(), dist: 16.2, yaw: TURN[i] * 0.5, pitch: 1.5, roll: 0, x: -34, y: 104, ...more });
  const legs: Leg[] = [
    { at: -20, to: { at: v3(1.6, 0.2, -5), dist: 21, yaw: -30, pitch: 12, roll: -4, x: -10, y: 40 }, by: { dist: -0.012, yaw: 0.35 } },
    { at: AT[0] - 8, to: front(0, { yaw: -9, pitch: 5, dist: 16.8 }), by: { yaw: 0.4, dist: -0.0012, y: 2 }, long: 24 },
    { at: AT[1] - 13, to: front(1, { yaw: -26, pitch: 9 }), by: { yaw: 0.4, x: -1.9, dist: -0.0008 }, long: 25 },
    { at: AT[2] - 13, to: front(2, { yaw: 26, pitch: -5 }), by: { yaw: -0.4, x: 1.6, y: 1.4 }, long: 25 },
    { at: AT[3] - 13, to: front(3, { yaw: -20, pitch: 3 }), by: { yaw: 0.4, y: 1.5, x: -1.2, dist: -0.0008 }, long: 25 },
  ];
  return {
    pose: (t) => {
      const o = flight(t, legs);
      aim(camera, o);
      const n = AT.filter((a) => t >= a - 6).length - 1;
      cards.forEach((c, i) => {
        const lit = go(t, AT[i] - 6, 10);
        const passed = i < 3 ? go(t, AT[i + 1] - 14, 11, (x) => x * x) : 0;
        const hit = decay(t, AT[i] + 14, 18);
        // What the camera leaves behind swings out of its way.
        stand(c, { x: PLACE[i].x - (i % 2 ? -1 : 1) * 7.5 * passed, y: PLACE[i].y - 1.2 * passed, z: PLACE[i].z + 0.35 * hit, ry: TURN[i] + (i % 2 ? -1 : 1) * 55 * passed, rx: 3 });
        c.visible = passed < 0.98;
        c.front.own.value = Math.max(i ? 0.42 : 0.8, 0.42 + 0.52 * lit) + 0.2 * hit;
        shine(c, t, i < 3 ? [AT[i] + 2, DONE[i]] : [AT[i] + 2, LIVE]);
        lights[i].power.value = (0.1 + 0.42 * lit + 0.6 * decay(t, i < 3 ? DONE[i] : LIVE, 22)) * (1 - passed);
        lights[i].position.x = PLACE[i].x + 2.6 * Math.sin(t * 0.08 + i);
      });
      const reach = camera.position.distanceTo(cards[Math.max(0, n)].position);
      return { focus: reach, aperture: 0.17, x: o.x, y: o.y, bloom: 0.07 };
    },
  };
});

const Step: React.FC<{ n: number; icon: React.ComponentProps<typeof FontAwesomeIcon>["icon"]; title: string; done: number; children: React.ReactNode }> = ({ n, icon, title, done, children }) => (
  <Panel r={50} hot={done}>
    <div style={{ position: "absolute", left: 52, right: 52, top: 46, display: "flex", alignItems: "center", gap: 28 }}>
      <span style={{ width: 104, height: 104, borderRadius: 28, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(168,85,247,.14)", boxShadow: `inset 0 0 0 2px rgba(192,132,252,${0.25 + 0.4 * done})`, color: "#d8c2ff", fontSize: 46 }}>
        <FontAwesomeIcon icon={icon} />
      </span>
      <span style={{ flex: 1, fontSize: 68, fontWeight: 620, letterSpacing: "-0.045em", whiteSpace: "nowrap" }}>{title}</span>
      <Mono size={40} colour="rgba(255,255,255,.34)">0{n}</Mono>
    </div>
    <div style={{ position: "absolute", left: 52, right: 52, top: 190, bottom: 48 }}>{children}</div>
  </Panel>
);
export const Row: React.FC<{ label: string; children: React.ReactNode; w?: string; h?: number }> = ({ label, children, w = "100%", h = 88 }) => (
  <div style={{ width: w }}>
    <div style={{ fontSize: 36, fontWeight: 480, letterSpacing: "-0.015em", color: "rgba(255,255,255,.58)", marginBottom: 8 }}>{label}</div>
    <div style={{ height: h, borderRadius: 22, display: "flex", alignItems: "center", padding: "0 28px", fontSize: h * 0.455, fontWeight: 520, background: "rgba(255,255,255,.04)", boxShadow: `inset 0 0 0 2px ${HAIR}`, whiteSpace: "nowrap" }}>{children}</div>
  </div>
);
const Tick: React.FC<{ p: number }> = ({ p }) => (
  <span style={{ width: 60, height: 60, borderRadius: "50%", flex: "none", display: "flex", alignItems: "center", justifyContent: "center", background: "#4ade80", color: "#050507", fontSize: 30, transform: `scale(${p.toFixed(3)})` }}>
    <FontAwesomeIcon icon={faCheck} />
  </span>
);

const THEMES = ["aurora", "neon", "daylight", "blocky"] as const;
const FourSteps: React.FC = () => {
  const t = useT();
  const done = DONE.map((a) => go(t, a, 8));
  const typed = (text: string, at: number, each = 1.1) => text.slice(0, Math.max(0, Math.floor((t - at) / each)));
  const [, b, c, d] = AT;
  // The choice runs over the themes and stays on the last one it comes to.
  const picked = 0;
  const hover = t < b + 4 ? -1 : t < b + 10 ? 1 : t < b + 16 ? 3 : t < b + 21 ? 2 : picked;
  return (
      <Space
        room={room}
        faces={{
          a: (
            <Step n={1} icon={faStore} title="Create a shop" done={done[0]}>
              <Row h={112} label="Shop name">{typed("Blockhaven", 2, 2)}</Row>
              <div style={{ display: "flex", gap: 24, marginTop: 28 }}>
                <Row h={112} label="Language">English</Row>
                <Row h={112} label="Currency">USD</Row>
              </div>
              <Button kind="violet" size={50} press={decay(t, DONE[0] - 2, 10)} style={{ height: 128, marginTop: 44 }}>{t < DONE[0] ? "Create shop" : "Created"}</Button>
            </Step>
          ),
          b: (
            <Step n={2} icon={faPalette} title="Pick a theme" done={done[1]}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 22, height: "100%" }}>
                {THEMES.map((name, i) => {
                  const on = i === picked ? pop(t, DONE[1] - 2, 12) : 0;
                  const over = i === hover ? 1 : 0;
                  return (
                    <div key={name} style={{ position: "relative", borderRadius: 24, overflow: "hidden", background: "#0b0a10", boxShadow: `0 0 0 ${2 + 5 * Math.max(over, on)}px ${over || on ? "#a855f7" : "rgba(255,255,255,.12)"}`, opacity: i !== picked && t > DONE[1] ? 0.4 : over || t > DONE[1] ? 1 : 0.7 }}>
                      <Img src={staticFile(`themes/${name}-tall.jpg`)} style={{ position: "absolute", left: "8%", top: 0, width: "84%", maskImage: "linear-gradient(#000 60%, transparent 92%)" }} />
                      <span style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 58, padding: "0 20px", display: "flex", alignItems: "center", background: "#17131f", fontSize: 36, fontWeight: 560, letterSpacing: "-0.03em", textTransform: "capitalize" }}>{name}</span>
                      {i === picked ? <span style={{ position: "absolute", right: 16, top: 16 }}><Tick p={on} /></span> : null}
                    </div>
                  );
                })}
              </div>
            </Step>
          ),
          c: (
            <Step n={3} icon={faCubes} title="Add products" done={done[2]}>
              <div style={{ display: "flex", gap: 34, alignItems: "center", height: 304, borderRadius: 32, background: "rgba(255,255,255,.035)", boxShadow: `inset 0 0 0 2px ${HAIR}`, padding: "0 40px", transform: `translateY(${(1 - pop(t, c - 2, 16)) * 70}px)`, opacity: clamp01(go(t, c - 3, 6)) }}>
                <ItemArt id="mvp-rank" h={228} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 66, fontWeight: 610, letterSpacing: "-0.04em" }}>MVP rank</div>
                  <div style={{ fontSize: 60, fontWeight: 560, letterSpacing: "-0.03em", color: "#d8b4fe", marginTop: 6 }}>$9.99</div>
                </div>
              </div>
              <div style={{ fontSize: 36, fontWeight: 480, letterSpacing: "-0.015em", color: "rgba(255,255,255,.58)", margin: "34px 0 12px" }}>Command to run</div>
              <div style={{ height: 126, borderRadius: 26, display: "flex", alignItems: "center", gap: 12, padding: "0 22px", background: "#050507", boxShadow: `inset 0 0 0 2px ${HAIR}` }}>
                <Mono size={34} colour="rgba(255,255,255,.35)">&gt;</Mono>
                <Mono size={34} colour={TEAL}>{typed("lp user {player} parent add mvp", c + 7, 0.58)}</Mono>
              </div>
            </Step>
          ),
          d: (
            <Step n={4} icon={faPlug} title="Go live" done={done[3]}>
              {[
                { left: <Stripe size={104} />, text: "Stripe connected", at: d + 5 },
                { left: <Mono size={44} colour={TEAL}>.jar</Mono>, text: "Plugin installed", at: d + 17 },
              ].map((r) => (
                <div key={r.text} style={{ display: "flex", alignItems: "center", gap: 30, height: 152, marginBottom: 24, padding: "0 34px", borderRadius: 26, background: "rgba(255,255,255,.035)", boxShadow: `inset 0 0 0 2px ${HAIR}` }}>
                  <span style={{ width: 104, display: "flex", justifyContent: "center" }}>{r.left}</span>
                  <span style={{ flex: 1, fontSize: 52, fontWeight: 580, letterSpacing: "-0.035em" }}>{r.text}</span>
                  <Tick p={pop(t, r.at, 14)} />
                </div>
              ))}
              <Button kind="violet" size={56} press={decay(t, LIVE, 12)} style={{ height: 150, marginTop: 40, filter: `brightness(${1 + 0.5 * decay(t, LIVE, 22)})` }}>{t < LIVE ? "Go live" : "Your store is live"}</Button>
            </Step>
          ),
        }}
      />
  );
};

// The owner's overview, with nothing on it yet. The first order flies into its empty place, and from then on every order turns the card over and builds the chart.
const ORDERS: readonly { who: string; id: ProductId; item: ItemId; at: number }[] = [
  { who: "Steve", id: "mvp", item: "mvp-rank", at: f(1.75) },
  { who: "Alex", id: "vip", item: "vip-rank", at: f(4.5) },
  { who: "Kai", id: "legend", item: "legend-rank", at: f(6.5) },
  { who: "Zuri", id: "key_epic", item: "epic-key", at: f(8.25) },
  { who: "Steve", id: "trail", item: "particle-trail", at: f(10) },
];
const EARNED = ORDERS.map((_, i) => ORDERS.slice(0, i + 1).reduce((sum, o) => sum + product(o.id).price, 0));
const BARS = 10;
const first = roomOf({ sum: { w: 868, h: 310, r: 50 }, none: { w: 868, h: 230, r: 46 }, order: { w: 868, h: 230, r: 46, d: 0.24 } }, ({ scene, camera, card }) => {
  const [sum, none, order] = [card("sum"), card("none"), card("order")];
  const back = glow(26, 24, "#7c2fe0", 0.4, 2.1);
  const flash = glow(16, 10, "#c084fc", 0, 1.8);
  const ground = px(0, 1530).y;
  const bars = Array.from({ length: BARS }, (_, i) => {
    const look = polished({ color: "#8b3fe0", roughness: 0.25 }, 0.3, 0.8);
    const bar = mark(new THREE.Mesh(bodyOf(0.62, 1, 0.62, 0.08).translate(0, 0.5, 0), look), 0.62, 1);
    return Object.assign(bar, { look, x: px(506 + (i - (BARS - 1) / 2) * 87, 0).x });
  });
  scene.add(back, flash, sum, none, order, ...bars);
  const legs = sway([0, ORDERS[0].at, f(4.5), f(8)], { dist: 16.7, yaw: 16, pitch: 6, side: -1 });
  const place = px(506, 1074);
  return {
    floor: ground,
    gloss: 0.45,
    pose: (t) => {
      const o = flight(t, legs);
      const slam = decay(t, ORDERS[0].at, 14);
      aim(camera, { ...o, y: o.y + 16 * slam * Math.cos(t * 2.6) });
      const hit = Math.max(...ORDERS.map((n) => decay(t, n.at, 16)));
      stand(sum, { ...px(506, 776), z: 0.25 * hit });
      shine(sum, t, ORDERS.map((n) => n.at + 2));
      const come = go(t, ORDERS[0].at - 7, 7, (x) => x ** 2);
      none.visible = come < 0.96;
      stand(none, { ...place, z: -0.1 });
      none.front.own.value = 0.9 * (1 - 0.6 * come);
      order.visible = come > 0;
      const turns = ORDERS.slice(1).reduce((n, m) => n + go(t, m.at - 6, 14, SURGE), 0);
      stand(order, { x: place.x, y: place.y - 4.5 * (1 - come), z: 9 * (1 - come) + 1.5 * Math.abs(Math.sin(Math.PI * turns)), rx: -30 * (1 - come) + 360 * turns, rz: -7 * (1 - come) });
      order.front.own.value = 0.94 + 0.6 * slam + 0.25 * hit;
      shine(order, t, ORDERS.map((n) => n.at + 3));
      flash.position.set(place.x, place.y, -0.6);
      flash.power.value = 1.3 * slam;
      bars.forEach((bar, i) => {
        // The days before the store are flat; the last five grow with the orders.
        const n = i - (BARS - ORDERS.length);
        const up = n < 0 ? 0 : pop(t, ORDERS[n].at, 16);
        const high = 0.12 + (n < 0 ? 0 : [1.1, 1.5, 2.3, 2.0, 2.75][n]) * up;
        stand(bar, { x: bar.x, y: ground, z: 0.4 });
        bar.scale.set(1, high, 1);
        bar.look.own.value = n < 0 ? 0.12 : 0.2 + 0.6 * up + 0.7 * decay(t, ORDERS[n].at, 16);
      });
      back.position.set(4 * Math.sin(t * 0.09), 0.4, -5);
      back.power.value = 0.36 + 0.4 * hit;
      return { focus: o.dist, aperture: 0.06, x: o.x, y: o.y, bloom: 0.08 + 0.12 * slam };
    },
  };
});

const FirstOrder: React.FC = () => {
  const t = useT();
  const n = Math.max(0, ORDERS.filter((o) => t >= o.at - 2).length - 1);
  const { who, id, item } = ORDERS[n];
  const came = ORDERS.map((o) => o.at - 1);
  return (
    <Space
      room={first}
      faces={{
        sum: (
          <Panel r={50} hot={0.4 + 0.6 * decay(t, ORDERS[0].at, 40)}>
            <div style={{ position: "absolute", left: 50, right: 50, top: 42, display: "flex", justifyContent: "space-between", fontSize: 44, fontWeight: 500, letterSpacing: "-0.025em", color: "rgba(255,255,255,.62)" }}>
              <span>Last 24 hours</span>
              <Swap of={["0 orders", ...ORDERS.map((_, i) => `${i + 1} order${i ? "s" : ""}`)]} at={came} w={300} h={56} right style={{ color: "#d8b4fe", fontWeight: 580 }} />
            </div>
            <Swap of={["$0.00", ...EARNED.map((v) => `$${v.toFixed(2)}`)]} at={came} w={770} h={170} style={{ position: "absolute", left: 46, top: 110, fontSize: 168, fontWeight: 630, letterSpacing: "-0.06em" }} />
          </Panel>
        ),
        none: (
          <Panel r={46} bg="#08080b" style={{ boxShadow: `inset 0 0 0 3px ${HAIR}` }}>
            <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontSize: 58, fontWeight: 540, letterSpacing: "-0.04em", color: "rgba(255,255,255,.5)" }}>No orders yet</div>
          </Panel>
        ),
        order: (
          <Panel r={46} hot={1}>
            <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", gap: 34, padding: "0 46px 0 40px" }}>
              <ItemArt id={item} h={152} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 62, fontWeight: 620, letterSpacing: "-0.05em", lineHeight: 1.1, whiteSpace: "nowrap" }}>{product(id).name}</div>
                <div style={{ fontSize: 44, fontWeight: 450, letterSpacing: "-0.02em", color: "rgba(255,255,255,.62)" }}>{who}</div>
              </div>
              <span style={{ fontSize: 72, fontWeight: 630, letterSpacing: "-0.05em", color: GREEN }}>{product(id).priceLabel}</span>
            </div>
          </Panel>
        ),
      }}
    />
  );
};

export const short06 = shortOf({
  id: "short-06-four-steps",
  out: { kind: "morph", rect: { x: 474, y: 1108, w: 868, h: 230, r: 46 } },
  parts: [
    {
      id: "steps",
      Act: FourSteps,
      at: 0,
      says: [{ rows: ["Four steps to", "your first sale."] }],
      hits: [AT[0], DONE[0], AT[1], DONE[1], AT[2], DONE[2], AT[3], LIVE],
      cues: [
        ...AT.map((a, i) => ({ at: a - 10, to: a + 6, sound: "whoosh" as const, event: `the camera flies to step ${i + 1}`, gain: i ? -2 : -5 })),
        ...DONE.slice(0, 3).map((at, i) => ({ at, sound: "click" as const, event: `step ${i + 1} is done`, gain: -3 })),
        ...[4, 10, 16].map((d) => ({ at: AT[1] + d, sound: "tick" as const, event: "the choice moves on", gain: -6 })),
        ...[5, 17].map((d) => ({ at: AT[3] + d, sound: "toggle" as const, event: "one more thing is ready", gain: -4 })),
        { at: LIVE, sound: "rankup", event: "the store is live", gain: -2, duck: 1.5 },
      ],
    },
    {
      id: "first",
      Act: FirstOrder,
      at: 16,
      way: { kind: "through", spot: { x: 506, y: 1330 }, solid: true },
      says: [{ rows: ["Then the first", "order lands."] }],
      hits: ORDERS.map((o) => o.at),
      cues: [
        { at: ORDERS[0].at - 7, to: ORDERS[0].at, sound: "whoosh", event: "the first order flies in", gain: -4 },
        { at: ORDERS[0].at, sound: "impact", event: "it lands", gain: 0, duck: 2 },
        { at: ORDERS[0].at + 3, sound: "chime", event: "$9.99", gain: -3 },
        ...ORDERS.slice(1).flatMap((o) => [
          { at: o.at - 6, to: o.at + 4, sound: "whoosh" as const, event: "the card turns over", gain: -9 },
          { at: o.at, sound: "pop" as const, event: "the next order", gain: -4 },
        ]),
      ],
    },
  ],
});
