import * as THREE from "three";
import { FontAwesomeIcon } from "@/../node_modules/@fortawesome/react-fontawesome";
import { faApplePay, faCcMastercard, faCcVisa, faGooglePay, faIdeal } from "@/../node_modules/@fortawesome/free-brands-svg-icons";
import { faCheck } from "@/../node_modules/@fortawesome/free-solid-svg-icons";
import { f, flex, shortOf, useT, type Scene } from "../brand/kit";
import { blend, decal, flight, glow, mark, px, shine, stand, sway, v3, type Leg, type Stand } from "../brand/set";
import { roomOf, Space } from "../brand/space";
import { ItemArt, Panel, Swap } from "../brand/ui";
import { aim } from "../gl/orbit";
import { decay, go, mix, SETTLE, SURGE } from "../kit/ease";

// The ways to pay stand open like a fan of glass. On every beat another one steps to the front, and the last of them lies down on the checkout as its button.
const WAYS = ["card", "google", "apple", "blik", "ideal"] as const;
const HERO = 2;
const TURNS = { card: f(0.5), blik: f(1.5), google: f(3), ideal: f(4) } as const;
const T = { around: f(2.75), step: f(5.5), dock: f(7.5), press: f(9.5), paid: f(10.5), near: f(12.5), last: f(14) };
const ROW = { w: 764, h: 168, r: 38, d: 0.2 };
const SHEET = { w: 868, h: 700, r: 48 };
const DOCK = { y: 572 };

