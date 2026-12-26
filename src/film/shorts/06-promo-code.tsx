import * as THREE from "three";
import { GlLayer } from "../gl/Layer";
import { bodyOf, capOf, daylight, mixOrbit, pack, setOf, shade, stand, v3, wordsOf } from "../gl/set";
import { aim, type Orbit } from "../gl/world";
import { clamp01, decay, go, mix, SETTLE, SWING } from "../kit/ease";
import type { Scene, SceneProps } from "../kit/world";
import { useT } from "../scenes/common";
import type { Cue } from "../Sound";
import { DAY, EndCard, f, Ground, Tags, Title, type Tone, type Way } from "./kit";
import { Dialog, signed } from "./shop";

// A code is typed on seven black keys in a sheet of aluminium into the checkout of the store. Enter lets a 5 fall where a 9 stood in the price, and the camera goes on to three wide keys: what the owner decides about a code.
const CODE = "SAVE20";
const KEYS: readonly { text: string; w: number; x: number; z: number; hot?: boolean }[] = [
  ...[..."SAVE"].map((text, i) => ({ text, w: 1, x: (i - 1.5) * 1.09, z: 0 })),
  { text: "2", w: 1, x: -1.5 * 1.09, z: 1.09 },
  { text: "0", w: 1, x: -0.5 * 1.09, z: 1.09 },
  { text: "Enter", w: 2.09, x: 1.09, z: 1.09, hot: true },
];
const RULES = ["20% off", "100 uses", "Ends Sunday"];
// The three places stand side by side, far enough apart that none is in the picture of another.
const [PRICE_X, RULES_X] = [13, 26];
const BLACK = "#1a1a1d";
const WHITE = "#f6f6f8";
const legend = (text: string, w: number, back: string, ink: string, size: number) => ({
  w: Math.round(w * 420),
  h: 420,
  draw: (c: CanvasRenderingContext2D) => {
    c.fillStyle = back;
    c.fillRect(0, 0, w * 420, 420);
    c.fillStyle = ink;
    c.font = `700 ${size}px "Geist"`;
    c.letterSpacing = `${-0.035 * size}px`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(text, w * 210, 210 + size * 0.04);
  },
});
const pictures = pack({}, () => ({
  ...Object.fromEntries(KEYS.map((k) => [k.text, legend(k.text, k.w, k.hot ? WHITE : BLACK, k.hot ? BLACK : WHITE, k.hot ? 150 : 236)])),
  ...Object.fromEntries(RULES.flatMap((r) => [[r, legend(r, 4.27, BLACK, WHITE, 196)], [`${r}!`, legend(r, 4.27, WHITE, BLACK, 196)]])),
}));

const HIGH = 1.08;
const FOOT = 0.3;
const set = setOf((scene, lamp) => {
  scene.add(new THREE.HemisphereLight("#ffffff", "#ffb48a", 1.5));
  for (const [x, y] of [[0, -FOOT], [PRICE_X, 0], [RULES_X, -FOOT]]) {
    const ground = shade(0.4, 12.9);
    ground.position.set(x, y, 0);
    scene.add(ground);
  }
  const metal = new THREE.MeshPhysicalMaterial({ color: "#d3d5da", metalness: 1, roughness: 0.36, envMap: daylight(), envMapIntensity: 1.05 });
  for (const [x, z, d] of [[0, 0.545, 2.09], [RULES_X, 0, 3.18]]) {
    const deck = new THREE.Mesh(bodyOf(4.27 + 0.44, d + 0.44, FOOT, 0.26, 0.05).rotateX(-Math.PI / 2), metal);
    deck.position.set(x, -FOOT / 2, z);
    deck.castShadow = deck.receiveShadow = true;
    scene.add(deck);
  }
  lamp.position.set(-5, 9, 4);
  lamp.intensity = 2.5;
  Object.assign(lamp.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7 });
  const plastic = (map: THREE.Texture) => new THREE.MeshPhysicalMaterial({ map, roughness: 0.62, clearcoat: 0.1, clearcoatRoughness: 0.5, envMap: daylight(), envMapIntensity: 0.4 });
  const cap = (map: THREE.Texture, w: number, x: number, z: number) => {
    const m = new THREE.Mesh(capOf(w, 1, 0.3, 0.17), plastic(map));
    m.castShadow = m.receiveShadow = true;
    m.position.set(x, 0, z);
    scene.add(m);
    return m;
  };
  const keys = KEYS.map((k) => cap(pictures.of(k.text), k.w, k.x, k.z));
  const rules = RULES.map((r, i) => cap(pictures.of(r), 4.27, RULES_X, (i - 1) * 1.09));
  // The price, letter by letter, with the new number waiting above.
  const paint = (color: string) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.34, clearcoat: 0.4, clearcoatRoughness: 0.2, envMap: daylight(), envMapIntensity: 0.7 });
  const [old, fresh] = [paint(BLACK), paint("#ffffff")];
  let x = 0;
  const letters = [..."$19.99", "5"].map((c, i) => {
    const g = wordsOf(c, { depth: 0.34, bevel: 0.03 });
    const m = new THREE.Mesh(g, i === 6 ? fresh : old);
    m.castShadow = m.receiveShadow = true;
    m.scale.setScalar(HIGH);
    const wide = g.width * HIGH;
    const at = i === 6 ? 0 : x + wide / 2;
    if (i < 6) x += wide - 0.055 * HIGH;
    scene.add(m);
    return { m, at };
  });
  letters.forEach((l) => (l.at += PRICE_X - x / 2));
  letters[6].at = letters[2].at;
  const marks = () => [...keys.slice(0, 4), keys[6], ...letters.slice(0, 6).map((l) => l.m), ...rules].map((m) => m.position.clone());
  return { keys, rules, letters, marks };
});

