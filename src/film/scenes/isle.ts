import { pick, type Layout } from "../core/layout";
import type { IslandPose } from "../kit/stage";
import { anchorsOf } from "../island/view";
import { MEADOW } from "../island/voxel";

// Where the server stands: one island for every film. The turn is the only thing that changes.
export const YAW = -38;
export const isleOf = (L: Layout): IslandPose => ({ ...pick(L, { x: 352, y: 150, size: 1.8 }, { x: -35, y: 300, size: 1.72 }), z: 0, yaw: YAW, pitch: 15 });
export const TAG = [104, 104] as const;

// The player's feet and head on the island, in the world.
export const steveOf = (at: IslandPose) => {
  const { feet, head } = anchorsOf({ x: 0, y: 0, s: at.size, yaw: at.yaw, pitch: at.pitch }, MEADOW);
  return { feet: { x: at.x + feet.x, y: at.y + feet.y, z: at.z }, head: { x: at.x + head.x, y: at.y + head.y, z: at.z } };
};
// The name over his head as a rectangle of the world, with his rank on it.
export const tagRect = (at: IslandPose, size: number) => {
  const { head } = steveOf(at);
  const h = size * 1.4;
  return { x: head.x, y: head.y - h / 2, z: at.z, w: size * 6.62, h };
};