const room = roomOf(
  { ...(Object.fromEntries(WAYS.map((w) => [w, { ...ROW, glass: w === "apple" ? 0.92 : 0.8, dense: 2.4 }])) as Record<(typeof WAYS)[number], typeof ROW & { glass: number; dense: number }>), sheet: SHEET },
  ({ scene, camera, card }) => {
    scene.fog = new THREE.Fog("#050507", 17, 40);
    const rows = WAYS.map((w) => card(w));
    const sheet = card("sheet");
    const back = glow(22, 20, "#7c2fe0", 0.4, 2.1);
    const spark = glow(12, 6, "#a855f7", 0, 2);
    const strip = glow(4, 26, "#b56bff", 0.5, 1.4);
    scene.add(back, strip, ...rows, sheet, spark);
    const pivot = px(-60, 1506, -1);
    const middle = px(506, 984);
    const legs: Leg[] = [
      { at: -20, to: { at: v3(0.2, 0, -1.2), dist: 15.8, yaw: -46, pitch: 9, roll: -2, x: 0, y: 40 }, by: { yaw: 0.75, dist: -0.001 } },
      { at: T.around - 6, to: { at: v3(0.2, 0, -1.2), dist: 15.4, yaw: 20, pitch: -3, roll: 2, x: -20, y: 40 }, by: { yaw: 0.45, dist: -0.001, pitch: 0.06 }, long: 22 },
      { at: T.step - 4, to: { at: v3(0, 0, 0), dist: 15.2, yaw: -20, pitch: 5, roll: 0, x: 0, y: 40 }, by: { yaw: 0.5, dist: -0.001 }, long: 18 },
      { at: T.dock - 5, to: { at: v3(0, 0, 0), dist: 17, yaw: 20, pitch: 6, roll: 0, x: 0, y: 0 }, by: { yaw: -1.35, dist: -0.002, pitch: -0.1 }, long: 18 },
      { at: T.paid - 3, to: { at: v3(0, 0, 0), dist: 16.9, yaw: -17, pitch: -4, roll: 0, x: 0, y: 4 }, by: { yaw: 1.35, dist: -0.002, pitch: 0.12 }, long: 18 },
      { at: T.near - 3, to: { at: v3(0, 0, 0), dist: 16.8, yaw: 19, pitch: 7, roll: 0, x: 0, y: 8 }, by: { yaw: -1.35, dist: -0.002 }, long: 18 },
      { at: T.last - 3, to: { at: v3(0, 0, 0), dist: 16.2, yaw: -13, pitch: 2, roll: 0, x: 0, y: 8 }, by: { yaw: 0.9, dist: -0.002 }, long: 18 },
    ];
    const made = {
      floor: px(0, 1500).y,
      gloss: 0.3,
      pose: (t: number) => {
        const o = flight(t, legs);
        aim(camera, o);
        const settle = go(t, T.step, 24, SETTLE);
        back.position.copy(px(540 + 420 * Math.sin(t * 0.09), 1040 + 160 * Math.sin(t * 0.06), -4));
        back.power.value = 0.46 + 0.4 * decay(t, T.paid, 26) + 0.2 * decay(t, T.dock + 6, 20);
        strip.position.copy(px(980 - 3 * t, 1000, -5));
        strip.power.value = 0.16 * (1 - settle);
        const press = decay(t, T.press, 12);
        made.gloss = 0.3 * (1 - settle);
        rows.forEach((row, i) => {
          const k = i - HERO;
          const spread = 0.62 + 0.38 * go(t, -8, 20);
          const turn = ((23 - (i / (WAYS.length - 1)) * 44) * spread * Math.PI) / 180;
          const arm = 6.1;
          const fan: Stand = { x: pivot.x + Math.cos(turn) * arm, y: pivot.y + 3.98 + Math.sin(turn) * arm * 0.98, z: -1.4 - k * 0.9 + 0.12 * Math.sin(t * 0.09 + i), rz: (turn * 180) / Math.PI, ry: -9, rx: 4, s: 0.96 };
          // Whose beat it is steps to the front, and back again for the next one.
          const beat = TURNS[WAYS[i] as keyof typeof TURNS] ?? T.step;
          const first = i === HERO ? 0 : go(t, beat - 3, 8) * (1 - go(t, beat + f(1) - 4, 9));
          shine(row, t, i === HERO ? [T.step, T.dock + 8, T.near + 2] : [beat]);
          if (i === HERO) {
            const out = go(t, T.step - 5, 14, SURGE);
            const dock = go(t, T.dock - 5, 14, SURGE);
            const near: Stand = { x: px(506, 0).x, y: px(0, 1000).y, z: 1.7, rz: 0, ry: 10 * Math.sin((t - T.step) * 0.08), rx: -4, s: 1 };
            const on: Stand = { x: middle.x, y: middle.y + (SHEET.h / 2 - DOCK.y) / 100, z: 0.12 - 0.12 * press, s: 1 };
            stand(row, blend(blend(fan, near, out), on, dock));
            row.front.own.value = 0.66 + 0.28 * go(t, T.step - 5, 8) + 0.35 * decay(t, T.step, 20) + 0.4 * press;
          } else {
            // The others close behind it and go down into the dark.
            const shut = go(t, T.step - 4 + Math.abs(k), 12, (x) => x * x);
            const front: Stand = { ...fan, x: px(506, 0).x, y: mix(fan.y!, px(0, 1000).y, 0.45), z: 1.1, rz: fan.rz! * 0.3, ry: 0, s: 0.98 };
            stand(row, blend(blend(fan, front, first), { ...fan, x: fan.x! - 3 - 0.5 * i, z: -9, ry: -60, rz: fan.rz! * 0.4 }, shut));
            row.visible = shut < 0.99;
            row.front.own.value = (0.66 + 0.4 * first) * (1 - 0.8 * shut);
          }
        });
        const up = go(t, T.dock - 9, 16, SURGE);
        sheet.visible = t > T.dock - 9;
        shine(sheet, t, [T.dock + 6, T.paid, T.near, T.last]);
        stand(sheet, { x: middle.x, y: middle.y - 0.6 * (1 - up), z: -0.1 - 26 * (1 - up), rx: -30 * (1 - up) });
        spark.position.copy(middle).add(v3(0, (SHEET.h / 2 - DOCK.y) / 100, 0.02));
        spark.power.value = 0.9 * decay(t, T.dock + 6, 18) + 0.8 * decay(t, T.paid, 20);
        const reach = camera.position.distanceTo(rows[HERO].position);
        return { focus: reach, aperture: mix(0.12, 0.04, go(t, T.dock, 14)), x: o.x, y: o.y, bloom: 0.09 };
      },
    };
    return made;
  },
);

const Row: React.FC<{ icon: React.ReactNode; name: string; solid?: number; paid?: boolean }> = ({ icon, name, solid = 0, paid }) => (
  <Panel r={38} bg={solid ? `rgba(${Math.round(mix(20, 244, solid))},${Math.round(mix(16, 244, solid))},${Math.round(mix(28, 245, solid))},${mix(0.55, 1, solid).toFixed(3)})` : "rgba(27,20,40,.9)"} hot={0.45 * (1 - solid)}>
    <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", gap: 34, padding: "0 50px", justifyContent: solid > 0.5 ? "center" : "flex-end", color: solid > 0.5 ? "#050507" : "#fff" }}>
      <span style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 70, flex: "none" }}>{icon}</span>
      <span style={{ fontSize: 58, fontWeight: 600, letterSpacing: "-0.04em", whiteSpace: "nowrap" }}>{paid ? "Paid" : name}</span>
    </div>
  </Panel>
);

