import * as THREE from "three";
import { staticFile } from "remotion";
import { Badge } from "@/components/dash/ui";
import { URL } from "../core/ui";
import { Viewport } from "../core/viewport";
import { GlLayer } from "../gl/Layer";
import { bodyOf, daylight, mixOrbit, pack, setOf, v3, wordsOf } from "../gl/set";
import { aim } from "../gl/world";
import { come, decay, go, leave, mix, SETTLE, SWING } from "../kit/ease";
import type { Scene, SceneProps } from "../kit/world";
import { useT } from "../scenes/common";
import type { Cue } from "../Sound";
import { NIGHT, EndCard, f, Ground, RISE, Tags, Title, type Tone, type Way } from "./kit";

// An address bar as large as a street. The camera runs along it with the caret, comes back until all of it is there, and the store unrolls out of it like a poster. At the end the page rolls up again and another address is typed.
const TEXT = "store.yourserver.com";
const THERE = 6;
const TYPED = Array.from({ length: TEXT.length }, (_, i) => (i < THERE ? -99 : f(0.75 + 0.25 * (i - THERE))));
const T = { back: f(4.6), whole: f(7), enter: f(7.5), open: f(8), opened: f(10.25), scroll: f(11), live: f(14), end: f(20) };
const CAP = 0.6;
const TIGHT = -0.035 / 0.71;
const pictures = pack({ page: staticFile("themes/daylight-tall.jpg") });

const LONG = 1.36;
// The page, one unit wide in the store's own picture.
const ROWS = 140;
const set = setOf((scene, lamp) => {
  scene.add(new THREE.HemisphereLight("#ffffff", "#8f97a6", 1.4));
  lamp.position.set(-3, 8, 9);
  lamp.intensity = 1.9;
  const paint = (color: string, rough = 0.3, room = 0.6) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, clearcoat: 1, clearcoatRoughness: 0.08, envMap: daylight(), envMapIntensity: room });
  const ink = paint("#1a1a1d", 0.32, 0.5);
  const parts = [...TEXT].map((c) => wordsOf(c, { depth: 0.34, bevel: 0.03 }));
  const wide = parts.reduce((v, p) => v + p.width + TIGHT, -TIGHT) * CAP;
  const LOCK = 0.86;
  const barW = wide + LOCK + 1.15;
  let x = -barW / 2 + 0.55 + LOCK;
  const letters = parts.map((g) => {
    const m = new THREE.Mesh(g, ink);
    m.castShadow = true;
    const place = x + (g.width * CAP) / 2;
    x += (g.width + TIGHT) * CAP;
    scene.add(m);
    return { m, place, right: x };
  });
  const bar = new THREE.Mesh(bodyOf(barW, LONG, 0.34, LONG / 2, 0.05), paint("#ffffff", 0.24, 0.55));
  bar.position.z = -0.17;
  bar.receiveShadow = true;
  const blue = paint("#0a6cff", 0.36);
  const lock = new THREE.Group();
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.04, 14, 40, Math.PI), blue);
  hook.position.y = 0.1;
  const box = new THREE.Mesh(bodyOf(0.44, 0.36, 0.16, 0.07), blue);
  box.position.y = -0.1;
  lock.add(hook, box);
  lock.position.set(-barW / 2 + 0.55 + 0.24, 0, 0.12);
  box.castShadow = hook.castShadow = true;
  const caret = new THREE.Mesh(bodyOf(0.06, 0.92, 0.1, 0.03, 0.015), blue);
  caret.castShadow = true;
  scene.add(bar, lock, caret);
  // The page: a strip that is flat down to where it is still rolled up.
  const map = pictures.of("page");
  const g = new THREE.PlaneGeometry(1, 1, 1, ROWS);
  const front = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, roughness: 0.75, emissive: "#ffffff", emissiveMap: map, emissiveIntensity: 0.42 }));
  const rear = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: "#e9ecf8", roughness: 0.8, side: THREE.BackSide }));
  front.castShadow = front.receiveShadow = true;
  scene.add(front, rear);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), new THREE.ShadowMaterial({ opacity: 0.16, color: "#2a2a66" }));
  wall.position.z = -0.75;
  wall.receiveShadow = true;
  scene.add(wall);
  return { letters, bar, barW, lock, caret, page: g, front, rear, map, marks: () => [...letters.filter((l) => l.m.visible).map((l) => v3(0, 0, 0).applyMatrix4(l.m.matrixWorld)), v3(-barW / 2, 0, 0), v3(barW / 2, 0, 0)] };
});

const PAGE = { w: 806, h: 756 };
const BAR_Y = 706;
const END_Y = 1040;
const gone = (t: number, i: number) => t >= T.end - 13 + (TEXT.length - 1 - i) * 0.5;

