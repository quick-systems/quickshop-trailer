import * as THREE from "three";
import { f, Headline, useT, type Short } from "../brand/kit";
import { decal, flight, glow, mixOrbit, px, shine, stand, v3, type Leg } from "../brand/set";
import { roomOf, Space } from "../brand/space";
import { Broadcast, GOLD, Head, Mono, Panel, Swap } from "../brand/ui";
import { aim, type Orbit } from "../gl/orbit";
import { decay, go, mix, pop, SURGE, SWING } from "../kit/ease";

// The message of the server runs past the lens at the size of a street. Then it stands in the chat, the players answer, and the buyers of the store change places.
const T = { turn: f(3.5), say: f(4.5), answers: [f(5.5), f(6.5), f(7.5)], list: f(8.85), up: [f(10.8), f(12.8)], last: f(15) };
const SAY = { w: 868, h: 290, r: 44, dense: 2 };
const ANSWER = { w: 560, h: 116, r: 32, dense: 2 };
const ANSWERS = [["Kai", "gg"], ["Alex", "congrats!"], ["Zuri", "nice one"]] as const;
const LINE = { w: 4300, h: 250 };
const ROW = { w: 868, h: 150, r: 38, dense: 2 };
const BUYERS = [
  { name: "Alex", spent: 56.4 },
  { name: "Kai", spent: 49.95 },
  { name: "Steve", spent: 42.97 },
  { name: "Zuri", spent: 31.5 },
  { name: "Herobrine", spent: 13.37 },
] as const;
const ME = 2;
// Where everybody stands, and from when: first Steve passes one, then the other.
const PLACES = [[0, 1, 2, 3, 4], [0, 2, 1, 3, 4], [2, 0, 1, 3, 4]] as const;
const spentBy = (i: number) => (i === ME ? [0, 1, 2] : [0]).map((n) => `$${(BUYERS[i].spent + 9.99 * n).toFixed(2)}`);
const keys = ["b0", "b1", "b2", "b3", "b4"] as const;
const said = ["a0", "a1", "a2"] as const;

