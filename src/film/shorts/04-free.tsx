import * as THREE from "three";
import { GlLayer } from "../gl/Layer";
import { blend, daylight, ends, mixOrbit, pack, setOf, shade, slab, stand, v3, wordsOf, type Stand } from "../gl/set";
import { aim, type Orbit } from "../gl/world";
import { clamp01, decay, go, mix, SETTLE, SWING } from "../kit/ease";
import type { Scene, SceneProps } from "../kit/world";
import { formatPercent, PLAN_IDS, planCatalog } from "@/lib/plans";
import { useT } from "../scenes/common";
import type { Cue } from "../Sound";
import { DAY, EndCard, f, Ground, NIGHT, Title, type Way } from "./kit";

// The three plans as metal cards. Each one steps forward on the beat with its price and the smaller fee that comes with it; the last one comes to the lens and is the end card.
const CATALOG = planCatalog() as Record<string, { name: string; feePercent: number; prices: Record<string, number> }>;
const PLANS = (PLAN_IDS as string[]).map((id) => ({ name: CATALOG[id].name, price: `$${CATALOG[id].prices.USD}`, fee: formatPercent(CATALOG[id].feePercent) as string }));
const [W, H, D] = [3.4, 2.14, 0.1];
const LOOKS = [
  { card: "#f4f4f8", metal: 0.7, rough: 0.36, ink: "#17131f", soft: "rgba(23,19,31,.78)" },
  { card: "#6d22c9", metal: 0.92, rough: 0.3, ink: "#ffffff", soft: "rgba(255,255,255,.92)" },
  { card: "#100f16", metal: 0.92, rough: 0.3, ink: "#f4efff", soft: "rgba(255,255,255,.88)" },
];
const small = (text: string, colour: string, right = false) => ({
  w: 900,
  h: 120,
  draw: (c: CanvasRenderingContext2D) => {
    c.font = '600 88px "Geist"';
    c.letterSpacing = "-2.4px";
    c.textBaseline = "middle";
    c.textAlign = right ? "right" : "left";
    c.fillStyle = colour;
    c.fillText(text, right ? 896 : 4, 62);
  },
});
const pictures = pack({}, () => ({ ...Object.fromEntries(LOOKS.flatMap((l, i) => [[`month${i}`, small("a month", l.soft)], [`fee${i}`, small("per sale", l.soft, true)]])), stood: small("per sale", "#2a1748") }));

const set = setOf((scene, lamp) => {
  scene.add(new THREE.HemisphereLight("#ffffff", "#cbbfe6", 1.2), shade(0.4));
  lamp.position.set(-4, 9, 6);
  lamp.intensity = 2.4;
  const line = (name: string, size: number) => new THREE.Mesh(new THREE.PlaneGeometry(size * 7.5, size), new THREE.MeshBasicMaterial({ map: pictures.of(name), transparent: true, depthWrite: false }));
  const plans = PLANS.map((p, i) => {
    const look = LOOKS[i];
    const metal = new THREE.MeshPhysicalMaterial({ color: look.card, metalness: look.metal, roughness: look.rough, envMap: daylight(), envMapIntensity: i === 2 ? 0.75 : 1.05, clearcoat: 0.35, clearcoatRoughness: 0.2 });
    const card = slab({ w: W, h: H, d: D, r: 0.2, front: metal, body: metal });
    card.front.receiveShadow = true;
    const ink = new THREE.MeshPhysicalMaterial({ color: look.ink, metalness: i ? 0.2 : 0.1, roughness: 0.36, envMap: daylight(), envMapIntensity: i ? 0.7 : 0.5, clearcoat: 0.6, emissive: new THREE.Color(look.ink), emissiveIntensity: i ? 0.12 : 0 });
    const word = (text: string, size: number, x: number, y: number, right = false) => {
      const g = wordsOf(text, { depth: 0.16, bevel: 0.018 });
      const m = new THREE.Mesh(g, ink);
      m.scale.set(size, size, 0.45);
      m.position.set(right ? x - (g.width * size) / 2 : x + (g.width * size) / 2, y, D / 2 + 0.028);
      m.castShadow = true;
      card.add(m);
      return x + g.width * size;
    };
    const left = -W / 2 + 0.24;
    word(p.name, 0.26, left, H / 2 - 0.52);
    word(p.fee, 0.26, -left, H / 2 - 0.52, true);
    const fee = line(`fee${i}`, 0.21);
    fee.position.set(-left - (0.21 * 7.5) / 2, H / 2 - 0.7, D / 2 + 0.012);
    const end = word(p.price, 0.74, left - 0.02, -H / 2 + 0.3);
    const month = line(`month${i}`, 0.25);
    month.position.set(end + 0.1 + (0.25 * 7.5) / 2, -H / 2 + 0.39, D / 2 + 0.012);
    card.add(fee, month);
    // The fee once more, as large as the card, standing in front of it.
    const g = wordsOf(p.fee, { depth: 0.42, bevel: 0.03 });
    const fat = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: "#6d22c9", metalness: 0.15, roughness: 0.2, envMap: daylight(), envMapIntensity: 0.95, clearcoat: 1, clearcoatRoughness: 0.05 }));
    fat.castShadow = true;
    const under = line("stood", 0.27);
    under.position.set(g.width / 2 + 0.12 + (0.27 * 7.5) / 2, 0.12, 0.2);
    const number = new THREE.Group();
    number.add(fat, under);
    const wide = g.width + 1.2;
    fat.position.x = -0.6;
    under.position.x -= 0.6;
    scene.add(card, number);
    return { card, number, wide };
  });
  return { plans, marks: () => ends(...plans.map((p) => p.card)) };
});