const poseAt = (now: number) => {
  const s = set();
  // Seen whole, the bar is as wide as the space for it.
  const far = (1700 * s.barW) / 870;
  const K = 1700 / far;
  let last = -s.barW / 2 + 1.35;
  s.letters.forEach(({ m, place, right }, i) => {
    const p = go(now, TYPED[i] - 4, 5, (x) => 1 - (1 - x) ** 2);
    const hit = decay(now, TYPED[i], 9) * Math.sin((now - TYPED[i]) * 0.9);
    m.visible = p > 0 && !gone(now, i);
    m.position.set(place, -CAP / 2 + 0.02 + 0.5 * (1 - p), 0.12 + 1.5 * (1 - p));
    m.rotation.set(0.9 * (1 - p), 0, 0.12 * hit);
    m.scale.setScalar(CAP * (1 + 0.1 * hit));
    if (m.visible && now >= TYPED[i] - 1) last = right;
  });
  // The caret glides to where the next letter will be.
  const run = TYPED.reduce((x, at, i) => (i < THERE ? s.letters[THERE - 1].right : mix(x, s.letters[i].right, go(now, at - 2, 4, SETTLE))), 0);
  s.caret.position.set((now > T.end - 13 ? last : run) + 0.1, 0, 0.16);
  s.caret.visible = now < T.enter && (now < TYPED[TEXT.length - 1] + 6 ? true : Math.floor((now - TYPED[TEXT.length - 1]) / 8) % 2 === 1);
  const push = decay(now, T.enter, 12) * Math.sin((now - T.enter) * 0.7);
  s.bar.position.z = -0.17 - 0.1 * push;
  s.lock.scale.setScalar(1 + 0.3 * Math.max(0, push));
  s.lock.visible = now < T.end - 5;
  // How much of the page is out of its roll, in units of the world.
  const long = PAGE.h / K;
  const wide = PAGE.w / K;
  const out = go(now, T.open, T.opened - T.open, (x) => 1 - (1 - x) ** 2.2) * (1 - go(now, T.end - 13, 11, (x) => x * x));
  const flat = long * out;
  s.front.visible = s.rear.visible = out > 0;
  if (out > 0) {
    const p = s.page.attributes.position;
    const r0 = 0.1 + 0.34 * (1 - out);
    const end = flat < long - 1e-3;
    for (let j = 0; j <= ROWS; j++) {
      const d = (long * j) / ROWS;
      const a = Math.max(0, d - flat) / r0;
      const r = r0 * (1 - 0.012 * a);
      const y = d <= flat || !end ? -d : -flat - r * Math.sin(a);
      const z = d <= flat || !end ? 0 : r0 - r * Math.cos(a);
      for (const k of [0, 1]) p.setXYZ(j * 2 + k, (k - 0.5) * wide, y, z);
    }
    p.needsUpdate = true;
    s.page.computeVertexNormals();
  }
  for (const m of [s.front, s.rear]) m.position.set(0, -0.36, -0.42);
  // The picture is taller than the page, which moves over it.
  const share = (PAGE.h / PAGE.w) * (1080 / 1920);
  s.map.repeat.set(1, share);
  s.map.offset.set(0, 1 - share - (1 - share) * 0.94 * go(now, T.scroll, f(2.4), SETTLE) * (1 - go(now, T.end - 16, 10, SETTLE)));
  const back = go(now, T.back, T.whole - T.back, SWING);
  const last2 = go(now, T.end - 12, 16, SWING);
  const macro = { at: v3(run - 0.35, 0, 0), dist: 6.4, yaw: -27 + 0.1 * now, pitch: 9, roll: -3, x: 690 - 540, y: 1010 - 960 };
  const whole = { at: v3(0, 0, 0), dist: far, yaw: 0, pitch: 0, roll: 0, x: 505 - 540, y: mix(BAR_Y, END_Y, last2) - 960 };
  const orbit = mixOrbit(macro, whole, back);
  aim(s.camera, orbit);
  return { focus: orbit.dist, aperture: mix(0.1, 0.04, back), x: orbit.x, y: orbit.y, bloom: 0.02 };
};

