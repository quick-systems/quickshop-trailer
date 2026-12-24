import { Audio } from "@remotion/media";
import { Sequence, staticFile } from "remotion";

export type Kind = "click" | "key" | "tick" | "pop" | "whoosh" | "chime" | "success" | "beam";
export type Cue = readonly [frame: number, kind: Kind, volume?: number];
export type Edit = "main" | "overview" | "delivery" | "switch" | "setup" | "short";

const LEVEL: Record<Kind, number> = { click: 0.5, key: 0.16, tick: 0.3, pop: 0.34, whoosh: 0.2, chime: 0.34, success: 0.4, beam: 0.62 };

// `music` false leaves the interface sounds alone, for profiles that add their own track.
export const Sound: React.FC<{ edit: Edit; cues: readonly Cue[]; music: boolean }> = ({ edit, cues, music }) => (
  <>
    {music ? <Audio src={staticFile(`sound/music-${edit}.wav`)} /> : null}
    {cues.map(([frame, kind, volume = 1], i) => (
      <Sequence key={`${i}-${frame}-${kind}`} from={Math.max(0, Math.round(frame))} durationInFrames={60} layout="none">
        <Audio src={staticFile(`sound/${kind}.wav`)} volume={() => LEVEL[kind] * volume} />
      </Sequence>
    ))}
  </>
);
