import { f, Headline, useT, type Short } from "../brand/kit";
import { flight, glow, mark, pin, shine, v3, type Leg } from "../brand/set";
import { roomOf, Space } from "../brand/space";
import { GREEN, Paid, Panel } from "../brand/ui";
import { FEET, FLOOR, isleModel } from "../gl/isle";
import { loaded } from "../gl/pictures";
import { aim, seen } from "../gl/orbit";
import { clamp01, decay, go, mix, pop, SURGE } from "../kit/ease";

// The light of the server goes out and only the order is left, hanging in the dark. Then one wave brings everything back and the order is delivered.
const T = { dark: f(1.75), pulse: [f(2.5), f(4), f(5.5)], back: f(7), given: f(9), close: f(12) };
const AIM = FEET.clone().add(v3(0, 0.1, 0));
const LEGS: Leg[] = [
  { at: -12, to: { at: AIM, dist: 21, yaw: -58, pitch: 21, x: -20, y: 190 }, by: { yaw: 0.9, dist: -0.004 } },
  { at: T.dark - 2, to: { at: AIM, dist: 17, yaw: -26, pitch: 9, x: -20, y: 235 }, by: { yaw: 0.55, dist: -0.0022, y: 0.5 }, long: 22 },
  { at: T.back - 3, to: { at: AIM, dist: 18.4, yaw: 24, pitch: 20, x: -20, y: 214 }, by: { yaw: 0.95, dist: -0.0016 }, long: 17 },
  { at: T.given - 6, to: { at: AIM, dist: 15.4, yaw: 58, pitch: 12, x: -34, y: 262 }, by: { yaw: -0.7, dist: -0.001 }, long: 18 },
  { at: T.close - 4, to: { at: AIM.clone().add(v3(0, 0.6, 0)), dist: 13.2, yaw: 4, pitch: 9, x: -34, y: 272 }, by: { yaw: -0.8, dist: -0.0018 }, long: 22 },
];

const room = roomOf(
  { order: { w: 868, h: 200, r: 40 }, tag: { w: 330, h: 92, r: 18, d: 0.06, dense: 2.4 } },
  ({ scene, camera, card }) => {
    const isle = isleModel();
    const order = card("order");
    const tag = card("tag");
    const halo = glow(1, 1, "#9333ea", 0.4, 2.1);
    scene.add(isle.root, isle.lamp, isle.back, isle.cold, isle.sky, isle.flash, halo, order, tag);
    const power = { lamp: isle.lamp.intensity, back: isle.back.intensity, cold: isle.cold.intensity, sky: isle.sky.intensity };
    mark(isle.root, 9, 9);
    // Plain light, so grass, earth and skin keep the colours they have in the game. Violet is only in the air behind them, and on their edges while it is dark.
    isle.back.color.set("#ffe9d2");
    isle.cold.color.set("#d5e2ff");
    isle.sky.color.set("#cfd6e8");
    isle.sky.groundColor.set("#3a2a1e");
    const now = { ring: 0, power: 0 };
    return {
      lamp: isle.lamp,
      floor: FLOOR,
      gloss: 0.5,
      swell: () => ({ at: FEET, ring: now.ring, power: now.power, tint: isle.ring.uTint.value }),
      pose: (t) => {
        const kick = decay(t, T.back, 18);
        const o = flight(t, LEGS);
        aim(camera, o);
        // Two flickers, then nothing but the edge of things.
        const flick = t < T.dark ? 1 - 0.7 * decay(t, 6, 4) - 0.75 * decay(t, T.dark - 10, 4) - 0.6 * decay(t, T.dark - 5, 3) : 1 - go(t, T.dark, 4, (x) => x);
        const came = go(t, T.back, 18, (x) => 1 - (1 - x) ** 2);
        const lit = t < T.back ? Math.max(0.0, flick) : came;
        isle.lamp.intensity = power.lamp * lit;
        isle.back.intensity = power.back * 0.3 * lit;
        isle.cold.intensity = power.cold * mix(0.05, 0.6, lit);
        isle.sky.intensity = power.sky * mix(0.1, 1.3, lit);
        const r = isle.ring;
        r.uRim.value = 0.55 * (1 - lit);
        r.uDrain.value = t < T.back ? go(t, T.dark - 2, 5) : 1 - go(t, T.back + 20, 8);
        r.uBack.value = t < T.back ? -10 : mix(-0.4, 13, go(t, T.back, 22, (x) => 1 - (1 - x) ** 1.6));
        r.uTint.value.set("#b77bff");
        r.uRing.value = now.ring = mix(-0.4, 14, go(t, T.back, 22, (x) => 1 - (1 - x) ** 1.6));
        r.uPower.value = now.power = t < T.back ? 0 : 2 * (1 - go(t, T.back + 7, 16, (x) => x));
        r.uTrail.value = 0.18 * decay(t, T.back + 4, 40);
        isle.flash.color.set("#efe6ff");
        isle.flash.intensity = 9 * decay(t, T.back, 20);
        const up = pop(t, T.given, 14);
        isle.steve.position.copy(FEET).y += 0.55 * Math.sin(Math.PI * clamp01((t - T.given) / 12)) + 0.4 * Math.sin(Math.PI * clamp01((t - T.close - 4) / 11));
        isle.steve.rotation.y = 0.18 * Math.sin(t * 0.05);
        isle.armL.rotation.z = -2.5 * (t > T.given ? 1 - go(t, T.close + 14, 12) : 0) * clamp01((t - T.given) / 4);
        isle.armR.rotation.z = -isle.armL.rotation.z;
        // The order hangs over the island and never goes out.
        const alone = go(t, T.dark, 14, SURGE) * (1 - go(t, T.back - 1, 12, SURGE));
        const beat = Math.max(...T.pulse.map((k) => decay(t, k, 16)));
        const hang = 9 * Math.sin(t * 0.11);
        const place = { x: 506 + 26 * Math.sin(t * 0.08) * alone, y: mix(700, 880, alone) + hang, k: mix(1, 1.06, alone) + 0.05 * beat - 0.05 * kick };
        pin(order, camera, o, { ...place, depth: o.dist * 0.8, ry: 13 * Math.sin(t * 0.06 + 0.6), rx: -4 + 5 * Math.sin(t * 0.045) });
        pin(halo, camera, o, { x: 540 + 260 * Math.sin(t * 0.075), y: 1060 - 120 * alone, depth: o.dist * 1.6, k: 17 });
        halo.power.value = 0.3 + 0.16 * alone + 0.42 * beat * alone + 0.4 * decay(t, T.given, 18);
        shine(order, t, [...T.pulse, T.back + 6, T.given + 2, T.close + 4]);
        order.front.own.value = 0.94 + 0.3 * beat + 0.6 * decay(t, T.given, 18);
        const over = seen(o, FEET.clone().add(v3(0, 2.75 + isle.steve.position.y - FEET.y, 0)), 1080, 1920);
        tag.visible = t >= T.given;
        pin(tag, camera, o, { x: over.x, y: Math.max(over.y - 20, place.y + 100 * place.k + 78), depth: o.dist * 0.9, k: 0.2 + 0.8 * up });
        return { focus: mix(o.dist * 0.92, o.dist * 0.82, alone), aperture: mix(0.03, 0.09, alone), x: o.x, y: o.y, bloom: 0.08 + 0.26 * kick };
      },
    };
  },
  { wait: loaded },
);

