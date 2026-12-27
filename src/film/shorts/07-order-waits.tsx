import { Img, staticFile } from "remotion";
import { f, shortOf, useT, type Scene } from "../brand/kit";
import { flight, glow, mark, pin, px, shine, stand, sway, v3, type Leg } from "../brand/set";
import { roomOf, Space } from "../brand/space";
import { GREEN, ItemArt, Paid, Panel, Swap, type ItemId } from "../brand/ui";
import { FEET, FLOOR, isleModel } from "../gl/isle";
import { loaded } from "../gl/pictures";
import { aim, seen } from "../gl/orbit";
import { clamp01, decay, go, mix, pop, SURGE } from "../kit/ease";
import { product, type ProductId } from "../parts/demo";

// The light of the server goes down for a second, and the order hangs over it and waits. Then one wave brings everything back and the order is delivered.
const T = { dark: f(2.75), pulse: [f(3.25), f(4.1)], back: f(5), given: f(7), close: f(10), last: f(13) };
const AIM = FEET.clone().add(v3(0, 0.1, 0));
const LEGS: Leg[] = [
  { at: -12, to: { at: AIM, dist: 21, yaw: -58, pitch: 21, x: -20, y: 190 }, by: { yaw: 0.9, dist: -0.004 } },
  { at: T.dark - 2, to: { at: AIM, dist: 17, yaw: -26, pitch: 9, x: -20, y: 235 }, by: { yaw: 0.55, dist: -0.0022, y: 0.5 }, long: 22 },
  { at: T.back - 3, to: { at: AIM, dist: 18.4, yaw: 24, pitch: 20, x: -20, y: 214 }, by: { yaw: 0.95, dist: -0.0016 }, long: 17 },
  { at: T.given - 6, to: { at: AIM, dist: 17.2, yaw: 58, pitch: 12, x: -34, y: 262 }, by: { yaw: -0.7, dist: -0.001 }, long: 18 },
  { at: T.close - 4, to: { at: AIM.clone().add(v3(0, 0.6, 0)), dist: 15.8, yaw: 4, pitch: 9, x: -34, y: 272 }, by: { yaw: -0.8, dist: -0.0018 }, long: 22 },
  { at: T.last - 4, to: { at: AIM.clone().add(v3(0, 0.3, 0)), dist: 17.6, yaw: 34, pitch: 14, x: -34, y: 262 }, by: { yaw: -0.8, dist: -0.002 }, long: 22 },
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
        // Two flickers, then half a light: every block can still be seen.
        const flick = t < T.dark ? 1 - 0.7 * decay(t, 6, 4) - 0.75 * decay(t, T.dark - 10, 4) - 0.6 * decay(t, T.dark - 5, 3) : 1 - go(t, T.dark, 4, (x) => x);
        const came = go(t, T.back, 18, (x) => 1 - (1 - x) ** 2);
        const lit = t < T.back ? Math.max(0.0, flick) : came;
        isle.lamp.intensity = power.lamp * mix(0.12, 1, lit);
        isle.back.intensity = power.back * 0.3 * lit;
        isle.cold.intensity = power.cold * mix(0.42, 0.6, lit);
        isle.sky.intensity = power.sky * mix(0.95, 1.3, lit);
        const r = isle.ring;
        r.uRim.value = 0.55 * (1 - lit);
        r.uDrain.value = 0.42 * (t < T.back ? go(t, T.dark - 2, 5) : 1 - go(t, T.back + 20, 8));
        r.uBack.value = t < T.back ? -10 : mix(-0.4, 13, go(t, T.back, 22, (x) => 1 - (1 - x) ** 1.6));
        r.uTint.value.set("#b77bff");
        r.uRing.value = now.ring = mix(-0.4, 14, go(t, T.back, 22, (x) => 1 - (1 - x) ** 1.6));
        r.uPower.value = now.power = t < T.back ? 0 : 2 * (1 - go(t, T.back + 7, 16, (x) => x));
        r.uTrail.value = 0.18 * decay(t, T.back + 4, 40);
        isle.flash.color.set("#efe6ff");
        isle.flash.intensity = 9 * decay(t, T.back, 20);
        const up = pop(t, T.given, 14);
        isle.steve.position.copy(FEET).y += 0.55 * Math.sin(Math.PI * clamp01((t - T.given) / 12)) + 0.4 * Math.max(...[T.close, T.last].map((k) => Math.sin(Math.PI * clamp01((t - k - 4) / 11))));
        isle.steve.rotation.y = 0.18 * Math.sin(t * 0.05);
        isle.armL.rotation.z = -2.5 * (t > T.given ? 1 - 0.5 * go(t, T.close + 14, 12) : 0) * clamp01((t - T.given) / 4);
        isle.armR.rotation.z = -isle.armL.rotation.z;
        // The order hangs over the island and never goes out.
        const alone = go(t, T.dark, 14, SURGE) * (1 - go(t, T.back - 1, 12, SURGE));
        const beat = Math.max(...T.pulse.map((k) => decay(t, k, 16)));
        const hang = 9 * Math.sin(t * 0.11);
        const place = { x: 506 + 26 * Math.sin(t * 0.08) * alone, y: mix(700, 880, alone) + hang, k: mix(1, 1.06, alone) + 0.05 * beat - 0.05 * kick };
        pin(order, camera, o, { ...place, depth: o.dist * 0.8, ry: 13 * Math.sin(t * 0.06 + 0.6), rx: -4 + 5 * Math.sin(t * 0.045) });
        pin(halo, camera, o, { x: 540 + 260 * Math.sin(t * 0.075), y: 1060 - 120 * alone, depth: o.dist * 1.6, k: 17 });
        halo.power.value = 0.3 + 0.16 * alone + 0.42 * beat * alone + 0.4 * decay(t, T.given, 18);
        shine(order, t, [...T.pulse, T.back + 6, T.given + 2, T.close + 4, T.last + 2]);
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

const OrderWaits: React.FC = () => {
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

export const orderWaits: Scene = {
  Act: OrderWaits,
  hits: [T.dark, T.back, T.given, T.close, T.last],
  cues: [
    { at: 0, to: 20, sound: "whoosh", event: "the camera comes down to the island", gain: -8 },
    { at: 6, sound: "tick", event: "the light flickers", gain: -6 },
    { at: T.dark - 10, sound: "tick", event: "and again", gain: -4 },
    { at: T.dark, sound: "sub", event: "the light goes down", gain: -2, duck: 2 },
    ...T.pulse.map((at) => ({ at, sound: "pop" as const, event: "the order glows", gain: -9 })),
    { at: T.back, sound: "impact", event: "the wave runs over the island", gain: 0, duck: 2 },
    { at: T.given, sound: "rankup", event: "the order is delivered", gain: -3 },
    ...[T.close, T.last].map((at) => ({ at: at - 4, to: at + 14, sound: "whoosh" as const, event: "the camera comes around him", gain: -6 })),
  ],
};

// What came in while the server was away, as a board of departures. The server is back, and row after row turns over by itself until nothing waits.
const B = { on: f(3.25), done: [f(4.5), f(5.5), f(6.5), f(7.5), f(8.5)], hop: f(10) };
const WAIT: readonly { id: ProductId; item: ItemId; who: string }[] = [
  { id: "mvp", item: "mvp-rank", who: "Steve" },
  { id: "vip", item: "vip-rank", who: "Alex" },
  { id: "key_epic", item: "epic-key", who: "Zuri" },
  { id: "legend", item: "legend-rank", who: "Kai" },
  { id: "trail", item: "particle-trail", who: "Alex" },
];
const LINES = ["l0", "l1", "l2", "l3", "l4"] as const;
const LINE = { w: 868, h: 138, r: 34, d: 0.2 };
const board = roomOf<"server" | (typeof LINES)[number]>({ server: { w: 868, h: 186, r: 44 }, l0: LINE, l1: LINE, l2: LINE, l3: LINE, l4: LINE }, ({ scene, camera, card }) => {
  const server = card("server");
  const lines = LINES.map((k) => card(k));
  const back = glow(26, 24, "#7c2fe0", 0.4, 2.1);
  const green = glow(16, 5, "#22c55e", 0, 1.9);
  scene.add(back, green, server, ...lines);
  const legs = sway([0, B.on, B.done[2], B.hop], { dist: 16.7, yaw: 16, pitch: 6 });
  return {
    pose: (t) => {
      const o = flight(t, legs);
      aim(camera, o);
      const on = decay(t, B.on, 18);
      const lit = go(t, B.on, 6);
      stand(server, { ...px(506, 706), z: 0.6 * on, rx: 360 * go(t, B.on - 7, 14, SURGE) });
      server.front.own.value = 0.62 + 0.32 * lit + 0.5 * on;
      shine(server, t, [B.on + 6, B.done[4] + 2]);
      const now = B.done.filter((k) => t >= k).length;
      lines.forEach((line, i) => {
        const turn = go(t, B.done[i] - 7, 14, SURGE);
        const hit = decay(t, B.done[i], 16);
        const hop = Math.sin(Math.PI * clamp01((t - B.hop - 2.2 * i) / 13));
        const nudge = Math.sin(t * 0.13 + i * 1.3) * 0.05;
        stand(line, { ...px(506, 884 + i * 150), z: 1.7 * Math.sin(Math.PI * turn) + 0.8 * hop + nudge, rx: 360 * turn - 14 * hop });
        line.front.own.value = 0.8 + 0.14 * turn + 0.55 * hit + 0.3 * hop;
        shine(line, t, [B.done[i] + 4, B.hop + 2 * i + 3]);
      });
      green.position.copy(px(506, 884 + Math.max(0, now - 1) * 150, -0.5));
      green.power.value = now ? 0.75 * decay(t, B.done[now - 1], 20) : 0;
      back.position.set(4 * Math.sin(t * 0.09), 0, -5);
      back.power.value = 0.3 + 0.12 * lit + 0.4 * on;
      return { focus: o.dist, aperture: 0.06, x: o.x, y: o.y, bloom: 0.08 };
    },
  };
});

const Board: React.FC = () => {
  const t = useT();
  const online = t >= B.on;
  return (
    <Space
      room={board}
      faces={{
        server: (
          <Panel r={44} hot={online ? 0.6 : 0.2}>
            <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", gap: 32, padding: "0 46px 0 34px" }}>
              <Img src={staticFile("mc/isle_grass_side.png")} style={{ width: 122, height: 122, borderRadius: 16, imageRendering: "pixelated", opacity: online ? 1 : 0.4 }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 62, fontWeight: 620, letterSpacing: "-0.05em", lineHeight: 1.1 }}>Your server</div>
                <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 44, fontWeight: 540, letterSpacing: "-0.025em", color: online ? GREEN : "rgba(255,255,255,.55)" }}>
                  <span style={{ width: 20, height: 20, borderRadius: 10, background: "currentColor" }} />
                  {online ? "Online" : "Offline"}
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <Swap of={["5", "4", "3", "2", "1", "0"]} at={B.done} w={150} h={104} right style={{ fontSize: 106, fontWeight: 640, letterSpacing: "-0.06em", color: "#d8b4fe" }} />
                <div style={{ fontSize: 40, fontWeight: 480, letterSpacing: "-0.02em", color: "rgba(255,255,255,.62)" }}>waiting</div>
              </div>
            </div>
          </Panel>
        ),
        ...(Object.fromEntries(
          LINES.map((k, i) => {
            const done = t >= B.done[i];
            return [
              k,
              <Panel key={k} r={34} hot={done ? 0.15 : 0.45}>
                <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", gap: 28, padding: "0 38px 0 30px" }}>
                  <span style={{ width: 92, display: "grid", placeItems: "center" }}><ItemArt id={WAIT[i].item} h={96} /></span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 52, fontWeight: 620, letterSpacing: "-0.05em", lineHeight: 1.08, whiteSpace: "nowrap" }}>{product(WAIT[i].id).name}</div>
                    <div style={{ fontSize: 36, fontWeight: 450, letterSpacing: "-0.02em", color: "rgba(255,255,255,.62)" }}>{WAIT[i].who}</div>
                  </div>
                  <span style={{ fontSize: 52, fontWeight: 600, letterSpacing: "-0.04em", color: done ? GREEN : "#d8b4fe" }}>{done ? "Delivered" : "Waiting"}</span>
                </div>
              </Panel>,
            ];
          }),
        ) as Record<(typeof LINES)[number], React.ReactNode>),
      }}
    />
  );
};

export const short07 = shortOf({
  id: "short-07-order-waits",
  out: { kind: "wave", spot: { x: 506, y: 1184 } },
  parts: [
    {
      id: "island",
      ...orderWaits,
      at: 0,
      says: [
        { rows: ["Server restarting?", "The order waits."], out: 4.6 },
        { rows: ["Back online.", "Delivered."], at: 5.2 },
      ],
    },
    {
      id: "board",
      Act: Board,
      at: 16,
      way: { kind: "crane", dir: -1 },
      says: [{ rows: ["Nobody has to", "do anything."], at: 0.4 }],
      hits: [B.on, ...B.done, B.hop],
      cues: [
        { at: B.on, sound: "toggle", event: "the server is online", gain: -1, duck: 1.5 },
        ...B.done.flatMap((at, i) => [
          { at: at - 7, to: at + 4, sound: "whoosh" as const, event: "a row turns over", gain: -10 },
          { at, sound: i < 4 ? ("pop" as const) : ("chime" as const), event: "Delivered", gain: -4 },
        ]),
        { at: B.hop, to: B.hop + 18, sound: "sweep", event: "a wave runs down the board", gain: -6 },
      ],
    },
  ],
});