const Payments: React.FC = () => {
  const t = useT();
  const solid = go(t, T.dock - 3, 8);
  const paid = t >= T.paid;
  return (
      <Space
        room={room}
        faces={{
          card: <Row icon={<><FontAwesomeIcon icon={faCcVisa} /><FontAwesomeIcon icon={faCcMastercard} /></>} name="Card" />,
          blik: <Row icon={<span style={{ fontWeight: 760, fontSize: 60, letterSpacing: "-0.03em" }}>blik</span>} name="BLIK" />,
          apple: (
            <Row
              icon={paid ? <span style={{ width: 84, height: 84, borderRadius: "50%", background: "#16a34a", color: "#fff", fontSize: 42, display: "flex", alignItems: "center", justifyContent: "center" }}><FontAwesomeIcon icon={faCheck} /></span> : <FontAwesomeIcon icon={faApplePay} style={{ fontSize: solid > 0.5 ? 112 : 92 }} />}
              name={solid > 0.5 ? "$9.99" : "Apple Pay"}
              solid={solid}
              paid={paid}
            />
          ),
          google: <Row icon={<FontAwesomeIcon icon={faGooglePay} style={{ fontSize: 92 }} />} name="Google Pay" />,
          ideal: <Row icon={<FontAwesomeIcon icon={faIdeal} style={{ fontSize: 84 }} />} name="iDEAL" />,
          sheet: (
            <Panel r={48} hot={paid ? 0.8 : 0}>
              <div style={{ position: "absolute", left: 52, right: 52, top: 56, display: "flex", alignItems: "center", gap: 40 }}>
                <ItemArt id="mvp-rank" h={236} />
                <div>
                  <div style={{ fontSize: 46, fontWeight: 480, letterSpacing: "-0.025em", color: "rgba(255,255,255,.6)" }}>MVP rank</div>
                  <div style={{ fontSize: 118, fontWeight: 620, letterSpacing: "-0.055em", lineHeight: 1.1, whiteSpace: "nowrap" }}>$9.99</div>
                </div>
              </div>
              <div style={{ position: "absolute", left: 54, top: 402, fontSize: 38, fontWeight: 450, letterSpacing: "-0.015em", color: "rgba(255,255,255,.5)" }}>{paid ? "Payment complete" : "Paying as Steve"}</div>
            </Panel>
          ),
        }}
      />
  );
};

