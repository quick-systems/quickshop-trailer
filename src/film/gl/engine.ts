import * as THREE from "three";

// The distance of the lens in px of the frame: something that far away is drawn at its own size.
export const FOCAL = 1700;

// Draws a scene the way a real camera would: a frame is the mean of many samples, each at another moment of the open shutter,
// through another point of the lens and with the lamp a little to the side. That gives motion blur, depth of field, soft shadows and smooth edges at once.
export type Shot = {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  // Puts everything in its place at a moment, in frames.
  pose: (t: number) => Lensing;
  // Points of the scene whose speed on the frame decides how many samples a frame needs.
  marks: () => (THREE.Vector3 | null)[];
  // A dark floor that gives the scene back, at this height, and how much of it.
  floor?: number;
  gloss?: number;
  // How high above the floor a thing may be to be seen in it. Below that it fades out, and the floor is satin instead of a mirror.
  satin?: number;
  // Where the floor is at its brightest; it fades out around that point.
  middle?: THREE.Vector3;
  // A wave that runs over it: how far it is from `at`, and how strong.
  swell?: () => { at: THREE.Vector3; ring: number; power: number; tint: THREE.Color };
  lamp?: THREE.DirectionalLight;
};
export type Lensing = {
  // Distance that is sharp, and the radius of the lens in the same units.
  focus: number;
  aperture: number;
  // Where the middle of the lens points on the frame, in px from the middle.
  x?: number;
  y?: number;
  bloom?: number;
  // The whole frame flies past, faster than any mark on it can tell.
  rush?: boolean;
};

export const FOV = (H: number) => (2 * Math.atan(H / 2 / FOCAL) * 180) / Math.PI;

const quad = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>, more: Partial<THREE.ShaderMaterialParameters> = {}) =>
  new THREE.ShaderMaterial({ vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader, uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending, ...more });

