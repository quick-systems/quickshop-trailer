import * as THREE from "three";
import { dice } from "../kit/ease";
import { pixels, shade, sharp } from "./pictures";

// The people of the films. Their skins are drawn here, point by point, and belong to nobody else.
export type Name = "Milo" | "Ava" | "Rook" | "Juno";
type Look = { ink: Record<string, string>; face: string[]; chest: string[]; hair: string; skin: string; top: string; sleeve: string; cuff: string; legs: string; shoe: string; long?: boolean; bald?: boolean };
const CAST: Record<Name, Look> = {
  // Copper curls, freckles, a teal hoodie with a cream stripe.
  Milo: {
    hair: "#b4532a", skin: "#f2c3a0", top: "#12a594", sleeve: "#12a594", cuff: "#fff1d6", legs: "#2d3557", shoe: "#f4f1ea",
    ink: { h: "#b4532a", H: "#d0693a", s: "#f2c3a0", f: "#df9c78", w: "#ffffff", e: "#1d5c46", m: "#b5604c", t: "#12a594", T: "#0c8577", c: "#fff1d6", z: "#0a6b60" },
    face: ["hHhhHhhH", "HhhHhhHh", "hsshsshh", "ssssssss", "sewssewes".slice(0, 8), "fsfssfsf", "sssmmsss", "ssssssss"],
    chest: ["TttssttT", "TtcttctT", "ttcttctt", "tttttttt", "cccccccc", "cccccccc", "tttttttt", "tTttttTt", "tTzzzzTt", "tTzzzzTt", "tttttttt", "TTTTTTTT"],
  },
  // Black hair with a white streak, an orange jacket over a dark shirt.
  Ava: {
    hair: "#23202e", skin: "#c98f68", top: "#f07b2c", sleeve: "#f07b2c", cuff: "#2a2735", legs: "#5a4a7d", shoe: "#2a2735", long: true,
    ink: { h: "#23202e", H: "#3a3549", W: "#f3eefc", s: "#c98f68", w: "#ffffff", e: "#6a3bd1", m: "#8f4b3b", o: "#f07b2c", O: "#c95f18", d: "#2a2735", y: "#ffd35a" },
    face: ["hhhhWWhh", "hHhhWWhh", "hhssssWh", "hssssssh", "hewssweh", "hssssssh", "hssmmssh", "hhsssshh"],
    chest: ["OoddddoO", "OoddddoO", "ooddddoo", "oodyydoo", "ooddddoo", "ooddddoo", "ooddddoo", "OoddddoO", "OoddddoO", "ooddddoo", "OOOOOOOO", "dddddddd"],
  },
  // A grey beard, a red cap, a navy work shirt with braces.
  Rook: {
    hair: "#8d8a90", skin: "#e0ac85", top: "#2f4a86", sleeve: "#2f4a86", cuff: "#e0ac85", legs: "#6e5338", shoe: "#3a2c20",
    ink: { r: "#d8413c", R: "#a92c2c", g: "#8d8a90", G: "#aaa7ad", s: "#e0ac85", w: "#ffffff", e: "#2b3a55", m: "#7d4a3a", n: "#2f4a86", N: "#22376a", b: "#c98a3a" },
    face: ["rrrrrrrr", "rrrrrrrr", "RRRRRRRR", "ssssssss", "sewssewe".slice(0, 6) + "es", "gsssssss".slice(0, 7) + "g", "gggmmggg", "GgGggGgG"],
    chest: ["nbnnnnbn", "nbnnnnbn", "nbnnnnbn", "nbnnnnbn", "nbnnnnbn", "nbNNNNbn", "bbbbbbbb", "bbbbbbbb", "bbNbbNbb", "bbbbbbbb", "bbbbbbbb", "NNNNNNNN"],
  },
  // Pink bob, round glasses, a white jacket with a mint collar.
  Juno: {
    hair: "#ef5f9f", skin: "#8a5a3c", top: "#f2f0fa", sleeve: "#f2f0fa", cuff: "#5fd6b4", legs: "#23263a", shoe: "#ef5f9f", long: true,
    ink: { h: "#ef5f9f", H: "#ff86bb", s: "#8a5a3c", k: "#1c1822", w: "#ffffff", e: "#1c1822", m: "#5a2f28", j: "#f2f0fa", J: "#d5d0e6", g: "#5fd6b4" },
    face: ["hHhhhhHh", "hhhHHhhh", "hhhhhhhh", "hssssssh", "hkwkkwkh", "hsssssshh".slice(0, 8), "hssmmssh", "hsssssss".slice(0, 7) + "h"],
    chest: ["ggjssjgg", "jggjjggj", "jjggggjj", "jjjggjjj", "jjjJJjjj", "jjjJJjjj", "gggggggg", "jjjJJjjj", "jjjJJjjj", "jjjJJjjj", "jjjJJjjj", "JJJJJJJJ"],
  },
};
const grain = (hex: string, seed: number, by = 0.08) => {
  const r = dice(seed);
  return () => shade(hex, 1 - by + 2 * by * r());
};
export const faceOf = (name: Name, asleep = false) =>
  pixels(8, 8, (x, y) => {
    const own = CAST[name];
    const c = own.face[y][x];
    return asleep && "wek".includes(c) ? shade(own.skin, 0.62) : (own.ink[c] ?? own.skin);
  });

