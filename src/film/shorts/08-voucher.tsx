import * as THREE from "three";
import { asset } from "../core/asset";
import { GlLayer } from "../gl/Layer";
import { blend, pack, setOf, stand, v3, type Stand } from "../gl/set";
import { glossy, lampsTo } from "../gl/studio";
import { aim } from "../gl/world";
import { EMERALD } from "../parts/emerald";
import { decay, go, mix, SETTLE, SWING } from "../kit/ease";
import type { Scene, SceneProps } from "../kit/world";
import { useT } from "../scenes/common";
import type { Cue } from "../Sound";
import { EndCard, f, Ground, NIGHT, Tags, Title, type Tone, type Way } from "./kit";
import { Dialog } from "./shop";

// A ticket of foil with a code on its stub. The stub is torn off and goes into the field of the store, the ticket is stamped, and the same code is refused the second time. Then one ticket opens into fifty.
const CODE = "VCH-9F3A1C7B20DE";
const [W, H, STUB] = [2.4, 3.5, 1.05];
const CUT = -H / 2 + STUB;
const PX = 440;
const INK = "#1d1206";

// One part of the ticket: round corners outside, small holes along the line where it tears, and a larger bite at both ends of it.
const partOf = (low: number, high: number, top: boolean) => {
  const [x, r, bite, hole, pitch] = [W / 2, 0.16, 0.13, 0.032, 0.107];
  const s = new THREE.Shape();
  const tears = (y: number, way: 1 | -1) => {
    // `way` 1 goes to the right along the lower edge of a part, -1 to the left along its upper edge.
    const n = Math.floor((W - 2 * bite - 0.06) / pitch);
    const from = -((n - 1) * pitch) / 2;
    for (let i = 0; i < n; i++) s.absarc(way * (from + i * pitch), y, hole, way > 0 ? Math.PI : 0, way > 0 ? 0 : Math.PI, true);
  };
  if (top) {
    s.moveTo(-x + bite, low);
    tears(low, 1);
    s.lineTo(x - bite, low).absarc(x, low, bite, Math.PI, Math.PI / 2, true).lineTo(x, high - r).absarc(x - r, high - r, r, 0, Math.PI / 2, false).lineTo(-x + r, high).absarc(-x + r, high - r, r, Math.PI / 2, Math.PI, false).lineTo(-x, low + bite).absarc(-x, low, bite, Math.PI / 2, 0, true);
  } else {
    s.moveTo(-x, low + r).absarc(-x + r, low + r, r, Math.PI, Math.PI * 1.5, false).lineTo(x - r, low).absarc(x - r, low + r, r, -Math.PI / 2, 0, false).lineTo(x, high - bite).absarc(x, high, bite, -Math.PI / 2, -Math.PI, true);
    tears(high, -1);
    s.lineTo(-x + bite, high).absarc(-x, high, bite, 0, -Math.PI / 2, true);
  }
  const front = new THREE.ShapeGeometry(s, 8);
  const p = front.attributes.position;
  front.setAttribute("uv", new THREE.Float32BufferAttribute(Array.from({ length: p.count }, (_, i) => [p.getX(i) / W + 0.5, p.getY(i) / H + 0.5]).flat(), 2));
  const body = new THREE.ExtrudeGeometry(s, { depth: 0.022, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -0.024);
  return { front, body };
};

const text = (c: CanvasRenderingContext2D, words: string, font: string, x: number, y: number, spacing = 0) => {
  c.font = font;
  c.letterSpacing = `${spacing}px`;
  c.fillText(words, x, y);
};
const pictures = pack({ logo: asset(EMERALD) }, (image) => ({
  // Fine lines that throw the light in different directions.
  foil: {
    w: W * PX,
    h: H * PX,
    draw: (c) => {
      const g = c.createLinearGradient(0, 0, W * PX, H * PX);
      ["#ffe3a1", "#ffd0c2", "#e6ccff", "#c3dcff", "#c6f7e2", "#fff0b0", "#ffd0c2", "#e6ccff", "#ffe3a1"].forEach((colour, i, all) => g.addColorStop(i / (all.length - 1), colour));
      c.fillStyle = g;
      c.fillRect(0, 0, W * PX, H * PX);
      c.lineWidth = 2.2;
      for (let i = 0; i < 74; i++) {
        c.strokeStyle = i % 2 ? "rgba(120,84,30,.34)" : "rgba(255,255,255,.55)";
        c.beginPath();
        for (let x = 0; x <= W * PX; x += 8) c.lineTo(x, i * 21 + 26 * Math.sin(x * 0.012 + i * 0.21) + 10 * Math.sin(x * 0.031 - i * 0.4));
        c.stroke();
      }
    },
  },
  print: {
    w: W * PX,
    h: H * PX,
    draw: (c) => {
      const [w, h] = [W * PX, H * PX];
      const cut = h - STUB * PX;
      c.fillStyle = c.strokeStyle = INK;
      c.textBaseline = "alphabetic";
      c.lineWidth = 7;
      c.beginPath();
      c.roundRect(42, 42, w - 84, cut - 96, 44);
      c.stroke();
      c.save();
      c.beginPath();
      c.arc(142, 158, 58, 0, Math.PI * 2);
      c.clip();
      c.drawImage(image("logo"), 84, 100, 116, 116);
      c.restore();
      text(c, "Blockhaven", '700 74px "Geist"', 222, 184, -3);
      text(c, "Voucher", '600 62px "Geist"', 88, cut - 368, -2);
      text(c, "VIP rank", '700 214px "Geist"', 76, cut - 172, -11);
      text(c, "No payment needed", '600 62px "Geist"', 88, cut - 86, -2);
      c.textAlign = "center";
      text(c, "Single use", '600 54px "Geist"', w / 2, cut + 150, -1.5);
      text(c, CODE, '700 92px "Geist Mono"', w / 2, cut + 282, -5.5);
    },
  },
  used: {
    w: 900,
    h: 420,
    draw: (c) => {
      c.strokeStyle = c.fillStyle = "#e11d2e";
      c.lineWidth = 30;
      c.beginPath();
      c.roundRect(30, 30, 840, 360, 60);
      c.stroke();
      c.textAlign = "center";
      c.textBaseline = "middle";
      text(c, "USED", '700 300px "Geist"', 450, 226, 4);
    },
  },
}));

const MANY = 50;
const set = setOf((scene) => {
  const [upper, lower] = [partOf(CUT, H / 2, true), partOf(-H / 2, CUT, false)];
  const foil = glossy({ map: pictures.of("foil"), metalness: 0.75, roughness: 0.28, clearcoat: 0.8, clearcoatRoughness: 0.1, envMapIntensity: 0.62 }, 0.62);
  for (const wrap of ["wrapS", "wrapT"] as const) foil.map![wrap] = THREE.MirroredRepeatWrapping;
  const side = glossy({ color: "#a8813c", metalness: 1, roughness: 0.35 }, 0.2);
  const ink = glossy({ map: pictures.of("print"), transparent: true, roughness: 0.5, clearcoat: 0.3, envMapIntensity: 0.25, depthWrite: false }, 0.25);
  const part = ({ front, body }: ReturnType<typeof partOf>) => {
    const g = new THREE.Group();
    const print = new THREE.Mesh(front, ink);
    print.position.z = 0.003;
    g.add(new THREE.Mesh(body, side), new THREE.Mesh(front, foil), print);
    return g;
  };
  const ticket = () => {
    const g = new THREE.Group();
    const [main, stub] = [part(upper), part(lower)];
    g.add(main, stub);
    scene.add(g);
    return { g, main, stub };
  };
  const one = ticket();
  const stamp = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.7), glossy({ map: pictures.of("used"), transparent: true, roughness: 0.6, clearcoat: 0, envMapIntensity: 0.1, depthWrite: false }, 0.9));
  one.main.add(stamp);
  const many = Array.from({ length: MANY - 1 }, ticket);
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  return { one, many, stamp, foil, side, ink, marks: () => corners.map(([x, y]) => v3((x * W) / 2, (y * H) / 2, 0).applyMatrix4(one.main.matrixWorld)) };
});