const LEVELS = 6;
const build = (W: number, H: number) => {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.localClippingEnabled = true;
  renderer.autoClear = false;
  const target = (w: number, h: number, type: THREE.TextureDataType, depthBuffer = false) => new THREE.WebGLRenderTarget(w, h, { type, depthBuffer, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, generateMipmaps: false });
  const deep = renderer.getContext().getExtension("EXT_float_blend") ? THREE.FloatType : THREE.HalfFloatType;
  renderer.getContext().getExtension("OES_texture_float_linear");
  const shot = target(W, H, THREE.HalfFloatType, true);
  const mirror = target(W >> 1, H >> 1, THREE.HalfFloatType, true);
  mirror.depthTexture = new THREE.DepthTexture(W >> 1, H >> 1, THREE.UnsignedIntType);
  const sum = target(W, H, deep);
  const down = Array.from({ length: LEVELS }, (_, i) => target(Math.max(2, W >> (i + 1)), Math.max(2, H >> (i + 1)), THREE.HalfFloatType));
  const up = Array.from({ length: LEVELS - 1 }, (_, i) => target(Math.max(2, W >> (i + 1)), Math.max(2, H >> (i + 1)), THREE.HalfFloatType));
  const add = quad("uniform sampler2D map; uniform float part; varying vec2 vUv; void main(){ gl_FragColor = min(texture2D(map, vUv), vec4(24.0)) * part; }", { map: { value: null }, part: { value: 1 } }, { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor });
  const shrink = quad(
    `uniform sampler2D map; uniform vec2 px; uniform float knee; varying vec2 vUv;
    vec3 t(vec2 o){ vec3 c = texture2D(map, vUv + o * px).rgb; float m = max(c.r, max(c.g, c.b)); return c * (knee > 0.0 ? smoothstep(knee, knee + 0.9, m) : 1.0); }
    void main(){ gl_FragColor = vec4(t(vec2(0.0)) * 0.25 + (t(vec2(1.0)) + t(vec2(-1.0)) + t(vec2(1.0,-1.0)) + t(vec2(-1.0,1.0))) * 0.125 + (t(vec2(2.0,0.0)) + t(vec2(-2.0,0.0)) + t(vec2(0.0,2.0)) + t(vec2(0.0,-2.0))) * 0.0625, 1.0); }`,
    { map: { value: null }, px: { value: new THREE.Vector2() }, knee: { value: 0 } },
  );
  const grow = quad(
    `uniform sampler2D map; uniform sampler2D low; uniform vec2 px; varying vec2 vUv;
    vec3 t(vec2 o){ return texture2D(low, vUv + o * px).rgb; }
    void main(){ vec3 b = t(vec2(0.0)) * 0.25 + (t(vec2(1.0,0.0)) + t(vec2(-1.0,0.0)) + t(vec2(0.0,1.0)) + t(vec2(0.0,-1.0))) * 0.125 + (t(vec2(1.0)) + t(vec2(-1.0)) + t(vec2(1.0,-1.0)) + t(vec2(-1.0,1.0))) * 0.0625; gl_FragColor = vec4(texture2D(map, vUv).rgb + b, 1.0); }`,
    { map: { value: null }, low: { value: null }, px: { value: new THREE.Vector2() } },
  );
  // Colours stay as they are up to a bright white and roll off above it. A little noise keeps dark gradients from banding.
  const print = quad(
    `uniform sampler2D map; uniform sampler2D glow; uniform float bloom; uniform float seed; varying vec2 vUv;
    vec3 roll(vec3 c){ vec3 o = max(c - 0.8, 0.0) / 0.2; return min(c, 0.8) + 0.2 * (1.0 - exp(-o)); }
    vec3 enc(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-5)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
    float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    void main(){
      vec4 s = texture2D(map, vUv);
      vec3 c = roll(s.rgb + texture2D(glow, vUv).rgb * bloom);
      float a = clamp(max(s.a, max(c.r, max(c.g, c.b))), 0.0, 1.0);
      vec3 o = a > 0.0005 ? enc(c / a) * a : vec3(0.0);
      float n = (hash(gl_FragCoord.xy + seed) + hash(gl_FragCoord.xy + seed + 57.3) - 1.0) / 255.0;
      gl_FragColor = vec4(clamp(o + n * step(0.002, a), 0.0, a), a);
    }`,
    { map: { value: null }, glow: { value: null }, bloom: { value: 0.1 }, seed: { value: 0 } },
  );
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), add);
  screen.frustumCulled = false;
  const flat = new THREE.Camera();
  const pass = (material: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) => {
    screen.material = material;
    renderer.setRenderTarget(to);
    renderer.render(screen, flat);
  };
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(90, 90).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      uniforms: { map: { value: mirror.texture }, deep: { value: mirror.depthTexture }, matrix: { value: new THREE.Matrix4() }, back: { value: new THREE.Matrix4() }, satin: { value: 0 }, turn: { value: 0 }, shake: { value: new THREE.Vector2() }, strength: { value: 0.6 }, middle: { value: new THREE.Vector3() }, at: { value: new THREE.Vector3() }, ring: { value: 0 }, power: { value: 0 }, tint: { value: new THREE.Color() } },
      vertexShader: "uniform mat4 matrix; varying vec4 vAt; varying vec3 vWorld; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; vAt = matrix * w; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: `uniform sampler2D map; uniform sampler2D deep; uniform mat4 back; uniform float satin; uniform float turn; uniform vec2 shake; uniform float strength; uniform vec3 middle; uniform vec3 at; uniform float ring; uniform float power; uniform vec3 tint; varying vec4 vAt; varying vec3 vWorld;
      vec4 soft(vec2 uv){
        // Many looks around the point, wider the higher the thing is, each worth less with its height.
        vec4 sum = vec4(0.0); float a = turn + 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
        for (int i = 0; i < 14; i++) {
          float r = sqrt((float(i) + 0.5) / 14.0);
          vec2 p = uv + r * vec2(cos(a), sin(a)) * vec2(0.021, 0.016);
          a += 2.39996;
          vec4 w = back * vec4(vec3(p, texture2D(deep, p).x) * 2.0 - 1.0, 1.0);
          float up = w.y / w.w - vWorld.y;
          float k = 1.0 - clamp(up / satin, 0.0, 1.0);
          sum += min(texture2D(map, p), vec4(1.4)) * k * k * step(-0.02, up);
        }
        return sum / 14.0;
      }
      void main(){
        vec2 way = vWorld.xz - at.xz; float r = length(way); float d = r - ring;
        float crest = exp(-d * d * 3.0) * power;
        vec2 uv = vAt.xy / vAt.w + shake * (0.5 + 0.16 * length(vWorld.xz)) + (way / max(r, 0.01)) * sin(d * 7.0) * exp(-d * d * 0.5) * power * 0.012;
        vec4 c = satin > 0.0 ? soft(vAt.xy / vAt.w) : texture2D(map, uv);
        float k = strength * (1.0 - smoothstep(4.0, 17.0, length(vWorld.xz - middle.xz)));
        vec3 light = tint * crest * 0.5 * (1.0 - smoothstep(6.0, 15.0, r));
        gl_FragColor = vec4(c.rgb * k + light, c.a * k);
      }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
    }),
  );
  ground.name = "ground";
  return { renderer, W, H, shot, mirror, sum, down, up, add, shrink, grow, print, pass, ground, twin: new THREE.PerspectiveCamera() };
};
type Engine = ReturnType<typeof build>;
let engine: Engine | null = null;
const engineOf = (W: number, H: number): Engine => {
  if (!engine || engine.W !== W || engine.H !== H) {
    engine?.renderer.dispose();
    engine = build(W, H);
  }
  return engine;
};
// Shared by everything that needs the graphics card before a frame is drawn.
export const rendererOf = () => engine?.renderer ?? engineOf(1080, 1920).renderer;