const T = { type: [2, 2.5, 3, 3.5, 4.25, 4.75].map(f), enter: f(6), drop: f(7), rules: f(12), press: [13, 14.5, 16].map(f), end: f(20) };
const down = (t: number, at: number) => (t < at - 4 ? 0 : t < at ? go(t, at - 4, 4, (x) => x * x) : 1 - go(t, at, 7, SETTLE));

const poseAt = (now: number) => {
  const s = set();
  s.keys.forEach((k, i) => {
    const at = T.type[i] ?? T.enter;
    // Enter shakes the others.
    const hop = i < 6 ? decay(now, T.enter, 14) * Math.sin(clamp01((now - T.enter) / 9) * Math.PI) * 0.09 : 0;
    k.position.y = -0.15 * down(now, at) + hop;
  });
  s.letters.forEach(({ m, at }, i) => {
    const land = decay(now, T.drop, 12) * Math.sin((now - T.drop) * 0.9);
    if (i === 6) {
      const p = clamp01((now - T.drop + 11) / 11);
      m.visible = now > T.drop - 11;
      stand(m, { x: at, y: 6.5 * (1 - p * p) + 0.05 * Math.abs(land), rz: 16 * (1 - p) - 1.6 * land, s: HIGH });
    } else if (i === 2) {
      // The old number is knocked out towards the lens.
      const u = Math.max(0, now - T.drop + 1.5);
      m.visible = u < 26;
      stand(m, { x: at + 0.11 * u, y: Math.max(-6, 0.2 * u - 0.021 * u * u), z: 0.6 * clamp01(u / 3) + 0.19 * u, rx: 13 * u, rz: -9 * u, s: HIGH });
    } else stand(m, { x: at + (i > 2 ? 0.03 : -0.03) * land, y: 0.06 * Math.abs(land), rz: (i > 2 ? -1.4 : 1.4) * land, s: HIGH });
  });
  s.rules.forEach((k, i) => {
    k.position.y = -0.15 * down(now, T.press[i]);
    k.material.map = pictures.of(now >= T.press[i] ? `${RULES[i]}!` : RULES[i]);
  });
  const typed = go(now, f(1), f(5), (x) => x);
  const macro: Orbit = { at: v3(0, 0.3, 0.55), dist: 7.7, yaw: mix(-17, -11, go(now, -6, f(2), (x) => x)), pitch: 44, roll: 0, x: -35, y: 130 };
  const keys: Orbit = { at: v3(0, 0.3, 0.55), dist: 8.1, yaw: mix(-9, 9, typed), pitch: 47, x: -35, y: 262 };
  const price: Orbit = { at: v3(PRICE_X, HIGH / 2, 0), dist: mix(8.8, 8.2, go(now, T.drop, f(5), (x) => x)), yaw: mix(14, -12, go(now, T.enter, f(6), (x) => 1 - (1 - x) ** 1.5)), pitch: 9, x: -35, y: 392 };
  const rules: Orbit = { at: v3(RULES_X, 0.3, 0), dist: mix(8.4, 7.9, go(now, T.rules, f(8), (x) => x)), yaw: mix(-12, 9, go(now, T.rules - 8, f(8), (x) => x)), pitch: 50, x: -35, y: 80 };
  const past: Orbit = { at: v3(RULES_X + 9, 0.3, 0), dist: 8, yaw: 9, pitch: 46, x: -35, y: 80 };
  let orbit = mixOrbit(macro, keys, go(now, f(1), 20, SWING));
  orbit = mixOrbit(orbit, price, go(now, T.enter + 1, 17, SWING));
  orbit = mixOrbit(orbit, rules, go(now, T.rules - 8, 22, SWING));
  orbit = mixOrbit(orbit, past, go(now, T.end - 11, 13, (x) => x * x));
  s.lamp.target.position.set(orbit.at.x, 0, 0);
  s.lamp.position.set(orbit.at.x - 5, 9, 4);
  const jolt = decay(now, T.drop, 9) * Math.sin((now - T.drop) * 1.6);
  aim(s.camera, { ...orbit, y: orbit.y + 10 * jolt });
  return { focus: orbit.dist - 0.35, aperture: 0.05, x: orbit.x, y: orbit.y + 10 * jolt, bloom: 0.01 };
};

