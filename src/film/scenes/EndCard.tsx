import { FontAwesomeIcon } from "@/../node_modules/@fortawesome/react-fontawesome";
import { faArrowRight } from "@/../node_modules/@fortawesome/free-solid-svg-icons";
import { primaryCta } from "@/components/home/parts";
import { sans } from "../core/fonts";
import { heroOf } from "../core/hero";
import { pick, useLayout, type Layout } from "../core/layout";
import { accent, DISCLAIMER, headline, URL } from "../core/ui";
import { Viewport } from "../core/viewport";
import { GlLayer } from "../gl/Layer";
import { lampsTo } from "../gl/studio";
import { bench, placeOf, put, type Held } from "../gl/world";
import { decay, go, mix, SETTLE } from "../kit/ease";
import { Surface } from "../kit/surface";
import type { Scene, SceneProps } from "../kit/world";
import type { Cue } from "../Sound";
import { f, useT, type FromOf } from "./common";

// The rank flies in, meets the middle of the name and becomes a flash of light on it. Then the name, what it is and one button stand still.
const BUTTON = { w: 270, h: 62 };
const TURN = 6;

// `from` is a panel that turns its edge to the lens, and the rank comes out of the turn; `edge` says where something else already stands on its edge.
export const endScene = ({ at, from, edge, first }: { at: number; from?: FromOf; edge?: (L: Layout) => Held; first?: string }): Scene => {
  const start = from ? TURN : 0;
  const flash = start + f(1.45);
  const View: React.FC<SceneProps> = ({ len }) => {
    const t = useT();
    const L = useLayout();
    const S = pick(L, { name: 92, size: 200, tag: 88, button: 462, url: 674, urlSize: 74, note: 772, noteSize: 48, legal: 916, legalSize: 34, k: 2.9 }, { name: 322, size: 190, tag: 88, button: 872, url: 1116, urlSize: 78, note: 1224, noteSize: 50, legal: 1352, legalSize: 36, k: 3.1 });
    const x = pick(L, 0, -35);
    const cx = L.W / 2 + x;
    const cy = S.name + S.size * 0.56;
    const rise = (a: number): React.CSSProperties => ({ opacity: go(t, a, 12, (v) => v), transform: `translateY(${(1 - go(t, a, 16)) * 30}px)` });
    const row = (top: number, size: number, weight: number, colour: string): React.CSSProperties => ({ position: "absolute", left: 0, right: 0, top, fontFamily: sans, fontSize: size, fontWeight: weight, letterSpacing: "-0.03em", lineHeight: 1.22, color: colour, textAlign: "center", whiteSpace: "nowrap" });
    const tagline = L.tall ? ["The webstore for", "Minecraft servers."] : ["The webstore for Minecraft servers."];
    const legal = L.tall ? DISCLAIMER.split(/(?<=\.) /).flatMap((s) => (s.length > 50 ? s.split(/(?<=associated) /) : [s])) : [DISCLAIMER];
    const before = from?.(L);
    const middle: Held = edge?.(L) ?? { x: L.W / 2 + (before?.pose.x ?? heroOf(L).x), y: L.H / 2 + (before?.pose.y ?? heroOf(L).y), size: 360 };
    const pose = (now: number) => {
      const set = bench();
      set.camera.position.set(0, 0, 0);
      set.camera.quaternion.identity();
      set.camera.updateMatrixWorld();
      set.coin.visible = false;
      set.gem.visible = now < flash + 1;
      // Out of the turn, a wide bow past the lens, and into the name.
      const out = go(now, start, 10, (v) => 1 - (1 - v) ** 2);
      const p = go(now, start + 5, flash - start - 5, (v) => (v < 0.5 ? 2 * v * v : 1 - 0.5 * (2 - 2 * v) ** 1.5));
      const bow = Math.sin(Math.PI * p);
      const depth = 6 - 2.6 * bow;
      put(set.gem, placeOf(set.camera, null, L.W, L.H, {
        x: mix(middle.x, cx, p) + pick(L, 210, 190) * bow,
        y: mix(middle.y, cy, p) + 90 * bow,
        size: mix(Math.min(middle.size, 420) * ((edge ? 1.5 : 1.12) - (edge ? 0.62 : 0.24) * out), 46, p ** 1.6) * (1 + 0.7 * bow),
        depth,
        ry: -90 + 90 * out + 540 * p,
        rx: -24 * bow,
        rz: -18 * bow,
      }));
      // It comes out of the turn as bright as what went in.
      const hot = Math.max(go(now, flash - 9, 9, (v) => v * v), (edge ? 0.55 : 0.12) * (1 - go(now, start, 9)));
      set.gem.look.envMapIntensity = 0.3 + 0.6 * hot;
      set.gem.look.own.value = 0.36 + 3.4 * hot;
      set.gem.edge.uEdge.value = 0.24 + 2.5 * hot;
      set.gem.edge.uRun.value = 0.6;
      set.gem.edge.uBand.value = mix(-0.9, 0.9, go(now, start, flash - start, (v) => v));
      lampsTo(set.gem.look, set.camera, 0.2, 0.4 + 0.03 * now, 0);
      return { focus: 6, aperture: 0.05, bloom: 0.13 + 0.5 * hot };
    };
    // The flash: a point that opens into a line of light over the name and is gone within a second. The name is uncovered by it, from the middle outwards.
    const open = go(t, flash, 15, (v) => 1 - (1 - v) ** 3);
    const light = t < flash - 3 ? 0 : t < flash ? (t - flash + 3) / 3 : decay(t, flash, 30);
    const reach = pick(L, 900, 620);
    const turn = go(t, 0, TURN, (v) => v * v);
    const edgeOf = `linear-gradient(90deg, transparent ${50 - 62 * open}%, #000 ${50 - 50 * open}%, #000 ${50 + 50 * open}%, transparent ${50 + 62 * open}%)`;
    const sweep = go(t, flash + 1, 26, (v) => 1 - (1 - v) ** 2);
    return (
      <>
        {before && t < TURN ? <Surface steps={[{ at: -99, ...before }]} move={{ ry: (90 - (before.pose.ry ?? 0)) * turn, z: 160 * turn }} track="gone" shadow fast /> : null}
        {t >= start && t < flash + 1 ? <GlLayer z={8200} shot={() => bench().shot} aim={(shot) => (shot.pose = pose)} /> : null}
        <div data-loose="" style={{ position: "absolute", left: cx - 760, top: cy - 520, width: 1520, height: 1040, zIndex: 7800, background: "radial-gradient(closest-side, rgba(157,85,240,.62), rgba(110,40,190,.24) 45%, transparent)", opacity: Math.min(1, 0.34 * go(t, flash, 10) + 0.9 * light) }} />
        <div data-loose="" style={{ position: "absolute", left: cx - reach, top: cy - 3 - 7 * light, width: reach * 2, height: 6 + 14 * light, zIndex: 8300, borderRadius: 20, transform: `scaleX(${(0.06 + 0.94 * open).toFixed(4)})`, background: "linear-gradient(90deg, transparent, rgba(190,235,255,.5) 25%, #fff 50%, rgba(190,235,255,.5) 75%, transparent)", filter: `blur(${(2 + 5 * open).toFixed(1)}px)`, opacity: Math.min(1, 1.3 * light) * (1 - go(t, flash + 4, 12, (v) => v)) }} />
        <div data-loose="" style={{ position: "absolute", left: cx - 260, top: cy - 260, width: 520, height: 520, zIndex: 8300, background: "radial-gradient(closest-side, #fff, rgba(170,245,235,.62) 18%, rgba(140,200,255,.16) 48%, transparent)", transform: `scale(${(0.4 + 1.1 * open).toFixed(4)})`, opacity: light * (1 - go(t, flash + 1, 9, (v) => v)) }} />
        <div style={{ position: "absolute", left: pick(L, 0, L.left), width: pick(L, L.W, L.w), top: 0, height: L.H, zIndex: 8000 }}>
          <div style={{ position: "absolute", left: 0, right: 0, top: S.name, textAlign: "center" }}>
            <div data-word="" style={{ ...headline(S.size), lineHeight: 1.1, position: "relative", width: "fit-content", margin: "0 auto", opacity: t >= flash ? 1 : 0, WebkitMaskImage: open < 1 ? edgeOf : undefined, maskImage: open < 1 ? edgeOf : undefined }}>
              quickshop
              {sweep > 0 && sweep < 1 ? <span style={{ position: "absolute", inset: 0, backgroundImage: `linear-gradient(90deg, transparent ${44 - 52 * sweep}%, #b8fff0 ${50 - 50 * sweep}%, transparent ${56 - 46 * sweep}%, transparent ${44 + 46 * sweep}%, #c9a2ff ${50 + 50 * sweep}%, transparent ${56 + 52 * sweep}%)`, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>quickshop</span> : null}
            </div>
            <div data-word="" style={{ ...headline(S.tag), lineHeight: 1.08, marginTop: 10, ...rise(flash + 5) }}>
              {tagline.map((part) => (
                <div key={part}>
                  <span style={{ display: "inline-block", ...accent }}>{part}</span>
                </div>
              ))}
            </div>
          </div>
          <div style={{ position: "absolute", left: `calc(50% - ${(BUTTON.w * S.k) / 2}px)`, top: S.button, ...rise(flash + 9) }}>
            <div style={{ borderRadius: 40, overflow: "hidden", boxShadow: "0 0 120px 6px rgba(122,47,208,.5)", width: BUTTON.w * S.k, height: BUTTON.h * S.k }}>
              <Viewport width={BUTTON.w} height={BUTTON.h} scale={S.k}>
                <span data-word="" className={primaryCta} style={{ width: BUTTON.w, height: BUTTON.h, borderRadius: 0, boxShadow: "none", fontSize: 24, gap: 10 }}>
                  Start for free
                  <FontAwesomeIcon icon={faArrowRight} style={{ fontSize: 19 }} />
                </span>
              </Viewport>
            </div>
          </div>
          <div style={rise(flash + 12)}>
            <div data-word="" style={row(S.url, S.urlSize, 650, "#fff")}>{URL}</div>
            <div data-word="" style={row(S.note, S.noteSize, 500, "rgba(255,255,255,0.86)")}>
              {first ? <span style={{ color: "#fff", fontWeight: 650 }}>{first} </span> : null}
              No card needed{first ? "." : ""}
            </div>
            {legal.map((part, i) => (
              <div key={part} data-word="" style={{ ...row(S.legal + i * S.legalSize * 1.26, S.legalSize, 500, "rgba(255,255,255,0.7)"), letterSpacing: "-0.02em" }}>{part}</div>
            ))}
          </div>
        </div>
        {/* The room behind the words goes on turning, very slowly. */}
        <div data-loose="" style={{ position: "absolute", left: cx - 900 + 90 * Math.sin((t - flash) * 0.02), top: S.button - 420, width: 1800, height: 1000, zIndex: 1, background: "radial-gradient(closest-side, rgba(97,26,168,.5), transparent)", opacity: 0.7 * go(t, flash, 24) * (1 + 0.12 * go(t, flash + 20, len - flash - 20, SETTLE)) }} />
      </>
    );
  };
  return {
    id: "end",
    at,
    View,
    moves: () => ({ x: [[0, 0, 6]], y: [[0, 0, 6]], z: [[0, 0, 6]], roll: [[0, 0, 6]], yaw: [[0, 0, 6]], pitch: [[0, 0, 6]], zoom: [[0, 1, 6]], open: [[0, 26, 4]], glow: [[0, 0.5, 8], [flash - 2, 1.1, 6]] }),
    cues: (): Cue[] => [
      { at: start, to: flash, sound: "whoosh", event: "the rank flies in", gain: -1 },
      { at: flash - 10, to: flash, sound: "riser", event: "it gets brighter", gain: -8 },
      { at: flash, sound: "logo", event: "it flashes on the name", gain: 0, duck: 2.5 },
      { at: flash, sound: "impact", event: "the name stands", gain: -7 },
      { at: flash + 2, to: flash + 30, sound: "sweep", event: "light runs along the name", gain: -4 },
    ],
  };
};
