import { FILMS } from "./films";
import { Shutter, type Take } from "./kit/blur";
import { Sound } from "./Sound";

export const FilmView: React.FC<{ film: string; music: boolean; take?: Take }> = ({ film, music, take }) => {
  const { id, View, cues } = FILMS.find((f) => f.id === film)!;
  return (
    <>
      <Shutter take={take} cues={cues}>
        <View />
      </Shutter>
      {take ? null : <Sound id={id} music={music} />}
    </>
  );
};
