import { Audio } from "@remotion/media";
import { staticFile } from "remotion";

export type Voice = "impact" | "thud" | "sub" | "riser" | "swell" | "whoosh" | "sweep" | "click" | "key" | "enter" | "tick" | "toggle" | "pop" | "chime" | "rankup" | "beam" | "logo";
export type Cue = {
  // The frame of the event. Moves have an end as well.
  at: number;
  to?: number;
  sound: Voice;
  // What happens on screen.
  event: string;
  gain?: number;
  // -1 left to 1 right, or the name of a tracked object: the sound then follows its place, and a whoosh its speed.
  pan?: number | string;
  // How many dB the music steps back.
  duck?: number;
};

// Studio plays what scripts/render.mjs mixed last. `music` false leaves the effects alone.
export const Sound: React.FC<{ id: string; music: boolean }> = ({ id, music }) => <Audio src={staticFile(`sound/${id}${music ? "" : "-sfx"}.wav`)} />;