const T = { spin: f(1.75), tear: f(4), dock: f(6), name: f(7), send: f(8.5), again: f(11.5), refused: f(13), fan: f(15), shut: f(18.75), end: f(20) };
// The camera stands still, straight in front, so px of the frame are places in the world.
const DIST = 6.9;
const K = 1700 / DIST;
const MID = { x: 505, y: 1055 };
const at = (x: number, y: number) => ({ x: (x - MID.x) / K, y: (MID.y - y) / K });

const [WIDE, BIG, TOP, TALL] = [352, 2.47, 572, 232];
const FIELD = { x: 505, y: TOP + 84 * BIG };

const poseAt = (now: number) => {
  const s = set();
  const sway: Stand = { y: -0.12, s: 0.93, ry: 13 * Math.sin(now * 0.055 - 0.5), rx: 4 * Math.sin(now * 0.04), rz: -2.5 };
  const spin = 360 * go(now, T.spin, 24, SWING);
  const fan = go(now, T.fan, 26, SWING);
  const shut = go(now, T.shut, 14, SWING);
  const open = fan * (1 - shut);
  const flip = go(now, T.end - 7, 7.6, (x) => x * x);
  // The ticket: in the middle, then at the foot of the frame, then the first leaf of the fan.
  const low: Stand = { ...at(505, 1395), x: 0, z: 0.1, rx: -24, ry: 0, rz: -5, s: 0.62 };
  const off = go(now, T.tear + 7, 20, SWING);
  let main = blend({ ...sway, ry: sway.ry! + spin }, { ...low, y: low.y! - 0.35 }, off);
  const hit = decay(now, T.send + 8, 14) * Math.sin((now - T.send - 8) * 0.9);
  const no = decay(now, T.refused, 16) * Math.sin((now - T.refused) * 1.5);
  main = { ...main, rz: main.rz! + 2.2 * no, x: main.x! + 0.05 * no, y: main.y! - 0.05 * hit };
  const LEAF = 0.5;
  // Leaves stand around one point, each with its foot on it.
  const leaf = (i: number): Stand => {
    const a = (i * 2 * Math.PI) / MANY;
    const turn = 0.0045 * (now - T.fan) + 0.6 * (1 - fan);
    const angle = -a * open + turn * open;
    const r = mix(0, H * LEAF * 0.5 + 0.02, open);
    return { x: Math.sin(-angle) * r, y: Math.cos(angle) * r, z: 0.5 + 0.004 * ((i * 7) % MANY) * open - 0.02 * i * (1 - open), rz: (angle * 180) / Math.PI, ry: 8 * open, s: mix(0.72, LEAF, open) + 0.28 * shut };
  };
  const first = leaf(0);
  stand(s.one.g, { ...blend(main, first, go(now, T.fan - 6, 12, SWING)), ry: blend(main, first, go(now, T.fan - 6, 12, SWING)).ry! + 90 * flip });
  s.one.g.visible = now < T.end;
  s.many.forEach(({ g }, i) => {
    g.visible = now > T.fan && shut < 1;
    stand(g, leaf(i + 1));
  });
  // The stub opens like a door on its left end and is then free.
  const tear = go(now, T.tear, 11, (x) => 1 - (1 - x) ** 2);
  const fly = go(now, T.tear + 9, T.dock - T.tear - 9, SWING);
  const stub = s.one.stub;
  const free = now > T.tear && now < T.fan - 6;
  if (free && stub.parent !== s.scene) s.scene.add(stub);
  if (!free && stub.parent !== s.one.g) s.one.g.add(stub);
  const middle = (CUT - H / 2) / 2;
  if (!free) stand(stub, {});
  else {
    const pivot = v3(-W / 2, CUT, 0);
    const turned = v3(0, 0, 0).sub(pivot).applyAxisAngle(v3(0, 0, 1), -0.2 * tear).add(pivot);
    const loose: Stand = { ...sway, s: 0.93, x: 0.93 * turned.x + 0.05 * tear, y: 0.93 * turned.y - 0.12 - 0.1 * tear, z: 0.25 * tear, rz: sway.rz! - 11.5 * tear, ry: sway.ry! + 10 * tear, rx: sway.rx! - 14 * tear };
    const small = (WIDE * BIG * 0.86) / (W * K);
    const goal = at(FIELD.x, FIELD.y);
    const docked: Stand = { x: goal.x, y: goal.y - middle * small, z: 0.1, s: small };
    const p = blend(loose, docked, fly);
    stand(stub, { ...p, z: p.z! + 0.9 * Math.sin(Math.PI * fly), y: p.y! + 0.35 * Math.sin(Math.PI * fly) });
  }
  stub.visible = !free || now < T.dock + 1;
  const press = go(now, T.send + 4, 5, (x) => x * x);
  s.stamp.visible = press > 0 && now < T.fan - 2;
  s.stamp.position.set(0.18, 0.62, 0.02 + 1.6 * (1 - press));
  s.stamp.rotation.z = 0.24;
  s.stamp.scale.setScalar(1 + 1.4 * (1 - press));
  // The lamps go around, so the colours of the foil run.
  const glint = 0.5 * Math.sin(now * 0.05) + 1.6 * decay(now, T.dock, 20) + 1.2 * fan;
  aim(s.camera, { at: v3(0, 0, 0), dist: DIST, yaw: 0, pitch: 0, x: MID.x - 540, y: MID.y - 960 });
  lampsTo(s.foil, s.camera, 0.5 * Math.sin(now * 0.037), 0.021 * now + glint, 0.2);
  for (const m of [s.side, s.ink]) lampsTo(m, s.camera, 0, 0.021 * now, 0);
  s.foil.map!.offset.set(0.004 * now + 0.12 * glint, 0.003 * now);
  s.foil.own.value = 0.62 + 0.25 * decay(now, T.fan + 12, 24);
  return { focus: DIST - 0.05, aperture: 0.05, x: MID.x - 540, y: MID.y - 960, bloom: 0.12 };
};

