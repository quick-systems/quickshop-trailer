import * as THREE from "three";
import { FontAwesomeIcon } from "@/../node_modules/@fortawesome/react-fontawesome";
import { faBuildingColumns } from "@/../node_modules/@fortawesome/free-solid-svg-icons";
import { f, shortOf, type Scene } from "../brand/kit";
import { flight, glow, mixOrbit, px, shine, stand, sway, v3, wire } from "../brand/set";
import { roomOf, Space } from "../brand/space";
import { GREEN, Panel, Stripe, Swap } from "../brand/ui";
import { aim, type Orbit } from "../gl/orbit";
import { clamp01, decay, go, mix, pop, SURGE } from "../kit/ease";

// The camera rides behind one payment along a line of light, past every place the money goes: Stripe's checkout, the owner's Stripe account, the owner's bank.
// Fees are taken at the account, so from there on it is a payout and carries no number.
const T = { pay: f(2), own: f(5.5), turn: f(7), bank: f(10.5), wide: f(11.25), near: f(13.5) };
const STOP = { w: 840, h: 236, r: 44 };
const STOPS = [v3(1.5, 0.5, -13), v3(-1.2, 0.3, -31), v3(1, 0.6, -49)];
const SUM = { w: 540, h: 250, r: 54, d: 0.34, dense: 2.4, still: true };
const HIGH = 3.5;

