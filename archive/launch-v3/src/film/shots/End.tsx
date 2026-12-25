import { AbsoluteFill, useCurrentFrame } from "remotion";
import { FontAwesomeIcon } from "@/../node_modules/@fortawesome/react-fontawesome";
import { faArrowRight } from "@/../node_modules/@fortawesome/free-solid-svg-icons";
import { primaryCta } from "@/components/home/parts";
import { sans } from "../core/fonts";
import { pick, useLayout } from "../core/layout";
import { DISCLAIMER, Logo, PURPLE, URL } from "../core/ui";
import { Viewport } from "../core/viewport";
import { Camera } from "../kit/camera";
import { clamp01, come, decay, go, pop, SETTLE, track } from "../kit/ease";
import { LightSweep, Plane3D } from "../kit/plane";
import type { Shot, ShotProps } from "../kit/reel";
import { Cursor3D, pressed, Stage } from "../kit/stage";
import { KineticText, type Word } from "../kit/text";
import { beat, hit } from "../kit/time";
import type { Cue } from "../Sound";

// `click` is the beat the button is pressed on. `quick` brings everything in within one beat, for the shorts.
type Plan = { click: number; quick?: boolean };
const BUTTON = { w: 210, h: 48 };

const makeView = ({ click, quick }: Plan): React.FC<ShotProps> => {
  const step = quick ? 0.25 : 0.5;
  const on = Math.round(beat(click));
  const words: Word[] = [["Your", hit(step)], ["store", hit(step) + 2], ["could", hit(step) + 4], ["be", hit(step) + 6], ["live", hit(step * 2)], ["tonight.", hit(step * 2) + 2, "accent"]];
  const wide = [words.slice(0, 4), words.slice(4)];
  const tall = [words.slice(0, 2), words.slice(2, 5), words.slice(5)];
  return function End({ tint = PURPLE }) {
    const t = useCurrentFrame();
    const L = useLayout();
    const S = pick(L, { logo: -350, k: 128, size: 118, copy: -150, button: 85, bs: 2.4, url: 232, us: 66, note: 318, ns: 38 }, { logo: -540, k: 140, size: 134, copy: -270, button: 98, bs: 3.6, url: 272, us: 72, note: 356, ns: 46 });
    const x = pick(L, 0, -35);
    const burst = decay(t, on, 26);
    const lens = {
      x: 0,
      zoom: track(t, 0.86, [[-6, 1, 26], [on, 1.035, 50, SETTLE]]) + 0.0007 * t,
      yaw: track(t, 16, [[-6, -4, 40, SETTLE], [on - 6, 5, 60, SETTLE]]) + 1.5 * Math.sin(t * 0.05),
      pitch: track(t, -8, [[-6, 2, 40, SETTLE], [on, -3, 60, SETTLE]]),
    };
    const press = pressed(t, on);
    const b = pop(t, hit(step * 3), 18);
    const text = (size: number, weight: number, colour: string): React.CSSProperties => ({ fontFamily: sans, fontSize: size, fontWeight: weight, letterSpacing: "-0.035em", lineHeight: 1.2, color: colour, textAlign: "center", whiteSpace: "nowrap" });
    const rise = (at: number) => ({ opacity: clamp01(come(t, at, 12) * 1.4), transform: `translateY(${(1 - come(t, at, 12)) * 60}px)` });
    return (
      <Camera lens={lens}>
        <Stage tint={tint} glow={1.1 + 1.1 * burst}>
          <Plane3D x={x} y={S.logo} z={150} ry={-40 * (1 - go(t, -5, 24))} rx={3 * Math.sin(t * 0.06)} scale={0.5 + 0.5 * pop(t, -5, 18)} w={S.k * 2.6} h={S.k} crisp={1.4} track="logo" opacity={clamp01((t + 6) / 4)}>
            <div style={{ position: "relative", width: "100%", height: "100%", display: "flex", justifyContent: "center" }}>
              <div style={{ position: "relative" }}>
                <Logo height={S.k} />
                <div style={{ position: "absolute", inset: 0, overflow: "hidden", borderRadius: S.k / 2 }}>
                  <LightSweep at={go(t, on + 4, 26, SETTLE)} strength={0.9 * (t > on + 4 && t < on + 30 ? 1 : 0)} />
                </div>
              </div>
            </div>
          </Plane3D>
          <Plane3D x={x} y={S.copy} z={40} w={1100} h={S.size * 1.02 * (L.tall ? 3 : 2)}>
            <KineticText lines={L.tall ? tall : wide} size={S.size} align="center" leading={1} tint={tint} />
          </Plane3D>
          <Plane3D x={x} y={S.button} z={70} w={900} h={900} opacity={0.95 * burst} over={-40}>
            <div style={{ width: "100%", height: "100%", background: `radial-gradient(closest-side, #fff, color-mix(in srgb, ${tint.b} 70%, #fff) 22%, transparent)` }} />
          </Plane3D>
          <Plane3D x={x} y={S.button} z={90} scale={S.bs * (0.5 + 0.5 * b) * (1 - 0.07 * press) * (1 + 0.012 * Math.sin(t * 0.16))} opacity={clamp01(b * 2)} w={BUTTON.w} h={BUTTON.h} crisp={3} radius={12} track="button">
            <Viewport width={BUTTON.w} style={{ display: "flex", justifyContent: "center" }}>
              <span className={primaryCta} style={{ width: BUTTON.w, position: "relative", overflow: "hidden" }}>
                Start for free
                <FontAwesomeIcon icon={faArrowRight} className="text-xs" />
                <LightSweep at={go(t, hit(step * 3) + 8, 22, SETTLE)} strength={t > hit(step * 3) + 8 ? 0.5 : 0} />
              </span>
            </Viewport>
          </Plane3D>
          <Plane3D x={x} y={S.url} z={30} w={1000} h={S.us * 1.2}>
            <div style={{ ...text(S.us, 600, "#fff"), ...rise(hit(step * 3) + 3) }}>{URL}</div>
          </Plane3D>
          <Plane3D x={x} y={S.note} z={10} w={1000} h={S.ns * 1.2}>
            <div style={{ ...text(S.ns, 500, "rgba(255,255,255,0.78)"), ...rise(hit(step * 3) + 6) }}>No card needed</div>
          </Plane3D>
          <Cursor3D from={on - 17} to={on + 26} travel={13} clicks={[on]} stops={[{ at: 0, x: x + 420, y: S.button + 520, z: 100 }, { at: on - 3, x: x + BUTTON.w * S.bs * 0.3, y: S.button + 16, z: 100 }]} />
          <AbsoluteFill style={{ zIndex: 8000, justifyContent: "flex-end", alignItems: "center", paddingBottom: L.H - L.bottom, paddingRight: pick(L, 0, 70), opacity: come(t, hit(step * 3) + 6, 14) }}>
            {(L.tall ? DISCLAIMER.split(/(?<=\.) /) : [DISCLAIMER]).map((part) => (
              <div key={part} style={{ ...text(pick(L, 26, 30), 500, "rgba(255,255,255,0.66)"), letterSpacing: "-0.01em", lineHeight: 1.4 }}>
                {part}
              </div>
            ))}
          </AbsoluteFill>
        </Stage>
      </Camera>
    );
  };
};

const makeCues = ({ click, quick }: Plan): Cue[] => {
  const step = quick ? 0.25 : 0.5;
  const on = Math.round(beat(click));
  return [
    { at: 0, sound: "logo", event: "quickshop logo", duck: 2 },
    { at: hit(step * 2) + 2, sound: "thud", event: "\"live tonight.\" lands", gain: -6 },
    { at: hit(step * 3) + 2, sound: "pop", event: "button appears", gain: -3 },
    { at: on, sound: "click", event: "Start for free is pressed", gain: 2 },
    { at: on, sound: "impact", event: "light breaks out of the button", gain: -5, duck: 2.5 },
    { at: on + 4, to: on + 30, sound: "sweep", event: "light runs over the logo", gain: 2 },
  ];
};

export const endShot = (plan: Plan): Pick<Shot, "View" | "cues"> => ({ View: makeView(plan), cues: makeCues(plan) });