export const OrderWaits: React.FC = () => {
  const t = useT();
  const given = t >= T.given;
  return (
      <Space
        room={room}
        faces={{
          order: <Paid name="MVP rank" who="Steve" tone={given ? GREEN : "#d8b4fe"} right={given ? "Delivered" : "Waiting"} hot={given ? 0.2 : 1} />,
          tag: (
            <Panel r={18} bg="rgba(10,8,16,1)" hot={0.8}>
              <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: 14, fontSize: 44, fontWeight: 600, letterSpacing: "-0.03em" }}>
                <span style={{ color: "#c084fc" }}>MVP</span> Steve
              </div>
            </Panel>
          ),
        }}
      />
  );
};

const View: Short["View"] = ({ end }) => (
  <>
    <OrderWaits />
    <Headline rows={["Server restarting?", "The order waits."]} at={-11} out={T.back - 7} />
    <Headline rows={["Back online.", "Delivered."]} at={T.back + 3} out={end - 8} />
  </>
);

export const orderWaits: Short = {
  id: "short-07-order-waits",
  beats: 16,
  hits: [...T.pulse, T.back, T.given, T.close],
  out: { kind: "wave", spot: { x: 506, y: 900 } },
  View,
  cues: () => [
    { at: 0, to: T.dark, sound: "whoosh", event: "the camera comes down to the island", gain: -8 },
    { at: 6, sound: "tick", event: "the light flickers", gain: -6 },
    { at: T.dark - 10, sound: "tick", event: "and again", gain: -4 },
    { at: T.dark, sound: "sub", event: "the light goes out", gain: -2, duck: 3 },
    ...T.pulse.map((at) => ({ at, sound: "pop" as const, event: "the order glows", gain: -9 })),
    { at: T.back - 20, to: T.back, sound: "riser", event: "the server starts", gain: -4 },
    { at: T.back, sound: "impact", event: "the wave runs over the island", gain: 0, duck: 2 },
    { at: T.given, sound: "rankup", event: "the order is delivered", gain: -3 },
    { at: T.close - 4, to: T.close + 14, sound: "whoosh", event: "the camera comes around him", gain: -6 },
  ],
};
