import * as THREE from "three";
import { Badge, ItemSlot } from "@/components/dash/ui";
import { sans } from "../core/fonts";
import { Viewport } from "../core/viewport";
import { GlLayer } from "../gl/Layer";
import { sinkTo } from "../gl/isle";
import { aim, FEET, seen, world } from "../gl/world";
import { decay, go, mix, pop, SETTLE } from "../kit/ease";
import type { Scene, SceneProps } from "../kit/world";
import { product, type ProductId } from "../parts/demo";
import { useT } from "../scenes/common";
import type { Cue } from "../Sound";
import { EndCard, f, Ground, NIGHT, Tags, Title, type Tone, type Way } from "./kit";

// The server goes off: the cold closes in on a player in the middle of a jump and he hangs there while the camera goes on around him. Orders keep coming in and wait.
// Then the server is back, the colour runs out over the island, he lands, and every order is delivered.
const ORDERS: readonly { at: number; who: string; id: ProductId }[] = [
  { at: 4, who: "Alex", id: "vip" },
  { at: 8, who: "Zuri", id: "key_epic" },
  { at: 11, who: "Kai", id: "legend" },
];
const T = { cold: f(1.5), back: f(16), end: f(20) };
const IN = ORDERS.map((o) => f(o.at));
const DONE = [17, 17.5, 18].map(f);
const JUMP = 0.9;
const RISE_TO = 9;

// How high he is: he was already off the ground, slows down into the frost, and falls once it is gone.
const liftAt = (t: number) => (t < T.back ? 0.86 + 0.14 * (1 - Math.exp(-t / 9)) : Math.max(0, 1 - ((t - T.back) / RISE_TO) ** 2));
const orbitAt = (t: number) => {
  // While the world stands still the camera does not.
  const swing = go(t, T.back - 2, f(3), SETTLE);
  return {
    at: v(0, 0.55, 0),
    dist: mix(22, 20, go(t, 0, T.back, (x) => x)) + 1.6 * go(t, T.back - 1, 20, SETTLE),
    yaw: -52 + 0.36 * t + 34 * swing,
    pitch: 9 + 3 * Math.sin(t * 0.015) + 7 * swing,
    x: 505 - 540,
    y: 1092 - 960 + 18 * Math.sin((t - T.back - RISE_TO) * 1.3) * decay(t, T.back + RISE_TO, 10),
  };
};
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const poseAt = (now: number) => {
  const { shot, camera, isle, gem, coin } = world();
  const orbit = orbitAt(now);
  aim(camera, orbit);
  gem.visible = coin.visible = false;
  isle.root.visible = true;
  shot.floor = sinkTo(isle.root, 0);
  const jump = liftAt(now);
  isle.steve.position.y = FEET.y + JUMP * jump;
  isle.head.rotation.set(-0.3 * jump, 0.22 * jump, 0);
  isle.armL.rotation.set(-0.6 * jump, 0, -2.3 * jump - 0.05);
  isle.armR.rotation.set(0.5 * jump, 0, 2.5 * jump + 0.05);
  const run = go(now, T.back, f(1.8), (x) => 1 - (1 - x) ** 1.5);
  // The colour is first lost at the shore and last at his feet.
  isle.ring.uDrain.value = now < T.back + f(1.9) ? 1 : 0;
  isle.ring.uBack.value = now < T.back ? mix(3.1, -3, go(now, 2, T.cold, (x) => x)) : 8.8 * run;
  isle.ring.uRing.value = 8.8 * run;
  isle.ring.uPower.value = now < T.back ? 0 : 0.95 * (1 - go(now, T.back + f(1.1), f(0.9), (x) => x));
  isle.ring.uTrail.value = now < T.back ? 0 : 0.2 * decay(now, T.back, 44);
  isle.skin.forEach((m) => (m.emissiveIntensity = 0.24 * decay(now, T.back, 14)));
  isle.flash.position.copy(FEET).add(v(0, 1.6, 0.9));
  isle.flash.intensity = 3 * decay(now, T.back, 20);
  const dark = go(now, 0, T.cold, (x) => x) * (1 - go(now, T.back, f(1.5), (x) => x));
  isle.lamp.intensity = mix(4.4, 7.5, dark);
  isle.back.intensity = mix(4.6, 3, dark);
  isle.cold.intensity = mix(1.8, 9, dark);
  isle.sky.intensity = mix(0.8, 1.9, dark);
  return { focus: camera.position.distanceTo(FEET), aperture: 0.05, x: orbit.x, y: orbit.y, bloom: 0.12 };
};

