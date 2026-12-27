import * as THREE from "three";
import { f, shortOf, useT } from "../brand/kit";
import { faceFile, playerOf, type PlayerName } from "../brand/players";
import { bodyOf, decal, flight, glow, mark, polished, px, shine, solid, stand, sway, v3, type Leg } from "../brand/set";
import { roomOf, Space } from "../brand/space";
import { GOLD, Head, Mono, Panel, Swap } from "../brand/ui";
import { loaded } from "../gl/pictures";
import { aim } from "../gl/orbit";
import { clamp01, decay, go, mix, pop, SURGE, SWING } from "../kit/ease";

// The message of the server stands in the chat, as large as the frame, and the players answer. Then the buyers of the store change places.
const T = { answers: [-20, f(0.75), f(3)], list: f(6.35), up: [f(8.8), f(11)], last: f(13.5) };
const SAY = { w: 868, h: 450, r: 0, dense: 2.4, still: true };
const ANSWER = { w: 620, h: 124, r: 34, dense: 2 };
const ANSWERS = [["Kai", "gg"], ["Alex", "congrats!"], ["Zuri", "nice one"]] as const;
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
  { say: SAY, ...(Object.fromEntries(said.map((k) => [k, ANSWER])) as Record<(typeof said)[number], typeof ANSWER>), ...(Object.fromEntries(keys.map((k) => [k, ROW])) as Record<(typeof keys)[number], typeof ROW>) },
  ({ scene, camera, card, map }) => {
    scene.fog = new THREE.Fog("#050507", 18, 60);
    const rows = keys.map((k) => card(k));
    const back = glow(20, 18, "#7c2fe0", 0, 2.1);
    const say = decal(SAY.w, SAY.h, map("say"));
    const answers = said.map((k) => card(k));
    const pool = glow(18, 13, "#8b3ff0", 0, 2.1);
    scene.add(back, pool, say, ...answers, ...rows);
    const far = v3(0, 0, -40);
    const chat = v3(16, 0, -14);
    const legs: Leg[] = [
      { at: -20, to: { at: chat.clone(), dist: 15.8, yaw: 24, pitch: 7, roll: 1, x: 0, y: 0 }, by: { yaw: -0.95, dist: 0.002 } },
      { at: f(2) - 3, to: { at: chat.clone(), dist: 16.6, yaw: -20, pitch: 3, roll: 0, x: 0, y: 0 }, by: { yaw: 0.95, dist: -0.002 }, long: 20 },
      { at: f(4) - 3, to: { at: chat.clone(), dist: 15.9, yaw: 19, pitch: 6, roll: 0, x: 0, y: 0 }, by: { yaw: -0.95, dist: -0.002 }, long: 20 },
      { at: T.list - 5, to: { at: far.clone(), dist: 17, yaw: -19, pitch: 4, x: 0, y: 0 }, by: { yaw: 0.5, dist: -0.0008 }, long: 18 },
      { at: T.up[0] - 2, to: { at: far.clone(), dist: 16.8, yaw: 15, pitch: -2, x: 0, y: 4 }, by: { yaw: -0.5, dist: -0.0008 }, long: 20 },
      { at: T.up[1] - 2, to: { at: far.clone(), dist: 16.6, yaw: -16, pitch: 4, x: 0, y: 4 }, by: { yaw: 0.7, dist: -0.0012 }, long: 20 },
      { at: T.last - 3, to: { at: far.clone(), dist: 16.4, yaw: 17, pitch: -2, x: 0, y: 4 }, by: { yaw: -0.8, dist: -0.0016 }, long: 18 },
    ];
    return {
      pose: (t: number) => {
        const o = flight(t, legs);
        aim(camera, o);
        const q = go(t, T.list - 5, 17);
        // The same message in the chat, all of it, and the answers under it.
        const here = t < T.list + 9;
        say.visible = pool.visible = here;
        const words = { x: chat.x - 0.34, y: px(0, 905).y };
        stand(say, { ...words, z: chat.z + 0.4 * Math.max(...T.answers.map((at) => decay(t, at, 12))) });
        say.look.own.value = 1 + 0.25 * decay(t, 2, 20);
        pool.position.set(chat.x + 2.4 * Math.sin(t * 0.08), chat.y + 0.4, chat.z - 2.5);
        pool.power.value = 0.4 + 0.35 * Math.max(...T.answers.map((at) => decay(t, at, 14)));
        answers.forEach((a, i) => {
          const come = pop(t, T.answers[i] - 2, 13);
          a.visible = here && t > T.answers[i] - 2;
          stand(a, { x: chat.x - 0.34 + (i % 2 ? 1.24 : -1.24), y: px(0, 1204 + 138 * i).y - 1.4 * (1 - come), z: chat.z + 0.5 - 2.4 * (1 - come), rx: -50 * (1 - come), s: 0.7 + 0.3 * come });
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
        return { focus: o.dist, aperture: mix(0.1, 0.05, q), x: o.x, y: o.y, bloom: 0.09 };
      },
    };
  },
);

const Supporters: React.FC = () => {
  const t = useT();
  const order = t >= T.up[1] + 8 ? PLACES[2] : t >= T.up[0] + 8 ? PLACES[1] : PLACES[0];
  return (
      <Space
        room={room}
        faces={{
          say: (
            <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", justifyContent: "center" }}>
              {[<span key="s" style={{ color: GOLD }}>[Server]</span>, "Steve just", "bought MVP rank"].map((row, i) => (
                <Mono key={i} size={98} style={{ fontWeight: 600, letterSpacing: "-0.055em", lineHeight: 1.32 }}>{row}</Mono>
              ))}
            </div>
          ),
          ...(Object.fromEntries(
            said.map((k, i) => [
              k,
              <Panel key={k} r={32}>
                <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", gap: 26, padding: "0 32px 0 24px" }}>
                  <Head name={ANSWERS[i][0]} size={80} />
                  <Mono size={46} colour="rgba(255,255,255,.55)">{ANSWERS[i][0]}</Mono>
                  <Mono size={46}>{ANSWERS[i][1]}</Mono>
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

// The first three of that list as a podium. The light finds the one who gave the most.
const PODIUM: readonly { who: PlayerName; place: number; x: number; high: number; at: number }[] = [
  { who: "Alex", place: 2, x: -2.86, high: 2.2, at: f(0.85) },
  { who: "Steve", place: 1, x: 0, high: 3.1, at: f(1.75) },
  { who: "Kai", place: 3, x: 2.86, high: 1.5, at: f(0.35) },
];
const P = { light: f(3.1), low: f(5), cheer: f(7), last: f(9) };
const SIZE = 1.62;
const stage = roomOf(
  { alex: { w: 270, h: 96, r: 22, d: 0.08, dense: 2.4 }, steve: { w: 420, h: 112, r: 26, d: 0.08, dense: 2.4 }, kai: { w: 250, h: 96, r: 22, d: 0.08, dense: 2.4 } },
  ({ scene, camera, card, picture }) => {
    const ground = px(0, 1500).y;
    const mid = -0.34;
    const tags = { Alex: card("alex"), Steve: card("steve"), Kai: card("kai"), Zuri: card("kai") };
    const steps = PODIUM.map(({ who, place, x, high }) => {
      const look = polished({ color: "#17131f", roughness: 0.28, metalness: 0.4 }, 0.12, 0.7);
      const block = mark(new THREE.Mesh(bodyOf(2.7, high, 2.3, 0.1).translate(0, high / 2, 0), look), 2.7, high);
      const digit = solid(`${place}`, place === 1 ? 150 : 110, { depth: 0.16 });
      const player = playerOf(who, who === "Steve" ? undefined : picture(who));
      const step = new THREE.Group();
      step.add(block, digit, player);
      stand(digit, { y: high / 2 - (place === 1 ? 0.25 : 0), z: 1.2 });
      step.position.x = mid + x;
      scene.add(step, tags[who]);
      return { step, look, digit, player };
    });
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.7, 2.5, 13, 64, 1, true).translate(0, 6.5, 0),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: { power: { value: 0 } },
        vertexShader: "varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }",
        fragmentShader: "uniform float power; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ float soft = pow(abs(dot(vN, vV)), 2.4); float a = soft * smoothstep(0.0, 0.18, vUv.y) * power; gl_FragColor = vec4(vec3(0.62, 0.42, 1.0) * a, a); }",
      }),
    );
    beam.position.set(mid, ground + 2.6, 0);
    const pool = glow(9, 10, "#a855f7", 0, 2);
    const back = glow(30, 24, "#7c2fe0", 0.34, 2.1);
    scene.add(back, pool, beam);
    const legs = sway([0, P.light, P.low, P.cheer, P.last], { dist: 16.6, yaw: 20, pitch: 5, side: -1, x: 0 });
    return {
      floor: ground,
      gloss: 0.4,
      pose: (t) => {
        const o = flight(t, legs);
        aim(camera, o);
        const lit = go(t, P.light, 4, (x) => x) * (1 - 0.5 * decay(t, P.light + 5, 3));
        const hit = decay(t, P.light, 20);
        PODIUM.forEach(({ who, high, at, place }, i) => {
          const { step, look, digit, player } = steps[i];
          const mine = place === 1;
          const up = pop(t, at - 4, 15);
          const thud = decay(t, at + 2, 14);
          step.position.y = ground - (high + 3.8) * (1 - up);
          step.visible = t > at - 4;
          const hop = (mine ? 0.85 : 0.5) * Math.max(...[...(mine ? [P.light, P.low] : []), P.cheer, P.last].map((k) => Math.sin(Math.PI * clamp01((t - k - (mine ? 0 : 3 * (i + 1) - 2)) / 12))));
          stand(player, { y: high + hop, ry: mine ? 360 * go(t, P.light, 18, SURGE) : 0, s: SIZE });
          const wave = mine ? pop(t, P.light, 10) * (0.86 + 0.14 * Math.sin(t * 0.5)) : go(t, P.cheer - 2, 8) * (0.7 + 0.3 * Math.sin(t * 0.55 + i));
          player.armL.rotation.z = -2.6 * wave - 0.05;
          player.armR.rotation.z = 2.6 * wave + 0.05;
          // The other two look up to the one in the middle.
          player.head.rotation.y = mine ? 0.12 * Math.sin(t * 0.1) : (i ? -0.75 : 0.75) * go(t, P.light, 10) * (1 - go(t, P.cheer, 10));
          player.head.rotation.x = mine ? 0 : -0.25 * go(t, P.light, 10) * (1 - go(t, P.cheer, 10));
          player.light(mine ? 0.8 + 0.3 * lit + 0.4 * hit : 0.8 - 0.2 * lit, mine ? 0.25 * hit : 0);
          look.own.value = 0.12 + 0.6 * thud + (mine ? 0.3 * lit : 0);
          look.rim.value = 0.7 + 1.2 * thud;
          digit.look.own.value = 0.9 + 0.5 * thud;
          const tag = tags[who];
          tag.visible = up > 0.02;
          stand(tag, { x: step.position.x, y: step.position.y + high + hop + 2 * SIZE + (mine ? 0.72 : 0.62), z: 0.3, ry: 0.7 * o.yaw + (mine ? 360 * go(t, P.light, 16, SURGE) : 0), s: mine ? 0.86 + 0.14 * lit : 0.9 });
          shine(tag, t, mine ? [P.light + 6, P.cheer] : [P.cheer + 3 * i]);
        });
        beam.material.uniforms.power.value = 0.5 * lit + 0.5 * hit;
        beam.rotation.z = 0.05 * Math.sin(t * 0.07);
        pool.position.set(mid, ground + 5, -1.8);
        pool.power.value = 0.5 * lit + 0.9 * hit;
        back.position.set(4 * Math.sin(t * 0.09), 0, -6);
        back.power.value = 0.3 + 0.3 * hit;
        return { focus: o.dist, aperture: 0.06, x: o.x, y: o.y, bloom: 0.09 + 0.1 * hit };
      },
    };
  },
  { pictures: { Alex: faceFile("Alex"), Steve: faceFile("Steve"), Kai: faceFile("Kai"), Zuri: faceFile("Zuri") }, wait: loaded },
);
const tagOf = (children: React.ReactNode, size: number, hot: number) => (
  <Panel r={24} bg="#0a0810" hot={hot}>
    <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: 16, fontSize: size, fontWeight: 600, letterSpacing: "-0.035em" }}>{children}</div>
  </Panel>
);
const Stage: React.FC = () => <Space room={stage} faces={{ alex: tagOf("Alex", 54, 0), kai: tagOf("Kai", 54, 0), steve: tagOf(<><span style={{ color: "#c084fc" }}>MVP</span> Steve</>, 66, 1) }} />;

export const short12 = shortOf({
  id: "short-12-supporters",
  out: { kind: "crane", dir: -1 },
  parts: [
    {
      id: "chat",
      Act: Supporters,
      at: 0,
      says: [
        { rows: ["Your server sees", "who supports it."], out: 5.6 },
        { rows: ["Your store ranks", "the top buyers."], at: 6.4 },
      ],
      hits: [...T.answers.slice(1), T.list + 2, ...T.up.map((at) => at + 9), T.last],
      cues: [
        { at: 0, sound: "impact", event: "the message stands in the chat", gain: -5 },
        ...T.answers.slice(1).map((at, i) => ({ at, sound: "pop" as const, event: `${ANSWERS[i + 1][0]} answers`, gain: -4 })),
        { at: T.list - 5, to: T.list + 8, sound: "whoosh", event: "the camera flies to the list", gain: -2 },
        ...T.up.map((at, i) => ({ at, to: at + 12, sound: "whoosh" as const, event: "Steve overtakes the next buyer", gain: -5 + i })),
        ...T.up.map((at, i) => ({ at: at + 10, sound: i ? ("rankup" as const) : ("chime" as const), event: `Steve is number ${2 - i}`, gain: -3 })),
      ],
    },
    {
      id: "podium",
      Act: Stage,
      at: 16,
      way: { kind: "back", spot: { x: 506, y: 1100 } },
      says: [{ rows: ["Give supporters", "their spotlight."] }],
      hits: [...PODIUM.map((p) => p.at), P.light, P.low, P.cheer, P.last],
      cues: [
        ...PODIUM.map(({ at, who }) => ({ at, sound: "thud" as const, event: `${who} comes up`, gain: -4 })),
        { at: P.light, sound: "impact", event: "the light finds Steve", gain: 0, duck: 2 },
        { at: P.light + 4, sound: "rankup", event: "number one", gain: -5 },
        ...[P.low, P.cheer, P.last].map((at) => ({ at: at - 3, to: at + 14, sound: "whoosh" as const, event: "the camera comes around", gain: -7 })),
      ],
    },
  ],
});
