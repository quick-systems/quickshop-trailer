import * as THREE from "three";
import { staticFile } from "remotion";
import { CURRENCIES } from "@/lib/currencies";
import { GlLayer } from "../gl/Layer";
import { bodyOf, daylight, faceOf, pack, setOf, stand, v3, type Draw } from "../gl/set";
import { aim } from "../gl/world";
import { clamp01, go, mix, SETTLE, SWING } from "../kit/ease";
import type { Scene, SceneProps } from "../kit/world";
import { useT } from "../scenes/common";
import type { Cue } from "../Sound";
import { DAY, EndCard, f, Ground, Tags, Title, Veil, type Tone, type Way } from "./kit";

// One store on a wheel, the next language on every turn. Then the wheel turns out to be a picker: one drum of languages, one of currencies, and an owner takes one of each.
const NAMES = ["English", "Polski", "Deutsch", "Français", "Español", "Italiano", "Português", "Nederlands", "Svenska", "Norsk", "Dansk", "Suomi", "Čeština", "Slovenčina", "Magyar", "Română", "Türkçe", "Українська", "日本語"];
const CODES = CURRENCIES as { code: string; symbol: string }[];
const MONEY = ["USD", "PLN", "EUR", "GBP", "JPY", "CAD", "AUD", "CHF", "SEK", "NOK", "DKK", "CZK", "BRL"].map((code) => CODES.find((c) => c.code === code)!);
const SHOWN = ["en", "pl", "de", "ja", "fr", "es", "pt"];

const DIST = 8;
const K = 1700 / DIST;
const MID = { x: 505, y: 1036 };
// The cards of the store stand around a wheel, one for every seventh of a turn.
const [CW, CH] = [812 / K, (812 * 1172) / 1160 / K];
const SIDES = SHOWN.length;
const APOTHEM = (CH / 2 + 0.12) / Math.tan(Math.PI / SIDES);

// A drum shows nine rows on its front half.
const ROWS = 9;
const R = 1.98;
const HIGH = 208;
const [LW, MW] = [2.36, 1.42];
const rowsOf = (words: string[], width: number): Draw => ({
  w: Math.round((width / ((Math.PI * R) / ROWS)) * HIGH),
  h: HIGH * words.length,
  draw: (c) => {
    const w = (width / ((Math.PI * R) / ROWS)) * HIGH;
    c.fillStyle = "#fbfaf8";
    c.fillRect(0, 0, w, HIGH * words.length);
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = "#1d1d1f";
    words.forEach((word, i) => {
      const write = (size: number) => {
        c.font = `650 ${size}px "Geist", "Helvetica Neue", "Hiragino Sans", sans-serif`;
        c.letterSpacing = `${-0.03 * size}px`;
      };
      write(128);
      write(Math.min(128, (128 * (w - 70)) / c.measureText(word).width));
      c.fillText(word, w / 2, HIGH * (i + 0.53));
    });
  },
});
const pictures = pack(Object.fromEntries(SHOWN.map((l) => [l, staticFile(`boards/${l}.jpg`)])), () => ({
  languages: rowsOf(NAMES, LW),
  money: rowsOf(MONEY.map((m) => (m.code === m.symbol ? m.code : `${m.code} ${m.symbol}`)), MW),
}));

const T = { turns: [2, 4.5, 7, 9, 11, 13].map(f), all: f(16), picks: [18.5, 20, 21, 22].map(f), end: f(24) };
const LEN = 13;
// Which row is in front, counted on without going back: Polski, Deutsch, Japanese, English again, and the money of each.
const LANG = [19 + 1, 19 + 2, 19 + 18, 38 + 0 + 19];
const CASH = [13 + 1, 13 + 2, 13 + 4, 26 + 0 + 13];
const wheelAt = (t: number, stops: number[], late: number) => stops.reduce((v, to, i) => mix(v, to, i ? go(t, T.picks[i] - 9 + late, 12, SETTLE) : go(t, T.all - 9, T.picks[0] - T.all + 9 + late, (x) => 1 - (1 - x) ** 3)), 0) + 26 * go(t, T.end - 11, 16, (x) => x * x);

