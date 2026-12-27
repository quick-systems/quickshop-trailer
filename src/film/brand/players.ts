import * as THREE from "three";
import { asset } from "../core/asset";
import { textureOf } from "../gl/pictures";
import { mark, polished, type Look } from "./set";

// The players of the demo as figures of blocks, two blocks high, standing on their feet and looking to the lens.
// Steve wears his own pictures. The others wear the same ones in their own colours, under the face the store shows for them.
export type PlayerName = "Steve" | "Alex" | "Kai" | "Zuri";
type Wear = Record<"hair" | "skin" | "shirt" | "legs", string>;
const WEAR: Record<Exclude<PlayerName, "Steve">, Wear> = {
  Alex: { hair: "#e8923c", skin: "#efdabe", shirt: "#5c8a49", legs: "#6d4c35" },
  Kai: { hair: "#d3a046", skin: "#e8b78f", shirt: "#3a6ea8", legs: "#474b55" },
  Zuri: { hair: "#3f221f", skin: "#8a5836", shirt: "#c98a2d", legs: "#3f5068" },
};
// What a pixel of Steve is, and how bright that is on average.
const partOf = (r: number, g: number, b: number): readonly [keyof Wear, number] | null => (r >= b + 12 ? (r > 110 ? ["skin", 0.62] : ["hair", 0.16]) : b > r + 30 ? (g > r ? ["legs", 0.27] : ["shirt", 0.24]) : null);

const dressed = new Map<string, THREE.Texture>();
const clothOf = (name: PlayerName, piece: string): THREE.Texture => {
  const from = textureOf(piece);
  if (name === "Steve") return from;
  const key = `${name}|${piece}`;
  const known = dressed.get(key);
  if (known) return known;
  const image = from.image as HTMLImageElement;
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [image.width, image.height];
  const c = canvas.getContext("2d", { willReadFrequently: true })!;
  c.drawImage(image, 0, 0);
  const all = c.getImageData(0, 0, image.width, image.height);
  for (let i = 0; i < all.data.length; i += 4) {
    const [r, g, b] = [all.data[i], all.data[i + 1], all.data[i + 2]];
    const part = partOf(r, g, b);
    if (!part) continue;
    const [what, mean] = part;
    const light = Math.min(1.25, Math.max(0.72, (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 / mean));
    const wear = WEAR[name][what];
    for (let k = 0; k < 3; k++) all.data[i + k] = Math.min(255, parseInt(wear.slice(1 + 2 * k, 3 + 2 * k), 16) * light);
  }
  c.putImageData(all, 0, 0);
  const made = sharp(canvas);
  dressed.set(key, made);
  return made;
};
const sharp = (image: HTMLCanvasElement | HTMLImageElement) => {
  const t = new THREE.Texture(image);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = 16;
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
};
export const faceFile = (name: PlayerName) => asset(`/heads/${name}`);

// Right, left, top, bottom, front, back, like the sides of a box, and how much each gives off: the front most, so that the figure reads as a body without any lamp.
const SHARE = [0.5, 0.62, 0.95, 0.25, 0.86, 0.5];
export type Player = THREE.Group & { head: THREE.Group; armL: THREE.Group; armR: THREE.Group; legL: THREE.Group; legR: THREE.Group; light: (own: number, rim?: number) => void };
export const playerOf = (name: PlayerName, face?: HTMLImageElement): Player => {
  const looks: { look: Look; share: number }[] = [];
  const it = new THREE.Group();
  const limb = (x: number, y: number, [w, h, d]: readonly [number, number, number], down: number, sides: readonly (string | THREE.Texture)[]) => {
    const list = sides.map((side, i) => {
      const look = polished({ map: typeof side === "string" ? clothOf(name, side) : side, roughness: 0.85, clearcoat: 0, envMapIntensity: 0.5 }, SHARE[i], 0);
      looks.push({ look, share: SHARE[i] });
      return look;
    });
    const joint = new THREE.Group();
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w / 16, h / 16, d / 16), list);
    mesh.position.y = down / 16;
    joint.position.set(x / 16, y / 16, 0);
    joint.add(mesh);
    it.add(joint);
    return joint;
  };
  const arm = ["arm_side", "arm_side", "arm_top", "arm_top", "arm_front", "arm_front"];
  const leg = ["leg_side", "leg_side", "leg_side", "leg_side", "leg_front", "leg_front"];
  const armL = limb(-6, 22, [4, 12, 4], -4, arm);
  const armR = limb(6, 22, [4, 12, 4], -4, arm);
  const legL = limb(-2, 12, [3.98, 12, 3.98], -6, leg);
  const legR = limb(2, 12, [3.98, 12, 3.98], -6, leg);
  limb(0, 24, [8, 12, 4], -6, ["arm_top", "arm_top", "body_back", "leg_side", "body_front", "body_back"]);
  const head = limb(0, 24, [8, 8, 8], 4, ["head_side_r", "head_side", "head_top", "arm_top", face ? sharp(face) : "head_front", "head_back"]);
  mark(it, 1, 4);
  return Object.assign(it, { head, armL, armR, legL, legR, light: (own: number, rim = 0) => looks.forEach(({ look, share }) => ((look.own.value = share * own), (look.rim.value = rim))) });
};
