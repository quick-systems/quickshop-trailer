import "./generated/site.css";
import "./film.css";
import "./core/fonts";
import { Composition } from "remotion";
import { Stage } from "./core/ui";
import type { Previews, SceneProps } from "./scene";

// A root with one scene in both formats, for working on it alone.
export const sceneRoot = (name: string, file: object) => {
  const Scene = (file as Record<string, React.FC<SceneProps>>)[name];
  const previews = (file as { previews: Previews }).previews;
  const Root: React.FC = () => (
    <>
      {Object.entries(previews).flatMap(([variant, props]) =>
        ([["16x9", 1920, 1080], ["9x16", 1080, 1920]] as const).map(([format, width, height]) => (
          <Composition
            key={variant + format}
            id={`${name}-${variant}-${format}`}
            component={() => (
              <Stage tint={props.tint}>
                <Scene {...props} />
              </Stage>
            )}
            durationInFrames={props.dur}
            fps={30}
            width={width}
            height={height}
          />
        )),
      )}
    </>
  );
  return Root;
};
