import type { Product } from "../core/store";
import { f, shortOf, useT, type Scene } from "../brand/kit";
import { flight, glow, itemOf, mark, pin, px, shine, stand, sway, v3, type Leg } from "../brand/set";
import { PRODUCT, ProductCard } from "../brand/shop";
import { roomOf, Space } from "../brand/space";
import { ART, Broadcast, GREEN, Head, itemFile, Paid, Panel, Stripe, Swap } from "../brand/ui";
import { isleModel } from "../gl/isle";
import { loaded } from "../gl/pictures";
import { aim, seen } from "../gl/orbit";
import { clamp01, decay, go, mix, pop, SURGE } from "../kit/ease";
import { product, type ProductId } from "../parts/demo";

// The whole product in one move: an item as large as the frame goes to its place in the store, is bought there, jumps out of the page and falls down to the player in the game.
const T = { card: f(2.88), press: f(5), paid: f(6), leap: f(7.75), land: f(9), say: f(10.5), near: f(13), last: f(15) };
const SHELF = px(506, 972);
const SMALL = 0.8;
// Where the item stands on its card.
const ART_AT = SHELF.clone().add(v3(0, 1.56, 0.34));
const MACRO = px(506, 1060);
// The player stands far below the store.
const FEET = v3(-0.34, -34, 0);
const TALL = 2.75;
const IDS = ["vip", "mvp", "legend"] as const;