// A row of the order list of the dashboard.
const ROW = { w: 332, h: 82, k: 2.62 };
const Order: React.FC<{ who: string; id: ProductId; done: boolean; blink: number }> = ({ who, id, done, blink }) => (
  <Viewport width={ROW.w} height={ROW.h}>
    <style>{`.wait .qs-slot{width:58px!important;height:58px!important;border-radius:15px!important}.wait .qs-slot img{scale:1.5}.wait .wait-badge>span{font-size:17px;letter-spacing:-.02em;padding:6px 8px;border-radius:11px;text-transform:none}`}</style>
    <div className="wait flex items-center" style={{ height: ROW.h, gap: 11, padding: "0 12px 0 11px" }}>
      <span className="relative shrink-0"><ItemSlot src={product(id).icon} size="md" /></span>
      <span className="min-w-0 flex-1">
        <span className="block whitespace-nowrap font-semibold text-white" style={{ fontSize: 24, lineHeight: 1.15, letterSpacing: "-0.035em" }}>{product(id).name}</span>
        <span className="block font-mono text-white/70" style={{ fontSize: 18.5, lineHeight: 1.3, letterSpacing: "-0.03em" }}>{who}</span>
      </span>
      <span className="wait-badge" style={{ opacity: done ? 1 : 0.55 + 0.45 * blink }}><Badge tone={done ? "success" : "warning"}>{done ? "Delivered" : "Waiting"}</Badge></span>
    </div>
  </Viewport>
);

// The newest order lies in front; the ones before it stand behind, a little higher.
const FRONT = 1285;
const STEP = 162;
const SHRUNK = 0.7;
const Pile: React.FC<{ t: number; out: number }> = ({ t, out }) => (
  <div style={{ position: "absolute", inset: 0, zIndex: 6000, perspective: 2200, perspectiveOrigin: "505px 1200px" }}>
    {ORDERS.map((o, i) => {
      const here = go(t, IN[i] - 9, 15);
      if (here <= 0) return null;
      const behind = IN.slice(i + 1).reduce((s, a) => s + go(t, a - 7, 14, SETTLE), 0);
      // When they are delivered they open like a hand of cards.
      const open = go(t, T.back + 4, 14, SETTLE);
      const y = FRONT - behind * mix(60, STEP, open) + (1 - here) * 560 + out * 900;
      const done = t >= DONE[i];
      const jolt = 0.05 * decay(t, DONE[i], 9) * Math.sin((t - DONE[i]) * 0.9);
      return (
        <div key={o.id} data-card="order" style={{ position: "absolute", left: 70, top: y, width: ROW.w * ROW.k, height: ROW.h * ROW.k, borderRadius: 44, overflow: "hidden", background: done ? "#0f2b26" : "#14161f", boxShadow: `inset 0 0 0 2.5px ${done ? "rgba(94,234,212,.6)" : "rgba(255,255,255,.18)"}, 0 -14px 44px rgba(0,0,0,.45), 0 0 ${(90 * decay(t, DONE[i], 22)).toFixed(0)}px rgba(94,234,212,.7)`, transformOrigin: "50% 100%", transform: `translateZ(${(-behind * 130 * (1 - open)).toFixed(1)}px) rotateX(${((1 - here) * -38).toFixed(2)}deg) scale(${(mix(1, SHRUNK, open) + jolt).toFixed(4)})`, zIndex: i, filter: `brightness(${(1 - 0.2 * behind * (1 - open)).toFixed(3)})` }}>
          <div style={{ zoom: ROW.k }}><Order {...o} done={done} blink={Math.cos((t - IN[i]) * 0.24) ** 2} /></div>
        </div>
      );
    })}
  </div>
);

const ICE: Tone = { ...NIGHT, soft: "rgba(255,255,255,.9)", accent: ["#e3fbff", "#7fe3f7"] };
const HEART = { x: 505, y: 960 };
const thrown: Way = (_, t, i) => ({ opacity: go(t, i * 1.4, 6, (x) => x), transform: `translateY(${((1 - go(t, i * 1.4, 14)) * (i < 3 ? 1 : -1) * 90).toFixed(1)}px) scale(${mix(0.86, 1, go(t, i * 1.4, 14)).toFixed(4)})` });

