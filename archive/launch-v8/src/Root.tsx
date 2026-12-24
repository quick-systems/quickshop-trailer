import "./film/generated/site.css";
import "./film/film.css";
import "./film/core/fonts";
import { Composition } from "remotion";
import { FilmView, framesOf } from "./film/Film";
import { MAIN, SHORTS } from "./film/films";

const wide = { width: 1920, height: 1080 };
const tall = { width: 1080, height: 1920 };

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Main-16x9" component={FilmView} durationInFrames={framesOf(MAIN)} fps={30} {...wide} defaultProps={{ film: MAIN.id, music: true }} />
    <Composition id="Main-9x16" component={FilmView} durationInFrames={framesOf(MAIN)} fps={30} {...tall} defaultProps={{ film: MAIN.id, music: true }} />
    {SHORTS.map((film) => (
      <Composition key={film.id} id={film.id} component={FilmView} durationInFrames={framesOf(film)} fps={30} {...tall} defaultProps={{ film: film.id, music: true }} />
    ))}
  </>
);
