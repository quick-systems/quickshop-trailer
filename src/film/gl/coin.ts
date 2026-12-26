import * as THREE from "three";
import { glossy } from "./studio";

// The green check of a paid order as a solid thing, one unit in radius. It is the wave that runs over the frame as well: the same disc, larger than the frame.
export const COIN_DEPTH = 0.13;
export const coinMesh = () => {
  const b = 0.045;
  const d = COIN_DEPTH / 2;
  const side: THREE.Vector2[] = [new THREE.Vector2(0, -d)];
  for (let i = 0; i <= 8; i++) side.push(new THREE.Vector2(1 - b + b * Math.sin((i / 8) * (Math.PI / 2)), -d + b - b * Math.cos((i / 8) * (Math.PI / 2))));
  for (let i = 0; i <= 8; i++) side.push(new THREE.Vector2(1 - b + b * Math.cos((i / 8) * (Math.PI / 2)), d - b + b * Math.sin((i / 8) * (Math.PI / 2))));
  side.push(new THREE.Vector2(0, d));
  const face = glossy({ color: "#34d399", roughness: 0.34, clearcoatRoughness: 0.1, envMapIntensity: 0.9, clearcoat: 0.45, specularColor: new THREE.Color("#8dffd2"), specularIntensity: 1 }, 0.46);
  // Rings that run out from where the button was, and a front that is brighter than what it leaves behind. `uGlint` is where a band of light stands on it.
  const wave = { uRipple: { value: 0 }, uPhase: { value: 0 }, uDeep: { value: 0 }, uGlint: { value: -9 } };
  const base = face.onBeforeCompile;
  face.onBeforeCompile = (s, r) => {
    base(s, r);
    Object.assign(s.uniforms, wave);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vOwn;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvOwn = position;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vOwn; uniform float uRipple; uniform float uPhase; uniform float uDeep; uniform float uGlint;")
      .replace("#include <color_fragment>", "#include <color_fragment>\nfloat out0 = length(vOwn.xy); diffuseColor.rgb *= mix(1.0, mix(0.1, 0.6, smoothstep(0.3, 1.0, out0) * smoothstep(0.3, 1.0, out0)), uDeep); diffuseColor.rgb *= mix(1.0, mix(0.72, 1.14, smoothstep(-0.95, 0.95, dot(vOwn.xy, vec2(-0.5, 0.86)))) * (1.0 - 0.16 * smoothstep(0.02, 0.0, abs(out0 - 0.87))), 1.0 - uDeep);")
      .replace("totalEmissiveRadiance += diffuseColor.rgb * uOwn;", "totalEmissiveRadiance += diffuseColor.rgb * uOwn;\nfloat gl0 = (dot(vOwn.xy, vec2(0.93, 0.36)) - uGlint) * 4.5; totalEmissiveRadiance += vec3(0.62, 1.0, 0.86) * exp(-gl0 * gl0) * 0.42;")
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nfloat rr = length(vOwn.xy); vec2 rd = rr > 0.001 ? vOwn.xy / rr : vec2(0.0); float wv = cos(rr * 34.0 - uPhase) * uRipple * smoothstep(0.02, 0.2, rr) * (1.0 - smoothstep(0.3, 0.52, rr)); normal = normalize(normal + vec3(rd, 0.0) * wv);")
      .replace("#include <clearcoat_normal_fragment_maps>", "clearcoatNormal = normal;");
  };
  const disc = new THREE.Mesh(new THREE.LatheGeometry(side, 160).rotateX(Math.PI / 2), face);

  // Two strokes with round ends, seen from the front; a plane that moves from left to right draws them.
  const stroke = 0.082;
  const p = [new THREE.Vector2(-0.4, 0.0), new THREE.Vector2(-0.12, -0.285), new THREE.Vector2(0.43, 0.32)];
  const outline = (() => {
    const s = new THREE.Shape();
    const n = (a: THREE.Vector2, c: THREE.Vector2) => new THREE.Vector2(a.y - c.y, c.x - a.x).normalize().multiplyScalar(stroke);
    const [u, v] = [n(p[0], p[1]), n(p[1], p[2])];
    const angle = (w: THREE.Vector2) => Math.atan2(w.y, w.x);
    const m = u.clone().add(v).normalize();
    const inner = p[1].clone().addScaledVector(m, stroke / m.dot(u.clone().normalize()));
    s.moveTo(p[0].x + u.x, p[0].y + u.y);
    s.lineTo(inner.x, inner.y);
    s.lineTo(p[2].x + v.x, p[2].y + v.y);
    s.absarc(p[2].x, p[2].y, stroke, angle(v), angle(v) - Math.PI, true);
    s.lineTo(p[1].x - v.x, p[1].y - v.y);
    s.absarc(p[1].x, p[1].y, stroke, angle(v) - Math.PI, angle(u) - Math.PI, true);
    s.lineTo(p[0].x - u.x, p[0].y - u.y);
    s.absarc(p[0].x, p[0].y, stroke, angle(u) - Math.PI, angle(u) - 2 * Math.PI, true);
    return s;
  })();
  const cut = new THREE.Plane();
  const ink = glossy({ color: "#032318", roughness: 0.35, envMapIntensity: 0.2, clippingPlanes: [cut] }, 0.7);
  const tick = new THREE.Mesh(new THREE.ExtrudeGeometry(outline, { depth: 0.03, bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.016, bevelSegments: 4, curveSegments: 20 }).translate(0, 0, d - 0.01), ink);
  const root = new THREE.Group();
  root.add(disc, tick);
  // `n` 0 to 1 draws the check.
  const draw = (n: number) => {
    tick.visible = n > 0.001;
    root.updateWorldMatrix(true, false);
    cut.set(new THREE.Vector3(-1, 0, 0), -0.52 + 1.08 * n).applyMatrix4(root.matrixWorld);
  };
  return Object.assign(root, { face, ink, wave, draw });
};
export type Coin = ReturnType<typeof coinMesh>;
