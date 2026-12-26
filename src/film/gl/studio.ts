import * as THREE from "three";
import { rendererOf } from "./engine";

// What shiny things reflect: a black room with a few long lamps, as on a product shoot. It stands around the camera and turns with it.
let room: THREE.Texture | null = null;
export const studio = () => {
  if (room) return room;
  const scene = new THREE.Scene();
  const lamp = (w: number, h: number, at: readonly [number, number, number], colour: string, power: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(colour).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(...at);
    m.lookAt(0, 0, 0);
    scene.add(m);
  };
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(30), new THREE.MeshBasicMaterial({ color: "#07060d", side: THREE.BackSide })));
  lamp(9, 1.5, [0, 10, 3], "#ffffff", 16);
  lamp(1.1, 12, [-9, 1, 4], "#e9fffb", 13);
  lamp(0.8, 12, [9, 2, 1.5], "#8fdcff", 8);
  lamp(5, 0.7, [3, -8, 5], "#6a35d8", 7);
  lamp(3.4, 3.4, [-4, 6, 9], "#ffffff", 1.3);
  const maker = new THREE.PMREMGenerator(rendererOf());
  room = maker.fromScene(scene, 0.012, 0.1, 100, { size: 512 }).texture;
  return room;
};

// Something that is lit by the studio alone. `rate` is how much of its own colour it gives off, so it never sinks into the dark.
export const glossy = (more: THREE.MeshPhysicalMaterialParameters, rate = 0) => {
  const m = new THREE.MeshPhysicalMaterial({ envMap: studio(), roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.06, ...more });
  const uniforms = { uOwn: { value: rate } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uOwn;")
      .replace("#include <lights_fragment_begin>", THREE.ShaderChunk.lights_fragment_begin.replace(/NUM_(DIR|POINT|SPOT|RECT_AREA|HEMI)_LIGHTS/g, "0"))
      .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += diffuseColor.rgb * uOwn;");
  };
  return Object.assign(m, { own: uniforms.uOwn });
};
// The lamps follow the camera, turned by `x`, `y` and `z`: turning them sends their light over the edges of a thing that stands still.
const turn = new THREE.Matrix4();
export const lampsTo = (m: THREE.MeshPhysicalMaterial, camera: THREE.Camera, x = 0, y = 0, z = 0) => {
  turn.makeRotationFromEuler(new THREE.Euler(x, y, z)).premultiply(new THREE.Matrix4().extractRotation(camera.matrixWorld));
  m.envMapRotation.setFromRotationMatrix(turn);
};
