import * as THREE from "three";
import { FontAwesomeIcon } from "@/../node_modules/@fortawesome/react-fontawesome";
import { faCheck } from "@/../node_modules/@fortawesome/free-solid-svg-icons";
import { f, shortOf, useT } from "../brand/kit";
import { flight, glow, HOME, px, shine, solid, stand, sway, v3, wire } from "../brand/set";
import { roomOf, Space, type FacePlan } from "../brand/space";
import { Broadcast, Chat, Command, GREEN, ItemArt, Mono, Paid, Panel, type ItemId } from "../brand/ui";
import { aim, type Orbit } from "../gl/orbit";
import { clamp01, decay, go, mix, pop, SWING } from "../kit/ease";
import { product, type ProductId } from "../parts/demo";

// Players ask for their ranks, one message after the other. All of them fall into one order, and the camera goes down with that order as it takes care of itself.
const T = { fall: f(5), card: f(6), command: f(7.5), ran: f(9), told: f(10), done: f(12), near: f(14) };
const RAN = "lp user Steve parent add mvp";

// The first four are there when the film begins.
const SAID: readonly { who: string; text: string; time: string; at: number }[] = [
  { who: "Steve", text: "I paid for MVP", time: "2:14", at: -40 },
  { who: "Alex", text: "VIP pls", time: "2:31", at: -40 },
  { who: "Zuri", text: "I sent the money", time: "2:44", at: -40 },
  { who: "Steve", text: "where is my rank?", time: "2:51", at: -4 },
  { who: "Kai", text: "admin online?", time: "3:02", at: f(1) },
  { who: "Steve", text: "hello?? admin?", time: "3:09", at: f(2) },
  { who: "Alex", text: "still no rank", time: "3:16", at: f(3) },
  { who: "Steve", text: "it has been an hour", time: "3:20", at: f(4) },
];
const SLOT = { low: 1392, step: 226 };
const FACES = {
  ...Object.fromEntries(SAID.map((_, i) => [`c${i}`, { w: 868, h: 204, r: 44, still: true } as FacePlan])),
  order: { w: 868, h: 232, r: 44 },
  command: { w: 868, h: 176, r: 40 },
  told: { w: 868, h: 338, r: 48 },
} as Record<string, FacePlan>;