const WARM: Tone = { ...DAY, ink: "#190a02", soft: "rgba(25,10,2,.88)", accent: ["#ffffff", "#fff3ea"] };
const cart = { prod_legend: 1 };
// The checkout of the store: first the field alone, then what the code does to the sum.
const [WIDE, BIG] = [300, 2.9];
const Till: React.FC<{ t: number }> = ({ t }) => {
  const typed = CODE.slice(0, T.type.filter((a) => t >= a).length);
  const done = t >= T.enter;
  const open = go(t, T.enter + 1, 16, SWING);
  const paid = t >= T.drop;
  const here = go(t, f(1) + 3, 16, SWING);
  const gone = go(t, T.rules - 10, 14, (x) => x * x);
  if (here <= 0 || gone >= 1) return null;
  const h = mix(78, 208, open);
  const css = `
.qs-modal{height:${h}px!important;padding:0 14px!important;overflow:hidden!important;border-width:2px!important;box-shadow:0 26px 50px -22px rgba(60,20,0,.6)!important;display:block!important}
.qs-modal>h3,.qs-modal>p:not(.qs-promo-msg),.qs-modal>.qs-input,.qs-modal-actions,.qs-summary small,.qs-subtotal{display:none!important}
.qs-summary{position:absolute!important;left:14px;right:14px;top:14px;margin:0!important;padding:10px 12px!important;opacity:${clamp01(open * 1.6 - 0.6)}!important}
.qs-summary-line,.qs-discount,.qs-total{white-space:nowrap;font-size:16px!important;line-height:1.3!important;letter-spacing:-.02em}
.qs-summary-lines{margin:0 0 4px!important;padding:0!important;border:0!important}
.qs-discount{font-size:15.5px!important;margin:0!important;visibility:visible!important;opacity:${go(t, T.drop, 6, (x) => x)}!important;color:#d0021b!important;font-weight:700!important}
.qs-total{font-size:24px!important;margin:3px 0 0!important}
.qs-promo{position:absolute!important;left:14px;right:14px;bottom:16px;margin:0!important;gap:8px!important;display:flex!important;align-items:center!important}
.qs-promo .qs-input{height:46px!important;margin:0!important;align-self:center!important;font-size:21px!important;font-weight:650;min-width:0;padding:0 12px!important;border-width:2px!important;letter-spacing:.01em;animation:none!important}
.qs-promo button{height:46px!important;margin:0!important;align-self:center!important;font-size:18px!important;padding:0 14px!important;border-width:2px!important;opacity:1!important;scale:${(1 - 0.07 * down(t, T.enter)).toFixed(3)}}
.qs-promo-msg{display:none!important}`;
  const state = { checkout: true, cart, nickname: "Steve", code: typed, promo: paid ? { signature: signed(cart), code: CODE, discountLabel: "-20%", discount: "$4.00", totalAfter: "$15.99" } : null, promoNote: null };
  return (
    <div data-card="till" style={{ position: "absolute", left: 70, top: mix(690, 584, open), width: WIDE * BIG, height: h * BIG, zIndex: 8000, transform: `perspective(1800px) translateX(${((1 - here) * 1150 - gone * 1250).toFixed(1)}px) rotateX(${(mix(9, 3, open) + (done ? 5 * decay(t, T.enter, 10) : 0)).toFixed(2)}deg) rotateY(${mix(-4, 5, go(t, f(1), T.rules, (x) => x)).toFixed(2)}deg)`, rotate: `${(3 * (1 - here) - 3 * gone).toFixed(2)}deg` }}>
      <div style={{ width: WIDE, height: h, zoom: BIG }}>
        <Dialog w={WIDE} h={h} theme="ink" state={state} css={css} />
      </div>
    </div>
  );
};

