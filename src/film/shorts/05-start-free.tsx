import * as THREE from "three";
import { f, flex, Headline, Quiet, useT, type Short } from "../brand/kit";
import { glow, HOME, px, shine, solid, stand, v3, wire } from "../brand/set";
import { roomOf, Space } from "../brand/space";
import { Panel, Swap } from "../brand/ui";
import type { Lensing } from "../gl/engine";
import { aim } from "../gl/orbit";
import { clamp01, decay, go, mix, pop, SETTLE, SURGE, SWING } from "../kit/ease";

// The price stands there in glass, the camera goes through its nought, and behind it the fee gets smaller from plan to plan, down to another nought, and through that one as well.
const T = { dive: f(2.33), through: f(4), free: f(4.5), pro: f(7.5), network: f(10.5), empty: f(12.5), end: f(15.5) };
const PLANS = [
  { name: "Free", fee: "5%", at: T.free },
  { name: "Pro", fee: "1.5%", at: T.pro },
  { name: "Network", fee: "0%", at: T.network },
] as const;
const planAt = (t: number) => (t >= T.network - 3 ? 2 : t >= T.pro - 3 ? 1 : 0);

const ZERO = { high: 480, x: 496, y: 1030 };
const FEE = { high: [400, 296, 400], foot: 1292 };
const WHEEL = 2.7;
const FAR = -34;
const room = roomOf({ plan: { w: 868, h: 236, r: 40 } }, ({ scene, camera, card }) => {
  const nil = solid("$0", ZERO.high, { depth: 0.5, wash: ["#cfa4fd", "#ffffff"] });
  const behind = glow(19, 14, "#7c2fe0", 0.42, 2);
  behind.position.copy(px(ZERO.x, ZERO.y, -3.4));
  const plan = card("plan");
  const back = glow(24, 17, "#7c2fe0", 0.3, 2.2);
  const fees = PLANS.map((p, i) => solid(p.fee, FEE.high[i], { depth: 0.4, wash: ["#cfa4fd", "#ffffff"] }));
  const line = () => new THREE.LineCurve3(v3(-4.02, 0), v3(4.02, 0));
  const track = wire(line(), { r: 0.03, colour: "#3b2a55" });
  const bar = wire(line(), { r: 0.05, long: 0.9 });
  scene.add(behind, nil, back, plan, ...fees, track, bar);
  // The hole of the nought.
  const hole = px(ZERO.x, ZERO.y).add(v3(nil.width * 0.235, 0));
  // The plans stand straight behind the nought, so they are seen through it from the start.
  const at = (x: number, y: number, z = 0) => ((v) => ({ x: v.x, y: v.y, z: v.z }))(px(x, y, FAR + z).add(hole));
  const ground = at(0, FEE.foot).y;
  for (const o of fees) o.look.clippingPlanes = [new THREE.Plane(v3(0, 1, 0), -ground)];
  const middle = v3(0, 0, 0);
  const made = {
    middle,
    floor: -4.02 as number | undefined,
    gloss: 0.3,
    pose: (t: number): Lensing => {
      // One flight from the price to the plans: a short step back, then faster and faster until it is through, and slower to where it stands.
      const p = go(t, T.dive - 4, 34, (x) => (x < 0.16 ? -0.012 * Math.sin((x / 0.16) * Math.PI) : ((k) => (k < 0.5 ? 0.5 * (2 * k) ** 3 : 1 - 0.5 * (2 - 2 * k) ** 3.4))((x - 0.16) / 0.84)));
      const z = mix(HOME, FAR + HOME, p);
      const past = z < 0;
      const near = Math.exp(-((z / 6.5) ** 2));
      const side = go(t, T.dive + 4, 13, SWING);
      // Among the plans it walks from one side to the other, thrown back a little by every new fee.
      const n = planAt(t);
      const since = Math.max(0, t - PLANS[n].at);
      const walk = -0.04 - 0.24 * Math.cos(((t - T.free) * Math.PI) / f(3)) * go(t, T.dive + 8, 14, SETTLE);
      const creep = 0.02 * since - 0.7 * decay(t, PLANS[n].at, 16) + (t < T.dive ? 0.02 * t : 0);
      const eye = v3(hole.x * side + walk * clamp01(p * 3 - 2), hole.y * side + 0.012 * since * clamp01(p * 3 - 2), z - creep);
      aim(camera, { at: eye.clone().add(v3(0, 0, -10)), dist: 10, yaw: 4 * Math.sin(t * 0.06) * (1 - clamp01(p * 8)) - walk * 5 * clamp01(p * 3 - 2), pitch: 0, roll: -13 * near, x: 0, y: 0 });
      made.floor = past ? ground : px(0, ZERO.y + ZERO.high * 0.52).y;
      middle.z = past ? FAR : 0;
      made.gloss = 0.3 * clamp01(Math.abs(p - 0.5) * 6 - 1.6);
      const on = t >= T.dive + 9;
      nil.visible = behind.visible = z > -2;
      behind.power.value = 0.42 * clamp01((z + 1) / 9);
      stand(nil, { ...px(ZERO.x, ZERO.y), ry: -30 + 23 * go(t, -10, T.dive + 10, (x) => x) + 7 * clamp01(p * 2.2), rx: 4 * clamp01(1 - 2 * p) });
      nil.run.uBand.value = mix(-0.8, 1.7, go(t, 0, 36, (x) => x));
      nil.run.uRun.value = 0.75;
      plan.visible = back.visible = track.visible = on;
      const flick = [T.pro, T.network].reduce((v, k) => Math.max(v, decay(t, k, 16)), 0);
      const there = go(t, T.dive + 9, 8, (x) => x);
      const grown = go(t, T.dive + 9, 13, SETTLE);
      plan.front.own.value = 0.94 * there;
      stand(plan, { ...at(506, 742, 1.4 - 0.2 * flick), ry: -9 + 14 * go(t, T.free, 140, (x) => x), rx: -5 + 9 * flick, s: 0.88 * mix(0.15, 1, grown) });
      back.position.set(...(Object.values(at(500 + 330 * Math.sin(t * 0.075), 1080, -5)) as [number, number, number]));
      back.power.value = 0.34 * there + 0.4 * flick + 0.3 * go(t, T.network, 14);
      shine(plan, t, [T.free + 6, T.pro + 6, T.network + 6, T.empty]);
      // The next fee rolls out from under the card while the last one goes down through the floor.
      fees.forEach((o, i) => {
        const came = i ? pop(t, PLANS[i].at - 3, 16) : 1;
        const left = PLANS[i + 1] ? pop(t, PLANS[i + 1].at - 3, 14) : 0;
        const turn = 90 * Math.abs(1 - came);
        const a = (turn * Math.PI) / 180;
        o.visible = on && came > 0 && left < 0.97;
        const foot = at(506, FEE.foot - FEE.high[i] / 2, 0.4);
        stand(o, { x: at(90, 0).x + o.width / 2, y: foot.y + WHEEL * Math.sin(a) - (FEE.high[i] / 100 + 0.4) * left, z: foot.z + WHEEL * (Math.cos(a) - 1) - 0.6 * left, rx: -0.4 * turn - 10 * left, ry: 9 - 6 * go(t, i ? PLANS[i].at : T.through, 90, SETTLE), s: i ? 1 : mix(0.15, 1, grown) });
        o.look.own.value = 0.96 * (i ? 1 : there);
        o.run.uBand.value = mix(-1.9, 2, (k => k - Math.floor(k))(Math.max(0, t - (i ? PLANS[i].at : T.through) - 2) / 32));
        o.run.uRun.value = 0.8;
      });
      const fee = t < T.pro - 3 ? 5 * go(t, T.through + 1, 16) : mix(mix(5, 1.5, go(t, T.pro - 1, 11, SURGE)), 0, go(t, T.network - 1, 11, SURGE));
      for (const w of [track, bar]) stand(w, at(506, FEE.foot + 34, 1));
      track.rest.value = 0.6 * there;
      bar.drawn.value = Math.max(0.0001, fee / 5);
      bar.visible = on && fee > 0.02;
      bar.rest.value = 1.5;
      return { focus: mix(Math.max(2.5, z), z - FAR, go(t, T.through - 12, 11, SETTLE)), aperture: 0.1, bloom: 0.08 + 0.08 * near };
    },
  };
  return made;
});