const SPOT = { order: 744, command: 988, told: 1286 };
const room = roomOf(FACES, ({ scene, camera, card }) => {
  scene.fog = new THREE.Fog("#050507", 22, 64);
  const said = SAID.map((_, i) => card(`c${i}`));
  const heart = px(506, SPOT.order);
  const light = glow(26, 26, "#8b3ff0", 0, 2.4);
  const order = card("order");
  const command = card("command");
  const told = card("told");
  const steps = [{ o: order, y: SPOT.order, at: T.card }, { o: command, y: SPOT.command, at: T.command }, { o: told, y: SPOT.told, at: T.told }];
  const threads = [[SPOT.order + 116, SPOT.command - 88], [SPOT.command + 88, SPOT.told - 169]].map(([a, b]) => wire(new THREE.LineCurve3(px(506, a, -0.02), px(506, b, -0.02)), { r: 0.026, long: 0.6 }));
  const pool = glow(17, 9, "#8b3ff0", 0, 2.1);
  const back = glow(24, 22, "#7c2fe0", 0, 2.1);
  scene.add(...said, light, back, pool, order, command, told, ...threads);
  const on = (y: number, seen: number, more: Partial<Orbit>): Orbit => ({ at: px(506, y), dist: HOME, yaw: 0, pitch: 0, x: -34, y: seen - 960, ...more });
  return {
    pose: (t) => {
      const orbit = flight(t, [
        { at: -20, to: { at: v3(0, 0), dist: 17.2, yaw: -19, pitch: 3, x: 0, y: 0 }, by: { dist: -0.0012, yaw: 0.42 } },
        { at: f(2) - 4, to: { at: v3(0, 0), dist: 16.7, yaw: 16, pitch: 6, x: 0, y: 0 }, by: { dist: -0.001, yaw: -0.4 }, long: 20 },
        { at: T.fall - 2, to: on(SPOT.order, 960, { dist: 15.9, yaw: -13, roll: -1.5 }), by: { yaw: 0.3, y: -2.4 }, long: 18, ease: SWING },
        { at: T.command - 5, to: on(SPOT.command, 1130, { dist: 15.8, yaw: 10 }), by: { yaw: -0.24, y: -2.2 }, long: 17 },
        { at: T.told - 5, to: on(SPOT.told, 1252, { dist: 16, yaw: -9 }), by: { yaw: 0.24, x: 1.6, y: 1.4 }, long: 17 },
        { at: T.done - 6, to: on(1035, 1035, { dist: 17.4, yaw: 14 }), by: { yaw: -0.75, dist: -0.002 }, long: 20 },
        { at: T.near - 3, to: on(1035, 1035, { dist: 17, yaw: -13, pitch: 4 }), by: { yaw: 0.8, dist: -0.002 }, long: 18 },
      ]);
      aim(camera, orbit);
      const home = go(t, T.fall, 12);
      // Every new message pushes the others up; the one at the top goes back into the dark.
      said.forEach((o, i) => {
        const { at } = SAID[i];
        const come = go(t, at - 6, 11);
        const later = SAID.slice(i + 1).reduce((n, m) => n + go(t, m.at - 3, 11), 0);
        const over = clamp01(later - 3);
        const drawn = go(t, T.fall - 5 + 1.1 * Math.min(4, later), 12, (x) => (x < 0.2 ? -0.05 * Math.sin((x / 0.2) * Math.PI) : ((x - 0.2) / 0.8) ** 2.4));
        const slot = px(506 + 22 * Math.sin(i * 2.3), SLOT.low - SLOT.step * later);
        o.visible = come > 0 && over < 0.98 && drawn < 0.985;
        stand(o, { x: mix(slot.x, heart.x, drawn), y: mix(slot.y, heart.y, drawn) - 3 * (1 - come), z: mix(-0.12 * later - 5 * over, 0, drawn) + 9 * (1 - come), rx: 34 * (1 - come) + 30 * drawn, rz: (-10 + 5 * i) * drawn - 5 * (1 - come), s: mix(1, 0.1, clamp01(drawn)) });
        o.front.own.value = (0.94 - 0.1 * Math.min(3, later)) * (1 - over) + 0.5 * decay(t, at + 2, 12);
        shine(o, t, [at + 4]);
      });
      const hit = decay(t, T.card, 24);
      const gather = go(t, T.fall, T.card - T.fall, (x) => x ** 3) * (t < T.card ? 1 : 0);
      light.position.copy(heart).setZ(-0.8);
      light.scale.setScalar(t < T.card ? mix(1, 0.3, go(t, T.fall, T.card - T.fall, (x) => x ** 2)) : mix(0.3, 1, go(t, T.card, 9)));
      light.power.value = 1.5 * gather + 2.4 * hit;
      back.position.set(4 * Math.sin(t * 0.09), -0.5, -5);
      back.power.value = (0.34 + 0.4 * Math.max(...SAID.map((m) => decay(t, m.at + 3, 14)))) * (1 - home);
      // The step that is on stands closer to the lens and brighter than the others.
      const all = go(t, T.done - 4, 12);
      steps.forEach(({ o, y, at }, i) => {
        const p = i ? pop(t, at, 17) : pop(t, at - 1, 18);
        const next = steps[i + 1] ? go(t, steps[i + 1].at, 12) * (1 - all) : 0;
        o.visible = t >= at - 1;
        const born = i ? 1 : hit;
        stand(o, { x: heart.x, y: px(0, y).y - (i ? 1.8 * (1 - p) : 0), z: (i ? -2.4 * (1 - p) : 1.1 * born) + 0.7 * (1 - next) * (1 - all) * p - 0.5 * next, rx: i ? 44 * (1 - p) : 0, ry: i ? 0 : -22 * hit, s: i ? 0.86 + 0.14 * p : 0.3 + 0.7 * p });
        o.front.own.value = (i ? 0.94 * clamp01(p * 1.6) : 0.94 + 2 * hit) * (1 - 0.42 * next) + 0.45 * decay(t, T.done, 20);
        shine(o, t, [at + 5, T.done + i * 3, T.near + i * 3]);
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
      return { focus: orbit.dist - 0.4, aperture: mix(0.12, 0.07, home), x: orbit.x, y: orbit.y, bloom: 0.05 + 0.28 * hit };
    },
  };
});

const ByHand: React.FC = () => {
  const t = useT();
  const typed = go(t, T.command + 3, T.ran - T.command - 4, (x) => x) * RAN.length;
  return (
    <Space
      room={room}
      faces={{
        ...Object.fromEntries(SAID.map(({ who, text, time }, i) => [`c${i}`, <Chat key={i} name={who} text={text} time={time} />])),
        order: <Paid name="MVP rank" who="Steve" right={t < T.done ? "Paid $9.99" : "Delivered"} hot={0.9 * Math.max(decay(t, T.done, 40), decay(t, T.card, 30))} />,
        command: <Command rows={[RAN]} n={typed} caret={t < T.ran + 6} />,
        told: <Broadcast rows={["Steve just", "bought MVP rank"]} size={74} note="in game, a few seconds later" />,
      }}
    />
  );
};

// The middle of the night: the clock rolls on, and every order that comes is dealt onto the pile, done.
const NIGHT: readonly { time: string; who: string; id: ProductId; item: ItemId; at: number }[] = [
  { time: "3:04", who: "Kai", id: "legend", item: "legend-rank", at: f(0.75) },
  { time: "3:11", who: "Alex", id: "vip", item: "vip-rank", at: f(2.75) },
  { time: "3:26", who: "Zuri", id: "key_epic", item: "epic-key", at: f(4.75) },
  { time: "3:38", who: "Steve", id: "mvp", item: "mvp-rank", at: f(6.75) },
  { time: "3:52", who: "Kai", id: "trail", item: "particle-trail", at: f(8.75) },
  { time: "3:59", who: "Alex", id: "key_vote", item: "vote-key", at: f(10.5) },
];
const deals = ["n0", "n1", "n2", "n3", "n4", "n5"] as const;
const DEAL = { w: 868, h: 372, r: 52 };
const night = roomOf(Object.fromEntries(deals.map((k) => [k, DEAL])) as Record<(typeof deals)[number], typeof DEAL>, ({ scene, camera, card }) => {
  const cards = deals.map((k) => card(k));
  const times = ["3:00", ...NIGHT.map((n) => n.time)].map((time) => solid(time, 212, { depth: 0.5, wash: ["#d3b0fd", "#ffffff"] }));
  const am = solid("am", 88, { depth: 0.4, wash: ["#c084fc", "#d8b4fe"] });
  const moon = glow(20, 16, "#7c2fe0", 0.4, 2);
  const under = glow(18, 12, "#8b3ff0", 0.3, 2.1);
  scene.add(moon, under, ...times, am, ...cards);
  const left = px(76, 0).x;
  const [clock, pile] = [px(0, 812).y, px(506, 1306)];
  const legs = sway([0, f(3), f(6), f(9)], { dist: 16.8, yaw: 16 });
  return {
    pose: (t) => {
      const o = flight(t, legs);
      aim(camera, o);
      const hit = Math.max(...NIGHT.map((n) => decay(t, n.at, 16)));
      // The hours stand on a wheel that turns on with every order.
      const turn = NIGHT.reduce((v, n) => v + pop(t, n.at - 4, 15), 0);
      times.forEach((w, i) => {
        const a = (i - turn) * 90;
        // The hour that leaves rises less, so it stays clear of the headline.
        const r = a < 0 ? 0.8 : 1.3;
        w.visible = a > -52 && a < 62;
        stand(w, { x: left + w.width / 2, y: clock - r * Math.sin((a * Math.PI) / 180), z: r * (Math.cos((a * Math.PI) / 180) - 1), rx: a });
        w.look.own.value = 0.96 * clamp01(1.9 * Math.cos((a * Math.PI) / 180) - 0.9);
        w.run.uBand.value = mix(-1.6, 2.4, go(t, i ? NIGHT[i - 1].at : 0, 26, (x) => x));
        w.run.uRun.value = 0.8;
      });
      const wide = mix(times[Math.floor(turn)].width, times[Math.min(times.length - 1, Math.ceil(turn))].width, turn % 1);
      stand(am, { x: left + wide + 0.42 + am.width / 2, y: clock - 0.62 });
      cards.forEach((c, i) => {
        const { at } = NIGHT[i];
        const come = go(t, at - 7, 9, (x) => 1 - (1 - x) ** 2.4);
        const later = NIGHT.slice(i + 1).reduce((n, m) => n + pop(t, m.at - 3, 14), 0);
        c.visible = come > 0 && later < 3.4;
        stand(c, { x: pile.x + 5 * (1 - come), y: pile.y + 0.5 * later - 4 * (1 - come), z: -0.95 * later + 11 * (1 - come), rx: 46 * (1 - come), rz: -14 * (1 - come) });
        c.front.own.value = (0.94 + 0.6 * decay(t, at, 14)) * Math.max(0.12, 1 - 0.36 * later);
        shine(c, t, [at + 3]);
      });
      moon.position.set(left + 3 + 3 * Math.sin(t * 0.06), clock + 0.2, -3.4);
      moon.power.value = 0.34 + 0.4 * hit;
      under.position.set(pile.x + 3 * Math.sin(t * 0.08), pile.y, -4);
      under.power.value = 0.3 + 0.4 * hit;
      return { focus: o.dist, aperture: 0.07, x: o.x, y: o.y, bloom: 0.08 };
    },
  };
});

const Night: React.FC = () => (
  <Space
    room={night}
    faces={
      Object.fromEntries(
        NIGHT.map(({ time, who, id, item }, i) => [
          deals[i],
          <Panel key={i} r={52} hot={0.6}>
            <div style={{ position: "absolute", left: 48, right: 48, top: 44, display: "flex", alignItems: "center", gap: 38 }}>
              <ItemArt id={item} h={158} />
              <div>
                <div style={{ fontSize: 72, fontWeight: 620, letterSpacing: "-0.05em", lineHeight: 1.1 }}>{product(id).name}</div>
                <div style={{ fontSize: 46, fontWeight: 450, letterSpacing: "-0.02em", color: "rgba(255,255,255,.62)", marginTop: 4 }}>{who}</div>
              </div>
            </div>
            <div style={{ position: "absolute", left: 48, right: 48, bottom: 42, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span style={{ display: "flex", alignItems: "center", gap: 20, fontSize: 56, fontWeight: 600, letterSpacing: "-0.04em", color: GREEN }}>
                <FontAwesomeIcon icon={faCheck} style={{ fontSize: 44, height: 44 }} />
                Delivered
              </span>
              <Mono size={46} colour="rgba(255,255,255,.62)">{time} am</Mono>
            </div>
          </Panel>,
        ]),
      ) as Record<(typeof deals)[number], React.ReactNode>
    }
  />
);

export const short02 = shortOf({
  id: "short-02-by-hand",
  out: { kind: "fall" },
  parts: [
    {
      id: "chat",
      Act: ByHand,
      at: 0,
      says: [
        { rows: ["Still giving out", "ranks by hand?"], out: 4.8 },
        { rows: ["quickshop does it", "for you."], at: 6.2 },
      ],
      hits: [...SAID.slice(4).map((m) => m.at + 3), T.card, T.command, T.told, T.done, T.near],
      cues: [
        ...SAID.slice(4).map((m, i) => ({ at: m.at + 2, sound: "pop" as const, event: "one more message", gain: -6 + i })),
        { at: T.fall - 8, to: T.card, sound: "riser", event: "every message falls in", gain: -4 },
        { at: T.card, sound: "impact", event: "one order is left", gain: 0, duck: 2 },
        ...Array.from({ length: 6 }, (_, i) => ({ at: T.command + 3 + i * 3, sound: "key" as const, event: "the command types itself", gain: -8 })),
        { at: T.command - 5, to: T.command + 8, sound: "whoosh", event: "down to the command", gain: -8 },
        { at: T.ran, sound: "enter", event: "it runs", gain: -4 },
        { at: T.told - 5, to: T.told + 8, sound: "whoosh", event: "down to the chat", gain: -8 },
        { at: T.told, sound: "chime", event: "the server says it", gain: -5 },
        { at: T.done, sound: "rankup", event: "Delivered", gain: -5 },
        { at: T.near - 3, to: T.near + 12, sound: "whoosh", event: "the camera comes around", gain: -8 },
      ],
    },
    {
      id: "night",
      Act: Night,
      at: 16,
      way: { kind: "crane", dir: 1 },
      says: [{ rows: ["Every order.", "Even at 3 am."] }],
      hits: NIGHT.map((n) => n.at),
      cues: NIGHT.flatMap((n, i) => [
        { at: n.at - 4, sound: "toggle" as const, event: `the clock rolls on to ${n.time}`, gain: -7 },
        { at: n.at, sound: i % 2 ? ("pop" as const) : ("chime" as const), event: "one more order is done", gain: -4 },
      ]),
    },
  ],
});