// Every row comes down like a key.
const key: Way = (_, t, i) => {
  const a = i * 2;
  const p = clamp01((t - a + 1) / 7);
  return { opacity: clamp01((t - a + 2) / 3), transform: `translateY(${(-52 * (1 - p * p) + (t > a + 6 ? 8 * decay(t, a + 6, 7) * Math.sin((t - a - 6) * 0.9) : 0)).toFixed(1)}px)` };
};

const View: React.FC<SceneProps> = () => {
  const t = useT();
  return (
    <>
      <Ground colour="radial-gradient(ellipse 110% 60% at 47% 52%, #f9823f 0%, #ee6a22 55%, #d95410 100%)" />
      {t < T.end + 3 ? <GlLayer z={2} shot={() => set().shot} aim={(shot) => (shot.pose = poseAt)} there={pictures.there} load={pictures.load} /> : null}
      <Till t={t} />
      <Title rows={["Give your", "players", "*20% off.*"]} size={138} out={T.enter - 2} tone={WARM} />
      <Title rows={["They type it.", "*The price drops.*"]} size={112} at={T.enter + 5} out={T.rules - 9} tone={WARM} />
      <Title rows={["You decide", "*how it works.*"]} size={128} at={T.rules - 4} out={T.end - 8} tone={WARM} />
      <Tags y={545} at={T.rules + 8} out={T.end - 8} tone={WARM} fill="rgba(255,255,255,.6)">On every plan</Tags>
      <Tags y={492} at={T.enter + 8} out={T.rules - 9} tone={WARM} fill="rgba(255,255,255,.6)">Demo store</Tags>
      <EndCard at={T.end - 2} way={key} tone={WARM} />
    </>
  );
};

export const promoCode: Scene[] = [
  {
    id: "promo-code",
    at: 0,
    View,
    cues: (): Cue[] => [
      { at: f(1), to: f(1) + 18, sound: "whoosh", event: "the checkout comes in", gain: -6 },
      ...T.type.map((a, i): Cue => ({ at: a, sound: "key", event: `${CODE[i]} is pressed`, gain: 2, pan: (i % 4) * 0.12 - 0.18 })),
      { at: T.enter, sound: "enter", event: "Enter", gain: 2 },
      { at: T.enter + 1, to: T.enter + 18, sound: "whoosh", event: "along to the price", gain: -3 },
      { at: T.drop, sound: "impact", event: "the 5 lands where the 9 stood", gain: -3, duck: 1.5 },
      { at: T.drop, sound: "thud", event: "it stands", gain: 0 },
      { at: T.drop + 5, sound: "chime", event: "the sum is smaller", gain: -6 },
      { at: T.rules - 8, to: T.rules + 12, sound: "whoosh", event: "on to the wide keys", gain: -4 },
      ...T.press.flatMap((a, i): Cue[] => [{ at: a, sound: "enter", event: `${RULES[i]} is pressed`, gain: 1 }, { at: a + 1, sound: "toggle", event: "it lights up", gain: -5 }]),
      { at: T.end - 11, to: T.end + 2, sound: "whoosh", event: "the keys leave under the lens", gain: -4 },
      ...[0, 1, 2, 3, 4].map((i): Cue => ({ at: T.end - 2 + i * 2 + 6, sound: "key", event: "a line comes down like a key", gain: -2 })),
      { at: T.end, sound: "logo", event: "the name", gain: -3, duck: 2 },
    ],
  },
];
