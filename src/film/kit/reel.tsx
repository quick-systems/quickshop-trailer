import { AbsoluteFill, Freeze, useCurrentFrame, useVideoConfig } from "remotion";
import { useLayout } from "../core/layout";
import type { Tint } from "../core/ui";
import type { Cue } from "../Sound";
import { TrackScope, useTrack } from "./blur";
import { clamp01, go, mix, SWING } from "./ease";
import { Backdrop } from "./stage";
import { KineticText, type Word } from "./text";
import { beat } from "./time";

// How a shot takes over from the one before it. Whips share one pan; "in" pushes on from the old picture into the new one, "out" backs away from it, "fold" shrinks the old one into the logo of the end card.
// "cut" is for shots that hand an object over at the same place.
export type Join = "cut" | "left" | "right" | "up" | "down" | "in" | "out" | "fold";
export type ShotProps = { len: number; tint?: Tint };
export type Shot = {
  id: string;
  // The beat of the film it starts on.
  at: number;
  // Beats of its own time that are over when it starts, so a shot that cuts in late still lands its hits on the beat.
  skip?: number;
  join?: Join;
  View: React.FC<ShotProps>;
  cues: Cue[] | ((len: number) => Cue[]);
  tint?: Tint;
  // Its camera flies on purpose, so nothing holds its motion blur back.
  free?: boolean;
};

// A run of shots that counts its beats from its own start, placed into a film.
export const section = (at: number, shots: Shot[]): Shot[] => shots.map((s) => ({ ...s, at: s.at + at }));

// A join is centred on its beat and takes eight frames: the picture is fastest when the beat falls.
const HALF = 4;
const startOf = (s: Shot) => Math.round(beat(s.at));
const originOf = (s: Shot) => Math.round(beat(s.at - (s.skip ?? 0)));
const WAY: Record<string, [number, number]> = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };

// Every shot counts its own frames from its beat, slightly negative while it comes in and past its length while it leaves.
export const Reel: React.FC<{ shots: Shot[]; frames: number }> = ({ shots, frames }) => {
  const t = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: "#050507", overflow: "hidden" }}>
      {shots.map((shot, i) => {
        const start = startOf(shot);
        const origin = originOf(shot);
        const next = shots[i + 1];
        const end = next ? startOf(next) : frames;
        const enter = i ? (shot.join ?? "cut") : "cut";
        const leave = next ? (next.join ?? "cut") : "cut";
        if (t < start - (enter === "cut" ? 0 : HALF) || t >= end + (leave === "cut" ? 0 : HALF)) return null;
        const p = enter === "cut" ? 1 : go(t, start - HALF, HALF * 2, SWING);
        const q = leave === "cut" ? 0 : go(t, end - HALF, HALF * 2, SWING);
        const style: React.CSSProperties = {};
        const coming = enter !== "cut" && t < start + HALF;
        const leaving = leave !== "cut" && t >= end - HALF;
        let place: [number, number, number] = [W / 2, H / 2, 1];
        if (coming) {
          if (enter === "fold") style.zIndex = 0;
          else if (enter in WAY) place = [W / 2 - WAY[enter][0] * W * (1 - p), H / 2 - WAY[enter][1] * H * (1 - p), 1];
          else {
            place = [W / 2, H / 2, mix(enter === "in" ? 0.94 : 1.22, 1, p)];
            style.opacity = clamp01((p - 0.42) / 0.3);
            style.zIndex = enter === "in" ? 0 : 1;
          }
        } else if (leaving) {
          if (leave === "fold") {
            const s = mix(1, 0.03, q);
            place = [W / 2, mix(H / 2, H * 0.175, q), s];
            Object.assign(style, { zIndex: 1, borderRadius: (90 * Math.min(1, q * 6)) / s, boxShadow: `0 0 0 ${3 / s}px rgba(255,255,255,${0.22 * Math.min(1, q * 8)})`, opacity: 1 - Math.min(1, Math.max(0, q * 12 - 11)) });
          } else if (leave in WAY) place = [W / 2 + WAY[leave][0] * W * q, H / 2 + WAY[leave][1] * H * q, 1];
          else {
            place = [W / 2, H / 2, mix(1, leave === "in" ? 1.3 : 0.86, q)];
            style.opacity = 1 - clamp01((q - 0.26) / 0.34);
            style.zIndex = leave === "in" ? 1 : 0;
          }
        }
        const moving = coming || leaving;
        // A picture smaller than the frame has soft edges, so it never shows as a box.
        const small = moving && place[2] < 1 && leave !== "fold" && enter !== "fold" ? Math.min(34, (1 - place[2]) * 100) : 0;
        if (small) {
          const edge = (side: string) => `linear-gradient(to ${side}, transparent, #000 ${small}%, #000 ${100 - small}%, transparent)`;
          Object.assign(style, { maskImage: `${edge("right")}, ${edge("bottom")}`, maskComposite: "intersect" });
        }
        return (
          <TrackScope.Provider key={shot.id} value={`${shot.id}:`}>
            {small ? <Backdrop tint={shot.tint} /> : null}
            <AbsoluteFill data-fast={moving ? "" : undefined} data-free={shot.free && !moving ? "" : undefined} style={{ ...style, isolation: "isolate", overflow: "hidden", transform: moving ? `translate(${place[0] - W / 2}px, ${place[1] - H / 2}px) scale(${place[2]})` : undefined }}>
              <Freeze frame={t - origin}>
                {(leaving && leave === "fold") || (coming && enter !== "fold") ? <JoinTrack at={place} /> : null}
                <shot.View len={end - origin} tint={shot.tint} />
              </Freeze>
            </AbsoluteFill>
          </TrackScope.Provider>
        );
      })}
    </AbsoluteFill>
  );
};
const JoinTrack: React.FC<{ at: [number, number, number] }> = ({ at }) => <div {...useTrack()("join", ...at)} />;

