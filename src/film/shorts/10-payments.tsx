import * as THREE from "three";
import { paymentMethodLabel } from "@/lib/payment-methods";
import { GlLayer } from "../gl/Layer";
import { bodyOf, daylight, pack, setOf, stand, v3, wordsOf } from "../gl/set";
import { aim } from "../gl/world";
import { clamp01, come, decay, go, leave, mix, SETTLE, SWING } from "../kit/ease";
import type { Scene, SceneProps } from "../kit/world";
import { sans } from "../core/fonts";

import { useT } from "../scenes/common";
import type { Cue } from "../Sound";
import { EndCard, f, Ground, NIGHT, Tags, Title, type Tone, type Way } from "./kit";
import { Dialog } from "./shop";

// Ways to pay stand on a ring that turns them to the front one by one. Then they fly into a single button, and the button turns out to be the one in the checkout.
const PAYS = [
  { id: "blik", card: "#f6f6f8", ink: "#1a1a1d" },
  { id: "apple_pay", card: "#1a1a1d", ink: "#f6f6f8" },
  { id: "google_pay", card: "#f6f6f8", ink: "#1a1a1d" },
  { id: "ideal", card: "#1a1a1d", ink: "#f6f6f8" },
  { id: "p24", card: "#c9ccd3", ink: "#1a1a1d" },
].map((p) => ({ ...p, name: paymentMethodLabel(p.id) as string }));
const N = PAYS.length;
const [W, H, D] = [2.5, 1.32, 0.2];
const R = 2.75;
const pictures = pack({}, () => ({ none: { w: 4, h: 4, draw: () => undefined } }));

const set = setOf((scene, lamp) => {
  scene.add(new THREE.HemisphereLight("#ffffff", "#3f6bff", 1.2));
  lamp.position.set(-4, 8, 8);
  lamp.intensity = 2.2;
  const paint = (color: string, rough = 0.42) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, clearcoat: 0.35, clearcoatRoughness: 0.25, envMap: daylight(), envMapIntensity: 0.6 });
  const body = bodyOf(W, H, D, 0.3, 0.045);
  const tiles = PAYS.map((p) => {
    const g = new THREE.Group();
    const slab = new THREE.Mesh(body, paint(p.card));
    slab.castShadow = slab.receiveShadow = true;
    const words = wordsOf(p.name, { depth: 0.2, bevel: 0.025 });
    const size = Math.min(0.62, (W - 0.44) / words.width);
    const w = new THREE.Mesh(words, paint(p.ink, 0.35));
    w.scale.set(size, size, 0.6);
    w.position.set(0, -size / 2, D / 2 + 0.03);
    w.castShadow = true;
    g.add(slab, w);
    scene.add(g);
    return g;
  });
  const track = new THREE.Mesh(new THREE.TorusGeometry(R, 0.055, 20, 160).rotateX(Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: "#d3d5da", metalness: 1, roughness: 0.24, envMap: daylight(), envMapIntensity: 1 }));
  scene.add(track);
  return { tiles, track, marks: () => tiles.filter((t) => t.visible).flatMap((t) => [-1, 1].map((x) => v3((x * W) / 2, 0, 0).applyMatrix4(t.matrixWorld))) };
});

const STEPS = [2, 4, 6, 8].map(f);
const HITS = [11, 11.75, 12.5, 13, 13.5].map(f);
const T = { close: f(10), open: f(14.25), press: f(17.5), end: f(20) };
const turned = (t: number) => STEPS.reduce((v, a) => v + go(t, a - 7, 13, SWING), 0) + 0.03 * Math.sin(t * 0.08);

const DIST = 8.5;
const PITCH = 13;
const MID = { x: 505, y: 1025 };
// The button: first alone in the middle, later at the foot of the checkout.
const [WIDE, TALL, BIG] = [300, 236, 2.9];
const PLACE = { x: 70, y: 590 };
const BUTTON = { x: 16, y: 166, w: 268, h: 54 };
const LIFT = 985 - (PLACE.y + (BUTTON.y + BUTTON.h / 2) * BIG);

