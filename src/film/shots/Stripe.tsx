import { useCurrentFrame } from "remotion";
import { pick, useLayout } from "../core/layout";
import { Camera } from "../kit/camera";
import { decay, go, mix, SETTLE, track } from "../kit/ease";
import { Plane3D } from "../kit/plane";
import { Headline, type Shot, type ShotProps } from "../kit/reel";
import { Stage } from "../kit/stage";
import type { Word } from "../kit/text";
import { beat, hit } from "../kit/time";
import { STRIPE, StripePanel, type Payment } from "../parts/Stripe";
import type { Cue } from "../Sound";

type Plan = { payments: readonly (readonly [at: number, payment: Payment])[]; lines: readonly (readonly Word[])[]; sub: readonly Word[] };

// The seller's own Stripe account, as large as the space next to the headline: every payment comes in at the top of the list and the total counts up.
const makeView = ({ payments, lines, sub }: Plan): React.FC<ShotProps> => {
  const arrivals = payments.map(([at, payment]) => ({ at: hit(at), payment }));
  return function Stripe({ tint }) {
    const t = useCurrentFrame();
    const L = useLayout();
    const nudge = arrivals.reduce((v, a) => v + decay(t, a.at + 1, 10), 0);
    const last = arrivals[arrivals.length - 1].at;
    const pose = {
      x: pick(L, 452, -35),
      y: pick(L, 0, 214) + 4 * nudge,
      z: -16 * nudge,
      ry: pick(L, -17, -13) + 10 * go(t, -4, 60, SETTLE) + 0.09 * t,
      rx: 5 - 2 * nudge,
      scale: pick(L, 2.3, 2.64) * mix(0.9, 1, go(t, -4, 18)),
    };
    const lens = {
      zoom: track(t, 0.97, [[-4, 1, 26], [last + 6, 1.02, 70, SETTLE]]) + 0.0003 * t,
      yaw: track(t, 9, [[-4, 0, 34, SETTLE], [hit(3), -3, 44, SETTLE], [last + 6, 3, 70, SETTLE]]) - 0.04 * t,
      pitch: track(t, -3, [[-4, 2, 34, SETTLE]]),
    };
    return (
      <Camera lens={lens}>
        <Stage tint={tint} glow={1 + 0.35 * nudge}>
          <Plane3D {...pose} w={STRIPE.w} h={STRIPE.h} crisp={3} radius={22} shadow card track="panel">
            <StripePanel arrivals={arrivals} />
          </Plane3D>
          <Headline lines={lines} sub={sub} tint={tint} />
        </Stage>
      </Camera>
    );
  };
};

const makeCues = ({ payments }: Plan): Cue[] =>
  payments.flatMap(([at, p], i): Cue[] => {
    const land = Math.round(beat(at));
    return [
      { at: land - 2, to: land + 9, sound: "sweep", event: `${p.name} payment slides into the list`, gain: -2, pan: "panel" },
      { at: land, sound: "chime", event: `total counts up by ${p.amount}`, gain: i ? -5 : 0, duck: i ? 1 : 2 },
      ...[3, 6, 9].map((d): Cue => ({ at: land + d, sound: "tick", event: "digits roll", gain: -4 - d / 3, pan: 0.1 })),
    ];
  });

export const stripeShot = (plan: Plan): Pick<Shot, "View" | "cues"> => ({ View: makeView(plan), cues: makeCues(plan) });