const CSS = `
.qs-modal{padding:16px 18px!important;box-shadow:0 0 0 1.5px rgba(214,178,94,.5),0 40px 70px -30px #000!important}
.qs-modal>h3{font-size:23px!important;margin:0 0 10px!important;line-height:1.15!important}
.qs-modal>p:not(.qs-err){display:none!important}
.qs-modal>.qs-input{height:46px!important;margin:0 0 9px!important;font-size:24px!important;font-weight:600!important;letter-spacing:0!important;padding:0 8px!important;animation:none!important}
.qs-modal>.qs-err{font-size:16.5px!important;font-weight:650!important;margin:0 0 7px!important;line-height:1.2!important;color:#ff8a7a!important;white-space:nowrap}
.qs-modal-actions{margin:0!important}
.qs-modal-actions .qs-btn{height:46px!important;margin:0!important;font-size:20px!important;width:100%!important}
.qs-modal-actions .qs-btn-ghost{display:none!important}`;
const DONE = `.qs-modal>p:not(.qs-err){display:block!important;font-size:21px!important;line-height:1.35!important;margin:0 0 14px!important}.qs-modal>h3{font-size:36px!important}`;

const Desk: React.FC<{ t: number }> = ({ t }) => {
  const here = go(t, T.tear + 4, 20, SWING);
  const gone = go(t, T.fan - 9, 12, (x) => x * x);
  if (here <= 0 || gone >= 1) return null;
  const second = t >= T.again;
  const typing = (name: string, from: number) => name.slice(0, Math.max(0, Math.floor((t - from) / 3)));
  const done = t >= T.send + 3 && !second;
  const state = { redeemOpen: true, vCode: t < T.dock ? "" : CODE, vNick: second ? typing("Kai", T.again + 3) : typing("Alex", T.name - 6), vDone: done ? "VIP rank" : null, vErr: t >= T.refused ? "This voucher has already been redeemed" : null, vBusy: false };
  const pressed = Math.max(decay(t, T.send - 2, 6), decay(t, T.refused - 5, 6));
  const no = decay(t, T.refused, 14) * Math.sin((t - T.refused) * 1.5);
  // Between the two tries the window turns over once.
  const turn = go(t, T.again - 7, 7, (x) => x * x) * 84 - (t >= T.again ? 162 - 78 * go(t, T.again, 9, (x) => 1 - (1 - x) ** 2) : 0);
  return (
    <div data-card="redeem" style={{ position: "absolute", left: 505 - (WIDE * BIG) / 2, top: TOP, width: WIDE * BIG, height: TALL * BIG, zIndex: 8000, transform: `perspective(2200px) translate(${(no * 14 + gone * 1200).toFixed(1)}px, ${((1 - here) * 1100).toFixed(1)}px) rotateX(${(turn - 3 + 20 * (1 - here)).toFixed(2)}deg) scale(${(1 - 0.02 * pressed).toFixed(4)})`, filter: `brightness(${(1 + 0.5 * decay(t, T.dock, 12) + 0.35 * decay(t, T.send + 3, 14)).toFixed(3)})` }}>
      <div style={{ width: WIDE, height: TALL, zoom: BIG }}>
        <Dialog w={WIDE} h={TALL} theme="deco" state={state} css={CSS + (done ? DONE : "")} />
      </div>
    </div>
  );
};

