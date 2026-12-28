export const FPS = 30;
// The tempo of every piece of music.
export const BPM = 140;
// Frames per beat. Films are written in beats, so what lands on a whole number lands with the drums.
export const BEAT = (60 / BPM) * FPS;
export const frameOf = (b: number) => Math.round(b * BEAT);