const View: React.FC<SceneProps> = () => {
  const t = useT();
  const back = go(t, T.back, f(1.6), (x) => x);
  const head = seen(orbitAt(t), FEET.clone().add(v(0, 2.35 + JUMP * liftAt(t), 0)), 1080, 1920);
  const online = t >= T.back;
  // A ring of light runs outwards and leaves the last card behind it.
  const ring = go(t, T.end - 7, 15, (x) => x ** 1.6);
  const r = 1400 * ring;
  const size = 56;
  return (
    <>
      <Ground colour="linear-gradient(180deg, #050a1a 0%, #0c1c3c 34%, #1b3c66 49%, #070d1c 62%, #04060e 100%)">
        <div style={{ position: "absolute", inset: 0, opacity: back, background: "linear-gradient(180deg, #071326 0%, #0d3b52 34%, #2b8f94 49%, #0a2430 62%, #050b12 100%)" }} />
      </Ground>
      <GlLayer z={1000} shot={() => world().shot} aim={(shot) => (shot.pose = poseAt)} />
      <div data-item="state" data-word="" style={{ position: "absolute", left: head.x, top: head.y, zIndex: 5000, transform: `translate(-50%, -100%) scale(${(1 + 0.12 * decay(t, T.back, 10) * Math.sin((t - T.back) * 0.9)).toFixed(4)})`, transformOrigin: "50% 100%", opacity: 1 - go(t, T.end - 9, 5, (x) => x), display: "flex", alignItems: "center", gap: size * 0.32, padding: `${size * 0.2}px ${size * 0.55}px ${size * 0.26}px`, borderRadius: size, background: "rgba(8,11,20,.94)", boxShadow: `inset 0 0 0 2px rgba(255,255,255,.2), 0 0 70px rgba(94,234,212,${(0.7 * decay(t, T.back, 26)).toFixed(3)})`, fontFamily: sans, fontSize: size, fontWeight: 650, letterSpacing: "-0.035em", lineHeight: 1.1, color: "#fff", whiteSpace: "nowrap" }}>
        <span style={{ width: size * 0.46, height: size * 0.46, borderRadius: "50%", background: online ? "#5eead4" : "#f87171", scale: `${(online ? pop(t, T.back, 14) : 1).toFixed(3)}` }} />
        Server {online ? "online" : "offline"}
      </div>
      <Pile t={t} out={go(t, T.end - 9, 11, (x) => x * x)} />
      <Title rows={["Bought while your", "*server is down?*"]} size={106} out={IN[1] - 10} tone={ICE} />
      <Title rows={["The order *waits.*"]} size={122} at={IN[1] - 2} out={T.back - 7} tone={ICE} />
      <Title rows={["Back online.", "*Delivered.*"]} size={138} at={T.back + 6} out={T.end - 9} tone={ICE} />
      <Tags y={484} out={IN[1] - 10} tone={ICE}>Demo store</Tags>
      {ring > 0 ? <div style={{ position: "absolute", inset: 0, zIndex: 9300, background: "radial-gradient(circle at 47% 47%, #0f5a6e 0%, #07303f 45%, #031620 100%)", clipPath: `circle(${r.toFixed(1)}px at ${HEART.x}px ${HEART.y}px)` }} /> : null}
      {ring > 0 && ring < 1 ? <div style={{ position: "absolute", left: HEART.x - r, top: HEART.y - r, width: 2 * r, height: 2 * r, zIndex: 9310, borderRadius: "50%", boxShadow: "0 0 0 10px #d9fbff, 0 0 90px 26px rgba(127,227,247,.8), inset 0 0 120px 10px rgba(127,227,247,.5)", opacity: 1 - ring ** 6 }} /> : null}
      <EndCard at={T.end - 2} way={thrown} tone={ICE} />
    </>
  );
};

export const offlineShort: Scene[] = [
  {
    id: "offline-short",
    at: 0,
    View,
    cues: (): Cue[] => [
      { at: 0, sound: "sub", event: "the server is off", gain: -6 },
      { at: 1, to: T.cold + 2, sound: "sweep", event: "the cold closes in", gain: -6 },
      { at: T.cold + 2, sound: "toggle", event: "he hangs in the air", gain: -4, duck: 3 },
      ...IN.flatMap((a, i): Cue[] => [
        { at: a - 9, to: a + 2, sound: "whoosh", event: "an order comes in", gain: -8 },
        { at: a, sound: "pop", event: `${ORDERS[i].who} has bought something, it waits`, gain: 0 },
      ]),
      { at: f(12.5), to: T.back, sound: "riser", event: "something comes back", gain: -6 },
      { at: T.back, sound: "impact", event: "the server is back", gain: -1, duck: 1.5 },
      { at: T.back + 1, to: T.back + f(1.8), sound: "sweep", event: "colour runs over the island", gain: -2 },
      { at: T.back + RISE_TO, sound: "thud", event: "he lands", gain: -1 },
      ...DONE.map((a, i): Cue => ({ at: a, sound: i === 2 ? "rankup" : "chime", event: `the order of ${ORDERS[i].who} is delivered`, gain: i === 2 ? -4 : -3, pan: 0.2 })),
      { at: T.end - 7, to: T.end + 8, sound: "swell", event: "a ring of light", gain: -3 },
      { at: T.end, sound: "logo", event: "the name", gain: -3, duck: 2 },
    ],
  },
];
