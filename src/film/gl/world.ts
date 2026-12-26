import * as THREE from "three";
import { FOCAL } from "../kit/camera";
import { coinMesh } from "./coin";
import type { Shot } from "./engine";
import { gemMesh } from "./gem";
import { FEET, FLOOR, isleModel } from "./isle";

// The two sets every film is shot on: the island with the player, and an empty bench for one thing in front of the page.
const near = 0.05;
const cameraOf = () => new THREE.PerspectiveCamera(50, 1, near, 260);
const once = <T,>(make: () => T) => {
  let it: T | null = null;
  return () => (it ??= make());
};

const CORNERS = [-4.6, 4.6].flatMap((x) => [-4.6, 4.6].map((z) => new THREE.Vector3(x, 1, z)));
const box = (o: THREE.Object3D) => {
  if (!o.visible) return [];
  const s = o.scale.x;
  return [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5], [0, 0]].map(([x, y]) => new THREE.Vector3(x, y, 0).multiplyScalar(s).applyQuaternion(o.quaternion).add(o.position));
};

export const world = once(() => {
  const scene = new THREE.Scene();
  const camera = cameraOf();
  const isle = isleModel();
  const gem = gemMesh();
  const coin = coinMesh();
  scene.add(isle.root, gem, coin, isle.lamp, isle.back, isle.cold, isle.sky, isle.flash);
  const shot: Shot = {
    scene,
    camera,
    lamp: isle.lamp,
    floor: FLOOR,
    swell: () => ({ at: FEET, ring: isle.ring.uRing.value, power: isle.ring.uPower.value, tint: isle.ring.uTint.value }),
    pose: () => ({ focus: 1, aperture: 0 }),
    marks: () => [...(isle.root.visible ? [...CORNERS, FEET, FEET.clone().add(new THREE.Vector3(0, 2, 0))] : []), ...box(gem), ...box(coin)],
  };
  return { shot, scene, camera, isle, gem, coin };
});
export type WorldSet = ReturnType<typeof world>;

export const bench = once(() => {
  const scene = new THREE.Scene();
  const camera = cameraOf();
  const gem = gemMesh();
  const coin = coinMesh();
  scene.add(gem, coin);
  const shot: Shot = { scene, camera, pose: () => ({ focus: 1, aperture: 0 }), marks: () => [...box(gem), ...box(coin)] };
  return { shot, scene, camera, gem, coin };
});
export type BenchSet = ReturnType<typeof bench>;

// The camera turns around a point: `yaw` 0 looks at the player's face, `pitch` 90 straight down. `x` and `y` say where that point is on the frame, in px from its middle.
export type Orbit = { at: THREE.Vector3; dist: number; yaw: number; pitch: number; roll?: number; x: number; y: number };
const rad = Math.PI / 180;
export const aim = (camera: THREE.PerspectiveCamera, { at, dist, yaw, pitch, roll = 0 }: Orbit) => {
  const [a, p] = [yaw * rad, pitch * rad];
  camera.position.set(at.x + dist * Math.sin(a) * Math.cos(p), at.y + dist * Math.sin(p), at.z + dist * Math.cos(a) * Math.cos(p));
  // The upper edge of the picture is where the camera's own turn leads, so looking straight down is no special case.
  camera.up.set(-Math.sin(a) * Math.sin(p), Math.cos(p), -Math.cos(a) * Math.sin(p));
  camera.lookAt(at);
  camera.rotateZ(roll * rad);
  camera.up.set(0, 1, 0).applyQuaternion(camera.quaternion);
  camera.updateMatrixWorld();
};
const eye = cameraOf();
// Where a point of the world is on the frame, and how many px a unit is there.
export const seen = (orbit: Orbit, p: THREE.Vector3, W: number, H: number) => {
  aim(eye, orbit);
  const v = p.clone().applyMatrix4(eye.matrixWorldInverse);
  const k = FOCAL / Math.max(0.01, -v.z);
  return { x: W / 2 + orbit.x + v.x * k, y: H / 2 + orbit.y - v.y * k, k };
};

// Holds a thing in front of the lens as if it were part of the page: its middle and its height in px of the frame.
export type Held = { x: number; y: number; size: number; depth?: number; rx?: number; ry?: number; rz?: number };
export const placeOf = (camera: THREE.PerspectiveCamera, orbit: Pick<Orbit, "x" | "y"> | null, W: number, H: number, { x, y, size, depth = 6, rx = 0, ry = 0, rz = 0 }: Held) => ({
  position: new THREE.Vector3(((x - W / 2 - (orbit?.x ?? 0)) * depth) / FOCAL, (-(y - H / 2 - (orbit?.y ?? 0)) * depth) / FOCAL, -depth).applyMatrix4(camera.matrixWorld),
  quaternion: camera.quaternion.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(rx * rad, ry * rad, rz * rad))),
  scale: (size * depth) / FOCAL,
});
export const put = (o: THREE.Object3D, p: { position: THREE.Vector3; quaternion: THREE.Quaternion; scale: number }) => {
  o.position.copy(p.position);
  o.quaternion.copy(p.quaternion);
  o.scale.setScalar(p.scale);
};
export { FEET };
