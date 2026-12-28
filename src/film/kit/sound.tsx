import { Audio } from "@remotion/media";
import { staticFile } from "remotion";

export type Voice = "impact" | "thud" | "swell" | "whoosh" | "sweep" | "click" | "key" | "enter" | "tick" | "toggle" | "pop" | "chime" | "rankup" | "logo" | "crumble" | "snap" | "down";
// One sound: the beat it belongs to, what it is, how loud in dB, and where from -1 left to 1 right. A move has an end as well.
export type Cue = readonly [at: number, sound: Voice, gain?: number, pan?: number, to?: number];
// The studio plays what scripts/render.mjs mixed last.
export const Sound: React.FC<{ id: string; music: boolean }> = ({ id, music }) => <Audio src={staticFile(`sound/${id}${music ? "" : "-sfx"}.wav`)} />;
