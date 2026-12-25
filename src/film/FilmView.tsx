import { FILMS } from "./films";
import { Shutter, type Take } from "./kit/blur";
import { cuesOf, World } from "./kit/world";
import { Sound } from "./Sound";

const CUES = new Map(FILMS.map((f) => [f.id, cuesOf(f.scenes, f.frames)]));

export const FilmView: React.FC<{ film: string; music: boolean; take?: Take }> = ({ film, music, take }) => {
  const { id, scenes, frames } = FILMS.find((f) => f.id === film)!;
  return (
    <>
      <Shutter take={take} cues={CUES.get(id)!}>
        <World scenes={scenes} frames={frames} />
      </Shutter>
      {take ? null : <Sound id={id} music={music} />}
    </>
  );
};
