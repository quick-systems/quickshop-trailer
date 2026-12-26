// Runs a film without taking pictures and reads what blur and sound need: how far things move while the shutter is open, and the cue sheet.
import { renderFrames } from "@remotion/renderer";

// The GPU draws a moment about eight times faster than the software renderer, with the same picture.
export const CHROME = { chromiumOptions: { gl: "angle" }, timeoutInMilliseconds: 600000 };

const SHUTTER = 0.5;
const MOST = 72;
// One moment per STEP px of travel keeps the copies closer than the eye can separate. What moves at all gets eight, what moves fast sixteen.
const STEP = 1.6;
const FEW = 8;
const MANY = 16;
const FAST = 14;
const REACH = 8;

// The moments each frame is made of, as offsets from the frame.
// A negative move: something entered or left inside the shutter and only part of the frame could be compared, so the nearest full measurement on both sides counts too.
export const momentsOf = (frames) =>
  frames.map(({ move }, i) => {
    const full = (way) => {
      for (let k = i + way; frames[k] && Math.abs(k - i) <= REACH; k += way) if (frames[k].move >= 0) return frames[k];
      return frames[i + way];
    };
    const near = [full(-1), full(1)];
    const d = move < 0 ? Math.max(-move, ...near.map((n) => Math.abs(n?.move ?? 0))) : move;
    const count = d < 0.7 ? 1 : Math.min(MOST, Math.max(d < FAST ? FEW : MANY, Math.ceil(d / STEP) + 1));
    return count === 1 ? [0] : Array.from({ length: count }, (_, k) => ((k + 0.5) / count) * SHUTTER);
  });

export const probe = async (serveUrl, composition, range = null) => {
  const inputProps = { ...composition.props, take: { probe: true } };
  const frames = [];
  let cues = [];
  await renderFrames({
    ...CHROME,
    serveUrl,
    composition: { ...composition, props: inputProps },
    inputProps,
    // Without a picture format Remotion leaves its images out of the page, and their motion would not be measured.
    imageFormat: "jpeg",
    jpegQuality: 1,
    scale: 0.1,
    outputDir: null,
    onFrameBuffer: () => undefined,
    muted: true,
    concurrency: 2,
    frameRange: range,
    onStart: () => undefined,
    onFrameUpdate: () => undefined,
    onBrowserLog: ({ text }) => {
      if (!text.startsWith("@probe")) return;
      const { cues: sheet, ...data } = JSON.parse(text.slice(6));
      if (sheet) cues = sheet;
      frames[data.f] = data;
    },
  });
  return { frames, cues };
};
