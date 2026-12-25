import type { Shot } from "../kit/reel";
import { endShot } from "../shots/End";
import { GREEN, PRICING_SHORT } from "../shots/PricingShort";

// 35 beats, 15 seconds.
export const pricing: Shot[] = [...PRICING_SHORT, { id: "end", at: 30, join: "in", tint: GREEN, ...endShot({ click: 3, quick: true }) }];