// The front half of a drum; the picture runs over it by its offset.
const drumOf = (width: number, rows: number) => {
  const steps = 72;
  const g = new THREE.PlaneGeometry(width, 1, 1, steps);
  const [p, uv] = [g.attributes.position, g.attributes.uv];
  const tint = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const a = (0.5 - Math.floor(i / 2) / steps) * Math.PI;
    p.setXYZ(i, p.getX(i), R * Math.sin(a), R * Math.cos(a));
    uv.setY(i, ((a / Math.PI) * ROWS) / rows);
    tint.fill(0.34 + 0.66 * Math.cos(a) ** 0.8, i * 3, i * 3 + 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(tint, 3));
  g.computeVertexNormals();
  return g;
};

const [PW, PH] = [4.12, 3.86];
const set = setOf((scene, lamp) => {
  scene.add(new THREE.HemisphereLight("#ffffff", "#d8cdbd", 1.15));
  lamp.position.set(-3, 9, 8);
  lamp.intensity = 1.75;
  const satin = (color: string, rough = 0.42, metalness = 0) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness, clearcoat: 0.3, clearcoatRoughness: 0.3, envMap: daylight(), envMapIntensity: 0.6 });
  const wheel = new THREE.Group();
  const cards = SHOWN.map((l, i) => {
    const g = new THREE.Group();
    const map = pictures.of(l);
    const face = new THREE.Mesh(faceOf(CW, CH, 0.2), new THREE.MeshStandardMaterial({ map, roughness: 0.6, emissive: "#ffffff", emissiveMap: map, emissiveIntensity: 0.24 }));
    face.position.z = 0.062;
    face.receiveShadow = true;
    const body = new THREE.Mesh(bodyOf(CW + 0.03, CH + 0.03, 0.12, 0.21), satin("#ffffff"));
    body.castShadow = body.receiveShadow = true;
    g.add(face, body);
    const a = (i * 2 * Math.PI) / SIDES;
    g.position.set(0, -APOTHEM * Math.sin(a), APOTHEM * Math.cos(a));
    g.rotation.x = a;
    wheel.add(g);
    return g;
  });
  scene.add(wheel);
  // The picker: a frame with two windows and a drum behind each.
  const picker = new THREE.Group();
  const gap = (PW - LW - MW) / 3;
  const [lx, mx] = [-PW / 2 + gap + LW / 2, PW / 2 - gap - MW / 2];
  const hole = (x: number, w: number, h: number, r: number) => {
    const p = new THREE.Path();
    p.moveTo(x - w / 2 + r, -h / 2).lineTo(x + w / 2 - r, -h / 2).absarc(x + w / 2 - r, -h / 2 + r, r, -Math.PI / 2, 0, false).lineTo(x + w / 2, h / 2 - r).absarc(x + w / 2 - r, h / 2 - r, r, 0, Math.PI / 2, false).lineTo(x - w / 2 + r, h / 2).absarc(x - w / 2 + r, h / 2 - r, r, Math.PI / 2, Math.PI, false).lineTo(x - w / 2, -h / 2 + r).absarc(x - w / 2 + r, -h / 2 + r, r, Math.PI, Math.PI * 1.5, false);
    return p;
  };
  const shape = new THREE.Shape(hole(0, PW, PH, 0.34).getPoints(16));
  shape.holes.push(hole(lx, LW, PH - 2 * gap, 0.16), hole(mx, MW, PH - 2 * gap, 0.16));
  const frame = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.5, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 4, curveSegments: 16 }), satin("#ffffff", 0.36));
  frame.position.z = R * 0.42;
  frame.castShadow = frame.receiveShadow = true;
  const drums = ([["languages", LW, NAMES.length, lx], ["money", MW, MONEY.length, mx]] as const).map(([name, w, n, x]) => {
    const map = pictures.of(name);
    map.wrapT = THREE.RepeatWrapping;
    map.needsUpdate = true;
    const m = new THREE.Mesh(drumOf(w, n), new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.55, emissive: "#ffffff", emissiveMap: map, emissiveIntensity: 0.08 }));
    m.position.x = x;
    m.receiveShadow = true;
    picker.add(m);
    return { m, map, n };
  });
  // The row that counts, under a strip of blue glass.
  const glass = new THREE.MeshBasicMaterial({ color: "#0a6cff", transparent: true, opacity: 0.13, depthWrite: false });
  const strip = new THREE.Mesh(faceOf(PW - 0.12, 0.72, 0.2), glass);
  strip.position.z = R + 0.05;
  const line = new THREE.MeshBasicMaterial({ color: "#0a6cff", transparent: true, depthWrite: false });
  const lines = [-1, 1].map((y) => {
    const m = new THREE.Mesh(faceOf(PW - 0.12, 0.022, 0.01), line);
    m.position.set(0, y * 0.36, R + 0.052);
    return m;
  });
  picker.add(frame, strip, ...lines);
  scene.add(picker);
  return { wheel, cards, picker, frame, strip, lines, glass, line, drums, marks: () => [...cards.flatMap((c) => [-1, 1].map((y) => v3(0, (y * CH) / 2, 0).applyMatrix4(c.matrixWorld))), ...[-1, 1].map((y) => v3(0, (y * PH) / 2, R).applyMatrix4(picker.matrixWorld))] };
});

