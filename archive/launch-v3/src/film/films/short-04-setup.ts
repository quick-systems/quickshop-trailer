import type { Shot } from "../kit/reel";
import { endShot } from "../shots/End";
import { BLUE, SETUP_SHORT } from "../shots/Setup";

// 70 beats, 30 seconds.
export const setup: Shot[] = [...SETUP_SHORT, { id: "end", at: 65, join: "in", tint: BLUE, ...endShot({ click: 3, quick: true }) }];