const T = { open: f(2.5), steps: [f(6), f(10.5), f(15)], line: f(19.5), end: f(24) };
const SIZE = 1.02;
// A stack like in a wallet: each card shows its name and its fee over the one before it.
const deck = (place: number, open: number): Stand => ({ x: 0.05 * place, y: place * mix(0.55, 0.86, open), z: -0.42 * place, rx: -4, ry: 5 * place * (1 - open) });
const STAGE: Stand = { x: 0, y: 1.5, z: 0, ry: -8, rx: -3 };
const LEFT: Stand = { x: -4.6, y: 1.5, z: -3.2, ry: 52 };
const RIGHT: Stand = { x: 4.6, y: 1.5, z: -3.2, ry: -52 };

const cardAt = (i: number, t: number): Stand => {
  const n = T.steps.filter((s) => t >= s - 9).length;
  const side = (k: number): Stand => (k === 0 ? deck(i, go(t, T.open - 4, 20, SWING)) : i === k - 1 ? STAGE : i < k - 1 ? LEFT : RIGHT);
  const p = n ? go(t, T.steps[n - 1] - 9, 19, SWING) : 1;
  let at = n ? blend(side(n - 1), side(n), p) : side(0);
  // The one that comes forward turns around itself once and stands on the beat.
  if (n && i === n - 1) at = { ...at, ry: at.ry! + 360 * (go(t, T.steps[n - 1] - 9, 24, SETTLE) - 1), z: at.z! + 0.7 * Math.sin(Math.PI * p) };
  return blend(at, deck(2 - i, 1), go(t, T.line - 9, 20, SWING));
};

const poseAt = (now: number) => {
  const s = set();
  const rush = go(now, T.end - 11, 13, (x) => x ** 2.6);
  s.plans.forEach(({ card, number, wide }, i) => {
    const at = cardAt(i, now);
    const hit = decay(now, T.steps[i], 12) * Math.sin((now - T.steps[i]) * 0.9);
    const own = i === 2 ? blend(at, { x: 0, y: 0.9, z: 5.4, ry: 0 }, rush) : at;
    stand(card, { ...own, y: H / 2 + 0.02 + (own.y ?? 0), ry: (own.ry ?? 0) + 2.2 * hit + 2 * Math.sin(now * 0.045 + i), rx: (own.rx ?? 0) - 1.2 * hit });
    const next = T.steps[i + 1] ?? T.line;
    const up = clamp01(go(now, T.steps[i] - 3, 9, (x) => 1 - (1 - x) ** 3)) + 0.07 * Math.sin((now - T.steps[i] - 3) * 0.7) * decay(now, T.steps[i] + 3, 12);
    const gone = go(now, next - 11, 9, (x) => x * x);
    number.visible = up > 0.01 && gone < 1;
    const k = Math.min(SIZE, 3.3 / wide);
    stand(number, { x: -3.2 * gone, y: 0.01, z: 1.05, rx: -88 * (1 - up), ry: -4 + 60 * gone + 2.5 * Math.sin(now * 0.06), s: k });
  });
  const n = go(now, T.steps[0] - 9, 20, SWING);
  const back = go(now, T.line - 9, 20, SWING);
  const calm: Orbit = { at: v3(0, 2.02, -0.3), dist: mix(8.9, 8.5, go(now, -10, T.steps[0], SETTLE)), yaw: mix(-15, 10, go(now, -12, T.steps[0] + 8, (x) => x)), pitch: 7, x: -35, y: 104 };
  const near: Orbit = { at: v3(0, 1.84, 0.4), dist: 8.6, yaw: 8 * Math.sin((now - T.steps[0]) * 0.05), pitch: 6, x: -35, y: 118 };
  const all: Orbit = { ...calm, y: 62, dist: mix(10.1, 9.8, go(now, T.line, 60, (x) => x)), yaw: mix(12, -6, go(now, T.line - 9, 60, (x) => 1 - (1 - x) ** 2)) };
  const front: Orbit = { at: v3(0, 2, 0), dist: 7.4, yaw: 0, pitch: 0, x: 0, y: 0 };
  const orbit = mixOrbit(mixOrbit(mixOrbit(calm, near, n), all, back), front, go(now, T.end - 12, 12, (x) => x * x));
  aim(s.camera, orbit);
  return { focus: orbit.dist - 0.3 - 0.6 * n * (1 - back), aperture: 0.045, x: orbit.x, y: orbit.y, bloom: 0.012 };
};

