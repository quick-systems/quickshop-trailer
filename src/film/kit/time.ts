export const FPS = 30;
// The tempo every piece of music has, or is brought to.
export const BPM = 140;
// Frames per beat of the music.
export const BEAT = (60 / BPM) * FPS;
export const beat = (n: number) => n * BEAT;