const room = roomOf({ pay: STOP, own: STOP, bank: STOP, sum: SUM, payout: SUM }, ({ scene, camera, card, map }) => {
  scene.fog = new THREE.Fog("#050507", 20, 62);
  const foot = (p: THREE.Vector3) => p.clone().add(v3(0, -HIGH, 1.5));
  const way = new THREE.CatmullRomCurve3([v3(-3.6, -5.6, 14), v3(-1.5, -3.9, 3), ...STOPS.map(foot), v3(-1, -3, -62)], false, "centripetal");
  const line = wire(way, { r: 0.035, long: 0.16 });
  line.rest.value = 0.65;
  const names = ["pay", "own", "bank"] as const;
  const stops = names.map((n) => card(n));
  const pools = STOPS.map((p) => Object.assign(glow(15, 8, "#8b3ff0", 0), {}).translateX(p.x).translateY(p.y).translateZ(p.z - 1));
  const sum = card("sum", { back: map("payout") });
  const halo = glow(9, 6, "#a855f7", 0.5);
  scene.add(line, ...stops, ...pools, sum, halo);
  // Where on the way the sum passes each stop.
  const where = STOPS.map((s) => {
    let best = [1e9, 0];
    for (let i = 0; i <= 600; i++) {
      const d = way.getPointAt(i / 600).distanceTo(foot(s));
      if (d < best[0]) best = [d, i / 600];
    }
    return best[1];
  });
  const from = 0.118;
  const at = (t: number) => {
    const legs = [[-16, T.pay, from, where[0]], [T.pay + 5, T.own, where[0], where[1]], [T.turn + 3, T.bank, where[1], where[2]]] as const;
    return legs.reduce((v, [a, b, x, y]) => (t > a ? mix(x, y, go(t, a, b - a, (k) => (k < 0.42 ? 0.42 * (k / 0.42) ** 2.4 : 1 - 0.58 * ((1 - k) / 0.58) ** 2.6))) : v), from);
  };
  return {
    gloss: 0.4,
    floor: -5.2,
    middle: v3(0, 0, 0),
    pose: (t) => {
      const u = at(t);
      const here = way.getPointAt(u);
      const seen = way.getPointAt(Math.min(1, u + 0.02));
      const hits = [T.pay, T.own, T.bank].map((k) => decay(t, k, 22));
      const lift = 1.05 + 0.1 * Math.sin(t * 0.08);
      const fly = Math.abs(at(t + 1) - at(t - 1)) * 60;
      const docked = pop(t, T.bank, 16);
      stand(sum, { x: here.x, y: here.y + lift, z: here.z + 1.2, ry: -14 + 0.25 * t + 20 * (seen.x - here.x) + 180 * go(t, T.turn, 16, SURGE), rz: -7 * clamp01(fly) * Math.sign(seen.x - here.x || 1), rx: -10 * clamp01(fly), s: 1 - 0.12 * docked });
      shine(sum, t, [T.pay, T.own, T.turn + 12, T.bank, T.near]);
      halo.position.set(here.x, here.y + lift, here.z - 0.7);
      halo.power.value = 0.34 + 0.6 * Math.max(...hits);
      line.at.value = u;
      line.power.value = 1.2;
      stops.forEach((o, i) => {
        const near = clamp01(1 - Math.abs(u - where[i]) * 9);
        // What is behind goes out of the way before the camera gets there.
        const past = clamp01((u - where[i] - 0.035) * 14);
        stand(o, { x: STOPS[i].x + (i % 2 ? -9 : 9) * past ** 2, y: STOPS[i].y + 0.5 * near + 1.5 * past, z: STOPS[i].z, ry: [-16, 15, -13][i] * (1 - 0.6 * near) + (i % 2 ? 50 : -50) * past, rx: 2, s: 1 + 0.05 * hits[i] });
        o.front.own.value = 0.6 + 0.34 * near + 0.25 * hits[i];
        shine(o, t, [[T.pay, T.own, T.bank][i] + 3]);
        pools[i].power.value = (0.14 + 0.26 * near + 0.9 * hits[i]) * (1 - past);
        pools[i].position.x = STOPS[i].x + 2.4 * Math.sin(t * 0.07 + i);
      });
      // Behind the sum, a little above it and to the side, looking ahead to the next stop.
      const ahead = way.getPointAt(Math.min(1, u + 0.12));
      const by = Math.max(...where.map((w) => clamp01(1 - Math.abs(u - w) * 14)));
      const ride: Orbit = { at: v3(mix(here.x, ahead.x, mix(0.45, 0.04, by)), mix(here.y, ahead.y, 0.4) + 1.6, here.z - 2.4), dist: 16 + 0.5 * Math.cos(t * 0.05), yaw: 9 * Math.sin(u * 9 + t * 0.012), pitch: 7 + 2 * Math.sin(t * 0.05), roll: -5 * clamp01(fly) * Math.sin(u * 14), x: -24 + 26 * Math.sin(t * 0.06), y: 96 };
      const last: Orbit = { at: v3(0.75, -1.15, -48), dist: 15.4, yaw: -30, pitch: 9, roll: 0, x: -30, y: 70 };
      const close: Orbit = { at: v3(0.85, -1.2, -48), dist: 13.8, yaw: 11, pitch: 4, roll: 0, x: -30, y: 80 };
      const wide = go(t, T.wide, 18, SURGE);
      const o = mixOrbit(mixOrbit(ride, { ...last, yaw: last.yaw + 0.5 * Math.max(0, t - T.wide), x: last.x + 1.6 * Math.max(0, t - T.wide) }, wide), { ...close, yaw: close.yaw - 0.3 * Math.max(0, t - T.near), y: close.y + 1.2 * Math.max(0, t - T.near) }, go(t, T.near, 17, SURGE));
      aim(camera, o);
      const e = camera.position.distanceTo(sum.position);
      return { focus: e, aperture: mix(0.15, 0.1, wide), x: o.x, y: o.y, bloom: 0.08 + 0.12 * Math.max(...hits) };
    },
  };
});

const Stop: React.FC<{ icon: React.ReactNode; title: string; text: string; hot?: number }> = ({ icon, title, text, hot }) => (
  <Panel r={40} hot={hot}>
    <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", gap: 34, padding: "0 40px 0 42px" }}>
      <div style={{ width: 118, height: 118, borderRadius: 28, flex: "none", display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(168,85,247,.15)", boxShadow: "inset 0 0 0 2px rgba(192,132,252,.36)", color: "#d8c2ff", fontSize: 50 }}>{icon}</div>
      <div>
        <div style={{ fontSize: 58, fontWeight: 600, letterSpacing: "-0.04em", lineHeight: 1.1, whiteSpace: "nowrap" }}>{title}</div>
        <div style={{ fontSize: 42, fontWeight: 450, letterSpacing: "-0.02em", color: "rgba(255,255,255,.62)", marginTop: 8, whiteSpace: "nowrap" }}>{text}</div>
      </div>
    </div>
  </Panel>
);

const Sum: React.FC<{ size: number; children: string }> = ({ size, children }) => (
  <Panel r={54} bg="linear-gradient(160deg, #8b3fe0, #4f1799)" style={{ boxShadow: "inset 0 0 0 3px rgba(216,180,254,.5), inset 0 4px 0 rgba(255,255,255,.3)" }}>
    <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: size, fontWeight: 640, letterSpacing: "-0.055em" }}>{children}</div>
  </Panel>
);

