import * as THREE from "three";
import { FontAwesomeIcon } from "@/../node_modules/@fortawesome/react-fontawesome";
import { faArrowRotateLeft, faCheck } from "@/../node_modules/@fortawesome/free-solid-svg-icons";
import { f, Headline, useT, type Short } from "../brand/kit";
import { blend, flight, glow, itemOf, mixOrbit, px, shine, stand, v3, wire, type Leg, type Stand } from "../brand/set";
import { roomOf, Space } from "../brand/space";
import { Swap, ART, Button, GREEN, HAIR, itemFile, Mono, Panel } from "../brand/ui";
import { aim } from "../gl/orbit";
import { clamp01, decay, go, SURGE } from "../kit/ease";

// An order is taken apart in the air, comes together as it is bought, and one press later all of it runs backwards, camera included.
const T = { on: [f(0.5), f(1.5), f(2.5)], front: f(3.5), press: f(5), back: f(5.75), done: f(10.35), near: f(12.5), last: f(14) };
const BASE = { w: 868, h: 760, r: 48 };
const MID = px(506, 1080);
const on = (x: number, y: number, z = 0) => v3((x - BASE.w / 2) / 100, (BASE.h / 2 - y) / 100, z);
// The time of the story: it runs forward until the press and then the same way back, faster.
const clock = (t: number) => (t < T.back ? t : T.back * (1 - go(t, T.back, T.done - T.back - 8, (x) => (x < 0.5 ? 0.5 * (2 * x) ** 1.7 : 1 - 0.5 * (2 - 2 * x) ** 1.7))));
const LEGS: Leg[] = [
  { at: -20, to: { at: v3(0, -1.1, 2.2), dist: 18, yaw: -48, pitch: 26, roll: 5, x: 20, y: 176 }, by: { yaw: 0.6, pitch: -0.12, dist: -0.002 } },
  { at: T.on[2] - 3, to: { at: v3(0, 0, 0), dist: 17, yaw: 18, pitch: 6, roll: 0, x: 0, y: 0 }, by: { yaw: -1.2, pitch: -0.12, dist: -0.002 }, long: 18 },
];
const AFTER: Leg[] = [
  { at: T.done - 12, to: { at: v3(0, 0, 0), dist: 17, yaw: 20, pitch: 7, roll: 0, x: 0, y: 0 }, by: { yaw: -1.15, dist: -0.002, pitch: -0.1 } },
  { at: T.near - 3, to: { at: v3(0, 0, 0), dist: 16.6, yaw: -17, pitch: -3, roll: 0, x: 0, y: 4 }, by: { yaw: 1.15, dist: -0.002 }, long: 18 },
  { at: T.last - 3, to: { at: v3(0, 0, 0), dist: 16.4, yaw: 13, pitch: 4, roll: 0, x: 0, y: 4 }, by: { yaw: -1.1, dist: -0.002 }, long: 18 },
];

