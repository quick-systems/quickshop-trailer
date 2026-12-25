import { pick, type Layout } from "./layout";

// Where the one object of a scene stands: under the headline in 9:16, right of it in 16:9. World px, so 0, 0 is the middle of the frame.
export type Hero = { x: number; y: number; w: number; h: number };
export const heroOf = (L: Layout): Hero => pick(L, { x: 348, y: 0, w: 866, h: 832 }, { x: -35, y: 122, w: 826, h: 826 });
// How large a component `w` px wide is in the world when it fills the hero's place.
export const fill = (L: Layout, w: number) => heroOf(L).w / w;
