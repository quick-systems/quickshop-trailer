import type { Scene } from "./kit/world";
import { main } from "./films/main";
import { flagship } from "./films/short-01-flagship";
import { byHand } from "./films/short-02-by-hand";
import { switching } from "./films/short-03-switch";
import { free } from "./films/short-04-free";

// A film's id is the name of its file. Its music is set in scripts/beat-map.mjs under the same id.
export type FilmPlan = { id: string; frames: number; wide?: boolean; scenes: Scene[] };

export const FILMS: FilmPlan[] = [
  { id: "main-9x16", frames: 1800, scenes: main },
  { id: "main-16x9", frames: 1800, wide: true, scenes: main },
  { id: "short-01-flagship", frames: 600, scenes: flagship },
  { id: "short-02-by-hand", frames: 450, scenes: byHand },
  { id: "short-03-switch", frames: 450, scenes: switching },
  { id: "short-04-free", frames: 450, scenes: free },
];