// The cue sheet of a film: every shot's own cues at their place, and the air every join moves.
export const cuesOf = (shots: Shot[], frames: number): Cue[] =>
  shots.flatMap((shot, i) => {
    const start = startOf(shot);
    const origin = originOf(shot);
    const len = (shots[i + 1] ? startOf(shots[i + 1]) : frames) - origin;
    const own = (typeof shot.cues === "function" ? shot.cues(len) : shot.cues).map((c): Cue => ({ ...c, at: c.at + origin, to: c.to === undefined ? undefined : c.to + origin, pan: typeof c.pan === "string" ? `${shot.id}:${c.pan}` : c.pan, event: `${shot.id}: ${c.event}` })).filter((c) => !shot.skip || c.at >= start - HALF);
    return i && shot.join && shot.join !== "cut" ? [{ at: start - HALF, to: start + HALF, sound: "whoosh" as const, event: `${shot.id}: joins (${shot.join})`, pan: `${shot.join === "fold" ? shots[i - 1].id : shot.id}:join`, gain: 1 }, ...own] : own;
  });

// The headline of a shot: over the picture in 9:16, in the left half in 16:9. It belongs to the frame, not to the world.
export const Headline: React.FC<{ lines: readonly (readonly Word[])[]; sub?: readonly Word[]; subAt?: number; out?: number; size?: number; tint?: Tint; mode?: "rise" | "slam"; y?: number }> = ({ lines, sub, out, size, tint, mode, y }) => {
  const L = useLayout();
  const s = size ?? (L.tall ? 124 : 118);
  const small = L.tall ? 46 : 42;
  // The first words ride in with the join, so no shot opens on an empty frame.
  const early = lines.map((line) => line.map(([text, at, tone]): Word => [text, at >= 0 && at < 5 ? at - 9 : at, tone]));
  const h = lines.length * s * 1.02 + (sub ? small * 1.9 : 0);
  return (
    <div style={{ position: "absolute", left: L.left, top: y ?? (L.tall ? L.top : L.H / 2 - h / 2), zIndex: 8000 }}>
      <KineticText lines={early} size={s} leading={1} out={out} tint={tint} mode={mode} />
      {sub ? (
        <div style={{ marginTop: small * 0.65, opacity: 0.8 }}>
          <KineticText lines={[sub]} size={small} out={out} tint={tint} style={{ fontWeight: 500, letterSpacing: "-0.02em" }} />
        </div>
      ) : null}
    </div>
  );
};