const room = roomOf(
  { ...(Object.fromEntries(IDS.map((id) => [id, { ...PRODUCT, dense: id === "mvp" ? 1.8 : 1, still: id !== "mvp" }])) as Record<(typeof IDS)[number], typeof PRODUCT & { dense: number; still: boolean }>), paid: { w: 868, h: 200, r: 40 }, tag: { w: 330, h: 92, r: 18, d: 0.06, dense: 3 }, say: { w: 868, h: 230, r: 44 } },
  ({ scene, camera, card, picture }) => {
    const cards = IDS.map((id) => card(id));
    const [paid, tag, say] = [card("paid"), card("tag"), card("say")];
    const gem = itemOf(picture("gem"), ART["mvp-rank"]);
    const isle = isleModel();
    const { steve } = isle;
    const halo = glow(15, 15, "#8b3ff0", 0.4, 2.1);
    const back = glow(26, 22, "#7c2fe0", 0.36, 2.1);
    const flash = glow(12, 12, "#c084fc", 0, 1.8);
    isle.back.color.set("#ffe9d2");
    isle.cold.color.set("#d5e2ff");
    isle.sky.color.set("#cfd6e8");
    isle.sky.groundColor.set("#3a2a1e");
    isle.back.intensity *= 0.35;
    isle.cold.intensity *= 0.6;
    isle.sky.intensity *= 1.3;
    isle.ring.uRim.value = 0.22;
    isle.ring.uTint.value.set("#b77bff");
    // He stands far under the water of the island, which would cut him off.
    isle.skin.forEach((m) => (m.clippingPlanes = []));
    mark(steve, 1.4, 2);
    scene.add(back, halo, flash, ...cards, paid, gem, steve, isle.lamp, isle.back, isle.cold, isle.sky, tag, say);
    const down = FEET.clone().add(v3(0, 2.6, 0));
    const legs: Leg[] = [
      { at: -20, to: { at: MACRO, dist: 11.2, yaw: -38, pitch: 9, roll: -4, x: -34, y: 100 }, by: { yaw: 0.95, dist: 0.0056, roll: 0.1 } },
      { at: T.card - 6, to: { at: v3(0, 0, 0), dist: 17.2, yaw: 19, pitch: 6, roll: 0, x: 0, y: 0 }, by: { yaw: -0.9, dist: -0.0014 }, long: 20 },
      { at: T.paid - 4, to: { at: v3(0, 0, 0), dist: 16.6, yaw: -17, pitch: -3, roll: 0, x: 0, y: 0 }, by: { yaw: 0.8, dist: -0.0014 }, long: 18 },
      { at: T.leap, to: { at: down, dist: 15.4, yaw: -24, pitch: 4, roll: 0, x: 0, y: 150 }, by: { yaw: 0.7, dist: -0.001 }, long: 18 },
      { at: T.say - 3, to: { at: down, dist: 14.9, yaw: 23, pitch: 7, roll: 0, x: 0, y: 150 }, by: { yaw: -1.2, dist: -0.0018, pitch: -0.1 }, long: 20 },
      { at: T.near - 3, to: { at: down, dist: 14.4, yaw: -24, pitch: 2, roll: 0, x: 0, y: 150 }, by: { yaw: 1.2, dist: -0.0016, pitch: 0.12 }, long: 20 },
      { at: T.last - 3, to: { at: down, dist: 14.2, yaw: 18, pitch: 6, roll: 0, x: 0, y: 150 }, by: { yaw: -0.95, dist: -0.002 }, long: 18 },
    ];
    return {
      lamp: isle.lamp,
      floor: FEET.y,
      gloss: 0.4,
      pose: (t) => {
        const o = flight(t, legs);
        aim(camera, o);
        const home = go(t, T.card - 6, 18, SURGE);
        const press = decay(t, T.press, 12);
        const bought = go(t, T.paid - 5, 14, SURGE);
        const fall = go(t, T.leap, T.land - T.leap + 1, SURGE);
        const upstairs = fall < 0.9;
        cards.forEach((c, i) => {
          const side = i - 1;
          const come = side ? go(t, T.card - 4 + 2 * i, 17, SURGE) : home;
          c.visible = come > 0 && upstairs;
          stand(c, { x: SHELF.x + side * 8.4 + side * 7 * (1 - come), y: SHELF.y - 0.5 * Math.abs(side), z: -3 * Math.abs(side) - 14 * (1 - come) - 0.35 * press - 1.6 * bought, ry: -side * 30, rx: 4 * press, s: SMALL });
          c.front.own.value = side ? 0.42 : 0.94 - 0.2 * bought;
          shine(c, t, side ? [] : [T.card + 9, T.press]);
        });
        paid.visible = bought > 0 && upstairs;
        stand(paid, { x: SHELF.x, y: SHELF.y - 4.32 - 7 * (1 - bought), z: 0.5 - 3 * (1 - bought), rx: -40 * (1 - bought), s: 0.98 });
        shine(paid, t, [T.paid + 5]);
        // The item: as large as the frame, on its card, and on its way to the player.
        const at = MACRO.clone().lerp(ART_AT, home).lerp(FEET.clone().add(v3(0, 3.3, 1.6)), fall);
        const arc = Math.sin(Math.PI * clamp01((t - T.leap + 5) / (T.land - T.leap + 5)));
        // Once it is with the player it circles them, in front and behind.
        const kept = go(t, T.land, 16, SURGE);
        const round = 1.75 - (t - T.land) * 0.082;
        const around = FEET.clone().add(v3(2.55 * Math.cos(round), 3.1 + 0.5 * Math.sin(t * 0.07), 2.55 * Math.sin(round)));
        at.lerp(around, kept);
        stand(gem, { x: at.x, y: at.y + 0.07 * Math.sin(t * 0.12) + 0.9 * arc * (1 - fall), z: at.z + 2.2 * arc, ry: mix(-62 + 3.7 * t, 34 * Math.sin((t - T.card) * 0.11), home) + 360 * go(t, T.press - 2, 22) + 720 * fall, rx: 8 * (1 - home), s: mix(mix(6.9, 2.4, home), 2.5, fall) * (1 + 0.08 * press) * mix(1, 0.62, kept) });
        const up = pop(t, T.land + 1, 15);
        const hop = 0.55 * Math.sin(Math.PI * clamp01((t - T.land - 1) / 12)) + 0.35 * [T.say, T.near, T.last].reduce((v, k) => v + Math.sin(Math.PI * clamp01((t - k) / 11)), 0);
        steve.visible = fall > 0.2;
        steve.scale.setScalar(TALL);
        steve.position.copy(FEET).y += hop;
        steve.rotation.y = 0.16 * Math.sin(t * 0.07);
        isle.armL.rotation.z = -(2.35 + 0.3 * Math.sin((t - T.land) * 0.42)) * clamp01((t - T.land - 1) / 4);
        isle.armR.rotation.z = -isle.armL.rotation.z;
        flash.position.set(FEET.x, FEET.y + 3, 1.2);
        flash.quaternion.copy(camera.quaternion);
        flash.power.value = 1.3 * decay(t, T.land, 16);
        const head = seen(o, FEET.clone().add(v3(0, 2 * TALL + 0.75 + hop, 0)), 1080, 1920);
        tag.visible = t >= T.land + 1;
        pin(tag, camera, o, { x: head.x, y: head.y, depth: o.dist * 0.92, k: 1.35 * (0.2 + 0.8 * up), ry: 8 * Math.sin(t * 0.08) });
        shine(tag, t, [T.land + 5, T.near, T.last]);
        const told = pop(t, T.say - 2, 15);
        say.visible = t > T.say - 2;
        pin(say, camera, o, { x: 506, y: 1372 + 260 * (1 - told), depth: o.dist * 0.72, k: 0.98, rx: -40 * (1 - told), ry: 12 * Math.sin((t - T.say) * 0.075 + 0.5) });
        shine(say, t, [T.say + 3, T.last]);
        halo.position.copy(at).lerp(FEET.clone().add(v3(0, 3, 0)), kept).z -= 1.2 + 5 * home * (1 - fall);
        halo.position.x += 1.4 * Math.sin(t * 0.09);
        halo.power.value = mix(0.55, 0.3, home) + 0.5 * decay(t, T.paid, 16) + 0.5 * decay(t, T.land, 20);
        back.position.set(4.4 * Math.sin(t * 0.1), o.at.y + 0.4, -6);
        back.power.value = 0.34 + 0.3 * decay(t, T.land, 26);
        return { focus: mix(o.dist - (home < 0.5 ? 0.4 : 0), o.dist, home), aperture: mix(0.16, 0.05, home), x: o.x, y: o.y, bloom: 0.07 + 0.14 * decay(t, T.land, 16) };
      },
    };
  },
  { wait: loaded, pictures: { gem: itemFile("mvp-rank") } },
);