const room = roomOf(
  { line: { ...LINE, dense: 1.6, still: true }, say: SAY, ...(Object.fromEntries(said.map((k) => [k, ANSWER])) as Record<(typeof said)[number], typeof ANSWER>), ...(Object.fromEntries(keys.map((k) => [k, ROW])) as Record<(typeof keys)[number], typeof ROW>) },
  ({ scene, camera, card, map }) => {
    scene.fog = new THREE.Fog("#050507", 18, 60);
    const line = decal(LINE.w, LINE.h, map("line"));
    const glint = glow(16, 9, "#8b3ff0", 0.4, 2);
    const long = glow(60, 8, "#7c2fe0", 0.2, 1.6);
    const rows = keys.map((k) => card(k));
    const back = glow(20, 18, "#7c2fe0", 0, 2.1);
    const say = card("say");
    const answers = said.map((k) => card(k));
    const pool = glow(18, 13, "#8b3ff0", 0, 2.1);
    scene.add(long, glint, line, back, pool, say, ...answers, ...rows);
    const L = LINE.w / 200;
    const far = v3(0, 0, -40);
    const chat = v3(20, 0, -16);
    // How the camera passes the line: next to its first word, along all of it, and away over its end.
    const along = (t: number): Orbit => {
      const p = go(t, -7, T.turn + 7, (x) => (x < 0.5 ? 0.5 * (2 * x) ** 2.6 : 1 - 0.5 * (2 - 2 * x) ** 2.2));
      const x = mix(-L + 9.2, L - 4.4, p);
      return { at: v3(x, 0, 0), dist: mix(14, 12, Math.min(1, 2.2 * p)), yaw: mix(40, -40, p), pitch: mix(-5, 7, p), roll: mix(-3, 3, p), x: 0, y: 90 };
    };
    const legs: Leg[] = [
      { at: -20, to: { at: chat.clone(), dist: 17, yaw: 0, pitch: 0, x: 0, y: 0 } },
      { at: 0, to: { at: chat.clone(), dist: 16.6, yaw: 18, pitch: 6, x: 0, y: 40 }, by: { yaw: 0, dist: 0 }, long: 1 },
      { at: T.list - 5, to: { at: far.clone(), dist: 17, yaw: -19, pitch: 4, x: 0, y: 0 }, by: { yaw: 0.5, dist: -0.0008 }, long: 18 },
      { at: T.up[0] - 2, to: { at: far.clone(), dist: 16.8, yaw: 15, pitch: -2, x: 0, y: 4 }, by: { yaw: -0.5, dist: -0.0008 }, long: 20 },
      { at: T.up[1] - 2, to: { at: far.clone(), dist: 16.6, yaw: -16, pitch: 4, x: 0, y: 4 }, by: { yaw: 0.7, dist: -0.0012 }, long: 20 },
      { at: T.last - 3, to: { at: far.clone(), dist: 16.4, yaw: 17, pitch: -2, x: 0, y: 4 }, by: { yaw: -0.8, dist: -0.0016 }, long: 18 },
    ];
    const made = {
      floor: -1.62,
      gloss: 0.5,
      pose: (t: number) => {
        const q = go(t, T.turn - 2, 17, SURGE);
        const o = mixOrbit(along(t), flight(t, legs.map((l, i) => (i === 1 ? { ...l, to: { ...l.to, yaw: 18 - 0.66 * Math.max(0, t - T.turn), dist: 16.6 * Math.exp(-0.0008 * Math.max(0, t - T.turn)) } } : l))), q);
        aim(camera, o);
        made.gloss = 0.5 * (1 - Math.min(1, q * 3));
        line.visible = q < 0.9;
        line.look.own.value = 1.05 - 0.6 * q;
        glint.position.set(o.at.x + 0.6, 0.1, -0.8);
        glint.visible = long.visible = q < 0.7;
        long.position.set(0, 0, -1);
        // The same message in the chat, all of it, and the answers under it.
        const here = t > T.turn - 3 && t < T.list + 9;
        say.visible = pool.visible = here;
        stand(say, { x: chat.x - 0.34, y: chat.y + 1.55, z: chat.z + 0.6 * decay(t, T.say, 14), s: 1 });
        shine(say, t, [T.say, T.answers[1]]);
        say.front.own.value = 0.94 + 0.3 * decay(t, T.say, 16);
        pool.position.set(chat.x + 2.4 * Math.sin(t * 0.08), chat.y + 0.4, chat.z - 2.5);
        pool.power.value = 0.34 + 0.5 * decay(t, T.say, 18) + 0.3 * Math.max(...T.answers.map((at) => decay(t, at, 14)));
        answers.forEach((a, i) => {
          const come = pop(t, T.answers[i] - 2, 13);
          a.visible = here && t > T.answers[i] - 2;
          stand(a, { x: chat.x - 0.34 + (i % 2 ? 1.54 : -1.54), y: chat.y - 0.85 - 1.36 * i - 1.4 * (1 - come), z: chat.z + 0.5 - 2.4 * (1 - come), rx: -50 * (1 - come), s: 0.7 + 0.3 * come });
        });
        back.position.set(-0.3 + 2.6 * Math.sin(t * 0.07), -1.1, -45);
        back.power.value = 0.36 * go(t, T.list - 6, 12) + 0.35 * Math.max(decay(t, T.up[0] + 9, 22), decay(t, T.up[1] + 9, 22));
        rows.forEach((row, i) => {
          const come = pop(t, T.list - 4 + i * 2, 16);
          shine(row, t, i === ME ? [T.up[0] + 10, T.up[1] + 10, T.last] : [T.list + 4 + 3 * i, T.last + 2 * i]);
          const [a, b] = T.up.map((at) => go(t, at, 13, SWING));
          const slot = mix(mix(PLACES[0].indexOf(i as 0), PLACES[1].indexOf(i as 0), a), PLACES[2].indexOf(i as 0), b);
          const y = px(0, 750 + slot * 163).y;
          // Who goes up comes towards the lens on the way, who is passed goes back.
          const pass = Math.sin(Math.PI * a) + Math.sin(Math.PI * b);
          const mine = i === ME;
          const passed = !mine && Math.abs(slot - Math.round(slot)) > 0.001;
          row.visible = t > T.list - 6;
          stand(row, { x: px(506, 0).x + 7 * (1 - come), y, z: far.z + (mine ? 2.1 * Math.min(1, pass) : passed ? -1.1 * Math.min(1, pass) : 0) - 3 * (1 - come), ry: -38 * (1 - come) + (mine ? -6 * Math.min(1, pass) : 0), rx: mine ? 6 * Math.min(1, pass) : 0 });
          row.front.own.value = mine ? 0.95 + 0.4 * Math.max(decay(t, T.up[0] + 12, 16), decay(t, T.up[1] + 12, 16)) : 0.86;
        });
        return { focus: o.dist, aperture: mix(0.24, 0.05, q), x: o.x, y: o.y, bloom: 0.09 };
      },
    };
    return made;
  },
);