const poseAt = (now: number) => {
  const s = set();
  const turned = T.turns.reduce((v, a) => v + go(now, a - 7, LEN, SWING), 0);
  const kick = T.turns.reduce((v, a) => v + (now > a + 5 ? Math.exp(-(now - a - 5) / 3) * Math.sin((now - a - 5) * 0.9) : 0), 0);
  // Faster and faster, and smaller, until it is behind the frame of the picker.
  const away = go(now, T.all - 13, 20, (x) => x * x * (3 - 2 * x));
  const spun = 9 * go(now, T.all - 13, 22, (x) => x * x);
  s.wheel.visible = now < T.all + 5;
  const small = mix(1, 0.4, away);
  // The card in front stays where the lens looks while the wheel behind it gets smaller.
  stand(s.wheel, { z: -APOTHEM * mix(1, 0.06, away), rx: (-(turned + spun) * 360) / SIDES + 2.4 * kick, s: small });
  s.cards.forEach((c) => (c.visible = true));
  const on = go(now, T.all - 7, 15, SETTLE);
  const off = go(now, T.end - 10, 13, (x) => x * x);
  s.picker.visible = on > 0 && off < 1;
  stand(s.picker, { z: -R * 0.9 + 3.4 * (1 - on), y: 0, rx: -64 * off, s: 1 });
  s.picker.position.y = 7 * off;
  s.drums.forEach(({ m, map, n }, i) => {
    m.visible = now >= T.all + 4;
    map.offset.y = 1 - (wheelAt(now, i ? CASH : LANG, i ? 3 : 0) + 0.53) / n;
  });
  const lit = clamp01((now - T.all - 4) / 6);
  s.glass.opacity = 0.13 * lit;
  s.line.opacity = lit;
  const calm = go(now, T.all - 13, 18, SWING);
  const wide = go(now, 0, f(3), SETTLE);
  const orbit = { at: v3(0, 0, 0), dist: DIST - mix(0.5, 0, wide), yaw: mix(mix(-15, 9 * Math.sin((now - 24) * 0.024), wide), 5 * Math.sin((now - T.all) * 0.03), calm), pitch: mix(4, 0, calm), x: MID.x - 540, y: MID.y - 960 };
  aim(s.camera, orbit);
  return { focus: orbit.dist - 0.1, aperture: mix(0.06, 0.02, calm), x: orbit.x, y: orbit.y, bloom: 0.01 };
};

