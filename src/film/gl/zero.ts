import * as THREE from "three";
import { mergeGeometries, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import type { Shot } from "./engine";
import { glossy } from "./studio";

// "$0" as a block of glass, one unit from its foot to its top, with light that travels through it.
// The outlines are those of the headline type, in thousandths of its size.
const DOLLAR = "M304 -90V800H388V-90ZM355 -10Q262 -10 196 21Q129 51 93 107Q56 162 51 237L221 246Q227 208 243 182Q259 155 287 141Q315 128 357 128Q390 128 413 135Q436 143 449 159Q461 175 461 198Q461 220 451 236Q440 253 410 266Q380 279 321 291Q229 312 172 337Q116 363 90 403Q64 443 64 504Q64 568 96 616Q128 664 189 691Q250 717 335 717Q424 717 486 687Q547 656 581 602Q615 548 622 477L453 470Q450 504 435 529Q420 554 394 567Q369 581 333 581Q287 581 261 561Q236 541 236 510Q236 486 247 470Q259 454 288 443Q317 432 367 422Q467 403 525 373Q583 343 608 301Q632 260 632 206Q632 140 599 91Q565 43 503 16Q441 -10 355 -10Z";
const NOUGHT = "M352 -16Q256 -16 186 29Q117 73 79 156Q42 239 42 354Q42 469 80 552Q117 636 187 681Q256 726 352 726Q448 726 517 681Q586 636 623 552Q661 469 661 354Q661 240 624 157Q586 74 517 29Q448 -16 352 -16ZM352 126Q415 126 449 183Q482 239 482 354Q482 431 467 482Q452 533 424 558Q395 584 352 584Q309 584 280 558Q251 533 236 482Q221 431 221 354Q221 239 254 183Q288 126 352 126Z";
const HIGH = 726;

const contours = (d: string) => {
  const list: THREE.Path[] = [];
  let [x, y] = [0, 0];
  for (const [, op, rest] of d.matchAll(/([MVHLQZ])([^MVHLQZ]*)/g)) {
    const v = rest.trim().split(/\s+/).map(Number);
    const path = list[list.length - 1];
    if (op === "M") {
      list.push(new THREE.Path());
      list[list.length - 1].moveTo(...([x, y] = [v[0], v[1]]));
    } else if (op === "V") path.lineTo(x, (y = v[0]));
    else if (op === "H") path.lineTo((x = v[0]), y);
    else if (op === "L") path.lineTo(...([x, y] = [v[0], v[1]]));
    else if (op === "Q") {
      path.quadraticCurveTo(v[0], v[1], v[2], v[3]);
      [x, y] = [v[2], v[3]];
    } else path.closePath();
  }
  return list;
};
const solid = (outline: THREE.Path, hole?: THREE.Path) => {
  const s = new THREE.Shape(outline.getPoints(26));
  if (hole) s.holes.push(new THREE.Path(hole.getPoints(26)));
  return new THREE.ExtrudeGeometry(s, { depth: 150, bevelEnabled: true, bevelSize: 17, bevelOffset: -13, bevelThickness: 26, bevelSegments: 7, curveSegments: 1 });
};

const make = () => {
  const [stem, curve] = contours(DOLLAR);
  const [outer, inner] = contours(NOUGHT);
  const flat = mergeGeometries([solid(stem), solid(curve), solid(outer, inner).translate(665, 0, 0)])!;
  const geometry = toCreasedNormals(flat.deleteAttribute("uv"), 0.55);
  geometry.translate(-(51 + 665 + 661) / 2, -HIGH / 2, -75).scale(1 / HIGH, 1 / HIGH, 1 / HIGH);
  const run = { uBand: { value: -2 }, uRun: { value: 0 } };
  const glass = (side: THREE.Side) => {
    const m = glossy({ color: "#1a0b38", roughness: 0.1, clearcoatRoughness: 0.03, ior: 1.5, envMapIntensity: side === THREE.BackSide ? 0.5 : 1.15, side, transparent: side === THREE.BackSide, blending: side === THREE.BackSide ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: side !== THREE.BackSide }, 0.12);
    const base = m.onBeforeCompile;
    m.onBeforeCompile = (s, r) => {
      base(s, r);
      Object.assign(s.uniforms, run);
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vOwn; varying vec3 vCut;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvOwn = position; vCut = normal;");
      // What is seen through the front is the room bent by the glass, each colour by a little more than the last, and the light on its way through it.
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vOwn; varying vec3 vCut; uniform float uBand; uniform float uRun;")
        .replace("#include <opaque_fragment>", `
          vec3 toEye = normalize(vViewPosition);
          vec3 bent = vec3(0.0);
          for (int i = 0; i < 3; i++) {
            float n = 0.60 + 0.045 * float(i);
            vec3 way = refract(-toEye, normal, n);
            way = normalize(way + 0.55 * vec3(normal.xy, 0.0));
            vec3 seen = textureLod(envMap, envMapRotation * transformDirectionByInverseViewMatrix(way, viewMatrix), roughnessToMip(0.16)).rgb;
            bent += i == 0 ? vec3(seen.r, 0.0, 0.0) : i == 1 ? vec3(0.0, seen.g, 0.0) : vec3(0.0, 0.0, seen.b);
          }
          vec3 cut = abs(normalize(vCut));
          float rim = 1.0 - smoothstep(0.55, 0.985, cut.z);
          float turned = pow(1.0 - clamp(dot(normal, toEye), 0.0, 1.0), 2.2);
          float d = vOwn.x * 0.86 + vOwn.y * 0.42 - vOwn.z * 0.9 - uBand;
          float core = exp(-d * d * 60.0);
          float wide = exp(-d * d * 7.0);
          vec3 tint = mix(vec3(0.34, 0.12, 0.86), vec3(0.72, 0.55, 1.0), clamp(vOwn.y + 0.5, 0.0, 1.0));
          outgoingLight += bent * bent * tint * 0.5 + bent * tint * 0.5 + tint * (0.035 + 0.5 * turned * turned) + mix(tint, vec3(1.0), 0.35) * rim * rim * 0.62;
          outgoingLight += uRun * (vec3(1.0, 0.93, 1.0) * core * (0.42 + 1.9 * rim) + vec3(0.62, 0.34, 1.0) * wide * (0.34 + 0.7 * rim));
          ${side === THREE.BackSide ? "outgoingLight *= 0.42;" : ""}
          #include <opaque_fragment>`);
    };
    return m;
  };
  const [front, back] = [glass(THREE.FrontSide), glass(THREE.BackSide)];
  const body = new THREE.Mesh(geometry, front);
  const inside = new THREE.Mesh(geometry, back);
  // The far side is drawn over the near one with a share of its light, which is what makes it look hollow.
  inside.renderOrder = 2;
  back.depthTest = false;
  const root = new THREE.Group();
  root.add(body, inside);
  const scene = new THREE.Scene();
  scene.add(root);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 90);
  const shot: Shot = { scene, camera, floor: -0.62, gloss: 0.17, pose: () => ({ focus: 1, aperture: 0 }), marks: () => [[-0.95, -0.5], [0.95, -0.5], [0.95, 0.5], [-0.95, 0.5]].flatMap(([x, y]) => [0.12, -0.12].map((z) => new THREE.Vector3(x, y, z).applyMatrix4(root.matrixWorld))) };
  return { shot, camera, root, looks: [front, back], run };
};
let it: ReturnType<typeof make> | null = null;
export const zero = () => (it ??= make());