const GOLD: Tone = { ...NIGHT, accent: ["#fff0c4", "#e0b45a"] };
// The last card is the back of the ticket, which has turned over.
const flipped = (t: number) => `perspective(1700px) rotateY(${((go(t, -1.4, 12.4, SETTLE) - 1) * 90).toFixed(2)}deg)`;
const back: Way = (_, t) => ({ transform: flipped(t), transformOrigin: "50% 50%" });
const Back: React.FC<{ t: number }> = ({ t }) => {
  if (t < 0) return null;
  const shine = 38 + 150 * go(t, 2, 48, (x) => x);
  return (
    <div style={{ position: "absolute", left: 40, top: 420, width: 930, height: 1010, zIndex: 9300, transform: flipped(t) }}>
      <div style={{ position: "absolute", inset: 0, borderRadius: 56, background: `linear-gradient(112deg, transparent ${shine - 30}%, rgba(255,232,170,.2) ${shine - 6}%, rgba(190,160,255,.16) ${shine + 4}%, transparent ${shine + 24}%), linear-gradient(180deg, #1c1509, #110d07)`, boxShadow: "inset 0 0 0 3px rgba(224,180,90,.75)", WebkitMaskImage: "radial-gradient(circle 34px at 0 77.5%, transparent 33px, #000 34px), radial-gradient(circle 34px at 100% 77.5%, transparent 33px, #000 34px)", WebkitMaskComposite: "source-in", maskComposite: "intersect" }} />
      <div style={{ position: "absolute", left: 60, right: 60, top: "77.5%", borderTop: "5px dotted rgba(224,180,90,.6)" }} />
    </div>
  );
};

