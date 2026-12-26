import * as THREE from "three";
import { f, Headline, useT, type Short } from "../brand/kit";
import { copyOf, flight, glow, HOME, px, shine, stand, v3, wire, type Panel } from "../brand/set";
import { roomOf, Space, type FacePlan } from "../brand/space";
import { Broadcast, Chat, Command, Paid } from "../brand/ui";
import { aim, type Orbit } from "../gl/orbit";
import { clamp01, decay, go, mix, pop, SWING } from "../kit/ease";

// Messages pour in until they are a wall. It falls into one order, and the camera goes down with that order as it takes care of itself.
const T = { second: f(0.5), third: f(1), wall: f(1.5), fall: f(5), card: f(6), command: f(7.5), ran: f(9), told: f(10), done: f(12) };
const RAN = "lp user Steve parent add mvp";

const SAID: readonly (readonly [string, string, string])[] = [
  ["Steve", "I paid for MVP", "2:14"], ["Steve", "where is my rank?", "2:31"], ["Steve", "hello?? admin?", "3:02"], ["Alex", "VIP pls", "2:16"], ["Kai", "is anyone here", "2:19"], ["Zuri", "I sent the money", "2:22"],
  ["Alex", "still no rank", "2:27"], ["Kai", "admin online?", "2:35"], ["Zuri", "check your DMs", "2:38"], ["Steve", "it has been an hour", "2:44"], ["Alex", "can I get my key", "2:47"], ["Kai", "??", "2:51"],
  ["Zuri", "refund?", "2:55"], ["Alex", "hello", "2:58"], ["Kai", "I bought Legend", "3:05"], ["Zuri", "who gives the ranks", "3:09"],
];
const CARD = { w: 860, h: 150 } as const;
const FACES = {
  ...Object.fromEntries(SAID.map((_, i) => [`c${i}`, { ...CARD, dense: i < 3 ? 2 : 1, still: true } as FacePlan])),
  order: { w: 868, h: 200 },
  command: { w: 868, h: 152 },
  told: { w: 868, h: 264 },
} as Record<string, FacePlan>;