const only = Object.fromEntries(IDS.map((id) => [id, (list: Product[]) => [{ ...list.find((p) => p.id === `prod_${id}`)!, description: "", compareAtLabel: null }]])) as Record<(typeof IDS)[number], (list: Product[]) => Product[]>;
const WIDE_ART = ".qs-card-media{height:192px!important}";

export const Flagship: React.FC = () => (
  <Space
    room={room}
    faces={{
      vip: <ProductCard products={only.vip} css={WIDE_ART} />,
      mvp: <ProductCard products={only.mvp} css={`${WIDE_ART}.qs-card-media img{opacity:0!important}`} />,
      legend: <ProductCard products={only.legend} css={WIDE_ART} />,
      paid: <Paid name="MVP rank" who="Steve" right="Paid $9.99" hot={0.9} />,
      tag: (
        <Panel r={18} bg="#0a0810" hot={0.8}>
          <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: 14, fontSize: 44, fontWeight: 600, letterSpacing: "-0.03em" }}>
            <span style={{ color: "#c084fc" }}>MVP</span> Steve
          </div>
        </Panel>
      ),
      say: <Broadcast rows={["Steve just", "bought MVP rank"]} size={70} />,
    }}
  />
);

export const flagship: Scene = {
  Act: Flagship,
  hits: [T.card + 8, T.press, T.paid, T.land, T.say, T.near, T.last],
  cues: [
    { at: 0, to: T.card, sound: "sweep", event: "the item turns in front of the lens", gain: -6 },
    { at: T.card - 6, to: T.card + 9, sound: "whoosh", event: "it goes to its place in the store", gain: -2 },
    { at: T.card + 8, sound: "thud", event: "the product card stands", gain: -4 },
    { at: T.press, sound: "click", event: "Add to cart", gain: -1 },
    { at: T.paid, sound: "chime", event: "Paid", gain: -3 },
    { at: T.leap, to: T.land, sound: "whoosh", event: "the item falls down to the game", gain: 0 },
    { at: T.land + 1, sound: "impact", event: "the player has it", gain: -1, duck: 2 },
    { at: T.land + 3, sound: "rankup", event: "a new rank", gain: -4 },
    { at: T.say, sound: "pop", event: "the server says it", gain: -3 },
    ...[T.near, T.last].map((at) => ({ at: at - 3, to: at + 12, sound: "whoosh" as const, event: "the camera comes around", gain: -8 })),
  ],
};