const room = roomOf(
  { base: { ...BASE, dense: 2 }, price: { w: 372, h: 150, r: 40, d: 0.2 }, state: { w: 372, h: 104, r: 52, d: 0.16 }, button: { w: 764, h: 132, r: 34, d: 0.2 } },
  ({ scene, camera, card, picture }) => {
    scene.fog = new THREE.Fog("#050507", 19, 42);
    const all = new THREE.Group();
    all.position.copy(MID);
    const base = card("base");
    const price = card("price");
    const state = card("state");
    const button = card("button");
    const gem = itemOf(picture("gem"), ART["mvp-rank"]);
    const back = glow(24, 22, "#7c2fe0", 0.4, 2.1);
    const under = glow(13, 12, "#a855f7", 0.3, 2);
    all.add(base, price, state, button, gem, under);
    scene.add(all, back);
    // Every part: its place in the order, its place in the air, and when it comes down.
    const parts: { o: THREE.Object3D; home: Stand; air: Stand; at: number }[] = [
      { o: gem, home: { ...at(on(166, 170, 0.22)), s: 1.9 }, air: { ...at(on(166, 170, 2.2)), ry: 24, s: 2.2 }, at: T.on[0] },
      { o: price, home: at(on(630, 226, 0.12)), air: at(on(630, 226, 3.4)), at: T.on[1] },
      { o: state, home: at(on(238, 412, 0.1)), air: at(on(238, 412, 4.8)), at: T.on[2] },
    ];
    // Thin lines show where each part belongs, as in the drawing of a machine.
    const lines = parts.map(({ home, air }) => {
      const w = wire(new THREE.LineCurve3(v3(home.x!, home.y!, 0), v3(air.x!, air.y!, air.z! - 0.1)), { r: 0.018, colour: "#a855f7" });
      all.add(w);
      return w;
    });
    return {
      pose: (t) => {
        const c = clock(t);
        const late = t >= T.done - 10;
        const end = go(t, T.done - 12, 18, SURGE);
        const o = mixOrbit(flight(c, LEGS), flight(t, AFTER), end);
        aim(camera, o);
        const press = decay(t, T.press, 12);
        const fast = Math.abs(clock(t + 1) - clock(t - 1)) / 2;
        for (const { o: part, home, air, at: when } of parts) {
          const p = go(c, when - 9, 10, (x) => 1 - (1 - x) ** 3);
          const wobble = 0.12 * Math.sin(t * 0.1 + when);
          stand(part, blend({ ...air, y: air.y! + wobble }, home, p));
        }
        lines.forEach((line, i) => {
          const p = go(c, parts[i].at - 9, 10, (x) => 1 - (1 - x) ** 3);
          line.drawn.value = Math.max(0.0001, 1 - p);
          line.rest.value = 1.1;
          line.visible = p < 0.99 && t < T.done - 10;
        });
        // At the end the state of the order comes down once more, and says something else.
        const again = go(t, T.done - 5, 10, (x) => 1 - (1 - x) ** 3);
        if (late) stand(state, blend(parts[2].air, parts[2].home, again));
        const paid = go(t, T.done - 13, 13, (x) => x * x);
        // The money leaves towards the buyer.
        if (late) stand(price, { ...blend(parts[1].air, { x: 9, y: 5, z: 9, ry: 40 }, paid) });
        price.visible = paid < 1;
        gem.visible = true;
        if (late) {
          const g = go(t, T.done - 10, 12, (x) => 1 - (1 - x) ** 3);
          stand(gem, blend(parts[0].air, parts[0].home, g));
        }
        const armed = t < T.press + 4;
        const show = armed ? go(t, T.front - 3, 12, SURGE) : 1 - go(t, T.back - 2, 8, (x) => x * x);
        button.visible = show > 0;
        stand(button, { ...at(on(434, 626, 0.12 + 3 * (1 - show) - 0.1 * press)), rx: -50 * (1 - show), s: 1 - 0.02 * press });
        button.front.own.value = 0.9 + 0.5 * press;
        stand(base, { z: -0.12 });
        shine(base, t, [T.on[0], T.on[2], T.front + 10, T.done, T.near, T.last]);
        shine(state, t, [T.on[2] + 4, T.done + 4]);
        shine(button, t, [T.front + 6]);
        base.front.own.value = 0.88 + 0.35 * decay(t, T.done + 4, 20);
        const land = Math.max(...T.on.map((k) => decay(t, k, 14)), decay(t, T.done + 2, 18), press);
        under.position.set(0, 0, 0.02 - 0.4);
        under.power.value = 0.2 + 0.7 * land;
        back.position.set(MID.x + 4 * Math.sin(t * 0.08), MID.y, -5);
        back.power.value = 0.34 + 0.02 * fast;
        return { focus: o.dist, aperture: 0.05, x: o.x, y: o.y, bloom: 0.08 };
      },
    };
  },
  { pictures: { gem: itemFile("mvp-rank") } },
);
function at(v: THREE.Vector3): Stand {
  return { x: v.x, y: v.y, z: v.z };
}