const [COLS, ROWS] = [9, 27];
const SPOT = { order: 760, command: 1000, told: 1252 };
const room = roomOf(FACES, ({ scene, camera, card }) => {
  scene.fog = new THREE.Fog("#050507", 22, 64);
  const kinds = SAID.map((_, i) => card(`c${i}`));
  const wall: { o: Panel; home: THREE.Vector3; late: number; yaw: number; there: number }[] = [];
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      const [x, y] = [(c - (COLS - 1) / 2) * 9.3 + (r % 2 ? 2.2 : -1.4), (r - (ROWS - 1) / 2) * 1.86];
      const o = copyOf(kinds[3 + ((r * 5 + c * 7) % 13)]);
      const late = ((r * 13 + c * 29) % 17) / 17;
      // The first ones hang there already; the others come faster and faster, from the middle outwards.
      wall.push({ o, home: v3(x, y - 3, -7 - 0.045 * x * x * 0.4 + ((r * 7 + c * 3) % 5) * 0.55), late, yaw: -x * 1.3, there: -19 + 0.95 * Math.hypot(x * 0.8, y) + 34 * late });
      scene.add(o);
    }
  // The wall is dimmer than the three messages in front of it.
  kinds.slice(3).forEach((o) => (o.front.own.value = 0.74));
  const first = [0, 1, 2].map((i) => kinds[i]);
  const heart = px(506, SPOT.order);
  const light = glow(26, 26, "#8b3ff0", 0, 2.4);
  const order = card("order");
  const command = card("command");
  const told = card("told");
  const steps = [{ o: order, y: SPOT.order, at: T.card }, { o: command, y: SPOT.command, at: T.command }, { o: told, y: SPOT.told, at: T.told }];
  const threads = [[SPOT.order + 100, SPOT.command - 76], [SPOT.command + 76, SPOT.told - 132]].map(([a, b]) => wire(new THREE.LineCurve3(px(506, a, -0.02), px(506, b, -0.02)), { r: 0.026, long: 0.6 }));
  const pool = glow(17, 9, "#8b3ff0", 0, 2.1);
  scene.add(...first, light, pool, order, command, told, ...threads);
  const on = (y: number, seen: number, more: Partial<Orbit>): Orbit => ({ at: px(506, y), dist: HOME, yaw: 0, pitch: 0, x: -34, y: seen - 960, ...more });
  return {
    pose: (t) => {
      const orbit = flight(t, [
        { at: -6, to: { at: v3(0, -1.2), dist: 15.4, yaw: -9, pitch: 2, roll: -2, x: 0, y: 0 }, by: { dist: 0.004, yaw: 0.16 } },
        { at: T.wall - 8, to: { at: v3(0, -3, -5), dist: 30, yaw: 9, pitch: 5, roll: 1.5, x: 0, y: 200 }, by: { dist: 0.0032, yaw: 0.22 }, long: 44 },
        { at: T.fall - 2, to: on(SPOT.order, 960, { dist: 15.9, yaw: -13, roll: -1.5 }), by: { yaw: 0.3, y: -2.4 }, long: 18, ease: SWING },
        { at: T.command - 5, to: on(SPOT.command, 1130, { dist: 15.8, yaw: 10 }), by: { yaw: -0.24, y: -2.2 }, long: 17 },
        { at: T.told - 5, to: on(SPOT.told, 1252, { dist: 16, yaw: -9 }), by: { yaw: 0.24, x: 1.6, y: 1.4 }, long: 17 },
        { at: T.done - 6, to: on(1022, 1040, { dist: 18.2, yaw: 11 }), by: { yaw: -0.3, dist: -0.0026, y: 0.4 }, long: 20 },
      ]);
      aim(camera, orbit);
      const home = go(t, T.fall, 12);
      const draw = (late: number) => go(t, T.fall - 3 + late * 6, 12, (x) => (x < 0.2 ? -0.05 * Math.sin((x / 0.2) * Math.PI) : ((x - 0.2) / 0.8) ** 2.4));
      // Every message is thrown past the lens onto its place.
      for (const { o, home: at, late, yaw, there } of wall) {
        const p = draw(late);
        const come = go(t, there, 11);
        o.visible = p < 0.985 && t > there;
        const turn = 1 - p;
        const swirl = 2.4 * Math.sin(Math.PI * clamp01(p)) * (late - 0.5);
        const off = 1 - come;
        stand(o, { x: mix(at.x, heart.x, p) + swirl + 3 * off * (late - 0.5), y: mix(at.y, heart.y, p) + 5 * off, z: mix(at.z, 0, p) + Math.abs(swirl) + 17 * off, ry: yaw * turn + 70 * p * (late - 0.5), rx: 40 * p * (late - 0.3) - 34 * off, rz: 16 * p * (0.5 - late), s: mix(1, 0.1, clamp01(p)) });
      }
      first.forEach((o, i) => {
        const at = px(496 + 28 * i, 830 + 178 * i);
        const p = draw(0.2 * i);
        const come = i ? go(t, [T.second, T.third][i - 1] - 3, 11) : go(t, -9, 14);
        o.visible = p < 0.985 && come > 0.01;
        stand(o, { x: mix(at.x, heart.x, p), y: mix(at.y, heart.y, p) - 1.5 * (1 - come), z: mix(0.2 * i, 0, p) + 9 * (1 - come), rx: 30 * p + 26 * (1 - come), rz: -10 * p, s: mix(1, 0.1, clamp01(p)) });
        shine(o, t, [i ? [T.second, T.third][i - 1] + 4 : 2]);
      });
      const hit = decay(t, T.card, 24);
      const gather = go(t, T.fall, T.card - T.fall, (x) => x ** 3) * (t < T.card ? 1 : 0);
      light.position.copy(heart).setZ(-0.8);
      light.scale.setScalar(t < T.card ? mix(1, 0.3, go(t, T.fall, T.card - T.fall, (x) => x ** 2)) : mix(0.3, 1, go(t, T.card, 9)));
      light.power.value = 1.5 * gather + 2.4 * hit;
      // The step that is on stands closer to the lens and brighter than the others.
      const all = go(t, T.done - 4, 12);
      steps.forEach(({ o, y, at }, i) => {
        const p = i ? pop(t, at, 17) : pop(t, at - 1, 18);
        const next = steps[i + 1] ? go(t, steps[i + 1].at, 12) * (1 - all) : 0;
        o.visible = t >= at - 1;
        const born = i ? 1 : hit;
        stand(o, { x: heart.x, y: px(0, y).y - (i ? 1.8 * (1 - p) : 0), z: (i ? -2.4 * (1 - p) : 1.1 * born) + 0.7 * (1 - next) * (1 - all) * p - 0.5 * next, rx: i ? 44 * (1 - p) : 0, ry: i ? 0 : -22 * hit, s: i ? 0.86 + 0.14 * p : 0.3 + 0.7 * p });
        o.front.own.value = (i ? 0.94 * clamp01(p * 1.6) : 0.94 + 2 * hit) * (1 - 0.42 * next) + 0.45 * decay(t, T.done, 20);
        shine(o, t, [at + 5, T.done + i * 3]);
      });
      const n = t >= T.told ? 2 : t >= T.command ? 1 : 0;
      pool.position.copy(px(506, mix(steps[n].y, 1010, all), -1.6)).x += 1.6 * Math.sin((t - T.card) * 0.07);
      pool.power.value = (0.42 + 0.7 * Math.max(...steps.map((s) => decay(t, s.at, 18)), decay(t, T.done, 22))) * go(t, T.card, 12);
      threads.forEach((w, i) => {
        const at = [T.command, T.told][i] - 5;
        w.visible = t >= at;
        w.drawn.value = go(t, at, 8, (x) => x);
        w.at.value = t < at + 60 ? go(t, at, 13, (x) => x) * 1.2 : -1;
      });
      return { focus: mix(orbit.dist - 0.2, orbit.dist - 0.5, home), aperture: mix(0.2, 0.07, home), x: orbit.x, y: orbit.y, bloom: 0.05 + 0.28 * hit };
    },
  };
});