export const Supporters: React.FC = () => {
  const t = useT();
  const order = t >= T.up[1] + 8 ? PLACES[2] : t >= T.up[0] + 8 ? PLACES[1] : PLACES[0];
  return (
      <Space
        room={room}
        faces={{
          line: (
            <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Mono size={196} style={{ fontWeight: 560, letterSpacing: "-0.03em" }}>
                <span style={{ color: GOLD }}>[Server]</span> Steve just bought MVP rank
              </Mono>
            </div>
          ),
          say: <Broadcast rows={["Steve just", "bought MVP rank"]} size={72} />,
          ...(Object.fromEntries(
            said.map((k, i) => [
              k,
              <Panel key={k} r={32}>
                <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", gap: 26, padding: "0 32px 0 24px" }}>
                  <Head name={ANSWERS[i][0]} size={70} />
                  <Mono size={42} colour="rgba(255,255,255,.55)">{ANSWERS[i][0]}</Mono>
                  <Mono size={42}>{ANSWERS[i][1]}</Mono>
                </div>
              </Panel>,
            ]),
          ) as Record<(typeof said)[number], React.ReactNode>),
          ...(Object.fromEntries(
            keys.map((k, i) => {
              const place = order.indexOf(i as 0) + 1;
              const mine = i === ME;
              return [
                k,
                <Panel key={k} r={38} hot={mine ? 1 : 0}>
                  <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", gap: 32, padding: "0 44px 0 40px" }}>
                    <span style={{ width: 40, fontSize: 48, fontWeight: 600, color: place === 1 ? "#d8b4fe" : "rgba(255,255,255,.38)" }}>{place}</span>
                    <Head name={BUYERS[i].name} size={92} r={14} />
                    <span style={{ flex: 1, fontSize: 52, fontWeight: 600, letterSpacing: "-0.04em" }}>{BUYERS[i].name}</span>
                    <Swap of={spentBy(i)} at={i === ME ? T.up.map((at) => at + 2) : []} w={190} h={80} right style={{ fontSize: 48, fontWeight: 560, letterSpacing: "-0.035em", color: mine ? "#d8b4fe" : "rgba(255,255,255,.72)" }} />
                  </div>
                </Panel>,
              ];
            }),
          ) as Record<(typeof keys)[number], React.ReactNode>),
        }}
      />
  );
};

const View: Short["View"] = ({ end }) => (
  <>
    <Supporters />
    <Headline rows={["Your server sees", "who supports it."]} at={-11} out={T.list - 6} />
    <Headline rows={["Your store ranks", "the top buyers."]} at={T.list + 1} out={end - 12} />
  </>
);

export const supporters: Short = {
  id: "short-12-supporters",
  beats: 16.5,
  hits: [T.say, ...T.answers, T.list + 2, ...T.up.map((at) => at + 9), T.last],
  out: { kind: "crane", dir: -1 },
  View,
  cues: () => [
    { at: 0, to: T.turn, sound: "sweep", event: "the message runs past the lens", gain: -4 },
    { at: T.turn - 2, to: T.say + 4, sound: "whoosh", event: "the camera leaves the line for the chat", gain: -1 },
    { at: T.say, sound: "impact", event: "the message stands in the chat", gain: -4, duck: 1.5 },
    ...T.answers.map((at, i) => ({ at, sound: "pop" as const, event: `${ANSWERS[i][0]} answers`, gain: -4 })),
    { at: T.list - 5, to: T.list + 8, sound: "whoosh", event: "the camera flies to the list", gain: -2 },
    ...T.up.map((at, i) => ({ at, to: at + 12, sound: "whoosh" as const, event: "Steve overtakes the next buyer", gain: -5 + i })),
    ...T.up.map((at, i) => ({ at: at + 10, sound: i ? ("rankup" as const) : ("chime" as const), event: `Steve is number ${2 - i}`, gain: -3 })),
  ],
};