const View: React.FC<SceneProps> = () => {
  const t = useT();
  const glow = 0.5 + 0.25 * Math.sin(t * 0.05) + 0.5 * decay(t, T.fan + 10, 40);
  return (
    <>
      <Ground colour={`radial-gradient(ellipse 80% 42% at 47% 57%, rgba(150,104,28,${(0.42 * glow).toFixed(3)}), transparent 74%), #060504`} />
      {t < T.end ? <GlLayer z={8500} shot={() => set().shot} aim={(shot) => (shot.pose = poseAt)} there={pictures.there} load={pictures.load} /> : null}
      <Desk t={t} />
      <Title rows={["One code.", "*One free rank.*"]} size={132} out={T.tear + 2} tone={GOLD} />
      <Title rows={["Code in.", "*Rank on.*"]} size={140} at={T.tear + 9} out={T.again - 8} tone={GOLD} />
      <Title rows={["It works once.", "*Only once.*"]} size={122} at={T.again} out={T.fan - 6} tone={GOLD} />
      <Title rows={["Make up to 50", "*in one go.*"]} size={130} at={T.fan + 2} out={T.end - 9} tone={GOLD} />
      <Tags y={556} out={T.tear + 2} tone={GOLD}>{["On every plan", "Demo store"]}</Tags>
      <Back t={t - T.end} />
      <EndCard at={T.end} way={back} tone={GOLD} />
    </>
  );
};

export const voucher: Scene[] = [
  {
    id: "voucher",
    at: 0,
    View,
    cues: (): Cue[] => [
      { at: T.spin, to: T.spin + 24, sound: "sweep", event: "the ticket turns in the light", gain: -4 },
      { at: T.tear, to: T.tear + 11, sound: "sweep", event: "the stub tears off", gain: 0 },
      ...Array.from({ length: 6 }, (_, i): Cue => ({ at: T.tear + i * 2, sound: "tick", event: "hole after hole", gain: -4, pan: 0.3 - i * 0.12 })),
      { at: T.tear + 11, to: T.dock, sound: "whoosh", event: "it flies into the field", gain: -4 },
      { at: T.dock, sound: "click", event: "the code is in", gain: 0 },
      { at: T.dock, sound: "chime", event: "the code is in", gain: -8 },
      ...[0, 1, 2, 3].map((i): Cue => ({ at: T.name - 3 + i * 3, sound: "key", event: "a name is typed", gain: -3 })),
      { at: T.send, sound: "click", event: "Redeem", gain: 0 },
      { at: T.send + 3, sound: "rankup", event: "it is redeemed", gain: -5, duck: 1 },
      { at: T.send + 8, sound: "impact", event: "the stamp comes down", gain: -5 },
      { at: T.again - 7, to: T.again + 9, sound: "whoosh", event: "the window turns for the next one", gain: -7 },
      ...[0, 1, 2].map((i): Cue => ({ at: T.again + 6 + i * 3, sound: "key", event: "another name", gain: -3 })),
      { at: T.refused - 5, sound: "click", event: "Redeem again", gain: 0 },
      { at: T.refused, sound: "thud", event: "refused", gain: 0 },
      { at: T.refused + 4, sound: "thud", event: "refused", gain: -3 },
      { at: T.fan - 9, to: T.fan + 3, sound: "whoosh", event: "the window leaves", gain: -6 },
      { at: T.fan, to: T.fan + 26, sound: "swell", event: "one opens into fifty", gain: -3 },
      ...Array.from({ length: 12 }, (_, i): Cue => ({ at: T.fan + 2 + i * 2, sound: "tick", event: "ticket after ticket", gain: -6, pan: Math.sin(i) * 0.4 })),
      { at: T.shut, to: T.shut + 14, sound: "sweep", event: "they close to one", gain: -4 },
      { at: T.end - 7, to: T.end + 9, sound: "whoosh", event: "it turns over", gain: -3 },
      { at: T.end + 3, sound: "logo", event: "the name", gain: -3, duck: 2 },
    ],
  },
];