// What the dashboard says about the domain once its records are found.
const CARD = { w: 330, h: 126, k: 2.636 };
const Live: React.FC<{ t: number }> = ({ t }) => {
  const here = come(t, T.live - 6, 16);
  const out = leave(t, T.end - 17, 9);
  if (t < T.live - 6 || out >= 1) return null;
  const line = (words: string, at: number) => (
    <p className="flex items-center font-semibold text-white" style={{ gap: 9, fontSize: 18, lineHeight: 1.3, letterSpacing: "-0.02em", opacity: go(t, at, 6, (x) => x), transform: `translateX(${((1 - come(t, at, 10)) * 26).toFixed(1)}px)` }}>
      <svg width="19" height="19" viewBox="0 0 20 20" style={{ flex: "none" }}><circle cx="10" cy="10" r="10" fill="#22c55e" /><path d="M5.6 10.4l3 3 5.8-6.4" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
      {words}
    </p>
  );
  return (
    <div data-card="live" style={{ position: "absolute", left: 70, top: 1150, width: CARD.w * CARD.k, height: CARD.h * CARD.k, zIndex: 8000, borderRadius: 46, overflow: "hidden", background: "#121016", boxShadow: "0 50px 90px -20px rgba(20,16,60,.55), inset 0 0 0 2.5px rgba(255,255,255,.14)", opacity: go(t, T.live - 6, 4, (x) => x), transform: `perspective(2000px) translateY(${((1 - here) * 420 + out * 900).toFixed(1)}px) rotateX(${((1 - here) * -34).toFixed(2)}deg)` }}>
      <div style={{ zoom: CARD.k }}>
        <Viewport width={CARD.w} height={CARD.h}>
          <style>{".own .own-badge>span{font-size:15px;letter-spacing:0;padding:5px 10px;border-radius:10px;text-transform:none}"}</style>
          <div className="own flex flex-col justify-center" style={{ height: CARD.h, padding: "0 16px", gap: 9 }}>
            <div className="flex items-center justify-between">
              <span className="font-mono font-bold text-white" style={{ fontSize: 19.5, letterSpacing: "-0.05em" }}>{TEXT}</span>
              <span className="own-badge" style={{ opacity: go(t, T.live + f(1.5), 5, (x) => x), scale: String(1 + 0.25 * decay(t, T.live + f(1.5), 10)) }}><Badge tone="success">Live</Badge></span>
            </div>
            {line("Points to quickshop", T.live + f(0.5))}
            {line("Ownership confirmed", T.live + f(1))}
          </div>
        </Viewport>
      </div>
    </div>
  );
};

const SPACE: Tone = { ...NIGHT, soft: "rgba(255,255,255,.9)", accent: ["#cfe2ff", "#6fadff"] };
const last: Way = (row, t, i) => (row === "url" ? {} : RISE(row, t, i));

const View: React.FC<SceneProps> = () => {
  const t = useT();
  const typed = URL.slice(0, Math.max(0, Math.floor((t - T.end + 3) * 1.5)));
  return (
    <>
      <Ground colour="radial-gradient(ellipse 110% 50% at 47% 52%, #6a6e77 0%, #45484f 50%, #26282c 100%)" />
      <GlLayer z={2000} shot={() => set().shot} aim={(shot) => (shot.pose = poseAt)} there={pictures.there} load={pictures.load} />
      <Live t={t} />
      <Title rows={["Your store.", "*Your domain.*"]} size={150} out={T.live - 10} tone={SPACE} />
      <Title rows={["Two DNS records.", "*HTTPS included.*"]} size={112} at={T.live - 3} out={T.end - 14} tone={SPACE} />
      <Tags y={572} at={T.whole - 8} out={T.end - 14} tone={SPACE}>{["Pro plan", "Demo store"]}</Tags>
      <EndCard at={T.end - 2} way={last} tone={SPACE} url={<span style={{ color: "#1a1a1d" }}>{typed}<span style={{ display: "inline-block", width: 6, height: 74, marginLeft: 6, marginRight: -12, verticalAlign: "-12px", background: typed.length < URL.length || Math.floor(t / 8) % 2 ? "#0a6cff" : "transparent" }} /></span>} />
    </>
  );
};

export const ownDomain: Scene[] = [
  {
    id: "own-domain",
    at: 0,
    View,
    cues: (): Cue[] => [
      ...TYPED.slice(THERE).map((a, i): Cue => ({ at: a, sound: "key", event: `${TEXT[i + THERE]} is typed`, gain: -1, pan: -0.2 + i * 0.03 })),
      { at: T.back, to: T.whole, sound: "whoosh", event: "back until all of it is there", gain: -3 },
      { at: T.enter, sound: "enter", event: "Enter", gain: 1 },
      { at: T.open, to: T.opened, sound: "sweep", event: "the store unrolls", gain: -1 },
      { at: T.opened, sound: "thud", event: "the page is open", gain: -3 },
      { at: T.scroll, to: T.scroll + f(2.4), sound: "whoosh", event: "the page moves", gain: -8 },
      { at: T.live - 6, to: T.live + 6, sound: "whoosh", event: "the state of the domain", gain: -6 },
      { at: T.live + f(0.5), sound: "tick", event: "Points to quickshop", gain: 0 },
      { at: T.live + f(1), sound: "tick", event: "Ownership confirmed", gain: 0 },
      { at: T.live + f(1.5), sound: "rankup", event: "Live", gain: -4, duck: 1 },
      { at: T.end - 13, to: T.end - 1, sound: "sweep", event: "the page rolls up", gain: -3 },
      ...Array.from({ length: 7 }, (_, i): Cue => ({ at: T.end - 1 + i * 2, sound: "key", event: "another address is typed", gain: -3 })),
      { at: T.end, sound: "logo", event: "the name", gain: -3, duck: 2 },
    ],
  },
];
