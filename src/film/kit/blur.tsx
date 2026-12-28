import { useCurrentFrame } from "remotion";

// The shutter of every film is open for half a frame. The engine adds up as many moments of that time as what moves needs, so fast moves blur and text at rest does not.
export const SHUTTER = 0.5;
// scripts/read.mjs asks for the sizes of the words on cards; the studio needs fewer moments than a render.
export type Take = { read?: boolean; draft?: boolean };
export const shutterOf = (frame: number, { draft }: Take = {}) => ({ t: frame - SHUTTER / 2, span: SHUTTER, least: draft ? 8 : 24, most: draft ? 20 : 72 });
export const useFrame = useCurrentFrame;