// The owner's own account: every payment falls onto it from the lens, and the sum above rolls on.
const PAYMENTS: readonly { who: string; id: ProductId; at: number }[] = [
  { who: "Steve", id: "mvp", at: f(1) },
  { who: "Alex", id: "vip", at: f(3) },
  { who: "Kai", id: "legend", at: f(5) },
  { who: "Zuri", id: "key_epic", at: f(7) },
  { who: "Steve", id: "trail", at: f(9) },
];
const SUMS = PAYMENTS.map((_, i) => `$${PAYMENTS.slice(0, i + 1).reduce((sum, p) => sum + product(p.id).price, 0).toFixed(2)}`);
const LINE = { w: 868, h: 156, r: 40 };
const lines = ["p0", "p1", "p2", "p3", "p4"] as const;
const till = roomOf({ sum: { w: 868, h: 430, r: 52 }, ...(Object.fromEntries(lines.map((k) => [k, LINE])) as Record<(typeof lines)[number], typeof LINE>) }, ({ scene, camera, card }) => {
  const sum = card("sum");
  const rows = lines.map((k) => card(k));
  const back = glow(26, 24, "#7c2fe0", 0.4, 2.1);
  scene.add(back, ...rows, sum);
  const legs = sway([0, f(3), f(6), f(9)], { dist: 16.6, yaw: 15, side: -1 });
  return {
    pose: (t) => {
      const o = flight(t, legs);
      aim(camera, o);
      const hit = Math.max(...PAYMENTS.map((p) => decay(t, p.at, 16)));
      stand(sum, { ...px(506, 826), z: 0.35 * hit });
      sum.front.own.value = 0.94 + 0.25 * hit;
      shine(sum, t, PAYMENTS.map((p) => p.at + 2));
      rows.forEach((row, i) => {
        const { at } = PAYMENTS[i];
        const come = go(t, at - 7, 9, (x) => 1 - (1 - x) ** 2.2);
        const later = PAYMENTS.slice(i + 1).reduce((n, p) => n + pop(t, p.at - 2, 14), 0);
        // Three of them have room under the sum. An older one sinks back behind the last.
        const old = clamp01(later - 2);
        row.visible = come > 0 && old < 0.98;
        stand(row, { x: px(506, 0).x + 3 * (1 - come), y: px(0, 1132 + 164 * Math.min(2, later)).y - 5 * (1 - come), z: 13 * (1 - come) - 0.2 * later - 5 * old, rx: 40 * (1 - come), rz: -8 * (1 - come) });
        row.front.own.value = 0.94 + 0.7 * decay(t, at, 14) - 0.16 * Math.min(2, later) - 0.6 * old;
        shine(row, t, [at + 2]);
      });
      back.position.set(4 * Math.sin(t * 0.09), 0.4, -5);
      back.power.value = 0.36 + 0.4 * hit;
      return { focus: o.dist, aperture: 0.06, x: o.x, y: o.y, bloom: 0.08 };
    },
  };
});

const Till: React.FC = () => {
  const t = useT();
  return (
    <Space
      room={till}
      faces={{
        sum: (
          <Panel r={52} hot={0.7 + 0.3 * Math.max(...PAYMENTS.map((p) => decay(t, p.at, 20)))}>
            <div style={{ position: "absolute", left: 50, top: 44, display: "flex", alignItems: "center", gap: 28 }}>
              <span style={{ width: 104, height: 104, borderRadius: 26, display: "grid", placeItems: "center", background: "rgba(168,85,247,.15)", boxShadow: "inset 0 0 0 2px rgba(192,132,252,.36)" }}><Stripe size={74} /></span>
              <span style={{ fontSize: 58, fontWeight: 600, letterSpacing: "-0.045em" }}>Your Stripe account</span>
            </div>
            <Swap of={["$0.00", ...SUMS]} at={PAYMENTS.map((p) => p.at - 1)} w={770} h={176} style={{ position: "absolute", left: 48, top: 156, fontSize: 176, fontWeight: 630, letterSpacing: "-0.06em" }} />
            <div style={{ position: "absolute", left: 54, bottom: 36, fontSize: 36, fontWeight: 460, letterSpacing: "-0.015em", color: "rgba(255,255,255,.6)" }}>before Stripe fees and your plan&apos;s fee</div>
          </Panel>
        ),
        ...(Object.fromEntries(
          PAYMENTS.map(({ who, id }, i) => [
            lines[i],
            <Panel key={i} r={40}>
              <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", gap: 30, padding: "0 44px 0 34px" }}>
                <Head name={who} size={100} r={16} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 52, fontWeight: 610, letterSpacing: "-0.04em", lineHeight: 1.1 }}>{product(id).name}</div>
                  <div style={{ fontSize: 38, fontWeight: 450, letterSpacing: "-0.015em", color: "rgba(255,255,255,.6)" }}>{who}</div>
                </div>
                <span style={{ fontSize: 62, fontWeight: 620, letterSpacing: "-0.045em", color: GREEN }}>+{product(id).priceLabel}</span>
              </div>
            </Panel>,
          ]),
        ) as Record<(typeof lines)[number], React.ReactNode>),
      }}
    />
  );
};

export const short01 = shortOf({
  id: "short-01-flagship",
  out: { kind: "back", spot: { x: 506, y: 1040 } },
  parts: [
    {
      id: "sale",
      ...flagship,
      at: 0,
      says: [
        { rows: ["Sell ranks on your", "Minecraft server."], out: 7.5 },
        { rows: ["It arrives in game.", "By itself."], at: 8.8 },
      ],
    },
    {
      id: "money",
      Act: Till,
      at: 16,
      way: { kind: "whip", dir: 1 },
      says: [{ rows: ["The money goes", "to your Stripe."] }],
      hits: PAYMENTS.map((p) => p.at),
      cues: PAYMENTS.flatMap(({ at }, i) => [
        { at: at - 7, to: at + 2, sound: "whoosh" as const, event: "a payment falls onto the account", gain: -7 },
        { at, sound: i % 2 ? ("pop" as const) : ("chime" as const), event: SUMS[i], gain: -4 },
      ]),
    },
  ],
});
