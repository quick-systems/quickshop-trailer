import { FILMS } from "./films";
import { clockOf } from "./kit/clock";
import { FilmView, type Film } from "./kit/film";
import type { Take } from "./kit/blur";
import { Sound } from "./kit/sound";

// What the scripts need to know about a film, in beats of the music.
export const sheetOf = (film: Film) => {
  const { events, wow, result, drop, freeze, says, end, cues, wide, card } = film;
  const { to, beats, lines } = clockOf(film);
  return {
    beats, card: to(card), wow: to(wow), result: to(result), drop: drop === undefined ? undefined : to(drop), freeze: freeze ? freeze.map(to) : null, end, wide: !!wide,
    events: events.map((e) => ({ ...e, b: to(e.b) })),
    says: says.map((s) => ({ ...s, at: to(s.at), to: to(s.to) })),
    cues: cues.map(([at, sound, gain, pan, until]) => [to(at), sound, gain ?? 0, pan ?? 0, ...(until === undefined ? [] : [to(until)])]),
    lines: lines.map((l) => ({ ...l, at: to(l.at) })),
  };
};
export const Show: React.FC<{ film: string; music: boolean; take?: Take; sheet?: unknown }> = ({ film, music, take }) => (
  <>
    <FilmView film={FILMS.find((f) => f.id === film)!} take={take} />
    {take ? null : <Sound id={film} music={music} />}
  </>
);