const SAND = "#ddd3c4";
const PAPER: Tone = { ...DAY, ink: "#1d1d1f", soft: "rgba(29,29,31,.86)", accent: ["#0a6cff", "#0050d0"] };
// The rows of the last card come around on the same wheel.
const rolled: Way = (_, t, i) => {
  const p = go(t, i * 1.4, 13, SETTLE);
  return { opacity: clamp01(p * 2.4 - 0.2), transform: `perspective(1500px) translateY(${((1 - p) * 210).toFixed(1)}px) translateZ(${((1 - p) * -260).toFixed(1)}px) rotateX(${((1 - p) * -76).toFixed(2)}deg)` };
};

const View: React.FC<SceneProps> = () => {
  const t = useT();
  const calm = go(t, T.all - 4, 12, (x) => x);
  return (
    <>
      <Ground colour={`linear-gradient(180deg, ${SAND} 0%, ${SAND} 60%, #c6b9a5 100%)`} />
      {t < T.end + 4 ? <GlLayer z={2000} shot={() => set().shot} aim={(shot) => (shot.pose = poseAt)} there={pictures.there} load={pictures.load} /> : null}
      <Veil colour={SAND} to={625} on={1 - calm} soft={70} />
      <div data-loose="" style={{ position: "absolute", left: 0, right: 0, top: 1430, bottom: 0, zIndex: 8900, opacity: 0.86 * (1 - calm), background: "linear-gradient(180deg, transparent, #ccc0ae 170px)" }} />
      <Title rows={["Your store speaks", "*their language.*"]} size={110} out={T.all - 9} tone={PAPER} />
      <Title rows={["19 languages.", "*13 currencies.*"]} size={124} at={T.all - 1} out={T.end - 15} tone={PAPER} />
      <Tags y={488} out={T.all - 9} tone={PAPER}>Demo store</Tags>
      <Tags y={522} at={T.all + 3} out={T.end - 15} tone={PAPER}>You pick one of each for your store</Tags>
      <EndCard at={T.end - 2} way={rolled} tone={PAPER} />
    </>
  );
};

const run = (at: number, n: number, step: (i: number) => number, gain: number) => Array.from({ length: n }, (_, i): Cue => ({ at: Math.round(at + step(i)), sound: "tick", event: "row after row", gain, pan: i % 2 ? 0.15 : -0.15 }));
export const languages: Scene[] = [
  {
    id: "languages",
    at: 0,
    View,
    cues: (): Cue[] => [
      ...T.turns.flatMap((a, i): Cue[] => [{ at: a - 7, to: a + 6, sound: "sweep", event: `the wheel turns to ${SHOWN[i + 1]}`, gain: -6 }, { at: a + 4, sound: "click", event: "it stops", gain: 0 }, { at: a + 4, sound: "thud", event: "it stops", gain: -6 }]),
      { at: T.all - 13, to: T.all + 4, sound: "riser", event: "the wheel runs", gain: -9 },
      { at: T.all - 7, to: T.all + 8, sound: "whoosh", event: "the frame closes over it", gain: -3 },
      { at: T.all + 6, sound: "thud", event: "it is a picker", gain: -2 },
      ...run(T.all + 7, 9, (i) => 24 * (i / 8) ** 1.5, -5),
      { at: T.picks[0] + 1, sound: "click", event: "Polski, PLN", gain: 0 },
      { at: T.picks[0] + 2, sound: "chime", event: "Polski, PLN", gain: -8 },
      ...T.picks.slice(1).flatMap((a, i): Cue[] => [...run(a - 7, 3, (k) => k * 2, -6), { at: a + 2, sound: "click", event: ["Deutsch, EUR", "Japanese, JPY", "English, USD"][i], gain: 0 }]),
      { at: T.end - 10, to: T.end + 3, sound: "whoosh", event: "the picker rolls away", gain: -3 },
      ...run(T.end, 5, (i) => i * 1.6 + 5, -4),
      { at: T.end + 2, sound: "logo", event: "the name", gain: -3, duck: 2 },
    ],
  },
];
