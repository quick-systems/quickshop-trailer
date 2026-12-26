import type { Scene } from "./kit/world";
import { main } from "./films/main";
import { flagship } from "./films/short-01-flagship";
import { switching } from "./films/short-03-switch";
import { byHand } from "./shorts/02-by-hand";
import { free } from "./shorts/04-free";
import { themesShort } from "./shorts/05-themes";
import { promoCode } from "./shorts/06-promo-code";
import { weekendSale } from "./shorts/07-weekend-sale";
import { voucher } from "./shorts/08-voucher";
import { salesGoal } from "./shorts/09-sales-goal";
import { payments } from "./shorts/10-payments";
import { languages } from "./shorts/11-languages";
import { plugin } from "./shorts/12-plugin";
import { offlineShort } from "./shorts/13-offline";
import { serverModes } from "./shorts/14-server-modes";
import { ownDomain } from "./shorts/15-own-domain";
import { salesCharts } from "./shorts/16-sales-charts";

// A film's id is the name of its file. Its music is set in scripts/beat-map.mjs under the same id.
export type FilmPlan = { id: string; frames: number; wide?: boolean; scenes: Scene[] };

export const FILMS: FilmPlan[] = [
  { id: "main-9x16", frames: 1800, scenes: main },
  { id: "main-16x9", frames: 1800, wide: true, scenes: main },
  { id: "short-01-flagship", frames: 600, scenes: flagship },
  { id: "short-02-by-hand", frames: 360, scenes: byHand },
  { id: "short-03-switch", frames: 450, scenes: switching },
  { id: "short-04-free", frames: 360, scenes: free },
  { id: "short-05-themes", frames: 309, scenes: themesShort },
  { id: "short-06-promo-code", frames: 309, scenes: promoCode },
  { id: "short-07-weekend-sale", frames: 309, scenes: weekendSale },
  { id: "short-08-voucher", frames: 309, scenes: voucher },
  { id: "short-09-sales-goal", frames: 360, scenes: salesGoal },
  { id: "short-10-payments", frames: 309, scenes: payments },
  { id: "short-11-languages", frames: 360, scenes: languages },
  { id: "short-12-plugin", frames: 309, scenes: plugin },
  { id: "short-13-offline", frames: 309, scenes: offlineShort },
  { id: "short-14-server-modes", frames: 309, scenes: serverModes },
  { id: "short-15-own-domain", frames: 309, scenes: ownDomain },
  { id: "short-16-sales-charts", frames: 309, scenes: salesCharts },
];