const Payouts: React.FC = () => (
  <Space
    room={room}
    faces={{
      pay: <Stop icon={<Stripe size={82} />} title="Stripe Checkout" text="the player pays here" />,
      own: <Stop icon={<Stripe size={82} />} title="Your Stripe account" text="the payment lands here" hot={1} />,
      bank: <Stop icon={<FontAwesomeIcon icon={faBuildingColumns} />} title="Your bank" text="on the schedule you set" />,
      sum: <Sum size={158}>$9.99</Sum>,
      payout: <Sum size={136}>Payout</Sum>,
    }}
  />
);

export const payouts: Scene = {
  Act: Payouts,
  hits: [T.pay, T.own, T.turn + 6, T.bank, T.near],
  cues: [
    { at: 0, to: T.pay, sound: "whoosh", event: "the payment sets off", gain: -4 },
    { at: T.pay, sound: "chime", event: "Stripe Checkout", gain: -4 },
    { at: T.pay + 5, to: T.own, sound: "whoosh", event: "on to the owner's account", gain: -3 },
    { at: T.own, sound: "impact", event: "Your Stripe account", gain: -2, duck: 1.5 },
    { at: T.turn, to: T.turn + 16, sound: "sweep", event: "the payment turns into a payout", gain: -5 },
    { at: T.turn + 4, to: T.bank, sound: "whoosh", event: "on to the bank", gain: -3 },
    { at: T.bank, sound: "rankup", event: "Your bank", gain: -4 },
    { at: T.near, to: T.near + 14, sound: "whoosh", event: "the camera comes around", gain: -7 },
  ],
};

// A week of payouts on a wheel. It turns by one with almost every other beat, and the one in front drops into the bank by itself.
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Monday"] as const;
const DROPS = [f(1.25), f(3), f(4.75), f(6.5), f(8.25), f(10)];
const keys = ["d0", "d1", "d2", "d3", "d4", "d5"] as const;
const CHIP = { w: 560, h: 262, r: 54, d: 0.34, dense: 2, still: true };
const week = roomOf({ ...(Object.fromEntries(keys.map((k) => [k, CHIP])) as Record<(typeof keys)[number], typeof CHIP>), bank: { w: 868, h: 330, r: 52 } }, ({ scene, camera, card }) => {
  scene.fog = new THREE.Fog("#050507", 17, 34);
  const chips = keys.map((k) => card(k));
  const bank = card("bank");
  const back = glow(26, 22, "#7c2fe0", 0.4, 2.1);
  const pool = glow(16, 9, "#a855f7", 0.3, 2.1);
  scene.add(back, pool, ...chips, bank);
  const [wheel, slab] = [px(506, 818), px(506, 1314)];
  const R = 5.4;
  const legs = sway([0, f(3), f(6), f(9)], { dist: 16.8, yaw: 15, side: -1 });
  return {
    floor: slab.y - 1.75,
    gloss: 0.3,
    pose: (t) => {
      const o = flight(t, legs);
      aim(camera, o);
      const turned = DROPS.slice(0, -1).reduce((n, at) => n + go(t, at + 1, 14, SURGE), go(t, -8, 14) - 1);
      const hit = Math.max(...DROPS.map((at) => decay(t, at, 16)));
      chips.forEach((c, i) => {
        const a = ((i - turned) * 52 * Math.PI) / 180;
        const fall = go(t, DROPS[i] - 6, 7, (x) => x * x);
        c.visible = fall < 1 && Math.abs(i - turned) < 3.2;
        // The one in front tips forward, comes over the edge of the bank and is gone in it.
        stand(c, { x: wheel.x + R * Math.sin(a), y: wheel.y + 0.12 * Math.sin(t * 0.1 + i) + mix(0, slab.y + 0.5 - wheel.y, fall), z: R * (Math.cos(a) - 1) + 1.1 * Math.sin(Math.PI * fall) - 0.9 * fall, ry: (a * 180) / Math.PI, rx: -62 * fall, s: 1 - 0.42 * fall });
        c.front.own.value = 0.95 * (0.35 + 0.65 * clamp01(Math.cos(a)));
        shine(c, t, [(DROPS[i - 1] ?? -20) + 12]);
      });
      stand(bank, { ...slab, y: slab.y - 0.14 * hit, z: 0.25 * hit });
      bank.front.own.value = 0.94 + 0.4 * hit;
      shine(bank, t, DROPS);
      back.position.set(4 * Math.sin(t * 0.09), 1, -7);
      back.power.value = 0.4 + 0.2 * hit;
      pool.position.set(slab.x, slab.y + 1.3, -0.4);
      pool.power.value = 0.18 + 1.1 * hit;
      return { focus: o.dist, aperture: 0.09, x: o.x, y: o.y, bloom: 0.09 };
    },
  };
});

