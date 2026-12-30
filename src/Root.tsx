import "./film/generated/site.css";
import "./film/film.css";
import "./film/core/fonts";
import { Composition, Still } from "remotion";
import { FILMS } from "./film/films";
import { FilmView, framesOf } from "./film/kit/film";
import { thumbnail } from "./film/main/thumbnail";
import { Show, sheetOf } from "./film/Show";
import { Plate } from "./film/parts/Plate";

const Thumbnail: React.FC = () => <FilmView film={thumbnail} />;
export const RemotionRoot: React.FC = () => (
  <>
    {FILMS.map((film) => (
      <Composition key={film.id} id={film.id} component={Show} durationInFrames={framesOf(film)} fps={30} width={film.wide ? 1920 : 1080} height={film.wide ? 1080 : 1920} defaultProps={{ film: film.id, music: true, sheet: sheetOf(film) }} />
    ))}
    <Still id="Thumbnail" component={Thumbnail} width={1920} height={1080} />
    <Still id="Plate" component={Plate} width={1080} height={1920} defaultProps={{ theme: "aurora" }} />
  </>
);
