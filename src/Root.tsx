import "./film/generated/site.css";
import "./film/film.css";
import "./film/core/fonts";
import { Composition, Still } from "remotion";
import { FILMS } from "./film/films";
import { FilmView } from "./film/FilmView";
import { Plate } from "./film/parts/Plate";

export const RemotionRoot: React.FC = () => (
  <>
    {FILMS.map((film) => (
      <Composition key={film.id} id={film.id} component={FilmView} durationInFrames={film.frames} fps={30} width={film.wide ? 1920 : 1080} height={film.wide ? 1080 : 1920} defaultProps={{ film: film.id, music: true }} />
    ))}
    <Still id="Plate-phone" component={Plate} width={1110} height={1974} defaultProps={{ theme: "aurora" }} />
    <Still id="Plate-card" component={Plate} width={960} height={720} defaultProps={{ theme: "aurora" }} />
    <Still id="Plate-wide" component={Plate} width={1920} height={1200} defaultProps={{ theme: "aurora" }} />
  </>
);