const frac = (v: number) => v - Math.floor(v);
const X = new THREE.Vector3();
const Y = new THREE.Vector3();
const Z = new THREE.Vector3();

const speed = (shot: Shot, t: number, span: number, W: number, H: number) => {
  const at = (time: number) => {
    const { x = 0, y = 0 } = shot.pose(time);
    shot.camera.updateMatrixWorld();
    shot.camera.updateProjectionMatrix();
    shot.scene.updateMatrixWorld();
    return shot.marks().map((m) => {
      if (!m) return null;
      const front = m.clone().applyMatrix4(shot.camera.matrixWorldInverse).z < -0.05;
      const p = m.clone().project(shot.camera);
      return { x: (p.x * W) / 2 + x, y: (-p.y * H) / 2 + y, front };
    });
  };
  const [a, b] = [at(t), at(t + span)];
  type At = { x: number; y: number; front: boolean };
  const on = (p: At) => p.front && Math.abs(p.x) < W * 0.62 && Math.abs(p.y) < H * 0.62;
  return a.reduce((v, p, i) => {
    const q = b[i];
    return p && q && (on(p) || on(q)) ? Math.max(v, Math.hypot(p.x - q.x, p.y - q.y)) : v;
  }, 0);
};

export const develop = (shot: Shot, { W, H, t, span, least, most }: { W: number; H: number; t: number; span: number; least: number; most: number }) => {
  const e = engineOf(W, H);
  const { renderer, twin } = e;
  const { scene, camera, lamp } = shot;
  camera.fov = FOV(H);
  camera.aspect = W / H;
  const n = Math.round(shot.pose(t).rush || shot.pose(t + span).rush ? most : Math.min(most, Math.max(least, speed(shot, t, span, W, H) / 2)));
  // Every moment of a frame starts its pattern somewhere else, so together they fill the lens evenly.
  const seed = frac(Math.sin(t * 127.1) * 43758.5453);
  const home = lamp?.position.clone();
  renderer.setRenderTarget(e.sum);
  renderer.clear();
  let bloom = 0.1;
  for (let i = 0; i < n; i++) {
    const lens = shot.pose(t + ((i + 0.5) / n) * span);
    bloom = lens.bloom ?? 0.1;
    camera.updateMatrixWorld();
    const [u, v] = [frac(seed + (i + 0.5) * 0.7548776662), frac(seed * 1.7 + (i + 0.5) * 0.5698402909)];
    const [a, b] = [frac(seed * 2.3 + (i + 0.5) * 0.8191725134), frac(seed * 3.1 + (i + 0.5) * 0.6710436067)];
    if (lens.aperture > 0) {
      camera.matrixWorld.extractBasis(X, Y, Z);
      const r = lens.aperture * Math.sqrt(u);
      const eye = camera.position.clone();
      const aim = eye.clone().addScaledVector(Z, -lens.focus);
      const roll = camera.up.clone();
      camera.position.addScaledVector(X, r * Math.cos(v * 2 * Math.PI)).addScaledVector(Y, r * Math.sin(v * 2 * Math.PI));
      camera.up.copy(Y);
      camera.lookAt(aim);
      camera.up.copy(roll);
      camera.updateMatrixWorld();
    }
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[8] -= (2 * ((lens.x ?? 0) + a - 0.5)) / W;
    camera.projectionMatrix.elements[9] += (2 * ((lens.y ?? 0) + b - 0.5)) / H;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    if (lamp && home) lamp.position.set(home.x + (u - 0.5) * 2.2, home.y + (a - 0.5) * 1.2, home.z + (v - 0.5) * 2.2);
    if (shot.floor !== undefined) {
      const h = shot.floor;
      camera.matrixWorld.extractBasis(X, Y, Z);
      twin.position.setFromMatrixPosition(camera.matrixWorld);
      const aim = twin.position.clone().sub(Z);
      twin.position.y = 2 * h - twin.position.y;
      aim.y = 2 * h - aim.y;
      twin.up.set(Y.x, -Y.y, Y.z);
      twin.lookAt(aim);
      twin.updateMatrixWorld();
      twin.projectionMatrix.copy(camera.projectionMatrix);
      // Seen from below the floor the picture is turned over from left to right.
      twin.projectionMatrix.elements[8] *= -1;
      twin.projectionMatrixInverse.copy(twin.projectionMatrix).invert();
      const m = e.ground.material.uniforms.matrix.value as THREE.Matrix4;
      m.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(twin.projectionMatrix).multiply(twin.matrixWorldInverse);
      (e.ground.material.uniforms.shake.value as THREE.Vector2).set((u - 0.5) * 0.012, (b - 0.5) * 0.02);
      e.ground.material.uniforms.strength.value = shot.gloss ?? 0.6;
      e.ground.material.uniforms.satin.value = shot.satin ?? 0;
      e.ground.material.uniforms.turn.value = v * 6.2832;
      (e.ground.material.uniforms.back.value as THREE.Matrix4).multiplyMatrices(twin.projectionMatrix, twin.matrixWorldInverse).invert();
      e.ground.material.uniforms.power.value = 0;
      (e.ground.material.uniforms.middle.value as THREE.Vector3).set(shot.middle?.x ?? 0, 0, shot.middle?.z ?? 0);
      const swell = shot.swell?.();
      if (swell) {
        const g = e.ground.material.uniforms;
        (g.at.value as THREE.Vector3).copy(swell.at);
        (g.tint.value as THREE.Color).copy(swell.tint);
        g.ring.value = swell.ring;
        g.power.value = swell.power;
      }
      e.ground.position.y = h;
      scene.remove(e.ground);
      renderer.setRenderTarget(e.mirror);
      renderer.clear();
      renderer.render(scene, twin);
      scene.add(e.ground);
    }
    renderer.setRenderTarget(e.shot);
    renderer.clear();
    renderer.render(scene, camera);
    if (shot.floor !== undefined) scene.remove(e.ground);
    e.add.uniforms.map.value = e.shot.texture;
    e.add.uniforms.part.value = 1 / n;
    e.pass(e.add, e.sum);
  }
  if (lamp && home) lamp.position.copy(home);
  let from: THREE.WebGLRenderTarget = e.sum;
  e.down.forEach((to, i) => {
    e.shrink.uniforms.map.value = from.texture;
    e.shrink.uniforms.px.value.set(1 / from.width, 1 / from.height);
    e.shrink.uniforms.knee.value = i ? 0 : 0.62;
    e.pass(e.shrink, to);
    from = to;
  });
  for (let i = LEVELS - 2; i >= 0; i--) {
    e.grow.uniforms.map.value = e.down[i].texture;
    e.grow.uniforms.low.value = from.texture;
    e.grow.uniforms.px.value.set(1 / from.width, 1 / from.height);
    e.pass(e.grow, e.up[i]);
    from = e.up[i];
  }
  e.print.uniforms.map.value = e.sum.texture;
  e.print.uniforms.glow.value = from.texture;
  e.print.uniforms.bloom.value = bloom;
  e.print.uniforms.seed.value = Math.floor(seed * 997);
  renderer.setRenderTarget(null);
  renderer.clear();
  e.pass(e.print, null);
  return renderer.domElement;
};
