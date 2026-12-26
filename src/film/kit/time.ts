import map from "../beats.json";

export const FPS = 30;
// Frames per beat of the soundtrack.
export const BEAT = (60 / map.bpm) * FPS;
export const beat = (n: number) => n * BEAT;