const material = (map: THREE.Texture) => new THREE.MeshStandardMaterial({ map, roughness: 0.82, envMapIntensity: 0.55 });
type Limb = { x?: number; y?: number; z?: number };
export type Pose = { armL?: Limb; armR?: Limb; legL?: number; legR?: number; head?: Limb; lean?: number; squash?: number; walk?: number };
export type Person = THREE.Group & { pose: (p: Pose) => void; who: Name; head: THREE.Group; sleep: (yes: boolean) => void };
// Two blocks high, on its feet, looking to the lens.
export const personOf = (name: Name): Person => {
  const own = CAST[name];
  const seed = name.charCodeAt(0);
  const it = new THREE.Group();
  const body = new THREE.Group();
  it.add(body);
  const plain = (w: number, h: number, ink: string, k: number) => sharp(pixels(w, h, grain(ink, seed + k)));
  const sleeve = (k: number) => {
    const [a, b, c] = [grain(own.sleeve, seed + k), grain(own.cuff, seed + k + 1), grain(own.skin, seed + k + 2, 0.04)];
    return sharp(pixels(4, 12, (_, y) => (y < 8 ? a() : y < 9 ? b() : c())));
  };
  const leg = (k: number) => {
    const [a, b] = [grain(own.legs, seed + k), grain(own.shoe, seed + k + 1, 0.05)];
    return sharp(pixels(4, 12, (_, y) => (y < 10 ? a() : b())));
  };
  // Right, left, top, bottom, front, back.
  const limb = ([x, y]: readonly [number, number], [w, h, d]: readonly [number, number, number], down: number, sides: THREE.Texture[]) => {
    const joint = new THREE.Group();
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w / 16, h / 16, d / 16), sides.map(material));
    mesh.position.y = down / 16;
    mesh.castShadow = mesh.receiveShadow = true;
    joint.position.set(x / 16, y / 16, 0);
    joint.add(mesh);
    body.add(joint);
    return joint;
  };
  const arm = () => [sleeve(3), sleeve(4), plain(4, 4, own.sleeve, 5), plain(4, 4, own.skin, 6), sleeve(7), sleeve(8)];
  const foot = () => [leg(9), leg(10), plain(4, 4, own.legs, 11), plain(4, 4, own.shoe, 12), leg(13), leg(14)];
  const armL = limb([-6, 23], [4, 12, 4], -5, arm());
  const armR = limb([6, 23], [4, 12, 4], -5, arm());
  const legL = limb([-2, 12], [3.96, 12, 3.96], -6, foot());
  const legR = limb([2, 12], [3.96, 12, 3.96], -6, foot());
  const chest = sharp(pixels(8, 12, (x, y) => own.ink[own.chest[y][x]] ?? own.top));
  limb([0, 24], [8, 12, 4], -6, [plain(4, 12, own.top, 15), plain(4, 12, own.top, 16), plain(8, 4, own.top, 17), plain(8, 4, own.legs, 18), chest, plain(8, 12, own.top, 19)]);
  const cap = own.ink.r ?? own.hair;
  const deep = own.long ? 7 : own.ink.r ? 3 : 4;
  const side = (k: number) => {
    const [a, b, g] = [grain(cap, seed + k, 0.12), grain(own.skin, seed + k + 1, 0.03), grain(own.hair, seed + k + 2, 0.1)];
    // x runs from the back of the head to the face.
    return sharp(pixels(8, 8, (x, y) => (y < deep || x < (own.long ? 5 : 3) ? (own.ink.r && y >= 3 ? g() : a()) : own.ink.g && own.ink.r && y > 5 ? g() : b())));
  };
  const [awake, asleep] = [sharp(faceOf(name)), sharp(faceOf(name, true))];
  const flipped = (t: THREE.Texture) => ((t.wrapS = THREE.RepeatWrapping), (t.repeat.x = -1), t);
  const head = limb([0, 24], [8, 8, 8], 4, [flipped(side(20)), side(23), plain(8, 8, cap, 26), plain(8, 8, own.skin, 27), awake, plain(8, 8, own.long || !own.ink.r ? own.hair : cap, 28)]);
  if (own.ink.r) {
    const peak = new THREE.Mesh(new THREE.BoxGeometry(8.4 / 16, 1 / 16, 3 / 16), material(plain(8, 3, own.ink.R, 29)));
    peak.position.set(0, 5.4 / 16, 5.4 / 16);
    peak.castShadow = true;
    head.add(peak);
  }
  it.userData.mark = [1, 4];
  const turn = (g: THREE.Group, { x = 0, y = 0, z = 0 }: Limb = {}) => g.rotation.set(x, y, z);
  const pose = ({ armL: a, armR: b, legL: l = 0, legR: r = 0, head: h, lean = 0, squash = 0, walk }: Pose) => {
    const s = walk === undefined ? 0 : Math.sin(walk);
    turn(armL, { x: s * 0.9 + (a?.x ?? 0), y: a?.y, z: -0.05 + (a?.z ?? 0) });
    turn(armR, { x: -s * 0.9 + (b?.x ?? 0), y: b?.y, z: 0.05 + (b?.z ?? 0) });
    legL.rotation.x = -s * 0.9 + l;
    legR.rotation.x = s * 0.9 + r;
    turn(head, h);
    body.rotation.x = lean;
    body.scale.set(1 + squash * 0.5, 1 - squash, 1 + squash * 0.5);
  };
  const front = ((head.children[0] as THREE.Mesh).material as THREE.MeshStandardMaterial[])[4];
  const sleep = (yes: boolean) => void (front.map = yes ? asleep : awake);
  pose({});
  return Object.assign(it, { pose, who: name, head, sleep });
};
