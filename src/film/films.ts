import { main } from "./main/film";
import type { Film } from "./brand/kit";
import { short01 } from "./shorts/01-flagship";
import { short02 } from "./shorts/02-by-hand";
import { short03 } from "./shorts/03-switch";
import { short04 } from "./shorts/04-payouts";
import { short05 } from "./shorts/05-start-free";
import { short06 } from "./shorts/06-four-steps";
import { short07 } from "./shorts/07-order-waits";
import { short08 } from "./shorts/08-username";
import { short09 } from "./shorts/09-themes";
import { short10 } from "./shorts/10-network";
import { short11 } from "./shorts/11-payments";
import { short12 } from "./shorts/12-supporters";
import { short13 } from "./shorts/13-weekend-sale";
import { short14 } from "./shorts/14-reward";
import { short15 } from "./shorts/15-refund";
import { short16 } from "./shorts/16-thirty-days";

// A film's id is the name of its file. Its music is set in scripts/beat-map.mjs under the same id.
export const FILMS: (Film & { wide?: boolean })[] = [
  { ...main, id: "main-9x16" },
  { ...main, id: "main-16x9", wide: true },
  short01, short02, short03, short04, short05, short06, short07, short08, short09, short10, short11, short12, short13, short14, short15, short16,
];
