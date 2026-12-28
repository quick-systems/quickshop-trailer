import { FILMS } from "./films";
import { FilmView, type Film } from "./kit/film";
import type { Take } from "./kit/blur";
import { Sound } from "./kit/sound";

// What the scripts need to know about a film, in beats.
export const sheetOf = ({ beats, card, events, wow, result, drop, freeze, says, end, cues, wide }: Film) => ({ beats, card, events: [...events], wow, result, drop, freeze: freeze ?? null, says: [...says], end, cues: [...cues], wide: !!wide });
export const Show: React.FC<{ film: string; music: boolean; take?: Take; sheet?: unknown }> = ({ film, music, take }) => (
  <>
    <FilmView film={FILMS.find((f) => f.id === film)!} take={take} />
    {take ? null : <Sound id={film} music={music} />}
  </>
);
