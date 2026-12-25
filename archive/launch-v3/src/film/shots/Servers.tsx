import type { Shot } from "../kit/reel";
import type { Word } from "../kit/text";
import { beat, hit } from "../kit/time";
import { DELIVERY_PANEL, DeliveryPanel, SERVERS_PANEL, ServersPanel } from "../parts/Servers";
import type { Cue } from "../Sound";
import { panelShot } from "./Panel";

type Text = { lines: readonly (readonly Word[])[]; sub?: readonly Word[]; size?: number };

// The servers page: the first server is there from the start, the others report in one after another.
export const serversShot = ({ at = [0.75, 1.5], ...text }: Text & { at?: readonly number[] }): Pick<Shot, "View" | "cues"> => {
  const frames = [-9, ...at.map(hit)];
  return panelShot({
    ...SERVERS_PANEL,
    ...text,
    scale: [2.02, 2.3],
    place: [{ x: 420, y: 0 }, { x: -35, y: 196 }],
    lean: -1,
    Panel: () => <ServersPanel at={frames} />,
    cues: at.map((k, i): Cue => ({ at: Math.round(beat(k)), sound: "pop", event: `server ${i + 2} is online`, gain: -2 - i, pan: 0.1 * i })),
  });
};

// One order's own page: the server is off, the order waits, the server comes back, the order goes through.
export const waitingShot = ({ online, delivered, ...text }: Text & { online: number; delivered: number }): Pick<Shot, "View" | "cues"> =>
  panelShot({
    ...DELIVERY_PANEL,
    ...text,
    scale: [2.2, 2.42],
    place: [{ x: 420, y: 0 }, { x: -35, y: 146 }],
    lean: 0.55,
    hits: [online, delivered],
    Panel: () => <DeliveryPanel online={Math.round(beat(online))} delivered={Math.round(beat(delivered))} />,
    cues: [
      { at: Math.round(beat(online)), sound: "toggle", event: "server is back online" },
      { at: Math.round(beat(delivered)), sound: "chime", event: "waiting order is delivered", gain: -4, duck: 1.5 },
    ],
  });
