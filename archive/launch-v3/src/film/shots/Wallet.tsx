import { useCurrentFrame } from "remotion";
import type { Shot } from "../kit/reel";
import type { Word } from "../kit/text";
import { come } from "../kit/ease";
import { beat, hit } from "../kit/time";
import { WalletScreen } from "../parts/Screens";
import type { Cue } from "../Sound";
import { panelShot } from "./Panel";

const AT = [0.75, 1.25, 1.75];
const Rows: React.FC = () => {
  const t = useCurrentFrame();
  return <WalletScreen ready rows={AT.map((k) => come(t, hit(k), 12))} />;
};
// The wallet page of the seller's dashboard: the Stripe account is connected and its three checks come in.
export const payoutsShot = ({ lines, size }: { lines: readonly (readonly Word[])[]; size?: number }): Pick<Shot, "View" | "cues"> =>
  panelShot({ w: 320, h: 300, lines, size, scale: [2.5, 2.72], lean: -1, Panel: Rows, cues: AT.map((k, i): Cue => ({ at: Math.round(beat(k)), sound: "toggle", event: `check ${i + 1} of the Stripe account`, gain: -i, pan: 0.1 })) });
