import type { Cue } from "./Sound";
import type { Lines, Tint } from "./core/ui";

// What every scene takes. A scene starts at its own frame 0 and has left the frame by `dur`.
export type SceneProps = {
  dur: number;
  tint?: Tint;
  lines?: Lines;
  sub?: Lines;
  // Opens a video: headline and picture are complete on frame 0, which is also the thumbnail.
  hook?: boolean;
  theme?: string;
  variant?: string;
};
export type Previews = Record<string, SceneProps>;
export type Scene = React.FC<SceneProps>;
// Sounds of each preview, in the scene's own frames.
export type Cues = Record<string, readonly Cue[]>;
