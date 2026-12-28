import * as THREE from "three";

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