// Two drums, one with every language of the store and one with every currency. Where they stop, that is how the product above them is sold.
const LANGUAGES = ["English", "Polski", "Deutsch", "Français", "Español", "Italiano", "Português (Brasil)", "Nederlands", "Svenska", "Norsk (bokmål)", "Dansk", "Suomi", "Čeština", "Slovenčina", "Magyar", "Română", "Türkçe", "Українська", "日本語"];
const CURRENCIES = ["PLN", "EUR", "USD", "GBP", "CAD", "AUD", "CHF", "SEK", "NOK", "DKK", "CZK", "BRL", "JPY"];
const STOPS = [
  { at: -99, language: "English", currency: "USD", name: "MVP rank", price: "$9.99", button: "Add to cart" },
  { at: f(1.5), language: "Deutsch", currency: "EUR", name: "MVP-Rang", price: "8,99 €", button: "In den Warenkorb" },
  { at: f(3.5), language: "Português (Brasil)", currency: "BRL", name: "Cargo MVP", price: "R$ 49,90", button: "Adicionar ao carrinho" },
  { at: f(5.5), language: "Polski", currency: "PLN", name: "Ranga MVP", price: "39,99 zł", button: "Dodaj do koszyka" },
  { at: f(7.5), language: "Français", currency: "EUR", name: "Grade MVP", price: "8,99 €", button: "Ajouter au panier" },
  { at: f(9.5), language: "English", currency: "USD", name: "MVP rank", price: "$9.99", button: "Add to cart" },
] as const;
export const SPINS = STOPS.slice(1).map((s) => s.at);
const ROUND = 1482;
const RADIUS = ROUND / 200 / Math.PI;
const WIDE = { languages: 548, currencies: 302 };
const drumOf = (w: number, map: THREE.Texture) => {
  const g = new THREE.CylinderGeometry(RADIUS, RADIUS, w / 100, 128, 1, true).rotateZ(Math.PI / 2);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 1 - uv.getY(i), uv.getX(i));
  // What turns away from the lens goes dark, so one row is read at a time.
  const look = new THREE.ShaderMaterial({
    uniforms: { map: { value: map }, light: { value: 1 } },
    vertexShader: "varying vec2 vUv; varying vec3 vN; varying vec3 vP; void main(){ vUv = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 p = modelMatrix * vec4(position, 1.0); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }",
    fragmentShader: "uniform sampler2D map; uniform float light; varying vec2 vUv; varying vec3 vN; varying vec3 vP; void main(){ float front = max(vN.z, 0.0); vec3 c = texture2D(map, vUv).rgb; float rim = pow(1.0 - front, 3.0); gl_FragColor = vec4(c * light * mix(0.02, 1.0, pow(front, 7.0)) + vec3(0.03, 0.012, 0.06) * front + vec3(0.13, 0.05, 0.28) * rim * front * 2.0, 1.0); }",
  });
  return Object.assign(mark(new THREE.Mesh(g, look), w / 100, 2 * RADIUS), { look });
};
const drums = roomOf(
  { product: { w: 868, h: 420, r: 46 }, languages: { w: WIDE.languages, h: ROUND, r: 0, still: true }, currencies: { w: WIDE.currencies, h: ROUND, r: 0, still: true }, bar: { w: 896, h: 112, r: 34, still: true } },
  ({ scene, camera, card, map }) => {
    const top = card("product");
    const [one, two] = [drumOf(WIDE.languages, map("languages")), drumOf(WIDE.currencies, map("currencies"))];
    const bar = decal(896, 112, map("bar"));
    const back = glow(28, 24, "#7c2fe0", 0.4, 2.1);
    const lamp = glow(15, 3.4, "#a855f7", 0.3, 2);
    scene.add(back, one, two, lamp, top, bar);
    const y = px(0, 1318).y;
    const left = px(72, 0).x;
    const turned = (t: number, list: readonly string[], key: "language" | "currency", late: number) =>
      STOPS.reduce((sum, stop, i) => {
        const row = (s: (typeof STOPS)[number]) => list.indexOf(s[key]) + 0.5;
        if (!i) return row(stop);
        // Always the same way round, and never less than half a turn.
        const way = (((row(stop) - row(STOPS[i - 1])) % list.length) + list.length) % list.length;
        return sum + (way < list.length / 2 ? way + (key === "currency" ? list.length : 0) : way) * go(t, stop.at - 9 + late, 16, SURGE);
      }, 0) / list.length;
    const legs = sway([0, SPINS[1], SPINS[2], SPINS[3], SPINS[4]], { dist: 16.8, yaw: 15, pitch: 5, side: -1 });
    return {
      pose: (t) => {
        const o = flight(t, legs);
        aim(camera, o);
        const hit = Math.max(...SPINS.map((k) => decay(t, k + 2, 16)));
        stand(top, { ...px(506, 880), z: 0.3 * hit });
        shine(top, t, SPINS.map((k) => k + 4));
        stand(one, { x: left + WIDE.languages / 200, y, z: -RADIUS, rx: -360 * turned(t, LANGUAGES, "language", 0) });
        stand(two, { x: left + 8.68 - WIDE.currencies / 200, y, z: -RADIUS, rx: -360 * turned(t, CURRENCIES, "currency", 2) });
        stand(bar, { x: left + 4.34, y, z: 0.14 });
        bar.look.own.value = 0.9 + 0.8 * hit;
        lamp.position.set(left + 4.34, y, 0.1);
        lamp.power.value = 0.12 + 0.5 * hit;
        back.position.set(4 * Math.sin(t * 0.09), 0, -6);
        back.power.value = 0.36 + 0.3 * hit;
        return { focus: o.dist, aperture: 0.05, x: o.x, y: o.y, bloom: 0.07 };
      },
    };
  },
);
const Strip: React.FC<{ of: readonly string[]; size: number }> = ({ of, size }) => (
  <div style={{ position: "absolute", inset: 0, background: "#0b0a12", color: "#fff", fontFamily: flex, fontSize: size, fontWeight: 600, letterSpacing: "-0.04em", whiteSpace: "nowrap" }}>
    {of.map((text, i) => (
      <div key={text} style={{ position: "absolute", left: 0, right: 0, top: (i * ROUND) / of.length, height: ROUND / of.length, display: "flex", alignItems: "center", justifyContent: "center" }}>{text}</div>
    ))}
  </div>
);
const Drums: React.FC = () => (
  <Space
    room={drums}
    faces={{
      product: (
        <Panel r={46} bg="linear-gradient(170deg, #11312c, #0a1716 62%)">
          <div style={{ position: "absolute", left: 42, top: 38, display: "flex", alignItems: "center", gap: 40 }}>
            <ItemArt id="mvp-rank" h={186} />
            <div>
              <Swap of={STOPS.map((s) => s.name)} at={SPINS} w={540} h={74} style={{ fontSize: 60, fontWeight: 560, letterSpacing: "-0.045em", color: "rgba(255,255,255,.82)" }} />
              <Swap of={STOPS.map((s) => s.price)} at={SPINS} w={580} h={124} style={{ fontSize: 118, fontWeight: 640, letterSpacing: "-0.06em", color: "#7df0cf" }} />
            </div>
          </div>
          <div style={{ position: "absolute", left: 36, right: 36, bottom: 34, height: 118, borderRadius: 30, background: "#34d3a6", color: "#04110d", display: "grid", placeItems: "center", overflow: "hidden" }}>
            <Words of={STOPS.map((s) => s.button)} at={SPINS} />
          </div>
        </Panel>
      ),
      languages: <Strip of={LANGUAGES} size={56} />,
      currencies: <Strip of={CURRENCIES} size={84} />,
      bar: <div style={{ position: "absolute", inset: 3, borderRadius: 34, boxShadow: "inset 0 0 0 4px #b56bff, inset 0 0 40px rgba(168,85,247,.45)" }} />,
    }}
  />
);
// Words in the middle of a button, each of them as wide as it is.
const Words: React.FC<{ of: readonly string[]; at: readonly number[] }> = ({ of, at }) => {
  const t = useT();
  return of.map((text, i) => {
    const come = i ? go(t, at[i - 1], 10) : 1;
    const gone = i < at.length ? go(t, at[i] - 5, 5, (x) => x * x) : 0;
    return come > 0 && gone < 1 ? <span key={i} style={{ gridArea: "1 / 1", fontSize: 58, fontWeight: 640, letterSpacing: "-0.045em", whiteSpace: "nowrap", transform: `translateY(${(118 * (1 - come - gone)).toFixed(1)}px)` }}>{text}</span> : null;
  });
};