const poseAt = (now: number) => {
  const s = set();
  const orbit = { at: v3(0, 0, 0), dist: DIST - 0.35 * go(now, 0, T.close, (x) => x), yaw: 0, pitch: PITCH, x: MID.x - 540, y: MID.y - 960 };
  aim(s.camera, orbit);
  s.camera.updateMatrixWorld();
  const turn = turned(now);
  // Where a place on the frame is, a little in front of the ring.
  const spot = v3(0, (MID.y - 985) / (1700 / (DIST - 3)), DIST - 3 - 0.35).applyAxisAngle(v3(1, 0, 0), (-PITCH * Math.PI) / 180);
  const spin = go(now, T.close - 4, HITS[4] - T.close, (x) => x * x) * 1.6;
  s.tiles.forEach((g, i) => {
    const a = ((i - turn - spin) * 2 * Math.PI) / N;
    const order = (i - Math.round(turned(T.close)) + 5 * N) % N;
    const hit = HITS[order];
    const p = go(now, hit - 13, 13, (x) => x ** 1.7);
    const r = R;
    const from = v3(Math.sin(a) * r, 0.06 * Math.sin(now * 0.07 + i), Math.cos(a) * r);
    const at = from.clone().lerp(spot, p);
    at.y += Math.sin(Math.PI * p) * (order % 2 ? 0.25 : -0.7);
    const bump = STEPS.reduce((v, b) => v + decay(now, b, 10) * Math.sin((now - b) * 0.8), 0);
    stand(g, { x: at.x, y: at.y, z: at.z, ry: ((a * 180) / Math.PI) * (1 - p) + 360 * p + 2.5 * bump, rx: -PITCH * p, s: mix(1, 0.62, p) });
    g.visible = p < 1;
  });
  s.track.visible = now < HITS[4];
  s.track.scale.setScalar(Math.max(0.001, 1 - go(now, HITS[1], HITS[4] - HITS[1], (x) => x * x)));
  s.track.position.y = -H / 2 - 0.06;
  return { focus: orbit.dist - R - 0.1, aperture: 0.085, x: orbit.x, y: orbit.y, bloom: 0.02 };
};

const cart = { prod_legend: 1 };
const CSS = `
.qs-modal{height:${TALL}px!important;padding:0!important;overflow:hidden!important;box-shadow:none!important;border:0!important;background:#fff!important}
.qs-modal>h3,.qs-modal>p,.qs-promo,.qs-modal-actions .qs-btn-ghost,.qs-summary small,.qs-subtotal{display:none!important}
.qs-summary{position:absolute!important;left:16px;right:16px;top:16px;height:84px;box-sizing:border-box!important;margin:0!important;padding:11px 12px!important}
.qs-summary-lines{margin:0 0 6px!important;padding:0!important;border:0!important}
.qs-summary-line{font-size:18px!important;line-height:1.3!important}
.qs-total{font-size:24px!important;margin:0!important;line-height:1.3!important}
.qs-modal>.qs-input{position:absolute!important;left:16px;width:${BUTTON.w}px!important;top:110px;height:46px!important;margin:0!important;font-size:19px!important;box-sizing:border-box!important;animation:none!important;outline:none!important;box-shadow:none!important}
.qs-modal-actions{position:absolute!important;left:${BUTTON.x}px;top:${BUTTON.y}px;width:${BUTTON.w}px;height:${BUTTON.h}px;margin:0!important;display:block!important}
.qs-modal-actions .qs-btn{width:100%!important;height:${BUTTON.h}px!important;min-height:0!important;display:flex!important;align-items:center!important;justify-content:center!important;margin:0!important;padding:0!important;font-size:18.5px!important;letter-spacing:-.01em!important;box-shadow:none!important;transform:none!important;white-space:nowrap!important}`;
const Till: React.FC<{ t: number }> = ({ t }) => {
  if (t < HITS[0] - 1 || t > T.end) return null;
  const size = HITS.reduce((v, h) => v + 0.09 * go(t, h - 1, 7, (x) => 1 - (1 - x) ** 3), 0.55);
  const hit = HITS.reduce((v, h) => v + decay(t, h, 9), 0);
  const open = go(t, T.open, 18, SWING);
  const press = decay(t, T.press, 9);
  const out = go(t, T.end - 10, 11, (x) => x * x);
  const cut = (v: number) => (v * (1 - open)).toFixed(2);
  const edge = `inset(${cut(BUTTON.y * BIG)}px ${cut((WIDE - BUTTON.x - BUTTON.w) * BIG)}px ${cut((TALL - BUTTON.y - BUTTON.h) * BIG)}px ${cut(BUTTON.x * BIG)}px round ${mix(30, 46, open).toFixed(1)}px)`;
  const flash = "#ffffff";
  return (
    <div data-card="till" style={{ position: "absolute", left: PLACE.x, top: PLACE.y, width: WIDE * BIG, height: TALL * BIG, zIndex: 1800, transformOrigin: `50% ${((BUTTON.y + BUTTON.h / 2) * BIG).toFixed(0)}px`, transform: `perspective(2000px) translateX(${(-1000 * out).toFixed(1)}px) translateY(${(LIFT * (1 - open)).toFixed(1)}px) rotateY(${(-62 * out).toFixed(2)}deg) rotateX(${(3 * open).toFixed(2)}deg) scale(${(size * (1 + 0.035 * hit) - 0.02 * press).toFixed(4)})`, filter: "drop-shadow(0 34px 46px rgba(2,10,70,.55))" }}>
      <div style={{ clipPath: edge, width: "100%", height: "100%" }}>
        <div style={{ width: WIDE, height: TALL, zoom: BIG }}>
          <Dialog w={WIDE} h={TALL} theme="daylight" state={{ checkout: true, cart, nickname: "Steve", code: "", promo: null, promoNote: null, busy: false }} css={CSS} />
        </div>
      </div>
      <div style={{ position: "absolute", left: BUTTON.x * BIG, top: BUTTON.y * BIG, width: BUTTON.w * BIG, height: BUTTON.h * BIG, borderRadius: 30, background: flash, opacity: 0.75 * clamp01(HITS.reduce((v, h) => Math.max(v, decay(t, h, 8)), 0)) + 0.5 * press }} />
      <div style={{ position: "absolute", left: BUTTON.x * BIG, top: BUTTON.y * BIG, width: BUTTON.w * BIG, height: BUTTON.h * BIG, borderRadius: 30, boxShadow: `inset 0 0 0 7px rgba(255,255,255,${(1 - open).toFixed(3)})` }} />
    </div>
  );
};

