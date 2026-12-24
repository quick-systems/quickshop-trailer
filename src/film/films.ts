import { main } from "./films/main";
import { flagship } from "./films/short-01-flagship";
import { delivery } from "./films/short-02-delivery";
import { switching } from "./films/short-03-switch";
import { setup } from "./films/short-04-setup";
import { themes } from "./films/short-05-themes";
import { payouts } from "./films/short-06-payouts";
import { network } from "./films/short-07-network";
import { pricing } from "./films/short-08-pricing";
import type { Shot } from "./kit/reel";

// A film's id is the name of its file. Its music is set in scripts/sound/mix.mjs under the same id.
export type FilmPlan = { id: string; frames: number; wide?: boolean; shots: Shot[] };

export const FILMS: FilmPlan[] = [
  { id: "main-16x9", frames: 2700, wide: true, shots: main },
  { id: "main-9x16", frames: 2700, shots: main },
  { id: "short-01-flagship", frames: 600, shots: flagship },
  { id: "short-02-delivery", frames: 900, shots: delivery },
  { id: "short-03-switch", frames: 900, shots: switching },
  { id: "short-04-setup", frames: 900, shots: setup },
  { id: "short-05-themes", frames: 450, shots: themes },
  { id: "short-06-payouts", frames: 450, shots: payouts },
  { id: "short-07-network", frames: 450, shots: network },
  { id: "short-08-pricing", frames: 450, shots: pricing },
];
