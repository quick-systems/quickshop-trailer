import { Sequence } from "remotion";
import { FILMS } from "./films";
import { Stage, type Tint } from "./core/ui";
import type { Previews, Scene } from "./scene";
import { Sound, type Cue, type Edit } from "./Sound";

export type SceneFile = { scene: Scene; previews: Previews; cues: Record<string, readonly Cue[]> };
export type Cut = readonly [file: SceneFile, preview: string, beats: number];
export type FilmSpec = { id: string; edit: Edit; tint?: Tint; cuts: readonly Cut[] };

// Scenes change on the music's beats.
const BEAT = (60 / 140.02) * 30;
export const frameOf = (beat: number) => Math.round(beat * BEAT);
export const framesOf = (film: FilmSpec) => Math.round((film.cuts.reduce((n, c) => n + c[2], 0) * 60 * 30) / 140);

const plan = (film: FilmSpec) => {
  let beat = 0;
  return film.cuts.map(([file, preview, beats], i) => {
    const from = frameOf(beat);
    beat += beats;
    const to = i === film.cuts.length - 1 ? framesOf(film) : frameOf(beat);
    return { Scene: file.scene, props: file.previews[preview], cues: file.cues[preview] ?? [], from, dur: to - from };
  });
};

export const FilmView: React.FC<{ film: string; music: boolean }> = ({ film: id, music }) => {
  const film = FILMS.find((f) => f.id === id) as FilmSpec;
  const scenes = plan(film);
  return (
    <Stage tint={film.tint}>
      {scenes.map(({ Scene, props, from, dur }, i) => (
        <Sequence key={i} from={from} durationInFrames={dur} layout="none">
          <Scene {...props} tint={film.tint} dur={dur} />
        </Sequence>
      ))}
      <Sound edit={film.edit} music={music} cues={scenes.flatMap((s) => s.cues.map(([f, kind, v]) => [s.from + f, kind, v] as const))} />
    </Stage>
  );
};
