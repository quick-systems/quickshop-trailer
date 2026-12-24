import map from "../beats.json";

export const FPS = 30;
// Frames per beat of the soundtrack.
export const BEAT = (60 / map.bpm) * FPS;
export const beat = (n: number) => n * BEAT;
// A fast attack covers most of its way in two frames, so it starts that much early to land on the beat.
export const LEAD = 2;
export const hit = (n: number) => Math.round(n * BEAT) - LEAD;