const Week: React.FC = () => (
  <Space
    room={week}
    faces={{
      ...(Object.fromEntries(
        DAYS.map((day, i) => [
          keys[i],
          <Panel key={i} r={54} bg="linear-gradient(160deg, #8b3fe0, #4f1799)" style={{ boxShadow: "inset 0 0 0 3px rgba(216,180,254,.5), inset 0 4px 0 rgba(255,255,255,.3)" }}>
            <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
              <span style={{ fontSize: 112, fontWeight: 640, letterSpacing: "-0.055em", lineHeight: 1.05 }}>Payout</span>
              <span style={{ fontSize: 54, fontWeight: 520, letterSpacing: "-0.03em", color: "#ead9ff" }}>{day}</span>
            </div>
          </Panel>,
        ]),
      ) as Record<(typeof keys)[number], React.ReactNode>),
      bank: (
        <Panel r={52} hot={0.9}>
          <div style={{ position: "absolute", left: 48, right: 48, top: 48, display: "flex", alignItems: "center", gap: 34 }}>
            <span style={{ width: 128, height: 128, borderRadius: 30, flex: "none", display: "grid", placeItems: "center", background: "rgba(168,85,247,.15)", boxShadow: "inset 0 0 0 2px rgba(192,132,252,.36)", color: "#d8c2ff", fontSize: 56 }}><FontAwesomeIcon icon={faBuildingColumns} /></span>
            <span style={{ fontSize: 80, fontWeight: 620, letterSpacing: "-0.05em" }}>Your bank</span>
          </div>
          <Swap of={["on the schedule you set", ...DAYS.map((d) => `${d}: paid out`)]} at={DROPS} w={770} h={72} style={{ position: "absolute", left: 50, bottom: 40, fontSize: 56, fontWeight: 560, letterSpacing: "-0.04em", color: GREEN }} />
        </Panel>
      ),
    }}
  />
);

export const short04 = shortOf({
  id: "short-04-payouts",
  note: "Stripe fees and your plan's fee apply.",
  out: { kind: "morph", rect: { x: 480, y: 1346, w: 868, h: 352, r: 52 } },
  parts: [
    {
      id: "way",
      ...payouts,
      at: 0,
      says: [
        { rows: ["Your money goes", "straight to you."], out: 5 },
        { rows: ["quickshop never", "holds it."], at: 5.6 },
      ],
    },
    {
      id: "week",
      Act: Week,
      at: 16,
      way: { kind: "whip", dir: -1 },
      says: [{ rows: ["No payout", "requests. Ever."] }],
      hits: DROPS,
      cues: DROPS.flatMap((at, i) => [
        { at: at - 6, to: at + 1, sound: "whoosh" as const, event: "a payout drops", gain: -8 },
        { at, sound: i % 2 ? ("pop" as const) : ("chime" as const), event: `${DAYS[i]} is paid out`, gain: -4 },
      ]),
    },
  ],
});
