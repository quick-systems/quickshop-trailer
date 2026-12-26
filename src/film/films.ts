import { main } from "./main/film";
import { shortOf, type Film, type Short } from "./brand/kit";
import { flagship } from "./shorts/01-flagship";
import { byHand } from "./shorts/02-by-hand";
import { switching } from "./shorts/03-switch";
import { payouts } from "./shorts/04-payouts";
import { startFree } from "./shorts/05-start-free";
import { fourSteps } from "./shorts/06-four-steps";
import { orderWaits } from "./shorts/07-order-waits";
import { username } from "./shorts/08-username";
import { themesWall } from "./shorts/09-themes";
import { network } from "./shorts/10-network";
import { payments } from "./shorts/11-payments";
import { supporters } from "./shorts/12-supporters";
import { weekendSale } from "./shorts/13-weekend-sale";
import { reward } from "./shorts/14-reward";
import { refund } from "./shorts/15-refund";
import { thirtyDays } from "./shorts/16-thirty-days";

// A film's id is the name of its file. Its music is set in scripts/beat-map.mjs under the same id.
const SHORTS: Short[] = [flagship, byHand, switching, payouts, startFree, fourSteps, orderWaits, username, themesWall, network, payments, supporters, weekendSale, reward, refund, thirtyDays];

export const FILMS: (Film & { wide?: boolean })[] = [{ ...main, id: "main-9x16" }, { ...main, id: "main-16x9", wide: true }, ...SHORTS.map(shortOf)];