export const Refund: React.FC = () => {
  const t = useT();
  const c = clock(t);
  const back = t >= T.done - 10;
  const seconds = Math.floor(clamp01(c / T.back) * 42);
  return (
      <Space
        room={room}
        faces={{
          base: (
            <Panel r={48} hot={back ? 0.9 : 0.25}>
              <div style={{ position: "absolute", left: 52, top: 64, width: 228, height: 228, borderRadius: 40, background: "rgba(255,255,255,.03)", boxShadow: `inset 0 0 0 2px ${HAIR}` }} />
              <div style={{ position: "absolute", left: 322, top: 62 }}>
                <div style={{ fontSize: 62, fontWeight: 620, letterSpacing: "-0.045em", lineHeight: 1.05 }}>MVP rank</div>
              </div>
              <div style={{ position: "absolute", left: 444, top: 151, width: 372, height: 150, borderRadius: 40, boxShadow: `inset 0 0 0 2px ${HAIR}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 84, fontWeight: 600, letterSpacing: "-0.05em", color: `rgba(255,255,255,${(0.4 * clamp01((t - T.done + 6) / 10)).toFixed(3)})`, textDecoration: "line-through", textDecorationThickness: 5 }}>$9.99</div>
              <div style={{ position: "absolute", left: 52, top: 360, width: 372, height: 104, borderRadius: 52, boxShadow: `inset 0 0 0 2px ${HAIR}` }} />
              <div style={{ position: "absolute", right: 56, top: 362, textAlign: "right" }}>
                <div style={{ fontSize: 40, fontWeight: 540, letterSpacing: "-0.03em" }}>Steve</div>
                <Mono size={36} colour="rgba(255,255,255,.45)">18:24:{String(seconds).padStart(2, "0")}</Mono>
              </div>
              <div style={{ position: "absolute", left: 52, right: 52, top: 516, height: 2, background: HAIR }} />
              {back ? (
                <div style={{ position: "absolute", left: 54, right: 54, top: 566, color: "rgba(255,255,255,.78)", opacity: go(t, T.done - 6, 10, (x) => x) }}>
                  <Swap of={["The full $9.99 goes back to Steve.", "The quickshop fee goes back to you."]} at={[T.near - 2]} w={760} h={64} style={{ fontSize: 45, fontWeight: 500, letterSpacing: "-0.03em" }} />
                </div>
              ) : null}
            </Panel>
          ),
          price: (
            <Panel r={40} bg="linear-gradient(160deg, #8b3fe0, #4f1799)">
              <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 98, fontWeight: 640, letterSpacing: "-0.055em" }}>$9.99</div>
            </Panel>
          ),
          state: (
            <Panel r={52} bg={back ? "#231535" : "#0f2417"} style={{ boxShadow: `inset 0 0 0 2px ${back ? "rgba(192,132,252,.6)" : "rgba(74,222,128,.42)"}` }}>
              <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: 20, fontSize: 48, fontWeight: 600, letterSpacing: "-0.035em", color: back ? "#d8b4fe" : GREEN }}>
                <FontAwesomeIcon icon={back ? faArrowRotateLeft : faCheck} style={{ fontSize: 38 }} />
                {back ? "Refunded" : "Completed"}
              </div>
            </Panel>
          ),
          button: <Button size={52} press={0} style={{ position: "absolute", inset: 0, borderRadius: 34 }}>Refund order</Button>,
        }}
      />
  );
};

const View: Short["View"] = ({ end }) => (
  <>
    <Refund />
    <Headline rows={["Wrong purchase?", "Refund it."]} at={-11} out={T.done - 7} />
    <Headline rows={["quickshop returns", "its fee too."]} at={T.done} out={end - 8} />
  </>
);

export const refund: Short = {
  id: "short-15-refund",
  beats: 15.5,
  hits: [...T.on, T.front + 6, T.press, T.done + 2, T.near, T.last],
  out: { kind: "whip", dir: -1 },
  View,
  cues: () => [
    ...T.on.map((at, i) => ({ at, sound: "thud" as const, event: ["the item", "the price", "the state"][i] + " comes down on the order", gain: -4 + i })),
    { at: T.press, sound: "click", event: "Refund order", gain: 0 },
    { at: T.back, to: T.done - 5, sound: "riser", event: "the purchase runs backwards", gain: -2 },
    { at: T.done + 3, sound: "chime", event: "Refunded", gain: -2, duck: 1.5 },
    ...[T.near, T.last].map((at) => ({ at: at - 3, to: at + 12, sound: "whoosh" as const, event: "the camera comes around", gain: -8 })),
  ],
};
