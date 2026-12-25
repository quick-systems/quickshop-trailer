import { useMemo } from "react";
import { Freeze, useCurrentFrame } from "remotion";
import { useLayout, type Layout } from "../core/layout";
import type { Cue } from "../Sound";
import { TrackScope } from "./blur";
import { Camera, HOME_LENS, type Lens } from "./camera";
import { track, type Stop } from "./ease";
import { Stage } from "./stage";
import { beat } from "./time";

// A film is one room with one camera. Its scenes follow each other in it: each one says where the camera goes while it lasts,
// and may stay a few frames longer or come a few frames early, so that what one leaves behind is what the next one starts from.
export type Moves = Partial<Record<keyof Lens | "glow", readonly Stop[]>>;
export type SceneProps = { len: number };
export type Scene = {
  id: string;
  // The beat of the film it starts on.
  at: number;
  // Frames it is there before its start and after its end.
  lead?: number;
  tail?: number;
  View: React.FC<SceneProps>;
  moves?: (len: number, L: Layout) => Moves;
  cues: (len: number) => Cue[];
};

const spansOf = (scenes: Scene[], frames: number) =>
  scenes.map((scene, i) => {
    const start = Math.round(beat(scene.at));
    const end = scenes[i + 1] ? Math.round(beat(scenes[i + 1].at)) : frames;
    return { scene, start, end, len: end - start };
  });

const HOME = { ...HOME_LENS, glow: 1 };
const KEYS = Object.keys(HOME) as (keyof typeof HOME)[];

export const World: React.FC<{ scenes: Scene[]; frames: number }> = ({ scenes, frames }) => {
  const t = useCurrentFrame();
  const L = useLayout();
  const spans = useMemo(() => spansOf(scenes, frames), [scenes, frames]);
  const stops = useMemo(() => {
    const all = spans.map(({ scene, start, len }) => ({ start, moves: scene.moves?.(len, L) ?? {} }));
    return Object.fromEntries(KEYS.map((k) => [k, all.flatMap(({ start, moves }) => (moves[k] ?? []).map(([at, ...rest]): Stop => [at + start, ...rest]))])) as Record<keyof typeof HOME, Stop[]>;
    // The layout only depends on the size of the film.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spans, L.W, L.H]);
  const { glow, ...lens } = Object.fromEntries(KEYS.map((k) => [k, track(t, HOME[k], stops[k])])) as typeof HOME;
  return (
    <Camera lens={lens}>
      <Stage glow={glow}>
        {spans.map(({ scene, start, end, len }) =>
          t >= start - (scene.lead ?? 0) && t < end + (scene.tail ?? 0) ? (
            <TrackScope.Provider key={scene.id} value={`${scene.id}:`}>
              <Freeze frame={t - start + (scene.lead ?? 0)}>
                <scene.View len={len} />
              </Freeze>
            </TrackScope.Provider>
          ) : null,
        )}
      </Stage>
    </Camera>
  );
};

// The cue sheet of a film: every scene's own cues at their place.
export const cuesOf = (scenes: Scene[], frames: number): Cue[] =>
  spansOf(scenes, frames).flatMap(({ scene, start, len }) =>
    scene.cues(len).map((c): Cue => ({ ...c, at: c.at + start, to: c.to === undefined ? undefined : c.to + start, pan: typeof c.pan === "string" && c.pan !== "camera" ? `${scene.id}:${c.pan}` : c.pan, event: `${scene.id}: ${c.event}` })),
  );