const NEXT = PLANS.slice(1).map((p) => p.at);
const Plan: React.FC = () => {
  const i = planAt(useT());
  return (
    <Panel r={40} hot={i === 2 ? 1 : 0.4}>
      <div style={{ position: "absolute", inset: 0, padding: "0 46px 0 48px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <Swap at={NEXT} of={PLANS.map((p) => p.name)} w={300} h={82} style={{ fontSize: 70, fontWeight: 620, letterSpacing: "-0.045em" }} />
          <Swap at={NEXT} of={["No card needed", "Billed monthly", "Billed monthly"]} w={300} h={52} style={{ fontSize: 38, fontWeight: 450, letterSpacing: "-0.015em", color: "rgba(255,255,255,.62)" }} />
        </div>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 10 }}>
          <Swap at={NEXT} of={["$0", "$12", "$29"]} w={270} h={150} right style={{ fontFamily: flex, fontSize: 134, fontWeight: 620, letterSpacing: "-0.055em" }} />
          <span style={{ fontSize: 40, fontWeight: 480, color: "rgba(255,255,255,.56)", paddingBottom: 26 }}>/ month</span>
        </div>
      </div>
    </Panel>
  );
};

export const StartFree: React.FC = () => {
  const t = useT();
  const down = go(t, T.through - 3, 9, (x) => x);
  return <Space room={room} faces={{ plan: <Plan /> }} open={go(t, T.dive + 5, 6) * (1 - down)} under={t < T.through - 3 ? [-400, -200] : [mix(-400, 470, down), mix(-200, 640, down)]} />;
};

const View: Short["View"] = ({ end }) => (
  <>
    <StartFree />
    <Headline rows={["Open your store", "for $0."]} out={T.dive - 2} />
    <Headline rows={["Pay less", "as you grow."]} at={T.free - 1} out={end - 13} />
    <Quiet at={T.free + 6} out={end - 12} y={1452}>Platform fee per sale. Stripe fees are separate.</Quiet>
  </>
);

export const startFree: Short = {
  id: "short-05-start-free",
  beats: 15.5,
  hits: [T.through, T.pro, T.network, T.empty],
  out: { kind: "through", spot: { x: 330, y: 1130 } },
  View,
  cues: () => [
    { at: 0, to: 32, sound: "sweep", event: "light runs through the glass", gain: -5 },
    { at: T.dive - 4, to: T.through + 2, sound: "whoosh", event: "the camera goes through the nought", gain: 0 },
    { at: T.through + 2, sound: "impact", event: "the first plan stands", gain: -3, duck: 1.5 },
    { at: T.pro - 3, to: T.pro + 8, sound: "whoosh", event: "the next fee rolls out", gain: -8 },
    { at: T.pro, sound: "toggle", event: "1.5%", gain: -3 },
    { at: T.network - 3, to: T.network + 8, sound: "whoosh", event: "the last fee rolls out", gain: -8 },
    { at: T.network, sound: "impact", event: "0%", gain: -2, duck: 1.5 },
    { at: T.empty, to: T.empty + 22, sound: "sweep", event: "light runs over the plan", gain: -7 },
  ],
};