// The words are uncovered by a light that runs over the black card.
const shine: Way = (_, t, i) => {
  const p = go(t, i * 0.7, 11, (x) => 1 - (1 - x) ** 2) * 130;
  const mask = p >= 130 ? undefined : `linear-gradient(100deg, #000 ${p - 28}%, transparent ${p}%)`;
  return { opacity: t < i ? 0 : 1, WebkitMaskImage: mask, maskImage: mask };
};

const SKY = "linear-gradient(180deg, #f3effb 0%, #e6ddf6 46%, #cfc1ea 100%)";
const View: React.FC<SceneProps> = () => {
  const t = useT();
  const dark = go(t, T.end - 3, 4, (x) => x);
  return (
    <>
      <Ground colour={SKY} />
      {t < T.end + 3 ? <GlLayer z={2} shot={() => set().shot} aim={(shot) => (shot.pose = poseAt)} there={pictures.there} load={pictures.load} /> : null}
      {dark > 0 ? <Ground colour="#0d0c12"><div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse 80% 40% at 47% 36%, rgba(120,60,200,.34), transparent 75%)" }} /></Ground> : null}
      <div data-loose="" style={{ position: "absolute", inset: 0, zIndex: 8000, background: "radial-gradient(ellipse 80% 40% at 47% 36%, rgba(120,60,200,.34), transparent 75%), #0d0c12", opacity: dark }} />
      <Title rows={["Start free.", "*Pay less*", "*as you grow.*"]} size={128} out={T.end - 9} tone={DAY} />
      <Title rows={[]} size={10} y={1400} at={T.line - 2} out={T.end - 9} tone={DAY} notes={[{ text: "Stripe fees are separate.", size: 50 }]} />
      <EndCard at={T.end - 2} way={shine} tone={NIGHT} />
    </>
  );
};

export const free: Scene[] = [
  {
    id: "free",
    at: 0,
    View,
    cues: (): Cue[] => [
      { at: T.open - 4, to: T.open + 20, sound: "sweep", event: "the cards open like a wallet", gain: -5 },
      ...T.steps.flatMap((a, i): Cue[] => [
        { at: a - 9, to: a + 8, sound: "whoosh", event: `${PLANS[i].name} comes forward`, gain: -3 },
        { at: a + 1, sound: "impact", event: "it stands", gain: -7 - i, duck: 1 },
        { at: a + 3, sound: "thud", event: `${PLANS[i].fee} stands up in front of it`, gain: -3 },
      ]),
      { at: T.line - 9, to: T.line + 10, sound: "whoosh", event: "all three in a row", gain: -4 },
      { at: T.line + 6, sound: "tick", event: "Stripe fees are separate", gain: -4 },
      { at: T.end - 11, to: T.end + 1, sound: "riser", event: "the black card comes to the lens", gain: -6 },
      { at: T.end, sound: "logo", event: "the name", gain: -2, duck: 2 },
      { at: T.end, sound: "impact", event: "the card fills the frame", gain: -7 },
      { at: T.end, to: T.end + 18, sound: "sweep", event: "light runs over the words", gain: -6 },
    ],
  },
];