const VOLT: Tone = { ...NIGHT, soft: "rgba(255,255,255,.95)", accent: ["#dbe7ff", "#a9c6ff"] };
const Note: React.FC<{ t: number; at: number; out: number }> = ({ t, at, out }) =>
  t < at || t > out + 6 ? null : (
    <div data-word="" style={{ position: "absolute", left: 70, width: 870, top: 1322, zIndex: 9400, fontFamily: sans, fontWeight: 600, fontSize: 42, lineHeight: 1.24, letterSpacing: "-0.03em", color: "#fff", opacity: go(t, at, 7, (x) => x) * (1 - leave(t, out, 6)), transform: `translateY(${((1 - come(t, at, 9)) * 20).toFixed(1)}px)` }}>
      <div>Depends on your Stripe account, your</div>
      <div>store&apos;s currency and the buyer&apos;s country.</div>
    </div>
  );

// The words come around on the ring.
const around: Way = (_, t, i) => {
  const p = go(t, i * 1.4, 14, SETTLE);
  return { opacity: clamp01(p * 3), transform: `perspective(1500px) translateX(${((1 - p) * 640).toFixed(1)}px) translateZ(${((1 - p) * -700).toFixed(1)}px) rotateY(${((1 - p) * 82).toFixed(2)}deg)` };
};

const View: React.FC<SceneProps> = () => {
  const t = useT();
  return (
    <>
      <Ground colour="radial-gradient(ellipse 95% 55% at 47% 56%, #2f6bff 0%, #1549ea 45%, #0a2bb0 100%)" />
      <Till t={t} />
      {t < HITS[4] + 1 ? <GlLayer z={2000} shot={() => set().shot} aim={(shot) => (shot.pose = poseAt)} there={pictures.there} load={pictures.load} /> : null}
      <Title rows={["Not every player", "*pays by card.*"]} size={114} out={T.close - 3} tone={VOLT} />
      <Title rows={["One button", "*for all of them.*"]} size={124} at={T.close + 5} out={T.end - 9} tone={VOLT} />
      <Tags y={520} at={T.open + 6} out={T.end - 9} tone={VOLT}>Demo store</Tags>
      <Note t={t} at={T.open + 8} out={T.end - 9} />
      <EndCard at={T.end - 7} way={around} tone={VOLT} />
    </>
  );
};

export const payments: Scene[] = [
  {
    id: "payments",
    at: 0,
    View,
    cues: (): Cue[] => [
      ...STEPS.flatMap((a, i): Cue[] => [
        { at: a - 7, to: a + 6, sound: "whoosh", event: "the ring turns", gain: -7, pan: 0.2 },
        { at: a, sound: "click", event: `${PAYS[(i + 1) % N].name} is in front`, gain: -1 },
        { at: a, sound: "thud", event: "the ring stops", gain: -5 },
      ]),
      { at: T.close, to: HITS[4], sound: "riser", event: "the ring closes", gain: -7 },
      ...HITS.flatMap((a, i): Cue[] => [
        { at: a - 9, to: a + 2, sound: "whoosh", event: "a tile flies in", gain: -7, pan: i % 2 ? 0.3 : -0.3 },
        { at: a, sound: i === 4 ? "impact" : "thud", event: "it is part of the button", gain: i === 4 ? -4 : 0 },
      ]),
      { at: T.open, to: T.open + 18, sound: "sweep", event: "the button opens to the checkout", gain: -4 },
      { at: T.press, sound: "click", event: "Continue to payment", gain: 1 },
      { at: T.press + 1, sound: "chime", event: "Continue to payment", gain: -7 },
      { at: T.end - 10, to: T.end + 2, sound: "whoosh", event: "the checkout turns away", gain: -4 },
      ...[0, 1, 2, 3, 4].map((i): Cue => ({ at: T.end + 2 + Math.round(i * 1.4), sound: "tick", event: "a line comes around", gain: -5, pan: 0.2 })),
      { at: T.end + 1, sound: "logo", event: "the name", gain: -3, duck: 2 },
    ],
  },
];