export const ByHand: React.FC = () => {
  const t = useT();
  const open = go(t, T.fall + 2, 8, (x) => x);
  const typed = go(t, T.command + 3, T.ran - T.command - 4, (x) => x) * RAN.length;
  return (
    <Space
      room={room}
      under={[mix(520, 440, open), mix(740, 630, open)]}
      faces={{
        ...Object.fromEntries(SAID.map(([name, text, time], i) => [`c${i}`, <Chat key={i} name={name} text={text} time={time} />])),
        order: <Paid name="MVP rank" who="Steve" right={t < T.done ? "Paid $9.99" : "Delivered"} hot={0.9 * Math.max(decay(t, T.done, 40), decay(t, T.card, 30))} />,
        command: <Command rows={[RAN]} n={typed} caret={t < T.ran + 6} />,
        told: <Broadcast rows={["Steve just", "bought MVP rank"]} note="in game, a few seconds later" />,
      }}
    />
  );
};

const View: Short["View"] = ({ end }) => (
  <>
    <ByHand />
    <Headline rows={["Still giving out", "ranks by hand?"]} at={-11} out={T.fall - 3} />
    <Headline rows={["quickshop does it", "for you."]} at={T.card + 3} out={end - 8} />
  </>
);

export const byHand: Short = {
  id: "short-02-by-hand",
  beats: 16,
  hits: [T.second, T.third, T.card, T.command, T.told, T.done],
  out: { kind: "fall" },
  View,
  cues: () => [
    { at: 0, to: T.wall, sound: "whoosh", event: "messages pour in", gain: -8 },
    { at: T.second, sound: "pop", event: "another message", gain: -8 },
    { at: T.third, sound: "pop", event: "and one more", gain: -7 },
    { at: T.wall - 8, to: T.fall, sound: "whoosh", event: "the wall of messages opens up", gain: -5 },
    { at: T.fall - 10, to: T.card, sound: "riser", event: "every message falls in", gain: -4 },
    { at: T.card, sound: "impact", event: "one order is left", gain: 0, duck: 2 },
    ...Array.from({ length: 6 }, (_, i) => ({ at: T.command + 3 + i * 3, sound: "key" as const, event: "the command types itself", gain: -8 })),
    { at: T.command - 5, to: T.command + 8, sound: "whoosh", event: "down to the command", gain: -8 },
    { at: T.ran, sound: "enter", event: "it runs", gain: -4 },
    { at: T.told - 5, to: T.told + 8, sound: "whoosh", event: "down to the chat", gain: -8 },
    { at: T.told, sound: "chime", event: "the server says it", gain: -5 },
    { at: T.done, sound: "rankup", event: "Delivered", gain: -5 },
  ],
};
