import "./film/generated/site.css";
import "./film/film.css";
import "./film/core/fonts";
import { Composition, Still } from "remotion";
import { FILMS } from "./film/films";
import { FilmView } from "./film/FilmView";
import { Board, BOARD } from "./film/parts/Board";
import { Plate } from "./film/parts/Plate";

export const RemotionRoot: React.FC = () => (
  <>
    {FILMS.map((film) => (
      <Composition key={film.id} id={film.id} component={FilmView} durationInFrames={film.frames} fps={30} width={film.wide ? 1920 : 1080} height={film.wide ? 1080 : 1920} defaultProps={{ film: film.id, music: true }} />
    ))}
    <Still id="Plate-tall" component={Plate} width={1080} height={1920} defaultProps={{ theme: "aurora", shape: "tall" }} />
    <Still id="Plate-wide" component={Plate} width={1920} height={1080} defaultProps={{ theme: "aurora", shape: "wide" }} />
    <Still id="Board" component={Board} width={BOARD.w} height={BOARD.h} defaultProps={{ locale: "en" }} />
  </>
);
