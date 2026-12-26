import * as THREE from "three";
import { FontAwesomeIcon } from "@/../node_modules/@fortawesome/react-fontawesome";
import { faBuildingColumns } from "@/../node_modules/@fortawesome/free-solid-svg-icons";
import { f, Headline, type Short } from "../brand/kit";
import { glow, hold, mixOrbit, shine, stand, v3, wire } from "../brand/set";
import { roomOf, Space } from "../brand/space";
import { Panel, Stripe } from "../brand/ui";
import { aim, type Orbit } from "../gl/orbit";
import { clamp01, decay, go, mix, pop, SURGE, SWING } from "../kit/ease";

// The camera rides behind one payment along a line of light, past every place the money goes: Stripe's checkout, the owner's Stripe account, the owner's bank.
// Fees are taken at the account, so from there on it is a payout and carries no number.
const T = { pay: f(2), own: f(5.5), turn: f(7), bank: f(10.5), wide: f(11.25), near: f(13.5) };
const END_AT = f(15.5);
const STOP = { w: 800, h: 216, r: 40 };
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
      // At the end the payout comes to the lens, to the place of the button.
      const come = go(t, END_AT - 11, 10, SWING);
      if (come > 0) hold(sum, camera, o, { x: 540, y: 1078, depth: 11, k: 1.12, ry: 180 }, come);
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

export const Payouts: React.FC = () => (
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

const View: Short["View"] = ({ end }) => (
  <>
    <Payouts />
    <Headline rows={["Your money goes", "straight to you."]} at={-11} out={T.own - 6} />
    <Headline rows={["quickshop never", "holds it."]} at={T.own + 1} out={end - 8} />
  </>
);

export const payouts: Short = {
  id: "short-04-payouts",
  beats: 15.5,
  note: "Stripe fees and your plan's fee apply.",
  hits: [T.pay, T.own, T.turn + 6, T.bank, T.near],
  out: { kind: "morph", rect: { x: 540, y: 1078, w: 605, h: 280, r: 60 } },
  View,
  cues: () => [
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