export const languages: Scene = {
  Act: Drums,
  hits: SPINS,
  cues: SPINS.flatMap((at, i) => [
    ...[-6, -4, -2, 0].map((d) => ({ at: at + d, sound: "tick" as const, event: "the drums run", gain: -10 })),
    { at: at + 3, sound: i % 2 ? ("toggle" as const) : ("pop" as const), event: `${STOPS[i + 1].language}, ${STOPS[i + 1].currency}`, gain: -3 },
  ]),
};

export const short11 = shortOf({
  id: "short-11-payments",
  out: { kind: "crane", dir: 1 },
  parts: [
    {
      id: "ways",
      Act: Payments,
      at: 0,
      says: [{ rows: ["Players pay", "their way."] }],
      note: { text: <>Depends on your Stripe account, your<br />currency and the buyer&apos;s country.</>, at: 8.2, y: 1432 },
      hits: [...Object.values(TURNS), T.step, T.dock + 6, T.paid, T.near, T.last],
      cues: [
        ...Object.entries(TURNS).map(([name, at]) => ({ at, sound: "tick" as const, event: `${name} steps to the front`, gain: -2 })),
        { at: T.around - 6, to: T.around + 10, sound: "whoosh", event: "the camera swings around the fan", gain: -5 },
        { at: T.step - 5, to: T.step + 6, sound: "whoosh", event: "Apple Pay steps forward", gain: -2 },
        { at: T.dock + 6, sound: "impact", event: "it is the button of the checkout", gain: -4, duck: 1.5 },
        { at: T.press, sound: "click", event: "Apple Pay, $9.99", gain: -1 },
        { at: T.paid, sound: "rankup", event: "Paid", gain: -3 },
        { at: T.near - 3, to: T.near + 12, sound: "whoosh", event: "the camera comes around", gain: -7 },
      ],
    },
    { id: "languages", ...languages, at: 16, way: { kind: "whip", dir: -1 }, says: [{ rows: ["19 languages.", "13 currencies."] }] },
  ],
});
