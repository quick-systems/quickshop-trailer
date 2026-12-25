import { FontAwesomeIcon } from "@/../node_modules/@fortawesome/react-fontawesome";
import { faArrowRight } from "@/../node_modules/@fortawesome/free-solid-svg-icons";
import { primaryCta } from "@/components/home/parts";
import { sans } from "../core/fonts";
import { pick, useLayout } from "../core/layout";
import { accent, DISCLAIMER, headline, URL } from "../core/ui";
import { Viewport } from "../core/viewport";
import { go, SETTLE, SWING } from "../kit/ease";
import { Cursor3D, Halo, pressed } from "../kit/stage";
import { Surface, type Face } from "../kit/surface";
import type { Scene, SceneProps } from "../kit/world";
import type { Cue } from "../Sound";
import { f, useT, type FromOf } from "./common";

// The name, what it is, and one button. Nothing else moves but one click and one light over the name.
const BUTTON = { w: 270, h: 62 };
const CLICK = 3.6;

export const endScene = ({ at, from, first }: { at: number; from?: FromOf; first?: string }): Scene => {
  // Without a thing to grow out of, the button comes in over the end of the scene before it.
  const lead = from ? 0 : 6;
  const View: React.FC<SceneProps> = () => {
    const t = useT() - lead;
    const L = useLayout();
    const click = f(CLICK);
    const press = pressed(t, click);
    const S = pick(L, { name: 92, size: 190, tag: 88, button: 452, url: 668, urlSize: 74, note: 768, noteSize: 48, legal: 916, legalSize: 34, k: 2.9 }, { name: 318, size: 183, tag: 88, button: 862, url: 1108, urlSize: 78, note: 1216, noteSize: 50, legal: 1348, legalSize: 36, k: 3.1 });
    const x = pick(L, 0, -35);
    const rise = (from: number): React.CSSProperties => ({ opacity: go(t, from, 9, (v) => v), transform: `translateY(${(1 - go(t, from, 11)) * 26}px)` });
    const row = (top: number, size: number, weight: number, colour: string): React.CSSProperties => ({ position: "absolute", left: 0, right: 0, top, fontFamily: sans, fontSize: size, fontWeight: weight, letterSpacing: "-0.03em", lineHeight: 1.22, color: colour, textAlign: "center", whiteSpace: "nowrap" });
    const face: Face = {
      ...BUTTON,
      scale: S.k,
      radius: 40,
      bg: "#7a2fd0",
      node: (
        <Viewport width={BUTTON.w} height={BUTTON.h}>
          <span className={primaryCta} style={{ width: BUTTON.w, height: BUTTON.h, borderRadius: 0, boxShadow: "none", fontSize: 24, gap: 10 }}>
            Start for free
            <FontAwesomeIcon icon={faArrowRight} style={{ fontSize: 19 }} />
          </span>
        </Viewport>
      ),
    };
    const pose = { x, y: S.button + (BUTTON.h * S.k) / 2 - L.H / 2, z: 0 };
    const start = from?.(L);
    const tagline = L.tall ? ["The webstore for", "Minecraft servers."] : ["The webstore for Minecraft servers."];
    const legal = L.tall ? DISCLAIMER.split(/(?<=\.) /).flatMap((s) => (s.length > 50 ? s.split(/(?<=associated) /) : [s])) : [DISCLAIMER];
    const sweep = go(t, click + 6, 40, SETTLE);
    return (
      <>
        <Halo x={x} y={pose.y} size={760} strength={(0.24 + 0.16 * press) * go(t, from ? 0 : -6, 10)} />
        <Surface steps={start ? [{ at: -99, ...start }, { at: 0, frames: 12, face, pose }] : [{ at: -99, face, pose }]} move={{ scale: (1 - 0.06 * press) * (start ? 1 : 0.7 + 0.3 * go(t, -4, 12)) }} shadow track="button" opacity={from ? 1 : go(t, -4, 7)} />
        <div style={{ position: "absolute", left: pick(L, 0, L.left), width: pick(L, L.W, L.w), top: 0, height: L.H, zIndex: 8000 }}>
          <div style={{ position: "absolute", left: 0, right: 0, top: S.name, textAlign: "center", ...rise(from ? 5 : -4) }}>
            <div data-word="" style={{ ...headline(S.size), lineHeight: 1.1, position: "relative", width: "fit-content", margin: "0 auto" }}>
              quickshop
              {sweep > 0 && sweep < 1 ? <span style={{ position: "absolute", inset: 0, backgroundImage: `linear-gradient(112deg, transparent ${-60 + sweep * 200}%, #c9a2ff ${-30 + sweep * 200}%, transparent ${sweep * 200}%)`, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>quickshop</span> : null}
            </div>
            <div data-word="" style={{ ...headline(S.tag), lineHeight: 1.08, marginTop: 10 }}>
              {tagline.map((part) => (
                <div key={part}>
                  <span style={{ display: "inline-block", ...accent }}>{part}</span>
                </div>
              ))}
            </div>
          </div>
          <div style={rise(from ? 8 : 1)}>
            <div data-word="" style={row(S.url, S.urlSize, 650, "#fff")}>{URL}</div>
            <div data-word="" style={row(S.note, S.noteSize, 500, "rgba(255,255,255,0.86)")}>
              {first ? <span style={{ color: "#fff", fontWeight: 650 }}>{first} </span> : null}
              No card needed{first ? "." : ""}
            </div>
          </div>
          <div style={rise(from ? 11 : 4)}>
            {legal.map((part, i) => (
              <div key={part} data-word="" style={{ ...row(S.legal + i * S.legalSize * 1.26, S.legalSize, 500, "rgba(255,255,255,0.7)"), letterSpacing: "-0.02em" }}>{part}</div>
            ))}
          </div>
        </div>
        <Cursor3D from={lead + click - 20} to={lead + click + 22} clicks={[lead + click]} stops={[{ at: 0, x: x + pick(L, 760, 610), y: pose.y + 40, z: 0 }, { at: lead + click - 4, x: x + BUTTON.w * S.k * 0.365, y: pose.y + 34, z: 0 }]} />
      </>
    );
  };
  return {
    id: "end",
    at,
    lead,
    View,
    moves: (len) => ({ x: [[0, 0, 12, SWING]], y: [[0, 0, 12, SWING]], z: [[0, 0, 12, SWING]], roll: [[0, 0, 12, SWING]], yaw: [[0, -5, 14, SWING], [14, 3, len, SETTLE]], pitch: [[0, 2, 14, SWING], [14, -1, len, SETTLE]], zoom: [[0, 0.97, 10, SWING], [10, 1.015, len, SETTLE]], glow: [[0, 1.15, 20]] }),
    cues: (): Cue[] => [
      { at: 1, sound: "logo", event: "name stands", gain: -1, duck: 2 },
      { at: f(CLICK), sound: "click", event: "Start for free is pressed", gain: 0, pan: 0.1 },
      { at: f(CLICK) + 6, to: f(CLICK) + 46, sound: "sweep", event: "light runs over the name", gain: -1 },
    ],
  };
};
